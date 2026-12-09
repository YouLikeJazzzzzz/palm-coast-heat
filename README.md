# Palm Coast Heat: Cops & Robbers

An online top-down cops-and-robbers driving game set in Port Solara, a neon beach city. It runs in the browser and is hosted for free on GitHub Pages.
<img width="630" height="500" alt="af98e4d9-ba79-43bc-a645-98fc79b0a473" src="https://github.com/user-attachments/assets/590dd3f0-2009-441c-ab35-69c06e8db591" />

## How to play

Press **Play** on the main menu. Pick a public lobby from the list, create your own (public or private), join a private one with its code, or practice solo. **Settings** has volume, camera distance, graphics, speed units, screen shake and more.

1. Open the game, type a name and press **Host a game**. You get a 5-letter room code.
2. Send friends the code, or press **Copy invite link** and send that.
3. Everyone picks **Cops** or **Robbers**. Teams can't be more than one player apart.
4. The host picks a match length and how many AI cops to add, then presses **Start match**.

**Robbers** grab money bags around the city (the yellow `$` on the map) and drive them to the green **drop-off zone**. Reach the money goal before time runs out to win. Bags further from the drop-off are worth more. The drop-off moves every 2 minutes.

**Cops** stay within a car's length of a robber for about a second to cuff them. A cuffed robber loses their bag and goes to jail for 20 seconds. Cops win if time runs out.

**Jailbreak:** a free robber who drives into the blue jail circle frees everyone inside.

**Practice solo** puts you against AI cops with no internet connection needed.

### Maps

The host picks the map in the lobby; everyone switches with them.

| Map | What's there |
|---|---|
| **Port Solara** | Neon beach city: Solara Stadium, Fountain Plaza, the lighthouse, Pier 66 Ferris wheel, Sunset Pier, the marina, lifeguard towers, Palm Gas |
| **Altstadt** | European old town: cobblestone streets, narrow alleys between the houses, the Marktplatz with market stalls and a clock tower, Burg Altstein castle, a river with bridges, the railway (watch out for the train) and the Hauptbahnhof |
| **Frostpine** | Snowy mountain town: mountains with road tunnels, the ski resort with a moving chairlift, a frozen lake (slippery!), log cabins, snowfall |
| **Dust Springs** | Desert city: open desert, red rock canyon roads between mesas, motels with neon signs, the water tower, an industrial park, gas stations |
| **Timberline** | Forest national park: dense forest you can't drive through, dirt roads, ranger stations (the jail), four campgrounds, cabins, Timber Lake with a dock, the lookout tower, the town of Pine Hollow |

Streets aren't a perfect grid: some are pedestrian plazas (T-junctions), and every L-bend is a wide sweeping curve that traffic and AI cops follow too. Park under a gas canopy to refill boost fast.

Off the road you slow down: sand about 28%, snow 22%, grass 18%, unless you run offroad, monster or hover tires. Ice has almost no grip.

### Garage (pick your ride in the lobby)

Choose a **body**, **wheels**, a **kit**, a **livery**, an **underglow** and a color. Every normal body has the same stat budget, so it's a trade-off between speed, accel, handling, weight and boost tank. Weight matters in crashes: heavy cars shove light ones and are hard to knock around.

| | Bodies |
|---|---|
| Robbers | Marlin GT, Vesper Coupe, Tortuga Van, Gator Pickup, Zip Moped, Diablo Muscle |
| Cops | Interceptor, Bruiser SUV, Hornet Bike, Hammer Armored, Undercover (robbers only see it on radar up close) |

Wheels: Street, Slicks (fast on asphalt, terrible off it), Offroad, Drift, Monster.
Robber kits: Nitro Tank, Turbo, **Ram Plate** (plow traffic out of the way like a cop), Spoiler, Light Frame.
Cop kits: Nitro Tank, Turbo, Spoiler, Light Frame, Pursuit Chip. Cops don't need a Ram Plate because every cop car has a ram.

Some exact combos are **tuned** and get bonus stats, for example Marlin GT + Slicks + Turbo (*Street King*) or Interceptor + Slicks + Turbo (*Pursuit Special*). The garage shows the tuned combo for whichever body you pick.

### Secret codes

