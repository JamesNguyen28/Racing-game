# Wetline Racing

A 3D motorsport simulator for the browser: two GT racers (rear- and front-engined), a hybrid supercar, a Le Mans prototype, a single-seater and a superbike on 13 circuits: Monaco, Hanoi, Le Mans, Spa and nine invented ones built around the handling modes, with live weather that changes how the tyres behave. It runs on a MacBook, phone or tablet and works offline once installed.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Needs Node 20.19 or newer. `npx vite build --mode solo` writes one self-contained `dist-solo/index.html` that opens by double-clicking.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New > Project**, import the repository and press **Deploy**. `vercel.json` already sets the build.

## Install for offline play

Open your Vercel address once while online and wait for the menu. Then:

- **iPhone or iPad (Safari):** Share > Add to Home Screen.
- **Android (Chrome):** menu > Install app.
- **MacBook (Chrome or Edge):** install icon in the address bar. **Safari:** File > Add to Dock.

Start the installed app once while online. After that it needs no connection.

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Steer, throttle, brake | Arrows or WASD | Left stick, RT, LT |
| Camera | C | Y |
| Gears | E up, Q down | RB, LB or X |
| Drift, handbrake | Space | B |
| Look back | B | |
| Nitro (tap) | Shift or N | A |
| Pit board | T, then 1 to 6 (0 cancels) | D-pad up, then down to step through (left cancels) |
| Reset to track | R | View |
| Racing line | L | |
| Pause, change weather | P or Esc | Menu |

Touch: hold Go, Brake and Drift, tap Nitro; steer with buttons, a slider or tilt (Settings). A thumb can slide from one button to the next. Phones and tablets always play sideways: the screen is locked where the browser allows it, and otherwise the page turns itself (`src/turn.js`).

## Graphics

Settings has Auto, Low, Medium, High, Ultra and, on computers, **Experimental**: light bounces between surfaces, parts cast small contact shadows, the dry road reflects cars and lamps at shallow angles, edges are smoothed over several frames, and the picture goes through a camera lens with exposure that adapts and a blurred background in the garage and photo mode. It needs a strong graphics chip. The game lowers its resolution by itself when frames take too long.

## How the weather works

- **Season, latitude and hour** set the real sun position, air temperature and track temperature.
- **Rain** builds a water film in millimetres. It drains, evaporates and is cleared from the racing line by traffic. Puddles in the road shader and in the tyre model come from the same function, so what you see is what you feel.
- **Tyres** have a surface and a core temperature. Sliding heats them; air, water and speed cool them. Each compound has its own temperature window and its own grip curve against water depth. Too much speed on standing water aquaplanes.
- In the wet, the rubbered racing line is slightly slippier than the rest of the road, as in real life.
- **Snowstorm** is the hardest weather: gusts push the car sideways, snow streams across the road and it is hard to see far. Tunnels give shelter. Fit winter tyres.
- Rivals obey the same grip numbers.

## Racing

