# X posts through a script, everything else through the worker's own browser

## Decision

Two ways to pull media, nothing else:

- **Media from X posts:** `src/worker/tools/x-post.mjs` reads the post from the fxtwitter API
  and downloads its original photos and best MP4s. No login, no browser.
- **Full-page captures and other sites:** Codex drives a Chrome of the worker's own with
  `agent-browser`: screenshots of what the note is about, and image or video files
  found in the page, downloaded directly. It is also the fallback for X. Its profile is
  kept between runs, and the owner signs it in to the sites that need a login.

## Why

Much of what gets saved is on X, and the fxtwitter API gives exact media URLs in one
request, so a small script is the most reliable path there.

Until December 2026 Codex drove the owner's everyday Chrome through its Chrome plugin. The plugin
now works only for sessions the ChatGPT app starts, so `codex exec` gets "The browser
access host is unavailable" (openai/codex#62143). A command-line browser works from a
scheduled job. A separate profile also keeps a hostile page away from the owner's everyday logins.

## Rejected

- **Getting around the plugin's access check.** It is a deliberate access control.
- **Copying the logins from the everyday Chrome.** It would hand every account to the worker.
- **yt-dlp.** A general video downloader isn't wanted in the loop; YouTube
  downloads aren't a use case, and X video is simpler through the script.
