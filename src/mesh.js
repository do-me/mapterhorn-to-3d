import { BufferGeometry, Color, Float32BufferAttribute } from 'three/webgpu';
import { inside } from './dem.js';

// A small clearance keeps flat triangles from overlapping the studio floor.
const GROUND_CLEARANCE = .0001;
const MAX_GRID_POINTS = 150_000;

function paperAxis(length, spacing, gap) {
  const interval = spacing / length;
  if (interval >= 1) return null;
  if (gap === 1) return { count: 0, halfWidth: 0 };

  const halfWidth = interval * (1 - gap) / 2;
  const count = Math.floor((1 - 2 * halfWidth) / interval) + 1;
  // Center the full strips. The selection can clip an extra strip on either side.
  const first = (1 - (count - 1) * interval) / 2;
  return { interval, halfWidth, count, first };
}

function boundaryLimit(pattern) {
  return pattern?.count ? 2 * (pattern.count + 2) : 0;
}

function axis(cells, pattern) {
  const points = Array.from({ length: cells + 1 }, (_, i) => i / cells);
  if (pattern?.count) {
    const { interval, halfWidth, count, first } = pattern;
    for (let i = -1; i <= count; i++) {
      const center = first + i * interval;
      const start = center - halfWidth, end = center + halfWidth;
      if (start > 0 && start < 1) points.push(start);
      if (end > 0 && end < 1) points.push(end);
    }
  }
  return points.sort((a, b) => a - b).filter((value, i, all) => !i || value - all[i - 1] > 1e-8);
}

function inGap(position, pattern) {
  if (!pattern) return false;
  if (!pattern.count) return true;
  const { interval, halfWidth, first } = pattern;
  const center = first + Math.round((position - first) / interval) * interval;
  return Math.abs(position - center) >= halfWidth;
}

function edgeKey(a, b) {
  return a < b ? `${a}/${b}` : `${b}/${a}`;
}

function interpolate(points, a, b, t, elevation) {
  const [x1, z1, h1] = points[a], [x2, z2, h2] = points[b];
  const x = Math.fround(x1 + (x2 - x1) * t), z = Math.fround(z1 + (z2 - z1) * t);
  if (x === x1 && z === z1) return a;
  if (x === x2 && z === z2) return b;
  return points.push([x, z, elevation ?? h1 + (h2 - h1) * t]) - 1;
}

function addPolygon(faces, points, polygon, type) {
  for (let i = 1; i + 1 < polygon.length; i++) {
    const a = polygon[0], b = polygon[i], c = polygon[i + 1];
    const [x, z] = points[a], [bx, bz] = points[b], [cx, cz] = points[c];
    if ((bx - x) * (cz - z) < (bz - z) * (cx - x)) faces.push([a, b, c, type]);
  }
}

function surfaceEdges(faces) {
  const unmatched = new Map();
  const seams = [];
  for (const [a, b, c, type] of faces) {
    for (const [from, to] of [[a, b], [b, c], [c, a]]) {
      const key = edgeKey(from, to);
      const other = unmatched.get(key);
      if (!other) unmatched.set(key, [from, to, type]);
      else {
        unmatched.delete(key);
        if (other[2] !== type) seams.push(type === 1 ? [from, to] : other);
      }
    }
  }
  return { boundary: [...unmatched.values()], seams };
}

function separatePinches(points, faces, boundary) {
  const degree = new Uint8Array(points.length);
  for (const [a, b] of boundary) {
    degree[a]++;
    degree[b]++;
  }
  if (!degree.some(value => value > 2)) return faces;

  // Two islands touching only at one point would share a non-manifold vertical edge.
  const clipped = [], corners = new Map();
  function corner(a, b) {
    const key = `${a}/${b}`;
    if (!corners.has(key)) corners.set(key, interpolate(points, a, b, .02));
    return corners.get(key);
  }
  for (const [a, b, c, type] of faces) {
    const polygon = [];
    for (const [from, to] of [[a, b], [b, c], [c, a]]) {
      polygon.push(degree[from] > 2 ? corner(from, to) : from);
      if (degree[to] > 2) polygon.push(corner(to, from));
    }
    addPolygon(clipped, points, polygon, type);
  }
  return clipped;
}

function printFrame(print, points, faces, top) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [a, b, c] of faces) {
    for (const i of [a, b, c]) {
      const [x, z] = points[i];
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
  }
  const factor = print.sizeMm / Math.max(maxX - minX, maxZ - minZ);
  if (!(Math.fround(factor) > 0) || !(Math.fround(print.baseMm) > 0)
    || !Number.isFinite(Math.fround(factor * Math.max(10, top) + print.baseMm))) {
    throw new Error('Enter a positive STL size and base thickness within the format’s numeric range.');
  }
  return { factor, centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2 };
}

