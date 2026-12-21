import './style.css';
import { createMap } from './map.js';
import { loadTerrain, selectionBounds } from './dem.js';
import { enableNumberDrag } from './number-drag.js';
import { readWorkspace, workspaceHash } from './workspace-url.js';
import { examples, exampleWorkspace } from './examples.js';

const $ = id => document.getElementById(id);
const open = $('open-viewer'), download = $('download'), downloadSTL = $('download-stl'), back = $('back');
const form = $('settings'), fields = form.elements;
const pngFields = ['widthPx', 'heightPx'];
const stlFields = ['stlSize', 'stlBase'];
const exportFields = [...pngFields, ...stlFields];
const colorPickers = [...form.querySelectorAll('[data-color]')];
const panels = [...form.querySelectorAll('details')];
const copyLink = $('copy-link');
const defaultSettings = settings();
let ring, bounds, viewer, loading, updateTimer, urlTimer, shareTimer, savedCamera;
let exporting = null, studioOpen = false, restoring = false, lastURLWrite = -Infinity;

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
    discardViewer();
    ring = next;
    savedCamera = null;
    bounds = next ? selectionBounds(next) : null;
    $('selection-info').textContent = bounds ? dimensions(bounds) : 'No area selected';
    $('clear').disabled = !ring;
    open.disabled = !canRender();
    status('map-status', bounds && !canRender() ? 'Choose an area between 5 m and 500 km across.' : '', true);
    queueURL();
  },
  onStatus: (message, error) => status('map-status', message, error),
  onChange: queueURL,
});

for (const { id, name, style } of examples) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'example-card';
  link.href = `#example=${id}`;
  const card = document.createElement('article');
  const image = document.createElement('img');
  image.alt = '';
  image.width = 400;
  image.height = 300;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.src = `${import.meta.env.BASE_URL}examples/${id}.webp`;
  const title = document.createElement('h3');
  title.id = `example-${id}-title`;
  title.textContent = name;
  const caption = document.createElement('p');
  caption.id = `example-${id}-style`;
  caption.textContent = style;
  link.setAttribute('aria-labelledby', title.id);
  link.setAttribute('aria-describedby', caption.id);
  card.append(image, title, caption);
  link.append(card);
  item.append(link);
  $('example-grid').append(item);
}
$('clear').onclick = map.clear;

function showStudio(show) {
  studioOpen = show;
  for (const id of ['render-stage', 'render-panel']) $(id).hidden = !show;
  for (const id of ['map-stage', 'select-panel']) $(id).hidden = show;
  if (!show) map.resize();
  queueURL();
}

function settings(useDefaults = false) {
  const values = {};
  for (const field of fields) {
    if (!field.name) continue;
    const value = useDefaults && !field.validity.valid ? field.defaultValue : field.value;
    values[field.name] = field.type === 'checkbox' ? field.checked
      : field.type === 'number' ? (value === '' ? null : Number(value)) : value;
  }
  return values;
}

function saveURL() {
  clearTimeout(urlTimer);
  urlTimer = null;
  const hash = workspaceHash({
    ...map.getState(),
    ring,
    studio: studioOpen,
    camera: viewer?.getView() ?? savedCamera,
    values: settings(true),
    panels: panels.filter(panel => panel.open).map(panel => panel.id),
  });
  if (location.hash !== hash) {
    history.replaceState(history.state, '', hash);
    lastURLWrite = performance.now();
  }
}

function queueURL() {
  if (restoring) return;
  clearTimeout(urlTimer);
  urlTimer = setTimeout(saveURL, 240);
}

function recordCamera() {
  // Save the first change promptly, then limit URL writes during a drag or wheel gesture.
  if (!restoring && performance.now() - lastURLWrite >= 350) saveURL();
  else queueURL();
}

function restoreWorkspace() {
  clearTimeout(urlTimer);
  urlTimer = null;
  const preset = exampleWorkspace(location.hash);
  const fromGallery = Boolean(preset && $('example-grid').contains(document.activeElement));
  const state = readWorkspace(preset ?? location.hash);
  restoring = true;
  if (studioOpen) closeStudio(false);
  form.reset();
  for (const field of fields) {
    field.disabled = false;
    if (!field.name || !state.values.has(field.name)) continue;
    const value = state.values.get(field.name);
    if (field.type === 'checkbox') {
      if (value === '0' || value === '1') field.checked = value === '1';
    } else {
      const fallback = field.value;
      field.value = value;
      if (!field.validity.valid || (field.type === 'select-one' && field.selectedIndex < 0) || (value && !field.value)) {
        field.value = fallback;
      }
    }
  }
  for (const panel of panels) panel.open = state.panels.includes(panel.id);
  map.restore(state);
  savedCamera = state.camera;
  syncControls();
  restoring = false;
  if (state.studio && canRender()) openStudio(fromGallery);
}

