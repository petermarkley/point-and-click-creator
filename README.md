# Point-and-click creator

Build retro 360° point-and-click games from Blender scenes. Everything except
rendering happens in the browser. Blender is the only thing you need installed.

## Start

Double-click `start.command`, or run `./start.command [game-folder]`.
The editor opens at http://localhost:8360. Keep the Terminal window open while you work.

If Blender is not in `/Applications`, set the `BLENDER` environment variable to its executable.

## Make a game

1. Make a folder named like `game-002-my_game` with a `.blend` file anywhere inside it.
   A new game starts with background music, a footstep sound, a fanfare for winning and a footprints cursor.
   Change them under **Media**.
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

- **Automatic zones** come from Connect and follow both nodes. **Size (%)** makes one bigger or
  smaller and it still follows. Changing its shape by hand stops that; **Make automatic** restores it.
- **Draw zone**: click corners, then click the first one again or press Return.
- **Trace object**: click an object to outline it. Shift-click adds more objects to the same zone.
  The outline goes round the outside of everything chosen and ignores anything in front of it.
- **Edit**: click a zone, then drag its corners, the small dots between them (adds a corner) or its inside.
  Click a corner and press Delete to remove it.
- Where zones overlap, drawn ones are in front of automatic ones. **Bring to front** and
  **Send to back** reorder the drawn ones.
- Zones that can never do anything are left out of the built game.
- In the game, the zone under the mouse shows as a faint white shape, and can have its own cursor (see Media).
- If you move a node, its drawn zones are marked "node moved", because they may no longer line up.

## Game logic

Open **Logic** in the top bar.

- **Variables** are true or false, a whole number between a lowest and highest value, or one of a list.
  Tick **Show on the score page** for the ones the player should see at the end, and
  **Show in the top right corner while playing** for the ones they should see all along.
- **Visibility rules** show objects only while a condition holds, for example
  "Cup is shown when Has cup is false". Click **Pick objects**, then click objects in the node view.
  While picking, objects already in the rule drop out of the view, so you can reach things behind
  or inside them. You can also type a name under **Add by name**, or name a whole Blender collection.
  Make sure to pick every part of a thing: a glass and the water in it are separate objects.
- **Renders:** a node that can see a rule's objects gets one render for each way the rules can turn out,
  and the render buttons count them all. Glass does not block the view. Under **Visibility rules here**
  on a node you can override this: for shadows or reflections, or to ignore a small distant change.
- **Zones** have outcomes under **When clicked**. Each outcome has conditions, changes to variables,
  and then stays, goes to a node or wins the game. It can also say something, play a sound and
  have its own cursor. The first outcome whose conditions hold is the one
  that happens. If none hold, the zone is off and the player cannot click it.
- **Test state** (in the node view) sets the variables used to show the node and its zones.
  Double-click a zone to click it as the player would.
- **Ending:** the title shown when the player wins, above their time and score.
- **Checks** (at the bottom of Logic) play through every situation the player can reach: each node with
  each combination of variable values. They report a game nobody can win, places where the player can
  get stuck, nodes nobody can reach, zones nobody can click and outcomes that never happen. **Show**
  takes you there with the variables set as in that situation. Building runs the checks too.

## Media

Pictures (PNG, JPEG, GIF, WebP) and sounds (WAV, MP3) can come with the engine (see Included media
below) or live in the game's `assets/` folder. Import your own
with **Import files** under **Media** or the **+** beside any file menu, or copy them into the folder
and come back to the editor. Subfolders are fine. Only the files a game uses are packed into it.

- **Text:** type under **Say** in a zone's outcome. It shows in a box at the bottom of the window,
  after any move, and stays there while the player looks around. Until it goes, it has the clicks:
  they are ignored for the first 3 seconds, then one dismisses it. It goes by itself after 10 seconds.
  Both times can be changed, and an empty second time means it waits for a click. When the outcome
  also wins, the score page follows the text, and the clock stops at the winning click.
