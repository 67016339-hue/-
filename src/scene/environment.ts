import * as THREE from 'three';
import type { CampusMaterials } from './materials';

// Deterministic PRNG for reproducible tree groves & neighborhood context
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates ground terrain, central football pitch, concrete plazas,
 * perimeter asphalt roads (including east curved road & internal campus loop),
 * dense instanced tropical trees, and surrounding neighborhood houses.
 */
export function createCampusEnvironment(mats: CampusMaterials): THREE.Group {
  const env = new THREE.Group();
  env.name = 'campus_environment';

  // 1. Wide Outdoor Terrain extending past horizon fog (never a floating slab!)
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), mats.groundGrass);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = -0.02;
  terrain.receiveShadow = true;
  env.add(terrain);

  // 2. Central Football Pitch (X: 2..36, Z: -38..18 => center X=19, Z=-10, size 36x56)
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(36, 56), mats.pitchGrass);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(19, 0.06, -10);
  pitch.receiveShadow = true;
  pitch.userData.zoneId = 'field';
  env.add(pitch);

  // Subtle raised concrete walkway border along the west side of the football pitch
  const pitchWalk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 58), mats.concrete);
  pitchWalk.position.set(-0.6, 0.05, -10);
  pitchWalk.receiveShadow = true;
  env.add(pitchWalk);

  // 3. Concrete Plazas & Courtyards
  const addPlaza = (x: number, z: number, w: number, d: number, y = 0.03) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.concrete);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    p.receiveShadow = true;
    env.add(p);
  };

  addPlaza(-24, -14, 24, 18); // Courtyard south of NW assembly hall
  addPlaza(14, 51, 52, 8.5, 0.04); // Courtyard between Dome and Building 2
  addPlaza(-19, 36, 22, 34, 0.02); // Academic courtyard linking Building 1 & Building 3

  // 4. Asphalt Road Network (Internal Campus Loop + North Road + East Curved Public Road)
  const addRoadRect = (x: number, z: number, w: number, d: number, rotY = 0) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.asphalt);
    r.rotation.x = -Math.PI / 2;
    r.rotation.z = rotY;
    r.position.set(x, 0.045, z);
    r.receiveShadow = true;
    env.add(r);
  };

  // Internal north-south road west of the pitch & east of Building 1
  addRoadRect(-5.0, 2, 5.8, 92);
  // North east-west access road
  addRoadRect(0, -47, 108, 6.4);
  // East main road (north-south segment)
  addRoadRect(45.6, -2, 6.8, 128);
  // East-west road connecting internal road south of dome to Building 2 east end
  addRoadRect(18, 49.6, 48, 5.2);

  // Curved southern continuation of the eastern road (matching bottom-right bend in 3180_1d6c3446.png)
  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(45.6, 0.05, 58),
    new THREE.Vector3(44.2, 0.05, 70),
    new THREE.Vector3(38.0, 0.05, 82),
    new THREE.Vector3(24.0, 0.05, 96),
    new THREE.Vector3(2.0, 0.05, 114),
    new THREE.Vector3(-24.0, 0.05, 134),
  ]);
  const curvePts = roadCurve.getPoints(36);
  const halfRW = 3.4;
  const ribbonVerts: number[] = [];
  const ribbonUVs: number[] = [];
  const ribbonIndices: number[] = [];
  for (let i = 0; i < curvePts.length; i++) {
    const p = curvePts[i];
    const next = curvePts[Math.min(i + 1, curvePts.length - 1)];
    const prev = curvePts[Math.max(i - 1, 0)];
    const dir = new THREE.Vector3().subVectors(next, prev).normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    ribbonVerts.push(p.x - perp.x * halfRW, p.y, p.z - perp.z * halfRW);
    ribbonVerts.push(p.x + perp.x * halfRW, p.y, p.z + perp.z * halfRW);
    const v = i / (curvePts.length - 1);
    ribbonUVs.push(0, v * 5, 1, v * 5);
    if (i < curvePts.length - 1) {
      const a = i * 2;
      ribbonIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const curveRoadGeo = new THREE.BufferGeometry();
  curveRoadGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVerts, 3));
  curveRoadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ribbonUVs, 2));
  curveRoadGeo.setIndex(ribbonIndices);
  curveRoadGeo.computeVertexNormals();
  const curveRoadMesh = new THREE.Mesh(curveRoadGeo, mats.asphalt);
  curveRoadMesh.receiveShadow = true;
  env.add(curveRoadMesh);

  // Subtle white lane dashes along eastern main road
  const dashGeo = new THREE.PlaneGeometry(0.22, 3.2);
  const dashMat = mats.roadLine;
  for (let z = -54; z <= 52; z += 7.5) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(45.6, 0.058, z);
    env.add(d);
  }
  // White edge line on internal road
  const internalEdge = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 86), dashMat);
  internalEdge.rotation.x = -Math.PI / 2;
  internalEdge.position.set(-2.4, 0.058, 2);
  env.add(internalEdge);

  // Concrete road curbs separating campus pitch from east road
  const eastCurb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 114), mats.curb);
  eastCurb.position.set(41.9, 0.12, -2);
  eastCurb.receiveShadow = true;
  env.add(eastCurb);

  // 5. White Perimeter Fence (รั้วปูนขาวสลับซี่เหล็กสีขาวรอบโรงเรียน) + interior hedge along the pitch
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3f6b32, roughness: 0.92 });
  const eastHedge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.15, 54), hedgeMat);
  eastHedge.position.set(40.1, 0.575, -10);
  eastHedge.castShadow = true;
  env.add(eastHedge);

  const fenceGroup = new THREE.Group();
  fenceGroup.name = 'white_perimeter_fence';

  const wallH = 0.85; // lower concrete masonry wall
  const pillarH = 2.05; // concrete square pillar height
  const barH = 1.05; // vertical white steel picket bars above low wall
  const barSpacing = 0.45;
  const bayLen = 4.0;

  interface FenceSegment {
    x1: number;
    z1: number;
    x2: number;
    z2: number;
  }

  // Segments carefully routed around campus buildings without blocking roads
  const fenceSegments: FenceSegment[] = [
    // North outer boundary (behind NW Annex and 4-floor Building 1)
    { x1: -47.5, z1: -69.5, x2: 52.8, z2: -69.5 },
    // East edge around Building 1 north yard
    { x1: 52.8, z1: -69.5, x2: 52.8, z2: -51.5 },
    // North side of football pitch (stops cleanly west of NE rest pavilion)
    { x1: -1.5, z1: -42.2, x2: 27.5, z2: -42.2 },
    // East main perimeter along football pitch & dome (leaving gateway at Z=47..53 for dome/south road)
    { x1: 41.2, z1: -39.5, x2: 41.2, z2: 46.8 },
    { x1: 41.2, z1: 53.2, x2: 41.2, z2: 66.8 },
    // South boundary behind Building 2
    { x1: 41.2, z1: 66.8, x2: -38.5, z2: 66.8 },
    // West boundary (stepped around NW assembly hall and western utility sheds/houses)
    { x1: -38.5, z1: 66.8, x2: -38.5, z2: -18.0 },
    { x1: -38.5, z1: -18.0, x2: -47.5, z2: -18.0 },
    { x1: -47.5, z1: -18.0, x2: -47.5, z2: -69.5 },
  ];

  // Count instances first for single batched InstancedMesh calls
  const pillarCoords: Array<{ x: number; z: number; rotY: number }> = [];
  const barCoords: Array<{ x: number; z: number; rotY: number }> = [];
  const pillarKeySet = new Set<string>();

  for (const seg of fenceSegments) {
    const dx = seg.x2 - seg.x1;
    const dz = seg.z2 - seg.z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz); // rotation around Y so local +Z aligns with segment
    const rotY = angle - Math.PI / 2;
    const midX = (seg.x1 + seg.x2) / 2;
    const midZ = (seg.z1 + seg.z2) / 2;

    // Continuous low white concrete base wall
    const baseWall = new THREE.Mesh(
      new THREE.BoxGeometry(len, wallH, 0.24),
      mats.whiteFenceWall,
    );
    baseWall.position.set(midX, wallH / 2, midZ);
    baseWall.rotation.y = rotY;
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    fenceGroup.add(baseWall);

    // Subtle coping ledge along top of low wall
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.08, 0.1, 0.32),
      mats.whiteFenceWall,
    );
    coping.position.set(midX, wallH + 0.03, midZ);
    coping.rotation.y = rotY;
    coping.receiveShadow = true;
    fenceGroup.add(coping);

    // White steel horizontal top and bottom rails
    const topRail = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.07, 0.09),
      mats.whiteFenceMetal,
    );
    topRail.position.set(midX, wallH + barH + 0.04, midZ);
    topRail.rotation.y = rotY;
    fenceGroup.add(topRail);

    const lowerRail = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.06, 0.08),
      mats.whiteFenceMetal,
    );
    lowerRail.position.set(midX, wallH + 0.22, midZ);
    lowerRail.rotation.y = rotY;
    fenceGroup.add(lowerRail);

    // Concrete pillars spaced evenly
    const bays = Math.max(1, Math.round(len / bayLen));
    for (let i = 0; i <= bays; i++) {
      const t = i / bays;
      const px = seg.x1 + dx * t;
      const pz = seg.z1 + dz * t;
      const key = `${Math.round(px * 2)},${Math.round(pz * 2)}`;
      if (!pillarKeySet.has(key)) {
        pillarKeySet.add(key);
        pillarCoords.push({ x: px, z: pz, rotY });
      }
    }

    // Vertical white steel bars between pillars
    const barCount = Math.floor(len / barSpacing);
    for (let i = 1; i < barCount; i++) {
      const t = i / barCount;
      barCoords.push({
        x: seg.x1 + dx * t,
        z: seg.z1 + dz * t,
        rotY,
      });
    }
  }

  // Instanced Pillars
  const pillarGeo = new THREE.BoxGeometry(0.42, pillarH, 0.42);
  pillarGeo.translate(0, pillarH / 2, 0);
  const pillarInst = new THREE.InstancedMesh(
    pillarGeo,
    mats.whiteFenceWall,
    pillarCoords.length,
  );
  pillarInst.castShadow = true;
  pillarInst.receiveShadow = true;

  // Instanced Pillar Caps (stepped bevel look)
  const capGeo = new THREE.BoxGeometry(0.54, 0.14, 0.54);
  capGeo.translate(0, pillarH + 0.07, 0);
  const capInst = new THREE.InstancedMesh(
    capGeo,
    mats.whiteFenceWall,
    pillarCoords.length,
  );
  capInst.castShadow = true;

  // Instanced Vertical Steel Bars
  const barGeo = new THREE.BoxGeometry(0.055, barH, 0.055);
  barGeo.translate(0, wallH + barH / 2 + 0.05, 0);
  const barInst = new THREE.InstancedMesh(
    barGeo,
    mats.whiteFenceMetal,
    barCoords.length,
  );

  const fDummy = new THREE.Object3D();
  for (let i = 0; i < pillarCoords.length; i++) {
    const p = pillarCoords[i];
    fDummy.position.set(p.x, 0, p.z);
    fDummy.rotation.set(0, p.rotY, 0);
    fDummy.scale.set(1, 1, 1);
    fDummy.updateMatrix();
    pillarInst.setMatrixAt(i, fDummy.matrix);
    capInst.setMatrixAt(i, fDummy.matrix);
  }
  pillarInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  pillarInst.computeBoundingSphere();
  capInst.computeBoundingSphere();

  for (let i = 0; i < barCoords.length; i++) {
    const b = barCoords[i];
    fDummy.position.set(b.x, 0, b.z);
    fDummy.rotation.set(0, b.rotY, 0);
    fDummy.scale.set(1, 1, 1);
    fDummy.updateMatrix();
    barInst.setMatrixAt(i, fDummy.matrix);
  }
  barInst.instanceMatrix.needsUpdate = true;
  barInst.computeBoundingSphere();

  fenceGroup.add(pillarInst);
  fenceGroup.add(capInst);
  fenceGroup.add(barInst);

  // Taller decorative gate piers at the south-east driveway opening (Z=46.8 & Z=53.2)
  for (const gz of [46.8, 53.2]) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 2.75, 0.75),
      mats.whiteFenceWall,
    );
    pier.position.set(41.2, 1.375, gz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    fenceGroup.add(pier);

    const pierCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.18, 0.95),
      mats.whiteFenceWall,
    );
    pierCap.position.set(41.2, 2.84, gz);
    fenceGroup.add(pierCap);
  }

  // Open main white gate piers flanking the NE school entrance near the pavilion & sign
  for (const [gx, gz] of [
    [41.2, -39.5],
    [27.5, -42.2],
  ] as const) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 2.85, 0.78),
      mats.whiteFenceWall,
    );
    pier.position.set(gx, 1.425, gz);
    pier.castShadow = true;
    fenceGroup.add(pier);

    const pierCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.2, 0.98),
      mats.whiteFenceWall,
    );
    pierCap.position.set(gx, 2.95, gz);
    fenceGroup.add(pierCap);
  }

  env.add(fenceGroup);

  // 6. Instanced Composite Tropical Trees (trunks + multi-cluster canopies with tint variation)
  const treePositions: Array<{ x: number; z: number; s: number }> = [];
  const rand = mulberry32(2026);

  const pushTree = (x: number, z: number, s = 1.0) => {
    treePositions.push({ x, z, s });
  };

  // North lush border behind football pitch (matching 3180_1d6c3446.png dense tree wall)
  for (let x = 2; x <= 29; x += 3.8) {
    pushTree(x + (rand() - 0.5) * 1.4, -40.8 + (rand() - 0.5) * 1.4, 0.95 + rand() * 0.45);
  }
  pushTree(-10, -37, 1.25);
  pushTree(-14, -34, 1.1);
  pushTree(-1.8, -36, 0.9);
  pushTree(-1.2, -31, 0.85);

  // East sideline tree row along football pitch & dome
  for (let z = -34; z <= 42; z += 5.4) {
    pushTree(39.4 + (rand() - 0.5) * 0.8, z + (rand() - 0.5) * 1.2, 0.8 + rand() * 0.42);
  }

  // West sideline small accent trees between tents
  pushTree(-0.2, -18.0, 0.72);
  pushTree(-0.4, -4.5, 0.78);
  pushTree(-0.3, 8.2, 0.68);
  pushTree(0.2, 20.5, 0.88);
  pushTree(2.4, 21.6, 0.72);

  // South border tree line behind Building 2
  for (let x = -16; x <= 34; x += 4.6) {
    pushTree(x + (rand() - 0.5) * 1.0, 68.5 + (rand() - 0.5) * 1.2, 0.82 + rand() * 0.38);
  }

  // Surrounding Sam Phran tropical groves (NW, SW, SE outside campus roads)
  for (let i = 0; i < 62; i++) {
    const x = -72 + rand() * 48;
    const z = -98 + rand() * 34;
    pushTree(x, z, 0.95 + rand() * 0.65);
  }
  for (let i = 0; i < 42; i++) {
    const x = -76 + rand() * 32;
    const z = 44 + rand() * 48;
    pushTree(x, z, 0.9 + rand() * 0.6);
  }
  for (let i = 0; i < 38; i++) {
    const x = 6 + rand() * 32;
    const z = 76 + rand() * 28;
    pushTree(x, z, 0.85 + rand() * 0.55);
  }
  for (let i = 0; i < 36; i++) {
    const x = 58 + rand() * 38;
    const z = -66 + rand() * 145;
    if (rand() > 0.3) pushTree(x, z, 0.85 + rand() * 0.55);
  }
  // Distant ambient horizon trees to blend terrain smoothly
  for (let i = 0; i < 75; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 96 + rand() * 75;
    pushTree(Math.cos(angle) * dist, Math.sin(angle) * dist, 1.1 + rand() * 0.75);
  }

  // Build InstancedMesh for trunks and 3-lobe composite canopies
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 3.6, 7);
  trunkGeo.translate(0, 1.8, 0);
  const canopyGeo = new THREE.DodecahedronGeometry(2.25, 1);

  const trunkCount = treePositions.length;
  const canopyCount = treePositions.length * 3;

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.treeTrunk, trunkCount);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const canopyInst = new THREE.InstancedMesh(canopyGeo, mats.treeCanopy, canopyCount);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0x3f7332, 0x4d8239, 0x35642a, 0x5c8f3e, 0x447533, 0x679447];

  for (let i = 0; i < treePositions.length; i++) {
    const t = treePositions[i];
    const hScale = 0.88 + rand() * 0.32;

    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(t.s, t.s * hScale, t.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    // 3 overlapping foliage lobes per tree for organic tropical silhouette
    const lobes = [
      { ox: 0, oy: 4.5 * t.s * hScale, oz: 0, ls: 1.05 },
      { ox: 1.05 * t.s, oy: 3.9 * t.s * hScale, oz: 0.55 * t.s, ls: 0.78 },
      { ox: -0.9 * t.s, oy: 4.0 * t.s * hScale, oz: -0.6 * t.s, ls: 0.82 },
    ];
    for (let j = 0; j < 3; j++) {
      const idx = i * 3 + j;
      const l = lobes[j];
      dummy.position.set(t.x + l.ox, l.oy, t.z + l.oz);
      dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
      dummy.scale.set(
        t.s * l.ls * (0.95 + rand() * 0.16),
        t.s * l.ls * (0.76 + rand() * 0.18),
        t.s * l.ls * (0.95 + rand() * 0.16),
      );
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);

      color.setHex(palette[Math.floor(rand() * palette.length)]);
      color.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.05);
      canopyInst.setColorAt(idx, color);
    }
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();

  env.add(trunkInst);
  env.add(canopyInst);

  // 7. Surrounding Sam Phran Neighborhood Houses (subtle context outside campus boundary)
  const houseGroup = new THREE.Group();
  houseGroup.name = 'surrounding_neighborhood';
  const roofPalette = [
    new THREE.MeshStandardMaterial({ color: 0x6c6d6c, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x8d5b49, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x5c6873, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: 0x4f7572, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0x9c8e7c, roughness: 0.85 }),
  ];
  const wallPalette = [
    new THREE.MeshStandardMaterial({ color: 0xe3dfd6, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xd8d0c4, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xcbd0d2, roughness: 0.92 }),
  ];

  const addHouse = (x: number, z: number, w: number, d: number, h: number, rotY = 0) => {
    const rMat = roofPalette[Math.floor(rand() * roofPalette.length)];
    const wMat = wallPalette[Math.floor(rand() * wallPalette.length)];
    const hg = new THREE.Group();
    hg.position.set(x, 0, z);
    hg.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wMat);
    body.position.y = h / 2;
    body.receiveShadow = true;
    hg.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 1.9 + rand() * 1.1, 4), rMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = h + 0.95;
    roof.castShadow = false;
    roof.receiveShadow = true;
    hg.add(roof);
    houseGroup.add(hg);
  };

  // East row of town houses across the east main road
  for (let z = -42; z <= 48; z += 10.5) {
    addHouse(56 + rand() * 2, z + (rand() - 0.5) * 1.5, 8.2 + rand() * 2, 7.6 + rand() * 1.5, 4.2 + rand() * 2.4);
  }
  // West residential cluster behind Building 1 & 3
  for (let z = -10; z <= 42; z += 9.5) {
    addHouse(-44 - rand() * 4, z + (rand() - 0.5) * 1.8, 7.8 + rand() * 2.2, 6.8 + rand() * 2, 3.8 + rand() * 1.8);
  }
  // South small homes beyond Building 2
  for (let x = -28; x <= 14; x += 11) {
    addHouse(x, 76 + rand() * 3, 7.4 + rand() * 2.2, 7.0 + rand() * 1.8, 3.8 + rand() * 1.8);
  }
  env.add(houseGroup);

  return env;
}
