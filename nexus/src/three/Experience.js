import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { createMaterials } from './materials';
import { buildCar } from './car';
import { buildStage, contactShadow } from './stage';
import { cameraAt, LIGHT, carRotation, wheelSpin } from './timeline';

/** Nível de qualidade por dispositivo: menos custo em celulares. */
const BLOOM_LAYER = 1;

export function detectQuality() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const mobile = coarse || small;
  return {
    high: !mobile,
    reflections: !mobile,
    msaa: mobile ? 0 : 4,
    maxDpr: mobile ? 1.6 : 1.75,
  };
}

/**
 * Motor 3D do NEXUS. Renderização SOB DEMANDA:
 * só desenha um novo frame quando o progresso do scroll (ou o tamanho da tela)
 * muda. Se o usuário para de rolar, nada mais é renderizado — a imagem fica
 * congelada no frame exato.
 */
export class Experience {
  constructor(canvas, { onFrame } = {}) {
    this.q = detectQuality();
    this.onFrame = onFrame;
    this.p = 0;
    this.dirty = true;
    this.frames = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.q.maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
    this.target = new THREE.Vector3();

    const mats = createMaterials(renderer.capabilities.getMaxAnisotropy());
    this.mats = mats;
    this.stage = buildStage(this.scene, renderer, this.q);
    const { car, wheels, hotspots, lights } = buildCar(mats, this.q);
    this.lightsGroup = lights;
    car.add(contactShadow());
    this.car = car;
    this.wheels = wheels;
    this.hotspots = hotspots;
    this.scene.add(car);
    const { rimL, rimR, key } = this.stage.lights;
    rimL.target = car;
    rimR.target = car;
    key.target = car;

    // ---- pós-processamento com BLOOM SELETIVO ----
    // Só os objetos na camada BLOOM (LEDs, anéis) brilham. A pintura e o vidro
    // nunca "estouram", mesmo com reflexos especulares muito intensos.
    this.bloomLayer = new THREE.Layers();
    this.bloomLayer.set(BLOOM_LAYER);
    for (const o of [this.lightsGroup, this.stage.ring, this.stage.ring2]) o.traverse((c) => c.layers.enable(BLOOM_LAYER));
    this.darkMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.stash = new Map();

    const half = { type: THREE.HalfFloatType };
    this.bloomComposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, half));
    this.bloomComposer.renderToScreen = false;
    this.bloomComposer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 1, 0.5, 0);
    this.bloomComposer.addPass(this.bloom);

    const rt = new THREE.WebGLRenderTarget(1, 1, { ...half, samples: this.q.msaa });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.mix = new ShaderPass(
      new THREE.ShaderMaterial({
        uniforms: { baseTexture: { value: null }, bloomTexture: { value: this.bloomComposer.renderTarget2.texture } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform sampler2D baseTexture; uniform sampler2D bloomTexture; varying vec2 vUv; void main(){ gl_FragColor = texture2D(baseTexture, vUv) + vec4(texture2D(bloomTexture, vUv).rgb, 0.0); }',
      }),
      'baseTexture'
    );
    this.mix.needsSwap = true;
    this.composer.addPass(this.mix);
    this.composer.addPass(new OutputPass());

    this._v = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this.resize();
  }

  /** Pré-compila shaders para não haver travada no primeiro scroll. */
  warmup() {
    this.update(0);
    this.renderer.compile(this.scene, this.camera);
    this.render();
  }

  /** Passo 1: só os emissores (resto em preto) → bloom. Passo 2: cena completa + bloom. */
  render() {
    const { scene, bloomLayer, darkMat, stash } = this;
    const bg = scene.background;
    scene.background = null;
    scene.traverse((o) => {
      if (bloomLayer.test(o.layers)) return;
      // opacos viram "oclusores" pretos; transparentes/aditivos somem do passo
      if (o.isMesh && !o.isReflector && !o.material.transparent) {
        stash.set(o, o.material);
        o.material = darkMat;
      } else if (o.isMesh || o.isPoints || o.isSprite) {
        stash.set(o, o.visible);
        o.visible = false;
      }
    });
    this.bloomComposer.render();
    stash.forEach((v, o) => {
      if (typeof v === 'boolean') o.visible = v;
      else o.material = v;
    });
    stash.clear();
    scene.background = bg;
    this.composer.render();
  }

  setProgress(p) {
    if (p === this.p) return;
    this.p = p;
    this.dirty = true;
  }

  resize() {
    const c = this.renderer.domElement;
    const w = c.clientWidth || window.innerWidth;
    const h = c.clientHeight || window.innerHeight;
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.bloomComposer.setPixelRatio(this.renderer.getPixelRatio());
    this.bloomComposer.setSize(w, h);
    this.stage.dustMat.uniforms.uScale.value = this.renderer.getPixelRatio() * (h / 900);
    this.bloom.resolution.set(w, h);
    this.camera.aspect = w / h;
    this.dirty = true;
  }

  /** Chamado a cada tick; retorna true se renderizou. */
  frame() {
    if (!this.dirty) return false;
    this.dirty = false;
    this.update(this.p);
    this.render();
    this.frames++;
    return true;
  }

  update(p) {
    const { camera, stage, mats } = this;

    // ---- câmera ----
    const cam = cameraAt(p);
    camera.position.set(...cam.pos);
    this.target.set(...cam.target);
    camera.lookAt(this.target);
    // Em telas estreitas (celular em pé), abre o FOV vertical para manter o
    // enquadramento horizontal planejado para 16:9.
    const aspect = camera.aspect;
    let fov = cam.fov;
    if (aspect < 1.6) {
      const hf = 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * 1.6);
      const needed = (2 * Math.atan(Math.tan(hf / 2) / aspect) * 180) / Math.PI;
      fov = Math.min(cam.fov + (needed - cam.fov) * 0.72, 78);
    }
    camera.fov = fov;
    camera.updateProjectionMatrix();

    // ---- carro ----
    this.car.rotation.y = carRotation(p);
    const spin = wheelSpin(p);
    this.wheels.forEach((w) => (w.rotation.x = spin));

    // ---- luzes ----
    const L = stage.lights;
    this.renderer.toneMappingExposure = LIGHT.exposure(p);
    this.scene.environmentIntensity = LIGHT.env(p);
    L.redFront.intensity = LIGHT.redFront(p);
    L.key.intensity = LIGHT.key(p);
    L.rimL.intensity = L.rimR.intensity = LIGHT.rim(p);
    L.hemi.intensity = LIGHT.hemi(p);
    mats.headlight.color.setRGB(1, 0.96, 0.92).multiplyScalar(LIGHT.headlights(p));
    mats.redLight.color.setRGB(1, 0.04, 0.08).multiplyScalar(LIGHT.tail(p));
    mats.accent.color.setRGB(1, 0.04, 0.08).multiplyScalar(LIGHT.accent(p));
    stage.ringMat.color.setRGB(1, 0.05, 0.1).multiplyScalar(LIGHT.ring(p));
    stage.ringMat.opacity = Math.min(1, LIGHT.ring(p));
    stage.poolMat.opacity = LIGHT.pool(p);
    stage.glowMat.opacity = LIGHT.glow(p);
    stage.beamMat.uniforms.uOpacity.value = LIGHT.beam(p);
    stage.dustMat.uniforms.uOpacity.value = LIGHT.dust(p);
    stage.dust.rotation.y = p * 0.9; // poeira deriva SÓ com o scroll
    stage.dust.position.y = -p * 0.8;
    this.bloom.strength = LIGHT.bloom(p);

    // brilho de fundo: sempre do lado oposto à câmera, atrás do carro
    this._dir.subVectors(this.target, camera.position).setY(0).normalize();
    stage.glow.position.copy(this.target).addScaledVector(this._dir, 16).setY(2.2);

    // ---- rótulos 3D → posição na tela ----
    if (this.onFrame) {
      this.car.updateMatrixWorld();
      const out = {};
      for (const [k, v] of Object.entries(this.hotspots)) {
        this._v.copy(v).applyMatrix4(this.car.matrixWorld).project(camera);
        out[k] = {
          x: (this._v.x * 0.5 + 0.5) * this.w,
          y: (-this._v.y * 0.5 + 0.5) * this.h,
          front: this._v.z < 1,
        };
      }
      this.onFrame(p, out);
    }
  }

  dispose() {
    this.renderer.dispose();
    this.composer.dispose?.();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach((m) => m.dispose());
    });
  }
}
