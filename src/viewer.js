import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { makeRelief } from './mesh.js';

const PREVIEW_SAMPLES = 12;
const PREVIEW_EDGE = 880;
const meshSettings = ['surface', 'scale', 'paper', 'pattern', 'spacing', 'gap', 'depth'];

function studioSky() {
  const w = 64, h = 32;
  const data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const sky = Math.sin(Math.PI * (y + .5) / h) ** 2;
    const level = y < h / 2 ? .20 + sky * .17 : .38 + (1 - sky) * .25;
    for (let x = 0; x < w; x++) {
      data.set([level * .94, level, level * 1.07, 1], (y * w + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

function getPNG(canvas) {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const context = copy.getContext('2d');
  context.drawImage(canvas, 0, 0);
  context.font = `${Math.max(10, Math.round(canvas.width / 100))}px system-ui`;
  context.textAlign = 'right';
  context.textBaseline = 'bottom';
  context.fillStyle = '#303c35';
  context.fillText('© Mapterhorn · mapterhorn.com/attribution', copy.width - 12, copy.height - 10);
  return new Promise((resolve, reject) => copy.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('The browser could not encode the PNG.'));
  }));
}

export async function createViewer(container, terrain, initial, { onStatus, onError }) {
  if (!navigator.gpu) throw new Error('This renderer needs WebGPU. Open the app in a recent browser with GPU acceleration enabled.');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe5de');
  scene.environment = studioSky();
  const camera = new THREE.OrthographicCamera(-7, 7, 7, -7, .05, 140);
  const sun = new THREE.DirectionalLight('#fff1dd', 2.4);
  scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: '#dce2d9', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 });
  const renderer = new THREE.WebGPURenderer({ alpha: false, trackTimestamp: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  let tracer, controls, observer, relief, model, settings, frame, capture, settled = false, disposed = false;
  const canvas = renderer.domElement;

  function stop(error) {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    controls?.dispose();
    canvas.remove();
    capture?.reject(error || new Error('Render closed.'));
    capture = null;
    releaseGPU().catch(cause => console.warn('Could not release the renderer', cause));
  }

  async function releaseGPU() {
    // Let the path tracer's pending sample-count readbacks finish before device teardown.
    await renderer.backend.device?.queue.onSubmittedWorkDone().catch(() => {});
    tracer?.dispose();
    model?.geometry.dispose();
    floor.geometry.dispose();
    floor.material.dispose();
    material.dispose();
    scene.environment.dispose();
    await renderer.dispose();
  }

  function setSize(edge) {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    const long = edge ?? Math.min(PREVIEW_EDGE, Math.max(width, height));
    renderer.setSize(Math.max(1, Math.round(long * width / Math.max(width, height))), Math.max(1, Math.round(long * height / Math.max(width, height))), false);
    const half = 7.1 * Math.max(1, 1 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    tracer.updateCamera();
  }

  function light(next) {
    const a = THREE.MathUtils.degToRad(next.azimuth), e = THREE.MathUtils.degToRad(next.elevation);
    sun.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(25);
    sun.updateMatrixWorld();
  }

  function update(next) {
    light(next);
    if (!settings || meshSettings.some(key => settings[key] !== next[key])) {
      const result = makeRelief(terrain, next);
      if (model) {
        scene.remove(model);
        model.geometry.dispose();
      } else {
        const y = result.top / 3;
        camera.position.set(13, 13 + y, 16);
        controls.target.set(0, y, 0);
        controls.update();
      }
      relief = result;
      model = new THREE.Mesh(relief.geometry, material);
      scene.add(model);
      tracer.setScene(scene, camera);
    } else if (settings.azimuth !== next.azimuth || settings.elevation !== next.elevation) {
      tracer.updateLights();
    }
    settings = next;
    return relief;
  }

  function finishCapture() {
    const job = capture;
    // Copy the canvas while the final WebGPU frame is still current.
    getPNG(canvas).then(job.resolve, job.reject);
    capture = null;
    controls.enabled = true;
    tracer.maxSamples = PREVIEW_SAMPLES;
    setSize();
  }

  function tick() {
    if (disposed) return;
    try {
      // Sample counts can reach the target asynchronously between frames.
      // Present that last frame before pausing or copying it for export.
      if (!settled || !tracer.complete || capture) {
        tracer.renderSample();
        settled = tracer.complete;
        if (settled && capture) finishCapture();
      }
      frame = requestAnimationFrame(tick);
    } catch (error) {
      stop(error);
      onError(error);
    }
  }

  try {
    await renderer.init();
    if (!renderer.backend.isWebGPUBackend) throw new Error('A WebGPU device is unavailable. Enable GPU acceleration and reload.');
    renderer.onDeviceLost = () => {
      if (disposed) return;
      const error = new Error('The WebGPU device was lost. Return to the map and reopen the studio.');
      stop(error);
      onError(error);
    };
    container.append(canvas);
    tracer = new WebGPUPathTracer(renderer);
    tracer.asyncCompile = true;
    tracer.maxBounces = 4;
    tracer.maxSamples = PREVIEW_SAMPLES;
    tracer.fadeDuration = 1;
    tracer.addEventListener('progress', event => onStatus(event, Boolean(capture)));
    tracer.addEventListener('complete', () => onStatus({ stage: 'complete', progress: 1 }, Boolean(capture)));

    controls = new OrbitControls(camera, canvas);
    controls.maxPolarAngle = Math.PI / 2 - .09;
    controls.minZoom = .4;
    controls.maxZoom = 8;
    setSize();
    update(initial);
    controls.addEventListener('change', () => tracer.updateCamera());

    observer = new ResizeObserver(() => {
      if (!capture) setSize();
    });
    observer.observe(container);
    frame = requestAnimationFrame(tick);
  } catch (error) {
    stop(error);
    throw error;
  }

  return {
    get relief() { return relief; },
    update,
    dispose: stop,
    exportPNG(edge, samples) {
      return new Promise((resolve, reject) => {
        capture = { resolve, reject };
        controls.enabled = false;
        tracer.maxSamples = samples;
        setSize(edge);
        tracer.reset();
      });
    },
    cancelExport() {
      if (!capture) return;
      capture.reject(new DOMException('Export canceled', 'AbortError'));
      capture = null;
      controls.enabled = true;
      tracer.maxSamples = PREVIEW_SAMPLES;
      setSize();
    },
  };
}
