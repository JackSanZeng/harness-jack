import * as THREE from 'three';
import { registerTheme, toLightSignalColor } from './primitives.js';

export const GROUND_Y = -0.24;
export const STAGE_RADIUS = 11.4;

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.5)');
  gradient.addColorStop(0.62, 'rgba(255, 255, 255, 0.12)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.62, 'rgba(255, 255, 255, 0.5)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createDialTextures(size = 2048) {
  const albedoCanvas = document.createElement('canvas');
  const emissiveCanvas = document.createElement('canvas');
  albedoCanvas.width = albedoCanvas.height = size;
  emissiveCanvas.width = emissiveCanvas.height = size;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = 1024;

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;
  const emissive = new THREE.CanvasTexture(emissiveCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = 8;
  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.anisotropy = 4;

  const unit = size / 2 / STAGE_RADIUS;
  const center = size / 2;

  function strokeRing(ctx, radius, width, style, dash) {
    ctx.beginPath();
    ctx.setLineDash(dash || []);
    ctx.lineWidth = Math.max(1, width * unit);
    ctx.strokeStyle = style;
    ctx.arc(center, center, radius * unit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawMachining(ctx, alpha) {
    ctx.lineWidth = 1;
    for (let i = 0; i < 260; i += 1) {
      const radius = 0.6 + Math.random() * (STAGE_RADIUS - 0.7);
      const start = Math.random() * Math.PI * 2;
      const span = 0.25 + Math.random() * 1.4;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * (0.3 + Math.random() * 0.7)})`;
      ctx.beginPath();
      ctx.arc(center, center, radius * unit, start, start + span);
      ctx.stroke();
    }
  }

  function drawDial(ctx, palette, layout) {
    ctx.clearRect(0, 0, size, size);
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
    gradient.addColorStop(0, palette.baseInner);
    gradient.addColorStop(1, palette.baseOuter);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    if (palette.machining > 0) drawMachining(ctx, palette.machining);

    [2.4, 4.3, 6.1, 10.4].forEach((radius) => strokeRing(ctx, radius, 0.022, palette.line));
    strokeRing(ctx, 8.0, 0.04, palette.lineStrong);
    strokeRing(ctx, layout.podRadius, 0.018, palette.line, [0.16 * unit, 0.2 * unit]);

    // Bezel ticks
    for (let i = 0; i < 180; i += 1) {
      const angle = (i / 180) * Math.PI * 2;
      const major = i % 15 === 0;
      const inner = (major ? 10.42 : 10.58) * unit;
      const outer = 10.78 * unit;
      ctx.beginPath();
      ctx.lineWidth = major ? 3 : 1.4;
      ctx.strokeStyle = major ? palette.lineStrong : palette.line;
      ctx.moveTo(center + Math.cos(angle) * inner, center + Math.sin(angle) * inner);
      ctx.lineTo(center + Math.cos(angle) * outer, center + Math.sin(angle) * outer);
      ctx.stroke();
    }

    // Radial spokes
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = palette.lineSoft;
      ctx.moveTo(center + Math.cos(angle) * 2.4 * unit, center + Math.sin(angle) * 2.4 * unit);
      ctx.lineTo(center + Math.cos(angle) * 10.4 * unit, center + Math.sin(angle) * 10.4 * unit);
      ctx.stroke();
    }

    // Pod sockets
    layout.podAngles.forEach((angle, index) => {
      const px = center + Math.cos(angle) * layout.podRadius * unit;
      const py = center + Math.sin(angle) * layout.podRadius * unit;
      ctx.beginPath();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = palette.socket;
      ctx.arc(px, py, 2.06 * unit, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = palette.line;
      ctx.arc(px, py, 2.34 * unit, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 4; k += 1) {
        const tick = angle + (k / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = palette.socket;
        ctx.moveTo(px + Math.cos(tick) * 2.06 * unit, py + Math.sin(tick) * 2.06 * unit);
        ctx.lineTo(px + Math.cos(tick) * 2.3 * unit, py + Math.sin(tick) * 2.3 * unit);
        ctx.stroke();
      }
      // Accent arc towards the core
      ctx.beginPath();
      ctx.lineWidth = 5;
      ctx.strokeStyle = layout.podColors[index] || palette.socket;
      ctx.globalAlpha = palette.accentAlpha;
      ctx.arc(px, py, 2.06 * unit, angle + Math.PI - 0.42, angle + Math.PI + 0.42);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Core socket
    strokeRing(ctx, layout.coreRadius + 0.42, 0.03, palette.lineStrong);
    strokeRing(ctx, layout.coreRadius + 0.78, 0.014, palette.line);
  }

  function drawRoughness() {
    const ctx = roughCanvas.getContext('2d');
    const rUnit = 1024 / 2 / STAGE_RADIUS;
    const c = 512;
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.lineWidth = 1;
    for (let i = 0; i < 420; i += 1) {
      const radius = 0.4 + Math.random() * (STAGE_RADIUS - 0.5);
      const start = Math.random() * Math.PI * 2;
      const span = 0.2 + Math.random() * 1.8;
      const shade = 110 + Math.floor(Math.random() * 90);
      ctx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.22)`;
      ctx.beginPath();
      ctx.arc(c, c, radius * rUnit, start, start + span);
      ctx.stroke();
    }
    [2.4, 4.3, 6.1, 8.0, 10.4].forEach((radius) => {
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(70, 70, 70, 0.7)';
      ctx.arc(c, c, radius * rUnit, 0, Math.PI * 2);
      ctx.stroke();
    });
    roughness.needsUpdate = true;
  }

  const palettes = {
    dark: {
      baseInner: '#22303a',
      baseOuter: '#161e25',
      machining: 0.05,
      line: 'rgba(150, 190, 230, 0.34)',
      lineStrong: 'rgba(190, 220, 255, 0.62)',
      lineSoft: 'rgba(150, 190, 230, 0.14)',
      socket: 'rgba(200, 228, 255, 0.7)',
      accentAlpha: 0.85,
    },
    light: {
      baseInner: '#e7e0d3',
      baseOuter: '#c9c0af',
      machining: 0.22,
      line: 'rgba(23, 36, 43, 0.34)',
      lineStrong: 'rgba(23, 36, 43, 0.64)',
      lineSoft: 'rgba(23, 36, 43, 0.15)',
      socket: 'rgba(23, 36, 43, 0.7)',
      accentAlpha: 0.9,
    },
  };

  drawRoughness();

  return {
    albedo,
    emissive,
    roughness,
    draw(theme, layout) {
      const palette = palettes[theme] || palettes.dark;
      drawDial(albedoCanvas.getContext('2d'), palette, layout);
      const emissiveCtx = emissiveCanvas.getContext('2d');
      if (theme === 'dark') {
        drawDial(emissiveCtx, {
          ...palette,
          baseInner: '#000000',
          baseOuter: '#000000',
          machining: 0,
          line: 'rgba(120, 170, 255, 0.5)',
          lineStrong: 'rgba(170, 205, 255, 0.9)',
          lineSoft: 'rgba(120, 170, 255, 0.16)',
          socket: 'rgba(190, 225, 255, 0.95)',
        }, layout);
      } else {
        emissiveCtx.fillStyle = '#000000';
        emissiveCtx.fillRect(0, 0, size, size);
      }
      albedo.needsUpdate = true;
      emissive.needsUpdate = true;
    },
  };
}

export function createStage({ podAngles, podRadius, podColors, coreRadius = 1.5 }) {
  const group = new THREE.Group();
  const layout = { podAngles, podRadius, podColors, coreRadius };
  const textures = createDialTextures();
  textures.draw('dark', layout);

  const topMaterial = new THREE.MeshStandardMaterial({
    map: textures.albedo,
    emissiveMap: textures.emissive,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 1.1,
    roughnessMap: textures.roughness,
    roughness: 0.9,
    metalness: 0.85,
    envMapIntensity: 0.85,
  });
  registerTheme(topMaterial,
    { color: '#ffffff', emissiveIntensity: 1.1, roughness: 0.9, metalness: 0.85, envMapIntensity: 0.85 },
    { color: '#ece5d8', emissiveIntensity: 0.16, roughness: 0.58, metalness: 0.55, envMapIntensity: 1.05 },
  );
  const top = new THREE.Mesh(new THREE.CircleGeometry(STAGE_RADIUS, 160), topMaterial);
  top.rotation.x = -Math.PI / 2;
  top.position.y = GROUND_Y;
  top.receiveShadow = true;
  group.add(top);

  const skirtMaterial = new THREE.MeshStandardMaterial({
    color: '#0f161d',
    roughness: 0.5,
    metalness: 0.9,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });
  const profile = [
    new THREE.Vector2(STAGE_RADIUS, 0),
    new THREE.Vector2(STAGE_RADIUS + 0.12, -0.08),
    new THREE.Vector2(STAGE_RADIUS + 0.26, -0.26),
    new THREE.Vector2(STAGE_RADIUS + 0.26, -1.15),
  ];
  registerTheme(skirtMaterial, { color: '#0f161d' }, { color: '#2f3b45' });
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(profile, 160), skirtMaterial);
  skirt.position.y = GROUND_Y;
  skirt.receiveShadow = true;
  group.add(skirt);

  const underMaterial = new THREE.MeshBasicMaterial({
    map: createShadowTexture(),
    color: '#0e1a22',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  registerTheme(underMaterial, { color: '#05090d', opacity: 0.6 }, { color: '#243139', opacity: 0.42 });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), underMaterial);
  under.rotation.x = -Math.PI / 2;
  under.position.y = GROUND_Y - 0.64;
  under.renderOrder = -3;
  under.userData.noAO = true;
  group.add(under);

  const glowTexture = createGlowTexture();

  const sockets = podAngles.map((angle, index) => {
    const material = new THREE.MeshBasicMaterial({
      color: podColors[index],
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    material.userData.noAO = true;
    registerTheme(material, { color: podColors[index] }, { color: toLightSignalColor(podColors[index]) });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.94, 2.08, 96), material);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(Math.cos(angle) * podRadius, GROUND_Y + 0.014, Math.sin(angle) * podRadius);
    ring.userData.noAO = true;
    group.add(ring);
    return { ring, material };
  });

  const pulseMeshes = [0, 0.5].map((offset) => {
    const material = new THREE.MeshBasicMaterial({
      color: '#8fd4ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    material.userData.noAO = true;
    registerTheme(material, { color: '#8fd4ff' }, { color: toLightSignalColor('#8fd4ff') });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 160), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = GROUND_Y + 0.02;
    mesh.userData.noAO = true;
    mesh.userData.offset = offset;
    group.add(mesh);
    return { mesh, material };
  });

  const coreGlowMaterial = new THREE.MeshBasicMaterial({
    map: glowTexture,
    color: '#63d7ff',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  coreGlowMaterial.userData.noAO = true;
  registerTheme(coreGlowMaterial, { color: '#63d7ff' }, { color: toLightSignalColor('#63d7ff') });
  const coreGlow = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 9.5), coreGlowMaterial);
  coreGlow.rotation.x = -Math.PI / 2;
  coreGlow.position.y = GROUND_Y + 0.012;
  coreGlow.userData.noAO = true;
  group.add(coreGlow);

  let isLight = false;

  return {
    group,
    sockets,
    setTheme(theme) {
      isLight = theme === 'light';
      textures.draw(isLight ? 'light' : 'dark', layout);
      if (isLight) {
        topMaterial.emissiveIntensity = 0;
        topMaterial.metalness = 0.06;
        topMaterial.roughness = 0.95;
        topMaterial.envMapIntensity = 0.3;
        skirtMaterial.color.set('#cfd9df');
        skirtMaterial.metalness = 0.1;
        skirtMaterial.roughness = 0.6;
        underMaterial.color.set('#1b2a33');
        underMaterial.opacity = 0.42;
      } else {
        topMaterial.emissiveIntensity = 1.1;
        topMaterial.metalness = 0.85;
        topMaterial.roughness = 0.9;
        topMaterial.envMapIntensity = 0.85;
        skirtMaterial.color.set('#1d2730');
        skirtMaterial.metalness = 0.9;
        skirtMaterial.roughness = 0.5;
        underMaterial.color.set('#10161b');
        underMaterial.opacity = 0.6;
      }
      sockets.forEach(({ material }) => {
        material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
        material.userData.baseOpacity = isLight ? 0.4 : 0.2;
      });
      pulseMeshes.forEach(({ material }) => {
        material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      });
      coreGlowMaterial.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      coreGlowMaterial.opacity = isLight ? 0.08 : 0.42;
    },
    update(time) {
      pulseMeshes.forEach(({ mesh, material }) => {
        const phase = (time * 0.075 + mesh.userData.offset) % 1;
        mesh.scale.setScalar(1.5 + phase * 9.6);
        material.opacity = Math.pow(1 - phase, 2) * (isLight ? 0.16 : 0.34);
      });
    },
  };
}