- **Pit stops** happen on the move. T or the Pit button opens a board on the right with the advised tyre already picked; choose another while you drive. The car gets its new tyres and any repairs as it crosses the line, at full speed.
- **Time trial** saves your best lap on each track and vehicle and replays it as a see-through ghost. Turn it off in the Race tab. Laps with track-limit warnings or resets are not saved.
- **Handling** has four modes in the Race tab. **Arcade** (the default) has its own model for cars and the motorbike: more grip, quicker steering and no spins. **Drift** has a loose tail: hold the steering on full power or press the button and the car slides, then steer and hold it on the throttle. Opposite steering straightens it; with the button held it swings into the next slide. **Grip** corners on rails: no slides, and the button becomes a pivot for very tight turns. Hard cornering charges a slingshot that fires when you straighten up. **Simulation** is the full tyre model with Casual, Sport and Pro aids; the motorbike can fall. The brake only ever slows the car. Each keeps its own lap records and ghosts.
- **Drifting** (Arcade): above 40 km/h, hold Drift and steer. Hold the steering to set the line, and steer fully the other way to swing the slide over. Let go of Drift to straighten up with a boost. The longer the slide, the bigger the boost, in three stages. Slides score points, chained slides multiply them, touching a wall loses them, and sliding refills the nitro.
- **Gears and throttle** are in the Race tab and Settings. Gears can be automatic or manual, with Gear + and Gear - buttons on touch screens. On touch screens the throttle is manual by default: nothing moves until you hold Go.
- **My cars** (Machine tab) loads a `.glb` model, or a `.zip` containing one. The game finds the wheels, scale and exhausts itself. The file stays in that browser and is never uploaded. "Drives like" picks its physics, including a 1,001 hp hybrid supercar with driven front wheels.
- **Đèo Mây** is a 4.3 km mountain road: a climb to the summit, then six linked hairpins down past lanterns and timber houses. Choosing it sets the time to 21:30; change it in the Conditions tab. In Arcade, the best drift score for one lap is saved for each track and vehicle.
- **Spectators** are 3D models in the grandstands and along the fences. They wave, turn to follow your car, and dress for the season and the rain. Marshals wear orange.
- **Nitro**: tap once to light it and it burns until the bottle is empty or you brake. Tap again for stage 2 and 3: more push, shorter burn. Stage 1 burns blue, 2 cyan, 3 amber and a perfect nitro violet. While stage 1 burns, tap inside the purple window on the gauge for a perfect nitro: top power at the slow burn rate. The gauge sits above the road ahead; three ticks count down to the window, then the bar lights up, says "Tap now" and a bell rings until it closes. Each stage has its own, richer sound, and a perfect nitro plays a run of bells. Streaks, a ring of light and stretched edges show the push; the bar counts the speed gained, and hard braking turns the effect red and inwards. Settings has a switch for it ("Speed effects"). Drifts, near misses, slipstreams and nitro strips refill it. Turn it off in the Race tab; lap records are kept separately with it on and off.
- **Tracks** are grouped by handling. Monaco, Hanoi, Le Mans and Spa are general: the three arcade modes get a wider road there wherever the surroundings leave room, and Simulation keeps the real width. Vịnh Ngọc and Sài Gòn Neon are made for Arcade, Đèo Mây, Cảng Sóng and Rừng Phong for Drift, Cyclone Bowl and Edelhorn for Grip, Valdora and Nordwald for Simulation. Picking one of these also picks its handling; the Race tab changes it back.
- **Style** (Machine tab), all free: any body colour, seven paint finishes, wheel colours, underglow and tyre smoke colours, race number, stripes on or off. Saved for each machine.
- **Nitro strips** lie on the road at Monaco, Hanoi, Le Mans and Spa, seven to eighteen to a lap: after corners on the clean exit, and off the racing line on the straights. Each gives a third of a bottle and is spent for six seconds. They are the blue dots on the map. Rivals use them too.
- **Drift grades**: a finished slide is graded Good, Great or Perfect and refills the nitro.
- **Machine stats** in the Machine tab are measured with the game's own physics by `tools/measure.js`, for the handling mode you have chosen. Run it again after tuning a vehicle.
- **Free camera**: the last view on the camera button. Drag to look around, pinch or scroll to zoom. From the pause menu it can also leave the car (two fingers, right-drag or WASD).
- **Phones** are played sideways, however the device is held. On Android, starting a race also goes full screen.
- **Nitro on screen**: streaks and a glow at the edges, stronger with every stage. Stage 1 is a few thin streaks, 2 adds more and longer ones, 3 is a dense rush with rays, and a perfect nitro flickers in violet and white. Settings has a switch for it.
- **Rivals** play by your rules: the same nitro tank with the same stages and perfect window, the same boosts for drifting or hard cornering, the same slipstream and nitro strips. Difficulty sets how well they use them, how close to the limit they drive, how late they brake, how hard they attack and defend, how much room they leave and how often they make mistakes. Before each race the game works out a good driver's lap for that track, machine and handling mode and tunes the field against it, so a level is about as hard everywhere. They are never sped up because you are ahead; on Easy and Medium a leader far in front eases off a little.
- **Listen to the tyres.** A low scrub starts at about two thirds of the grip, a squeal rises to the limit, and a rough falling tear means you are past it. Front tyres sound higher than rear tyres. A shriek is a locked wheel. In standing water you hear hiss instead.

## Corner arrows

