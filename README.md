# City Dash

A Subway Surfers-style 3D endless runner that runs in the browser, on phones included. It is a single static page with no build step and no install.

**Play:** https://maciejggh.github.io/subsurf-game/

## How to play

Pick a Boy or Girl runner on the start screen (the choice is remembered).

| Action | Touch | Keyboard |
|---|---|---|
| Change lane | Swipe left / right | ← → or A / D |
| Jump | Swipe up | ↑, W or Space |
| Roll (duck) | Swipe down | ↓ or S |
| Pause | Pause button (top left) | P or Esc |

- Dodge trains by changing lane. Some trains move toward you, and you can tell them by their flashing headlights.
- Clipping the side of a train only makes you dizzy. Hit something else before you recover and it's over.
- Jump over low barriers.
- Roll under the tall red gantries.
- Collect coins. The game speeds up as you run.
- Your best score is saved on your device.
- Coins you collect go into a bank. Spend them in the **Shop** on accessories for your runner (hats, a cape, wings, gloves, sneakers and more). Purchases are saved on your device.
- The two round buttons at the top right toggle music and sound effects. Both settings are remembered.

## Run locally

Open `index.html` in a browser. It loads Three.js from a CDN, so you need an internet connection.

## Publish (GitHub Pages)

1. Push the whole project to the repository: `index.html`, plus the `css/`, `js/` and `music/` folders.
2. Go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and click **Save**.
3. After a minute the game is live at the URL above.
4. To update the game, commit and push the changed files.

## Project layout

- `index.html` holds the page markup and loads the files below.
- `css/style.css` has all the styling.
- `js/` has the game code, loaded in this order (they share one global scope, so order matters):
  `core.js` (helpers, audio), `scene.js` (renderer, toolkit, time of day), `world.js` (ground, city), `player.js` (runner, shop), `objects.js` (obstacles, state), `game.js` (spawning, input, update loop).
- `README.md` is this file.
- `WHATSNEW.md` is the changelog, updated with every change.

## Tech notes

- Three.js r128 (from cdnjs). The textures, models and sounds are generated in code, so there are no asset files.
- Objects are merged into single meshes to keep draw calls low on phones.
- The game lowers its resolution automatically on slower devices.

## Ideas for later

Power-ups (magnet, jetpack), character skins, missions, more music tracks, a leaderboard and a low-graphics mode.
