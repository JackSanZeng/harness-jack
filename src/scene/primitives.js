import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

let brushedTexture;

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
  return material;
}

export function darkMetal(color = '#1a2832') {
  const texture = getBrushedTexture();
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0.9,
    roughnessMap: texture,
    bumpMap: texture,
    bumpScale: 0.012,
  });
  material.userData.role = 'housing';
  return material;
}

export function glassMaterial(color) {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.1,
    transparent: true,
    opacity: 0.14,
    roughness: 0.2,
    metalness: 0.05,
    transmission: 0.55,
    thickness: 0.18,
    depthWrite: false,
  });
  material.userData.role = 'glass';
  material.userData.accent = color;
  return material;
}

export function makeCore(color, radius = 0.3) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 2), glassMaterial(color));
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.44, 1), glowMaterial(color, 1.45));
  const cageMat = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.34 });
  cageMat.userData.role = 'wire';
  cageMat.userData.accent = color;
  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 1.18, 1), cageMat);
  group.add(shell, heart, cage);
  group.userData.heart = heart;
  return group;
}

export function makeRing(radius, color, tube = 0.012, opacity = 0.65) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
  material.userData.role = 'line';
  material.userData.accent = color;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 96), material);
  ring.rotation.x = Math.PI / 2;
  return ring;
}

export function makeNode(color, shape = 'sphere', size = 0.18) {
  let geometry;
  if (shape === 'box') geometry = new THREE.BoxGeometry(size * 1.5, size * 1.5, size * 1.5);
  else if (shape === 'octa') geometry = new THREE.OctahedronGeometry(size);
  else if (shape === 'cylinder') geometry = new THREE.CylinderGeometry(size * 0.72, size * 0.72, size * 1.5, 12);
  else geometry = new THREE.SphereGeometry(size, 16, 12);
  const group = new THREE.Group();
  const baseColor = new THREE.Color(color).multiplyScalar(0.16);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: color,
    emissiveIntensity: 0.18,
    roughness: 0.3,
    metalness: 0.85,
  });
  nodeMat.userData.role = 'node-body';
  nodeMat.userData.accent = color;
  const node = new THREE.Mesh(geometry, nodeMat);
  const haloMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.035, depthWrite: false });
  haloMat.userData.role = 'halo';
  haloMat.userData.accent = color;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(size * 1.38, 12, 8), haloMat);
  group.add(node, halo);
  if (shape !== 'sphere') {
    const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 });
    edgeMat.userData.role = 'wire';
    edgeMat.userData.accent = color;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMat);
    group.add(edges);
  }
  const indicator = new THREE.Mesh(new THREE.SphereGeometry(size * 0.18, 8, 6), glowMaterial(color, 1.8));
  indicator.position.set(0, size * 0.82, size * 0.35);
  group.add(indicator);
  group.userData.node = node;
  return group;
}

export function makeTrack(points, color, options = {}) {
  const { closed = false, radius = 0.014, opacity = 0.34, dashed = false } = options;
  const curve = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.35);
  const material = dashed
    ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity, wireframe: true })
    : new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
  material.userData.role = 'track';
  material.userData.accent = color;
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, radius, 5, closed), material);
  return { curve, mesh, material };
}

export function addPacket(group, track, color, options = {}) {
  const { speed = 0.12, offset = 0, size = 0.055, reverse = false } = options;
  const packet = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), glowMaterial(color, 3));
  const tailMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, depthWrite: false });
  tailMat.userData.role = 'halo';
  tailMat.userData.accent = color;
  const tail = new THREE.Mesh(new THREE.SphereGeometry(size * 1.9, 8, 6), tailMat);
  packet.add(tail);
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
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.78, 0.2, 64), darkMetal('#111c25'));
  base.position.y = -0.12;
  const inset = new THREE.Mesh(new THREE.CylinderGeometry(1.47, 1.47, 0.04, 64), darkMetal('#1b2a34'));
  inset.position.y = 0.01;
  const rim = makeRing(1.59, color, 0.014, 0.48);
  rim.position.y = 0.015;
  const innerRim = makeRing(1.32, color, 0.006, 0.18);
  innerRim.position.y = 0.035;
  const topPlateMat = new THREE.MeshStandardMaterial({ color: '#344149', roughness: 0.5, metalness: 0.94, side: THREE.DoubleSide });
  topPlateMat.userData.role = 'plate';
  const topPlate = new THREE.Mesh(new THREE.RingGeometry(1.33, 1.47, 64), topPlateMat);
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.y = 0.038;
  const brassMat = new THREE.MeshStandardMaterial({ color: '#806b43', roughness: 0.38, metalness: 0.96 });
  brassMat.userData.role = 'brass';
  const brassTrim = new THREE.Mesh(new THREE.TorusGeometry(1.685, 0.022, 8, 96), brassMat);
  brassTrim.rotation.x = Math.PI / 2;
  brassTrim.position.y = -0.08;
  group.add(base, inset, topPlate, rim, innerRim, brassTrim);
  const boltMaterial = new THREE.MeshStandardMaterial({ color: '#718087', roughness: 0.32, metalness: 1 });
  boltMaterial.userData.role = 'bolt';
  const slotMaterial = new THREE.MeshBasicMaterial({ color: '#11181c' });
  slotMaterial.userData.role = 'slot';
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.026, 12), boltMaterial);
    bolt.position.set(Math.cos(angle) * 1.395, 0.062, Math.sin(angle) * 1.395);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.006, 0.008), slotMaterial);
    slot.position.copy(bolt.position);
    slot.position.y = 0.078;
    slot.rotation.y = angle * 1.7;
    group.add(bolt, slot);
  }
  for (let i = 0; i < 32; i += 1) {
    const angle = (i / 32) * Math.PI * 2;
    const tickMat = new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? color : '#53656f', transparent: true, opacity: 0.5 });
    tickMat.userData.role = 'tick';
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 4 === 0 ? 0.11 : 0.055, 0.014, 0.012),
      tickMat,
    );
    tick.position.set(Math.cos(angle) * 1.51, 0.045, Math.sin(angle) * 1.51);
    tick.rotation.y = -angle;
    group.add(tick);
  }
  return { group, base };
}

export function makeAnnotation(title, subtitle, className = '', i18nKey = '') {
  const element = document.createElement('div');
  element.className = `model-tag ${className}`.trim();
  if (i18nKey) element.dataset.i18nAnnotation = i18nKey;
  element.innerHTML = `<strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ''}`;
  const label = new CSS2DObject(element);
  label.userData.annotationElement = element;
  return label;
}

export function makePylon(color, height = 0.42) {
  const group = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, height, 8), darkMetal('#283640'));
  stem.position.y = height / 2;
  const cap = makeNode(color, 'octa', 0.105);
  cap.position.y = height + 0.04;
  group.add(stem, cap);
  group.userData.cap = cap;
  return group;
}