Rows of glowing boards stand on the outside wall of every real corner and point the way the road goes. Amber is a medium corner, red a tight one. Light runs along them, the next corner is the brightest, and it flashes faster when you arrive too quickly. They are experimental and off by default; switch them on in Settings, Display. They work on every circuit and in every handling mode.

## Settings screen

Settings fills the screen: tabs on top, one line per setting, and what the chosen line does beside it. The picture behind it is a drawn dusk with the circuit you picked. Nothing is an image file.

| Tab | What you can set |
|---|---|
| Graphics | Quality, motion blur, speed effects. A new quality loads when you leave Settings, or after the race if you changed it while paused |
| Sound | Master volume, and engine, effects and menu on their own |
| Controls | Gears, throttle and touch steering (touch screens), steering sensitivity, stick dead zone, vibration |
| Camera | View, field of view, chase distance, shake |
| Display | km/h or mph, Clean or Full display, display size, button size and visibility (touch screens), floating display, racing line, corner arrows (experimental, off by default) |

Every menu works by touch, mouse, keys and controller: arrows or D-pad to move, Enter or A to select, Esc or B to go back, Q and E or the shoulder buttons to change tab. You can hear and see a change in Settings at once, but it is only kept when you save it: S on a keyboard, X on a controller, or the Save button. Leaving with unsaved changes asks whether to save them. What you save stays on the device. Screens, lists and values move as you go; a device set to reduce motion gets them without the movement.

## Graphics settings

| Setting | What it adds |
|---|---|
| Low | Tree cards only, no shadows |
| Medium (phones and tablets by default) | Soft shadows, nearby 3D trees, grass, rain splashes |
| High (computers by default) | Distance-softened shadows, volumetric fog, ambient occlusion, sun shafts, motion blur, live paint reflections, mirrored wet road |
| Ultra | More of everything, sharper shadows |

The game lowers its resolution, then its heaviest effects, when a device cannot keep up.

Motion blur has its own switch in Settings. Phones and tablets leave out motion blur and live paint reflections at every setting; the paint reflects the sky there instead.

## How it stays fast

| Technique | Where |
|---|---|
| Frustum culling | Scenery is cut into chunks; instanced rivals and nearby trees are tested by hand (`fleet.js`, `nature.js`) |
| Occlusion culling | `Culler` in `bake.js`: a height map of the circuit decides which chunks each 40 m of road can see. Worked out ahead of the car, then cached |
| Draw-call batching | Buildings, barriers and props merge into chunks that share one material; rivals and wheels are instanced (`fleet.js`) |
| Trim sheet | `sheet.js`: facades, concrete and metal share one 512 x 4096 texture set, painted at load |
| Level of detail | Three car bodies, two wheels, three terrain grids, mesh trees near and cards far |
| Billboard impostors | Distant trees are cards baked from the 3D models with normals, so they light correctly |
| Light baking | `Baker` in `bake.js`: sun visibility, open sky and street-lamp light for the whole map, baked on the GPU and refreshed as the sun moves |
| Object pooling | Particles live in a ring buffer, rivals are reused between races, per-frame maths reuses scratch objects |
| Mesh quantisation | Scenery, terrain, trees and cars use 8- and 16-bit vertex data |

## How it looks the way it does

| Technique | Where |
|---|---|
| Procedural noise | One 256 x 256 lattice in `shared.js` feeds clouds, puddles, ground and fog |
| Displacement | Sea waves move real vertices; gravel, soil and verge use parallax occlusion from `surface.webp` (High and Ultra) |
| Normal and roughness maps | Road, ground, bark, facades, tyres and car body |
| Soft shadows | `softShadows` in `env.js`: blur grows with distance from the object casting the shadow |
| HDR lighting | The live sky is captured into an HDR environment map, so reflections follow the hour and weather |
| Subsurface scattering | Leaves and grass glow when the sun is behind them |
| Particles | `Particles` and `Splash` in `fx.js`, animated on the GPU |
| Volumetric clouds | `clouds.js`: clouds marched through 3D noise made on the GPU, redrawn a strip at a time (Medium and up) |
| Gloss paint, rain on the bodywork | `paint.js`: lacquer over flake, beads and runs of water that follow gravity and speed; Low and Medium use one layer of larger drops |
| Floating race display | `sway` in `main.js`, switch in Settings |
| Clean race display (default) or Full, in Settings | `.clean` block at the end of `style.css`, `say` classes in `hud()` in `main.js` |
| Exhaust smoke, nitro light | `exhaust` in `main.js`, `Flames` in `fx.js` |
| Volumetric fog | `Volume` in `fx.js`: marched through the shadow map, so trees and buildings cut shafts through it |
| Motion blur, ACES tone mapping | `Post` in `fx.js` |

