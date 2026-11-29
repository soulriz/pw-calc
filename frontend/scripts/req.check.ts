// self-check: stat bonus of other worn gear counts toward requirements, an item does not enable itself.
// run from frontend/: npx esbuild scripts/req.check.ts --bundle --platform=node --define:import.meta.env={} --outfile=x.cjs && node x.cjs
import { readFileSync } from 'node:fs';
import { compute, type Catalog } from '../src/calc';
import { defaults } from '../src/store';
import type { Item, Meta } from '../src/types';

const g: Record<string, unknown> = {};
for (const f of ['items_calc.js', 'buffs_calc.js'])
  for (const line of readFileSync('../data/' + f, 'utf8').split('\n')) {
    const m = line.match(/^window\.(\w+) = (.*?);?\s*$/); if (m) g[m[1]] = JSON.parse(m[2]);
  }
const items = Object.fromEntries((g.PW_ITEMS as Item[]).map(i => [i.id, i]));
const B = g.PW_BUFFS as Meta['buffs'];
const meta: Meta = { stones: g.PW_STONES as Meta['stones'], sets: g.PW_SETS as Meta['sets'], buffs: B };
const cat: Catalog = { items, stones: Object.fromEntries(meta.stones.map(s => [s.id, s])), meta };

// a bow for archers needing dex, and wrists whose fixed stats give dex
const bow = (g.PW_ITEMS as Item[]).find(i => i.slot === 'weapon' && (i.req?.dex ?? 0) > 60 && i.lvl <= 100 && (i.cm & 64))!;
const wr = (g.PW_ITEMS as Item[]).find(i => i.slot === 'wrists' && !i.req?.dex && !i.req?.str && (i.cm & 64) && i.add?.some(a => a.e?.dex));
const k = wr!.add!.findIndex(a => a.e?.dex);
const dexAdd = wr!.add![k].e!.dex;
const s = defaults(); s.cls = 'archer'; s.level = 105;
s.stats.dex = bow.req!.dex! - dexAdd; s.stats.str = Math.max(5, bow.req!.str ?? 0);
const gear = (id: string, a: number[] = []) => ({ id, r: 0, n: 0, s: [], a, c: [] });
s.gear.weapon = gear(bow.id);
const off = compute(s, cat).status.weapon.length;
s.gear.wrists = gear(wr!.id, [k]);
const on = compute(s, cat).status.weapon.length;
console.log(`bow needs dex ${bow.req!.dex}, base ${s.stats.dex}, wrists +${dexAdd}: without wrists problems=${off}, with=${on}`);
if (!(off > 0 && on === 0)) process.exit(1);
// the bonus on the weapon itself must not unlock it
s.gear.wrists = undefined as never; delete s.gear.wrists;
s.gear.weapon = { ...gear(bow.id), c: [{ k: 'dex', v: 500 }] };
if (!compute(s, cat).status.weapon.length) { console.error('item enabled itself'); process.exit(1); }
console.log('req check ok');
