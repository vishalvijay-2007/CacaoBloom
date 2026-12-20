import * as THREE from 'three';
import type { ChocolateMaterialLibrary } from './materials.ts';

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Multi-part artisanal chocolate bar monolith centerpiece (primary slab,
 * raised bevel pips, recessed matte cocoa channels, gold leaf band, and
 * flowing molten chocolate spiral ribbon).
 */
export function buildHeroChocolateSculpture(mats: ChocolateMaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hero-chocolate-sculpture';

  // Primary bar slab
  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.55, 2.35, 0.14), {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 12,
  });
  baseGeo.center();
  const baseMesh = new THREE.Mesh(baseGeo, mats.darkTempered);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Subtle matte cocoa seam frame inside slab front
  const recessGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.38, 2.18, 0.08), {
    depth: 0.04,
    bevelEnabled: false,
  });
  recessGeo.center();
  const recess = new THREE.Mesh(recessGeo, mats.darkMatteCocoa);
  recess.position.z = 0.16;
  group.add(recess);

  // 2x3 raised beveled chocolate squares (artisan crown facets)
  const pipGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.56, 0.61, 0.07), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  pipGeo.center();
  const pipCols = [-0.34, 0.34];
  const pipRows = [-0.71, 0, 0.71];
  for (let r = 0; r < pipRows.length; r++) {
    for (let c = 0; c < pipCols.length; c++) {
      const pipMat = r === 1 && c === 1 ? mats.darkMolten : mats.darkTempered;
      const pip = new THREE.Mesh(pipGeo, pipMat);
      pip.position.set(pipCols[c], pipRows[r], 0.22);
      pip.castShadow = true;
      pip.receiveShadow = true;
      group.add(pip);

      // Tiny embossed inner crown bevel
      if (r === 1 && c === 0) {
        const emblemGeo = new THREE.TorusGeometry(0.12, 0.02, 12, 28);
        const emblem = new THREE.Mesh(emblemGeo, mats.champagneGold);
        emblem.position.set(pipCols[c], pipRows[r], 0.345);
        group.add(emblem);
      }
    }
  }

  // Subtle champagne gold foil corner wrap along lower corner
  const foilGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.59, 0.42, 0.05), {
    depth: 0.31,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  foilGeo.center();
  const foil = new THREE.Mesh(foilGeo, mats.champagneGold);
  foil.position.set(0, -0.78, 0.0);
  foil.castShadow = true;
  group.add(foil);

  // Flowing molten chocolate ribbon sweeping diagonally around the monolith
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 1.35, 0.55),
    new THREE.Vector3(-0.75, 0.9, 0.82),
    new THREE.Vector3(0.45, 0.38, 0.78),
    new THREE.Vector3(1.18, -0.18, 0.15),
    new THREE.Vector3(0.68, -0.78, -0.68),
    new THREE.Vector3(-0.85, -1.05, -0.52),
    new THREE.Vector3(-1.22, -0.32, 0.38),
    new THREE.Vector3(-0.55, 0.55, 0.92),
    new THREE.Vector3(0.65, 1.15, 0.42),
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 96, 0.095, 16, false);
  const ribbon = new THREE.Mesh(ribbonGeo, mats.darkMolten);
  ribbon.castShadow = true;
  group.add(ribbon);

  // White chocolate delicate drizzle ribbon offsetting the dark wave
  const drizzleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.25, 1.05, 0.52),
    new THREE.Vector3(0.48, 0.68, 0.76),
    new THREE.Vector3(-0.42, 0.12, 0.88),
    new THREE.Vector3(-1.12, -0.45, 0.25),
    new THREE.Vector3(-0.35, -1.12, -0.58),
    new THREE.Vector3(0.95, -0.68, -0.48),
    new THREE.Vector3(1.18, 0.18, 0.36),
  ]);
  const drizzleGeo = new THREE.TubeGeometry(drizzleCurve, 80, 0.042, 12, false);
  const drizzle = new THREE.Mesh(drizzleGeo, mats.whiteMolten);
  group.add(drizzle);

  // Glossy suspended droplet pearls
  const dropGeo = new THREE.SphereGeometry(0.11, 20, 20);
  const drops = [
    { pos: [1.18, 0.92, 0.68], s: [0.95, 1.25, 0.95], white: false },
    { pos: [-1.15, -0.82, 0.55], s: [0.85, 1.15, 0.85], white: true },
    { pos: [0.78, -1.25, 0.42], s: [0.75, 1.05, 0.75], white: false },
    { pos: [-0.95, 1.28, -0.25], s: [0.7, 0.95, 0.7], white: true },
  ];
  for (const d of drops) {
    const m = new THREE.Mesh(dropGeo, d.white ? mats.whiteMolten : mats.darkMolten);
    m.position.set(d.pos[0], d.pos[1], d.pos[2]);
    m.scale.set(d.s[0], d.s[1], d.s[2]);
    group.add(m);
  }

  return group;
}

