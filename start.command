#!/bin/bash
# Double-click to start a new game or open one, or run:  ./start.command [game-folder]
cd "$(dirname "$0")" || exit 1
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
if [ ! -x "$BLENDER" ]; then
  echo "Blender not found at: $BLENDER"
  echo "Install it from https://www.blender.org/download/ into your Applications folder and try again."
  echo "If it is somewhere else, set the BLENDER environment variable to the Blender executable."
  exit 1
fi
PY=$(ls "$(dirname "$BLENDER")"/../Resources/*/python/bin/python3* 2>/dev/null | head -1)
exec "${PY:-python3}" engine/server.py --blender "$BLENDER" "$@"
