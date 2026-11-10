import { PMTiles } from 'pmtiles';

const WORLD_METRES = 2 * Math.PI * 6378137;
const LIMIT = 85.05112878;
const ZXY = 'https://tiles.mapterhorn.com';
export const terrainAttribution = '<a href="https://mapterhorn.com/attribution/">© Mapterhorn</a>';
export const tileTemplate = ZXY + '/{z}/{x}/{y}.webp';

// The Source Cooperative mirror supports browser CORS for archive byte ranges.
const archiveURL = name => `https://data.source.coop/mapterhorn/mapterhorn/${name}.pmtiles`;
const customURL = import.meta.env.VITE_DEM_PMTILES;
export const planet = new PMTiles(customURL ? new URL(customURL, location.href).href : archiveURL('planet'));

export function mercator([lon, lat]) {
  const radians = Math.max(-LIMIT, Math.min(LIMIT, lat)) * Math.PI / 180;
  return [(lon + 180) / 360, (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2];
}

export function selectionBounds(ring) {
  const xy = ring.map(mercator);
  const west = Math.min(...xy.map(point => point[0]));
  const east = Math.max(...xy.map(point => point[0]));
  const north = Math.min(...xy.map(point => point[1]));
  const south = Math.max(...xy.map(point => point[1]));
  const metres = WORLD_METRES / Math.cosh(Math.PI * (1 - north - south));
  return { xy, west, north, east, south, width: (east - west) * metres, height: (south - north) * metres };
}

export function inside(x, y, ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i];
    const [c, d] = ring[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit;
  }
  return hit;
}

async function decodeTile(bytes) {
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  try {
    const size = image.width;
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const rgba = context.getImageData(0, 0, size, size).data;
    const height = new Float32Array(size * size);
    for (let i = 0, p = 0; i < height.length; i++, p += 4) {
      height[i] = rgba[p] * 256 + rgba[p + 1] + rgba[p + 2] / 256 - 32768;
    }
    return { size, height };
  } finally {
    image.close();
  }
}

async function tileReader(zoom, signal) {
  const archives = new Map();
  const cache = new Map();
  const planetHeader = await planet.getHeader().catch(() => null);

  function read(z, x, y) {
    const key = `${z}/${x}/${y}`;
    if (!cache.has(key)) cache.set(key, load(z, x, y));
    return cache.get(key);
  }

  async function load(z, x, y) {
    signal.throwIfAborted();
    let archive = planetHeader && z <= planetHeader.maxZoom && z >= planetHeader.minZoom ? planet : null;
    if (!archive && !customURL && z > 12) {
      const name = `6-${x >> (z - 6)}-${y >> (z - 6)}`;
      if (!archives.has(name)) {
        const regional = new PMTiles(archiveURL(name));
        archives.set(name, regional.getHeader().then(header => ({ regional, header })).catch(() => null));
      }
      const result = await archives.get(name);
      if (result && z <= result.header.maxZoom && z >= result.header.minZoom) archive = result.regional;
    }
    if (archive) {
      const tile = await archive.getZxy(z, x, y, signal).catch(() => null);
      if (tile) return { ...(await decodeTile(tile.data)), z };
    }
    signal.throwIfAborted();
    const response = await fetch(`${ZXY}/${z}/${x}/${y}.webp`, { signal });
    if (response.ok && response.headers.get('content-type')?.startsWith('image/')) {
      return { ...(await decodeTile(await response.arrayBuffer())), z };
    }
    if (z > 0 && [204, 400, 404].includes(response.status)) return read(z - 1, x >> 1, y >> 1);
    throw new Error(`Elevation tile ${z}/${x}/${y} is unavailable (HTTP ${response.status}).`);
  }

  const n = 2 ** zoom;
  return (x, y) => read(zoom, (x % n + n) % n, Math.max(0, Math.min(n - 1, y)));
}

export async function loadTerrain(ring, signal, progress) {
  const bounds = selectionBounds(ring);
  const { west, north, east, south } = bounds;
  const span = Math.max(east - west, south - north);
  const zoom = Math.min(17, Math.max(0, Math.round(Math.log2(256 / (span * 512)))));
  const world = 512 * 2 ** zoom;
  const minX = Math.floor((west * world - .5) / 512);
  const maxX = Math.floor((east * world + .5) / 512);
  const minY = Math.floor((north * world - .5) / 512);
  const maxY = Math.floor((south * world + .5) / 512);
  const read = await tileReader(zoom, signal);
  const tiles = new Map();
  const jobs = [];
  let loaded = 0;
  const total = (maxX - minX + 1) * (maxY - minY + 1);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      jobs.push(read(x, y).then(tile => {
        tiles.set(`${x}/${y}`, tile);
        progress(++loaded, total);
      }));
    }
  }
  await Promise.all(jobs);
  signal.throwIfAborted();

  function pixel(x, y) {
    const tile = tiles.get(`${Math.floor(x / 512)}/${Math.floor(y / 512)}`);
    const stride = 512 * 2 ** (zoom - tile.z);
    const col = Math.floor(((x % stride + stride) % stride) * tile.size / stride);
    const row = Math.floor(((Math.max(0, Math.min(world - 1, y))) % stride) * tile.size / stride);
    return tile.height[row * tile.size + col];
  }

  const sample = (u, v) => {
    const px = (west + u * (east - west)) * world - .5;
    const py = (north + v * (south - north)) * world - .5;
    const x = Math.floor(px), y = Math.floor(py);
    const fx = px - x, fy = py - y;
    const top = pixel(x, y) * (1 - fx) + pixel(x + 1, y) * fx;
    const bottom = pixel(x, y + 1) * (1 - fx) + pixel(x + 1, y + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
  return { ...bounds, sample, zoom: Math.min(...Array.from(tiles.values(), tile => tile.z)) };
}
