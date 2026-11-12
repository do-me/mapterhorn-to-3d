import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { makeRelief } from './mesh.js';

const MAX_RENDER_PIXELS = 16_777_216;
const meshSettings = ['surface', 'scale', 'offset', 'smooth', 'heightStep', 'meshCells', 'paper', 'pattern', 'spacing', 'gap', 'depth'];
const lightSettings = ['azimuth', 'elevation', 'sunStrength', 'sunColor'];
const defaultDirection = new THREE.Vector3(13, 13, 16).normalize();

function studioSky(hex) {
  const color = new THREE.Color(hex);
  const w = 64, h = 32;
  const data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const sky = Math.sin(Math.PI * (y + .5) / h) ** 2;
    const level = y < h / 2 ? .20 + sky * .17 : .38 + (1 - sky) * .25;
    for (let x = 0; x < w; x++) {
      data.set([level * .94 * color.r, level * color.g, level * 1.07 * color.b, 1], (y * w + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

function getPNG(canvas, background) {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const context = copy.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, copy.width, copy.height);
  context.drawImage(canvas, 0, 0);
  context.font = `${Math.max(10, Math.round(canvas.width / 100))}px system-ui`;
  context.textAlign = 'right';
  context.textBaseline = 'bottom';
  // Choose legible attribution against both light and dark backdrops.
  const pixel = context.getImageData(copy.width - 14, copy.height - 14, 1, 1).data;
  context.fillStyle = pixel[0] * .2126 + pixel[1] * .7152 + pixel[2] * .0722 > 140 ? '#303c35' : '#f7f6f0';
  context.fillText('© Mapterhorn · mapterhorn.com/attribution', copy.width - 12, copy.height - 10);
  return new Promise((resolve, reject) => copy.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('The browser could not encode the PNG.'));
  }));
}

