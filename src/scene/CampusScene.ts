import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_ZONES, ZONE_MAP, type LightingPreset, type ZoneId } from './campusData';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import { createCampusMaterials, type CampusMaterials } from './materials';
import {
  createAcademicBuilding,
  createCampusProps,
  createConnectingWalkways,
  createCurvedDome,
  createNorthCampusBuildings,
} from './buildings';
import { createCampusEnvironment } from './environment';

export interface ProjectedLabel {
  id: ZoneId;
  x: number;
  y: number;
  visible: boolean;
}

export interface CampusSceneCallbacks {
  onSelectZone: (zoneId: ZoneId | null) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onContextLost: () => void;
}

// Module-level reusable math helpers (zero GC inside render loop)
const _vec3 = new THREE.Vector3();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class CampusScene {
  private container: HTMLElement;
  private callbacks: CampusSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextures;
  private mats: CampusMaterials;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private domeLights: THREE.PointLight[] = [];
  private fog: THREE.FogExp2;

  private flagMesh: THREE.Mesh;
  private flagBasePositions: Float32Array;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private inspectableRoots: THREE.Object3D[] = [];

  private transitionActive = false;
  private pointerDownPos = { x: 0, y: 0 };
  private disposed = false;

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private lastTickTime = 0;
  private elapsed = 0;
  private lastLabelUpdate = 0;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: CampusSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcce1ef);
    this.fog = new THREE.FogExp2(0xcce1ef, 0.0029);
    this.scene.fog = this.fog;

    // 3. Environment Reflection Map (RoomEnvironment on every device)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    pmrem.dispose();

    // 4. Camera
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 650);
    const overview = ZONE_MAP.get('overview')!;
    this.camera.position.set(...overview.cameraPos);

    // 5. OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...overview.targetPos);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.minDistance = 22;
    this.controls.maxDistance = 240;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitionActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // 6. Lighting Rig (warm key sun + cool hemisphere fill + subtle rim)
    this.hemiLight = new THREE.HemisphereLight(0xaad2f2, 0x627350, 0.85);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    this.sunLight.position.set(78, 92, 62);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    const d = 92;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xb8d4f0, 0.55);
    this.rimLight.position.set(-70, 42, -80);
    this.scene.add(this.rimLight);

    // Subtle interior warm lights inside the dome (illuminated strongly at dusk)
    for (const lx of [6, 18.5, 31]) {
      const pl = new THREE.PointLight(0xffcf88, 0, 34, 1.4);
      pl.position.set(lx, 6.2, 34);
      this.scene.add(pl);
      this.domeLights.push(pl);
    }

    // 7. Procedural Textures & Materials
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.mats = createCampusMaterials(this.textures);

    // 8. Build Campus Scene
    const envGroup = createCampusEnvironment(this.mats);
    this.scene.add(envGroup);

    // อาคารหมายเลข 1: 4 ชั้น, ย้ายไปตำแหน่งอาคารยาวหลังคาสีเทาด้านเหนือฝั่งขวา (X = 23, Z = -60)
    const building1 = createAcademicBuilding(this.mats, {
      zoneId: 'building1',
      length: 56,
      width: 11.5,
      floors: 4,
      floorHeight: 3.55,
      roofMaterial: this.mats.slateRoof,
      wallMaterial: this.mats.wallCream,
      trimMaterial: this.mats.trimBlue,
      ridgeHeight: 3.6,
      ridgeMaterial: this.mats.slateRoof,
      corridorSide: 'front', // +Z faces south toward the north road and football field
      addNumberPlaque: 'อาคาร 1',
    });
    building1.position.set(23, 0, -60);
    this.scene.add(building1);
    this.inspectableRoots.push(building1);

    // อาคารหมายเลข 2: 3 ชั้น, แนวนอนทิศใต้ (X = 10, Z = 59)
    const building2 = createAcademicBuilding(this.mats, {
      zoneId: 'building2',
      length: 52,
      width: 10.2,
      floors: 3,
      floorHeight: 3.55,
      roofMaterial: this.mats.terracottaRoof,
      wallMaterial: this.mats.wallCream,
      trimMaterial: this.mats.trimTerracotta,
      ridgeHeight: 4.0,
      corridorSide: 'back', // -Z faces north toward the dome & central courtyard
      addEastPorch: true,
      addNumberPlaque: 'อาคาร 2',
    });
    building2.position.set(10, 0, 59);
    this.scene.add(building2);
    this.inspectableRoots.push(building2);

    // อาคารหมายเลข 3: 3 ชั้น, เปลี่ยนจากอาคาร 1 เดิมแนวเหนือ-ใต้ฝั่งตะวันตก (X = -15, Z = 19)
    const building3 = createAcademicBuilding(this.mats, {
      zoneId: 'building3',
      length: 54,
      width: 11,
      floors: 3,
      floorHeight: 3.55,
      roofMaterial: this.mats.terracottaRoof,
      wallMaterial: this.mats.wallCream,
      trimMaterial: this.mats.trimTerracotta,
      ridgeHeight: 4.2,
      corridorSide: 'front', // after rotation.y = PI/2, +Z faces +X (east toward football field)
      addNumberPlaque: 'อาคาร 3',
    });
    building3.position.set(-15, 0, 19);
    building3.rotation.y = Math.PI / 2; // Run North-South along Z
    this.scene.add(building3);
    this.inspectableRoots.push(building3);

    // โดมหลังคาโค้งสีส้มอิฐ (ด้านขวาล่าง, X = 18.5, Z = 32.8)
    const dome = createCurvedDome(this.mats);
    dome.position.set(18.5, 0, 32.8);
    this.scene.add(dome);
    this.inspectableRoots.push(dome);

    // หอประชุมและอาคารฝั่งตะวันตกเฉียงเหนือ
    const northBldgs = createNorthCampusBuildings(this.mats);
    this.scene.add(northBldgs);
    this.inspectableRoots.push(northBldgs);

    // ทางเดินเชื่อมระหว่างอาคาร 3 และอาคาร 2
    const walkways = createConnectingWalkways(this.mats);
    this.scene.add(walkways);

    // เสาประตู เสาธง ซุ้มริมสนาม ป้ายโรงเรียน รถยนต์ เสาไฟถนน
    const { group: propsGroup, flagMesh, flagBasePositions } = createCampusProps(
      this.mats,
    );
    this.scene.add(propsGroup);
    this.flagMesh = flagMesh;
    this.flagBasePositions = flagBasePositions;

    // Include pitch mesh in inspectable targets
    envGroup.traverse((obj) => {
      if (obj.userData.zoneId === 'field') this.inspectableRoots.push(obj);
    });

    // 9. Pre-compile shaders on real GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 10. Events
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Apply initial daytime look & start render loop (flag gently waves on GPU; on-demand on software GL)
    this.setLighting('day');
    this.lastTickTime = performance.now();
    this.updateLabels(true);
    this.requestRender();
  }

  public focusZone(zoneId: ZoneId) {
    const zone = ZONE_MAP.get(zoneId);
    if (!zone) return;
    _targetCam.set(...zone.cameraPos);
    _targetLook.set(...zone.targetPos);
    if (this.isSoftwareGl) {
      this.camera.position.copy(_targetCam);
      this.controls.target.copy(_targetLook);
      this.controls.update();
      this.updateLabels(true);
      this.requestRender();
    } else {
      this.transitionActive = true;
      this.requestRender();
    }
  }

  public setLighting(preset: LightingPreset) {
    if (preset === 'day') {
      this.scene.background = new THREE.Color(0xcce1ef);
      this.fog.color.setHex(0xcce1ef);
      this.fog.density = 0.0028;
      this.sunLight.color.setHex(0xfff1d6);
      this.sunLight.intensity = 2.1;
      this.sunLight.position.set(78, 92, 62);
      this.hemiLight.color.setHex(0xb4d8f6);
      this.hemiLight.groundColor.setHex(0x637652);
      this.hemiLight.intensity = 0.85;
      this.rimLight.color.setHex(0xbcd8f4);
      this.rimLight.intensity = 0.55;
      this.renderer.toneMappingExposure = 1.06;
      this.mats.lampBulb.emissiveIntensity = 0.04;
      this.mats.domeLightFixture.emissiveIntensity = 0.04;
      for (const pl of this.domeLights) pl.intensity = 0;
    } else if (preset === 'golden') {
      this.scene.background = new THREE.Color(0xf0caa0);
      this.fog.color.setHex(0xe8bd92);
      this.fog.density = 0.0033;
      this.sunLight.color.setHex(0xffc37b);
      this.sunLight.intensity = 2.45;
      this.sunLight.position.set(-95, 36, 72);
      this.hemiLight.color.setHex(0xffd6b2);
      this.hemiLight.groundColor.setHex(0x52453a);
      this.hemiLight.intensity = 0.65;
      this.rimLight.color.setHex(0x7ca2cc);
      this.rimLight.intensity = 0.5;
      this.renderer.toneMappingExposure = 1.02;
      this.mats.lampBulb.emissiveIntensity = 0.65;
      this.mats.domeLightFixture.emissiveIntensity = 0.4;
      for (const pl of this.domeLights) pl.intensity = 10;
    } else {
      // dusk
      this.scene.background = new THREE.Color(0x1f2e47);
      this.fog.color.setHex(0x1f2e47);
      this.fog.density = 0.0036;
      this.sunLight.color.setHex(0x7e9fd0);
      this.sunLight.intensity = 0.85;
      this.sunLight.position.set(-60, 48, -70);
      this.hemiLight.color.setHex(0x415b85);
      this.hemiLight.groundColor.setHex(0x212936);
      this.hemiLight.intensity = 0.55;
      this.rimLight.color.setHex(0xe08f5a);
      this.rimLight.intensity = 0.35;
      this.renderer.toneMappingExposure = 1.08;
      this.mats.lampBulb.emissiveIntensity = 2.6;
      this.mats.domeLightFixture.emissiveIntensity = 2.2;
      for (const pl of this.domeLights) pl.intensity = 52;
    }
    this.requestRender();
  }

  public setWireframe(enabled: boolean) {
    for (const mat of this.mats.allMaterials) {
      if ('wireframe' in mat && mat !== this.mats.goalNet) {
        (mat as THREE.MeshStandardMaterial).wireframe = enabled;
      }
    }
    this.requestRender();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // ignore orbit drags

    const zoneId = this.pickZone(e);
    if (zoneId) {
      this.callbacks.onSelectZone(zoneId);
      this.focusZone(zoneId);
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.isSoftwareGl) return;
    const zoneId = this.pickZone(e);
    this.renderer.domElement.style.cursor = zoneId ? 'pointer' : 'grab';
  };

  private pickZone(e: PointerEvent): ZoneId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.inspectableRoots, true);
    for (const hit of hits) {
      const z = hit.object.userData.zoneId as ZoneId | undefined;
      if (z) return z;
    }
    return null;
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.updateLabels(true);
    this.requestRender();
  }

  private updateFlag(dt: number) {
    this.elapsed += dt;
    const pos = this.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.flagBasePositions;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const weight = Math.min(1, bx / 3.2);
      const wave =
        Math.sin(bx * 2.2 - this.elapsed * 3.8 + by * 0.4) * 0.18 * weight;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;
    this.flagMesh.geometry.computeVertexNormals();
  }

  private updateLabels(force = false) {
    const now = performance.now();
    if (!force && now - this.lastLabelUpdate < 40) return;
    this.lastLabelUpdate = now;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const labels: ProjectedLabel[] = [];

    for (const z of CAMPUS_ZONES) {
      if (!z.labelAnchor) continue;
      _vec3.set(...z.labelAnchor);
      _vec3.project(this.camera);
      const visible = _vec3.z >= -1 && _vec3.z <= 1;
      labels.push({
        id: z.id,
        x: (_vec3.x * 0.5 + 0.5) * width,
        y: (-_vec3.y * 0.5 + 0.5) * height,
        visible: visible && _vec3.x > -1.05 && _vec3.x < 1.05 && _vec3.y > -1.05 && _vec3.y < 1.05,
      });
    }
    this.callbacks.onLabelsUpdate(labels);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private requestRender() {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame((now) => {
      if (this.disposed) return;
      this.renderDirty = false;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickTime) / 1000));
      this.lastTickTime = now;

      let keepGoing = false;

      if (this.transitionActive) {
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCam.x, 4.6, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCam.y, 4.6, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCam.z, 4.6, dt);
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _targetLook.x, 4.6, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _targetLook.y, 4.6, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _targetLook.z, 4.6, dt);
        const dist =
          this.camera.position.distanceToSquared(_targetCam) +
          this.controls.target.distanceToSquared(_targetLook);
        if (dist < 0.08) {
          this.transitionActive = false;
        } else {
          keepGoing = true;
        }
      }

      if (!this.isSoftwareGl) {
        this.updateFlag(dt);
        keepGoing = true;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.updateLabels(this.transitionActive);

      const done = () => {
        this.renderBusy = false;
        if (this.disposed) return;
        if (this.renderDirty || keepGoing) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.controls.dispose();

    const env = this.scene.environment;
    if (env) env.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });

    this.mats.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
