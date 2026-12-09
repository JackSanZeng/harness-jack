import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let brushedTexture;
let glowTexture;

function getBrushedTexture() {
  if (brushedTexture) return brushedTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#a0a0a0';
  context.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1300; i += 1) {
    const shade = 80 + Math.floor(Math.random() * 110);
    context.strokeStyle = `rgba(${shade},${shade},${shade},${0.08 + Math.random() * 0.16})`;
    context.lineWidth = Math.random() > 0.9 ? 1.5 : 0.5;
    const y = Math.random() * 256;
    const x = Math.random() * 180;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 35 + Math.random() * 100, y + Math.random() * 0.6);
    context.stroke();
  }
  brushedTexture = new THREE.CanvasTexture(canvas);
  brushedTexture.wrapS = THREE.RepeatWrapping;
  brushedTexture.wrapT = THREE.RepeatWrapping;
  brushedTexture.repeat.set(2.5, 2.5);
  return brushedTexture;
}

function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.24, 'rgba(255, 255, 255, 0.55)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.13)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

export function toLightSignalColor(source) {
  const color = source instanceof THREE.Color ? source : new THREE.Color(source);
  const hsl = color.getHSL({ h: 0, s: 0, l: 0 });
  if (hsl.s < 0.16 && hsl.l > 0.76) return new THREE.Color('#1c4f63');
  if (hsl.s < 0.16) {
    return new THREE.Color().setHSL(0.55, 0.16, THREE.MathUtils.clamp(0.34 + (hsl.l - 0.25) * 0.25, 0.3, 0.5));
  }
  return new THREE.Color().setHSL(
    hsl.h,
    Math.min(0.7, Math.max(hsl.s * 1.15, 0.4)),
    THREE.MathUtils.clamp(hsl.l * 0.56, 0.28, 0.44),
  );
}

function toLightHousingColor(source) {
  const color = new THREE.Color(source);
  const hsl = color.getHSL({ h: 0, s: 0, l: 0 });
  // Porcelain, not paper: the housings keep a mid tone so every bevel reads.
  if (hsl.s > 0.2 && (hsl.h > 0.85 || hsl.h < 0.08)) return '#e3d7d1';
  const lightness = THREE.MathUtils.clamp(0.33 + hsl.l * 0.06, 0.33, 0.4);
  return new THREE.Color().setHSL(0.56, 0.12, lightness);
}

export function registerTheme(material, dark, light) {
  material.userData.themes = { dark, light };
  return material;
}

export function applyMaterialTheme(material, theme) {
  const variants = material.userData.themes;
  if (!variants) return false;
  const values = variants[theme] || variants.dark;
  if (!values) return false;
  let recompile = false;
  if (values.color !== undefined) material.color.set(values.color);
  if (values.emissive !== undefined && material.emissive) material.emissive.set(values.emissive);
  if (values.emissiveIntensity !== undefined && material.emissiveIntensity !== undefined) {
    material.emissiveIntensity = values.emissiveIntensity;
  }
  if (values.roughness !== undefined && material.roughness !== undefined) material.roughness = values.roughness;
  if (values.metalness !== undefined && material.metalness !== undefined) material.metalness = values.metalness;
  if (values.opacity !== undefined) {
    material.opacity = values.opacity;
    material.userData.themeOpacity = values.opacity;
  }
  if (values.transmission !== undefined && material.transmission !== undefined && material.transmission !== values.transmission) {
    material.transmission = values.transmission;
    recompile = true;
  }
  if (values.envMapIntensity !== undefined && material.envMapIntensity !== undefined) {
    material.envMapIntensity = values.envMapIntensity;
  }
  if (values.transparent !== undefined && material.transparent !== values.transparent) {
    material.transparent = values.transparent;
    recompile = true;
  }
  if (values.depthWrite !== undefined) material.depthWrite = values.depthWrite;
  if (values.blending !== undefined) material.blending = values.blending;
  if (recompile) material.needsUpdate = true;
  return true;
}

