import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

// GTAO pass that also skips additive / transmissive helpers so glows never get dirty halos.
class SceneAOPass extends GTAOPass {
  _overrideVisibility() {
    const cache = this._visibilityCache;
    this.scene.traverse((object) => {
      if (!object.visible) return;
      if (object.isPoints || object.isLine || object.isLine2 || object.isSprite || object.userData.noAO) {
        cache.push(object);
        object.visible = false;
      }
    });
  }

  _restoreVisibility() {
    const cache = this._visibilityCache;
    for (let i = 0; i < cache.length; i += 1) cache[i].visible = true;
    cache.length = 0;
  }
}

// Guards the bloom chain: clamps HDR peaks and neutralises NaN/Inf before the blur mips.
const ClampShader = {
  name: 'SceneClampShader',
  uniforms: {
    tDiffuse: { value: null },
    uMax: { value: 6 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uMax;
    varying vec2 vUv;

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;
      if (any(isnan(col)) || any(isinf(col))) col = vec3(0.0);
      gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(uMax)), base.a);
    }
  `,
};

const GradeShader = {
  name: 'SceneGradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0 },
    uAberration: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uAberration;
    varying vec2 vUv;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;
      if (uAberration > 0.0) {
        vec2 off = c * uAberration * (0.35 + r2 * 2.6);
        col.r = texture2D(tDiffuse, vUv + off).r;
        col.b = texture2D(tDiffuse, vUv - off).b;
      }
      if (uGrain > 0.0) {
        float g = hash(vUv * vec2(1387.13, 947.91) + fract(uTime) * 61.7) - 0.5;
        col += g * uGrain * base.a;
      }
      gl_FragColor = vec4(max(col, 0.0), base.a);
    }
  `,
};

export function createPostPipeline({ renderer, scene, camera, width, height, pixelRatio }) {
  const target = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(width * pixelRatio)),
    Math.max(1, Math.floor(height * pixelRatio)),
    { type: THREE.HalfFloatType, samples: 4 },
  );
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);

  const ao = new SceneAOPass(scene, camera, width, height);
  ao.updateGtaoMaterial({
    radius: 0.42,
    distanceExponent: 1.4,
    thickness: 1.4,
    scale: 1.15,
    samples: 12,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 12 });

  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.5, 0.62, 0.8);
  // Wide soft knee: the default 0.01 knee turns faint shimmer inside transmissive glass into speckle.
  if (bloom.highPassUniforms?.smoothWidth) bloom.highPassUniforms.smoothWidth.value = 0.4;
  const output = new OutputPass();
  const clampPass = new ShaderPass(ClampShader);
  const grade = new ShaderPass(GradeShader);

  const fxaa = new ShaderPass(FXAAShader);
  fxaa.enabled = false;
  fxaa.material.uniforms.resolution.value.set(1 / Math.max(1, width * pixelRatio), 1 / Math.max(1, height * pixelRatio));

  composer.addPass(renderPass);
  composer.addPass(ao);
  composer.addPass(clampPass);
  composer.addPass(bloom);
  composer.addPass(output);
  composer.addPass(grade);
  composer.addPass(fxaa);

  // 4x MSAA on a half-float target costs an integrated GPU ~3x the frame time, so only the high tier keeps it.
  function setSamples(samples) {
    if (composer.renderTarget1.samples === samples) return;
    composer.renderTarget1.samples = samples;
    composer.renderTarget2.samples = samples;
    composer.renderTarget1.dispose();
    composer.renderTarget2.dispose();
  }

  return {
    composer,
    ao,
    bloom,
    grade,
    setSize(nextWidth, nextHeight, nextPixelRatio) {
      composer.setPixelRatio(nextPixelRatio);
      composer.setSize(nextWidth, nextHeight);
      fxaa.material.uniforms.resolution.value.set(1 / (nextWidth * nextPixelRatio), 1 / (nextHeight * nextPixelRatio));
    },
    setTheme(theme) {
      const isLight = theme === 'light';
      bloom.strength = isLight ? 0.07 : 0.44;
      bloom.radius = isLight ? 0.4 : 0.62;
      bloom.threshold = isLight ? 0.92 : 0.8;
      ao.blendIntensity = isLight ? 0.96 : 0.9;
      grade.uniforms.uGrain.value = isLight ? 0 : 0.028;
      grade.uniforms.uAberration.value = isLight ? 0 : 0.0009;
    },
    setQuality(level) {
      setSamples(level === 'high' ? 4 : 0);
      fxaa.enabled = level !== 'high';
      ao.enabled = level === 'high';
      bloom.enabled = level === 'high' || level === 'medium';
    },
    render(delta) {
      grade.uniforms.uTime.value += delta;
      composer.render(delta);
    },
  };
}
