# Point-and-Click Creator

Build retro 360° point-and-click games from Blender scenes. Everything except
rendering happens in the browser. Blender is the only thing you need installed.

Copyright © 2026 Peter Markley and Katie Markley. Made with help from Claude Code.

## Start

These steps are for macOS. Windows has not been tested.

1. Install [Blender](https://www.blender.org/download/) into Applications. It is tested with Blender 4.5.
2. Get this repository: use `git clone`, or **Code > Download ZIP** on GitHub and unzip it.
3. Double-click `start.command`. If you downloaded the ZIP, macOS may refuse the first time. Then
   Control-click it and choose **Open**, or on macOS 15 and later go to
   **System Settings > Privacy & Security** and click **Open Anyway**.
4. A Terminal window asks what to open. Type **N** and a title to start a new game, or a number to open
   one you have. The editor opens in your browser at http://localhost:8360.

Keep the Terminal window open while you work. To switch games, press Ctrl-C in it, then start again.
`./start.command example_game` opens a game without asking.

If Blender is not in `/Applications`, set the `BLENDER` environment variable to its executable.

`example_game` is a finished game to learn from. Its renders are not in the repository, so use
**Render all drafts** before **Build and play**. That took 75 minutes on an old laptop without a GPU.

## Make a game

1. Start a new game as above. It gets a folder like `game-001-my_game`, with a simple scene in its
   `env_scene_src/` folder, and starts with background music, a footstep sound, a fanfare for winning
   and a footprints cursor (change those under **Media**).
   - **To change the scene**, edit that `.blend` in Blender and save it. Back in the editor, click
     **Update preview** in the project panel (shown when no node is selected).
   - **To use a scene you already have**, save a copy anywhere in the game's folder (pack its textures
     first with **File > External Data > Pack Resources**). Choose it as the **Rendering scene file**
     in the project panel, then click **Update preview**. By default, this file is also used for the
     editor preview. You can choose a separate **Preview scene file** there, for example a lighter
     version with complex objects hidden or replaced; this does not affect panorama renders. Keep the two scenes
     aligned, and preserve object and collection names used by visibility rules.
2. **Add node**, then click the map. The node stands on the surface you see. Lower
   **Cut away above** to see and place nodes indoors or underground.
3. **Connect**, then click two nodes. Each gets a click zone leading to the other.
   A dashed red line means something solid is in between.
4. Double-click a node to look around from it.
5. Add or reshape click zones in the node view (see below).
6. Give the game a way to win: draw a zone on the goal, then set **Then** to **Win the game** under **When clicked**.
   - **Camera stand-in object** (project panel, under Rendering): an object in your scene, such as an empty, that is
     moved to the camera's position for each render. A Track To constraint on another object can then point at
     the camera, which cannot be a target itself because it only exists while rendering. Drivers that read the
     object's position follow too. The editor's preview does not show this.
7. **Render all drafts** while working, and **Render all finals** when the layout is settled.
   They render every node that has no up-to-date image. Moving a node makes its own renders
   out of date; editing the `.blend` makes all of them out of date.
8. **Build and play** writes the game to `dist/` and opens it.

Keys in the overhead view: V select, N add node, C connect, F fit, Delete, Cmd/Ctrl-Z undo.

In the node view: V select, D draw zone, T trace object, Escape to step back.

## Focal blur

