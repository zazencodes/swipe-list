import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { startWorker } from "../src/client/start-worker.ts";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "start-worker-"));
});
afterEach(() => rm(dir, { recursive: true }));

test("runs the machine's start-worker executable", async () => {
  const file = path.join(dir, "start-worker");
  await writeFile(file, `#!/bin/sh\necho started > "${dir}/ran"\n`, { mode: 0o755 });
  await startWorker(file);
  expect(await readFile(path.join(dir, "ran"), "utf8")).toBe("started\n");
});

test("does nothing on a machine without one", async () => {
  await startWorker(path.join(dir, "missing"));
});

test("reports a worker that did not start", async () => {
  const file = path.join(dir, "start-worker");
  await writeFile(file, "#!/bin/sh\necho 'no such job' >&2\nexit 1\n", { mode: 0o755 });
  await expect(startWorker(file)).rejects.toThrow("the item is queued, but the worker did not start: no such job");
  await symlink(path.join(dir, "gone"), path.join(dir, "dangling"));
  await expect(startWorker(path.join(dir, "dangling"))).rejects.toThrow("the worker did not start");
});