/**
 * Artisanal beveled chocolate cube (with optional matte cocoa top recess & gold fleck).
 */
export function buildChocolateCube(
  mats: ChocolateMaterialLibrary,
  isWhite = false,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.46, 0.46, 0.06), {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 3,
  });
  baseGeo.center();
  const cube = new THREE.Mesh(baseGeo, isWhite ? mats.whiteTempered : mats.darkTempered);
  cube.castShadow = true;
  g.add(cube);

  const capGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.32, 0.32, 0.04), {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  capGeo.center();
  const cap = new THREE.Mesh(capGeo, isWhite ? mats.whiteMolten : mats.darkMatteCocoa);
  cap.position.z = 0.19;
  g.add(cap);

  // Subtle gold leaf speck
  const fleckGeo = new THREE.BoxGeometry(0.08, 0.05, 0.015);
  const fleck = new THREE.Mesh(fleckGeo, mats.champagneGold);
  fleck.position.set(0.08, 0.07, 0.225);
  fleck.rotation.z = 0.4;
  g.add(fleck);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Realistic multi-part strawberry dipped halfway in glossy dark or white chocolate.
 */
export function buildDippedStrawberry(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'dipped-strawberry';

  const bodyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.58),
    new THREE.Vector2(0.11, -0.52),
    new THREE.Vector2(0.24, -0.34),
    new THREE.Vector2(0.38, -0.06),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.34, 0.36),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.0, 0.45),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 32);
  const body = new THREE.Mesh(bodyGeo, mats.strawberryFlesh);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Glossy dipped chocolate sleeve hugging lower 58% of berry
  const coatPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.6),
    new THREE.Vector2(0.125, -0.535),
    new THREE.Vector2(0.26, -0.35),
    new THREE.Vector2(0.402, -0.06),
    new THREE.Vector2(0.432, 0.08),
    new THREE.Vector2(0.408, 0.1),
  ];
  const coatGeo = new THREE.LatheGeometry(coatPts, 32);
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;
  const drizzleMat = coat === 'white' ? mats.darkMolten : mats.whiteMolten;
  const coatMesh = new THREE.Mesh(coatGeo, coatMat);
  coatMesh.castShadow = true;
  coatMesh.name = 'chocolate-coat';
  coatMesh.userData.role = 'coat';
  g.add(coatMesh);

  // Sculpted contrasting drizzle collar
  const drizzlePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 1.4 - 0.7;
    const wave = Math.sin(i * 1.8) * 0.08 - 0.22;
    const r = 0.36 - Math.max(0, -wave - 0.15) * 0.55;
    drizzlePts.push(new THREE.Vector3(Math.cos(a) * r, wave, Math.sin(a) * r));
  }
  const drizzleGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(drizzlePts), 40, 0.018, 8, false);
  const drizzleMesh = new THREE.Mesh(drizzleGeo, drizzleMat);
  drizzleMesh.userData.role = 'drizzle';
  g.add(drizzleMesh);

  // Leaf calyx crown (7 curved leaves)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.09, 0.14, 0, 0.34);
  leafShape.quadraticCurveTo(-0.09, 0.14, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.012,
    bevelEnabled: false,
  });
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(leafGeo, mats.leafGreen);
    const angle = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.05, 0.44, Math.sin(angle) * 0.05);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -angle + Math.PI / 2;
    leaf.rotation.x = Math.PI * 0.43 + (i % 2) * 0.08;
    g.add(leaf);
  }

  // Curved stem
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.44, 0),
    new THREE.Vector3(0.03, 0.58, 0.02),
    new THREE.Vector3(0.09, 0.72, -0.02),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 12, 0.024, 8, false);
  const stem = new THREE.Mesh(stemGeo, mats.stemWood);
  g.add(stem);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Glossy grape cluster partially dipped in tempered chocolate.
 */
