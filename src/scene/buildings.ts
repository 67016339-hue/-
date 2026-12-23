import * as THREE from 'three';
import type { CampusMaterials } from './materials';
import type { ZoneId } from './campusData';

/**
 * Helper to tag a mesh hierarchy with an inspectable zoneId for raycasting.
 */
function tagZone(group: THREE.Object3D, zoneId: ZoneId) {
  group.userData.zoneId = zoneId;
  group.traverse((child) => {
    child.userData.zoneId = zoneId;
  });
}

/**
 * Builds a proper hipped roof (ปั้นหยา) with ridge cap along X axis.
 */
function createHipRoofGeometry(
  lengthX: number,
  widthZ: number,
  ridgeHeight: number,
  hipInset: number,
): THREE.BufferGeometry {
  const hx = lengthX / 2;
  const hz = widthZ / 2;
  const rx = Math.max(0.4, hx - hipInset);

  // Vertices
  // Base rectangle: BL(-hx,-hz), BR(hx,-hz), FR(hx,hz), FL(-hx,hz)
  // Ridge line: RL(-rx,0), RR(rx,0)
  const positions = new Float32Array([
    // North slope (-Z)
    -hx, 0, -hz,
    rx, ridgeHeight, 0,
    hx, 0, -hz,
    -hx, 0, -hz,
    -rx, ridgeHeight, 0,
    rx, ridgeHeight, 0,

    // South slope (+Z)
    hx, 0, hz,
    -rx, ridgeHeight, 0,
    -hx, 0, hz,
    hx, 0, hz,
    rx, ridgeHeight, 0,
    -rx, ridgeHeight, 0,

    // West hip (-X)
    -hx, 0, hz,
    -rx, ridgeHeight, 0,
    -hx, 0, -hz,

    // East hip (+X)
    hx, 0, -hz,
    rx, ridgeHeight, 0,
    hx, 0, hz,
  ]);

  const uvs = new Float32Array([
    // North
    0, 0, rx / hx, 1, 1, 0,
    0, 0, (hx - rx) / hx * 0.5, 1, rx / hx, 1,
    // South
    1, 0, (hx - rx) / hx * 0.5, 1, 0, 0,
    1, 0, rx / hx, 1, (hx - rx) / hx * 0.5, 1,
    // West
    0, 0, 0.5, 1, 1, 0,
    // East
    0, 0, 0.5, 1, 1, 0,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a clean gabled roof extruded along X axis with overhangs.
 */
function createGableRoofMesh(
  lengthX: number,
  widthZ: number,
  ridgeHeight: number,
  material: THREE.Material,
  gableWallMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-widthZ / 2, 0);
  shape.lineTo(0, ridgeHeight);
  shape.lineTo(widthZ / 2, 0);
  shape.lineTo(widthZ / 2, -0.18);
  shape.lineTo(0, ridgeHeight - 0.18);
  shape.lineTo(-widthZ / 2, -0.18);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthX,
    bevelEnabled: false,
  });
  // Rotate so lengthX runs along X and widthZ runs along Z
  geo.rotateY(Math.PI / 2);
  geo.translate(-lengthX / 2, 0, 0);

  const roof = new THREE.Mesh(geo, material);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  if (gableWallMat) {
    const tri = new THREE.Shape();
    tri.moveTo(-widthZ * 0.45, -0.18);
    tri.lineTo(0, ridgeHeight - 0.25);
    tri.lineTo(widthZ * 0.45, -0.18);
    tri.closePath();
    const gGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.35, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2);
    const westG = new THREE.Mesh(gGeo, gableWallMat);
    westG.position.x = -lengthX * 0.46;
    westG.castShadow = true;
    westG.receiveShadow = true;
    g.add(westG);

    const eastG = new THREE.Mesh(gGeo, gableWallMat);
    eastG.position.x = lengthX * 0.46 - 0.35;
    eastG.castShadow = true;
    eastG.receiveShadow = true;
    g.add(eastG);
  }

  return g;
}

export interface AcademicBuildingOptions {
  zoneId: ZoneId;
  length: number;
  width: number;
  floors: number;
  floorHeight?: number;
  plinthHeight?: number;
  roofMaterial: THREE.Material;
  wallMaterial: THREE.Material;
  trimMaterial: THREE.Material;
  ridgeHeight?: number;
  ridgeMaterial?: THREE.Material;
  corridorSide?: 'front' | 'back'; // front = +Z (local), back = -Z
  addEastPorch?: boolean;
  addNumberPlaque?: string;
}

