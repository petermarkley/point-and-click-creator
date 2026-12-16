# Point-and-click creator

Build retro 360° point-and-click games from Blender scenes. Everything except
rendering happens in the browser. Blender is the only thing you need installed.

## Start

Double-click `start.command`, or run `./start.command [game-folder]`.
The editor opens at http://localhost:8360. Keep the Terminal window open while you work.

If Blender is not in `/Applications`, set the `BLENDER` environment variable to its executable.

## Make a game

1. Make a folder named like `game-002-my_game` with a `.blend` file anywhere inside it.
2. **Add node**, then click the map. The node stands on the surface you see. Lower
   **Cut away above** to see and place nodes indoors or underground.
3. **Connect**, then click two nodes. Each gets a click zone leading to the other.
   A dashed red line means something solid is in between.
4. Double-click a node to look around from it.
5. Add or reshape click zones in the node view (see below).
6. **Render all drafts** while working, and **Render all finals** when the layout is settled.
   They render every node that has no up-to-date image. Moving a node makes its own renders
   out of date; editing the `.blend` makes all of them out of date.
7. **Build and play** writes the game to `dist/` and opens it.

Keys in the overhead view: V select, N add node, C connect, F fit, Delete, Cmd/Ctrl-Z undo.

In the node view: V select, D draw zone, T trace object, Escape to step back.

## Click zones

- **Automatic zones** come from Connect and follow both nodes. Changing one by hand stops that;
  **Make automatic** restores it.
- **Draw zone**: click corners, then click the first one again or press Return.
- **Trace object**: click an object to outline it. Shift-click adds more objects to the same zone.
  The outline goes round the outside of everything chosen and ignores anything in front of it.
- **Edit**: click a zone, then drag its corners, the small dots between them (adds a corner) or its inside.
  Click a corner and press Delete to remove it.
- Where zones overlap, drawn ones are in front of automatic ones. **Bring to front** and
  **Send to back** reorder the drawn ones.
- Zones set to "Do nothing yet" are left out of the built game.
- If you move a node, its drawn zones are marked "node moved", because they may no longer line up.

## Deliver a game

`dist/` holds two files:

- `my_game.game`: the whole game. It is a plain zip of `game.json` and images.
- `player.html`: the player. The same file plays any game.

Players can open `player.html` from disk and choose the `.game` file. On a website, put both
in one folder and link to `player.html?game=my_game.game`.

## In a game folder

| | |
|---|---|
| `project.json` | Your work: nodes, connections, settings. Back this up with the `.blend`. |
| `renders/` | Finished equirectangular panoramas, in folders named by a hash of everything that affects them. Safe to delete, slow to remake. |
| `cache/` | Preview mesh and the last Blender log. Safe to delete. |
| `dist/` | The built game. |

## Code

- `engine/server.py`: local helper. Saves the project, runs Blender, packages games. Python standard library only.
- `engine/blender/`: scripts run inside Blender to export the preview and render panoramas. They never save the `.blend`.
- `engine/web/shared/`: spherical geometry and the panorama renderer, used by both editor and player.
- `engine/web/editor/`, `engine/web/player/`: plain JavaScript and WebGL 2, no build step.

Directions and positions use Blender's axes (Z up) everywhere.
