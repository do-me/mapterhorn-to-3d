import { Map as MapLibreMap, NavigationControl, ScaleControl, addProtocol, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { planet, terrainAttribution, tileTemplate } from './dem.js';

const defaultView = [12.30, 46.62, 11.2, 0];
const unwrap = (lng, reference) => lng + 360 * Math.round((reference - lng) / 360);
setWorkerUrl(workerUrl);
const protocol = new Protocol();
protocol.add(planet);
addProtocol('pmtiles', protocol.tile);

export function createMap({ onSelection, onStatus, onChange }) {
  const map = new MapLibreMap({
    container: 'map',
    center: defaultView.slice(0, 2),
    zoom: defaultView[2],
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
  const globeToggle = document.querySelector('#globe-toggle');
  let tool = 'pan';
  let selected = null;
  let gesture = null;
  let mapProjection = 'mercator';
  let styleReady = false, pendingView = null;

  function applyProjection() {
    if (styleReady && (map.getProjection()?.type ?? 'mercator') !== mapProjection) {
      map.setProjection({ type: mapProjection });
    }
  }

  function setProjection(next) {
    mapProjection = next;
    globeToggle.setAttribute('aria-pressed', next === 'globe');
    applyProjection();
    paint();
    onChange();
  }

  function setView([lng, lat, zoom, bearing]) {
    map.jumpTo({ center: [lng, lat], zoom, bearing });
  }

  map.on('style.load', () => {
    styleReady = true;
    applyProjection();
    if (pendingView) {
      const view = pendingView;
      pendingView = null;
      setView(view);
    }
  });
  globeToggle.addEventListener('click', () => {
    map.stop();
    setProjection(mapProjection === 'globe' ? 'mercator' : 'globe');
  });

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
      styleReady = false;
      map.setStyle({ ...style, projection: { type: mapProjection } }, { diff: false });
      map.once('style.load', addRelief);
    })
    .catch(() => {
      if (map.isStyleLoaded()) addRelief();
      else map.once('style.load', addRelief);
    });
  map.on('error', event => console.warn('Map tile or style error', event.error));

  function projectSelection() {
    if (!selected) return null;
    const points = selected.map(point => map.project(point));
    if (mapProjection === 'globe' && points.some((point, i) => {
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return true;
      const location = map.unproject(point);
      const [lng, lat] = selected[i];
      // A point behind the globe can project onto its visible side.
      return !location || Math.abs(unwrap(location.lng, lng) - lng) > .0001 || Math.abs(location.lat - lat) > .0001;
    })) return null;
    return points;
  }

  function paint() {
    const points = gesture ? gesture.points : projectSelection();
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
    onChange();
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
    const ring = [];
    let reference = map.getCenter().lng;
    for (const point of points) {
      const location = map.unproject(point);
      const projected = location && mapProjection === 'globe' ? map.project(location) : null;
      if (!location || Math.abs(location.lat) > 85.051129
        || (projected && Math.hypot(projected.x - point.x, projected.y - point.y) > 1)) {
        onStatus('Draw within the visible map and away from the poles.', true);
        paint();
        return;
      }
      const lng = mapProjection === 'globe' ? unwrap(location.lng, reference) : location.lng;
      ring.push([lng, location.lat]);
      reference = lng;
    }
    select(ring);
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
  map.on('moveend', event => {
    if (event.originalEvent) onChange();
  });
  map.on('resize', paint);
  map.on('projectiontransition', paint);
  paint();
  return {
    getState() {
      const mapView = pendingView ?? [...map.getCenter().toArray(), map.getZoom(), map.getBearing()];
      return { mapView, mapProjection, tool };
    },
    restore({ mapView = null, mapProjection = 'mercator', tool = 'pan', ring = null }) {
      map.stop();
      setProjection(mapProjection);
      const view = mapView ?? defaultView;
      pendingView = styleReady ? null : view;
      if (styleReady) setView(view);
      setTool(tool);
      select(ring);
    },
    resize: () => map.resize(),
    clear: () => select(null),
  };
}
