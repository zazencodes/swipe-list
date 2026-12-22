#!/bin/sh
# Starts the ingestion worker now, through its Koyomi job. Link it as
# ~/.config/swipe/start-worker, which the swipe CLI and the Mac app run after they
# queue an item (docs/self-hosting.md). A worker that is already going keeps claiming until the queue is
# empty, so it picks the new item up itself.
set -u
if ! out=$("$HOME/.local/bin/koyomi" run --detach swipe-list-worker 2>&1); then
  case "$out" in
    *"swipe-list-worker is already "*) ;;
    *) echo "$out" >&2; exit 1 ;;
  esac
fi
