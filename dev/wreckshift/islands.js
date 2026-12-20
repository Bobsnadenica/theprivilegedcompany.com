// Both districts share a six-block-deep shoreline. All scenery above it uses
// the same voxels as the structures, down to the guardrails and vehicle lights.
const steel = 0x364458, iron = 0x212b39, rubber = 0x17202b;
const white = 0xf7eed4, amber = 0xffb21a, red = 0xe44527;

function shoreline({box, rand}, x0, x1, z0, z1, city) {
    for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
            const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z);
            const d = Math.min(dx, dz, dx + dz - (city ? 3 : 7));
            if (d < 0) continue;
            const rock = city ? 0x738999 : rand() < .4 ? 0x594e49 : 0x453e41;
            const surface = city ? (d < 2 ? 0xd4c4a8 : 0xc3cace) :
                d === 0 ? 0x87644b : rand() < .12 ? 0x68676a : 0x717075;
            box(x, -5, z, 1, 5, 1, rock, 'earth');
            box(x, 0, z, 1, 1, 1, surface, 'earth');
            if (city && d === 0 && (x + z) % 4 === 0) box(x, -3, z, 1, 3, 1, steel, 'earth');
            if (!city && d === 0 && rand() < .57) {
                box(x + Math.sign(x), -5, z + Math.sign(z), 1, 3 + Math.floor(rand() * 3), 1, rock, 'earth');
            }
        }
    }
}

// One-block walls leave a real hollow core in tanks and stacks.
function ring(put, x, y, z, radius, color, filled = false) {
    for (let i = -radius; i <= radius; i++) {
        for (let j = -radius; j <= radius; j++) {
            const r = Math.round(Math.hypot(i, j));
            if (r === radius || (filled && r < radius)) put(x + i, y, z + j, color, 'metal');
        }
    }
}

