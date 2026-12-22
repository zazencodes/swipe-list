# Changelog

All notable changes to Swipe List are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/). The server, the `swipe` CLI and the Mac app share one version.

## [Unreleased]

### Added

- Items can start processing as soon as you add, upload or retry them from the `swipe` CLI or the Mac app, once you link `~/.config/swipe/start-worker` ([guide](docs/self-hosting.md#start-the-worker-right-away-optional)).
- Browse the library by colour on the phone, in the Mac app and with `swipe search --colour`. Saved media shows its colours. For items you already have, run the [one-time backfill](docs/self-hosting.md#update).
- Full page captures: desktop and mobile views, a scroll video and a ZIP of the page, saved as one item. Require one with the checkbox when adding a link or `swipe add --page-capture`.

### Changed

- The worker uses a browser of its own through [agent-browser](https://agent-browser.dev), in place of Codex's Chrome plugin, which no longer works from the command line ("The browser access host is unavailable"). Install agent-browser on the worker's Mac. Public media works without site logins ([guide](docs/self-hosting.md#9-run-the-worker)).
- Instagram photos are saved as the original image files from the post.
- Update the server before the worker: the new worker sends colours that an older server refuses.

### Fixed

- Filter chips in the Mac app line up in the middle of each row.

## [0.1.0] - 2026-11-24

### Added

- The Swipe List server: a queue of saved links and uploads, a searchable library API, a private phone dashboard and a public, credential-only agent API, on Neon (Postgres, Object Storage and Auth).
- The ingestion worker, which has Codex pull each item's media through the fxtwitter API or the owner's Chrome, then describe and tag it, run by Koyomi.
- The `swipe` CLI and the `inspo-swipe-list` agent skill, served by the server with an installer.
- The Mac app (`macos/`): browse, search and filter the library, play videos, add links and screenshots, and manage the queue, signed in with a credential kept in the Keychain.
- `GET /me` and `swipe whoami` return the dashboard's address (`DASHBOARD_URL`).
- The self-hosting guide (`docs/self-hosting.md`).

### Security

- Separate permissions for library clients, trusted submitters and ingestion workers. Each worker lease is bound to its credential. Uploaded media is checked before publication under a new storage key.
- The worker checks its output files before uploading them and keeps detailed diagnostics on its Mac. The CLI uses HTTPS for remote servers and hides credential input. Mac thumbnail caches belong to the signed-in connection.
