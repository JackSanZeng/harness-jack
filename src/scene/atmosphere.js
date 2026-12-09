import * as THREE from 'three';

const SKY_VERTEX = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vDir;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 d = normalize(vDir);
    float up = clamp(d.y, -1.0, 1.0);
    float t = smoothstep(-0.06, 0.78, up);
    vec3 col = mix(uHorizon, uTop, t);

    float band = exp(-pow((up - 0.02) * 6.0, 2.0));
    col += uGlow * band * 0.16;

    vec2 uv = d.xz / (abs(up) + 0.45) * 1.4;
    float n = noise(uv + vec2(uTime * 0.008, 0.0)) * 0.6 + noise(uv * 2.4 - vec2(0.0, uTime * 0.012)) * 0.4;
    col += uGlow * smoothstep(0.5, 0.95, n) * 0.07 * (0.35 + 0.65 * t);

    gl_FragColor = vec4(col * uIntensity, 1.0);
  }
`;

const STAR_VERTEX = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float twinkle = 0.62 + 0.38 * sin(uTime * (0.5 + aPhase * 1.6) + aPhase * 43.0);
    vAlpha = twinkle;
    vColor = aColor;
    gl_PointSize = aSize * uPixelRatio * (70.0 / max(1.0, -mv.z));
  }
`;

const STAR_FRAGMENT = `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 2.2) * vAlpha * uOpacity;
    gl_FragColor = vec4(vColor, a);
  }
`;

const DUST_VERTEX = `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float life = fract(aSeed.x + uTime * 0.012 * (0.5 + aSeed.y));
    p.y = -0.2 + life * 7.4;
    p.x += sin(uTime * 0.21 + aSeed.x * 40.0) * 0.38;
    p.z += cos(uTime * 0.17 + aSeed.z * 40.0) * 0.38;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float fade = smoothstep(0.0, 0.16, life) * (1.0 - smoothstep(0.68, 1.0, life));
    vAlpha = fade * (0.3 + 0.7 * aSeed.y);
    gl_PointSize = (1.0 + aSeed.z * 2.4) * uPixelRatio * (24.0 / max(1.0, -mv.z));
  }
`;

const DUST_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 1.8) * vAlpha * uOpacity;
    gl_FragColor = vec4(uColor, a);
  }
`;

const COLUMN_VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const COLUMN_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float facing = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float core = pow(facing, 2.4);
    float v = smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 2.0);
    float shimmer = 0.88 + 0.12 * sin(vUv.x * 37.699 + uTime * 0.9);
    gl_FragColor = vec4(uColor, core * v * shimmer * uOpacity);
  }
`;

function createSkyDome() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color('#141b22') },
      uHorizon: { value: new THREE.Color('#22303a') },
      uGlow: { value: new THREE.Color('#2d5bff') },
      uTime: { value: 0 },
      uIntensity: { value: 1 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(72, 48, 24), material);
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  mesh.userData.noAO = true;
  return { mesh, material };
}

function createStarfield(count = 1500) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const cool = new THREE.Color('#a9c9ff');
  const warm = new THREE.Color('#ffd9a0');
  for (let i = 0; i < count; i += 1) {
    const radius = 34 + Math.random() * 56;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) * 0.9 - 3;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const color = Math.random() > 0.86 ? warm : cool;
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    sizes[i] = 0.9 + Math.pow(Math.random(), 3) * 3.2;
    phases[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uOpacity: { value: 0.9 } },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -90;
  points.userData.noAO = true;
  return { points, material };
}

function createDust(count = 260, radius = 13) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = Math.sqrt(Math.random()) * radius;
    const theta = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = Math.sin(theta) * r;
    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = Math.random();
    seeds[i * 3 + 2] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color('#bfe4ff') },
      uOpacity: { value: 0.5 },
    },
    vertexShader: DUST_VERTEX,
    fragmentShader: DUST_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.userData.noAO = true;
  return { points, material };
}

function createLightColumn(color) {
  const geometry = new THREE.CylinderGeometry(0.32, 1.45, 9.5, 64, 12, true);
  geometry.translate(0, 4.75, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 0.3 },
      uTime: { value: 0 },
    },
    vertexShader: COLUMN_VERTEX,
    fragmentShader: COLUMN_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = 0.1;
  mesh.renderOrder = 5;
  mesh.userData.noAO = true;
  return { mesh, material };
}

export function createAtmosphere({ columnColor = '#63d7ff' } = {}) {
  const group = new THREE.Group();
  const sky = createSkyDome();
  const stars = createStarfield();
  const dust = createDust();
  const column = createLightColumn(columnColor);
  group.add(sky.mesh, stars.points, dust.points, column.mesh);

  return {
    group,
    setTheme(theme) {
      const isLight = theme === 'light';
      sky.mesh.visible = !isLight;
      stars.points.visible = !isLight;
      dust.points.visible = !isLight;
      // The low overview camera looks straight up the column, so the light theme needs more gain to stay visible on a bright sky.
      column.material.uniforms.uOpacity.value = isLight ? 0.1 : 0.22;
    },
    setPixelRatio(pixelRatio) {
      stars.material.uniforms.uPixelRatio.value = pixelRatio;
      dust.material.uniforms.uPixelRatio.value = pixelRatio;
    },
    update(time, camera) {
      sky.mesh.position.copy(camera.position);
      sky.material.uniforms.uTime.value = time;
      stars.material.uniforms.uTime.value = time;
      stars.points.rotation.y = time * 0.004;
      dust.material.uniforms.uTime.value = time;
      column.material.uniforms.uTime.value = time;
    },
  };
}