export function glowMaterial(color, intensity = 1.4) {
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.42,
    metalness: 0.5,
  });
  material.userData.role = 'glow';
  material.userData.accent = color;
  const signal = toLightSignalColor(color);
  return registerTheme(material,
    { color, emissive: color, emissiveIntensity: intensity },
    { color: signal, emissive: signal, emissiveIntensity: Math.min(0.5, intensity * 0.26), roughness: 0.42, metalness: 0.18, envMapIntensity: 1.1 },
  );
}

export function darkMetal(color = '#1a2832') {
  const texture = getBrushedTexture();
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.44,
    metalness: 0.92,
    roughnessMap: texture,
    bumpMap: texture,
    bumpScale: 0.01,
    envMapIntensity: 1.2,
  });
  material.userData.role = 'housing';
  return registerTheme(material,
    { color, roughness: 0.44, metalness: 0.92, envMapIntensity: 1.2 },
    { color: toLightHousingColor(color), roughness: 0.27, metalness: 0.62, envMapIntensity: 1.35 },
  );
}

export function glassMaterial(color) {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.12,
    roughness: 0.08,
    metalness: 0,
    transmission: 0.86,
    thickness: 0.42,
    ior: 1.48,
    attenuationColor: new THREE.Color(color),
    attenuationDistance: 1.6,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });
  material.userData.role = 'glass';
  material.userData.accent = color;
  material.userData.noAO = true;
  const tint = toLightSignalColor(color).lerp(new THREE.Color('#fafcff'), 0.34);
  return registerTheme(material,
    { color, emissive: color, emissiveIntensity: 0.12, transmission: 0.86, opacity: 1, transparent: false, depthWrite: true },
    { color: tint, emissive: tint, emissiveIntensity: 0.05, transmission: 0, opacity: 0.26, transparent: true, depthWrite: false, roughness: 0.08, envMapIntensity: 1.6 },
  );
}

export function lineMaterial(color, opacity = 0.6, options = {}) {
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: options.side ?? THREE.FrontSide,
    depthWrite: options.depthWrite ?? false,
  });
  material.userData.role = 'line';
  material.userData.accent = color;
  material.userData.noAO = true;
  return registerTheme(material,
    { color, opacity },
    { color: toLightSignalColor(color), opacity: Math.min(0.95, opacity * 1.7) },
  );
}

export function edgeMaterial(color, opacity = 0.6) {
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  material.userData.role = 'wire';
  material.userData.accent = color;
  material.userData.noAO = true;
  return registerTheme(material,
    { color, opacity },
    { color: toLightSignalColor(color), opacity: Math.min(0.95, opacity * 1.5) },
  );
}

export function makeGlowSprite(color, size = 1, opacity = 0.5) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  material.userData.role = 'halo';
  material.userData.accent = color;
  material.userData.noAO = true;
  registerTheme(material,
    { color, opacity, blending: THREE.AdditiveBlending },
    { color: toLightSignalColor(color), opacity: Math.min(0.18, opacity * 0.34), blending: THREE.NormalBlending },
  );
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(size);
  sprite.userData.noAO = true;
  return sprite;
}

export function makeCore(color, radius = 0.3) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 4), glassMaterial(color));
  shell.userData.noAO = true;
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.46, 1), glowMaterial(color, 1.7));
  heart.castShadow = true;
  heart.userData.noAO = true;

  const cageMaterial = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.2 });
  cageMaterial.userData.role = 'wire';
  cageMaterial.userData.accent = color;
  cageMaterial.userData.noAO = true;
  registerTheme(cageMaterial,
    { color, opacity: 0.2 },
    { color: toLightSignalColor(color), opacity: 0.5 },
  );
  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 1.2, 1), cageMaterial);
  cage.userData.noAO = true;

  const flare = makeGlowSprite(color, radius * 4.4, 0.42);
  group.add(shell, heart, cage, flare);
  group.userData.heart = heart;
  group.userData.shell = shell;
  group.userData.cage = cage;
  group.userData.flare = flare;
  return group;
}