export async function createViewer(container, terrain, initial, { defaults, view, onViewChange, onStatus, onSettingsError, onError }) {
  if (!navigator.gpu) throw new Error('This renderer needs WebGPU. Open the app in a recent browser with GPU acceleration enabled.');

  const scene = new THREE.Scene();
  let camera = new THREE.OrthographicCamera(-7, 7, 7, -7, .05, 140);
  const sun = new THREE.DirectionalLight('#fff1dd', 2.4);
  scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: '#dce2d9', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 });
  const renderer = new THREE.WebGPURenderer({ alpha: true, trackTimestamp: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  let tracer, controls, observer, relief, model, settings, frame, capture, settled = false, disposed = false, paused = false;
  const canvas = renderer.domElement;
  let halfHeight = 7.1;

  function stop(error) {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    window.removeEventListener('resize', resizePreview);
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
    scene.environment?.dispose();
    await renderer.dispose();
  }

  function updateProjection(aspect) {
    if (camera.isPerspectiveCamera) {
      camera.aspect = aspect;
    } else {
      const half = halfHeight * Math.max(1, 1 / aspect);
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
    }
    camera.updateProjectionMatrix();
  }

  function report({ stage, samples }) {
    onStatus({
      stage,
      samples,
      target: tracer.maxSamples,
      width: canvas.width,
      height: canvas.height,
    }, Boolean(capture));
  }

  function setSize(width, height) {
    renderer.setSize(width, height, false);
    updateProjection(width / height);
    tracer.updateCamera();
    if (tracer.maxSamples) report({ stage: 'rendering' });
  }

  function resizePreview(force = false) {
    if (capture || paused || disposed) return;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const maxDimension = renderer.backend.device.limits.maxTextureDimension2D;
    const ratio = Math.min(
      window.devicePixelRatio,
      maxDimension / Math.max(width, height),
      Math.sqrt(MAX_RENDER_PIXELS / (width * height)),
    );
    const pixelsX = Math.max(1, Math.floor(width * ratio));
    const pixelsY = Math.max(1, Math.floor(height * ratio));
    if (force === true || pixelsX !== canvas.width || pixelsY !== canvas.height) setSize(pixelsX, pixelsY);
  }

  function fitView() {
    const top = relief?.top ?? 0;
    const aspect = canvas.width / canvas.height;
    halfHeight = 7.1 + Math.max(0, top - 3) / 2;
    const extent = halfHeight * Math.max(1, 1 / aspect);
    const distance = camera.isPerspectiveCamera
      ? extent / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + halfHeight
      : Math.max(24, halfHeight * 3);
    camera.zoom = 1;
    camera.near = .05;
    camera.far = Math.max(140, distance * 10);
    controls.target.set(0, top / 3, 0);
    camera.position.copy(defaultDirection).setLength(distance).add(controls.target);
    updateProjection(aspect);
    controls.update();
  }

  function switchProjection(perspective, fov) {
    const previous = camera;
    camera = perspective ? new THREE.PerspectiveCamera(fov) : new THREE.OrthographicCamera();
    controls.object = camera;
    if (!settings) return;

    // Match the visible height at the orbit target across projection types.
    const aspect = canvas.width / canvas.height;
    const offset = previous.position.clone().sub(controls.target);
    const lensFactor = angle => Math.tan(THREE.MathUtils.degToRad(angle / 2));
    if (perspective) {
      offset.setLength((previous.top / previous.zoom) / lensFactor(fov));
    } else {
      const extent = offset.length() * lensFactor(previous.getEffectiveFOV());
      const aspectScale = Math.max(1, 1 / aspect);
      camera.zoom = THREE.MathUtils.clamp(halfHeight * aspectScale / extent, controls.minZoom, controls.maxZoom);
      halfHeight = extent * camera.zoom / aspectScale;
    }
    camera.position.copy(controls.target).add(offset);
    camera.near = previous.near;
    camera.far = Math.max(previous.far, offset.length() * 10);
    updateProjection(aspect);
    controls.update();
  }

  function update(next) {
    const changes = keys => !settings || keys.some(key => next[key] !== settings[key]);
    const rebuilt = changes(meshSettings);
    const groundChanged = changes(['ground']);
    const cameraChanged = changes(['projection', 'fov']);
    const exposure = 2 ** next.exposure;
    if (![exposure, next.sunStrength, next.skyStrength].every(value => Number.isFinite(Math.fround(value)))) {
      throw new Error('Lighting values exceed the renderer’s numeric range.');
    }
    if (next.samples > 0xffffffff) throw new Error('Samples per pixel exceed the renderer’s integer range.');
    if (next.bounces > 0x7fffffff) throw new Error('Light bounces exceed the renderer’s integer range.');
    const result = rebuilt ? makeRelief(terrain, next) : relief;
    relief = result;

    if (changes(lightSettings)) {
      const a = THREE.MathUtils.degToRad(next.azimuth % 360), e = THREE.MathUtils.degToRad(next.elevation);
      sun.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(25);
      sun.color.set(next.sunColor);
      sun.intensity = next.sunStrength;
      sun.updateMatrixWorld();
    }

    renderer.toneMappingExposure = exposure;
    container.style.backgroundColor = next.background;
    floor.material.color.set(next.background);
    material.color.set(next.tint);
    if (changes(['skyColor'])) {
      scene.environment?.dispose();
      scene.environment = studioSky(next.skyColor);
    }
    scene.environmentIntensity = next.skyStrength;
    if (changes(['bounces'])) tracer.maxBounces = next.bounces;
    if (changes(['samples'])) {
      tracer.maxSamples = next.samples;
      tracer.reset();
    }

    if (rebuilt) {
      if (model) {
        scene.remove(model);
        model.geometry.dispose();
      }
      model = result.geometry ? new THREE.Mesh(result.geometry, material) : null;
      if (model) scene.add(model);
    }

    if (groundChanged) {
      if (next.ground) scene.add(floor);
      else scene.remove(floor);
    }

    const perspective = next.projection === 'perspective';
    const switchCamera = perspective !== Boolean(camera.isPerspectiveCamera);
    if (switchCamera) switchProjection(perspective, next.fov);
    if (!settings) {
      fitView();
    } else if (perspective && !switchCamera && cameraChanged) {
      camera.fov = next.fov;
      camera.updateProjectionMatrix();
    }

    if (rebuilt || groundChanged || switchCamera) {
      tracer.setScene(scene, camera);
    } else {
      if (changes(lightSettings)) tracer.updateLights();
      if (changes(['skyStrength', 'skyColor'])) tracer.updateEnvironment();
      if (changes(['tint']) || (next.ground && changes(['background']))) tracer.updateMaterials();
      if (cameraChanged) tracer.updateCamera();
    }
    if (changes(['exposure'])) settled = false;
    settings = next;
    return relief;
  }

  function finishCapture() {
    const job = capture;
    // Copy the canvas while the final WebGPU frame is still current.
    getPNG(canvas, settings.background).then(job.resolve, job.reject);
    capture = null;
    controls.enabled = true;
    resizePreview(true);
  }

  function tick() {
    if (disposed || paused) return;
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
    tracer.fadeDuration = 1;
    tracer.addEventListener('progress', report);
    tracer.addEventListener('complete', () => report({ stage: 'complete' }));

    controls = new OrbitControls(camera, canvas);
    controls.maxPolarAngle = Math.PI / 2 - .09;
    controls.minZoom = .4;
    controls.maxZoom = 8;
    resizePreview(true);
    try {
      update(initial);
    } catch (error) {
      update(defaults);
      onSettingsError(error);
    }
    if (view) {
      camera.position.fromArray(view);
      controls.target.fromArray(view, 3);
      camera.zoom = view[6];
      halfHeight = view[7];
      camera.far = view[8];
      updateProjection(canvas.width / canvas.height);
      controls.update();
      tracer.updateCamera();
    }
    controls.addEventListener('change', () => {
      tracer.updateCamera();
      onViewChange();
    });

    observer = new ResizeObserver(() => resizePreview());
    observer.observe(container);
    window.addEventListener('resize', resizePreview);
    frame = requestAnimationFrame(tick);
  } catch (error) {
    stop(error);
    throw error;
  }

  return {
    get relief() { return relief; },
    getView: () => [...camera.position.toArray(), ...controls.target.toArray(), camera.zoom, halfHeight, camera.far],
    update,
    dispose: stop,
    pause() {
      paused = true;
      cancelAnimationFrame(frame);
      controls.enabled = false;
    },
    resume() {
      if (!paused || disposed) return;
      paused = false;
      controls.enabled = true;
      resizePreview();
      // Present the accumulated frame again after showing the canvas.
      settled = false;
      frame = requestAnimationFrame(tick);
    },
    resetView() {
      fitView();
      tracer.updateCamera();
      onViewChange();
    },
    exportPNG(width, height) {
      height ??= Math.max(1, Math.round(width * container.clientHeight / Math.max(1, container.clientWidth)));
      const limit = renderer.backend.device.limits.maxTextureDimension2D;
      if (Math.max(width, height) > limit || width * height > MAX_RENDER_PIXELS) {
        throw new Error(`Export exceeds the GPU budget. Use at most ${limit} px per side and 16.7 megapixels total.`);
      }
      return new Promise((resolve, reject) => {
        capture = { resolve, reject };
        controls.enabled = false;
        setSize(width, height);
      });
    },
    async exportSTL(values) {
      const { STLExporter } = await import('three/addons/exporters/STLExporter.js');
      const { geometry } = makeRelief(terrain, values, { sizeMm: values.stlSize, baseMm: values.stlBase });
      if (!geometry) throw new Error('There is no terrain to export. Adjust the offset or paper cuts.');
      try {
        const solid = new THREE.Mesh(geometry, material);
        // Convert Y-up preview coordinates to Z-up without moving the bottom off zero.
        solid.matrixAutoUpdate = false;
        solid.matrix.set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
        solid.updateMatrixWorld(true);
        const data = new STLExporter().parse(solid, { binary: true });
        const credit = new TextEncoder().encode('Maptherhorn to 3D | Elevation: https://mapterhorn.com/attribution/');
        new Uint8Array(data.buffer, data.byteOffset, 80).set(credit);
        return new Blob([data], { type: 'model/stl' });
      } finally {
        geometry.dispose();
      }
    },
    cancelExport() {
      if (!capture) return;
      capture.reject(new DOMException('Export canceled', 'AbortError'));
      capture = null;
      controls.enabled = true;
      resizePreview(true);
    },
  };
}
