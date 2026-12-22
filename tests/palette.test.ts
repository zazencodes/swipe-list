// The worker's colour extraction, on images and a clip FFmpeg makes here.
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { extractPalette } from "../src/worker/palette.ts";

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "swipe-palette-"));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const make = (name: string, ...args: string[]) => {
  const file = path.join(dir, name);
  execFileSync("ffmpeg", ["-v", "error", ...args, file]);
  return file;
};

it("names the main colours of an image", async () => {
  const file = make("split.png", "-f", "lavfi", "-i", "color=0x2244cc:size=64x64", "-f", "lavfi", "-i", "color=0xdd2222:size=64x64",
    "-filter_complex", "hstack", "-frames:v", "1");
  expect(Object.keys(await extractPalette(file)).sort()).toEqual(["blue", "red"]);
});

it("samples across a clip", async () => {
  const file = make("clip.mp4", "-f", "lavfi", "-i", "color=0x2244cc:size=64x64:duration=1", "-f", "lavfi", "-i", "color=0xdd2222:size=64x64:duration=1",
    "-filter_complex", "concat=n=2", "-pix_fmt", "yuv420p");
  expect(Object.keys(await extractPalette(file)).sort()).toEqual(["blue", "red"]);
});

it("refuses a file that is not media", async () => {
  const file = path.join(dir, "notes.png");
  await writeFile(file, "not media");
  await expect(extractPalette(file)).rejects.toThrow();
});