function syncControls() {
  const paper = fields.paper.checked;
  const perspective = fields.projection.value === 'perspective';
  $('paper-settings').hidden = !paper;
  $('fov-field').hidden = !perspective;
  for (const field of fields) field.disabled = exporting;
  for (const field of $('paper-settings').querySelectorAll('input, select')) field.disabled = exporting || !paper;
  fields.surface.disabled = exporting || paper;
  fields.fov.disabled = exporting || !perspective;
  fields.spacing.placeholder = bounds
    ? `≈ ${number.format(Math.max(bounds.width, bounds.height) * .036)}`
    : 'Auto';
  for (const picker of colorPickers) {
    if (fields[picker.dataset.color].validity.valid) picker.value = fields[picker.dataset.color].value;
  }
}

function showTerrainInfo(relief, zoom) {
  const source = `${dimensions(bounds)} · ${Math.round(relief.min)}–${Math.round(relief.max)} m elevation · DEM z${zoom}`;
  const detail = relief.geometry ? '' : relief.ground >= relief.max
    ? ` · No terrain above ${number.format(relief.ground)} m.`
    : ' · The paper cuts removed the selected terrain.';
  $('terrain-info').textContent = source + detail;
}

function renderProgress(event, isExport) {
  const { stage, samples, target, width, height } = event;
  const mode = isExport ? 'Export render' : 'Preview';
  const size = `${width} × ${height}`;
  const text = stage === 'compiling' ? 'Compiling WebGPU shaders…'
    : stage === 'building' ? 'Building terrain geometry…'
      : stage === 'complete' ? `${mode} complete · ${size} · ${target} spp`
        : `${mode} · ${size} · ${Math.floor(samples?.avg ?? 0)}/${target} spp`;
  if ($('render-progress').textContent !== text) status('render-progress', text);
}

function discardViewer() {
  loading?.abort();
  loading = null;
  clearTimeout(updateTimer);
  updateTimer = null;
  viewer?.dispose();
  viewer = null;
  exporting = null;
}

function closeStudio(focus = true, keepViewer = false) {
  savedCamera = viewer?.getView() ?? savedCamera;
  if (keepViewer && viewer && !exporting) {
    if (updateTimer) applySettings();
    viewer.pause();
  } else {
    discardViewer();
  }
  setExportUI();
  status('map-status', '');
  open.disabled = !canRender();
  showStudio(false);
  if (focus) open.focus();
}

