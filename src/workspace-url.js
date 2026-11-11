const VERSION = '1';
const MAX_POINTS = 1500;
const COORDINATE_SCALE = 1e6;
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const TOOLS = ['pan', 'rectangle', 'lasso'];

// Delta-encode the coordinates in URL-safe variable-length integers to keep lasso links compact.
function encodeRing(ring) {
  const previous = [0, 0];
  let encoded = '';
  for (const point of ring) {
    for (let axis = 0; axis < 2; axis++) {
      const coordinate = Math.round(point[axis] * COORDINATE_SCALE);
      const delta = coordinate - previous[axis];
      previous[axis] = coordinate;
      let value = delta < 0 ? -2 * delta - 1 : 2 * delta;
      while (value >= 32) {
        encoded += DIGITS[value % 32 + 32];
        value = Math.floor(value / 32);
      }
      encoded += DIGITS[value];
    }
  }
  return encoded;
}

function decodeRing(encoded) {
  if (!encoded) return null;
  const ring = [];
  const previous = [0, 0];
  let axis = 0, value = 0, factor = 1;
  for (const character of encoded) {
    const digit = DIGITS.indexOf(character);
    if (digit < 0 || ring.length >= MAX_POINTS || factor > 32 ** 8) return null;
    value += (digit % 32) * factor;
    if (digit >= 32) {
      factor *= 32;
      continue;
    }
    previous[axis] += value % 2 ? -(value + 1) / 2 : value / 2;
    if (axis === 1) {
      const [lng, lat] = previous.map(coordinate => coordinate / COORDINATE_SCALE);
      if (Math.abs(lng) > 1e6 || Math.abs(lat) > 85.051129) return null;
      ring.push([lng, lat]);
    }
    axis = 1 - axis;
    value = 0;
    factor = 1;
  }
  return !axis && factor === 1 && ring.length >= 3 ? ring : null;
}

function tuple(value, length) {
  const parts = value?.split(',');
  if (parts?.length !== length || parts.some(part => !part.trim())) return null;
  const numbers = parts.map(Number);
  return numbers.every(Number.isFinite) ? numbers : null;
}

function validMap(view) {
  return view && Math.abs(view[0]) <= 1e6 && Math.abs(view[1]) <= 90
    && view[2] >= -2 && view[2] <= 18 && Math.abs(view[3]) <= 360;
}

function validCamera(view) {
  return view && view.slice(0, 6).every(value => Math.abs(value) <= 1e6)
    && view.slice(0, 3).some((value, i) => value !== view[i + 3])
    && view[6] >= .4 && view[6] <= 8 && view[7] > 0 && view[7] <= 1e6
    && view[8] >= 1 && view[8] <= 1e7;
}

export function readWorkspace(hash) {
  const params = new URLSearchParams(hash.length <= 64_000 ? hash.slice(1) : '');
  if (params.get('pm') !== VERSION) return { values: new URLSearchParams(), panels: [] };

  const mapView = tuple(params.get('map'), 4);
  const camera = tuple(params.get('camera'), 9);
  const tool = params.get('tool');
  return {
    mapView: validMap(mapView) ? mapView : null,
    mapProjection: params.get('mapProjection') === 'globe' ? 'globe' : 'mercator',
    camera: validCamera(camera) ? camera : null,
    ring: decodeRing(params.get('area')),
    tool: TOOLS.includes(tool) ? tool : 'pan',
    studio: params.get('view') === 'studio',
    values: params,
    panels: params.get('panels')?.split(',') ?? [],
  };
}

export function workspaceHash({ mapView, mapProjection, ring, tool, studio, camera, values, panels }) {
  const params = new URLSearchParams({ pm: VERSION });
  const pack = (key, list) => params.set(key, list.map(value => Number(value.toFixed(7))).join(','));
  if (validMap(mapView)) pack('map', mapView);
  if (mapProjection === 'globe') params.set('mapProjection', 'globe');
  if (tool !== 'pan') params.set('tool', tool);
  if (ring) params.set('area', encodeRing(ring));
  if (studio) params.set('view', 'studio');
  if (validCamera(camera)) pack('camera', camera);
  if (panels.length) params.set('panels', panels.join(','));
  for (const [key, value] of Object.entries(values)) {
    params.set(key, typeof value === 'boolean' ? (value ? '1' : '0') : (value ?? ''));
  }
  return '#' + params;
}
