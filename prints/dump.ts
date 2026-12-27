// What a place is, for place.cpp to build: bun dump.ts, in this folder.
import { PLACES, layOut } from '../src/run/layouts';
import { writeFileSync } from 'fs';
for (const [id, art] of Object.entries(PLACES)) {
  const l = layOut(art);
  const L: string[] = [];
  L.push(`${l.map[0]!.length} ${l.map.length} ${art.setting}`);
  for (const r of l.map) L.push(r.join(' '));
  const T: string[] = [];
  for (const p of l.props) T.push(`prop ${p.sprite} ${p.x} ${p.y} ${p.flat ? 1 : 0}`);
  for (const e of l.exits) T.push(`exit ${e.index} ${e.at.x} ${e.at.y}`);
  for (const e of l.people) T.push(`person ${e.id} ${e.x} ${e.y}`);
  if (l.gate) T.push(`gate ${l.gate.left} ${l.gate.right} ${l.gate.top} ${l.gate.bottom}`);
  T.push(`start ${l.start.x} ${l.start.y}`);
  L.push(String(T.length), ...T);
  writeFileSync(`places/${id}.txt`, L.join('\n') + '\n');
}