/**
 * Detailed multi-part Thai school academic building (composite THREE.Group).
 * Local axis: length along X, width along Z, ground sits at Y = 0.
 */
export function createAcademicBuilding(
  mats: CampusMaterials,
  opts: AcademicBuildingOptions,
): THREE.Group {
  const {
    zoneId,
    length,
    width,
    floors,
    floorHeight = 3.55,
    plinthHeight = 0.55,
    roofMaterial,
    wallMaterial,
    trimMaterial,
    ridgeHeight = 4.2,
    ridgeMaterial = mats.trimTerracotta,
    corridorSide = 'front',
    addEastPorch = false,
  } = opts;

  const group = new THREE.Group();
  group.name = `academic_${zoneId}`;

  const bodyHeight = floors * floorHeight;
  const sideSign = corridorSide === 'front' ? 1 : -1;
  const corridorDepth = 2.15;
  const coreDepth = width - corridorDepth;
  const coreZ = -sideSign * (corridorDepth / 2);

  // 1. Concrete Foundation Plinth (with subtle entrance steps)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(length + 0.6, plinthHeight, width + 0.6),
    mats.wallPlinth,
  );
  plinth.position.y = plinthHeight / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 2. Main Classroom Core (recessed behind open balcony corridor)
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(length - 0.2, bodyHeight, coreDepth),
    wallMaterial,
  );
  core.position.set(0, plinthHeight + bodyHeight / 2, coreZ);
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // 3. Bay count along length
  const bayCount = Math.max(4, Math.round(length / 4.2));
  const bayWidth = length / bayCount;

  // Classroom window/door texture strips per floor on BOTH long sides
  const windowStripGeo = new THREE.PlaneGeometry(bayWidth - 0.35, floorHeight - 0.5);
  const backWindowGeo = new THREE.BoxGeometry(bayWidth - 1.15, floorHeight * 0.48, 0.14);
  const sunHoodGeo = new THREE.BoxGeometry(bayWidth - 0.2, 0.16, 0.65);

  const corridorWallZ = coreZ + sideSign * (coreDepth / 2 + 0.04);
  const rearWallZ = coreZ - sideSign * (coreDepth / 2);

  // Shared slab, parapet, and roof overhang dimensions
  const slabGeo = new THREE.BoxGeometry(length + 0.35, 0.24, width + 0.3);
  const parapetGeo = new THREE.BoxGeometry(length + 0.25, 0.98, 0.22);
  const handrailGeo = new THREE.BoxGeometry(length + 0.32, 0.1, 0.28);
  const colGeo = new THREE.BoxGeometry(0.42, bodyHeight, 0.42);
  const finGeo = new THREE.BoxGeometry(0.24, bodyHeight, 0.72);
  const rearColGeo = new THREE.BoxGeometry(0.38, bodyHeight, 0.3);

  const corridorEdgeZ = sideSign * (width / 2);

  for (let f = 0; f < floors; f++) {
    const floorBaseY = plinthHeight + f * floorHeight;

    // Horizontal floor slab extending over corridor
    if (f > 0) {
      const slab = new THREE.Mesh(slabGeo, wallMaterial);
      slab.position.set(0, floorBaseY + 0.06, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);
    }

    // Balcony parapet + top coping rail on upper floors (and low wall/entry on ground floor)
    if (f > 0) {
      const parapet = new THREE.Mesh(parapetGeo, mats.balconyRail);
      parapet.position.set(0, floorBaseY + 0.64, corridorEdgeZ - sideSign * 0.12);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      group.add(parapet);

      // Accent horizontal school band below handrail
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(length + 0.3, 0.2, 0.26),
        trimMaterial,
      );
      band.position.set(0, floorBaseY + 0.24, corridorEdgeZ - sideSign * 0.11);
      group.add(band);

      const rail = new THREE.Mesh(handrailGeo, mats.wallWarmWhite);
      rail.position.set(0, floorBaseY + 1.16, corridorEdgeZ - sideSign * 0.12);
      group.add(rail);
    }

    // Classroom wall strips facing corridor + rear windows
    for (let b = 0; b < bayCount; b++) {
      const bx = -length / 2 + bayWidth * (b + 0.5);

      // Corridor-side classroom facade strip
      const strip = new THREE.Mesh(windowStripGeo, mats.classroomBackWall);
      strip.position.set(bx, floorBaseY + floorHeight * 0.5, corridorWallZ);
      if (sideSign < 0) strip.rotation.y = Math.PI;
      group.add(strip);

      // Rear-side dark glass windows + concrete sun hoods
      const rearWin = new THREE.Mesh(backWindowGeo, mats.glassDark);
      rearWin.position.set(bx, floorBaseY + floorHeight * 0.56, rearWallZ - sideSign * 0.04);
      group.add(rearWin);

      const hood = new THREE.Mesh(sunHoodGeo, mats.wallWarmWhite);
      hood.position.set(bx, floorBaseY + floorHeight * 0.84, rearWallZ - sideSign * 0.32);
      hood.castShadow = true;
      group.add(hood);
    }
  }

  // Top tie beam / cornice below roof eaves
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(length + 0.55, 0.42, width + 0.5),
    mats.wallWarmWhite,
  );
  cornice.position.set(0, plinthHeight + bodyHeight + 0.18, 0);
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  group.add(cornice);

  // Structural columns & vertical sun-breaker fins along corridor edge
  for (let b = 0; b <= bayCount; b++) {
    const cx = -length / 2 + bayWidth * b;

    const col = new THREE.Mesh(colGeo, mats.wallWarmWhite);
    col.position.set(cx, plinthHeight + bodyHeight / 2, corridorEdgeZ - sideSign * 0.22);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    // Subtle protruding vertical fin every bay for iconic Thai school rhythm
    if (b % 2 === 0 || b === bayCount) {
      const fin = new THREE.Mesh(finGeo, wallMaterial);
      fin.position.set(cx, plinthHeight + bodyHeight / 2, corridorEdgeZ + sideSign * 0.12);
      fin.castShadow = true;
      group.add(fin);
    }

    const rCol = new THREE.Mesh(rearColGeo, mats.wallWarmWhite);
    rCol.position.set(cx, plinthHeight + bodyHeight / 2, rearWallZ - sideSign * 0.08);
    rCol.castShadow = true;
    group.add(rCol);
  }

  // Ground-floor center entrance canopy & steps
  const entryX = 0;
  const entryCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(7.5, bayWidth * 1.8), 0.26, 2.4),
    trimMaterial,
  );
  entryCanopy.position.set(
    entryX,
    plinthHeight + floorHeight - 0.12,
    corridorEdgeZ + sideSign * 1.1,
  );
  entryCanopy.castShadow = true;
  group.add(entryCanopy);

  const step1 = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(7.2, bayWidth * 1.7), plinthHeight * 0.5, 1.3),
    mats.curb,
  );
  step1.position.set(entryX, plinthHeight * 0.25, corridorEdgeZ + sideSign * 0.85);
  step1.receiveShadow = true;
  group.add(step1);

  // Subtle end-wall vertical windows for stairwells
  const stairWinGeo = new THREE.BoxGeometry(0.18, bodyHeight * 0.72, 2.2);
  const westStair = new THREE.Mesh(stairWinGeo, mats.glassDark);
  westStair.position.set(-length / 2 - 0.02, plinthHeight + bodyHeight * 0.52, coreZ);
  group.add(westStair);
  const eastStair = new THREE.Mesh(stairWinGeo, mats.glassDark);
  eastStair.position.set(length / 2 + 0.02, plinthHeight + bodyHeight * 0.52, coreZ);
  group.add(eastStair);

  // Hipped Terracotta / Yellow Tile Roof with overhangs & ridge cap
  const overhang = 1.45;
  const roofL = length + overhang * 2;
  const roofW = width + overhang * 2;
  const hipInset = Math.min(roofW * 0.52, 6.2);

  // Dark fascia / soffit box under eaves
  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(roofL - 0.2, 0.26, roofW - 0.2),
    ridgeMaterial,
  );
  soffit.position.set(0, plinthHeight + bodyHeight + 0.34, 0);
  soffit.castShadow = true;
  group.add(soffit);

  const roofGeo = createHipRoofGeometry(roofL, roofW, ridgeHeight, hipInset);
  const roofMesh = new THREE.Mesh(roofGeo, roofMaterial);
  roofMesh.position.y = plinthHeight + bodyHeight + 0.42;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Crisp ridge cap along roof peak
  const ridgeLen = Math.max(1, roofL - hipInset * 2);
  const ridgeCap = new THREE.Mesh(
    new THREE.BoxGeometry(ridgeLen + 0.25, 0.32, 0.38),
    ridgeMaterial,
  );
  ridgeCap.position.y = plinthHeight + bodyHeight + 0.42 + ridgeHeight + 0.06;
  ridgeCap.castShadow = true;
  group.add(ridgeCap);

  // Optional East terracotta annex / porch (seen on Building 2 east end in reference render)
  if (addEastPorch) {
    const porch = new THREE.Group();
    porch.position.set(length / 2 + 2.6, 0, 1.8);
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 5.2), mats.wallPlinth);
    pBase.position.y = 0.225;
    pBase.receiveShadow = true;
    porch.add(pBase);

    const pBody = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 4.6), wallMaterial);
    pBody.position.y = 2.25;
    pBody.castShadow = true;
    pBody.receiveShadow = true;
    porch.add(pBody);

    const pRoof = new THREE.Mesh(
      createHipRoofGeometry(6.2, 6.2, 2.2, 2.6),
      mats.terracottaRoof,
    );
    pRoof.position.y = 4.05;
    pRoof.castShadow = true;
    pRoof.receiveShadow = true;
    porch.add(pRoof);
    group.add(porch);
  }

  // Optional subtle painted building number sign plaque on roof/cornice face
  if (opts.addNumberPlaque) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f8f5ef';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#9b3e28';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#8b2f1c';
    ctx.font = 'bold 42px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.addNumberPlaque, 128, 50);

    const signTex = new THREE.CanvasTexture(canvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 });
    const signMesh = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 0.16), signMat);
    signMesh.position.set(0, plinthHeight + bodyHeight - 0.15, corridorEdgeZ + sideSign * 0.55);
    if (sideSign < 0) signMesh.rotation.y = Math.PI;
    group.add(signMesh);
  }

  tagZone(group, zoneId);
  return group;
}

