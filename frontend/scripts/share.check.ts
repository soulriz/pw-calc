// self-check: pack/unpack keeps a build intact : npx esbuild scripts/share.check.ts --bundle --platform=node --define:import.meta.env={} --outfile=x.cjs && node x.cjs
import { deflateRawSync } from 'node:zlib';
import { pack, unpack } from '../src/share';
import { sanitize } from '../src/store';
import type { BuildState } from '../src/types';

const gear: BuildState['gear'] = {
  weapon: { id: 'i30001', r: 12, n: 2, s: ['s6388', null], a: [0, 3], c: [{ k: 'patk', v: 15 }], v: { 3: 7 }, m: 'Рейз' },
  helmet: { id: 'b17579', r: 0, n: 4, s: ['s6388', 's6388', 's6388', 's3646'], a: [], c: [] },
};
const b: BuildState = { name: 'Тест', sex: 'f', cls: 'archer', level: 105, stats: { vit: 5, str: 120, int: 5, dex: 400 }, saved: { vit: 5, str: 120, int: 5, dex: 400 },
  gear, inv: [{ id: 'i7', r: 3, n: 0, s: [], a: [1], c: [] }], buffs: { '1017': 10, '1022': 'rs' }, bfl: { '61': 5 } };
const back = sanitize(unpack(JSON.parse(JSON.stringify(pack(b)))));
// key order may differ: compare with sorted keys
const canon = (x: unknown): string => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const same = canon(back) === canon(b);
if (!same) { console.error(JSON.stringify(back, null, 1)); process.exit(1); }
const len = (x: unknown) => deflateRawSync(Buffer.from(JSON.stringify(x)), { level: 9 }).toString('base64url').length;
console.log('roundtrip ok; link payload', len(b), '->', len(pack(b)));
