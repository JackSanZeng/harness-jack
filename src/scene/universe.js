import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildParadigmModel } from './models.js';
import {
  addPacket,
  applyMaterialTheme,
  darkMetal,
  glowMaterial,
  makeAnnotation,
  makeCore,
  makeGlowSprite,
  makePedestal,
  makeRing,
  makeTrack,
  toLightSignalColor,
} from './primitives.js';
import { createDarkStudioEnvironment, createLightStudioEnvironment } from './env.js';
import { createAtmosphere } from './atmosphere.js';
import { createStage, GROUND_Y, STAGE_RADIUS } from './stage.js';
import { createPostPipeline } from './post.js';
import { sceneAnnotations } from '../data/paradigms.js';

// Low three-quarter view baked from the angle picked in the browser: the disc floats in a room, the light column climbs past the top of the frame.
const OVERVIEW_ELEVATION = THREE.MathUtils.degToRad(11.86);
const OVERVIEW_AZIMUTH = THREE.MathUtils.degToRad(-66.49);
// The look-at point sits just below the deck so the disc lands mid-frame; it stays on the disc axis so dragging spins around the centre.
const OVERVIEW_TARGET = new THREE.Vector3(0, -1.05, 0);
// The picked distance, expressed relative to the tightest fit, so the framing survives other window shapes.
const OVERVIEW_DISTANCE_SCALE = 1.1238;
const POD_RADIUS = 7.5;
const FIT_RING_RADIUS = POD_RADIUS + 1.85;
const FIT_TOP_HEIGHT = 3.2;
const SKIRT_DEPTH = -1.15;
const OVERVIEW_SAFE = {
  // `top` reserves room for the fixed top bar so the tallest pod never slides under the nav labels.
  desktop: { left: -0.8, right: 0.8, top: 0.56, bottom: -0.97 },
  mobile: { left: -0.94, right: 0.94, top: 0.5, bottom: -0.9 },
};

const fitPoints = [];
for (let i = 0; i < 48; i += 1) {
  const angle = (i / 48) * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  fitPoints.push(new THREE.Vector3(cos * FIT_RING_RADIUS, GROUND_Y, sin * FIT_RING_RADIUS));
  fitPoints.push(new THREE.Vector3(cos * POD_RADIUS, FIT_TOP_HEIGHT, sin * POD_RADIUS));
  // The whole disc, rim and skirt included, stays inside the frame so it reads as an object floating in space.
  fitPoints.push(new THREE.Vector3(cos * STAGE_RADIUS, GROUND_Y, sin * STAGE_RADIUS));
  fitPoints.push(new THREE.Vector3(cos * STAGE_RADIUS, GROUND_Y + SKIRT_DEPTH, sin * STAGE_RADIUS));
}
fitPoints.push(new THREE.Vector3(0, 2.6, 0));

const fitForward = new THREE.Vector3();
const fitRight = new THREE.Vector3();
const fitUp = new THREE.Vector3();
const fitDelta = new THREE.Vector3();
const fitPosition = new THREE.Vector3();

// Projects the ring + pod silhouettes into the offset view window and returns their NDC bounds.
function measureFit(distance, fov, aspect, offsetX) {
  fitPosition.set(
    OVERVIEW_TARGET.x + Math.sin(OVERVIEW_AZIMUTH) * Math.cos(OVERVIEW_ELEVATION) * distance,
    OVERVIEW_TARGET.y + Math.sin(OVERVIEW_ELEVATION) * distance,
    OVERVIEW_TARGET.z + Math.cos(OVERVIEW_AZIMUTH) * Math.cos(OVERVIEW_ELEVATION) * distance,
  );
  fitForward.copy(OVERVIEW_TARGET).sub(fitPosition).normalize();
  fitRight.set(-fitForward.z, 0, fitForward.x).normalize();
  fitUp.crossVectors(fitRight, fitForward);
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const tanH = tanV * aspect;
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const point of fitPoints) {
    fitDelta.copy(point).sub(fitPosition);
    const depth = fitDelta.dot(fitForward);
    const x = fitDelta.dot(fitRight) / depth / tanH - 2 * offsetX;
    const y = fitDelta.dot(fitUp) / depth / tanV;
    if (x < bounds.minX) bounds.minX = x;
    if (x > bounds.maxX) bounds.maxX = x;
    if (y < bounds.minY) bounds.minY = y;
    if (y > bounds.maxY) bounds.maxY = y;
  }
  return bounds;
}
const MODEL_SCALE = 1.2;
let coreLabelElement = null;
const coreAnchor = new THREE.Vector3(0, 0.9, 0);
const QUALITY_LEVELS = ['high', 'medium', 'low', 'minimal'];
const QUALITY_PIXEL_RATIO = { high: 1.75, medium: 1.25, low: 1, minimal: 0.75 };
// Render-resolution ceilings in pixels, so a 4K display never multiplies the fill cost by four.
const QUALITY_PIXEL_BUDGET = { high: 3.6e6, medium: 2.4e6, low: 1.8e6, minimal: 1.0e6 };
const IDLE_RESUME_MS = 7000;
const TOUR_INTERVAL_MS = 5600;

