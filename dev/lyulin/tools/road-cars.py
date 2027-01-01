"""Bake the five credited GLBs into one-draw city meshes. See README for inputs."""
from pathlib import Path
import gzip
import json
import struct
import sys

import meshoptimizer as meshopt
import numpy as np
import trimesh

TARGET = Path(__file__).resolve().parents[1] / "models"
# Numbers are mesh parts in each source GLB. Omit stock wheels and plates.
# All cars are fitted in a common 4.5 unit bay, nose along +Z, then fitted
# to their gameplay envelope at runtime. door = back, hinge, sill, belt,
# window slope, top, lower and upper lateral cuts. Wheels and wipers
# use this same space. The inboard edge follows the window up to the roof.
CARS = {
    "avant": ("2f6aea", [0, 9, 10, 11, 12], (-.31, .87, .27, .92, 1.21, 1.362, .608, .507)),
    "e34": ("1baa01", [i for i in range(3, 36) if i not in (20, 21, 29)],
            (-.285, .79, .29, .89, 1.12, 1.296, .602, .535)),
    "golf": ("d576cd", [1, 2, 3, 5, 6, 8, 11, 13], (-.421, .922, .32, .997, 1.36, 1.485, .656, .607)),
    "q7": ("65917c", [*range(15), *range(39, 54)], (-.288, .859, .36, 1.062, 1.2, 1.462, .637, .566)),
    "passat": ("480c07", [1, 2, 3, 4, 6, 8, 11, 12, 13, 14, 17, 19, 20],
               (-.265, .89, .26, .895, 1.49, 1.324, .61, .545)),
}
# Surface keys refer to the shared vehicle atlas in road-cars.js.
INK, PAINT, WINDOW, SILVER, BRAKE, LIGHT, AMBER, TRIM, CLOTH, RUBBER, ALLOY = range(11)
SURFACES = {
    "e34": {PAINT: [19, 31, 34], WINDOW: [10], SILVER: [3, 5, 7, 8, 18, 22, 28],
            BRAKE: [12], LIGHT: [24, 33], AMBER: [17, 26], CLOTH: [13, 14, 23], RUBBER: [4, 11, 15]},
    "q7": {PAINT: [6], WINDOW: [2], SILVER: [0, 1, 3, 7, 9], ALLOY: [4, 39],
           LIGHT: [40, 42, 51], BRAKE: [48, 50], AMBER: [43, 44, 45, 46, 47, 52, 53], CLOTH: [8, 14]},
    "passat": {PAINT: [12, 13], WINDOW: [19], SILVER: [6, 14, 20], BRAKE: [3, 8],
               LIGHT: [17], AMBER: [4], RUBBER: [1]},
    "golf": {PAINT: [11], SILVER: [2, 5], AMBER: [3], ALLOY: [6], BRAKE: [1], LIGHT: [8]},
    "avant": {WINDOW: [9], CLOTH: [0, 12]},
}


def load(path):
    with path.open("rb") as f:
        f.seek(12)
        size, chunk = struct.unpack("<I4s", f.read(8))
        assert chunk == b"JSON"
        credit = json.loads(f.read(size))["asset"]["extras"]
    if not credit["license"].startswith("CC-BY-4.0"):
        raise ValueError(f"Unexpected license for {path.name}")
    scene = trimesh.load(path, process=False, merge_primitives=False)
    parts = []
    for node in scene.graph.nodes_geometry:
        transform, key = scene.graph[node]
        if isinstance(scene.geometry[key], trimesh.Trimesh):
            mesh = scene.geometry[key].copy(include_cache=True)
            mesh.apply_transform(transform)
            parts.append(mesh)
    return credit, parts


def surfaces(name, i, mesh, centers):
    x, y, z = centers.T
    result = np.full(len(centers), next((k for k, ids in SURFACES[name].items() if i in ids), INK))
    if name == "avant" and i in (10, 11):
        # Resolve material boundaries in the artist's albedo before quantising.
        tex = np.asarray(mesh.visual.material.baseColorTexture)
        h, w = tex.shape[:2]
        u, v = mesh.visual.uv[mesh.faces].mean(1).T
        r, g, b = tex[((1-v)*h).astype(int) % h, (u*w).astype(int) % w, :3].astype(float).T
        if i == 10:
            result[(b > 23) & (b > r*1.35)] = PAINT
        result[(r > 43) & (r > g*1.5) & (z < -1.6)] = BRAKE
        result[(r > 78) & (g > 68)] = SILVER
        result[(z > 1.89) & (abs(x) > .334) & (y > .52) & (y < .78) & (result != PAINT)] = LIGHT
        result[(z < -1.91) & (abs(x) > .523) & (y > .586) & (y < .896) & (result != PAINT)] = BRAKE
    if name == "golf":
        if i == 13:
            result[(y > .96) & (y < 1.51) & (z > -2.13) & (z < 1.23)] = WINDOW
        if i == 6:
            result[z < -1.7] = BRAKE
        if i == 2:
            result[(z < -2.15) & (y < .72)] = -1  # remove the old plate
    if name == "q7" and i == 4:
        result[(abs(x) > .77) & (y > .47)] = PAINT
    return result