30 codes are spray-painted around the maps: the original 10 on Port Solara, and 5 on each other map that fit the place (a royal limo in the Altstadt castle, a snowplow on the frozen lake, a dune buggy in the canyon, a Sasquatch at the end of a hidden forest trail...). Drive past fast and you only see a faint **?!** tag. Stop next to it to read the code. Enter codes in the lobby with the small **···** at the bottom. Secret parts break the stat budget, and both cops and robbers can use them. Unlocks are saved in your browser.

### Ramps, boost pads and props

Every map has jump ramps and glowing boost pads on the roads. Frostpine has a giant ski jump and Dust Springs has dirt jumps in the dunes. The four new maps are lined with things to smash: café tables and barrels in Altstadt, snowmen and ice blocks in Frostpine, oil barrels and cones in Dust Springs, hay bales and log piles in Timberline. Deer and bears wander Timberline and run from cars.

### Cops' ram cage

Every cop car has a push bar. Drive into traffic and the cars get launched into the air and land as wrecks, while the cop keeps its speed. Robbers with a Ram Plate can plow traffic the same way, but they can't shove cops. Hitting a robber shoves them sideways (lighter robbers fly further). Traffic pulls onto the sidewalk and stops when a cop gets close.

### Power-ups

Drive through a **?** crate to get one item. Press **E** (or **ITEM** on phones) to use it.

| Robbers | Cops |
|---|---|
| Oil slick: dropped behind you, cops spin out | Spike strip: dropped behind you, robbers get flat tires |
| Smoke: hides you from cop radar and AI cops | EMP: robbers near you slow down and lose their boost |
| Ghost: can't be cuffed for 3.5 s | Radar: every robber shows on the map for 6 s |
| Nitro: huge boost | Nitro: huge boost |

### Controls

| | Keyboard | Phone |
|---|---|---|
| Drive | WASD or arrows | drag on the left side |
| Boost | Shift | BOOST |
| Drift / handbrake | Space | DRIFT |
| Use power-up | E or Q | ITEM |
| City map | N | MAP |
| Scoreboard | hold Tab | TAB |
| Horn / mute | H / M | |

### Fairness rules

- Robbers carrying a bag are 8% slower, refill boost more slowly, and show up on every cop's radar. Robbers without a bag only show up for cops nearby.
- Cops refill boost a little faster.
- Robbers get 4 seconds of spawn protection after a jailbreak or release. Serving your full sentence sends you back to the beach hideout, so nobody can be cuffed again as soon as they walk out of jail.
- When cops are outnumbered, they cuff a little faster. When there are more cops than robbers, cuffing takes a little longer.
- The money goal grows with the number of robbers ($4,000 + $2,500 per robber).
- Bumping other players never damages anyone.
- Everyone in a room must run the same version. If someone gets "out of date", they hard-refresh (Ctrl+Shift+R, or Cmd+Shift+R on Mac).

## How the multiplayer works

Every game runs through a relay server: the host's browser runs the rules (loot, arrests, power-ups, the clock) and sends the state to everyone about 15 times a second; each player sends their own car position back. There is no direct browser-to-browser link any more, so joining takes about a second and works on any network (school, phone hotspot, strict routers).

By default the relay is a set of free public MQTT servers. Each player measures them when they join and keeps the fastest. For the lowest ping, set up your own free Cloudflare relay: see [relay/README.md](relay/README.md).

## itch.io

The same two files (`index.html` and `game.js`) zipped together work as an itch.io HTML game. Players on itch.io and on GitHub Pages can join each other's rooms as long as both are on the same version. Inside itch.io's frame the invite button copies the room code instead of a link.

## Files

- `index.html`: menus, lobby and end screen
- `game.js`: the whole game (city, driving, networking, match rules, rendering)
- `.nojekyll`: tells GitHub Pages to serve the files as they are

## Hosting it yourself

1. Put these files at the top of a GitHub repo.
2. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and save.
3. After a minute or two the game is live at `https://<your-username>.github.io/<repo-name>/`.

## Credits

3D car, tree and prop models: Car Kit, City Kit and Fantasy Town Kit by Kenney (www.kenney.nl), CC0. 3D rendering: three.js (MIT).