export function makeRing(radius, color, tube = 0.012, opacity = 0.65) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 10, 144),
    lineMaterial(color, opacity),
  );
  ring.rotation.x = Math.PI / 2;
  ring.userData.noAO = true;
  return ring;
}

export function makeNode(color, shape = 'sphere', size = 0.18) {
  let geometry;
  if (shape === 'box') geometry = new RoundedBoxGeometry(size * 1.5, size * 1.5, size * 1.5, 3, size * 0.17);
  else if (shape === 'octa') geometry = new THREE.OctahedronGeometry(size, 0);
  else if (shape === 'cylinder') geometry = new THREE.CylinderGeometry(size * 0.72, size * 0.72, size * 1.5, 28);
  else geometry = new THREE.SphereGeometry(size, 28, 18);

  const group = new THREE.Group();
  const baseColor = new THREE.Color(color).multiplyScalar(0.16);
  const signal = toLightSignalColor(color);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: color,
    emissiveIntensity: 0.2,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.3,
  });
  nodeMat.userData.role = 'node-body';
  nodeMat.userData.accent = color;
  registerTheme(nodeMat,
    { color: baseColor, emissive: color, emissiveIntensity: 0.2, roughness: 0.28, metalness: 0.88 },
    { color: new THREE.Color('#c3ccd2').lerp(signal, 0.2), emissive: signal, emissiveIntensity: 0.07, roughness: 0.26, metalness: 0.45, envMapIntensity: 1.15 },
  );
  const node = new THREE.Mesh(geometry, nodeMat);
  node.castShadow = true;
  node.receiveShadow = true;
  group.add(node);

  group.add(makeGlowSprite(color, size * 3.6, 0.3));

  if (shape === 'octa' || shape === 'cylinder') {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), edgeMaterial(color, 0.5));
    edges.userData.noAO = true;
    group.add(edges);
  }

  const indicator = new THREE.Mesh(new THREE.SphereGeometry(size * 0.18, 12, 8), glowMaterial(color, 1.9));
  indicator.position.set(0, size * 0.82, size * 0.35);
  group.add(indicator);
  group.userData.node = node;
  return group;
}

export function makeTrack(points, color, options = {}) {
  const { closed = false, radius = 0.014, opacity = 0.34 } = options;
  const curve = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.35);
  const material = lineMaterial(color, opacity);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, radius, 8, closed), material);
  mesh.userData.noAO = true;
  return { curve, mesh, material };
}

export function addPacket(group, track, color, options = {}) {
  const { speed = 0.12, offset = 0, size = 0.055, reverse = false } = options;
  const packet = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), glowMaterial(color, 3));
  packet.add(makeGlowSprite(color, size * 7.5, 0.55));
  group.add(packet);
  return (time) => {
    let phase = (time * speed + offset) % 1;
    if (phase < 0) phase += 1;
    if (reverse) phase = 1 - phase;
    packet.position.copy(track.curve.getPointAt(phase));
    const pulse = 0.88 + Math.sin(time * 8 + offset * 10) * 0.12;
    packet.scale.setScalar(pulse);
    return packet;
  };
}

export function makeBeam(start, end, color, radius = 0.012, opacity = 0.35) {
  return makeTrack([start, end], color, { radius, opacity });
}