/**
 * Iconic Curved Terracotta-Orange Multipurpose Dome (โดมหลังคาโค้งสีส้มอิฐ).
 * Positioned at bottom-right (SE), barrel-vault curving north-south along Z,
 * extruded east-west along X to match the exact satellite & render silhouette.
 */
export function createCurvedDome(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'dome_multipurpose';

  const spanX = 39.5; // east-west length
  const depthZ = 22.8; // north-south arch span
  const eaveHeight = 7.4;
  const archRise = 5.4;
  const roofThickness = 0.28;

  // 1. Concrete Foundation Apron & Recessed Court Surface
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(spanX + 2.4, 0.28, depthZ + 4.4),
    mats.concrete,
  );
  apron.position.set(0, 0.14, 0.8);
  apron.receiveShadow = true;
  group.add(apron);

  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(spanX - 2.6, depthZ - 2.4),
    mats.courtFloor,
  );
  court.rotation.x = -Math.PI / 2;
  court.position.set(0, 0.31, 0);
  court.receiveShadow = true;
  group.add(court);

  // 2. Curved Barrel-Vault Roof Shell (ExtrudeGeometry)
  const archSegments = 32;
  const halfZ = depthZ / 2;
  const shellShape = new THREE.Shape();

  const archY = (t: number) => {
    // t in [-1, 1] -> smooth cosine/parabolic barrel vault
    return eaveHeight + archRise * (1 - t * t * 0.96);
  };

  for (let i = 0; i <= archSegments; i++) {
    const t = -1 + (2 * i) / archSegments;
    const x = t * (halfZ + 1.0);
    const y = archY(t);
    if (i === 0) shellShape.moveTo(x, y);
    else shellShape.lineTo(x, y);
  }
  for (let i = archSegments; i >= 0; i--) {
    const t = -1 + (2 * i) / archSegments;
    const x = t * (halfZ + 1.0);
    const y = archY(t) - roofThickness;
    shellShape.lineTo(x, y);
  }
  shellShape.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
    depth: spanX + 1.8,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  // Rotate so arch cross-section lies in YZ plane and extrudes along X
  shellGeo.rotateY(Math.PI / 2);
  shellGeo.translate(-(spanX + 1.8) / 2, 0, 0);

  const roofShell = new THREE.Mesh(shellGeo, mats.domeRoof);
  roofShell.castShadow = true;
  roofShell.receiveShadow = true;
  group.add(roofShell);

  // 3. Structural Arched Steel Trusses + Standing Seam Ribs
  const trussCount = 6;
  const ribCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = -1 + (2 * i) / 20;
    ribCurvePts.push(new THREE.Vector3(0, archY(t) - 0.52, t * (halfZ - 0.2)));
  }
  const ribCurve = new THREE.CatmullRomCurve3(ribCurvePts);
  const archTrussGeo = new THREE.TubeGeometry(ribCurve, 24, 0.22, 8, false);

  const upperRibPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = -1 + (2 * i) / 20;
    upperRibPts.push(new THREE.Vector3(0, archY(t) + 0.06, t * (halfZ + 0.9)));
  }
  const seamCurve = new THREE.CatmullRomCurve3(upperRibPts);
  const seamRibGeo = new THREE.TubeGeometry(seamCurve, 20, 0.08, 6, false);

  const colH = eaveHeight;
  const colGeo = new THREE.CylinderGeometry(0.28, 0.34, colH, 10);
  const plinthGeo = new THREE.BoxGeometry(1.1, 0.9, 1.1);

  for (let i = 0; i < trussCount; i++) {
    const x = -spanX / 2 + 1.4 + ((spanX - 2.8) * i) / (trussCount - 1);

    // Interior steel arch
    const arch = new THREE.Mesh(archTrussGeo, mats.domeSteel);
    arch.position.x = x;
    group.add(arch);

    // Horizontal steel tie chord
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.26, depthZ - 1.0),
      mats.domeSteel,
    );
    tie.position.set(x, eaveHeight - 0.35, 0);
    group.add(tie);

    // North and South steel support columns with concrete base plinths
    for (const side of [-1, 1]) {
      const z = side * (halfZ - 0.55);
      const col = new THREE.Mesh(colGeo, mats.domeSteel);
      col.position.set(x, colH / 2 + 0.2, z);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);

      const base = new THREE.Mesh(plinthGeo, mats.trimTerracotta);
      base.position.set(x, 0.65, z);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);
    }

    // Subtle interior LED bay lights suspended from tie beam
    if (i > 0 && i < trussCount - 1) {
      for (const lz of [-4.5, 4.5]) {
        const fixture = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.14, 0.5),
          mats.domeLightFixture,
        );
        fixture.position.set(x, eaveHeight - 0.6, lz);
        group.add(fixture);
      }
    }
  }

  // Outer standing seam ribs along the orange roof
  const outerRibCount = 12;
  for (let i = 0; i < outerRibCount; i++) {
    const x = -spanX / 2 + (spanX * i) / (outerRibCount - 1);
    const seam = new THREE.Mesh(seamRibGeo, mats.trimTerracotta);
    seam.position.x = x;
    group.add(seam);
  }

  // Steel longitudinal eave beams on north & south
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(spanX + 1.4, 0.55, 0.45),
      mats.domeSteel,
    );
    beam.position.set(0, eaveHeight - 0.1, side * (halfZ - 0.55));
    beam.castShadow = true;
    group.add(beam);
  }

  // 4. Low Basketball Hoops inside the dome
  for (const side of [-1, 1]) {
    const hx = side * (spanX / 2 - 3.6);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 3.3, 8),
      mats.domeSteel,
    );
    pole.position.set(hx, 1.85, 0);
    group.add(pole);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.15, 1.75),
      mats.wallWarmWhite,
    );
    board.position.set(hx - side * 0.45, 3.25, 0);
    group.add(board);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.03, 6, 12),
      mats.trimTerracotta,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx - side * 0.72, 3.05, 0);
    group.add(rim);
  }

  // 5. South red-brick stage / storage annex (seen directly below the orange dome in both reference images)
  const annexWest = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.4, 3.2),
    mats.brickWall,
  );
  annexWest.position.set(-12.5, 1.2, halfZ + 1.6);
  annexWest.castShadow = true;
  annexWest.receiveShadow = true;
  group.add(annexWest);

  const annexMid = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 1.5, 2.8),
    mats.redAwning,
  );
  annexMid.position.set(-2.5, 2.1, halfZ + 1.5);
  annexMid.castShadow = true;
  group.add(annexMid);

  const stageDeck = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.85, 2.8),
    mats.brickWall,
  );
  stageDeck.position.set(-2.5, 0.425, halfZ + 1.5);
  stageDeck.receiveShadow = true;
  group.add(stageDeck);

  tagZone(group, 'dome');
  return group;
}

