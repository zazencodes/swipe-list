#!/bin/sh
# Opens the worker's own browser in a window, to sign in to a site it saves from.
# Usage: scripts/browser.sh <url>   Close the window with: scripts/browser.sh close
set -eu
export AGENT_BROWSER_SESSION=swipe-list AGENT_BROWSER_PROFILE="$HOME/.swipe-list/chrome"
case "${1:?usage: scripts/browser.sh <url> | close}" in
  close) exec agent-browser close ;;
  *) mkdir -p -m 700 "$HOME/.swipe-list"; exec agent-browser --headed open "$1" ;;
esac
