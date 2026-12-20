// Breakwater Bay. The quays, suspended freight and tug all share the same
// block grid as the buildings. Cutting their supports can bring them down.
export function harbor({ put, box, barrel, tree, rand }) {
  const cream = 0xfff0cc, white = 0xfff8e9, navy = 0x203445, steel = 0x415767;
  const red = 0xe83930, rust = 0xb83a25, orange = 0xff6226, yellow = 0xffbd19;
  const teal = 0x127c90, pane = 0x58bdd8, amber = 0xff9a0b, wood = 0xc98d55;
  const metal = (x, y, z, w, h, d, c = navy) => box(x, y, z, w, h, d, c, 'metal');
  const timber = (x, y, z, w, h, d, c = wood) => box(x, y, z, w, h, d, c, 'wood');

  // Draw a stair-stepped line in a vertical plane. Every step shares a face,
  // even where a visually diagonal rope would only touch at the corners.
  function brace(x, y, z, dx, dy, dz, color) {
    const n = Math.abs(dx || dz);
    let last = 0;
    for (let i = 0; i <= n; i++) {
      const t = Math.round(dy * i / n);
      metal(x + i * Math.sign(dx), y + Math.min(last, t), z + i * Math.sign(dz),
        1, 1 + Math.abs(t - last), 1, color);
      last = t;
    }
  }

  // Sandy shoals give way to a rocky headland on the west side of the bay.
  for (let x = -39; x <= 38; x++) {
    for (let z = -31; z <= 18; z++) {
      const noise = Math.sin(x * 0.6 + z * 0.23) + Math.cos(z * 0.67) * 0.7 + rand() * 0.7;
      const coast = Math.hypot((x + 1) / 37, (z + 7) / 22) - noise * 0.04;
      const cape = Math.hypot(x + 27, z * 0.87) - noise * 0.65;
      let y = Math.min(0, Math.floor((0.93 - coast) * 18));
      const ledge = Math.min(5, Math.floor((12 - cape) * 1.15));
      if (x < -15) y = Math.max(y, ledge);
      if (x >= -14 && x <= 8 && z >= -9 && z <= 8) y = 0;
      if (x >= 11 && x <= 20 && z >= -19 && z <= -9) y = 0;
      if (x >= -17 && z >= 9) y = -4;
      if (y < -2) continue;
      const rock = rand() < 0.45 ? 0x73818b : 0x8a8886;
      box(x, -5, z, 1, y + 5, 1, y > 0 ? rock : 0xad774d, 'earth');
      let top = coast > 0.79 || y < 0 ? 0xf3cb83 : 0x8bbd44;
      if (y > 0) top = y >= 4 ? 0x9aca52 : rock;
      if (x >= -14 && x <= 8 && z >= -9 && z <= 8) top = 0xb4ad9e;
      put(x, y, z, top, 'earth');
    }
  }

  // Trees follow the ridgeline so the faces of the buildings stay exposed.
  for (const [x, z] of [[-30,-13],[-24,-16],[-16,-19],[-13,-13],[-7,-20],
    [1,-16],[7,-20],[21,-21],[26,-17],[29,-8],[-34,7],[-24,10]]) {
    box(x,-5,z,1,6,1,0x84934a,'earth');
    tree(x, 1, z);
  }

  // The tower has a hollow tapered masonry shaft and two open galleries.
  const lx = -27;
  function round(y, r, color, solid, type = 'brick') {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      const radius = Math.hypot(a, b);
      if (radius <= r + 0.32 && (solid || radius >= r - 1.05)) {
        put(lx + a, y, b, color, type);
      }
    }
  }
  round(6, 6, steel, true);
  for (let y = 7; y <= 26; y++) {
    const r = y < 10 ? 6 : y < 17 ? 5 : 4;
    round(y, r, Math.floor((y - 7) / 5) % 2 ? red : white, false);
    if (y === 10 || y === 17) round(y, r + 1, cream, true);
  }
  box(lx - 1, 7, 5, 3, 4, 2, navy, 'wood');
  put(lx + 1, 8, 6, yellow, 'metal');
  for (const [y, r] of [[13,5],[19,4],[24,4]]) {
    box(lx, y, r, 1, 2, 1, navy, 'glass');
    box(lx + r, y, 0, 1, 2, 1, navy, 'glass');
  }
  round(27, 6, navy, true, 'metal');
  for (const dx of [-5,0,5]) for (const dz of [-5,0,5]) {
    if (Math.abs(dx * dz) !== 25) metal(lx + dx, 28, dz, 1, 1, 1);
  }
  round(29, 6, steel, false, 'metal');
  for (let y = 28; y <= 33; y++) round(y, 3, y === 28 ? steel : 0xffcd46, true, 'glass');
  for (const a of [-2, 2]) for (const b of [-2, 2]) metal(lx + a, 28, b, 1, 6, 1);
  for (const d of [-3, 3]) box(lx, 30, d, 1, 3, 1, 0xffffac, 'glass');
  round(34, 4, rust, true, 'metal');
  round(35, 3, red, true, 'metal');
  round(36, 2, red, true, 'metal');
  metal(lx, 37, 0, 1, 4, 1);
  timber(lx + 1, 39, 0, 4, 2, 1, red);

  // Timber wharf and a concrete loading apron. Pilings on the waterline
  // are structural, so a well-aimed shot can drop the whole deck.
  for (let x = -17; x <= 34; x++) {
    timber(x, 0, 9, 1, 1, 10, x % 4 === 0 ? 0xbb8151 : 0xe3aa68);
  }
  for (let x = -17; x <= 34; x += 8) for (const z of [9,17]) {
    timber(x, -5, z, 2, 6, 2, 0x764421);
    if (z === 17) {
      metal(x, 1, z, 2, 1, 2);
      metal(x, 2, z, 2, 1, 2, yellow);
    }
  }
  box(8, 0, -6, 27, 1, 15, 0xaaa99f);
  for (let z = -6; z <= 8; z += 6) {
    box(32, -5, z, 3, 5, 3, 0x70747c);
    metal(35, 0, z, 1, 1, 3, amber);
  }

  // Boat shed. The west bay has a slatted door, the east one is open.
  for (const x of [-13, 7]) {
    box(x, 1, -8, 1, 10, 17, cream);
    for (let z = -7; z <= 5; z += 4) {
      box(x, 4, z, 1, 4, 3, teal, 'glass');
      box(x, 7, z, 1, 1, 3, pane, 'glass');
    }
    for (const z of [-8,-4,0,4,8]) timber(x, 1, z, 1, 10, 1, 0xa45530);
  }
  for (const z of [-8, 8]) {
    box(-13, 1, z, 21, 10, 1, cream);
    for (let x = -13; x <= 7; x += 5) timber(x, 1, z, 1, 10, 1, 0xb96c3a);
    for (let x = -12; x <= 4; x += 4) box(x, 8, z, 3, 2, 1, 0x2a667e, 'glass');
  }
  box(-10, 1, 8, 8, 6, 1, teal, 'metal');
  for (const y of [2,4,6]) metal(-10, y, 8, 8, 1, 1, 0x21637a);
  box(0, 1, 8, 6, 6, 1, 0);
  metal(-11, 7, 9, 18, 1, 1, steel);
  barrel(3, 1, 5);
  barrel(-7, 1, -3);
  for (let d = -11; d <= 11; d++) {
    const y = 19 - Math.floor(Math.abs(d) * 0.68);
    for (const z of [-8, 8]) timber(d - 3, 11, z, 1, y - 10, 1, teal);
    timber(d - 3, y - 1, -9, 1, 1, 19, rust);
    timber(d - 3, y, -9, 1, 1, 19, Math.abs(d) % 4 === 0 ? 0xe94721 : orange);
    if (d >= 3 && d <= 6) for (const z of [-5,2]) {
      box(d - 3, y - 1, z, 1, 2, 3, d === 3 ? pane : 0x346384, 'glass');
    }
  }
  metal(-3, 20, -9, 1, 1, 19, rust);
  // White anchor in the gable.
  timber(-7, 10, 8, 9, 1, 1, teal);
  const crest = ['..###..','..#.#..','..###..','...#...','#..#..#','.#####.','..###..'];
  crest.forEach((row, i) => [...row].forEach((c, j) => {
    if (c === '#') put(j - 6, 17 - i, 9, white, 'wood');
  }));

  function cargo(x, y, z, c, edge) {
    for (const h of [0,4]) metal(x, y + h, z, 11, 1, 5, c);
    for (const d of [0,4]) for (let i = 0; i < 11; i++) {
      metal(x + i, y + 1, z + d, 1, 3, 1, i % 2 ? c : edge);
    }
    for (const i of [0,10]) {
      metal(x + i, y + 1, z, 1, 3, 5, edge);
      for (const d of [1,3]) metal(x + i, y + 1, z + d, 1, 3, 1, steel);
    }
    metal(x + 1, y + 3, z + 4, 2, 1, 1, cream);
  }

  // Lattice crane. The cantilever is held up by two wire stays.
  box(11, 1, -18, 9, 2, 9, 0x737d87);
  for (const x of [13,17]) for (const z of [-16,-12]) metal(x, 3, z, 1, 25, 1, yellow);
  for (let i = 0; i < 5; i++) {
    const y = 3 + i * 4;
    const sign = i % 2 ? -1 : 1;
    for (const z of [-16,-12]) brace(15 - sign * 2, y, z, sign * 4, 4, 0, amber);
    for (const x of [13,17]) brace(x, y, -14 - sign * 2, 0, 4, sign * 4, amber);
  }
  metal(12, 23, -17, 7, 2, 7, steel);
  metal(16, 20, -12, 5, 5, 5, yellow);
  box(17, 21, -11, 4, 3, 4, 0x226484, 'glass');
  box(17, 23, -8, 4, 1, 1, pane, 'glass');
  metal(0, 25, -15, 36, 1, 3, yellow);
  metal(0, 28, -15, 36, 1, 3, yellow);
  for (let i = 0; i < 9; i++) {
    const x = i * 4;
    const sign = i % 2 ? -1 : 1;
    brace(x, sign > 0 ? 25 : 28, -14, 4, 3 * sign, 0, amber);
  }
  metal(14, 29, -15, 3, 7, 3, yellow);
  metal(15, 36, -14, 1, 1, 1, red);
  brace(15, 35, -14, -14, -7, 0, navy);
  brace(15, 35, -14, 20, -7, 0, navy);
  box(0, 21, -16, 5, 4, 5, 0x5e7182);
  metal(0, 23, -16, 5, 1, 5, yellow);
  metal(26, 24, -15, 9, 1, 3, amber);
  for (const x of [26,34]) metal(x, 15, -14, 1, 10, 1);
  cargo(25, 10, -16, 0x2384dc, 0x1d60ae);

  cargo(21, 1, -3, 0x128980, 0x08605e);
  cargo(21, 6, -3, orange, rust);
  cargo(22, 1, 4, 0x227bd4, 0x1557ac);
  for (const [x,z] of [[-14,12],[-8,15],[10,12],[20,5],[30,12],[14,-7]]) barrel(x, 1, z);
  for (const [x,z] of [[-13,15],[-4,12],[14,7],[18,10],[24,12]]) {
    timber(x, 1, z, 4, 4, 4, 0xa56834);
    for (const d of [0,3]) {
      timber(x, 1 + d, z, 4, 1, 4, 0xe1aa5d);
      timber(x + d, 1, z + 3, 1, 4, 1, 0xf1ba6d);
    }
    for (let i = 1; i < 3; i++) put(x + i, 1 + i, z + 3, cream, 'wood');
  }

  // Small harbour tug. Its submerged keel provides a narrow support.
  box(-16, -5, 25, 6, 3, 1, 0x395163, 'earth');
  for (let i = 0; i < 19; i++) {
    const r = Math.min(4, i + 2, 18 - i);
    const x = i - 22;
    metal(x, -2, 25 - r, 1, 2, r * 2 + 1, navy);
    metal(x, 0, 25 - r, 1, 1, r * 2 + 1, red);
    timber(x, 1, 25 - r, 1, 1, r * 2 + 1, cream);
  }
  metal(-17, 2, 23, 7, 5, 5, white);
  box(-17, 4, 23, 7, 2, 5, 0x194462, 'glass');
  for (const x of [-17,-14,-11]) metal(x,4,27,1,2,1,white);
  metal(-18, 6, 22, 9, 1, 7, amber);
  metal(-17, 7, 24, 2, 2, 2);
  metal(-12, 7, 25, 1, 6, 1, white);
  metal(-13, 10, 25, 3, 1, 1, white);
  put(-12, 13, 25, red, 'metal');
  for (const x of [-19,-13,-8]) metal(x,0,30,2,2,1);
}
