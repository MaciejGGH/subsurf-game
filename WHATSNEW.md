# What's new

Newest changes first. Add a new entry at the top with each update.

## Christmas music
- The Christmas theme now plays its own Christmas rock track; switching theme swaps the music too (and back to the regular track in City).

## Mobile shop scrolling fix
- The shop item list can now be scrolled by swiping on phones and tablets.

## Christmas shop, round 2
- Switching to the Christmas theme now swaps the whole shop to Christmas items (and back to the regular ones in the City theme); the look updates straight away.
- The candy cane has a proper candy-cane icon and is now gripped in the runner's fist, pointing forward, instead of sticking through the arm.
- Three new items: **Santa hat**, **Santa beard** and a **Gift sack** on the back.

## Christmas shop
- In the Christmas theme the shop gets three festive items: **Elf's hat** (green cone with white brim, red band and pom-pom), **Elf's ears** (pointy ears) and a **Candy cane** held in the runner's hand. They only show up, and are only worn, while the Christmas theme is on.

## Christmas theme
- New **Theme** choice in the start menu: City or Christmas (remembered; on by default from 1 Dec to 6 Jan).
- Snow falls all around, the ground and track bed are snowy, and roofs and station canopies wear snow caps.
- Buildings, lamps and canopies are hung with twinkling string lights; lamps get wreaths and the roadside trees become decorated Christmas trees.
- Trains are red and green with snow on the roof. Coins make a sleigh-bell jingle.
- Every 25-45 seconds Santa's sleigh with four reindeer (Rudolph's nose glows) flies across the sky, with sleigh bells.
- Press **1** (Christmas theme) to call Santa right away.
- Winter sky colours for the day, sunset and night cycle.

## Code split into files
- The game is no longer one big `index.html`. Styles are in `css/style.css` and the code is in six files under `js/`. The game itself plays exactly the same.

## Real music
- The game now plays the track `music/rock_rythm.mp3`. Silence at its start and end is trimmed and the ending fades into the beginning, so the loop has no gap or click.
- The generated chiptune still plays while the track loads, and stays as the fallback if the file can't be loaded.

## Pause button
- A big orange pause button (top left, under the score) freezes the game. The pause screen has Resume and Restart.
- The keys P and Esc also pause and resume. Music and sound are paused too.
- The game pauses by itself when you switch tabs or apps.

## Fairer moving trains
- A moving train now starts further away so it reaches you at the same moment a standing train of its row would. Rows with moving trains are always passable, with a free lane or a barrier you can jump or roll under.
- The lane of a moving train is kept clear in the next row, so it can no longer clip through other obstacles.

## Dizzy side bumps
- Brushing the side of a train while changing lane no longer ends the run. The runner stumbles, gets dizzy for about 1.6 seconds and is knocked back into the lane it came from. Stars circle the head, the body sways and the head lolls. You lose a little speed.
- Hitting something else while still dizzy ends the run. Head-on hits with a train or barrier still crash right away.

## Moving trains
- After the first ~150 m, about 4 in 10 trains drive toward you on their own, faster than the scenery. Their headlights flash so you can tell them apart.

## Straight arrow
- The yellow arrow on the overhead gantry is now a flat, symmetric arrow pointing straight down. It was lopsided before.

## Cartoon look
- Cel (toon) shading with flat light steps replaces the smooth lighting.
- Dark ink outlines on the character, trains, barriers, gantries, trees and nearby buildings.
- A bigger cartoon head on the character, flatter painted textures for the ground and tracks, and more saturated building and sky colors.

## Music and sound toggles
- Added a generated chiptune music loop (bass, arpeggio, drums and a lead melody). No audio files are needed.
- Two round buttons at the top right switch music and sound effects on or off independently. Your choice is remembered on your device.
- The music ducks when you crash, and pauses when you leave the tab. While music is muted nothing is scheduled, so it doesn't drain the battery.

## Graphics overhaul
- Day, sunset and night cycle as you run: a sky gradient, sun, clouds and stars, with fog and lighting that change. At night the windows light up and the street lamps glow.
- Detailed trains with windows, roof units, a windscreen, headlights, bumpers and wheels, in five color schemes.
- A striped barricade with blinking amber lamps, and a gantry with a yellow arrow and blinking red lights.
- A better character: a hoodie, backpack, cap and sneakers, with a soft shadow.
- A textured world: gravel with sleepers, a concrete platform and hazard-striped dividers, all scrolling for a stronger sense of speed.
- City details: textured buildings with shopfronts and roof props, a hazy skyline, street lamps and trees.
- Effects: dust, coin sparks and a crash burst. The camera widens its field of view with speed and tilts when you change lane. Added a vignette.
- A new menu and HUD style, and a coin counter that pops.
- Performance: merged meshes and automatic resolution scaling on slower phones.
- Fixed: a stray comment was cancelling part of the crash animation.

## Taller roll-under obstacle
- The overhead obstacle is now a tall red gantry with an open gap underneath, so it's clear you need to roll. You can't jump over it.

## Crash reaction
- Hitting a train or barrier no longer sinks the character into it. It is bumped backwards, falls onto its back, and the camera shakes.
- Fixed the crouch and the fall direction, which were rotating the wrong way.

## Better crouch
- Rolling is now a duck: the character squashes down and leans forward, and no longer falls through the tracks.

## Earlier obstacles
- The first obstacles appear within about 3 seconds of pressing Play.

## Separated lanes
- Each lane has its own track bed and rails, with raised yellow dividers between them.

## First version
- A 3-lane 3D runner with swipe and keyboard controls.
- Trains, low barriers and overhead gantries, with coins to collect.
- Increasing speed, a saved best score and generated sound effects.