## Code map

| File | Job |
|---|---|
| `src/layouts.js` | The invented circuits as corner lists, and the generator that turns them into road, heights and land |
| `src/track.js` | Track list and groups, centreline, barriers, racing-line solver, speed profile |
| `src/conditions.js` | Weather, water balance, temperatures, tyre compounds |
| `src/physics.js` | Four-wheel car model, arcade model for cars and motorbike (`arcade`, with one block per core and its numbers in `CORE`), motorcycle model, tyre heat and wear |
| `src/ai.js` | Rivals (`plan`, `update`) and the autopilot. `LV` holds what each difficulty does |
| `src/ghost.js` | Best-lap recording and ghost car |
| `src/specs.js` | Vehicle data. Start here to tune or add a vehicle |
| `src/world.js`, `src/env.js`, `src/textures.js` | Scenery, sky, light, rain, generated textures |
| `src/crowd.js` | Spectators: instanced models in three levels of detail, far cards drawn from the same models, clothing and animation shaders |
| `src/nature.js` | Trees (meshes near, lit cards far), undergrowth, grass blades, wildflowers. The thirteen plants are grown by `tools/bake/trees.js` and baked with `tools/bake_leaves.py`, then `tools/bake_nature.py` |
| `src/closed.js` | Halcyon GT and Aubrac prototype: materials, liveries, cockpit, arms |
| `tools/car/` | The modelling scripts for the vehicles (Python with Blender's `bpy`). `build.py` makes the four closed cars (`more.py` holds the Tarrano and Halvard), `pack.mjs` compresses models for `src/wlm.js`, `f1.py` the single-seater, `moto.py` the superbike, `bake.mjs` packs them. `people.py` models the spectators |
| `src/shared.js` | Noise, shared shader uniforms, scratch pools |
| `src/bake.js` | Height map, light baking, occlusion culling |
| `src/sheet.js` | Trim sheet painter |
| `src/fleet.js` | Instanced rivals and wheels, far car bodies |
| `src/open.js` | Single-seater and superbike: materials, liveries, cockpit, rider |
| `src/vehicles.js` | Builds each vehicle, wheels |
| `src/wlm.js` | Unpacks the compressed models |
| `src/xp.js` | Experimental graphics: bounced light, contact shadows, road reflections, temporal anti-aliasing, lens |
| `src/arrows.js` | Glowing arrow boards on the outside of corners |
| `src/settings.js`, `src/menu.css`, `src/art.js` | Settings screen, the look of all menus, the dusk picture |
| `src/turn.js` | Keeps phones and tablets in landscape |
| `src/rush.js` | Speed effects: streaks, ignition ring, edge light |
| `src/pads.js` | Nitro strips: where they go and how they look |
| `src/paint.js` | Gloss paint and rain drops |
| `src/garage.js` | My cars: reads and stores models you load |
| `src/clouds.js` | Volumetric clouds |
| `src/assets.js`, `src/assets/` | Asset loader and baked models and textures |
| `src/audio.js` | Synthesised engine, tyre, wind and rain sound |
| `src/fx.js` | Post-processing (ambient occlusion, bloom, motion blur, sun shafts), wet-road mirror, live paint reflections, particles, volumetric fog |
| `src/main.js`, `src/ui.js`, `src/input.js` | Game loop, menus and HUD, controls |
| `tools/` | Scripts that baked `src/data` from public geodata and `src/assets` from open models and textures |

Code is MIT licensed. Track data has its own licences: see [DATA.md](DATA.md). Vehicles and trackside brands are invented. This project is not affiliated with any circuit, manufacturer or championship.
