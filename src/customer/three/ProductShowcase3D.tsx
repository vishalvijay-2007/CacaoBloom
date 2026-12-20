import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ChocolateType } from '../../shared/types.ts';
import { createChocolateMaterials, type ChocolateMaterialLibrary } from './materials.ts';
import { buildProductBite } from './sculptures.ts';
import {
  detectSoftwareWebGL,
  disposeObjectTree,
  isWebGLAvailable,
  scheduleAfterDraw,
} from './webglUtils.ts';

interface ProductShowcase3DProps {
  visualKey: string;
  chocolateType: ChocolateType;
  className?: string;
}

export default function ProductShowcase3D({
  visualKey,
  chocolateType,
  className = '',
}: ProductShowcase3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const modelStateRef = useRef<{
    scene?: THREE.Scene;
    holder?: THREE.Group;
    mats?: ChocolateMaterialLibrary;
    requestRender?: () => void;
    activeKey?: string;
    activeCoat?: 'dark' | 'white';
  }>({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      setUnavailable(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    let width = container.clientWidth || 560;
    let height = container.clientHeight || 420;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.3, 4.3);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Warm/cool studio rig
    scene.add(new THREE.HemisphereLight(0xfcf6ec, 0x3b2418, 0.88));
    const key = new THREE.DirectionalLight(0xffe6c4, 2.4);
    key.position.set(3.5, 4.8, 4.2);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xd9b36c, 1.5);
    rim.position.set(-4, 2.4, -3.2);
    scene.add(rim);

    // Subtle soft radial contact shadow disc
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(128, 128, 10, 128, 128, 118);
    grad.addColorStop(0, 'rgba(20, 10, 6, 0.55)');
    grad.addColorStop(0.55, 'rgba(20, 10, 6, 0.22)');
    grad.addColorStop(1, 'rgba(20, 10, 6, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.25;
    scene.add(shadowPlane);

    // Champagne gold tasting plinth ring beneath floating bite
    const mats = createChocolateMaterials(renderer.capabilities.getMaxAnisotropy());
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.015, 12, 64),
      mats.champagneGold
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.22;
    scene.add(ring);

    const holder = new THREE.Group();
    scene.add(holder);

    const initialCoat: 'dark' | 'white' = chocolateType === 'White Chocolate' ? 'white' : 'dark';
    const initialModel = buildProductBite(visualKey, mats, initialCoat);
    holder.add(initialModel);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 6.8;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 1.4;
    controls.target.set(0, -0.05, 0);
    controls.update();

    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let rafId = 0;
    const timers: number[] = [];

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, done, (id) => timers.push(id));
        } else {
          done();
        }
      });
    };

    // Keep smooth auto-rotate on real GPUs, strict on-demand on software GL
    let autoRaf = 0;
    const autoLoop = () => {
      if (disposed) return;
      if (!isSoftwareGl) {
        controls.update();
        renderer.render(scene, camera);
        autoRaf = requestAnimationFrame(autoLoop);
      }
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });

    const onResize = () => {
      if (!container) return;
      width = container.clientWidth || 560;
      height = container.clientHeight || 420;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    modelStateRef.current = {
      scene,
      holder,
      mats,
      requestRender,
      activeKey: visualKey,
      activeCoat: initialCoat,
    };

    requestRender();
    if (!isSoftwareGl) {
      autoRaf = requestAnimationFrame(autoLoop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(autoRaf);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeObjectTree(holder);
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      ring.geometry.dispose();
      mats.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap sculpted fruit or Dark/White coating cleanly without tearing down WebGL context
  useEffect(() => {
    const state = modelStateRef.current;
    if (!state.holder || !state.mats || !state.requestRender) return;
    const nextCoat: 'dark' | 'white' = chocolateType === 'White Chocolate' ? 'white' : 'dark';
    if (state.activeKey === visualKey && state.activeCoat === nextCoat) return;

    while (state.holder.children.length > 0) {
      const child = state.holder.children[0];
      state.holder.remove(child);
      disposeObjectTree(child);
    }
    state.holder.add(buildProductBite(visualKey, state.mats, nextCoat));
    state.activeKey = visualKey;
    state.activeCoat = nextCoat;
    state.requestRender();
  }, [visualKey, chocolateType]);

  if (unavailable) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#1B100B] px-6 text-center text-sm text-[#E6DCCB]">
        Interactive 3D preview is unavailable on this browser. Switch to Studio Photo to inspect this creation.
      </div>
    );
  }

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-gradient-to-b from-[#23140D] via-[#1B100B] to-[#120A06] ${className}`}
    >
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute right-4 bottom-3 left-4 flex items-center justify-between text-[11px] tracking-[0.14em] text-[#E6DCCB]/75 uppercase">
        <span>Drag to rotate 360°</span>
        <span>{chocolateType === 'White Chocolate' ? 'Ivory White Coat' : 'Rich Dark Coat'}</span>
      </div>
    </div>
  );
}
