import * as THREE from 'three';

export interface ChocolateMaterialLibrary {
  darkTempered: THREE.MeshPhysicalMaterial;
  darkMolten: THREE.MeshPhysicalMaterial;
  darkMatteCocoa: THREE.MeshStandardMaterial;
  whiteTempered: THREE.MeshPhysicalMaterial;
  whiteMolten: THREE.MeshPhysicalMaterial;
  champagneGold: THREE.MeshPhysicalMaterial;
  strawberryFlesh: THREE.MeshPhysicalMaterial;
  leafGreen: THREE.MeshStandardMaterial;
  stemWood: THREE.MeshStandardMaterial;
  grapeBerry: THREE.MeshPhysicalMaterial;
  orangeRind: THREE.MeshStandardMaterial;
  orangeFace: THREE.MeshStandardMaterial;
  bananaFlesh: THREE.MeshStandardMaterial;
  appleSkin: THREE.MeshPhysicalMaterial;
  appleFlesh: THREE.MeshStandardMaterial;
  pomegranateShell: THREE.MeshPhysicalMaterial;
  pomegranateAril: THREE.MeshPhysicalMaterial;
  roastedNut: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function makeSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createCocoaGrainBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rand = makeSeededRandom(42);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    const v = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle tempered swirl lines
  ctx.strokeStyle = 'rgba(155, 155, 155, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const y0 = (i / 16) * size;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(size * 0.3, y0 + 14, size * 0.7, y0 - 14, size, y0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createStrawberryTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#9E1118');
  grad.addColorStop(0.55, '#C81D25');
  grad.addColorStop(0.88, '#DF382D');
  grad.addColorStop(1, '#F1B4A0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  const rows = 14;
  const cols = 18;
  for (let r = 1; r < rows; r++) {
    const y = (r / rows) * size;
    const offset = r % 2 === 0 ? 0 : 0.5;
    for (let c = 0; c < cols; c++) {
      const x = ((c + offset) / cols) * size;
      // Subtle recessed pit in bump map
      const bGrad = bctx.createRadialGradient(x, y, 0.5, x, y, 7);
      bGrad.addColorStop(0, '#383838');
      bGrad.addColorStop(0.5, '#686868');
      bGrad.addColorStop(1, '#909090');
      bctx.fillStyle = bGrad;
      bctx.beginPath();
      bctx.ellipse(x, y, 5, 7, 0, 0, Math.PI * 2);
      bctx.fill();

      // Golden achene seed
      ctx.fillStyle = '#E8BE67';
      ctx.beginPath();
      ctx.ellipse(x, y, 2.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = Math.min(8, maxAnisotropy);
  return { map, bumpMap };
}

function createOrangeSliceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#E47218';
  ctx.fillRect(0, 0, size, size);

  // White pith ring
  ctx.fillStyle = '#FAF2DE';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Juicy segments
  const segments = 10;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2 + 0.045;
    const a1 = ((i + 1) / segments) * Math.PI * 2 - 0.045;
    const segGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.4);
    segGrad.addColorStop(0, '#FFA834');
    segGrad.addColorStop(0.65, '#F07F13');
    segGrad.addColorStop(1, '#CE5C0A');
    ctx.fillStyle = segGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, size * 0.4, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Soft pith core
  ctx.fillStyle = '#F7EED4';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.055, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createBananaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
  grad.addColorStop(0, '#E9CE83');
  grad.addColorStop(0.35, '#F8E7B2');
  grad.addColorStop(0.92, '#F2DC9B');
  grad.addColorStop(1, '#DBC177');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle 3-lobed core characteristic of banana cross-section
  ctx.strokeStyle = 'rgba(182, 138, 62, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.stroke();
  }
  const rand = makeSeededRandom(11);
  ctx.fillStyle = 'rgba(120, 82, 32, 0.3)';
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const r = 10 + rand() * 32;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createChocolateMaterials(maxAnisotropy: number): ChocolateMaterialLibrary {
  const cocoaBump = createCocoaGrainBumpTexture(maxAnisotropy);
  const berry = createStrawberryTextures(maxAnisotropy);
  const orangeFaceMap = createOrangeSliceTexture(maxAnisotropy);
  const bananaMap = createBananaTexture(maxAnisotropy);
  const textures: THREE.Texture[] = [cocoaBump, berry.map, berry.bumpMap, orangeFaceMap, bananaMap];

  const darkTempered = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2B160D'),
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    reflectivity: 0.72,
    bumpMap: cocoaBump,
    bumpScale: 0.012,
  });

  const darkMolten = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#211009'),
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    sheen: 0.25,
    sheenColor: new THREE.Color('#6F4228'),
    sheenRoughness: 0.35,
  });

  const darkMatteCocoa = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3B2114'),
    roughness: 0.86,
    metalness: 0.0,
    bumpMap: cocoaBump,
    bumpScale: 0.035,
  });

  const whiteTempered = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F3E6CE'),
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
    bumpMap: cocoaBump,
    bumpScale: 0.008,
  });

  const whiteMolten = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FAF0DD'),
    roughness: 0.1,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    reflectivity: 0.9,
  });

  const champagneGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D5B170'),
    roughness: 0.22,
    metalness: 0.94,
    clearcoat: 0.4,
    clearcoatRoughness: 0.18,
    anisotropy: 0.7,
  });

  const strawberryFlesh = new THREE.MeshPhysicalMaterial({
    map: berry.map,
    bumpMap: berry.bumpMap,
    bumpScale: 0.035,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.32,
  });

  const leafGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2E6630'),
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const stemWood = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4B331E'),
    roughness: 0.88,
    metalness: 0.0,
  });

  const grapeBerry = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#4E1E4A'),
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
    sheen: 0.35,
    sheenColor: new THREE.Color('#A27CA0'),
    sheenRoughness: 0.6,
  });

  const orangeRind = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E36D10'),
    roughness: 0.62,
    metalness: 0.0,
    bumpMap: cocoaBump,
    bumpScale: 0.025,
  });

  const orangeFace = new THREE.MeshStandardMaterial({
    map: orangeFaceMap,
    roughness: 0.22,
    metalness: 0.0,
  });

  const bananaFlesh = new THREE.MeshStandardMaterial({
    map: bananaMap,
    roughness: 0.68,
    metalness: 0.0,
  });

  const appleSkin = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A82428'),
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });

  const appleFlesh = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F3E6C6'),
    roughness: 0.65,
    metalness: 0.0,
  });

  const pomegranateShell = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#7C1427'),
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });

  const pomegranateAril = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B81632'),
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: new THREE.Color('#3C050F'),
    emissiveIntensity: 0.28,
  });

  const roastedNut = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8F5A2E'),
    roughness: 0.72,
    metalness: 0.0,
    bumpMap: cocoaBump,
    bumpScale: 0.03,
  });

  const allMaterials: THREE.Material[] = [
    darkTempered,
    darkMolten,
    darkMatteCocoa,
    whiteTempered,
    whiteMolten,
    champagneGold,
    strawberryFlesh,
    leafGreen,
    stemWood,
    grapeBerry,
    orangeRind,
    orangeFace,
    bananaFlesh,
    appleSkin,
    appleFlesh,
    pomegranateShell,
    pomegranateAril,
    roastedNut,
  ];

  return {
    darkTempered,
    darkMolten,
    darkMatteCocoa,
    whiteTempered,
    whiteMolten,
    champagneGold,
    strawberryFlesh,
    leafGreen,
    stemWood,
    grapeBerry,
    orangeRind,
    orangeFace,
    bananaFlesh,
    appleSkin,
    appleFlesh,
    pomegranateShell,
    pomegranateAril,
    roastedNut,
    textures,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
