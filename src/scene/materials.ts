import * as THREE from 'three';
import type { ProceduralTextures } from './textures';

export interface CampusMaterials {
  wallCream: THREE.MeshStandardMaterial;
  wallWarmWhite: THREE.MeshStandardMaterial;
  wallBuilding3: THREE.MeshStandardMaterial;
  wallPlinth: THREE.MeshStandardMaterial;
  balconyRail: THREE.MeshStandardMaterial;
  trimTerracotta: THREE.MeshStandardMaterial;
  trimBlue: THREE.MeshStandardMaterial;
  trimTeal: THREE.MeshStandardMaterial;
  classroomBackWall: THREE.MeshStandardMaterial;
  terracottaRoof: THREE.MeshStandardMaterial;
  yellowRoof: THREE.MeshStandardMaterial;
  domeRoof: THREE.MeshStandardMaterial;
  domeSteel: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  lightMetalRoof: THREE.MeshStandardMaterial;
  tealAwning: THREE.MeshStandardMaterial;
  redAwning: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  roadLine: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  groundGrass: THREE.MeshStandardMaterial;
  pitchGrass: THREE.MeshStandardMaterial;
  courtFloor: THREE.MeshStandardMaterial;
  brickWall: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshPhysicalMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeCanopy: THREE.MeshStandardMaterial;
  carBodyWhite: THREE.MeshStandardMaterial;
  carBodySilver: THREE.MeshStandardMaterial;
  carBodyRed: THREE.MeshStandardMaterial;
  carTire: THREE.MeshStandardMaterial;
  flag: THREE.MeshStandardMaterial;
  schoolSign: THREE.MeshStandardMaterial;
  lampPole: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  domeLightFixture: THREE.MeshStandardMaterial;
  goalNet: THREE.MeshBasicMaterial;
  tentYellow: THREE.MeshStandardMaterial;
  tentBlue: THREE.MeshStandardMaterial;
  tentPurple: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  whiteFenceWall: THREE.MeshStandardMaterial;
  whiteFenceMetal: THREE.MeshStandardMaterial;
  allMaterials: THREE.Material[];
  dispose: () => void;
}