export function makeRelief(terrain, settings, print = null) {
  const { width, height, west, east, north, south, xy, sample } = terrain;
  const span = Math.max(width, height);
  const scale = 10 / span;
  const spacing = settings.spacing ?? span * .036;
  const grooveEnabled = settings.paper && settings.gap > 0 && settings.depth > 0;
  if (grooveEnabled && !(spacing > 0)) throw new Error('Paper spacing must be greater than zero.');
  const throughCut = grooveEnabled && settings.depth === 100;
  const grooveFloor = grooveEnabled && !throughCut;
  const gap = settings.gap / 100;
  const horizontal = grooveEnabled && settings.pattern !== 'rows' ? paperAxis(width, spacing, gap) : null;
  const vertical = grooveEnabled && settings.pattern !== 'columns' ? paperAxis(height, spacing, gap) : null;
  const xCells = Math.max(4, Math.round(width / span * settings.meshCells));
  const yCells = Math.max(4, Math.round(height / span * settings.meshCells));
  const xPoints = xCells + 1 + boundaryLimit(horizontal);
  const yPoints = yCells + 1 + boundaryLimit(vertical);
  if (xPoints * yPoints > MAX_GRID_POINTS) {
    throw new Error('This mesh is too dense. Reduce mesh cells or increase paper spacing.');
  }
  const u = axis(xCells, horizontal);
  const v = axis(yCells, vertical);
  const nx = u.length, ny = v.length;
  const cellsX = nx - 1, cellsY = ny - 1;
  const heights = new Float32Array(nx * ny);
  const cells = new Uint8Array(cellsX * cellsY);
  let min = Infinity, max = -Infinity;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) heights[j * nx + i] = sample(u[i], v[j]);
  }
  for (let j = 0; j < cellsY; j++) {
    const centerV = (v[j] + v[j + 1]) / 2;
    const rowGap = inGap(centerV, vertical);
    for (let i = 0; i < cellsX; i++) {
      const centerU = (u[i] + u[i + 1]) / 2;
      if (!inside(west + centerU * (east - west), north + centerV * (south - north), xy)) continue;
      const isGap = rowGap || inGap(centerU, horizontal);
      cells[j * cellsX + i] = isGap ? 2 : 1;
      const k = j * nx + i;
      min = Math.min(min, heights[k], heights[k + 1], heights[k + nx], heights[k + nx + 1]);
      max = Math.max(max, heights[k], heights[k + 1], heights[k + nx], heights[k + nx + 1]);
    }
  }
  if (!Number.isFinite(min)) throw new Error('The selection is too thin to sample. Draw a wider shape.');

  const ground = min + settings.offset;
  if (settings.offset > 0 && ground >= max) return { geometry: null, min, max, ground, top: 0 };
  const points = Array.from(heights, (h, i) => [
    Math.fround((u[i % nx] - .5) * width * scale),
    Math.fround((v[Math.floor(i / nx)] - .5) * height * scale),
    h,
  ]);
  let faces = [];
  const crossings = new Map();
  const smooth = settings.smooth && settings.offset > 0;

  function cutoffPoint(a, b) {
    const key = edgeKey(a, b);
    if (crossings.has(key)) return crossings.get(key);
    const from = points[a][2], to = points[b][2];
    const point = interpolate(points, a, b, (ground - from) / (to - from), ground);
    crossings.set(key, point);
    return point;
  }

  function addTerrainFace(a, b, c, type) {
    if (!smooth) {
      addPolygon(faces, points, [a, b, c], type);
      return;
    }
    const triangle = [a, b, c];
    const clipped = [];
    for (let i = 0; i < 3; i++) {
      const from = triangle[i], to = triangle[(i + 1) % 3];
      const above = points[from][2] > ground, nextAbove = points[to][2] > ground;
      if (above) clipped.push(from);
      if (above !== nextAbove) clipped.push(cutoffPoint(from, to));
    }
    addPolygon(faces, points, clipped, type);
  }

  for (let j = 0; j < cellsY; j++) {
    for (let i = 0; i < cellsX; i++) {
      const type = cells[j * cellsX + i];
      if (!type || (throughCut && type === 2)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (settings.offset > 0 && Math.max(heights[a], heights[b], heights[c], heights[d]) <= ground) continue;
      addTerrainFace(a, c, b, type);
      addTerrainFace(b, c, d, type);
    }
  }
  if (!faces.length) return { geometry: null, min, max, ground, top: 0 };

  let edges = surfaceEdges(faces);
  if (print) {
    const repaired = separatePinches(points, faces, edges.boundary);
    if (repaired !== faces) {
      faces = repaired;
      edges = surfaceEdges(faces);
    }
  }

  const positions = [], colors = [], indices = [];
  const natural = settings.surface === 'natural' && !settings.paper;
  const green = new Color('#597450'), meadow = new Color('#a8a379'), rock = new Color('#918581'), snow = new Color('#e6e8e2');
  const clay = new Color('#e9e4da'), paper = new Color('#efe4ca');
  const base = new Color(settings.paper ? '#bfae8e' : natural ? '#6e7260' : '#b7ae9f');
  const cut = new Color('#d1bd99'), groove = new Color('#a39175');
  const tint = new Color();
  const range = Math.max(1, max - min);
  const relief = settings.scale * scale;
  const remaining = 1 - settings.depth / 100;

  function quantizedHeight(h) {
    const above = Math.max(0, h - ground);
    const step = settings.heightStep;
    const steps = above / step;
    return step > 0 && Number.isFinite(steps) ? Math.floor(steps) * step : above;
  }

  const top = GROUND_CLEARANCE + quantizedHeight(max) * relief;
  if (!Number.isFinite(top) || top > 1000) throw new Error('Terrain is too tall to render. Reduce the vertical scale or ground offset.');
  const { factor, centerX, centerZ } = print ? printFrame(print, points, faces, top) : { factor: 1, centerX: 0, centerZ: 0 };
  const surfaceBase = print?.baseMm ?? GROUND_CLEARANCE;
  const floor = print ? 0 : GROUND_CLEARANCE;
  const count = points.length;
  const layers = grooveFloor ? 2 : 1;

  function vertex(x, y, z, color) {
    const index = positions.length / 3;
    positions.push(Math.fround(x), Math.fround(y), Math.fround(z));
    if (!print) colors.push(color.r, color.g, color.b);
    return index;
  }

  for (let layer = 0; layer < layers; layer++) {
    for (const [x, z, h] of points) {
      const relative = Math.min(1, Math.max(0, (h - min) / range));
      const y = surfaceBase + quantizedHeight(Math.min(h, max)) * relief * factor * (layer ? remaining : 1);
      let color = layer ? groove : settings.paper ? paper : clay;
      if (!print && natural) {
        const elevation = Math.max(0, Math.min(1, (h - 2100) / 850));
        tint.copy(green).lerp(meadow, Math.min(1, relative * 1.5)).lerp(rock, relative ** 2).lerp(snow, elevation ** 2);
        color = tint;
      }
      vertex((x - centerX) * factor, y, (z - centerZ) * factor, color);
    }
  }

  const bottom = layers * count;
  if (print) {
    for (const [x, z] of points) vertex((x - centerX) * factor, 0, (z - centerZ) * factor, base);
  }

  for (const [a, b, c, type] of faces) {
    const offset = (type - 1) * count;
    indices.push(a + offset, b + offset, c + offset);
    if (print) indices.push(a + bottom, c + bottom, b + bottom);
  }

  function wall(a, b, upper, lower, color) {
    const aTop = a + (upper - 1) * count, bTop = b + (upper - 1) * count;
    const topA = positions[3 * aTop + 1], topB = positions[3 * bTop + 1];
    const bottomA = lower ? positions[3 * (a + (lower - 1) * count) + 1] : Math.fround(floor);
    const bottomB = lower ? positions[3 * (b + (lower - 1) * count) + 1] : Math.fround(floor);
    if (topA === bottomA && topB === bottomB) return;
    const x1 = positions[3 * aTop], z1 = positions[3 * aTop + 2];
    const x2 = positions[3 * bTop], z2 = positions[3 * bTop + 2];
    const k = vertex(x1, topA, z1, color);
    vertex(x2, topB, z2, color);
    vertex(x2, bottomB, z2, color);
    vertex(x1, bottomA, z1, color);
    if (topB > bottomB) indices.push(k, k + 2, k + 1);
    if (topA > bottomA) indices.push(k, k + 3, k + 2);
  }

  for (const [a, b, type] of edges.boundary) {
    if (grooveFloor && type === 1) {
      // Split high outer walls at the groove level so adjoining wall edges match.
      wall(a, b, 2, 0, base);
      wall(a, b, 1, 2, base);
    } else {
      wall(a, b, type, 0, type === 2 || throughCut ? cut : base);
    }
  }
  for (const [a, b] of edges.seams) wall(a, b, 1, 2, cut);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  if (!print) {
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
  }
  return { geometry, min, max, ground, top };
}