def corners(name, meshes, selected):
    all_v = np.vstack([m.vertices for m in meshes])
    span = np.ptp(all_v, axis=0)
    origin = all_v.min(0) + span * [.5, 0, .5]
    faces = []
    for i in selected:
        mesh = meshes[i]
        p = (mesh.vertices-origin) * (4.5 / max(span))
        n = mesh.vertex_normals
        if name == "golf":
            p = np.column_stack((-p[:, 2], p[:, 1], p[:, 0]))
            n = np.column_stack((-n[:, 2], n[:, 1], n[:, 0]))
        if name == "golf" and i == 11:
            # Smooth neighbouring facets on the hood, keeping hard seams.
            _, lookup = np.unique(p.round(4), axis=0, return_inverse=True)
            normal = np.zeros_like(n)
            np.add.at(normal, lookup, n)
            avg = normal[lookup]
            avg /= np.maximum(1e-8, np.linalg.norm(avg, axis=1, keepdims=True))
            n = np.where((avg*n).sum(1, keepdims=True) > .78, avg, n)
        v = np.column_stack((p, n))[mesh.faces]
        kinds = surfaces(name, i, mesh, v[:, :, :3].mean(1))
        if name == "golf" and i in (11, 13):
            # Remove whole wheel islands rather than individual triangles
            # around a wheel well. Keep the adjoining bumper watertight.
            weld = mesh.copy()
            weld.merge_vertices(merge_tex=True, merge_norm=True)
            components = trimesh.graph.connected_components(weld.face_adjacency,
                                                             nodes=np.arange(len(v)))
            for ids in components:
                pts = v[ids, :, :3].reshape(-1, 3)
                x, y, z = (pts.max(0)+pts.min(0))*.5
                if (abs(x) > .61 and y < .51 and .99 < abs(z) < 1.72) or y < .12:
                    kinds[ids] = -1
                elif i == 11 and len(ids) > 1000:
                    kinds[ids] = PAINT
        faces.append(np.concatenate([v, np.broadcast_to(kinds[:, None, None], (*v.shape[:2], 1))], 2)[kinds >= 0])
    return np.concatenate(faces)


def lod(triangles, size):
    # Simplify the whole car together so neighbouring materials follow the
    # same edge collapses. Keep hard seams between paint, lamps and windows.
    if size < 4000:
        triangles = triangles[triangles[:, 0, 6] != CLOTH]
    flat = triangles.reshape(-1, 7)
    key = flat[:, [0, 1, 2, 6]].round(4)
    unique, take, indices = np.unique(key, axis=0, return_index=True, return_inverse=True)
    pos = np.ascontiguousarray(unique[:, :3], dtype=np.float32)
    indices = indices.ravel().astype(np.uint32)
    dst = np.empty_like(indices)
    n = meshopt.simplify(dst, indices, pos, target_index_count=size*3,
                         target_error=.014 if size < 4000 else .004, options=meshopt.SIMPLIFY_PRUNE)
    result = flat[take][dst[:n]].reshape(-1, 3, 7)
    assert np.all(np.ptp(result[:, :, 6], axis=1) == 0)
    # Choose the authored normal on the correct side of each crease.
    normals = flat[:, 3:6]
    order = np.argsort(indices, kind="stable")
    offsets = np.concatenate(([0], np.cumsum(np.bincount(indices))))
    face = np.cross(result[:, 1, :3]-result[:, 0, :3], result[:, 2, :3]-result[:, 0, :3])
    face /= np.maximum(1e-8, np.linalg.norm(face, axis=1, keepdims=True))
    for j in range(3):
        best = (result[:, j, 3:6]*face).sum(1)
        for k in np.flatnonzero(best < .67):
            vertex = dst[3*k+j]
            candidates = normals[order[offsets[vertex]:offsets[vertex+1]]]
            result[k, j, 3:6] = candidates[np.argmax(candidates @ face[k])]
    return result


