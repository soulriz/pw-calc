// Share links: the whole build in the URL hash, so no server is needed.
// #s=… : the build packed into short arrays (pack/unpack below), deflated, base64url. #b=… : older links, plain JSON.
import { ACTIVE_SLOTS, CLASSES } from './constants';
import type { BuildState, Gear } from './types';

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pipe = async (data: BlobPart, t: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(t)).arrayBuffer());

type P = unknown[];
const CLS = Object.keys(CLASSES);
// "i123" -> 123 (most items), stones "s45" -> 45, empty socket -> 0; other ids stay strings
const num = (id: string | null, p: string) => (id == null ? 0 : id.startsWith(p) && /^\d+$/.test(id.slice(1)) ? +id.slice(1) : id);
const str = (v: unknown, p: string) => (typeof v === 'number' ? (v ? p + v : null) : String(v));
const trim = (a: P) => { while (a.length && (a[a.length - 1] == null || (Array.isArray(a[a.length - 1]) && !(a[a.length - 1] as P).length))) a.pop(); return a; };
const flat = (o: Record<string, unknown>, key = (k: string) => +k) => Object.entries(o).flatMap(([k, v]) => [key(k), v]);
const pairs = (a: unknown) => { const r: [unknown, unknown][] = []; if (Array.isArray(a)) for (let i = 0; i + 1 < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };

const packGear = (g: Gear): P => trim([num(g.id, 'i'), g.r, g.n, g.s.map(x => num(x, 's')), g.a, flat(g.v ?? {}), g.c.flatMap(c => [c.k, c.v]), g.m]);
const unpackGear = (a: P): Partial<Gear> => ({
  id: str(a[0], 'i') ?? '', r: Number(a[1]) || 0, n: Number(a[2]) || 0,
  s: Array.isArray(a[3]) ? a[3].map(x => str(x, 's')) : [], a: Array.isArray(a[4]) ? a[4].map(Number) : [],
  c: pairs(a[6]).map(([k, v]) => ({ k: String(k), v: Number(v) })),
  ...(pairs(a[5]).length ? { v: Object.fromEntries(pairs(a[5]).map(([k, v]) => [Number(k), Number(v)])) } : {}),
  ...(typeof a[7] === 'string' ? { m: a[7] } : {}),
});

export function pack(b: BuildState): P {
  return trim([CLS.indexOf(b.cls), b.sex === 'f' ? 1 : 0, b.level, [b.stats.vit, b.stats.str, b.stats.int, b.stats.dex], b.name,
    Object.entries(b.gear).map(([slot, g]) => [ACTIVE_SLOTS.findIndex(s => s.id === slot), ...packGear(g)]),
    b.inv.map(packGear), flat(b.buffs), flat(b.bfl)]);
}

/** unchecked shape for sanitize() */
export function unpack(a: P): unknown {
  const st = Array.isArray(a[3]) ? a[3] : [];
  const stats = { vit: st[0], str: st[1], int: st[2], dex: st[3] };
  const buffs = (x: unknown) => Object.fromEntries(pairs(x).map(([k, v]) => [String(k), v]));
  return {
    cls: CLS[Number(a[0])], sex: a[1] ? 'f' : 'm', level: a[2], stats, saved: stats, name: typeof a[4] === 'string' ? a[4] : '',
    gear: Object.fromEntries((Array.isArray(a[5]) ? a[5] : []).filter(Array.isArray).map(([i, ...g]: P) => [ACTIVE_SLOTS[Number(i)]?.id, unpackGear(g)])),
    inv: (Array.isArray(a[6]) ? a[6] : []).filter(Array.isArray).map(unpackGear), buffs: buffs(a[7]), bfl: buffs(a[8]),
  };
}

export async function shareUrl(b: BuildState): Promise<string> {
  return location.origin + location.pathname + '#s=' + b64(await pipe(JSON.stringify(pack(b)), new CompressionStream('deflate-raw')));
}

/** the build from a share link, unchecked (the caller sanitizes it); null when there is none */
export async function sharedBuild(): Promise<unknown> {
  const m = location.hash.match(/^#([sb])=([\w-]+)/);
  if (!m) return null;
  const json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream('deflate-raw'))));
  return m[1] === 's' ? unpack(json) : json;
}

export const isShareLink = () => /^#[sb]=/.test(location.hash);