export function makePedestal(color) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.76, 0.2, 96), darkMetal('#101a22'));
  base.position.y = -0.12;
  base.castShadow = true;
  base.receiveShadow = true;

  const inset = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.05, 96), darkMetal('#18242e'));
  inset.position.y = 0;
  inset.receiveShadow = true;

  const topPlateMat = new THREE.MeshStandardMaterial({ color: '#2d3a43', roughness: 0.42, metalness: 0.95, envMapIntensity: 1.2 });
  topPlateMat.userData.role = 'plate';
  registerTheme(topPlateMat,
    { color: '#2d3a43', roughness: 0.42, metalness: 0.95 },
    { color: '#93a1aa', roughness: 0.34, metalness: 0.62, envMapIntensity: 1.2 },
  );
  const topPlate = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.5, 96), topPlateMat);
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.y = 0.03;
  topPlate.receiveShadow = true;

  const rim = makeRing(1.56, color, 0.016, 0.55);
  rim.position.y = 0.035;
  const innerRim = makeRing(1.28, color, 0.007, 0.22);
  innerRim.position.y = 0.045;

  const brassMat = new THREE.MeshStandardMaterial({ color: '#8a6f42', roughness: 0.34, metalness: 0.96, envMapIntensity: 1.3 });
  brassMat.userData.role = 'brass';
  registerTheme(brassMat,
    { color: '#8a6f42', roughness: 0.34, metalness: 0.96 },
    { color: '#b48d4c', roughness: 0.36, metalness: 0.7 },
  );
  const brassTrim = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.02, 10, 128), brassMat);
  brassTrim.rotation.x = Math.PI / 2;
  brassTrim.position.y = -0.09;

  const socketMaterial = new THREE.MeshBasicMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  socketMaterial.userData.role = 'halo';
  socketMaterial.userData.accent = color;
  socketMaterial.userData.noAO = true;
  registerTheme(socketMaterial,
    { color, opacity: 0.34, blending: THREE.AdditiveBlending },
    { color: toLightSignalColor(color), opacity: 0.15, blending: THREE.NormalBlending },
  );
  const socket = new THREE.Mesh(new THREE.CircleGeometry(1.26, 64), socketMaterial);
  socket.rotation.x = -Math.PI / 2;
  socket.position.y = 0.05;
  socket.userData.noAO = true;

  group.add(base, inset, topPlate, rim, innerRim, brassTrim, socket);

  const boltMaterial = new THREE.MeshStandardMaterial({ color: '#718087', roughness: 0.32, metalness: 1 });
  boltMaterial.userData.role = 'bolt';
  registerTheme(boltMaterial,
    { color: '#718087', roughness: 0.32, metalness: 1 },
    { color: '#8b989f', roughness: 0.38, metalness: 0.6 },
  );
  const slotMaterial = new THREE.MeshBasicMaterial({ color: '#11181c' });
  slotMaterial.userData.role = 'slot';
  registerTheme(slotMaterial, { color: '#11181c' }, { color: '#98a6ae' });
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.026, 14), boltMaterial);
    bolt.position.set(Math.cos(angle) * 1.395, 0.062, Math.sin(angle) * 1.395);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.006, 0.008), slotMaterial);
    slot.position.copy(bolt.position);
    slot.position.y = 0.078;
    slot.rotation.y = angle * 1.7;
    group.add(bolt, slot);
  }

  for (let i = 0; i < 32; i += 1) {
    const angle = (i / 32) * Math.PI * 2;
    const tickMaterial = lineMaterial(i % 4 === 0 ? color : '#53656f', 0.5, { depthWrite: true });
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 4 === 0 ? 0.11 : 0.055, 0.014, 0.012),
      tickMaterial,
    );
    tick.position.set(Math.cos(angle) * 1.51, 0.045, Math.sin(angle) * 1.51);
    tick.rotation.y = -angle;
    tick.userData.noAO = true;
    group.add(tick);
  }

  return { group, base, rim, socket };
}

// Annotations render the title only: the scene stays readable and the mono subtitle is dropped.
export function makeAnnotation(title, subtitle, className = '', i18nKey = '') {
  const element = document.createElement('div');
  element.className = `model-tag ${className}`.trim();
  if (i18nKey) element.dataset.i18nAnnotation = i18nKey;
  element.innerHTML = `<strong>${title}</strong>`;
  void subtitle;
  const label = new CSS2DObject(element);
  label.userData.annotationElement = element;
  return label;
}

export function makePylon(color, height = 0.42) {
  const group = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, height, 12), darkMetal('#283640'));
  stem.position.y = height / 2;
  stem.castShadow = true;
  const foot = makeRing(0.11, color, 0.008, 0.4);
  foot.position.y = 0.012;
  const cap = makeNode(color, 'octa', 0.105);
  cap.position.y = height + 0.04;
  group.add(stem, foot, cap);
  group.userData.cap = cap;
  return group;
}
