// Where everything in the hall stands (docs/factory.md, part 5): seen from above, on a grid of tiles, the entrance on the left, the dock on
// the right and the line between them. A factory file says only what things are called and in which order, so no file can lay a hall
// badly: every place is given here. Pure. The file is taken to be right: what is wrong with one is said before it comes here.
//
//   the top wall   the Order office, over the entrance, and the Compute room beside it
//   the names      of the stations, each over its own, on two levels where they are too long to stand side by side, and a free row
//   the line       entrance, stations, Quality gate, dock
//   below it       three places: the arm has the one under its station, what comes in and the Floor assistant the others
//   the end        a person's own projects, plain benches in rows of three

import type { Area, HallFile, Roles } from './file.ts';
import { rolesOf } from './file.ts';

/** The most tiles a hall has, across and down. It is always as wide as this, and as high as what is in it. */
export const MOST = { wide: 64, high: 36 } as const;

/** The five areas any factory has. */
export type RoleId = 'orders' | 'inspect' | 'arm' | 'compute' | 'assistant';
export const ROLE_IDS: readonly RoleId[] = ['orders', 'inspect', 'arm', 'compute', 'assistant'];
/** What is read of a factory file here: the names and the order of what is in it, and the arm's station. */
export type LaidFile = { readonly [K in 'materials' | 'line']: readonly Readonly<Pick<HallFile[K][number], 'id' | 'name'>>[] } & {
  readonly areas: Readonly<Record<string, Readonly<Pick<Area, 'name' | 'at'>>>>;
};
/** A project of the workspace, in the order of its tree. One that is an area of the factory says which; any other is the person's own. */
export interface LaidProject {
  readonly id: string;
  readonly name: string;
  readonly role?: RoleId | null;
}

/** So many tiles across and down, from the tile at its upper left. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** A name as it is written: its lines, one to a row of its box. A station's is in the middle of its box; any other begins at its left. */
export interface Name {
  box: Box;
  lines: string[];
}
export interface Hall {
  wide: number;
  high: number;
  entrance: Box;
  dock: Box;
  /** The line runs along the upper edge of row `y`, from the entrance to the dock, through the middle of all that stands on it. */
  line: { y: number; from: number; to: number };
  /** Where the orders that wait for a person stand, along the foot of the Order office. */
  desk: Box;
  /** What comes in, listed: where each one's mark is drawn, and its name beside it. */
  materials: { id: string; mark: Box; name: Name }[];
  /** A hairline straight up from the middle of a station to its name crosses nothing. */
  stations: { id: string; box: Box; name: Name }[];
  /** An area's machine, in it the place of each step's fitting, and where a few words of how it stands are written, `NOTE` letters at the
   *  most, on the lines its box has. */
  areas: { id: RoleId; machine: Box; steps: { id: string; box: Box }[]; name: Name; note: Box }[];
  /** The person's own projects, as many as there is room for. */
  own: { id: string; benches: Box[]; name: Name }[];
  /** Said in the last place, where there are more of them than that. */
  more: Name | null;
}

/** Five letters stand in three tiles: type as high as a tile, whose letters are 0.6 of that wide, as those of a fixed width are. Others are
 *  narrower on the whole, which leaves room for the smallest type, half a pixel higher than the smallest tile (`typeAt` in draw.ts). */
const lettersIn = (tiles: number): number => Math.floor((tiles * 5) / 3);
const tilesOf = (lines: readonly string[]): number => Math.ceil((Math.max(...lines.map((one) => [...one].length)) * 3) / 5);
/** The room the longest name a file may have, 24 letters, takes on one line. */
const LONGEST = 15;

/** The most letters of what is written of how an area stands, such as "Comes in a later version". */
export const NOTE = 24;
/** A few words on the lines of a box. */
export const inBox = (words: string, { w }: Box): string[] => wrapped(words, lettersIn(w));

/** A name on lines of so many letters, broken between words; a word longer than a line is broken with a hyphen. */
function wrapped(name: string, letters: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of name.trim().split(/\s+/)) {
    if (line && [...line, ' ', ...word].length <= letters) {
      line += ` ${word}`;
      continue;
    }
    if (line) lines.push(line);
    let rest = [...word];
    for (; rest.length > letters; rest = rest.slice(letters - 1)) lines.push(`${rest.slice(0, letters - 1).join('')}-`);
    line = rest.join('');
  }
  return [...lines, line];
}
/** A name on one line, cut where it is longer: a person's own may be of any length. */
function cut(name: string, letters: number): string {
  const all = [...name.trim().replace(/\s+/g, ' ')];
  return all.length <= letters ? all.join('') : `${all.slice(0, letters - 1).join('').trimEnd()}…`;
}
const named = (lines: string[], x: number, y: number, w: number): Name => ({ box: { x, y, w, h: lines.length }, lines });
const held = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));

