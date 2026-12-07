# Palm Coast Heat: Cops & Robbers

An online top-down cops-and-robbers driving game set in Port Solara, a neon beach city. It runs in the browser and is hosted for free on GitHub Pages.

## How to play

1. Open the game, type a name and press **Host a game**. You get a 5-letter room code.
2. Send friends the code, or press **Copy invite link** and send that.
3. Everyone picks **Cops** or **Robbers**. Teams can't be more than one player apart.
4. The host picks a match length and how many AI cops to add, then presses **Start match**.

**Robbers** grab money bags around the city (the yellow `$` on the map) and drive them to the green **drop-off zone**. Reach the money goal before time runs out to win. Bags further from the drop-off are worth more. The drop-off moves every 2 minutes.

**Cops** stay within a car's length of a robber for about a second to cuff them. A cuffed robber loses their bag and goes to jail for 20 seconds. Cops win if time runs out.

**Jailbreak:** a free robber who drives into the blue jail circle frees everyone inside.

**Practice solo** puts you against AI cops with no internet connection needed.

### Controls

| | Keyboard | Phone |
|---|---|---|
| Drive | WASD or arrows | drag on the left side |
| Boost | Shift | BOOST |
| Drift / handbrake | Space | DRIFT |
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

## How the multiplayer works

GitHub Pages can only host files, so there is no game server. Players connect in one of two ways, picked automatically:

1. **Direct link (tried first).** Browsers connect to each other over WebRTC using [PeerJS](https://peerjs.com). PeerJS's free public service introduces the browsers, and then game data goes straight between them. This is the fastest option, but many home routers, phone carriers and school networks block it.
2. **Relay (automatic fallback).** If the direct link hasn't connected within about 6 seconds, the game switches to free public MQTT servers ([EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker), [HiveMQ](https://www.hivemq.com/public-mqtt-broker/) and Eclipse) over secure WebSockets. That's ordinary web traffic that almost every network allows. The host listens on all of them, and each player uses whichever answers fastest. The game has its own small MQTT client built on the browser's standard WebSocket, so it works the same in Chrome, Safari, Firefox and Edge. To keep the free servers from throttling the game, the host sends one shared snapshot 10 times a second to everyone on the relay, and relay players send their position 12 times a second. The lobby shows each player's ping and whether they're on the relay.

- The **host's browser runs the match rules**: loot, arrests, jail, deliveries, timer and AI cops. If the host closes the tab, the match ends for everyone.
- Each player drives their own car locally, so driving feels instant, and sends its position to the host 20 times a second. The host sends everyone a snapshot 15 times a second. That works out to about 5 KB/s per player.
- Positions travel on a separate "fast" channel where a lost packet is just skipped. Joins, arrests and the match start/end go on a reliable channel, so they always arrive.
- Other players' cars are drawn slightly in the past (about 0.15 s) using the time each position was recorded, so they move smoothly even when packets arrive unevenly.
- Every player pings the host once a second (the ping shows at the top of the screen). Nobody is dropped unless they've been silent for 30 seconds.
- If the host switches to another tab, the match keeps running in the background for everyone else.
- If the frame rate drops, the game switches to lighter graphics automatically.
- Traffic and pedestrians are scenery that each player simulates separately, so two players won't see the same civilian cars.
- Up to 12 players per room.

**Known limits:** both the PeerJS service and the public MQTT relays are free shared services with no guarantee of uptime, so a room can occasionally fail to open. Wait a minute and try again. The relay adds some delay (usually 50 to 200 ms). The relay servers are public, so anyone who knows a room code could in theory send messages into that room. That's fine for playing with friends, but don't use it for anything private.

## Files

- `index.html`: menus, lobby and end screen
- `game.js`: the whole game (city, driving, networking, match rules, rendering)
- `.nojekyll`: tells GitHub Pages to serve the files as they are

## Hosting it yourself

1. Put these files at the top of a GitHub repo.
2. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and save.
3. After a minute or two the game is live at `https://<your-username>.github.io/<repo-name>/`.
