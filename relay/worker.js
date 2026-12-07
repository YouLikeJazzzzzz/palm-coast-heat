// Palm Coast Heat relay: a tiny pub/sub server on Cloudflare (free plan).
// Each room code gets its own Durable Object. Players connect to wss://<your-worker>/room/CODE,
// send {"s":topic} to subscribe and {"p":topic,"m":text} to publish; everyone else subscribed gets {"t":topic,"m":text}.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.headers.get('Upgrade') !== 'websocket')
      return new Response('Palm Coast Heat relay is running.', { headers: { 'access-control-allow-origin': '*' } });
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9]{1,12})$/);
    if (!m) return new Response('Use /room/CODE', { status: 400 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1].toUpperCase()));
    return stub.fetch(req);
  }
};

export class Room {
  constructor(ctx) { this.ctx = ctx; this.subs = new Map(); }
  subsOf(ws) {                                   // subscriptions survive hibernation in the socket's attachment
    let s = this.subs.get(ws);
    if (!s) { s = new Set((ws.deserializeAttachment() || {}).subs || []); this.subs.set(ws, s); }
    return s;
  }
  async fetch() {
    if (this.ctx.getWebSockets().length >= 40) return new Response('Room full', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ subs: [] });
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 65536) return;
    let d; try { d = JSON.parse(msg); } catch (e) { return; }
    if (typeof d.s === 'string') {
      const s = this.subsOf(ws);
      if (s.size < 8) { s.add(d.s); ws.serializeAttachment({ subs: [...s] }); }
      return;
    }
    if (typeof d.p === 'string' && typeof d.m === 'string') {
      const out = JSON.stringify({ t: d.p, m: d.m });
      for (const w of this.ctx.getWebSockets()) {
        if (w === ws) continue;
        if (this.subsOf(w).has(d.p)) { try { w.send(out); } catch (e) {} }
      }
    }
  }
  webSocketClose(ws, code) { this.subs.delete(ws); try { ws.close(code, 'bye'); } catch (e) {} }
  webSocketError(ws) { this.subs.delete(ws); }
}
