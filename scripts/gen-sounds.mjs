// Generates the focus sound loops (seamless, 16 s, 22.05 kHz mono WAV) into assets/sounds.
// Run: node scripts/gen-sounds.mjs
import fs from 'fs';

const SR = 22050, SEC = 16, N = SR * SEC, FADE = SR; // 1 s crossfade makes the loop seamless
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };

function wav(name, data) {
  const buf = Buffer.alloc(44 + data.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + data.length * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(data.length * 2, 40);
  let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
  const k = 0.7 / (peak || 1);
  data.forEach((v, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * k)) * 32767), 44 + i * 2));
  fs.writeFileSync(`assets/sounds/${name}.wav`, buf);
  console.log(name, (buf.length / 1024).toFixed(0) + ' KB');
}
// render N + FADE samples, then fold the tail over the head so the end flows into the start
function loop(gen) {
  const raw = new Float64Array(N + FADE);
  for (let i = 0; i < raw.length; i++) raw[i] = gen(i);
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) out[i] = raw[i];
  for (let i = 0; i < FADE; i++) { const t = i / FADE; out[i] = raw[i] * Math.sqrt(t) + raw[N + i] * Math.sqrt(1 - t); }
  return out;
}
const lp = (a) => { let y = 0; return x => (y += a * (x - y)); };
const hp = (a) => { let y = 0, px = 0; return x => { y = a * (y + x - px); px = x; return y; }; };

// Brown noise: deep, even rumble
{ let b = 0; wav('brown', loop(() => { b = (b + 0.02 * rnd()) / 1.02; return b * 3.5; })); }

// Rainfall: bright hiss plus random close drops
{
  const f1 = lp(0.5), f2 = hp(0.97), drops = [];
  wav('rain', loop(i => {
    let v = f2(f1(rnd())) * 0.5;
    if (Math.random() < 0.0016) drops.push({ t: 0, a: 0.2 + Math.random() * 0.6, f: 2000 + Math.random() * 3000 });
    for (let j = drops.length - 1; j >= 0; j--) { const d = drops[j]; v += Math.sin(d.t * 2 * Math.PI * d.f / SR) * d.a * Math.exp(-d.t / 120); if (++d.t > 900) drops.splice(j, 1); }
    return v;
  }));
}

// Ocean: brown-ish noise in slow swells (4 per loop so it stays seamless)
{ const f = lp(0.08), g = lp(0.4); wav('ocean', loop(i => { const sw = Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N / 4)), 1.6); return (f(rnd()) * 3 * (0.25 + sw) + g(rnd()) * 0.25 * sw); })); }

// Pine wind: airy band of noise with a slow gust
{ const a = lp(0.12), b = hp(0.9); wav('wind', loop(i => { const gust = 0.55 + 0.45 * Math.sin(2 * Math.PI * i / (N / 2)) * Math.sin(2 * Math.PI * i / (N / 3)); return b(a(rnd())) * gust * 2; })); }

// Café: low murmur (band noise with syllable-rate wobble) and a few cup clinks
{
  const a = lp(0.06), b = hp(0.95), clinks = [];
  wav('cafe', loop(i => {
    const wob = 0.6 + 0.4 * Math.sin(i / SR * 2 * Math.PI * 3.1) * Math.sin(i / SR * 2 * Math.PI * 0.7);
    let v = b(a(rnd())) * 3 * wob + rnd() * 0.02;
    if (Math.random() < 0.00004) clinks.push({ t: 0, f: 2400 + Math.random() * 1800 });
    for (let j = clinks.length - 1; j >= 0; j--) { const c = clinks[j]; v += Math.sin(c.t * 2 * Math.PI * c.f / SR) * 0.25 * Math.exp(-c.t / 1500); if (++c.t > 6000) clinks.splice(j, 1); }
    return v;
  }));
}