// Across. The entrance, the first station and the last, the gate and the dock stand where they stand in every hall.
const ENTRANCE = { x: 1, w: 4 };
const FIRST = 6;
const LAST = 48;
const STATION = 4;
const GATE = { x: 53, w: 4 };
const DOCK = { x: 59, w: 4 };
/** The Order office and the Compute room, along the top wall. */
const OFFICE = { x: 1, w: 17 };
const ROOM = { x: 19, w: 44 };
/** The three places below the line. What is left of its width is the gate's name's. */
const PLACES = [{ x: 1, w: 17 }, { x: 19, w: 17 }, { x: 37, w: 15 }] as const;
const GATE_NAME = { x: 53, w: 10 };
/** A machine that does not fill its place. */
const MACHINE = 8;
/** Three places for the person's own projects, each with its benches in a row. */
const OWN = { across: 3, w: 20, apart: 21, benches: 4 };

// Down. An area is its name, a row left free for what is said of it, and its machine; a person's own is its name and its benches, with a free row after it.
const AREA = { name: 1, free: 1, machine: 3 };
const AREA_HIGH = AREA.name + AREA.free + AREA.machine;
const BENCH = 2;
const OWN_HIGH = 1 + BENCH + 1;

/** The names of the stations, over the line from row `top` on, and the first row under them. Side by side where each has room on one line;
 *  else every second one a level higher, so that each has the room up to the middle of the stations beside its own. The names of one level
 *  all begin on its first row, whether they are one line long or more. */
function over(line: LaidFile['line'], at: readonly number[], top: number): { names: Name[]; under: number } {
  const pitch = Math.min(...at.slice(1).map((x, i) => x - at[i]!));
  const beside = Math.min(LONGEST + 1, 2 * Math.floor((pitch - 1) / 2));
  const single = line.every((one) => wrapped(one.name, lettersIn(beside)).length === 1);
  const w = single ? beside : Math.min(LONGEST + 1, 2 * pitch - 2);
  const lines = line.map((one) => wrapped(one.name, lettersIn(w)));
  const highest = (level: number) => Math.max(0, ...lines.filter((_, i) => single || i % 2 === level).map((one) => one.length));
  const [near, far] = [highest(0), single ? 0 : highest(1)];
  const under = top + far + near;
  const names = lines.map((one, i) => named(one, held(at[i]! + STATION / 2 - w / 2, 1, MOST.wide - 1 - w), single || i % 2 === 0 ? under - near : top, w));
  return { names, under };
}

/** The fittings of a machine, side by side in the order of its steps. */
const fitted = (machine: Box, steps: readonly string[]): { id: string; box: Box }[] => {
  const w = Math.floor(machine.w / steps.length);
  return steps.map((id, i) => ({ id, box: { ...machine, x: machine.x + i * w, w } }));
};

