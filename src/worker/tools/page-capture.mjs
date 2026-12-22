// Captures the page open in the worker's browser (agent-browser) at desktop and phone size.
// Usage: node page-capture.mjs <new directory>
// Writes overlapping screens named by scroll position to desktop/ and mobile/, and the
// desktop scroll as desktop-scroll.mp4. Codex chooses which screens to feature.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";

const SIZES = { desktop: [1440, 900], mobile: [390, 844] };
const TIMEOUT_MS = 12 * 60_000;

const browser = (...args) => execFileSync("agent-browser", args, { encoding: "utf8" });
const evaluate = (script) => JSON.parse(browser("--json", "eval", script)).data.result;

/** Scrolls to `top`, waits for the page to paint there, and reports where it is. */
const scrollTo = (top) => evaluate(`new Promise((resolve) => {
  window.scrollTo({ top: ${top}, behavior: "instant" });
  requestAnimationFrame(() => requestAnimationFrame(() => resolve({
    top: window.scrollY, width: window.innerWidth, height: window.innerHeight,
    bottom: document.scrollingElement.scrollHeight - window.innerHeight,
  })));
})`);

function captureLayout(directory, layout) {
  const [width, height] = SIZES[layout];
  const plates = path.join(directory, layout);
  mkdirSync(plates);
  const frames = mkdtempSync(path.join(directory, ".frames-"));
  const recording = layout === "desktop";
  const step = Math.floor(height * (recording ? 0.05 : 0.7));
  try {
    browser("set", "viewport", String(width), String(height), "2");
    let page = scrollTo(0);
    if (page.top !== 0 || page.width !== width || page.height !== height) {
      throw new Error(`expected ${width}x${height} at the top, got ${JSON.stringify(page)}`);
    }
    let lastPlate = -height;
    const deadline = Date.now() + TIMEOUT_MS;
    for (let frame = 0; ; frame++) {
      const file = path.join(frames, `${String(frame).padStart(6, "0")}.png`);
      browser("screenshot", file);
      const atBottom = page.top >= page.bottom - 1;
      if (!recording || atBottom || page.top - lastPlate >= height * 0.68) {
        copyFileSync(file, path.join(plates, `${String(Math.round(page.top)).padStart(7, "0")}.png`));
        lastPlate = page.top;
      }
      if (atBottom) {
        if (recording) {
          execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-framerate", "12", "-i", path.join(frames, "%06d.png"),
            "-vf", `scale=${width}:-2,tpad=start_mode=clone:start_duration=1:stop_mode=clone:stop_duration=1`,
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart",
            path.join(directory, "desktop-scroll.mp4")]);
        }
        return { layout, width, height, scroll_height: page.bottom + height, frames: frame + 1 };
      }
      if (Date.now() > deadline) throw new Error(`timed out capturing ${layout} at ${page.top}px`);
      const previous = page.top;
      page = scrollTo(Math.min(previous + step, page.bottom));
      if (page.top <= previous) throw new Error(`the page did not scroll past ${previous}px`);
    }
  } finally {
    rmSync(frames, { recursive: true, force: true });
  }
}

const directory = path.resolve(process.argv[2] ?? (() => { throw new Error("usage: page-capture.mjs <new directory>"); })());
mkdirSync(directory);
console.log(JSON.stringify([captureLayout(directory, "desktop"), captureLayout(directory, "mobile")], null, 2));