/**
 * North-West Assembly Hall (dark slate roof with teal awnings),
 * North Strip Academic Buildings, and NE Terracotta Rest Pavilion.
 */
export function createNorthCampusBuildings(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'north_buildings';

  // 1. NW Large Dark-Slate Assembly Hall (X=-31, Z=-31, ~28x17m)
  const hall = new THREE.Group();
  hall.position.set(-31, 0, -31);

  const hBase = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.5, 17.5), mats.wallPlinth);
  hBase.position.y = 0.25;
  hBase.receiveShadow = true;
  hall.add(hBase);

  const hBody = new THREE.Mesh(new THREE.BoxGeometry(27.2, 6.2, 16.0), mats.wallCream);
  hBody.position.y = 3.6;
  hBody.castShadow = true;
  hBody.receiveShadow = true;
  hall.add(hBody);

  // Side high clerestory windows
  const clerestoryGeo = new THREE.BoxGeometry(23, 1.15, 16.2);
  const clerestory = new THREE.Mesh(clerestoryGeo, mats.glassDark);
  clerestory.position.y = 5.5;
  hall.add(clerestory);

  // Gable slate roof
  const hallRoof = createGableRoofMesh(30.0, 18.8, 3.8, mats.slateRoof, mats.wallCream);
  hallRoof.position.y = 6.7;
  hall.add(hallRoof);

  // Distinct teal awnings on the east entrance and north annex
  const eastAwning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 7.6), mats.tealAwning);
  eastAwning.position.set(14.8, 4.1, 3.4);
  eastAwning.rotation.z = -0.14;
  eastAwning.castShadow = true;
  hall.add(eastAwning);

  const northTealBldg = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.0, 8.2), mats.wallCream);
  northTealBldg.position.set(2.5, 2.0, -14.2);
  northTealBldg.castShadow = true;
  northTealBldg.receiveShadow = true;
  hall.add(northTealBldg);

  const northTealRoof = createGableRoofMesh(12.6, 9.4, 2.0, mats.tealAwning);
  northTealRoof.position.set(2.5, 4.0, -14.2);
  hall.add(northTealRoof);

  tagZone(hall, 'hall');
  group.add(hall);

  // (North-right long dark-slate strip is now built as 4-floor Building 1 in CampusScene.ts)


  // 3. NW Light-Silver Metal Gabled Building (Z = -58, X = -22)
  const nwAnnex = new THREE.Group();
  nwAnnex.position.set(-22, 0, -58);
  const naBody = new THREE.Mesh(new THREE.BoxGeometry(24, 5.2, 11.5), mats.wallWarmWhite);
  naBody.position.y = 2.6;
  naBody.castShadow = true;
  naBody.receiveShadow = true;
  nwAnnex.add(naBody);

  const naRoof = createGableRoofMesh(25.6, 13.2, 2.9, mats.lightMetalRoof, mats.wallWarmWhite);
  naRoof.position.y = 5.2;
  nwAnnex.add(naRoof);
  tagZone(nwAnnex, 'hall');
  group.add(nwAnnex);

  // 4. NE Small Terracotta Gate/Rest Pavilion (X = 33, Z = -46)
  const nePav = new THREE.Group();
  nePav.position.set(33, 0, -45.5);
  const pColGeo = new THREE.BoxGeometry(0.35, 3.2, 0.35);
  for (const px of [-4.2, 0, 4.2]) {
    for (const pz of [-2.4, 2.4]) {
      const c = new THREE.Mesh(pColGeo, mats.wallCream);
      c.position.set(px, 1.6, pz);
      c.castShadow = true;
      nePav.add(c);
    }
  }
  const pFloor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.3, 6.0), mats.concrete);
  pFloor.position.y = 0.15;
  pFloor.receiveShadow = true;
  nePav.add(pFloor);
  const pRoof = new THREE.Mesh(
    createHipRoofGeometry(10.8, 7.2, 2.2, 2.4),
    mats.terracottaRoof,
  );
  pRoof.position.y = 3.2;
  pRoof.castShadow = true;
  pRoof.receiveShadow = true;
  nePav.add(pRoof);
  group.add(nePav);

  // 5. Low yellow-roofed utility walkway / canteen sheds west of Building 1 (as seen in reference image)
  const addLowShed = (x: number, z: number, lx: number, lz: number, h: number) => {
    const shed = new THREE.Group();
    shed.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(lx, h, lz), mats.wallCream);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    shed.add(body);
    const r = new THREE.Mesh(
      createHipRoofGeometry(lx + 1.2, lz + 1.2, 1.4, 1.8),
      mats.yellowRoof,
    );
    r.position.y = h;
    r.castShadow = true;
    r.receiveShadow = true;
    shed.add(r);
    group.add(shed);
  };

  addLowShed(-28, 1.5, 10.5, 15, 3.6);
  addLowShed(-30, 15.2, 11.8, 6.8, 3.4);

  return group;
}

