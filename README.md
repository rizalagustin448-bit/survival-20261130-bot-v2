# Cindervale II: Survive 7 Nights

A complete original 2D top-down survival game that plays offline in a desktop
browser from static files. No network requests, no libraries, no build step —
just open `game/index.html` (served by any static server) and play.

## The game

You are the last survivor in Cindervale, a valley of pine, stone and old
magic. Gather by day, build by dusk, and hide from what hunts at night.
Survive 7 nights and see the dawn of Day 8.

- **World**: a 64×64 tile valley grown from a fixed seed (deterministic), with
  trees, rocks, berry bushes, herb patches, iron and coal veins, flax,
  carcasses, old bones, mushrooms, crystals and spring ponds — plus a bear
  cave and a wolf den as landmarks.
- **Day/night**: 150 seconds per day. Bright day, then dusk (the wolves come),
  then night (the wraiths drift). Day 8's dawn is the win screen.
- **12 resources**: wood, stone, berry, herb, iron, coal, fiber, hide, bone,
  mushroom, crystal, water.
- **8 crafts** (Q panel): campfire, wall, spike trap, torch, bow, bandage,
  shelter, furnace. Furnaces smelt iron + coal into extra iron.
- **5 beasts**: wolf (packs at dusk), wraith (night, slowed by firelight),
  bear (day, guards the cave), spider (night, spins slowing webs), boar
  (day, telegraphed charges). Walls block them, spike traps wound them,
  kills drop hide, bone, crystal and fiber.
- **Weather**: rain, fog and snow roll in on a timer; rain and snow drain
  warmth, fog hides the treeline.
- **Survival**: hunger drains (eat berries with F), warmth falls at night and
  in bad weather (stand by a fire, light a torch, raise a shelter). Starving
  or freezing hurts. Bandages (hotbar 5) heal 30 health.
- **HUD**: big top bars (HEALTH / HUNGER / WARMTH), day + clock + weather,
  objective line, left inventory panel with all 12 resources, bottom hotbar
  (5 slots), top-right minimap, toast messages, floating pickup text.
- **Sound**: fully synthesized WebAudio — wind, fire crackle, wolf howls,
  wraith whispers, gather pops, hit thuds, a dawn fanfare. No audio files.
- **Save**: the run autosaves every 30 s (localStorage, guarded) and can be
  resumed from the title screen.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrows | Move |
| E | Gather the nearest node |
| Q | Open / close the crafting panel (↑ ↓ select, Enter craft) |
| Space | Attack (axe swing, or arrow once a bow is crafted) |
| F | Eat a berry (+30 hunger) |
| 1–5 | Hotbar: torch / campfire / wall / spike trap / bandage |
| Mouse click | Place the selected hotbar build (or start the game) |
| R | Play again after a win or a death |

## Screenshots

The four screenshots in `screenshots/` are real renders of this code in a
headless browser, staged deterministically with `?shot=…`:

- `1-cover.jpg` — bright Day 1: camp built, a wolf closing in.
- `2-night.jpg` — Night 2: firelight, a wraith in the dark.
- `3-craft.jpg` — Day 3: the crafting panel open, a full inventory.
- `4-dawn.jpg` — the win screen: dawn of Day 8, with run statistics.

## Layout

```
main.ts                  hand-in program: copies game/ + screenshots/ to /output,
                         writes /output/dossier.json via vendor/makefun-game.ts
vendor/makefun-game.ts   the kit's dossier library, unchanged
game/
  index.html             the page (canvas 1280×720, one module script)
  style.css              page chrome
  src/
    config.js            every tunable number: resources, recipes, beasts
    random.js            seeded RNG (mulberry32) and helpers
    state.js             the single game state object
    world.js             fixed-seed generation + gathering
    player.js            movement, hunger, warmth, eating, healing, attacks
    beasts.js            the 5 beasts: spawns, AI, walls, traps, loot
    weather.js           rain / fog / snow fronts and their effects
    crafting.js          the 8 recipes and placing builds
    inventory.js         resources, costs, the hotbar
    hud.js               top bars, inventory panel, hotbar, craft panel
    minimap.js           the valley shrunk into the top-right corner
    particles.js         embers, sparks, rain, snow, fog, motes
    audio.js             WebAudio synth: wind, fire, howls, chimes
    render.js            world, nodes, beasts, player, lighting, screens
    input.js             keyboard + mouse
    daynight.js          the 150-second clock and scheduled spawns
    save.js              localStorage save / load (guarded)
    shots.js             deterministic screenshot staging (?shot=…)
    main.js              the game loop and wiring
screenshots/             4 real renders, 1280×720 JPEG
LICENSE                  SPDX-License-Identifier: MIT
```

## Play locally

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# out/ holds game/, screenshots/ and dossier.json
```

## License

SPDX-License-Identifier: MIT