- **HUD:** icons in the top left, each shown while its conditions hold, in the order listed. Variables
  ticked for the HUD show in the top right. Animated images show their first frame only.
- **Footsteps:** one sound for every move between nodes. A connection can have its own, for both
  directions: set it on the node in the overhead view, or on a zone that leads along it. An outcome's
  own sound replaces the footstep.
- **Winning:** one sound for every outcome that wins, unless the outcome has its own.
- **Music:** the first track whose conditions hold loops. An **area** is other music for the nodes
  you put in it. A node can also have no music. A track that carries on from one node to the next plays
  without a break; otherwise the change is a hard cut.
- **Cursors:** one each for zones that go somewhere, stay or win, and any outcome can have its own.
  They are shown at 32 pixels at most, the largest size browsers reliably allow. Use images at least
  64 pixels across to stay sharp on high-density screens, and click the image to set the point that clicks.
- MP3 is much smaller than WAV and loops just as cleanly. Long tracks use memory while playing,
  about 20 MB for each stereo minute.

Players get a **Sound on / Sound off** button when the game has sound.

## Included media and credits

Every game can use the files listed in `default_assets/*/meta.json` that are in a `ready/` folder. They are
not copied into game folders, only into built games that use them. To add one, put it in `ready/`, list it in
that folder's `meta.json`, and come back to the editor. Media shows any problem with those lists.

- `file` is the path from the top of this repository, and `display-title` is the name in the editor's menus.
  Renaming or moving a file breaks the games that use it.
- `"license": null` means the file was made for and is included with Point-and-Click Creator (PaCC).
  For those and for `CC0` files, `attribute` says whether it is **credited**. A file under any other
  license is always credited.
- Credits list `author` and `src-title`, the title linked to `download-url`. A license other than CC0 is
  named after it, linked to `license-url`, with "edited" if `edited` is true. Only `http` and `https` links are used.
- Credits are at the bottom of the start and score pages, for the files the game uses, under Music, Sounds
  and Images. The **Credits statement** in the project panel (shown when no node is selected) is their
  first line. They are worked out when the game is built, so build again after changing any of it.
- **A game's own files:** tick **Attribute?** when importing one to give its author, title and license.
  To add or change that later, or for a file you copied in, click the file under **Attribution for this
  game's files** at the bottom of Media. It is saved in the game's `assets/meta.json`, in the same form.
  An included sound is Music if it is in `music/`; a game's own is Music if it is used as a track.
- New games get their starting media from the `NEW_GAME_` settings at the top of `engine/server.py`.

## Deliver a game

`dist/` holds two files:

- `my_game.game`: the whole game. It is a plain zip of `game.json`, images and the assets it uses.
- `player.html`: the player. The same file plays any game.

The player saves progress in the browser as it goes, for each game title, and offers to continue
next time. Winning clears it.

Players can open `player.html` from disk and choose the `.game` file. On a website, put both
in one folder and link to `player.html?game=my_game.game`.

## In a game folder

| | |
|---|---|
| `project.json` | Your work: nodes, connections, settings. Back this up with the `.blend`. |
| `assets/` | Your pictures and sounds, and their attribution in `meta.json`. Back this up too. |
| `renders/` | Finished equirectangular panoramas, in folders named by a hash of everything that affects them. Safe to delete, slow to remake. **Delete unused renders** in the project panel removes the ones no node needs any more. |
| `cache/` | Preview mesh and the last Blender log. Safe to delete. |
| `dist/` | The built game. |

## Code

- `engine/server.py`: local helper. Saves the project, runs Blender, packages games. Python standard library only.
- `default_assets/`: media included for every game, with license and credit information.
- `engine/blender/`: scripts run inside Blender to export the preview and render panoramas. They never save the `.blend`.
- `engine/web/shared/`: spherical geometry, the panorama renderer, game logic and media, used by both editor and player.
- `engine/web/editor/`, `engine/web/player/`: plain JavaScript and WebGL 2, no build step.

Directions and positions use Blender's axes (Z up) everywhere.