/**
 * Covered walkways connecting Building 1, Building 2, and Building 3 into a harmonious campus courtyard.
 */
export function createConnectingWalkways(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'walkways';

  const makeCanopy = (
    x: number,
    z: number,
    lenX: number,
    lenZ: number,
    height = 3.4,
    roofMat: THREE.Material = mats.redAwning,
  ) => {
    const w = new THREE.Group();
    w.position.set(x, 0, z);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.16, lenZ), mats.concrete);
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    w.add(floor);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(lenX + 0.5, 0.22, lenZ + 0.5), roofMat);
    roof.position.y = height;
    roof.castShadow = true;
    roof.receiveShadow = true;
    w.add(roof);

    const colCount = Math.max(2, Math.floor(Math.max(lenX, lenZ) / 4.5) + 1);
    const colGeo = new THREE.CylinderGeometry(0.1, 0.12, height, 6);
    for (let i = 0; i < colCount; i++) {
      const t = colCount === 1 ? 0.5 : i / (colCount - 1);
      if (lenX >= lenZ) {
        const cx = -lenX / 2 + 0.6 + t * (lenX - 1.2);
        for (const sz of [-1, 1]) {
          const c = new THREE.Mesh(colGeo, mats.domeSteel);
          c.position.set(cx, height / 2, sz * (lenZ / 2 - 0.35));
          w.add(c);
        }
      } else {
        const cz = -lenZ / 2 + 0.6 + t * (lenZ - 1.2);
        for (const sx of [-1, 1]) {
          const c = new THREE.Mesh(colGeo, mats.domeSteel);
          c.position.set(sx * (lenX / 2 - 0.35), height / 2, cz);
          w.add(c);
        }
      }
    }
    g.add(w);
  };

  // Connector between Building 3 (west N-S wing) south end & Building 2 west end
  makeCanopy(-14.5, 51.5, 8.8, 9.5, 3.6, mats.redAwning);

  return g;
}

