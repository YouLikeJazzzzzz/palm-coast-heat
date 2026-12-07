# Palm Coast Heat relay (optional, free, much faster)

Out of the box the game uses free public MQTT servers to connect players. They work everywhere, but they're shared with
thousands of other apps and can be far away, so ping is often 150-300 ms.

This folder is a tiny relay you can run on **Cloudflare's free plan**. It usually gets ping under 100 ms and players
join in under a second. It costs nothing for a hobby game (the free plan allows 100,000 Durable Object requests a day,
and every 20 WebSocket messages count as one request, which is roughly 50+ hours of 4-player matches a day).

## Set it up (5 minutes, once)

1. Make a free account at https://dash.cloudflare.com/sign-up
2. On your Mac, open Terminal in this `relay` folder and run:

   ```
   npx wrangler login
   npx wrangler deploy
   ```

   The last line prints your relay's address, something like `https://pch-relay.yourname.workers.dev`.
3. Open `index.html` (in the folder above this one) and put that address on this line, with `wss://` instead of `https://`:

   ```
   window.PCH_RELAY=window.PCH_RELAY||"wss://pch-relay.yourname.workers.dev";
   ```

4. Commit and push (and re-upload the zip to itch.io). Everyone must hard-refresh.

Every copy of the game with the same `PCH_RELAY` can play together. Copies without it use the public servers, so
make sure the GitHub version and the itch.io version both have the line.

To check it's running, open the `https://...workers.dev` address in a browser: it should say "Palm Coast Heat relay is running."
