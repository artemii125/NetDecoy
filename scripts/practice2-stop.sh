#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

stop_pid_file() {
  local file="$1"

  if [ -f "$file" ]; then
    local pid
    pid="$(cat "$file")"
    if [ -n "$pid" ] && kill -0 "$pid" >/dev/null 2>&1; then
      kill "$pid" >/dev/null 2>&1 || true
    fi
    rm -f "$file"
  fi
}

stop_pid_file logs/server.pid
stop_pid_file logs/client.pid

if command -v systemctl >/dev/null 2>&1; then
  systemctl stop eventsecure-api.service >/dev/null 2>&1 || true
fi

echo "practice2 processes stopped"
