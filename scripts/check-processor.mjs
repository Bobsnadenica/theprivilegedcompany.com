import assert from 'node:assert/strict';
import { chipMesh } from '../processor-model.js';

const mesh = chipMesh();
const vertexSize = 7;
assert.equal(mesh.length % (3 * vertexSize), 0);
const finishes = new Set();
for (let i = 0; i < mesh.length; i += vertexSize) {
    const [x, y, z, nx, ny, nz, finish] = mesh.subarray(i, i + vertexSize);
    assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(z) < .2);
    assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < .00001);
    if (finish === 0) assert.equal(nz, 1, 'The engraving must face out from the lid');
    if (finish === 2) assert.equal(nz, -1, 'The contact grid must face out from the underside');
    finishes.add(finish);
}
assert.deepEqual([...finishes].sort(), [0, 1, 2, 3, 4, 5, 6]);
console.log('PASS: bounded CPU geometry, unit surface normals and both outward-facing textured caps.');