export function createCampusMaterials(tex: ProceduralTextures): CampusMaterials {
  const allMaterials: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    allMaterials.push(m);
    return m;
  };

  const wallCream = reg(
    new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.86, metalness: 0.02 }),
  );
  const wallWarmWhite = reg(
    new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.82, metalness: 0.02 }),
  );
  const wallBuilding3 = reg(
    new THREE.MeshStandardMaterial({ color: 0xf3ecda, roughness: 0.85, metalness: 0.02 }),
  );
  const wallPlinth = reg(
    new THREE.MeshStandardMaterial({ color: 0x9b968d, roughness: 0.92, metalness: 0.03 }),
  );
  const balconyRail = reg(
    new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.78, metalness: 0.04 }),
  );
  const trimTerracotta = reg(
    new THREE.MeshStandardMaterial({ color: 0xa64a32, roughness: 0.75, metalness: 0.05 }),
  );
  const trimBlue = reg(
    new THREE.MeshStandardMaterial({ color: 0x3b678a, roughness: 0.65, metalness: 0.08 }),
  );
  const trimTeal = reg(
    new THREE.MeshStandardMaterial({ color: 0x2f9b8c, roughness: 0.55, metalness: 0.14 }),
  );
  const classroomBackWall = reg(
    new THREE.MeshStandardMaterial({
      map: tex.classroomWindowStrip,
      roughness: 0.76,
      metalness: 0.08,
    }),
  );
  const terracottaRoof = reg(
    new THREE.MeshStandardMaterial({
      map: tex.terracottaTile,
      bumpMap: tex.terracottaTileBump,
      bumpScale: 0.14,
      roughness: 0.74,
      metalness: 0.05,
    }),
  );
  const yellowRoof = reg(
    new THREE.MeshStandardMaterial({
      map: tex.yellowTile,
      bumpMap: tex.terracottaTileBump,
      bumpScale: 0.1,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  const domeRoof = reg(
    new THREE.MeshStandardMaterial({
      map: tex.domeRoof,
      bumpMap: tex.domeRoofBump,
      bumpScale: 0.22,
      roughness: 0.42,
      metalness: 0.46,
      side: THREE.DoubleSide,
    }),
  );
  const domeSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd8dee4,
      roughness: 0.34,
      metalness: 0.78,
    }),
  );
  const slateRoof = reg(
    new THREE.MeshStandardMaterial({
      map: tex.slateMetalRoof,
      bumpMap: tex.slateMetalBump,
      bumpScale: 0.16,
      roughness: 0.48,
      metalness: 0.42,
    }),
  );
  const lightMetalRoof = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc2c8cf,
      bumpMap: tex.slateMetalBump,
      bumpScale: 0.12,
      roughness: 0.42,
      metalness: 0.52,
    }),
  );
  const tealAwning = reg(
    new THREE.MeshStandardMaterial({
      color: 0x30a193,
      roughness: 0.48,
      metalness: 0.28,
    }),
  );
  const redAwning = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc96c5a,
      roughness: 0.52,
      metalness: 0.22,
    }),
  );
  const asphalt = reg(
    new THREE.MeshStandardMaterial({
      map: tex.asphalt,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  const roadLine = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf4f2ec,
      roughness: 0.85,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const curb = reg(
    new THREE.MeshStandardMaterial({
      color: 0xdad5ca,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const concrete = reg(
    new THREE.MeshStandardMaterial({
      map: tex.concrete,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const groundGrass = reg(
    new THREE.MeshStandardMaterial({
      map: tex.groundGrass,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const pitchGrass = reg(
    new THREE.MeshStandardMaterial({
      map: tex.footballPitch,
      roughness: 0.92,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const courtFloor = reg(
    new THREE.MeshStandardMaterial({
      map: tex.courtFloor,
      roughness: 0.68,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const brickWall = reg(
    new THREE.MeshStandardMaterial({
      map: tex.brickWall,
      roughness: 0.88,
      metalness: 0.03,
    }),
  );
  const glassDark = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x263a49,
      roughness: 0.14,
      metalness: 0.18,
      reflectivity: 0.85,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );
  const treeTrunk = reg(
    new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.94, metalness: 0.0 }),
  );
  const treeCanopy = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff, // tinted per instance via setColorAt
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const carBodyWhite = reg(
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.25, metalness: 0.45 }),
  );
  const carBodySilver = reg(
    new THREE.MeshStandardMaterial({ color: 0xaab2bc, roughness: 0.28, metalness: 0.72 }),
  );
  const carBodyRed = reg(
    new THREE.MeshStandardMaterial({ color: 0xa93c35, roughness: 0.28, metalness: 0.42 }),
  );
  const carTire = reg(
    new THREE.MeshStandardMaterial({ color: 0x232629, roughness: 0.9, metalness: 0.05 }),
  );
  const flag = reg(
    new THREE.MeshStandardMaterial({
      map: tex.thaiFlag,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  const schoolSign = reg(
    new THREE.MeshStandardMaterial({
      map: tex.schoolSign,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const lampPole = reg(
    new THREE.MeshStandardMaterial({ color: 0x3f464e, roughness: 0.38, metalness: 0.78 }),
  );
  const lampBulb = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffc66e,
      emissiveIntensity: 0.05,
      roughness: 0.3,
    }),
  );
  const domeLightFixture = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xffdfa8,
      emissiveIntensity: 0.05,
      roughness: 0.3,
    }),
  );
  const goalNet = reg(
    new THREE.MeshBasicMaterial({
      color: 0xeef2f3,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    }),
  );
  const tentYellow = reg(
    new THREE.MeshStandardMaterial({ color: 0xe4d266, roughness: 0.72, metalness: 0.04 }),
  );
  const tentBlue = reg(
    new THREE.MeshStandardMaterial({ color: 0x4b74aa, roughness: 0.72, metalness: 0.04 }),
  );
  const tentPurple = reg(
    new THREE.MeshStandardMaterial({ color: 0x9c5b8c, roughness: 0.72, metalness: 0.04 }),
  );
  const wood = reg(
    new THREE.MeshStandardMaterial({ color: 0x805b3c, roughness: 0.88, metalness: 0.02 }),
  );
  const whiteFenceWall = reg(
    new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.8, metalness: 0.02 }),
  );
  const whiteFenceMetal = reg(
    new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.34, metalness: 0.58 }),
  );

  return {
    wallCream,
    wallWarmWhite,
    wallBuilding3,
    wallPlinth,
    balconyRail,
    trimTerracotta,
    trimBlue,
    trimTeal,
    classroomBackWall,
    terracottaRoof,
    yellowRoof,
    domeRoof,
    domeSteel,
    slateRoof,
    lightMetalRoof,
    tealAwning,
    redAwning,
    asphalt,
    roadLine,
    curb,
    concrete,
    groundGrass,
    pitchGrass,
    courtFloor,
    brickWall,
    glassDark,
    treeTrunk,
    treeCanopy,
    carBodyWhite,
    carBodySilver,
    carBodyRed,
    carTire,
    flag,
    schoolSign,
    lampPole,
    lampBulb,
    domeLightFixture,
    goalNet,
    tentYellow,
    tentBlue,
    tentPurple,
    wood,
    whiteFenceWall,
    whiteFenceMetal,
    allMaterials,
    dispose: () => {
      for (const m of allMaterials) m.dispose();
    },
  };
}
