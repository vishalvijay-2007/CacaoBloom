import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createChocolateMaterials } from './materials.ts';
import {
  buildChocolateCube,
  buildChocoGrapeCluster,
  buildDippedBananaCoin,
  buildDippedOrangeSlice,
  buildDippedStrawberry,
  buildGoldParticles,
  buildHeroChocolateSculpture,
} from './sculptures.ts';
import {
  detectSoftwareWebGL,
  disposeObjectTree,
  isWebGLAvailable,
  prefersReducedMotion,
  scheduleAfterDraw,
} from './webglUtils.ts';

interface HeroScene3DProps {
  className?: string;
}

// Pre-allocated math helpers outside render loop (zero per-frame GC)
const _dummy = new THREE.Object3D();

export default function HeroScene3D({ className = '' }: HeroScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      setFallbackMode(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion = prefersReducedMotion();

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || 640;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x140a06, 0.055);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    camera.position.set(0, 0.15, width < 768 ? 9.8 : 7.8);

    // Studio environment map via RoomEnvironment on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm/cool 3-point luxury lighting rig
    const hemi = new THREE.HemisphereLight(0xf6efe6, 0x2b170e, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffdfb4, 2.55);
    keyLight.position.set(4.5, 6.2, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8b473, 1.85);
    rimLight.position.set(-4.8, 3.2, -3.5);
    scene.add(rimLight);

    const fillAccent = new THREE.DirectionalLight(0xcab6a2, 0.85);
    fillAccent.position.set(-3.5, -2.5, 4.0);
    scene.add(fillAccent);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffebd0, 3.2, 3.6, 1.8);
      softbox.position.set(2.8, 2.4, 3.6);
      softbox.lookAt(0.6, 0, 0);
      scene.add(softbox);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const mats = createChocolateMaterials(maxAniso);

    // Master stage shifted slightly right on wide screens so left copy stays crisp
    const stage = new THREE.Group();
    const targetStageX = () => (width >= 1024 ? 1.55 : width >= 768 ? 1.0 : 0.0);
    const targetStageY = () => (width >= 768 ? 0.0 : 0.35);
    stage.position.set(targetStageX(), targetStageY(), 0);
    stage.scale.setScalar(width >= 1024 ? 1.02 : width >= 768 ? 0.88 : 0.72);
    scene.add(stage);

    // Hero chocolate bar monolith centerpiece
    const heroBar = buildHeroChocolateSculpture(mats);
    heroBar.rotation.set(0.14, -0.32, 0.16);
    stage.add(heroBar);

    // Orbiting sculpted fruits & chocolate cubes
    interface OrbitItem {
      obj: THREE.Group;
      basePos: [number, number, number];
      bobAmp: number;
      bobSpeed: number;
      rotSpeed: [number, number, number];
      phase: number;
    }

    const orbitItems: OrbitItem[] = [
      {
        obj: buildDippedStrawberry(mats, 'dark', 0.92),
        basePos: [-1.85, 0.98, 0.78],
        bobAmp: 0.14,
        bobSpeed: 1.05,
        rotSpeed: [0.16, 0.28, 0.08],
        phase: 0.2,
      },
      {
        obj: buildDippedStrawberry(mats, 'white', 0.78),
        basePos: [1.92, -0.82, 0.65],
        bobAmp: 0.12,
        bobSpeed: 0.92,
        rotSpeed: [-0.14, -0.25, 0.1],
        phase: 1.6,
      },
      {
        obj: buildChocoGrapeCluster(mats, 'dark', 0.78),
        basePos: [1.95, 1.08, -0.25],
        bobAmp: 0.16,
        bobSpeed: 0.84,
        rotSpeed: [0.06, 0.22, -0.05],
        phase: 2.8,
      },
      {
        obj: buildDippedOrangeSlice(mats, 'dark', 0.95),
        basePos: [-1.92, -0.92, 0.35],
        bobAmp: 0.13,
        bobSpeed: 0.98,
        rotSpeed: [0.12, -0.26, 0.18],
        phase: 3.9,
      },
      {
        obj: buildDippedBananaCoin(mats, 'white', 0.88),
        basePos: [0.55, 1.85, -0.45],
        bobAmp: 0.11,
        bobSpeed: 1.15,
        rotSpeed: [0.22, 0.2, 0.14],
        phase: 0.9,
      },
      {
        obj: buildChocolateCube(mats, false, 0.95),
        basePos: [-0.95, 1.72, -0.5],
        bobAmp: 0.15,
        bobSpeed: 0.78,
        rotSpeed: [0.24, 0.34, 0.12],
        phase: 4.5,
      },
      {
        obj: buildChocolateCube(mats, true, 0.84),
        basePos: [-0.82, -1.78, 0.22],
        bobAmp: 0.13,
        bobSpeed: 0.88,
        rotSpeed: [-0.26, 0.3, -0.15],
        phase: 5.2,
      },
      {
        obj: buildChocolateCube(mats, false, 0.76),
        basePos: [1.45, -1.55, -0.68],
        bobAmp: 0.12,
        bobSpeed: 1.0,
        rotSpeed: [0.2, -0.28, 0.16],
        phase: 2.1,
      },
    ];

    for (const item of orbitItems) {
      item.obj.position.set(item.basePos[0], item.basePos[1], item.basePos[2]);
      stage.add(item.obj);
    }

    // Instanced champagne gold leaf motes
    const { mesh: goldMesh, data: goldData } = buildGoldParticles(mats, 140);
    scene.add(goldMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mouse parallax state
    let targetMouseX = 0;
    let targetMouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetMouseX = THREE.MathUtils.clamp(nx, -1, 1);
      targetMouseY = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || 640;
      camera.aspect = width / height;
      camera.position.z = width < 768 ? 9.8 : 7.8;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      stage.position.x = targetStageX();
      stage.position.y = targetStageY();
      stage.scale.setScalar(width >= 1024 ? 1.02 : width >= 768 ? 0.88 : 0.72);
      if (reducedMotion) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', onResize);

    // Pause when scrolled far offscreen for battery/GPU friendliness
    let isVisible = true;
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
            },
            { threshold: 0.02 }
          )
        : null;
    if (observer) observer.observe(container);

    let rafId = 0;
    const timers: number[] = [];
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsedTotal = 0;

    const registerTimer = (id: number) => {
      timers.push(id);
    };

    const updateScene = (t: number, dt: number) => {
      curMouseX = THREE.MathUtils.damp(curMouseX, targetMouseX, 3.2, dt);
      curMouseY = THREE.MathUtils.damp(curMouseY, targetMouseY, 3.2, dt);

      camera.position.x = curMouseX * 0.55;
      camera.position.y = 0.15 - curMouseY * 0.35;
      camera.lookAt(width >= 1024 ? 0.55 : 0, 0, 0);

      heroBar.rotation.y = -0.32 + Math.sin(t * 0.32) * 0.28 + curMouseX * 0.18;
      heroBar.rotation.x = 0.14 + Math.cos(t * 0.24) * 0.08 + curMouseY * 0.08;
      heroBar.position.y = Math.sin(t * 0.6) * 0.12;

      for (let i = 0; i < orbitItems.length; i++) {
        const item = orbitItems[i];
        item.obj.position.y =
          item.basePos[1] + Math.sin(t * item.bobSpeed + item.phase) * item.bobAmp;
        item.obj.rotation.x += item.rotSpeed[0] * dt;
        item.obj.rotation.y += item.rotSpeed[1] * dt;
        item.obj.rotation.z += item.rotSpeed[2] * dt;
      }

      for (let i = 0; i < goldData.length; i++) {
        const p = goldData[i];
        const a = p.angle + t * p.speed;
        const py = p.y + Math.sin(t * 0.5 + p.phase) * 0.32;
        _dummy.position.set(
          Math.cos(a) * p.radius + (width >= 1024 ? 0.7 : 0),
          py,
          Math.sin(a) * p.radius - 1.1
        );
        _dummy.rotation.set(t * 0.4 + p.phase, t * 0.55 + p.phase, 0);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        goldMesh.setMatrixAt(i, _dummy.matrix);
      }
      goldMesh.instanceMatrix.needsUpdate = true;
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      if (isVisible) {
        elapsedTotal += dt;
        updateScene(elapsedTotal, dt);
        renderer.render(scene, camera);
      }
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, registerTimer);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Initial render
    updateScene(0, 0.016);
    renderer.render(scene, camera);

    if (!reducedMotion) {
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, registerTimer);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (observer) observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeObjectTree(stage);
      goldMesh.geometry.dispose();
      mats.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackMode) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