The project panel has defaults for every node: **Focal blur on**, **Focal distance** and **F-stop**. Each node can
override any of the three in its own panel (**Use the game's settings** undoes that). The blur is made by Blender
when it renders, so changing any of them makes that node's renders out of date.

- The distance is in scene units, measured outwards from the node in every direction.
- In the node view, **Pick focus object** then click an object to set the distance to where it is.
  **Preview distance** draws a faint red wireframe sphere of that radius around the node. Objects nearer than the
  sphere hide it, so where it meets things shows the edge of what is in focus. Edit the distance while it is on.
- The aperture follows Blender's camera, whose lens is 50 mm, so scenes built at a small scale need a much smaller
  f-stop than a photographer would use. Try a low f-stop and compare renders.

## Closeups

A closeup is a node with a fixed view, for looking at one thing more closely: a mailbox, a trapdoor. In the node
view, tick **Make closeup** in the node panel.

- **Parent:** the node it backs out to. Its own position is separate: put it nearer the subject than the parent.
- **Set view:** look at the subject, zoom and pan until it fills the window as you want the player to see it,
  then click **Set view**. It keeps the direction you are facing and how wide the long side of the window is,
  not its shape. The amber outline is the frame as a window shaped like yours shows it, the dashed one is the outer edge of
  the margin, and the faint dotted square is what gets rendered: big enough for a window of any shape. The view can
  face any way, including straight up or down.
- **Margin:** how much more than the frame the player can look at, as a share of the frame's size on each side, along
  each of its sides. In a wider or taller window than yours the outer edge on the short side is nearer, because the
  frame is smaller there. Some of the render is then never reachable.
- **Resolution:** how many times more pixels per degree than an ordinary node. Only the part of the
  panorama the frame and margin cover is rendered, as a square, at that resolution. Frames wider than about 170° are refused.
- **Getting in:** give the parent a zone that goes to the closeup, as for any node. The Connect tool makes just that
  one zone, with no way back, since the closeup has its own. A closeup can also have zones to other nodes, and other nodes can have
  zones into it. If the closeup stands where the parent does, the automatic zone is the frame's shape.
- **Getting out:** the player backs out with the **< Back** button, the Escape key, or by pushing the view out through
  the margin. Looking within the frame is free. The margin pushes back harder towards its outer edge, and
  letting go in it eases the view back. Select **< Back** in the node view or its list to give it outcomes like any zone's:
  conditions, variable changes, text, sound. It always leads to the parent. If no outcome holds, Back is off
  and the edge is a wall. The player arrives in the parent facing the middle of the zone that led in.
- **Windows:** the game does not depend on the shape of the player's window. Each window shows the frame with
  its own long side as wide as the one you set, and its short side as it comes. What a window shows beyond that,
  on a wide or tall one, is margin, so looking there pushes back like the margin does.
- Going in and out is silent, unless an outcome or its connection has its own sound. Music carries on from the
  parent unless the closeup has its own. Everything else works as for any node, including visibility
  rules, which only count what the closeup can see.
- Moving nodes does not change a closeup's view. Moving a closeup makes its renders out of date.

## Arriving

In the player the first view of a node faces away from the middle of the zone that leads back to where the player
came from. Without such a zone it is the heading of the move.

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
- **Hero images:** the start page (in the project panel) and the ending (in Logic) can each have a picture and a line of
  text under the title. The picture is shrunk to fit the window width, at most 840 pixels. Pick it from your game's files like any
  other image. Credits for it are optional: if it comes from your own scene, use an additional credit under Media.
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
- Credits are at the bottom of the start and score pages, for the files the game uses and any additional
  credits, under Music, Sounds, Images and CGI assets. The **Credits statement** in the project panel
  (shown when no node is selected) is their first line. They are worked out when the game is built, so
  build again after changing any of it.
- **A game's own files:** tick **Attribute?** when importing one to give its author, title and license.
  To add or change that later, or for a file you copied in, click the file under **Attribution for this
  game's files** at the bottom of Media. It is saved in the game's `assets/meta.json`, in the same form.
  An included sound is Music if it is in `music/`; a game's own is Music if it is used as a track.
- **Additional credits:** at the bottom of Media, choose **Add credit** to credit work that is part of
  the game but not a separate imported file, such as a model or texture in the Blender scene. Choose
  the heading it belongs under, and fill in the same author, title, license and links. Click an entry
  to edit it or × to remove it. These credits are saved in `project.json` and included every time the
  game is built, without copying any files.
- New games get their starting media from the `NEW_GAME_` settings at the top of `engine/server.py`.

## Deliver a game

1. **Render all finals**, then **Build and play**. The game's `dist/` folder now holds two files:
   - `my_game.game`: the whole game. It is a plain zip of `game.json`, images and the assets it uses.
   - `player.html`: the player, set to load that game.
2. Upload both, with the `.game` file's name unchanged, to the same folder of any website that serves plain files.
3. Link to `player.html`. The game loads by itself.

After changing the game, build again and upload both files again.

- **A tidier address:** rename `player.html` to `index.html`, and link to the folder, ending in `/`.
- **Inside another page:** `<iframe src="my_game/player.html" width="960" height="600"></iframe>`
- **Several games:** give each its own folder. Or share one player and name the game in the link:
  `player.html?game=other_game.game`.
- **From disk:** browsers don't let a page opened from disk read the file beside it, so whoever
  double-clicks `player.html` has to choose the `.game` file. This doesn't happen on a website.
- **"The game file could not be downloaded":** check that the `.game` file is in the same folder with
  the same name, capitals included. A few servers refuse file types they don't know, and need `.game`
  added as `application/octet-stream`.

The player saves progress in the browser as it goes, for each game title, and offers to continue
next time. Winning clears it.

The bottom of every game's credits has a line crediting Point-and-Click Creator.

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
- `engine/blender/`: scripts run inside Blender to export the preview and render panoramas, which never save
  the `.blend`, and to make a new game's first scene.
- `engine/web/shared/`: spherical geometry, the panorama renderer, game logic and media, used by both editor and player.
- `engine/web/editor/`, `engine/web/player/`: plain JavaScript and WebGL 2, no build step.

Directions and positions use Blender's axes (Z up) everywhere.