export function foundry({put, box, barrel, tree, rand}) {
    shoreline({box, rand}, -35, 35, -25, 26, false);
    const metal = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, 'metal');
    const heat = [0xff5b0d, 0xff8711, 0xffc521, 0xffe055];
    const hot = () => heat[Math.floor(rand() * heat.length)];

    // Stepped flues with an open, incandescent lining and striped firebrick.
    function stack(x, z, top) {
        metal(x - 5, 1, z - 5, 11, 3, 11, steel);
        for (let y = 4; y <= top; y++) {
            const radius = y < 10 ? 5 : y < 20 ? 4 : 3;
            const collar = y === 9 || y === 19 || y === top;
            if (collar) ring(put, x, y, z, radius + 1, iron);
            const paint = y < 10 ? 0x65768a : (top - y) % 9 < 4 ? 0xd54926 : white;
            ring(put, x, y, z, radius, collar ? steel : paint, y === 4 || y === 9 || y === 10 || y === 19 || y === 20);
            if (y === top - 1) ring(put, x, y, z, radius - 1, 0xff6a00, true);
            if (y === top) ring(put, x, y, z, radius - 1, iron);
        }
        for (let i = -3; i <= 3; i += 3) metal(x + i, 5, z + 5, 1, 3, 1, amber);
    }
    stack(-23, -10, 36);
    stack(-7, -18, 30);

    // High-pressure feed over the back of the casting hall.
    for (const [y, color] of [[11, 0xf46d17], [15, amber]]) {
        metal(-5, y, -16, 26, 2, 2, color);
        metal(19, y, -15, 2, 2, 10, color);
        for (let x = 0; x <= 16; x += 8) metal(x, y - 1, -17, 1, 4, 4, iron);
    }
    for (const x of [1, 15]) metal(x, 1, -16, 1, 15, 2, steel);

    // Riveted cooling vessels and their round inspection hatches.
    function tank(x, z, r, h) {
        for (let y = 1; y <= h; y++) {
            const band = y === 1 || y === 2 || y === h || y === h - 1;
            const c = band ? steel : y === h - 3 || y === 4 ? white : 0x178d9f;
            ring(put, x, y, z, r, c, y === h || y === 1);
            if (band) ring(put, x, y, z, r + 1, iron);
        }
        ring(put, x, h + 1, z, r - 1, 0x96a6a8, true);
        ring(put, x, h + 2, z, 2, amber, true);
        for (let y = 2; y <= h + 2; y += 2) metal(x + r + 1, y, z - 1, 1, 1, 3, steel);
        for (const off of [-2, 2]) metal(x + r + 1, 1, z + off, 1, h + 3, 1, amber);
    }
    tank(-26, 7, 5, 13);
    tank(20, -5, 8, 23);
    // Yellow stop valve on the big tank.
    metal(19, 12, 3, 3, 3, 3, steel);
    for (let x = -4; x <= 4; x++) {
        for (let y = -4; y <= 4; y++) {
            const r = Math.hypot(x, y);
            if (r <= 4.5 && (r >= 3 || x === 0 || y === 0)) put(20 + x, 13 + y, 6, amber, 'metal');
        }
    }
    metal(-23, 8, 4, 11, 3, 3, amber);
    metal(-20, 7, 3, 1, 5, 5, steel);
    metal(-18, 1, 4, 2, 7, 3, 0xee661f);
    metal(18, 6, 3, 3, 3, 12, amber);
    metal(18, 1, 12, 3, 5, 3, amber);
    for (const z of [6, 11]) metal(17, 5, z, 5, 5, 1, iron);
    metal(16, 1, 10, 8, 2, 7, steel);

    // Clerestory sawtooth roofs, exposed beams and glowing factory windows.
    for (const z of [-8, 10]) {
        box(-15, 1, z, 21, 11, 1, 0xb65932);
        for (let x = -15; x <= 5; x++) {
            const r = (x + 15) % 7;
            box(x, 12, z, 1, r + 1, 1, 0x8e452a);
            if (r > 0 && r < 6) box(x, 8, z, 1, 3, 1, r % 3 ? 0xffae3e : iron, 'glass');
        }
        for (let x = -15; x <= 6; x += 7) metal(x, 1, z + Math.sign(z), 1, 11, 1, iron);
    }
    for (const x of [-15, 5]) {
        box(x, 1, -8, 1, 11, 19, 0xb65932);
        for (let z = -7; z <= 9; z++) {
            if ((z + 8) % 3) box(x, 4, z, 1, 6, 1, 0xf9a437, 'glass');
        }
    }
    for (let i = 0; i < 21; i++) {
        const x = i - 15, r = i % 7;
        if (r === 6) box(x, 12, -8, 1, 6, 19, 0xffbc53, 'glass');
        metal(x, 12 + r, -9, 1, 2, 21, r === 6 ? 0x788494 : steel);
        if (r === 6) {
            for (let z = -8; z <= 10; z += 3) metal(x, 12, z, 1, 6, 1, iron);
        }
    }

    // Open furnace and a casting channel that runs down to the quay.
    metal(-11, 1, 11, 13, 9, 2, iron);
    metal(-10, 1, 13, 11, 8, 1, 0x814128);
    for (let x = -9; x <= -1; x++) {
        const h = Math.abs(x + 5) === 4 ? 5 : 7;
        for (let y = 1; y <= h; y++) put(x, y, 13, y === h ? 0xfd5b0f : hot(), 'glass');
    }
    for (let x = -8; x <= -2; x += 2) metal(x, 5, 14, 1, 4, 1, iron);
    for (let z = 14; z <= 25; z++) {
        for (let x = -7; x <= -3; x++) put(x, 1, z, hot(), 'glass');
        for (const x of [-9, -2]) {
            metal(x, 1, z, 2, 2, 1, iron);
            metal(x, 3, z, 2, 1, 1, z % 4 < 2 ? amber : steel);
        }
    }
    metal(-7, 1, 26, 5, 1, 1, steel);

    // Compact yellow service truck with a black tipper bed.
    metal(5, 2, 10, 7, 2, 12, amber);
    for (const x of [4, 11]) for (const z of [11, 17]) {
        metal(x, 1, z, 2, 3, 3, rubber);
        metal(x, 2, z + 1, 2, 1, 1, 0x83919a);
    }
    for (const x of [5, 11]) metal(x, 4, 10, 1, 2, 6, steel);
    metal(5, 4, 10, 7, 2, 1, steel);
    metal(5, 4, 16, 7, 2, 5, amber);
    box(5, 6, 16, 7, 2, 5, 0x134663, 'glass');
    metal(5, 8, 16, 7, 1, 5, amber);
    metal(5, 2, 22, 7, 1, 1, iron);
    for (const x of [5, 10]) metal(x, 3, 22, 2, 1, 1, white);

    for (const [x, z] of [[-13,17],[-18,19],[-21,-1],[9,4],[28,10],[25,16],[7,-13]]) barrel(x, 1, z);
    for (const [x, z] of [[-31,-14], [29,-18], [31,4]]) tree(x, 1, z);
    for (let x = -30; x <= -24; x += 3) metal(x, 1, 21, 2, 1, 1, amber);
}