def doors(triangles, measurements):
    """Cut side panels once, offline. Points on the seam are shared in space."""
    back, hinge, sill, belt, slope, top, width, crown = measurements
    inset = (width - crown) / (top - sill)
    out = []
    x, y, z = triangles[:, :, :3].transpose(2, 0, 1)
    # The previous vertical clip left a strip of the front window on
    # the fixed body even when the door was open or glass was broken.
    # A tapered cut includes that strip while preserving the headliner.
    candidates = ((abs(x).max(1) > crown) & (y.max(1) > sill) & (y.min(1) < top)
                  & (z.max(1) > back) & (z.min(1) < hinge))
    # The armrest and trim are tagged as upholstery too. Move the outer
    # lining with the panel, leaving the seat upholstery in the cabin.
    candidates &= (triangles[:, 0, 6] != CLOTH) | (abs(x).min(1) > width + .018)

    # Keep the fixed windscreen in place where the pillars meet. Some of
    # the licensed shells use a single glass material for all four sides.
    glass = triangles[:, 0, 6] == WINDOW
    facet = np.cross(triangles[:, 1, :3]-triangles[:, 0, :3],
                     triangles[:, 2, :3]-triangles[:, 0, :3])
    candidates &= ~glass | (abs(facet[:, 0]) > .64 * np.linalg.norm(facet, axis=1)) | (y.max(1) < belt + .068)

    def store(poly, side):
        for j in range(2, len(poly)):
            out.append((poly[0], poly[j-1], poly[j], side))

    for face in triangles[candidates]:
        side = 1 if face[:, 0].mean() > 0 else -1
        poly = list(face)
        # Keep the roof and windscreen pillars on the chassis. The inner
        # window channel moves with the door, as does the outboard mirror.
        mirror = abs(face[:, 0]).max() > width + .171 and face[:, 2].mean() > .31
        upper = top if face[0, 6] == WINDOW or mirror else belt + .053
        for dist in (lambda p: side*p[0]-width+inset*(p[1]-sill),
                     lambda p: p[1]-sill, lambda p: upper-p[1],
                     lambda p: p[2]-back, lambda p: hinge-p[2], lambda p: hinge-p[2]-slope*(p[1]-belt)):
            inside, outside = [], []
            a, da = poly[-1], dist(poly[-1])
            for b in poly:
                db = dist(b)
                if (da < 0) != (db < 0):
                    point = a + (b-a) * (da / (da-db))
                    inside.append(point)
                    outside.append(point)
                (inside if db >= 0 else outside).append(b)
                a, da = b, db
            store(outside, 0)
            poly = inside
            if len(poly) < 3:
                break
        store(poly, side)
    sliced = np.array([face[:3] for face in out])
    sliced[:, :, 6] += np.array([face[3] % 3 for face in out])[:, None]*16
    # Close exposed edge cuts. The outer skin is normally single-sided,
    # so opening a door would leave the ends of the trim floating in air.
    jambs = []
    skins = sliced[((sliced[:, 0, 6].astype(int) & 15) == PAINT) &
                   (sliced[:, 0, 6] >= 16)]
    for face in skins:
        side = 1 if face[0, 6] < 32 else -1
        for a, b in zip(face, np.roll(face, 1, axis=0)):
            for axis, plane, direction in ((2, back, -1), (2, hinge, 1), (1, sill, -1)):
                if abs(a[axis]-plane) + abs(b[axis]-plane) > 1e-6:
                    continue
                edge = np.array([a, b, b, a])
                edge[2:, 0] = side * (width + .038)
                edge[:, 3:6] = 0
                edge[:, 3+axis] = direction
                edge[:, 6] = INK + (side % 3)*16
                if np.cross(b[:3]-a[:3], edge[2, :3]-a[:3])[axis] * direction < 0:
                    edge = edge[::-1]
                jambs.extend((edge[[0, 1, 2]], edge[[0, 2, 3]]))
    return np.concatenate([triangles[~candidates], sliced, np.array(jambs).reshape(-1, 3, 7)])


def pack(triangles):
    values = triangles.reshape(-1, 7).copy()
    values[:, :3] *= 10000
    normal = values[:, 3:6]
    normal *= 127 / np.maximum(1e-8, np.linalg.norm(normal, axis=1, keepdims=True))
    values, idx = np.unique(np.rint(values).astype(np.int16), axis=0, return_inverse=True)
    assert len(values) < 65535
    idx = idx.reshape(-1, 3)
    idx = idx[(idx != np.roll(idx, 1, axis=1)).all(axis=1)]
    data = np.empty((len(values), 10), dtype=np.uint8)
    data[:, :6] = np.ascontiguousarray(values[:, :3], dtype="<i2").view(np.uint8)
    data[:, 6:] = values[:, 3:]
    return struct.pack("<II", len(values), idx.size) + data.tobytes() + idx.astype("<u2").tobytes()


def build(folder):
    TARGET.mkdir(exist_ok=True)
    credits = {}
    for name, (prefix, parts, door) in CARS.items():
        credit, meshes = load(folder / (prefix + ".glb"))
        credits[name] = credit
        src = corners(name, meshes, parts)
        middle = lod(src, 2350)
        close = doors(lod(src, 11500) if len(src) > 16000 else src, door)
        encoded = gzip.compress(b"LYC1" + pack(middle) + pack(close), compresslevel=9, mtime=0)
        print(name, len(src), len(middle), len(close), len(encoded))
        (TARGET / (name + ".bin")).write_bytes(encoded)
    (TARGET / "credits.json").write_text(json.dumps(credits, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