export function buildChocoGrapeCluster(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const berryGeo = new THREE.SphereGeometry(0.16, 18, 18);
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;

  const positions: Array<[number, number, number, boolean]> = [
    [0, 0.34, 0, false],
    [-0.2, 0.2, 0.06, false],
    [0.2, 0.2, -0.06, false],
    [0, 0.16, 0.19, false],
    [-0.14, 0.02, -0.15, true],
    [0.18, 0.0, 0.14, true],
    [-0.19, -0.04, 0.1, true],
    [0.02, -0.12, -0.02, true],
    [0.16, -0.18, -0.12, true],
    [-0.08, -0.26, 0.08, true],
    [0.0, -0.4, 0.0, true],
  ];
  for (const [x, y, z, dipped] of positions) {
    const m = new THREE.Mesh(berryGeo, dipped ? coatMat : mats.grapeBerry);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (dipped) m.userData.role = 'coat';
    g.add(m);
  }

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.44, 0),
    new THREE.Vector3(0.05, 0.62, 0.04),
    new THREE.Vector3(0.14, 0.72, -0.02),
  ]);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 10, 0.022, 8, false),
    mats.stemWood
  );
  g.add(stem);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Crisp orange citrus slice wheel dipped partially in glossy chocolate.
 */
export function buildDippedOrangeSlice(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 36);
  const wheel = new THREE.Mesh(wheelGeo, [mats.orangeRind, mats.orangeFace, mats.orangeFace]);
  wheel.rotation.x = Math.PI / 2;
  wheel.castShadow = true;
  g.add(wheel);

  // Dipped lower chocolate cap hugging half the citrus wheel
  const capShape = new THREE.Shape();
  capShape.absarc(0, 0, 0.515, Math.PI * 1.02, Math.PI * 1.98, false);
  capShape.bezierCurveTo(0.28, -0.08, -0.22, 0.08, -0.515, -0.03);
  const capGeo = new THREE.ExtrudeGeometry(capShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 24,
  });
  capGeo.center();
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;
  const cap = new THREE.Mesh(capGeo, coatMat);
  cap.position.y = -0.25;
  cap.castShadow = true;
  cap.userData.role = 'coat';
  g.add(cap);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Gourmet chocolate-dipped banana coin with champagne gold leaf accent.
 */
export function buildDippedBananaCoin(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const discGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.24, 32);
  const disc = new THREE.Mesh(discGeo, [mats.bananaFlesh, mats.bananaFlesh, mats.bananaFlesh]);
  disc.castShadow = true;
  g.add(disc);

  const dipGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.28, 32, 1, false, 0, Math.PI * 1.08);
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;
  const dip = new THREE.Mesh(dipGeo, coatMat);
  dip.position.y = 0.01;
  dip.castShadow = true;
  dip.userData.role = 'coat';
  g.add(dip);

  const fleck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.07), mats.champagneGold);
  fleck.position.set(0.15, 0.16, 0.08);
  fleck.rotation.y = 0.5;
  g.add(fleck);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Crisp dipped apple wedge for PDP 3D preview.
 */