export function highrise({put, box, barrel, tree, rand}) {
    // The canal is open water. The roadway can be severed from either bank.
    shoreline({box, rand}, -36, -6, -25, 24, true);
    shoreline({box, rand}, 10, 36, -25, 24, true);
    const metal = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, 'metal');
    const lawn = 0x7db942, glass = [0x105978, 0x117798, 0x1596ad, 0x50c5d4];
    // Window tints run in columns with occasional sunlit offices.
    function tower(x, z, size, floors, balconies) {
        const height = floors * 4;
        for (let floor = 0; floor < floors; floor++) {
            const y = floor * 4 + 1;
            const lip = balconies && floor ? 1 : 0;
            const c = balconies ? white : 0x334560;
            box(x - lip, y, z - lip, size + 2 * lip, 1, size + 2 * lip, c);
            for (let i = 0; i < size; i++) {
                const frame = i % 4 === 0;
                for (const edge of [0, size - 1]) {
                    const tint = () => rand() < .045 ? 0xffc15e : glass[Math.min(3, Math.floor(floor / 3) + Math.floor(rand() * 2))];
                    const mullion = balconies ? 0x265371 : white;
                    box(x + i, y + 1, z + edge, 1, 3, 1, frame ? mullion : tint(), frame ? 'brick' : 'glass');
                    box(x + edge, y + 1, z + i, 1, 3, 1, frame ? mullion : tint(), frame ? 'brick' : 'glass');
                }
            }
        }
        box(x - 1, height + 1, z - 1, size + 2, 1, size + 2, white);
        for (const edge of [-1, size]) {
            metal(x + edge, height + 2, z - 1, 1, 1, size + 2, steel);
            metal(x - 1, height + 2, z + edge, size + 2, 1, 1, steel);
        }
    }

    // The financial tower carries a yellow helipad and a radio mast.
    tower(-28, -20, 17, 8, false);
    for (const x of [-28, -24, -20, -16, -12]) {
        metal(x, 1, -4, 1, 32, 1, white);
        metal(x, 1, -20, 1, 32, 1, white);
    }
    for (const z of [-20, -16, -12, -8, -4]) metal(-12, 1, z, 1, 32, 1, white);
    for (const x of [-29, -11]) metal(x, 1, -14, 1, 32, 4, amber);
    ring(put, -20, 34, -12, 7, amber);
    ring(put, -20, 34, -12, 6, steel, true);
    for (const x of [-23, -18]) metal(x, 34, -16, 2, 1, 9, white);
    metal(-21, 34, -12, 3, 1, 1, white);
    metal(-27, 34, -6, 1, 3, 1, iron);
    metal(-27, 37, -6, 1, 1, 1, red);

    // Low arcade and its striped canopy.
    box(-34, 1, -1, 17, 1, 7, 0x975236);
    for (const z of [-1, 5]) {
        box(-34, 2, z, 17, 7, 1, 0xe36e43);
        for (let i = 0; i < 4; i++) box(-33 + 4 * i, 2, z, 3, 4, 1, 0x245276, 'glass');
    }
    for (const x of [-34, -18]) box(x, 1, -1, 1, 8, 7, 0xe36e43);
    box(-34, 9, -1, 17, 1, 7, white);
    for (let i = 0; i < 17; i++) {
        const stripe = i % 4 < 2 ? red : white;
        box(i - 34, 6, 5, 1, 1, 3, stripe);
        put(i - 34, 5, 7, stripe);
    }
    for (const x of [-32, -25]) metal(x, 10, 1, 4, 1, 3, steel);

    // Terrace hotel with a blue roof pool, sun deck and two parasols.
    tower(15, -22, 17, 6, true);
    box(16, 26, -21, 15, 1, 15, 0xd79c62, 'wood');
    box(17, 26, -20, 9, 1, 13, white);
    box(18, 26, -19, 7, 1, 11, 0x1de4eb, 'glass');
    for (const z of [-17, -10]) {
        metal(28, 27, z, 1, 3, 1, white);
        box(26, 30, z - 1, 5, 1, 3, red);
        box(27, 30, z - 2, 3, 1, 5, amber);
        put(28, 31, z, red);
    }
    tower(12, -4, 9, 3, true);
    box(12, 14, -4, 9, 1, 9, lawn, 'leaf');
    for (const z of [-3, 2]) box(13, 15, z, 7, 1, 2, 0x268051, 'leaf');

    // Street across the canal with pedestrian paths, low railings and lights.
    metal(-35, 1, 7, 71, 1, 10, steel);
    for (let x = -34; x <= 34; x += 6) metal(x, 1, 12, 3, 1, 1, white);
    for (const z of [7, 16]) {
        box(-35, 1, z, 71, 1, 1, 0xbeb9a8);
        for (const x of [-33, -18, 20, 34]) {
            metal(x, 2, z, 1, 6, 1, iron);
            metal(x, 7, z, 1, 1, 3, iron);
            metal(x, 6, z + 1, 1, 1, 2, 0xffd668);
        }
        metal(-13, 2, z, 31, 1, 1, red);
    }
    // Cables are stair-stepped with overlapping corners so they can be cut.
    for (const x of [-7, 11]) {
        box(x - 2, -5, 6, 5, 6, 12, 0x8999a3);
        for (const z of [6, 16]) metal(x - 1, 1, z, 3, 14, 2, red);
        for (const y of [10, 13]) metal(x - 1, y, 8, 3, 2, 8, red);
        for (const z of [6, 17]) {
            metal(x, 15, z, 1, 1, 1, white);
            for (const dir of [-1, 1]) {
                let prev = 14;
                for (let i = 1; i <= 9; i++) {
                    const h = Math.round(6 + 8 * (1 - i / 9) ** 2);
                    metal(x + dir * i, h, z, 1, prev + 1 - h, 1, red);
                    if (i % 3 === 0) metal(x + dir * i, 1, z, 1, h - 1, 1, steel);
                    prev = h;
                }
            }
        }
    }

    // Street traffic. A bright cab crossing the bridge gives the player a scale cue.
    function car(x, z, color) {
        for (const a of [x + 1, x + 5]) metal(a, 2, z, 1, 1, 3, rubber);
        metal(x, 3, z, 7, 1, 3, color);
        box(x + 1, 4, z, 4, 1, 3, 0x203e57, 'glass');
        metal(x + 1, 5, z, 4, 1, 3, color);
        for (const b of [z, z + 2]) put(x + 6, 3, b, white, 'glass');
    }
    car(-29, 13, 0x60b1cf);
    car(-2, 13, amber);
    car(22, 9, 0xfe6733);

    // Waterfront parks. All trees and planters are separate demolition targets.
    for (const x of [-32, 13]) {
        box(x, 1, 18, 20, 1, 5, lawn, 'earth');
        for (let i = 0; i < 5; i++) box(x + i * 4, 1, 23, 3, 1, 1, white);
        for (const i of (x < 0 ? [1, 16] : [16])) tree(x + i, 2, 20);
        for (const i of [5, 10]) {
            box(x + i, 2, 19, 4, 1, 2, 0x8c4c26, 'wood');
            box(x + i, 3, 19, 4, 1, 1, 0xeb8e3b, 'wood');
        }
    }
    for (const [x, z] of [[-32,-18],[-33,-7],[-9,-13],[29,0],[34,2]]) tree(x, 1, z);
    for (const [x, z] of [[-13,2],[-8,-1],[-32,-11],[24,3],[30,4],[12,-12],[12,-18]]) barrel(x, 1, z);
    for (const x of [-27, -21, 19, 25]) barrel(x, 2, 22);
}
