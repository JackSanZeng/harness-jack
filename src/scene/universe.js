import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildParadigmModel } from './models.js';
import { addPacket, darkMetal, makeAnnotation, makeCore, makePedestal, makeRing, makeTrack } from './primitives.js';
import { sceneAnnotations } from '../data/paradigms.js';

const OVERVIEW_POSITION = new THREE.Vector3(0, 11.4, 16.8);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.1, 0);

function createStars() {
  const count = 1100;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cool = new THREE.Color('#8faeb8');
  const warm = new THREE.Color('#c9a66b');
  for (let i = 0; i < count; i += 1) {
    const radius = 22 + Math.random() * 34;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) - 4;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const color = Math.random() > 0.88 ? warm : cool;
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }));
}

function createLightDialTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(256, 256, 18, 256, 256, 256);
  gradient.addColorStop(0, 'rgba(252, 249, 244, 0.96)');
  gradient.addColorStop(0.58, 'rgba(242, 237, 228, 0.90)');
  gradient.addColorStop(0.84, 'rgba(232, 225, 214, 0.58)');
  gradient.addColorStop(1, 'rgba(232, 225, 214, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createGround() {
  const group = new THREE.Group();
  const darkDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(11.3, 11.3, 0.06, 96),
    new THREE.MeshBasicMaterial({ color: '#070c11' }),
  );
  darkDisk.position.y = -0.4;
  const lightDisk = new THREE.Mesh(
    new THREE.PlaneGeometry(25.2, 25.2),
    new THREE.MeshBasicMaterial({ map: createLightDialTexture(), transparent: true, depthWrite: false }),
  );
  lightDisk.rotation.x = -Math.PI / 2;
  lightDisk.position.y = -0.37;
  lightDisk.visible = false;
  group.add(darkDisk, lightDisk);

  [2.4, 4.2, 6.2, 8.2, 10.6].forEach((radius, index) => {
    const ring = makeRing(radius, index === 3 ? '#5c7b88' : '#2c4551', index === 3 ? 0.012 : 0.006, index === 3 ? 0.23 : 0.2);
    ring.material.userData.role = index === 3 ? 'ground-ring-major' : 'ground-ring';
    ring.position.y = -0.35;
    group.add(ring);
  });
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * Math.PI * 2;
    const points = [
      new THREE.Vector3(Math.cos(angle) * 2.2, -0.34, Math.sin(angle) * 2.2),
      new THREE.Vector3(Math.cos(angle) * 10.5, -0.34, Math.sin(angle) * 10.5),
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({ color: '#263d48', transparent: true, opacity: 0.17 });
    lineMat.userData.role = 'ground-spoke';
    const line = new THREE.Line(geometry, lineMat);
    group.add(line);
  }
  // Four subtle cardinal architectural compass ticks on the outer dial
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const tickMat = new THREE.MeshBasicMaterial({ color: '#966f3a', transparent: true, opacity: 0.45 });
    tickMat.userData.role = 'brass-tick';
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.035), tickMat);
    tick.position.set(Math.cos(angle) * 10.6, -0.34, Math.sin(angle) * 10.6);
    tick.rotation.y = -angle;
    group.add(tick);
  }
  group.userData.darkDisk = darkDisk;
  group.userData.lightDisk = lightDisk;
  return group;
}

function createContactShadow(width = 4.2) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.84)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.44)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const material = new THREE.MeshBasicMaterial({
    color: '#000000',
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity: 1,
    depthWrite: false,
  });
  material.userData.role = 'shadow';
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, width), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.335;
  return shadow;
}

function createCenterpiece() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.3, 0.26, 48), darkMetal('#14232c'));
  base.position.y = -0.14;
  const core = makeCore('#5ac8d8', 0.48);
  core.position.y = 0.72;
  group.add(base, core);
  const rings = [];
  [0.82, 1.02, 1.23].forEach((radius, index) => {
    const ring = makeRing(radius, index === 1 ? '#c9a66b' : '#5ac8d8', 0.013, 0.42);
    ring.position.y = 0.72;
    ring.rotation.set(Math.PI / 2 + index * 0.5, index * 0.7, 0);
    rings.push(ring);
    group.add(ring);
  });
  const satellites = new THREE.Group();
  satellites.position.y = 0.72;
  ['#c9a66b', '#8faeb8', '#e7ecec'].forEach((color, index) => {
    const angle = (index / 3) * Math.PI * 2;
    const satMat = new THREE.MeshBasicMaterial({ color });
    satMat.userData.role = 'satellite';
    const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), satMat);
    satellite.position.set(Math.cos(angle) * 1.02, 0, Math.sin(angle) * 1.02);
    satellites.add(satellite);
  });
  group.add(satellites);
  const label = makeAnnotation('共享运行时', '目标 · 上下文 · 记忆 · 状态', 'runtime-tag', 'runtime');
  label.position.set(0, 2.05, 0);
  group.add(label);
  return {
    group,
    update(time) {
      core.rotation.y = time * 0.3;
      core.userData.heart.scale.setScalar(0.92 + Math.sin(time * 1.8) * 0.1);
      satellites.rotation.y = -time * 0.18;
      rings.forEach((ring, index) => { ring.rotation.z = time * (0.12 + index * 0.05) * (index % 2 ? -1 : 1); });
    },
  };
}

