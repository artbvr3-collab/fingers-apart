/* The line between two browsers. The server only introduces them (Rooms in serve.py): a guest hands in an offer, the host answers it, and
   from then on everything goes directly, encrypted by the browser. Two channels: `state`, where a lost packet is not sent again, because the
   next one is newer, and `word`, where everything arrives in order. The host keeps asking for new offers, so a guest who has reloaded the
   page or lost the line gets back in; the guest goes on trying by itself. A friend gets the code of the room for its password (enter()). Knows
   nothing of the game. */
const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }], GATHER = 2000, OPEN = 12000, PAUSE = 2000, WAIT = 20, QUIET = 3000, GONE = 8000, FULL = 65536;   // who tells a browser its address from outside; ms to collect addresses, until the line has to stand, before the next try; seconds the server holds a question; ms of silence after which somebody else may take the place, and after which a guest dials anew; bytes waiting to be sent, more and a state is left out
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const word = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

/* the password a friend was told: gives the code of the room, or why not: 'wrong', 'often' (too many wrong ones, wait a minute), 'server' */
export async function enter(pass) {
  try { const r = await fetch('/net/enter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pass }), signal: AbortSignal.timeout(15000) }); if (r.ok) return { code: (await r.json()).code }; return { why: r.status === 404 ? 'wrong' : r.status === 429 ? 'often' : 'server' }; } catch { return { why: 'server' }; }
}

export class Link {
  /* on: { open(), state(text), word(text), down(), trouble(why): 'nobody' there is no such room, 'blocked' the two cannot reach each other, 'server' }
     key: that of the host, who comes back with it after a reload; pass: the password for the next one who wants in, only the host has it */
  constructor(role, code, on, key = word(20)) { Object.assign(this, { role, code, on, key, pass: '', pc: null, up: false, over: false, heard: 0 }); role === 'host' ? this.host() : this.guest(); }
  async ask(body, wait = WAIT) {
    const r = await fetch(`/net/${this.code}/${this.role}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, wait }), signal: AbortSignal.timeout((wait + 15) * 1000) }); if (r.status === 404) return null; if (!r.ok) throw new Error(`the server says ${r.status}`); return r.json();
  }
  send(kind, text) { const c = this[kind + 'Line']; if (!this.up || c?.readyState !== 'open' || kind === 'state' && c.bufferedAmount > FULL) return false; try { c.send(text); return true; } catch { return false; } }

  /* one connection; the one before is dropped */
  dial() {
    this.drop(); const pc = this.pc = new RTCPeerConnection({ iceServers: STUN }), mine = () => this.pc === pc, state = pc.createDataChannel('state', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }), say = pc.createDataChannel('word', { negotiated: true, id: 1 });
    this.stateLine = state; this.wordLine = say; const open = () => { if (mine() && !this.up && state.readyState === 'open' && say.readyState === 'open') { this.up = true; this.heard = performance.now(); this.on.open(); } }, gone = () => { if (mine()) this.drop(); };
    for (const [c, kind] of [[state, 'state'], [say, 'word']]) { c.onopen = open; c.onclose = gone; c.onmessage = e => { if (!mine() || typeof e.data !== 'string' || e.data.length > 4096) return; this.heard = performance.now(); this.on[kind](e.data); }; }
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) gone(); }; return pc;
  }
  drop() { const { pc, up } = this; this.pc = null; this.up = false; if (pc) { pc.onconnectionstatechange = null; pc.close(); } if (up) this.on.down(); }
  close() { this.over = true; this.drop(); }
  /* the own description with all addresses in it, so that one message is enough */
  async describe(pc, make) {
    await pc.setLocalDescription(await make()); if (pc.iceGatheringState !== 'complete') await Promise.race([sleep(GATHER), new Promise(r => { pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') r(); }; })]); return pc.localDescription.sdp;
  }

  async host() {
    let seen, answer; while (!this.over) {
      try {
        const r = await this.ask({ key: this.key, seen, answer, pass: this.pass }); answer = undefined; if (r?.pass) this.pass = r.pass; if (this.over || !r?.offer) continue; const { id, sdp } = r.offer;
        if (this.up && performance.now() - this.heard < QUIET) { await sleep(PAUSE / 2); continue; }   // the place is taken: the offer stays where it is, and counts if that one is gone
        seen = id; const pc = this.dial(); await pc.setRemoteDescription({ type: 'offer', sdp }); answer = { id, sdp: await this.describe(pc, () => pc.createAnswer()) };
      } catch (e) { if (this.over) return; if (!this.up) this.on.trouble('server', e); await sleep(PAUSE); }
    }
  }
  async guest() {
    while (!this.over) {
      try {
        const id = word(12), pc = this.dial(), sdp = await this.describe(pc, () => pc.createOffer()); let r = await this.ask({ id, sdp }); if (this.over) return;
        if (!r) { this.on.trouble('nobody'); await sleep(PAUSE); continue; } if (!r.answer) r = await this.ask({ id }); if (this.over) return; if (!r?.answer) { this.on.trouble('nobody'); continue; }
        await pc.setRemoteDescription({ type: 'answer', sdp: r.answer }); for (const end = performance.now() + OPEN; !this.up && this.pc === pc && performance.now() < end;) await sleep(100);
        if (!this.up) { if (!this.over) this.on.trouble('blocked'); await sleep(PAUSE); continue; } while (this.up && this.pc === pc) { await sleep(250); if (this.up && performance.now() - this.heard > GONE) this.drop(); }
      } catch (e) { if (this.over) return; this.on.trouble('server', e); await sleep(PAUSE); }
    }
  }
}