// Integrated / software GPUs cannot afford the high tier; start them one level down instead of waiting for the governor.
function isWeakGpu(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    return /intel|uhd|iris|hd graphics|swiftshader|software|llvmpipe|mali|adreno|powervr/i.test(name);
  } catch {
    return false;
  }
}

function readQualityOverride() {
  try {
    const value = new URLSearchParams(window.location.search).get('quality');
    return QUALITY_LEVELS.includes(value) ? value : null;
  } catch {
    return null;
  }
}

function applyGenericTheme(material, isLight) {
  const base = material.userData.baseTheme || (material.userData.baseTheme = {
    color: material.color?.clone(),
    emissive: material.emissive?.clone(),
    emissiveIntensity: material.emissiveIntensity,
    opacity: material.opacity,
  });
  if (!isLight) {
    if (base.color) material.color.copy(base.color);
    if (base.emissive) material.emissive.copy(base.emissive);
    if (base.emissiveIntensity !== undefined) material.emissiveIntensity = base.emissiveIntensity;
    if (base.opacity !== undefined) material.opacity = base.opacity;
    return;
  }
  if (base.color) material.color.copy(toLightSignalColor(base.color));
  if (base.emissive) material.emissive.copy(toLightSignalColor(base.emissive));
  if (base.emissiveIntensity !== undefined) material.emissiveIntensity = base.emissiveIntensity * 0.15;
  if (base.opacity !== undefined) material.opacity = Math.min(0.9, base.opacity * 1.4);
}

function createCenterpiece() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.36, 0.24, 72), darkMetal('#131e26'));
  base.position.y = GROUND_Y + 0.13;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const collar = makeRing(1.18, '#63d7ff', 0.014, 0.5);
  collar.position.y = GROUND_Y + 0.26;
  group.add(collar);

  const core = makeCore('#63d7ff', 0.54);
  core.position.y = 0.92;
  group.add(core);

  const rings = [0.88, 1.1, 1.32].map((radius, index) => {
    const ring = makeRing(radius, index === 1 ? '#f2c14e' : '#63d7ff', 0.012, 0.46);
    ring.position.y = 0.92;
    ring.rotation.set(Math.PI / 2 + index * 0.5, index * 0.7, 0);
    group.add(ring);
    return ring;
  });

  const satellites = new THREE.Group();
  satellites.position.y = 0.92;
  ['#f2c14e', '#9ad7ff', '#e8f4ff'].forEach((color, index) => {
    const angle = (index / 3) * Math.PI * 2;
    const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), glowMaterial(color, 2.2));
    satellite.position.set(Math.cos(angle) * 1.1, 0, Math.sin(angle) * 1.1);
    satellite.add(makeGlowSprite(color, 0.5, 0.5));
    satellites.add(satellite);
  });
  group.add(satellites);

  const label = makeAnnotation('共享运行时', '', 'runtime-tag', 'runtime');
  coreLabelElement = label.element;
  label.position.set(0, 2.3, 0);
  group.add(label);

  return {
    group,
    update(time) {
      core.rotation.y = time * 0.3;
      core.userData.heart.scale.setScalar(0.92 + Math.sin(time * 1.8) * 0.1);
      satellites.rotation.y = -time * 0.2;
      rings.forEach((ring, index) => {
        ring.rotation.z = time * (0.12 + index * 0.05) * (index % 2 ? -1 : 1);
      });
    },
  };
}