export function buildDippedAppleWedge(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.45);
  shape.quadraticCurveTo(0.48, -0.25, 0.44, 0.28);
  shape.quadraticCurveTo(0.18, 0.46, 0.0, 0.34);
  shape.quadraticCurveTo(-0.18, 0.46, -0.44, 0.28);
  shape.quadraticCurveTo(-0.48, -0.25, 0, -0.45);
  const fleshGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  fleshGeo.center();
  const wedge = new THREE.Mesh(fleshGeo, [mats.appleFlesh, mats.appleSkin]);
  wedge.castShadow = true;
  g.add(wedge);

  const coatShape = new THREE.Shape();
  coatShape.moveTo(-0.46, -0.02);
  coatShape.bezierCurveTo(-0.18, 0.08, 0.15, -0.1, 0.46, 0.04);
  coatShape.quadraticCurveTo(0.32, -0.32, 0, -0.47);
  coatShape.quadraticCurveTo(-0.32, -0.32, -0.46, -0.02);
  const coatGeo = new THREE.ExtrudeGeometry(coatShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  coatGeo.center();
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;
  const coatMesh = new THREE.Mesh(coatGeo, coatMat);
  coatMesh.position.y = -0.2;
  coatMesh.userData.role = 'coat';
  g.add(coatMesh);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Jewel-like pomegranate aril cluster encased in a chocolate tasting shell.
 */
export function buildPomegranateCluster(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const cupPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.36),
    new THREE.Vector2(0.28, -0.34),
    new THREE.Vector2(0.46, -0.16),
    new THREE.Vector2(0.5, 0.06),
    new THREE.Vector2(0.44, 0.08),
    new THREE.Vector2(0.38, -0.14),
    new THREE.Vector2(0.0, -0.22),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPts, 32);
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;
  const cup = new THREE.Mesh(cupGeo, coatMat);
  cup.castShadow = true;
  cup.userData.role = 'coat';
  g.add(cup);

  const arilGeo = new THREE.IcosahedronGeometry(0.11, 1);
  const offsets: Array<[number, number, number]> = [
    [0, 0.06, 0],
    [0.18, 0.02, 0.1],
    [-0.18, 0.04, 0.08],
    [0.06, 0.02, -0.2],
    [-0.12, 0.04, -0.14],
    [0.26, -0.02, -0.06],
    [-0.24, -0.01, -0.05],
    [0.08, 0.14, 0.06],
    [-0.08, 0.14, -0.02],
  ];
  for (const [x, y, z] of offsets) {
    const aril = new THREE.Mesh(arilGeo, mats.pomegranateAril);
    aril.position.set(x, y, z);
    aril.scale.set(1, 0.9, 1.15);
    g.add(aril);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Artisanal roasted almond & hazelnut bark cluster in glossy chocolate.
 */
export function buildNuttyCluster(
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white' = 'dark',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.86, 0.72, 0.24), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  baseGeo.center();
  const coatMat = coat === 'white' ? mats.whiteMolten : mats.darkMolten;
  const base = new THREE.Mesh(baseGeo, coatMat);
  base.rotation.x = Math.PI / 2;
  base.castShadow = true;
  base.userData.role = 'coat';
  g.add(base);

  const almondGeo = new THREE.SphereGeometry(0.14, 16, 16);
  const nuts: Array<[number, number, number, number, number]> = [
    [-0.18, 0.14, 0.08, 0.4, 1.4],
    [0.2, 0.16, -0.04, -0.5, 1.35],
    [0.02, 0.18, 0.18, 0.2, 1.2],
    [-0.1, 0.16, -0.18, 0.9, 1.25],
    [0.24, 0.14, 0.15, -0.2, 1.1],
  ];
  for (const [x, y, z, rz, sy] of nuts) {
    const nut = new THREE.Mesh(almondGeo, mats.roastedNut);
    nut.position.set(x, y, z);
    nut.scale.set(0.82, 0.72, sy);
    nut.rotation.y = rz;
    nut.castShadow = true;
    g.add(nut);
  }

  const gold = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 0.07), mats.champagneGold);
  gold.position.set(0.05, 0.21, 0.0);
  gold.rotation.y = 0.6;
  g.add(gold);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Selects the matching 3D sculpted bite for a given product visual key.
 */
export function buildProductBite(
  visualKey: string,
  mats: ChocolateMaterialLibrary,
  coat: 'dark' | 'white'
): THREE.Group {
  switch (visualKey) {
    case 'strawberry':
      return buildDippedStrawberry(mats, coat, 1.65);
    case 'grapes':
      return buildChocoGrapeCluster(mats, coat, 1.65);
    case 'orange':
      return buildDippedOrangeSlice(mats, coat, 1.85);
    case 'banana':
      return buildDippedBananaCoin(mats, coat, 1.75);
    case 'apple':
      return buildDippedAppleWedge(mats, coat, 1.8);
    case 'pomegranate':
      return buildPomegranateCluster(mats, coat, 1.8);
    case 'nutty':
      return buildNuttyCluster(mats, coat, 1.75);
    default:
      return buildChocolateCube(mats, coat === 'white', 2.2);
  }
}

/**
 * Instanced champagne gold leaf motes slowly orbiting in the background.
 */
export function buildGoldParticles(
  mats: ChocolateMaterialLibrary,
  count = 140
): { mesh: THREE.InstancedMesh; data: Array<{ angle: number; radius: number; y: number; speed: number; scale: number; phase: number }> } {
  const geo = new THREE.OctahedronGeometry(0.032, 0);
  const mesh = new THREE.InstancedMesh(geo, mats.champagneGold, count);
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const data: Array<{ angle: number; radius: number; y: number; speed: number; scale: number; phase: number }> = [];
  const tint = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 * 3 + Math.random() * 0.8;
    const radius = 2.0 + Math.random() * 4.4;
    const y = (Math.random() - 0.5) * 5.2;
    const speed = 0.08 + Math.random() * 0.14;
    const scale = 0.45 + Math.random() * 1.15;
    const phase = Math.random() * Math.PI * 2;
    data.push({ angle, radius, y, speed, scale, phase });

    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius - 0.8);
    dummy.scale.setScalar(scale);
    dummy.rotation.set(phase, phase * 1.3, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    const lum = 0.82 + Math.random() * 0.3;
    tint.setRGB(Math.min(1, 0.88 * lum), Math.min(1, 0.72 * lum), Math.min(1, 0.45 * lum));
    mesh.setColorAt(i, tint);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();

  return { mesh, data };
}
