import './style.css';
import { createMap } from './map.js';
import { loadTerrain, selectionBounds } from './dem.js';

const $ = id => document.getElementById(id);
const open = $('open-viewer'), download = $('download'), back = $('back');
const form = $('settings'), fields = form.elements;
let ring, bounds, viewer, loading, updateTimer, exporting = false;

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const distance = metres => metres < 1000 ? `${number.format(metres)} m` : `${number.format(metres / 1000)} km`;
const dimensions = area => `${distance(area.width)} × ${distance(area.height)}`;

function status(id, message, error = false) {
  const item = $(id);
  item.textContent = message;
  item.hidden = !message;
  item.classList.toggle('error', error);
}

function canRender() {
  return bounds && Math.min(bounds.width, bounds.height) >= 5 && Math.max(bounds.width, bounds.height) <= 500_000;
}

const map = createMap({
  onSelection(next) {
    ring = next;
    bounds = next ? selectionBounds(next) : null;
    $('selection-info').textContent = bounds ? dimensions(bounds) : 'No area selected';
    $('clear').disabled = !ring;
    open.disabled = !canRender();
    status('map-status', bounds && !canRender() ? 'Choose an area between 5 m and 500 km across.' : '', true);
  },
  onStatus: (message, error) => status('map-status', message, error),
});

$('example').onclick = map.example;
$('clear').onclick = map.clear;

function showStudio(show) {
  for (const id of ['render-stage', 'render-panel', 'back']) $(id).hidden = !show;
  for (const id of ['map-stage', 'select-panel']) $(id).hidden = show;
  $(show ? 'select-step' : 'render-step').removeAttribute('aria-current');
  $(show ? 'render-step' : 'select-step').setAttribute('aria-current', 'step');
  if (!show) map.resize();
}

function settings() {
  return Object.fromEntries(
    [...fields].filter(field => field.name).map(field => [
      field.name,
      field.type === 'checkbox' ? field.checked : field.type === 'range' ? Number(field.value) : field.value,
    ]),
  );
}

function updateLabels() {
  const values = settings();
  const outputs = {
    scale: `${values.scale}×`, azimuth: `${values.azimuth}°`, elevation: `${values.elevation}°`,
    spacing: distance((bounds ? Math.max(bounds.width, bounds.height) : 1000) * values.spacing / 1000),
    gap: `${values.gap}%`, depth: `${values.depth}%`,
  };
  for (const output of form.querySelectorAll('output')) output.value = outputs[output.dataset.value];
  $('paper-settings').hidden = !values.paper;
  fields.surface.disabled = values.paper || exporting;
  return values;
}

function showTerrainInfo(relief, zoom) {
  $('terrain-info').textContent = `${dimensions(bounds)} · ${Math.round(relief.min)}–${Math.round(relief.max)} m elevation · DEM z${zoom}`;
}

function renderProgress(event, isExport) {
  const { stage, progress } = event;
  const mode = isExport ? 'Export render' : 'Preview';
  const text = stage === 'compiling' ? 'Compiling WebGPU shaders…'
    : stage === 'building' ? 'Building terrain geometry…'
      : stage === 'complete' ? `${mode} complete` : `${mode} · ${Math.floor((progress ?? 0) * 100)}%`;
  if ($('render-progress').textContent !== text) status('render-progress', text);
}

function closeStudio() {
  loading?.abort();
  loading = null;
  clearTimeout(updateTimer);
  viewer?.dispose();
  viewer = null;
  exporting = false;
  setExportUI(false);
  status('map-status', '');
  open.disabled = !canRender();
  showStudio(false);
  open.focus();
}

open.onclick = async () => {
  if (!ring || !canRender() || loading) return;
  const controller = new AbortController();
  loading = controller;
  open.disabled = true;
  download.disabled = true;
  $('terrain-info').textContent = dimensions(bounds);
  status('render-progress', 'Reading Mapterhorn elevation tiles…');
  showStudio(true);
  back.focus();
  try {
    const terrain = await loadTerrain(ring, controller.signal, (done, total) => {
      if (!controller.signal.aborted) status('render-progress', `Reading elevation tiles · ${done}/${total}`);
    });
    const { createViewer } = await import('./viewer.js');
    controller.signal.throwIfAborted();
    status('render-progress', 'Preparing WebGPU renderer…');
    const instance = await createViewer($('viewer'), terrain, updateLabels(), {
      onStatus(event, isExport) {
        if (!controller.signal.aborted) renderProgress(event, isExport);
      },
      onError(error) {
        if (controller.signal.aborted) return;
        viewer = null;
        exporting = false;
        setExportUI(false);
        status('render-progress', error.message, true);
      },
    });
    if (controller.signal.aborted) {
      instance.dispose();
      return;
    }
    viewer = instance;
    viewer.zoom = terrain.zoom;
    showTerrainInfo(viewer.relief, viewer.zoom);
    download.disabled = false;
  } catch (error) {
    if (!controller.signal.aborted) {
      closeStudio();
      status('map-status', error.message || 'Could not prepare the terrain. Try again.', true);
    }
  }
};

back.onclick = closeStudio;
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', event => {
  updateLabels();
  if (['samples', 'resolution'].includes(event.target.name)) return;
  clearTimeout(updateTimer);
  updateTimer = setTimeout(() => {
    if (viewer && !exporting) {
      try {
        showTerrainInfo(viewer.update(settings()), viewer.zoom);
      } catch (error) {
        status('render-progress', error.message, true);
      }
    }
  }, 130);
});

function setExportUI(active) {
  for (const field of fields) field.disabled = active;
  fields.surface.disabled = active || fields.paper.checked;
  $('cancel-export').hidden = !active;
  download.disabled = active || !viewer;
  download.innerHTML = active ? 'Rendering PNG… <span>↓</span>' : 'Render &amp; export PNG <span>↓</span>';
}

download.onclick = async () => {
  if (!viewer || exporting) return;
  const current = viewer;
  const values = settings();
  clearTimeout(updateTimer);
  exporting = true;
  setExportUI(true);
  try {
    showTerrainInfo(current.update(values), current.zoom);
    status('render-progress', 'Starting export render…');
    const blob = await current.exportPNG(Number(values.resolution), Number(values.samples));
    if (current !== viewer) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paper-map-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    status('render-progress', 'PNG downloaded');
  } catch (error) {
    if (current === viewer) status('render-progress', error.name === 'AbortError' ? 'Export canceled' : error.message, error.name !== 'AbortError');
  } finally {
    if (current === viewer) {
      exporting = false;
      setExportUI(false);
    }
  }
};

$('cancel-export').onclick = () => viewer?.cancelExport();
updateLabels();