export function layHall(file: LaidFile, roles: Roles, tree: readonly LaidProject[]): Hall {
  const all = new Map(rolesOf(roles));
  const steps = (role: RoleId) => Object.keys(all.get(role)!.steps);
  const nameOf = (role: RoleId, letters: number) => wrapped(file.areas[role]!.name, letters);

  const wall = 1;
  const at = file.line.map((_, i) => FIRST + Math.round((i * (LAST - FIRST)) / (file.line.length - 1)));
  const { names, under } = over(file.line, at, wall + AREA_HIGH + 1);

  // The gate stands a row higher and a row lower than a station, with the line between its fittings. A free row is over it: the name of the
  // last station reaches across to it, and would run into it.
  const row = under + 2;
  const station = (x: number, w = STATION): Box => ({ x, y: row, w, h: STATION });
  const gate: Box = { x: GATE.x, y: row - 1, w: GATE.w, h: STATION + 2 };
  const [above, below] = [{ ...gate, h: 2 }, { ...gate, y: gate.y + gate.h - 2, h: 2 }];
  const inspect = steps('inspect');
  const half = Math.ceil(inspect.length / 2);

  // The arm takes the place under its station, or the one nearest to it, and stands as near to its middle as that place lets it.
  const low = gate.y + gate.h;
  const middle = at[file.line.findIndex((one) => one.id === file.areas['arm']!.at)]! + STATION / 2;
  const away = ({ x, w }: { x: number; w: number }) => Math.max(x - middle, middle - (x + w), 0);
  const armAt = PLACES.reduce((best, one) => (away(one) < away(best) ? one : best));
  const [listAt, helpAt] = PLACES.filter((one) => one !== armAt) as [(typeof PLACES)[number], (typeof PLACES)[number]];

  /** An area against the top wall, under its name. */
  const against = (id: RoleId, { x, w }: { x: number; w: number }) => {
    const machine: Box = { x, y: wall + AREA.name + AREA.free, w, h: AREA.machine };
    return { id, machine, steps: fitted(machine, steps(id)), name: named(nameOf(id, lettersIn(w)), x, wall, w), note: { x, y: wall + AREA.name, w: LONGEST, h: AREA.free } };
  };
  /** An area below the line, over its name: its machine is what stands by the line. What is said of it and its name begin at one edge, under
   *  the machine's or as near as there is room for the longer of them: no name is longer than `LONGEST`. */
  const beside = (id: RoleId, place: { x: number; w: number }, x: number) => {
    const machine: Box = { x, y: low, w: MACHINE, h: AREA.machine };
    const lines = nameOf(id, lettersIn(place.w));
    const edge = Math.min(x, place.x + place.w - LONGEST);
    const note: Box = { x: edge, y: low + AREA.machine, w: LONGEST, h: AREA.free };
    return { id, machine, steps: fitted(machine, steps(id)), name: named(lines, edge, low + AREA.machine + AREA.free, tilesOf(lines)), note };
  };
  const gateName = named(nameOf('inspect', lettersIn(GATE_NAME.w)), GATE_NAME.x, low, GATE_NAME.w);
  const areas: Hall['areas'] = [
    against('orders', OFFICE),
    {
      id: 'inspect',
      machine: gate,
      steps: [...fitted(above, inspect.slice(0, half)), ...fitted(below, inspect.slice(half))],
      name: gateName,
      // The gate has no free row by its machine: what is said of it stands under its name.
      note: { ...gateName.box, y: low + gateName.box.h, h: 2 },
    },
    beside('arm', armAt, held(middle - MACHINE / 2, armAt.x, armAt.x + armAt.w - MACHINE)),
    against('compute', ROOM),
    beside('assistant', helpAt, helpAt.x),
  ];
  const materials = file.materials.map(({ id, name }, i) => ({
    id,
    mark: { x: listAt.x, y: low + i, w: 1, h: 1 },
    name: named([cut(name, lettersIn(LONGEST))], listAt.x + 2, low + i, LONGEST),
  }));

  // The person's own come at the end: as many rows of them as there is still room for, and where that is too few, how many more there are.
  const end = Math.max(low + AREA_HIGH, low + materials.length, ...areas.flatMap(({ name, note }) => [name.box, note]).map((box) => box.y + box.h));
  const top = end + 1;
  const mine = tree.filter((one) => !one.role);
  const room = OWN.across * Math.floor((MOST.high - top) / OWN_HIGH);
  const shown = mine.length <= room ? mine : mine.slice(0, room - 1);
  const place = (i: number) => ({ x: 1 + (i % OWN.across) * OWN.apart, y: top + Math.floor(i / OWN.across) * OWN_HIGH });
  const own = shown.map(({ id, name }, i) => {
    const { x, y } = place(i);
    const benches = Array.from({ length: OWN.benches }, (_, n): Box => ({ x: x + (n * OWN.w) / OWN.benches, y: y + 1, w: OWN.w / OWN.benches - 1, h: BENCH }));
    return { id, benches, name: named([cut(name, lettersIn(OWN.w))], x, y, OWN.w) };
  });
  const last = place(shown.length);
  const more = shown.length < mine.length ? named([`And ${mine.length - shown.length} more projects`], last.x, last.y, OWN.w) : null;

  const rows = Math.ceil((shown.length + (more ? 1 : 0)) / OWN.across);
  return {
    wide: MOST.wide,
    // A free row against the lower wall: after the person's own it is the one that follows each of them.
    high: rows ? top + rows * OWN_HIGH : end + 1,
    entrance: station(ENTRANCE.x, ENTRANCE.w),
    dock: station(DOCK.x, DOCK.w),
    line: { y: row + STATION / 2, from: ENTRANCE.x + ENTRANCE.w, to: DOCK.x },
    desk: { ...OFFICE, y: wall + AREA_HIGH, h: 1 },
    materials,
    stations: file.line.map(({ id }, i) => ({ id, box: station(at[i]!), name: names[i]! })),
    areas,
    own,
    more,
  };
}
