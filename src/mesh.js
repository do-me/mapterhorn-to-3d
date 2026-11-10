import { BufferGeometry, Color, Float32BufferAttribute } from 'three/webgpu';
import { inside } from './dem.js';

const BASE = .28;
const DENSITY = 192;

function axis(cells, strips, gap) {
  const points = Array.from({ length: cells + 1 }, (_, i) => i / cells);
  for (let i = 1; i < strips; i++) {
    points.push((i - gap / 2) / strips, (i + gap / 2) / strips);
  }
  return points.sort((a, b) => a - b).filter((value, i, all) => !i || value - all[i - 1] > 1e-8);
}

function inGap(position, strips, gap) {
  const index = position * strips;
  const line = Math.round(index);
  return line > 0 && line < strips && Math.abs(index - line) < gap / 2;
}

export function makeRelief(terrain, settings) {
  const { width, height, west, east, north, south, xy, sample } = terrain;
  const span = Math.max(width, height);
  const scale = 10 / span;
  const spacing = settings.spacing / 1000 * span;
  const columns = settings.paper && settings.pattern !== 'rows' ? Math.max(2, Math.round(width / spacing)) : 1;
  const rows = settings.paper && settings.pattern !== 'columns' ? Math.max(2, Math.round(height / spacing)) : 1;
  const gap = settings.gap / 100;
  const u = axis(Math.max(4, Math.round(width / span * DENSITY)), columns, gap);
  const v = axis(Math.max(4, Math.round(height / span * DENSITY)), rows, gap);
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
    const rowGap = inGap(centerV, rows, gap);
    for (let i = 0; i < cellsX; i++) {
      const centerU = (u[i] + u[i + 1]) / 2;
      if (!inside(west + centerU * (east - west), north + centerV * (south - north), xy)) continue;
      cells[j * cellsX + i] = rowGap || inGap(centerU, columns, gap) ? 2 : 1;
      const k = j * nx + i;
      min = Math.min(min, heights[k], heights[k + 1], heights[k + nx], heights[k + nx + 1]);
      max = Math.max(max, heights[k], heights[k + 1], heights[k + nx], heights[k + nx + 1]);
    }
  }
  if (!Number.isFinite(min)) throw new Error('The selection is too thin to sample. Draw a wider shape.');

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

  function vertex(x, y, z, color) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    colors.push(color.r, color.g, color.b);
    return index;
  }

  // A continuous surface and a second, lower surface under the cuts share the same sampling grid.
  for (let layer = 0; layer < (settings.paper ? 2 : 1); layer++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const h = heights[j * nx + i];
        const relative = Math.min(1, Math.max(0, (h - min) / range));
        const y = BASE + (h - min) * relief * (layer ? remaining : 1);
        let color = layer ? groove : settings.paper ? paper : clay;
        if (natural) {
          const elevation = Math.max(0, Math.min(1, (h - 2100) / 850));
          tint.copy(green).lerp(meadow, Math.min(1, relative * 1.5)).lerp(rock, relative ** 2).lerp(snow, elevation ** 2);
          color = tint;
        }
        vertex((u[i] - .5) * width * scale, y, (v[j] - .5) * height * scale, color);
      }
    }
  }

  function wall(a, b, lowerLayer) {
    // Duplicate wall vertices to keep normals sharp at the cut edge.
    const high = a >= nx * ny ? 2 : 1;
    const color = lowerLayer || high === 2 ? cut : base;
    const bottom = id => lowerLayer ? positions[(id + nx * ny) * 3 + 1] : .012;
    const x1 = positions[3 * a], z1 = positions[3 * a + 2];
    const x2 = positions[3 * b], z2 = positions[3 * b + 2];
    const k = vertex(x1, positions[3 * a + 1], z1, color);
    vertex(x2, positions[3 * b + 1], z2, color);
    vertex(x2, bottom(b), z2, color);
    vertex(x1, bottom(a), z1, color);
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }

  for (let j = 0; j < cellsY; j++) {
    for (let i = 0; i < cellsX; i++) {
      const cell = j * cellsX + i, type = cells[cell];
      if (!type) continue;
      const offset = type === 2 ? nx * ny : 0;
      const a = j * nx + i + offset, b = a + 1, c = a + nx, d = c + 1;
      indices.push(a, c, b, b, c, d);
      const edges = [
        [a, b, j > 0 ? cells[cell - cellsX] : 0],
        [b, d, i < cellsX - 1 ? cells[cell + 1] : 0],
        [d, c, j < cellsY - 1 ? cells[cell + cellsX] : 0],
        [c, a, i > 0 ? cells[cell - 1] : 0],
      ];
      for (const [from, to, neighbour] of edges) {
        if (!neighbour || (type === 1 && neighbour === 2)) wall(from, to, neighbour === 2);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, min, max, top: BASE + (max - min) * relief };
}