function toLightSignalColor(sourceColor) {
  const hsl = sourceColor.getHSL({ h: 0, s: 0, l: 0 });
  if (hsl.s < 0.16 && hsl.l > 0.76) {
    return new THREE.Color('#1f595e');
  }
  if (hsl.s < 0.16) {
    return new THREE.Color().setHSL(0.1, 0.12, THREE.MathUtils.clamp(0.42 + (hsl.l - 0.25) * 0.25, 0.36, 0.54));
  }
  return new THREE.Color().setHSL(
    hsl.h,
    Math.min(0.66, Math.max(hsl.s * 1.12, 0.36)),
    THREE.MathUtils.clamp(hsl.l * 0.56, 0.28, 0.42),
  );
}

export function createUniverse(container, paradigms, onSelect, { onViewDirtyChange } = {}) {
  const scene = new THREE.Scene();
  const darkFog = new THREE.FogExp2('#070b0e', 0.021);
  scene.background = new THREE.Color('#070b0e');
  scene.fog = darkFog;
  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  container.appendChild(renderer.domElement);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const studioEnvironment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(container.clientWidth, container.clientHeight);
  labelRenderer.domElement.className = 'label-layer';
  container.appendChild(labelRenderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = 0.65;
  controls.minDistance = 4;
  controls.maxDistance = 110;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI / 2.08;
  controls.rotateSpeed = 0.58;
  controls.zoomSpeed = 0.72;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(container.clientWidth, container.clientHeight), 0.48, 0.48, 0.78);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const hemiLight = new THREE.HemisphereLight('#8ed9e8', '#071018', 1.1);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight('#d9f5ff', 2.15);
  keyLight.position.set(4, 12, 8);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight('#c9a66b', 1.55);
  rimLight.position.set(-10, 5, -8);
  scene.add(rimLight);

  const stars = createStars();
  const ground = createGround();
  const centerpiece = createCenterpiece();
  const centerShadow = createContactShadow(3.5);
  scene.add(stars, ground, centerShadow, centerpiece.group);

  const pods = new Map();
  const clickTargets = [];
  const runtimeLinks = [];
  paradigms.forEach((item, index) => {
    const angle = (index / paradigms.length) * Math.PI * 2 - Math.PI / 2;
    const pod = new THREE.Group();
    pod.position.set(Math.cos(angle) * 8.1, 0, Math.sin(angle) * 8.1);
    pod.rotation.y = -angle - Math.PI / 2;
    const pedestal = makePedestal(item.color);
    const model = buildParadigmModel(item.id, item.color);
    pod.add(pedestal.group, model.group);
    pod.traverse((child) => { child.userData.paradigmId = item.id; });
    const annotations = [];
    model.group.traverse((child) => {
      if (child.userData.annotationElement) annotations.push(child.userData.annotationElement);
    });
    const shadow = createContactShadow();
    shadow.position.x = pod.position.x;
    shadow.position.z = pod.position.z;
    scene.add(shadow);
    const direction = pod.position.clone().normalize();
    const link = makeTrack([
      direction.clone().multiplyScalar(1.35).setY(-0.3),
      direction.clone().multiplyScalar(6.25).setY(-0.3),
    ], '#5ac8d8', { radius: 0.008, opacity: 0.1 });
    link.material.userData.role = 'runtime-link';
    scene.add(link.mesh);
    runtimeLinks.push({
      material: link.material,
      updateOut: addPacket(scene, link, '#8faeb8', { speed: 0.035, offset: index / paradigms.length, size: 0.022 }),
      updateIn: addPacket(scene, link, '#c9a66b', { speed: 0.028, offset: index / paradigms.length + 0.5, reverse: true, size: 0.018 }),
    });
    const labelElement = document.createElement('div');
    labelElement.className = 'scene-label';
    labelElement.style.setProperty('--pod-color', item.color);
    labelElement.innerHTML = `<strong>${item.short}</strong>`;
    labelElement.addEventListener('click', (event) => {
      event.stopPropagation();
      onSelect(item.id);
    });
    const label = new CSS2DObject(labelElement);
    label.position.set(0, -0.25, 0);
    pod.add(label);
    scene.add(pod);
    pods.set(item.id, { item, group: pod, shadow, linkMaterial: link.material, model, labelElement, annotations, angle, scaleTarget: 1 });
    clickTargets.push(pod);
  });

  const themedMaterials = new Set();
  scene.traverse((object) => {
    if (object === stars || object === ground.userData.darkDisk || object === ground.userData.lightDisk) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      if (!material || themedMaterials.has(material)) return;
      material.userData.harnessTheme = {
        color: material.color?.clone(),
        emissive: material.emissive?.clone(),
        emissiveIntensity: material.emissiveIntensity,
        metalness: material.metalness,
        roughness: material.roughness,
        opacity: material.opacity,
        transmission: material.transmission,
      };
      themedMaterials.add(material);
    });
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDown = null;
  let hoveredId = null;
  let selectedId = null;
  let viewDirty = false;
  let cameraTween = null;
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = true;
  let currentTheme = 'dark';
  let bloomScale = 1;
  let linkBaseOpacity = 0.1;
  let speed = 1;
  let simBoost = 1;
  let simulationTime = 0;
  let previousTime = performance.now();
  let currentViewOffsetRatio = window.innerWidth < 920 ? 0 : -0.145;
  let targetViewOffsetRatio = currentViewOffsetRatio;

  function applyCameraViewOffset() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    if (Math.abs(currentViewOffsetRatio) < 0.0004) {
      camera.clearViewOffset();
    } else {
      camera.setViewOffset(width, height, Math.round(currentViewOffsetRatio * width), 0, width, height);
    }
  }

  function computeTargetViewOffsetRatio() {
    if (window.innerWidth < 920) return 0;
    return selectedId ? 0.13 : -0.145;
  }

  function updatePointer(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function hitTest(event) {
    updatePointer(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickTargets, true);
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
    if (pointerDown) return;
    const hit = hitTest(event);
    setHovered(hit);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    pointerDown = null;
    setHovered(null);
  });

  controls.addEventListener('start', () => {
    if (!selectedId && !viewDirty) {
      viewDirty = true;
      onViewDirtyChange?.(true);
    }
  });

  function moveCamera(position, target, duration = 1200) {
    cameraTween = {
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      position,
      target,
      startedAt: performance.now(),
      duration,
    };
    controls.enabled = false;
  }

  function getOverviewPose() {
    if (window.innerWidth < 920) {
      return { position: new THREE.Vector3(0, 32, 42), target: new THREE.Vector3(0, 0.3, 0) };
    }
    const aspect = container.clientWidth / container.clientHeight;
    const fit = Math.max(1, 1.52 / aspect);
    return {
      position: new THREE.Vector3(0, OVERVIEW_POSITION.y * fit, OVERVIEW_POSITION.z * fit),
      target: OVERVIEW_TARGET.clone(),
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
    targetViewOffsetRatio = computeTargetViewOffsetRatio();
    pods.forEach((entry, key) => {
      entry.scaleTarget = key === id ? 1.28 : 0.82;
      entry.labelElement.classList.toggle('active', key === id);
      entry.annotations.forEach((element) => {
        element.classList.toggle('active', key === id);
        element.classList.toggle('concealed', key !== id);
      });
    });
    const mobile = window.innerWidth < 860;
    const target = pod.group.position.clone().add(new THREE.Vector3(0, mobile ? -0.9 : 0.65, 0));
    const offset = new THREE.Vector3(4.5, 4.4, 6.4).normalize().multiplyScalar(mobile ? 14 : 8.5);
    moveCamera(target.clone().add(offset), target);
  }

  function overview() {
    selectedId = null;
    setHovered(null);
    if (viewDirty) {
      viewDirty = false;
      onViewDirtyChange?.(false);
    }
    targetViewOffsetRatio = computeTargetViewOffsetRatio();
    pods.forEach((entry) => {
      entry.scaleTarget = 1;
      entry.labelElement.classList.remove('active');
      entry.annotations.forEach((element) => element.classList.remove('active', 'concealed'));
    });
    const { position, target } = getOverviewPose();
    moveCamera(position, target, 1100);
  }

  function setTheme(theme) {
    currentTheme = theme;
    const isLight = theme === 'light';

    themedMaterials.forEach((material) => {
      const state = material.userData.harnessTheme;
      material.userData.isLight = isLight;
      if (state.color) material.color.copy(state.color);
      if (state.emissive) material.emissive.copy(state.emissive);
      if (state.emissiveIntensity !== undefined) material.emissiveIntensity = state.emissiveIntensity;
      if (state.metalness !== undefined) material.metalness = state.metalness;
      if (state.roughness !== undefined) material.roughness = state.roughness;
      if (state.transmission !== undefined) material.transmission = state.transmission;
      material.opacity = state.opacity;
      if (!isLight) return;

      const role = material.userData.role;
      if (role === 'shadow') {
        material.color.set('#2b241c');
        material.opacity = 0.16;
        return;
      }
      if (role === 'brass-tick') {
        material.color.set('#966f3a');
        material.opacity = 0.5;
        return;
      }
      if (role === 'housing') {
        const hsl = state.color.getHSL({ h: 0, s: 0, l: 0 });
        if (hsl.s > 0.2 && (hsl.h > 0.85 || hsl.h < 0.08)) {
          material.color.set('#ead9d6');
        } else {
          const mappedL = THREE.MathUtils.clamp(0.81 + hsl.l * 0.46, 0.83, 0.93);
          material.color.setHSL(0.11, 0.14, mappedL);
        }
        material.roughness = 0.56;
        material.metalness = 0.08;
        return;
      }
      if (role === 'plate') {
        material.color.set('#f2eee5');
        material.roughness = 0.42;
        material.metalness = 0.22;
        return;
      }
      if (role === 'brass') {
        material.color.set('#a88048');
        material.roughness = 0.36;
        material.metalness = 0.62;
        return;
      }
      if (role === 'bolt') {
        material.color.set('#969086');
        material.roughness = 0.34;
        material.metalness = 0.58;
        return;
      }
      if (role === 'slot') {
        material.color.set('#6b655c');
        return;
      }
      if (role === 'node-body') {
        const accent = toLightSignalColor(new THREE.Color(material.userData.accent || '#1f595e'));
        material.color.set('#f7f4ed').lerp(accent, 0.22);
        material.emissive.copy(accent);
        material.emissiveIntensity = 0.05;
        material.roughness = 0.38;
        material.metalness = 0.08;
        return;
      }
      if (role === 'glass') {
        const accent = toLightSignalColor(state.color);
        material.color.copy(accent).lerp(new THREE.Color('#faf8f2'), 0.34);
        material.emissive.copy(accent);
        material.emissiveIntensity = 0.04;
        material.opacity = 0.24;
        material.roughness = 0.18;
        material.metalness = 0.04;
        material.transmission = 0.32;
        return;
      }
      if (role === 'glow') {
        const signal = toLightSignalColor(state.color);
        material.color.copy(signal);
        material.emissive.copy(signal);
        material.emissiveIntensity = Math.min(0.28, state.emissiveIntensity * 0.16);
        material.roughness = 0.34;
        material.metalness = 0.14;
        return;
      }
      if (role === 'halo') {
        const signal = toLightSignalColor(state.color);
        material.color.copy(signal);
        material.opacity = Math.min(0.07, state.opacity * 0.85);
        return;
      }
      if (role === 'ground-ring-major') {
        material.color.set('#8c6b3f');
        material.opacity = 0.28;
        return;
      }
      if (role === 'ground-ring') {
        material.color.set('#8a8275');
        material.opacity = 0.19;
        return;
      }
      if (role === 'ground-spoke') {
        material.color.set('#968e80');
        material.opacity = 0.17;
        return;
      }
      if (role === 'runtime-link') {
        material.color.set('#1f595e');
        material.opacity = 0.26;
        return;
      }
      if (state.color) {
        material.color.copy(toLightSignalColor(state.color));
        if (material.transparent) material.opacity = Math.min(0.84, state.opacity * 1.45);
      }
    });

    if (isLight) {
      scene.background = null;
      scene.fog = null;
      scene.environment = studioEnvironment;
      scene.environmentIntensity = 0.68;
      renderer.setClearColor(0x000000, 0);
      ground.userData.darkDisk.visible = false;
      ground.userData.lightDisk.visible = true;
      hemiLight.color.set('#fffcf6');
      hemiLight.groundColor.set('#dfd7ca');
      hemiLight.intensity = 1.32;
      keyLight.color.set('#fff8ec');
      keyLight.intensity = 1.9;
      rimLight.color.set('#96b2b0');
      rimLight.intensity = 0.95;
      stars.material.opacity = 0.15;
      bloom.enabled = false;
      bloomScale = 0;
      linkBaseOpacity = 0.26;
    } else {
      const background = '#070b0e';
      scene.background = new THREE.Color(background);
      darkFog.color.set(background);
      darkFog.density = 0.021;
      scene.fog = darkFog;
      scene.environment = null;
      ground.userData.darkDisk.visible = true;
      ground.userData.lightDisk.visible = false;
      ground.userData.darkDisk.material.color.set('#070c11');
      hemiLight.color.set('#8ed9e8');
      hemiLight.groundColor.set('#071018');
      hemiLight.intensity = 1.1;
      keyLight.color.set('#d9f5ff');
      keyLight.intensity = 2.15;
      rimLight.color.set('#c9a66b');
      rimLight.intensity = 1.55;
      stars.material.opacity = 0.55;
      bloom.enabled = true;
      bloomScale = 1;
      linkBaseOpacity = 0.1;
    }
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
      el.innerHTML = `<strong>${pair[0]}</strong>${pair[1] ? `<small>${pair[1]}</small>` : ''}`;
    });
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = window.innerWidth < 860 ? 52 : 42;
    targetViewOffsetRatio = computeTargetViewOffsetRatio();
    currentViewOffsetRatio = targetViewOffsetRatio;
    applyCameraViewOffset();
    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);
    composer.setSize(width, height);
    if (!selectedId) {
      const { position, target } = getOverviewPose();
      if (cameraTween) {
        cameraTween.position = position;
        cameraTween.target = target;
      } else {
        camera.position.copy(position);
        controls.target.copy(target);
      }
    }
  }
  window.addEventListener('resize', resize);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  function animate(now) {
    const delta = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    if (!active) {
      requestAnimationFrame(animate);
      return;
    }
    if (playing) simulationTime += delta * speed * simBoost;
    centerpiece.update(simulationTime);
    runtimeLinks.forEach((link) => {
      link.updateOut(simulationTime);
      link.updateIn(simulationTime);
      const targetOpacity = selectedId ? linkBaseOpacity * 0.28 : linkBaseOpacity;
      link.material.opacity = THREE.MathUtils.lerp(link.material.opacity, targetOpacity, 0.06);
    });
    pods.forEach((pod, key) => {
      pod.model.update(simulationTime);
      const nextScale = THREE.MathUtils.lerp(pod.group.scale.x, pod.scaleTarget, 0.08);
      pod.group.scale.setScalar(nextScale);
      const hovered = !selectedId && key === hoveredId;
      if (!selectedId) {
        const targetY = Math.sin(simulationTime * 0.55 + pod.angle) * 0.07 + (hovered ? 0.15 : 0);
        pod.group.position.y = THREE.MathUtils.lerp(pod.group.position.y, targetY, 0.14);
        pod.linkMaterial.opacity = THREE.MathUtils.lerp(pod.linkMaterial.opacity, hovered ? Math.min(0.68, linkBaseOpacity * 2.4) : linkBaseOpacity, 0.12);
      } else {
        pod.group.position.y = THREE.MathUtils.lerp(pod.group.position.y, 0, 0.08);
      }
    });
    stars.rotation.y = simulationTime * 0.002;
    if (cameraTween) {
      const raw = Math.min((now - cameraTween.startedAt) / cameraTween.duration, 1);
      const eased = 1 - Math.pow(1 - raw, 4);
      camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.position, eased);
      controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.target, eased);
      if (raw === 1) {
        cameraTween = null;
        controls.enabled = true;
      }
    }
    if (Math.abs(currentViewOffsetRatio - targetViewOffsetRatio) > 0.0004) {
      currentViewOffsetRatio = THREE.MathUtils.lerp(currentViewOffsetRatio, targetViewOffsetRatio, 0.08);
      applyCameraViewOffset();
    }
    controls.update();
    if (currentTheme === 'light') {
      const targetExposure = selectedId ? 0.98 : 1.04;
      renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, targetExposure, 0.06);
      renderer.render(scene, camera);
    } else {
      bloom.strength = THREE.MathUtils.lerp(bloom.strength, (selectedId ? 0.18 : 0.48) * bloomScale, 0.06);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, selectedId ? 0.76 : 0.9, 0.06);
      composer.render();
    }
    labelRenderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  const initialView = getOverviewPose();
  camera.fov = window.innerWidth < 860 ? 52 : 42;
  camera.position.copy(initialView.position);
  controls.target.copy(initialView.target);
  applyCameraViewOffset();
  controls.update();
  requestAnimationFrame(animate);

  return {
    focus,
    overview,
    setPlaying(value) { playing = value; },
    setActive(value) { active = value; },
    setTheme,
    setLang,
    setSpeed(value) { speed = value; },
    setSimulationBoost(activeBoost) { simBoost = activeBoost ? 2.15 : 1; },
    get playing() { return playing; },
    get selectedId() { return selectedId; },
  };
}
