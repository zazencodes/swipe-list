import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Colour, Palette } from "../shared/colours.ts";

const run = promisify(execFile);
// Accept only the library's media containers when opening downloaded files.
const inputOptions = ["-v", "error", "-protocol_whitelist", "file,pipe", "-format_whitelist",
  "image2,image2pipe,jpeg_pipe,png_pipe,webp_pipe,webp_anim,gif,mov,matroska,webm,avif"];

function family(r: number, g: number, b: number): Colour {
  const high = Math.max(r, g, b);
  const delta = high - Math.min(r, g, b);
  if (high < 40) return "black";
  if (delta < 18 || delta / high < 0.12) return high > 222 ? "white" : "grey";
  const sector = high === r ? (g - b) / delta : high === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  const hue = (sector * 60 + 360) % 360;
  if (hue < 18 || hue >= 344) return "red";
  if (hue < 48) return high < 175 ? "brown" : "orange";
  if (hue < 68) return "yellow";
  if (hue < 165) return "green";
  if (hue < 195) return "teal";
  if (hue < 256) return "blue";
  if (hue < 303) return "purple";
  return "pink";
}

export async function extractPalette(file: string): Promise<Palette> {
  const { stdout } = await run("ffprobe", [...inputOptions, "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  const duration = Number(stdout.trim());
  const times = duration > 0.05 ? [0, duration / 4, duration / 2, duration * 0.75] : [0];
  const bins = new Map<Colour, { count: number; r: number; g: number; b: number }>();
  let decodedFrames = 0;
  let total = 0;
  for (const time of times) {
    const { stdout: pixels } = await run("ffmpeg", [...inputOptions, ...(time > 0 ? ["-ss", String(time)] : []), "-i", file,
      "-map", "0:v:0", "-frames:v", "1", "-vf", "scale=64:64", "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"],
      { encoding: "buffer" });
    if (pixels.length) decodedFrames++;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3]! < 128) continue;
      const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
      const name = family(r, g, b);
      const bin = bins.get(name) ?? { count: 0, r: 0, g: 0, b: 0 };
      bin.count++;
      bin.r += r;
      bin.g += g;
      bin.b += b;
      bins.set(name, bin);
      total++;
    }
  }
  if (!decodedFrames) throw new Error("could not decode any frames for the palette");
  const palette: Palette = {};
  for (const [name, bin] of [...bins].sort((a, b) => b[1].count - a[1].count).slice(0, 5)) {
    if (bin.count < total * 0.03) continue;
    palette[name] = "#" + [bin.r, bin.g, bin.b].map(n => Math.round(n / bin.count).toString(16).padStart(2, "0")).join("");
  }
  return palette;
}