/**
 * Football Goals, pitch-side spectator tents (yellow/blue/purple matching reference),
 * Flagpole with animated Thai flag, school sign, parked cars, and road street lamps.
 */
export function createCampusProps(mats: CampusMaterials): {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
  flagBasePositions: Float32Array;
} {
  const group = new THREE.Group();
  group.name = 'campus_props';

  // 1. Two 3D Football Goals on North and South ends of the pitch
  const makeGoal = (x: number, z: number, facingNorth: boolean) => {
    const goal = new THREE.Group();
    goal.position.set(x, 0.08, z);
    if (facingNorth) goal.rotation.y = Math.PI;

    const gw = 6.2;
    const gh = 2.3;
    const gd = 1.6;
    const postGeo = new THREE.CylinderGeometry(0.08, 0.08, gh, 8);
    const barGeo = new THREE.CylinderGeometry(0.08, 0.08, gw, 8);
    barGeo.rotateZ(Math.PI / 2);

    const pL = new THREE.Mesh(postGeo, mats.wallWarmWhite);
    pL.position.set(-gw / 2, gh / 2, 0);
    goal.add(pL);
    const pR = new THREE.Mesh(postGeo, mats.wallWarmWhite);
    pR.position.set(gw / 2, gh / 2, 0);
    goal.add(pR);
    const cross = new THREE.Mesh(barGeo, mats.wallWarmWhite);
    cross.position.set(0, gh, 0);
    goal.add(cross);

    // Back net volume
    const net = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), mats.goalNet);
    net.position.set(0, gh / 2, -gd / 2);
    goal.add(net);

    tagZone(goal, 'field');
    return goal;
  };

  group.add(makeGoal(19, -35.8, false)); // North goal
  group.add(makeGoal(19, 15.8, true)); // South goal

  // 2. Pitch-side Spectator Tents/Canopies on the west edge of the football pitch (matching 3180_1d6c3446.png!)
  const makeTent = (x: number, z: number, w: number, d: number, mat: THREE.Material) => {
    const tent = new THREE.Group();
    tent.position.set(x, 0, z);
    const h = 2.8;
    const pGeo = new THREE.CylinderGeometry(0.08, 0.08, h, 6);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p = new THREE.Mesh(pGeo, mats.domeSteel);
        p.position.set(sx * (w / 2 - 0.25), h / 2, sz * (d / 2 - 0.25));
        tent.add(p);
      }
    }
    const top = new THREE.Mesh(createHipRoofGeometry(w + 0.5, d + 0.5, 1.35, Math.min(w, d) * 0.45), mat);
    top.position.y = h;
    top.castShadow = true;
    top.receiveShadow = true;
    tent.add(top);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.45, 0.65), mats.wood);
    bench.position.set(0, 0.28, 0);
    tent.add(bench);

    tagZone(tent, 'field');
    group.add(tent);
  };

  // Yellow center pavilion, two blue tents, one purple canopy
  makeTent(-0.5, -10.5, 5.2, 6.2, mats.tentYellow);
  makeTent(-0.6, -24.5, 3.8, 4.4, mats.tentBlue);
  makeTent(-0.6, 2.5, 3.8, 4.4, mats.tentBlue);
  makeTent(-0.5, 12.2, 3.6, 3.8, mats.tentPurple);

  // 3. Thai National Flagpole (near west center of pitch facing Building 1)
  const flagGroup = new THREE.Group();
  flagGroup.position.set(1.2, 0, -4.5);

  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.85, 0.45, 8), mats.wallWarmWhite);
  pedBase.position.y = 0.225;
  pedBase.receiveShadow = true;
  flagGroup.add(pedBase);

  const pedStep = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 0.5, 8), mats.trimTerracotta);
  pedStep.position.y = 0.7;
  flagGroup.add(pedStep);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 12.5, 10), mats.domeSteel);
  pole.position.y = 6.95;
  pole.castShadow = true;
  flagGroup.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), mats.tentYellow);
  finial.position.y = 13.3;
  flagGroup.add(finial);

  // Subdivided flag cloth for gentle breeze animation
  const flagGeo = new THREE.PlaneGeometry(3.2, 2.0, 14, 6);
  flagGeo.translate(1.6, 0, 0);
  const flagBasePositions = new Float32Array(flagGeo.attributes.position.array);
  const flagMesh = new THREE.Mesh(flagGeo, mats.flag);
  flagMesh.position.set(0.08, 12.0, 0);
  flagMesh.castShadow = true;
  flagGroup.add(flagMesh);
  group.add(flagGroup);

  // 4. School Sign Monument near NE main entrance corner
  const signGroup = new THREE.Group();
  signGroup.position.set(39, 0, -44);
  signGroup.rotation.y = Math.PI * 0.12;
  const signWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 0.55), mats.wallWarmWhite);
  signWall.position.y = 1.1;
  signWall.castShadow = true;
  signWall.receiveShadow = true;
  signGroup.add(signWall);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.65), mats.schoolSign);
  signFace.position.set(0, 1.15, 0.3);
  signGroup.add(signFace);
  const signFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.65), mats.schoolSign);
  signFaceBack.position.set(0, 1.15, -0.3);
  signFaceBack.rotation.y = Math.PI;
  signGroup.add(signFaceBack);
  group.add(signGroup);

  // 5. Composite Parked Cars (white/silver/red near dome south plaza & west road)
  const makeCar = (x: number, z: number, rotY: number, bodyMat: THREE.Material) => {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    car.rotation.y = rotY;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 4.1), bodyMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 2.1), bodyMat);
    cabin.position.set(0, 1.16, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.44, 2.16), mats.glassDark);
    windshield.position.set(0, 1.13, -0.15);
    car.add(windshield);

    const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.25, 1.25]) {
        const w = new THREE.Mesh(wheelGeo, mats.carTire);
        w.position.set(wx, 0.33, wz);
        car.add(w);
      }
    }
    group.add(car);
  };

  makeCar(-1.0, 48.0, Math.PI / 2, mats.carBodyWhite);
  makeCar(2.6, 48.0, Math.PI / 2, mats.carBodySilver);
  makeCar(29.5, 48.0, -Math.PI / 2, mats.carBodyWhite);
  makeCar(-5.2, -17, 0, mats.carBodyRed);
  makeCar(-5.2, -23, 0, mats.carBodyWhite);

  // 6. Road Street Lamps lining the internal road & eastern main road
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 6.2, 6);
  const armGeo = new THREE.BoxGeometry(1.2, 0.12, 0.12);
  const bulbGeo = new THREE.BoxGeometry(0.55, 0.14, 0.28);

  const addLamp = (x: number, z: number, armDir: number) => {
    const l = new THREE.Group();
    l.position.set(x, 0, z);
    const p = new THREE.Mesh(poleGeo, mats.lampPole);
    p.position.y = 3.1;
    p.castShadow = true;
    l.add(p);

    const a = new THREE.Mesh(armGeo, mats.lampPole);
    a.position.set(armDir * 0.55, 6.1, 0);
    l.add(a);

    const b = new THREE.Mesh(bulbGeo, mats.lampBulb);
    b.position.set(armDir * 0.98, 6.0, 0);
    l.add(b);
    group.add(l);
  };

  for (const lz of [-36, -16, 4, 24, 44]) {
    addLamp(41.8, lz, 1);
  }
  for (const lz of [-34, -8, 18]) {
    addLamp(-7.8, lz, 1);
  }
  for (const lx of [-18, 8, 30]) {
    addLamp(lx, -43.2, -1);
  }

  return { group, flagMesh, flagBasePositions };
}
