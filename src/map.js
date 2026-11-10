import { Map as MapLibreMap, NavigationControl, ScaleControl, addProtocol, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { planet, terrainAttribution, tileTemplate } from './dem.js';

const center = [12.30, 46.62];
const example = [[12.245, 46.65], [12.353, 46.65], [12.353, 46.591], [12.245, 46.591]];
setWorkerUrl(workerUrl);
const protocol = new Protocol();
protocol.add(planet);
addProtocol('pmtiles', protocol.tile);

export function createMap({ onSelection, onStatus }) {
  const map = new MapLibreMap({
    container: 'map',
    center,
    zoom: 11.2,
    maxZoom: 18,
    maxPitch: 0,
    dragRotate: false,
    style: { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#e6eae1' } }] },
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), 'top-left');
  map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');

  const surface = document.querySelector('#drawing');
  const outline = document.querySelector('#outline path');
  const coordinates = document.querySelector('#coordinates');
  const toolButtons = [...document.querySelectorAll('[data-tool]')];
  const hint = document.querySelector('#tool-hint');
  let tool = 'pan';
  let selected = null;
  let gesture = null;

  async function addRelief() {
    const useArchive = await planet.getHeader().then(() => true).catch(() => false);
    map.addSource('dem', {
      type: 'raster-dem',
      tileSize: 512,
      encoding: 'terrarium',
      attribution: terrainAttribution,
      ...(useArchive ? { url: `pmtiles://${planet.source.getKey()}` } : { tiles: [tileTemplate], maxzoom: 12 }),
    });
    const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')?.id;
    map.addLayer({
      id: 'relief', type: 'hillshade', source: 'dem',
      paint: {
        'hillshade-shadow-color': '#263b34',
        'hillshade-highlight-color': '#f7f6e5',
        'hillshade-exaggeration': .58,
      },
    }, labels);
  }

  fetch('https://tiles.openfreemap.org/styles/positron')
    .then(response => {
      if (!response.ok) throw new Error('Basemap unavailable');
      return response.json();
    })
    .then(style => {
      map.setStyle(style, { diff: false });
      map.once('style.load', addRelief);
    })
    .catch(() => {
      if (map.isStyleLoaded()) addRelief();
      else map.once('style.load', addRelief);
    });
  map.on('error', event => console.warn('Map tile or style error', event.error));

  function paint() {
    const points = gesture ? gesture.points : selected?.map(point => map.project(point));
    outline.setAttribute('d', points?.length ? `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')} Z` : '');
    const { lng, lat } = map.getCenter().wrap();
    coordinates.textContent = `${Math.abs(lat).toFixed(3)}° ${lat < 0 ? 'S' : 'N'}  ·  ${Math.abs(lng).toFixed(3)}° ${lng < 0 ? 'W' : 'E'}`;
  }

  function select(ring) {
    selected = ring;
    onSelection(ring);
    paint();
  }

  function setTool(next) {
    gesture = null;
    tool = next;
    surface.hidden = tool === 'pan';
    for (const button of toolButtons) button.setAttribute('aria-pressed', button.dataset.tool === tool);
    hint.textContent = {
      pan: 'Drag the map to explore. Scroll to zoom.',
      rectangle: 'Drag corner to corner to select a rectangle.',
      lasso: 'Drag around the area and release to close the outline.',
    }[tool];
    paint();
  }

  function pointer(event) {
    const rect = surface.getBoundingClientRect();
    return { x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)), y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)) };
  }

  surface.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0) return;
    map.stop();
    onStatus('');
    const start = pointer(event);
    gesture = { id: event.pointerId, start, points: [start] };
    surface.setPointerCapture(event.pointerId);
    paint();
  });

  function extend(event) {
    if (gesture?.id !== event.pointerId) return;
    const point = pointer(event);
    const { start, points } = gesture;
    if (tool === 'rectangle') {
      gesture.points = [start, { x: point.x, y: start.y }, point, { x: start.x, y: point.y }];
    } else {
      const last = points.at(-1);
      if (points.length < 1500 && Math.hypot(point.x - last.x, point.y - last.y) >= 3) points.push(point);
    }
    paint();
  }

  surface.addEventListener('pointermove', extend);
  surface.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    extend(event);
    const { points } = gesture;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    gesture = null;
    if (points.length < 3 || Math.max(...xs) - Math.min(...xs) < 8 || Math.max(...ys) - Math.min(...ys) < 8) {
      onStatus('Draw a larger area and try again.', true);
      paint();
      return;
    }
    select(points.map(point => map.unproject(point).toArray()));
    setTool('pan');
  });
  surface.addEventListener('lostpointercapture', event => {
    if (gesture?.id === event.pointerId) {
      gesture = null;
      paint();
    }
  });

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && tool !== 'pan') setTool('pan');
  });
  for (const button of toolButtons) button.addEventListener('click', () => setTool(button.dataset.tool));
  map.on('move', paint);
  map.on('resize', paint);
  paint();
  return {
    resize: () => map.resize(),
    clear: () => select(null),
    example() {
      setTool('pan');
      map.fitBounds([example[3], example[1]], { padding: 65, duration: 0 });
      select(example);
    },
  };
}