export function createUniverse(container, paradigms, onSelect, { onViewDirtyChange, onRequestOverview } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const qualityOverride = readQualityOverride();
  let qualityIndex = qualityOverride ? QUALITY_LEVELS.indexOf(qualityOverride) : 0;

  const initialWidth = container.clientWidth || window.innerWidth;
  const initialHeight = container.clientHeight || window.innerHeight;
  const pixelRatioFor = (level) => {
    const width = container.clientWidth || window.innerWidth || 1;
    const height = container.clientHeight || window.innerHeight || 1;
    const budget = Math.sqrt(QUALITY_PIXEL_BUDGET[level] / Math.max(1, width * height));
    return Math.max(0.6, Math.min(window.devicePixelRatio || 1, QUALITY_PIXEL_RATIO[level], budget));
  };

  const scene = new THREE.Scene();
  const darkFog = new THREE.FogExp2('#1d2730', 0.014);
  const camera = new THREE.PerspectiveCamera(42, initialWidth / initialHeight, 0.1, 150);
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (!qualityOverride && isWeakGpu(renderer.getContext())) qualityIndex = QUALITY_LEVELS.indexOf('low');
  renderer.setPixelRatio(pixelRatioFor(QUALITY_LEVELS[qualityIndex]));
  renderer.setSize(initialWidth, initialHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const darkEnvironment = createDarkStudioEnvironment(renderer);
  const lightEnvironment = createLightStudioEnvironment(renderer);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(initialWidth, initialHeight);
  labelRenderer.domElement.className = 'label-layer';
  container.appendChild(labelRenderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = 0.65;
  controls.minDistance = 3.6;
  controls.maxDistance = 110;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI / 2.08;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.autoRotateSpeed = 0.38;

  const post = createPostPipeline({
    renderer,
    scene,
    camera,
    width: initialWidth,
    height: initialHeight,
    pixelRatio: renderer.getPixelRatio(),
  });

  const hemiLight = new THREE.HemisphereLight('#8fc6ff', '#0a1016', 0.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#e6f3ff', 2.5);
  keyLight.position.set(6.5, 14, 8.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -14;
  keyLight.shadow.camera.right = 14;
  keyLight.shadow.camera.top = 14;
  keyLight.shadow.camera.bottom = -14;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 46;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.035;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#ffc27a', 1.5);
  rimLight.position.set(-10, 6, -9);
  scene.add(rimLight);

  // Kept well above the core: a point light hugging the glowing heart blows it past HDR limits.
  const coreLight = new THREE.PointLight('#63d7ff', 30, 18, 2);
  coreLight.position.set(0, 2.5, 0);
  scene.add(coreLight);

  // Half-step offset: the back of the ring stays open so no pod hides behind the core.
  const podAngles = paradigms.map((item, index) => ((index + 0.5) / paradigms.length) * Math.PI * 2 - Math.PI / 2);
  const podColors = paradigms.map((item) => item.color);

  const stage = createStage({ podAngles, podRadius: POD_RADIUS, podColors, coreRadius: 1.36 });
  scene.add(stage.group);

  const atmosphere = createAtmosphere({ columnColor: '#63d7ff' });
  scene.add(atmosphere.group);
  atmosphere.setPixelRatio(renderer.getPixelRatio());

  const centerpiece = createCenterpiece();
  scene.add(centerpiece.group);

  const pods = new Map();
  const proxies = [];
  const runtimeLinks = [];
  const proxyMaterial = new THREE.MeshBasicMaterial({ visible: false });
  const proxyGeometry = new THREE.CylinderGeometry(1.95, 1.95, 3.1, 20);

  paradigms.forEach((item, index) => {
    const angle = podAngles[index];
    const pod = new THREE.Group();
    pod.position.set(Math.cos(angle) * POD_RADIUS, 0, Math.sin(angle) * POD_RADIUS);
    pod.rotation.y = -angle - Math.PI / 2;

    const pedestal = makePedestal(item.color);
    const model = buildParadigmModel(item.id, item.color);
    model.group.scale.setScalar(MODEL_SCALE);
    pod.add(pedestal.group, model.group);

    const annotations = [];
    model.group.traverse((child) => {
      if (child.userData.annotationElement) annotations.push(child.userData.annotationElement);
    });

    const proxy = new THREE.Mesh(proxyGeometry, proxyMaterial);
    proxy.position.y = 1.25;
    proxy.userData.paradigmId = item.id;
    pod.add(proxy);
    proxies.push(proxy);

    const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const link = makeTrack([
      direction.clone().multiplyScalar(1.5).setY(GROUND_Y + 0.03),
      direction.clone().multiplyScalar(POD_RADIUS - 1.85).setY(GROUND_Y + 0.03),
    ], '#63d7ff', { radius: 0.011, opacity: 0.16 });
    scene.add(link.mesh);
    runtimeLinks.push({
      material: link.material,
      updateOut: addPacket(scene, link, '#cfe9ff', { speed: 0.05, offset: index / paradigms.length, size: 0.028 }),
      updateIn: addPacket(scene, link, '#f2c14e', { speed: 0.04, offset: index / paradigms.length + 0.5, reverse: true, size: 0.022 }),
    });

    const labelElement = document.createElement('div');
    labelElement.className = 'scene-label';
    labelElement.style.setProperty('--pod-color', item.color);
    labelElement.innerHTML = `<strong>${item.short}</strong>`;
    labelElement.addEventListener('click', (event) => {
      event.stopPropagation();
      stopTour();
      onSelect(item.id);
    });
    const label = new CSS2DObject(labelElement);
    label.position.set(0, -0.3, 0);
    pod.add(label);

    scene.add(pod);
    pods.set(item.id, {
      item,
      group: pod,
      model,
      pedestal,
      labelElement,
      annotations,
      angle,
      scaleTarget: 1,
      hover: 0,
      linkMaterial: link.material,
      socket: stage.sockets[index],
    });
  });

  let tourActive = false;
  let tourLastSwitch = 0;

  function stopTour() {
    tourActive = false;
  }

  function startTour() {
    tourActive = true;
    const current = paradigms.findIndex((item) => item.id === selectedId);
    const nextIndex = current < 0 ? 0 : (current + 1) % paradigms.length;
    tourLastSwitch = performance.now();
    onSelect(paradigms[nextIndex].id);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDown = null;
  let pointerOnScene = false;
  let hoveredId = null;
  let selectedId = null;
  let viewDirty = false;
  let cameraTween = null;
  let playing = !reducedMotion;
  let active = true;
  let currentTheme = 'dark';
  let linkBaseOpacity = 0.16;
  let speed = 1;
  let simBoost = 1;
  let simulationTime = 0;
  let previousTime = performance.now();
  let lastInteractionAt = performance.now();
  let currentViewOffsetX = 0;
  let currentViewOffsetY = 0;
  let targetViewOffsetX = currentViewOffsetX;
  let targetViewOffsetY = 0;
  let overviewOffsetY = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let parallaxTargetX = 0;
  let parallaxTargetY = 0;
  const parallaxApplied = new THREE.Vector3();
  let governor = { frames: 0, total: 0, windowStart: performance.now(), slowWindows: 0, goodWindows: 0, cooldownUntil: performance.now() + 1800, locked: false };

  function noteInteraction() {
    lastInteractionAt = performance.now();
    controls.autoRotate = false;
    stopTour();
  }

  function requestOverview() {
    if (onRequestOverview) onRequestOverview();
    else document.querySelector('#close-detail')?.click();
  }

  function baseFov() {
    return window.innerWidth < 860 ? 52 : 42;
  }

  function applyCameraViewOffset() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    if (Math.abs(currentViewOffsetX) < 0.0004 && Math.abs(currentViewOffsetY) < 0.0004) camera.clearViewOffset();
    else camera.setViewOffset(width, height, Math.round(currentViewOffsetX * width), Math.round(currentViewOffsetY * height), width, height);
  }

  function computeTargetViewOffset() {
    if (window.innerWidth < 920) return selectedId ? { x: 0, y: 0.1 } : { x: 0, y: overviewOffsetY };
    return selectedId ? { x: 0.13, y: 0 } : { x: 0, y: overviewOffsetY };
  }

  function updatePointer(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function hitTest(event) {
    updatePointer(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(proxies, false);
    return hits.length ? hits[0].object.userData.paradigmId : null;
  }

  function setHovered(nextId) {
    if (hoveredId === nextId) return;
    hoveredId = nextId;
    pods.forEach((entry, key) => {
      const hovered = !selectedId && key === hoveredId;
      entry.labelElement.classList.toggle('is-hovered', hovered);
      if (!selectedId) entry.scaleTarget = hovered ? 1.07 : 1;
    });
  }

  renderer.domElement.addEventListener('pointerdown', (event) => {
    pointerDown = { x: event.clientX, y: event.clientY };
    renderer.domElement.style.cursor = 'grabbing';
    noteInteraction();
  });
  renderer.domElement.addEventListener('pointerup', (event) => {
    renderer.domElement.style.cursor = 'grab';
    if (!pointerDown) return;
    const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = null;
    if (distance > 6) return;
    const id = hitTest(event);
    if (id) onSelect(id);
  });
  renderer.domElement.addEventListener('pointermove', (event) => {
    pointerOnScene = true;
    if (pointerDown) return;
    const hit = hitTest(event);
    setHovered(hit);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    pointerDown = null;
    pointerOnScene = false;
    setHovered(null);
  });
  renderer.domElement.addEventListener('dblclick', (event) => {
    if (!hitTest(event) && selectedId) requestOverview();
  });
  renderer.domElement.addEventListener('wheel', () => noteInteraction(), { passive: true });
  window.addEventListener('pointermove', (event) => {
    parallaxTargetX = (event.clientX / window.innerWidth) * 2 - 1;
    parallaxTargetY = (event.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  controls.addEventListener('start', () => {
    noteInteraction();
    if (!selectedId && !viewDirty) {
      viewDirty = true;
      onViewDirtyChange?.(true);
    }
  });

  function moveCamera(position, target, duration = 1200, fov = camera.fov) {
    const fromOffset = camera.position.clone().sub(controls.target);
    const toOffset = position.clone().sub(target);
    const fromSph = new THREE.Spherical().setFromVector3(fromOffset);
    const toSph = new THREE.Spherical().setFromVector3(toOffset);
    let deltaTheta = toSph.theta - fromSph.theta;
    while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
    while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;
    cameraTween = {
      fromTarget: controls.target.clone(),
      toTarget: target.clone(),
      fromSph,
      toSph,
      deltaTheta,
      fromFov: camera.fov,
      toFov: fov,
      startedAt: performance.now(),
      duration,
    };
    controls.enabled = false;
  }

  // Solves the overview distance so the whole ring fits the safe area, then centers it vertically.
  function getOverviewPose() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;
    const mobile = window.innerWidth < 860;
    const fov = baseFov();
    const safe = mobile ? OVERVIEW_SAFE.mobile : OVERVIEW_SAFE.desktop;
    const offsetX = 0;
    let low = 6;
    let high = 140;
    for (let i = 0; i < 26; i += 1) {
      const mid = (low + high) / 2;
      const bounds = measureFit(mid, fov, aspect, offsetX);
      // All four edges are checked: the disc sinks below the nav bar and keeps clear of the bottom edge.
      const fits = bounds.maxX <= safe.right && bounds.minX >= safe.left
        && bounds.maxY <= safe.top && bounds.minY >= safe.bottom;
      if (fits) high = mid;
      else low = mid;
    }
    // No vertical view offset: the disc centre lands dead centre, so dragging spins around it.
    overviewOffsetY = 0;
    const distance = high * OVERVIEW_DISTANCE_SCALE;
    return {
      position: new THREE.Vector3(
        OVERVIEW_TARGET.x + Math.sin(OVERVIEW_AZIMUTH) * Math.cos(OVERVIEW_ELEVATION) * distance,
        OVERVIEW_TARGET.y + Math.sin(OVERVIEW_ELEVATION) * distance,
        OVERVIEW_TARGET.z + Math.cos(OVERVIEW_AZIMUTH) * Math.cos(OVERVIEW_ELEVATION) * distance,
      ),
      target: OVERVIEW_TARGET.clone(),
      fov,
    };
  }

  function getFocusPose(id) {
    const pod = pods.get(id);
    const mobile = window.innerWidth < 860;
    const target = pod.group.position.clone().add(new THREE.Vector3(0, mobile ? 0.2 : 0.95, 0));
    const outward = new THREE.Vector3(pod.group.position.x, 0, pod.group.position.z).normalize();
    const side = new THREE.Vector3(-outward.z, 0, outward.x);
    const direction = outward.multiplyScalar(0.82).add(side.multiplyScalar(0.5)).add(new THREE.Vector3(0, 0.42, 0)).normalize();
    const distance = mobile ? 13.5 : 8.6;
    return {
      position: target.clone().addScaledVector(direction, distance),
      target,
      fov: mobile ? 46 : 36,
    };
  }

  function focus(id) {
    const pod = pods.get(id);
    if (!pod) return;
    setHovered(null);
    selectedId = id;
    if (viewDirty) {
      viewDirty = false;
      onViewDirtyChange?.(false);
    }
    const offset = computeTargetViewOffset();
    targetViewOffsetX = offset.x;
    targetViewOffsetY = offset.y;
    pods.forEach((entry, key) => {
      entry.scaleTarget = key === id ? 1.26 : 0.84;
      entry.labelElement.classList.toggle('active', key === id);
      entry.annotations.forEach((element) => {
        element.classList.toggle('active', key === id);
        element.classList.toggle('concealed', key !== id);
      });
    });
    const pose = getFocusPose(id);
    moveCamera(pose.position, pose.target, 1250, pose.fov);
  }

  function overview() {
    selectedId = null;
    setHovered(null);
    if (viewDirty) {
      viewDirty = false;
      onViewDirtyChange?.(false);
    }
    const offset = computeTargetViewOffset();
    targetViewOffsetX = offset.x;
    targetViewOffsetY = offset.y;
    pods.forEach((entry) => {
      entry.scaleTarget = 1;
      entry.labelElement.classList.remove('active');
      entry.annotations.forEach((element) => element.classList.remove('active', 'concealed'));
    });
    const pose = getOverviewPose();
    moveCamera(pose.position, pose.target, 1100, pose.fov);
  }

  function setTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    const isLight = currentTheme === 'light';
    const seen = new Set();
    scene.traverse((object) => {
      const materials = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
      materials.forEach((material) => {
        if (seen.has(material)) return;
        seen.add(material);
        if (!applyMaterialTheme(material, currentTheme)) applyGenericTheme(material, isLight);
        material.userData.isLight = isLight;
      });
    });

    if (isLight) {
      scene.background = null;
      scene.fog = null;
      scene.environment = lightEnvironment;
      scene.environmentIntensity = 0.36;
      renderer.setClearColor(0x000000, 0);
      renderer.toneMappingExposure = 0.78;
      hemiLight.color.set('#e8eff5');
      hemiLight.groundColor.set('#9dafba');
      hemiLight.intensity = 0.38;
      keyLight.color.set('#fff4e0');
      keyLight.intensity = 2.35;
      rimLight.color.set('#8ea6b8');
      rimLight.intensity = 0.95;
      coreLight.intensity = 8;
      linkBaseOpacity = 0.34;
    } else {
      scene.background = new THREE.Color('#1d2730');
      scene.fog = darkFog;
      scene.environment = darkEnvironment;
      scene.environmentIntensity = 0.78;
      renderer.toneMappingExposure = 0.95;
      renderer.setClearColor(0x1d2730, 1);
      hemiLight.color.set('#8fc6ff');
      hemiLight.groundColor.set('#17212a');
      hemiLight.intensity = 0.5;
      keyLight.color.set('#e6f3ff');
      keyLight.intensity = 2.4;
      rimLight.color.set('#ffc27a');
      rimLight.intensity = 1.4;
      coreLight.intensity = 30;
      linkBaseOpacity = 0.16;
    }
    atmosphere.setTheme(currentTheme);
    stage.setTheme(currentTheme);
    post.setTheme(currentTheme);
  }

  function setLang(lang) {
    pods.forEach((entry) => {
      const shortText = lang === 'en' && entry.item.shortEn ? entry.item.shortEn : entry.item.short;
      entry.labelElement.innerHTML = `<strong>${shortText}</strong>`;
    });
    labelRenderer.domElement.querySelectorAll('[data-i18n-annotation]').forEach((el) => {
      const key = el.dataset.i18nAnnotation;
      const pair = sceneAnnotations[key]?.[lang];
      if (!pair) return;
      el.innerHTML = `<strong>${pair[0]}</strong>`;
    });
  }

  function applyQuality() {
    const level = QUALITY_LEVELS[qualityIndex];
    const pixelRatio = pixelRatioFor(level);
    renderer.setPixelRatio(pixelRatio);
    post.setQuality(level);
    keyLight.castShadow = level === 'high' || level === 'medium';
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width && height) {
      renderer.setSize(width, height);
      labelRenderer.setSize(width, height);
      post.setSize(width, height, pixelRatio);
      atmosphere.setPixelRatio(pixelRatio);
    }
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    const offset = computeTargetViewOffset();
    targetViewOffsetX = offset.x;
    targetViewOffsetY = offset.y;
    currentViewOffsetX = targetViewOffsetX;
    currentViewOffsetY = targetViewOffsetY;
    applyCameraViewOffset();
    const pixelRatio = pixelRatioFor(QUALITY_LEVELS[qualityIndex]);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);
    post.setSize(width, height, pixelRatio);
    atmosphere.setPixelRatio(pixelRatio);
    const pose = selectedId ? getFocusPose(selectedId) : getOverviewPose();
    if (cameraTween) moveCamera(pose.position, pose.target, 420, pose.fov);
    else if (!selectedId) {
      camera.position.copy(pose.position);
      controls.target.copy(pose.target);
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize', resize);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  function animate(now) {
    requestAnimationFrame(animate);
    const rawDelta = now - previousTime;
    previousTime = now;
    if (!active) return;
    const delta = Math.min(rawDelta / 1000, 0.05);

    // Time-windowed governor: 700ms windows, never the first 1.8s (shader compiles and texture uploads),
    // steps down after two slow windows, jumps to the floor when it is hopeless, and can climb back once.
    if (!qualityOverride && rawDelta < 1200) {
      if (now >= governor.cooldownUntil) {
        governor.frames += 1;
        governor.total += rawDelta;
        if (now - governor.windowStart >= 700 && governor.frames >= 3) {
          const average = governor.total / governor.frames;
          governor.frames = 0;
          governor.total = 0;
          governor.windowStart = now;
          if (average > 30 && qualityIndex < QUALITY_LEVELS.length - 1) {
            governor.slowWindows += 1;
            governor.goodWindows = 0;
            if (average > 55 || governor.slowWindows >= 2) {
              // Under ~18fps the current tier is hopeless: go straight to the floor instead of stepping down twice.
              qualityIndex = average > 55 ? QUALITY_LEVELS.length - 1 : qualityIndex + 1;
              applyQuality();
              governor.slowWindows = 0;
              governor.cooldownUntil = now + 1200;
            }
          } else if (average < 18 && qualityIndex > 0 && !governor.locked) {
            governor.goodWindows += 1;
            governor.slowWindows = 0;
            if (governor.goodWindows >= 4) {
              qualityIndex -= 1;
              applyQuality();
              governor.goodWindows = 0;
              governor.cooldownUntil = now + 1200;
              governor.locked = true;
            }
          } else {
            governor.slowWindows = 0;
            governor.goodWindows = 0;
          }
        }
      } else {
        governor.windowStart = now;
      }
    }

    if (playing) simulationTime += delta * speed * simBoost;

    // The core caption only surfaces while the pointer is near it.
    if (coreLabelElement) {
      camera.updateMatrixWorld();
      coreAnchor.project(camera);
      const dx = (pointer.x - coreAnchor.x) * camera.aspect;
      const dy = pointer.y - coreAnchor.y;
      const near = pointerOnScene && !selectedId && Math.hypot(dx, dy) < 0.17;
      coreLabelElement.classList.toggle('is-hovered', near);
    }

    centerpiece.update(simulationTime);
    atmosphere.update(simulationTime, camera);
    stage.update(simulationTime);

    if (tourActive && now - tourLastSwitch > TOUR_INTERVAL_MS) {
      const current = paradigms.findIndex((item) => item.id === selectedId);
      tourLastSwitch = now;
      onSelect(paradigms[(current + 1) % paradigms.length].id);
    }

    runtimeLinks.forEach((link) => {
      link.updateOut(simulationTime);
      link.updateIn(simulationTime);
    });

    pods.forEach((pod, key) => {
      pod.model.update(simulationTime);
      pod.group.scale.setScalar(THREE.MathUtils.lerp(pod.group.scale.x, pod.scaleTarget, 0.09));
      const hovered = !selectedId && key === hoveredId;
      pod.hover = THREE.MathUtils.lerp(pod.hover, hovered ? 1 : 0, 0.12);
      const targetY = selectedId ? 0 : Math.sin(simulationTime * 0.55 + pod.angle) * 0.05 + pod.hover * 0.16;
      pod.group.position.y = THREE.MathUtils.lerp(pod.group.position.y, targetY, 0.12);

      const highlight = selectedId ? (key === selectedId ? 1 : 0) : pod.hover;
      const dim = selectedId && key !== selectedId ? 0.3 : 1;
      pod.linkMaterial.opacity = THREE.MathUtils.lerp(
        pod.linkMaterial.opacity,
        linkBaseOpacity * (1 + highlight * 2.6) * dim,
        0.1,
      );
      const socketBase = pod.socket.material.userData.baseOpacity || 0.2;
      pod.socket.material.opacity = THREE.MathUtils.lerp(
        pod.socket.material.opacity,
        socketBase * (1 + highlight * 2.2) * dim,
        0.1,
      );
      const rimBase = pod.pedestal.rim.material.userData.themeOpacity ?? 0.55;
      pod.pedestal.rim.material.opacity = THREE.MathUtils.lerp(
        pod.pedestal.rim.material.opacity,
        Math.min(1, rimBase + highlight * 0.4),
        0.1,
      );
    });

    if (cameraTween) {
      const raw = Math.min((now - cameraTween.startedAt) / cameraTween.duration, 1);
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
      const sphere = new THREE.Spherical(
        THREE.MathUtils.lerp(cameraTween.fromSph.radius, cameraTween.toSph.radius, eased),
        THREE.MathUtils.lerp(cameraTween.fromSph.phi, cameraTween.toSph.phi, eased),
        cameraTween.fromSph.theta + cameraTween.deltaTheta * eased,
      );
      camera.position.setFromSpherical(sphere).add(controls.target);
      const nextFov = THREE.MathUtils.lerp(cameraTween.fromFov, cameraTween.toFov, eased);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
      if (raw === 1) {
        cameraTween = null;
        controls.enabled = true;
      }
    }

    if (Math.abs(currentViewOffsetX - targetViewOffsetX) > 0.0004 || Math.abs(currentViewOffsetY - targetViewOffsetY) > 0.0004) {
      currentViewOffsetX = THREE.MathUtils.lerp(currentViewOffsetX, targetViewOffsetX, 0.08);
      currentViewOffsetY = THREE.MathUtils.lerp(currentViewOffsetY, targetViewOffsetY, 0.08);
      applyCameraViewOffset();
    }

    camera.position.sub(parallaxApplied);
    parallaxApplied.set(0, 0, 0);

    const idle = now - lastInteractionAt > IDLE_RESUME_MS;
    controls.autoRotate = !reducedMotion && !selectedId && !cameraTween && idle && !tourActive && !pointerDown;
    controls.update();

    if (!selectedId && !reducedMotion) {
      parallaxX = THREE.MathUtils.lerp(parallaxX, parallaxTargetX, 0.045);
      parallaxY = THREE.MathUtils.lerp(parallaxY, parallaxTargetY, 0.045);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      parallaxApplied.copy(right).multiplyScalar(parallaxX * 0.42).addScaledVector(up, -parallaxY * 0.22);
      camera.position.add(parallaxApplied);
    }

    const targetExposure = currentTheme === 'light' ? (selectedId ? 0.86 : 0.9) : (selectedId ? 0.92 : 0.98);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, targetExposure, 0.06);

    post.render(delta);
    labelRenderer.render(scene, camera);
  }

  const initialView = getOverviewPose();
  const initialOffset = computeTargetViewOffset();
  currentViewOffsetX = targetViewOffsetX = initialOffset.x;
  currentViewOffsetY = targetViewOffsetY = initialOffset.y;
  camera.fov = initialView.fov;
  camera.position.copy(initialView.position);
  controls.target.copy(initialView.target);
  camera.updateProjectionMatrix();
  applyCameraViewOffset();
  controls.update();
  applyQuality();
  requestAnimationFrame(animate);

  return {
    focus,
    overview,
    setPlaying(value) { playing = value; },
    setActive(value) {
      active = value;
      hud.classList.toggle('is-hidden', !value);
      if (value) previousTime = performance.now();
    },
    setTheme,
    setLang,
    setSpeed(value) { speed = value; },
    setSimulationBoost(activeBoost) { simBoost = activeBoost ? 2.15 : 1; },
    startTour,
    stopTour,
    get playing() { return playing; },
    get selectedId() { return selectedId; },
    get quality() { return QUALITY_LEVELS[qualityIndex]; },
  };
}
