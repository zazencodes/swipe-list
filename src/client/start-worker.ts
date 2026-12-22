// Starts the ingestion worker as soon as something is queued from the machine it runs
// on. That machine has an executable at START_WORKER_PATH (scripts/start-worker.sh);
// on any other machine the item waits for the worker's next scheduled check.
import { execFile } from "node:child_process";
import { lstat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { ApiError, CONFIG_PATH } from "./api.ts";

export const START_WORKER_PATH = path.join(path.dirname(CONFIG_PATH), "start-worker");

export async function startWorker(file = START_WORKER_PATH): Promise<void> {
  try {
    await lstat(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  try {
    await promisify(execFile)(file);
  } catch (error) {
    const { stderr, message } = error as Error & { stderr?: string };
    throw new ApiError(`the item is queued, but the worker did not start: ${stderr?.trim() || message}`, null);
  }
}