async function openStudio(focus = true) {
  if (!ring || !canRender() || studioOpen) return;
  if (viewer) {
    showStudio(true);
    if (focus) back.focus();
    viewer.resume();
    return;
  }
  if (loading) return;
  const controller = new AbortController();
  loading = controller;
  open.disabled = true;
  download.disabled = true;
  downloadSTL.disabled = true;
  $('terrain-info').textContent = dimensions(bounds);
  status('settings-error', '');
  status('render-progress', 'Reading Mapterhorn elevation tiles…');
  showStudio(true);
  if (focus) back.focus();
  try {
    const terrain = await loadTerrain(ring, controller.signal, (done, total) => {
      if (!controller.signal.aborted) status('render-progress', `Reading elevation tiles · ${done}/${total}`);
    });
    const { createViewer } = await import('./viewer.js');
    controller.signal.throwIfAborted();
    status('render-progress', 'Preparing WebGPU renderer…');
    syncControls();
    const instance = await createViewer($('viewer'), terrain, settings(true), {
      defaults: defaultSettings,
      view: savedCamera,
      onViewChange: recordCamera,
      onStatus(event, isExport) {
        if (!controller.signal.aborted && exporting !== 'stl') renderProgress(event, isExport);
      },
      onSettingsError(error) {
        if (!controller.signal.aborted) status('settings-error', `Showing defaults. ${error.message}`, true);
      },
      onError(error) {
        if (controller.signal.aborted) return;
        savedCamera = viewer?.getView() ?? savedCamera;
        viewer = null;
        loading = null;
        exporting = null;
        queueURL();
        setExportUI();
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
    setExportUI();
    queueURL();
  } catch (error) {
    if (!controller.signal.aborted) {
      loading = null;
      status('render-progress', error.message || 'Could not prepare the terrain. Try again.', true);
    }
  }
}

open.onclick = () => openStudio();
back.onclick = () => closeStudio(true, true);
form.addEventListener('submit', event => event.preventDefault());
function applySettings() {
  clearTimeout(updateTimer);
  updateTimer = null;
  if (!viewer || exporting) return;
  if ([...fields].some(input => !exportFields.includes(input.name) && !input.validity.valid)) {
    status('settings-error', 'Enter a valid value in the highlighted field.', true);
    return;
  }
  try {
    showTerrainInfo(viewer.update(settings()), viewer.zoom);
    status('settings-error', '');
  } catch (error) {
    status('settings-error', error.message, true);
  }
}

form.addEventListener('input', event => {
  const field = event.target;
  if (field.dataset.color) fields[field.dataset.color].value = field.value;
  syncControls();
  queueURL();
  if (exportFields.includes(field.name)) return;
  clearTimeout(updateTimer);
  updateTimer = setTimeout(applySettings, 160);
});
for (const panel of panels) panel.addEventListener('toggle', queueURL);
$('reset-view').onclick = () => viewer?.resetView();

function setExportUI() {
  syncControls();
  $('cancel-export').hidden = exporting !== 'png';
  download.disabled = downloadSTL.disabled = Boolean(exporting || !viewer);
  download.innerHTML = exporting === 'png' ? 'Rendering PNG… <span>↓</span>' : 'Render &amp; export PNG <span>↓</span>';
  downloadSTL.textContent = exporting === 'stl' ? 'Building STL…' : 'Export STL';
}

async function exportFile(format) {
  if (!viewer || exporting) return;
  const png = format === 'png';
  const unusedFields = png ? stlFields : pngFields;
  const invalid = [...fields].find(field => !unusedFields.includes(field.name) && !field.validity.valid);
  if (invalid) {
    const group = invalid.closest('details');
    if (group) group.open = true;
    invalid.reportValidity();
    return;
  }
  const current = viewer;
  const values = settings();
  clearTimeout(updateTimer);
  updateTimer = null;
  exporting = format;
  setExportUI();
  try {
    showTerrainInfo(current.update(values), current.zoom);
    status('settings-error', '');
    status('render-progress', png ? 'Starting export render…' : 'Building STL…');
    const blob = png ? await current.exportPNG(values.widthPx, values.heightPx) : await current.exportSTL(values);
    if (current !== viewer) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paper-map-${new Date().toISOString().slice(0, 10)}.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    status('render-progress', `${format.toUpperCase()} downloaded`);
  } catch (error) {
    if (current === viewer) status('render-progress', error.name === 'AbortError' ? 'Export canceled' : error.message, error.name !== 'AbortError');
  } finally {
    if (current === viewer) {
      exporting = null;
      setExportUI();
    }
  }
}

download.onclick = () => exportFile('png');
downloadSTL.onclick = () => exportFile('stl');

enableNumberDrag(form, field => {
  if (field === fields.spacing && bounds) return Math.max(bounds.width, bounds.height) * .036;
  if (field === fields.heightPx) {
    const view = $('viewer');
    return (fields.widthPx.valueAsNumber || Number(fields.widthPx.defaultValue)) * view.clientHeight / Math.max(1, view.clientWidth);
  }
  return Number(field.defaultValue);
});

$('cancel-export').onclick = () => viewer?.cancelExport();
copyLink.onclick = async () => {
  if (updateTimer) applySettings();
  saveURL();
  try {
    await navigator.clipboard.writeText(location.href);
    copyLink.textContent = 'Copied';
    $('share-status').textContent = 'Workspace link copied.';
  } catch {
    copyLink.textContent = 'In address bar';
    $('share-status').textContent = 'Copy the workspace link from the address bar.';
  }
  clearTimeout(shareTimer);
  shareTimer = setTimeout(() => { copyLink.textContent = 'Copy link'; }, 2000);
};
$('home-link').addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const home = location.pathname + location.search;
  if (location.hash) history.pushState(null, '', home);
  restoreWorkspace();
  document.querySelector('aside').scrollTop = 0;
});
window.addEventListener('hashchange', restoreWorkspace);
window.addEventListener('pagehide', () => {
  if (urlTimer) saveURL();
});
restoreWorkspace();
