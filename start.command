#!/bin/bash
# Double-click to open the editor, or run:  ./start.command [game-folder]
cd "$(dirname "$0")" || exit 1
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
if [ ! -x "$BLENDER" ]; then
  echo "Blender not found at: $BLENDER"
  echo "Set the BLENDER environment variable to the Blender executable and try again."
  exit 1
fi
PY=$(ls "$(dirname "$BLENDER")"/../Resources/*/python/bin/python3* 2>/dev/null | head -1)
exec "${PY:-python3}" engine/server.py --blender "$BLENDER" "$@"
