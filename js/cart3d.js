import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeCartHeaderTexture,
  makeDrawerLabelTexture,
  makeMonitorScreenTexture,
  makeEcoFlowScreenTexture,
  makeRelayFaceplateTexture,
  makePerforatedMetalTexture,
  makeStudioFloorTexture,
} from './textures.js?v=5.0';

/**
 * 1:1 Exact Millimeter Coordinate System (Machan EMB3741 + SolidWorks v4):
 * - 1 Three.js unit = 1 meter (mm(v) = v / 1000)
 * - Origin (0, 0, 0) in CAD = Floor (Y=0), Width Center (X=0), Cabinet Rear Face (Z=0)
 * - Cabinet body: X = -415.5..+415.5 (831 mm), Y = 150..1106 (956 mm), Z = 0..440 (440 mm)
 * - Three.js Z centers cabinet depth (440 mm) around 0 -> threeZ = (z_mm - 220) / 1000
 */
const mm = (v) => v / 1000;
const posMM = (x, y, z) => [x / 1000, y / 1000, (z - 220) / 1000];
const vecMM = (x, y, z) => new THREE.Vector3(x / 1000, y / 1000, (z - 220) / 1000);

const COL_X = [-236, -118, 0, 118, 236]; // Real 595 mm tray width: 5 bins × 118 mm pitch (108 mm inner bin)
const ROW_Y = [942, 864, 786, 708, 630, 552, 474]; // 7 rows × 78 mm pitch (72 mm bin height), divider at Y=434 mm

// Real 1:1 Lower Bay Inner Compartment: 600 × 245 × 400 mm (X: -300..+300, Y: 185..430, Z: 15..415)
// 3 Front-to-Back TS35 DIN Rails (X = -245, -135, -25) separated by 2× Slotted Wire Duct 25×25 (X = -190, -80)
// Waveshare Relay (D) rotated 90° (90 mm wide × 175 mm deep × 40 mm tall) — zero collision with walls or EcoFlow (+55..+289)!
const RELAY_SLOTS = [
  { id: 1, x: -245, z: 295 }, // Col 1 Front
  { id: 2, x: -135, z: 295 }, // Col 2 Front
  { id: 3, x: -25,  z: 295 }, // Col 3 Front
  { id: 4, x: -245, z: 110 }, // Col 1 Rear
  { id: 5, x: -135, z: 110 }, // Col 2 Rear
];

export const COMPONENTS_META = [
  {
    id: 'aio',
    name: 'คอม AIO 15.6" iDEETECH I156-PIF (Intel N100)',
    dim: '390 × 247.6 × 68 mm · N100 / RAM 8GB / SSD 128GB · IP65 · RS-485 ×2 · ฿34,133 (The Best Plus)',
    desc: 'ติดเสาจอ BAILIDA SXP: จอยึดแผ่น VESA 100×100 ด้วยน็อต 4 ตัว, แขนจอยึดหน้าแปลนเสา 4 ตัว, แคลมป์เสายึดแผงหลังรถ 4 ตัว · RS-485 ในตัวต่อบอร์ด ID1→ID5 · ไฟเลี้ยงจากอะแดปเตอร์ AC เสียบ EcoFlow',
    img: 'img/monitor.jpg',
    camPos: [0.58, 1.44, 0.94],
    target: posMM(0, 1345, 110),
    labelPos: posMM(0, 1500, 110),
    group: 'cart',
  },
  {
    id: 'scanner',
    name: 'Honeywell Voyager XP 1470g + ขาตั้ง',
    dim: '169 × 62 × 82 mm · ฿3,490 (Advice) · มุมขวาบนท็อปรถ',
    desc: 'สแกนเนอร์บาร์โค้ด 2D พร้อมขาตั้ง ฐานขาตั้งยึดแผ่นรองบนท็อปรถด้วยน็อต 4 ตัว ร้อยสาย USB เข้าเสา SXP ต่อตรงกับคอม AIO 15.6"',
    img: null,
    icon: '🔫',
    camPos: [0.68, 1.38, 0.56],
    target: posMM(290, 1190, 120),
    labelPos: posMM(290, 1300, 120),
    group: 'cart',
  },
  {
    id: 'ecoflow',
    name: 'EcoFlow RIVER 3 Plus',
    dim: '234 × 232 × 146 mm · 286Wh LiFePO4 · UPS <10ms · 4.7 kg · ฿10,990 (Advice A0179874)',
    desc: 'ชาร์จ 0→100% ใน 60 นาที วางช่องล่างขวาบนแท่นล็อกสแตนเลส (ยึดพื้นรถน็อต M5 ×4) หันหน้าจอออกฝาหน้า พร้อมสายรัดกันเลื่อน 2 เส้น',
    img: 'img/ecoflow.jpg',
    camPos: [0.48, 0.44, 0.88],
    target: posMM(172, 265, 290),
    labelPos: posMM(172, 368, 290),
    group: 'power',
  },
  {
    id: 'psu12v',
    name: 'Delta EADP-120GRA (12V 10A)',
    dim: '155 × 40 × 70 mm · ฿1,200 (Beelieve) · สำรอง Mean Well EDR-120-12 ~฿950',
    desc: 'อะแดปเตอร์ 12V 10A วางด้านหลัง EcoFlow (เว้นช่องลม ~50 mm) ในประกับ U-cradle ยึดพื้นน็อต M4 ×4 แปลงไฟ AC จาก EcoFlow เป็น 12V จ่ายเข้ากล่องฟิวส์ WP-665A2',
    img: null,
    icon: '⚡',
    camPos: [0.42, 0.44, -0.78],
    target: posMM(172, 212, 75),
    labelPos: posMM(172, 280, 75),
    group: 'power',
  },
  {
    id: 'relays',
    name: 'Waveshare Relay (D) ×5 (ราง DIN 3 แถว)',
    dim: '90 × 175 × 40 mm ×5 · ฿9,925 · Standby ~2W (เทียบ PLC 50W)',
    desc: 'วางช่องล่างซ้ายบนราง DIN 3 แถว (ยึดพื้นด้วยน็อต) คั่นด้วยราง Wire Duct 25×25 mm ×2 เส้น · RS-485 ต่อเรียง ID1→ID2→ID3→ID4→ID5 · กลอน 1–7 = B1, 8–14 = B2, 15–21 = B3, 22–28 = B4, 29–35 = B5',
    img: 'img/relay.jpg',
    camPos: [-0.46, 0.56, 0.80],
    target: posMM(-140, 218, 210),
    labelPos: posMM(-140, 290, 210),
    group: 'power',
  },
  {
    id: 'fusebox',
    name: 'กล่องฟิวส์ 12 ช่อง WP-665A2 (GND+LED)',
    dim: '85 × 138 × 37 mm · ฿700 ราคาปกติ (SPE บ้านหม้อ) · 12–32VDC 100A',
    desc: 'วางราง 3 ด้านหลังบอร์ด B3 มีบัส GND ทองเหลืองในตัว + LED แจ้งขาด: F1–F5 (2A บอร์ด), F6–F10 (5A กลอน), F11 (1A พัดลม Sunon), F12 สำรอง',
    img: null,
    icon: '🧰',
    camPos: [-0.14, 0.46, -0.76],
    target: posMM(-25, 214, 110),
    labelPos: posMM(-25, 290, 110),
    group: 'power',
  },
  {
    id: 'fan80',
    name: 'พัดลม Sunon 80×80×25 mm 12V',
    dim: '80 × 80 × 25 mm · 2 Ball Bearing · ฿188 (ES Components) · ฟิวส์ F11',
    desc: 'เจาะช่องเปิดจริงบนฝาหลังฝั่งซ้าย (X:-150, Y:290) พร้อมตะแกรงเหล็กชุบโครเมียม ดูดลมร้อนออกด้านหลัง ดึงไฟจาก F11 + GND',
    img: null,
    icon: '🌀',
    camPos: [-0.30, 0.42, -0.82],
    target: posMM(-150, 290, 10),
    labelPos: posMM(-150, 360, 10),
    group: 'power',
  },
  {
    id: 'grommet',
    name: 'รูยางกันบาด + ขอแขวนสาย AC (ฝาหลัง)',
    dim: 'Cable Grommet + Rear Hook + ปลั๊ก 3 ขา · ตัด C14 และสวิตช์แดงออก',
    desc: 'ฝาหลังจริง (X:+195 หลัง EcoFlow): ลอดสายชาร์จ AC ผ่านรูยางกันบาดคล้องขอแขวนด้านหลังพร้อมหัวปลั๊ก 3 ขา',
    img: null,
    icon: '🔌',
    camPos: [0.42, 0.44, -0.86],
    target: posMM(195, 325, -15),
    labelPos: posMM(195, 465, -15),
    group: 'power',
  },
  {
    id: 'locks',
    name: 'กลอนเหล็ก XG-07A/C 12V 4 สาย ×35 ตัว',
    dim: '73.5 × 58 × 13.5 mm · ฿6,475 (฿185×35 เอส. สมาร์ทเทค)',
    desc: 'ลิ้นชักแยก 5 ใบต่อชั้น (ID1–ID5) แต่ละใบมีรางสไลด์คู่ของตัวเอง กลอนแต่ละตัวยึดแท่นหลังชั้นด้วยน็อต 2 ตัว ล็อกขอสไตรค์ของลิ้นชักตัวเองเท่านั้น · สาย แดง→NO, ดำ→GND รวม, ขาว→DI, น้ำเงิน→DGND รวม · ปลั๊ก 12-Pin 1 ชุด/ชั้น',
    img: 'img/lock.jpg',
    camPos: [-0.46, 0.88, -1.04],
    target: posMM(-118, 708, 65),
    labelPos: posMM(-118, 965, 65),
    group: 'power',
  },
];

export class EMB3741Viewer {
  constructor(stageEl, labelsEl, onSelectComponent) {
    this.stageEl = stageEl;
    this.labelsEl = labelsEl;
    this.onSelectComponent = onSelectComponent;

    // Exact 1:1 Machan / BAILIDA EMB3741 dimensions (meters)
    this.W = mm(831);
    this.D = mm(440);
    this.topD = mm(482);
    this.H = mm(1106);
    this.baseY = mm(150);

    this.state = {
      xray: false,
      drawer18Open: false,
      doorOpen: false,
      backRemoved: false,
      showLabels: false,
      showDims: false,
      animateFlow: true,
      powerMode: 'adp',
      lighting: 'bright',
      wireVis: {
        v12: true,
        gnd: true,
        ac: true,
        rs485: true,
        hdmi: true,
        sensor: true,
      },
    };

    this.drawers = [];
    this.shellMeshes = [];
    this.backPanelGroup = null;
    this.doorPivot = null;
    this.fanRotor = null;
    this.dimsGroup = null;
    this.wireGroups = { v12: [], gnd: [], ac: [], rs485: [], hdmi: [], sensor: [] };
    this.flowPulses = [];
    this.relayLeds = [];
    this.labelEls = new Map();
    this.pickables = [];
    this.selectedCompId = null;

    this.camAnim = null;
    this.clock = new THREE.Clock();

    this._initScene();
    this._initMaterials();
    this._buildCart();
    this._buildElectronics();
    this._buildWires();
    this._buildDimensionLines();
    this._initLabels();
    this._initEvents();
    this._animate();
  }

  _initScene() {
    this.scene = new THREE.Scene();

    const w = this.stageEl.clientWidth || 900;
    const h = this.stageEl.clientHeight || 650;

    // 34 deg lens (less perspective distortion = true CAD/product photography proportions!)
    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.05, 30);
    this.camera.position.set(1.78, 1.34, 2.38);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.stageEl.prepend(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x8a95ab, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    this.keyLight.position.set(2.4, 3.6, 2.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 10;
    const s = 1.65;
    this.keyLight.shadow.camera.left = -s;
    this.keyLight.shadow.camera.right = s;
    this.keyLight.shadow.camera.top = s;
    this.keyLight.shadow.camera.bottom = -s;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.015;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xdbeafe, 0.7);
    this.fillLight.position.set(-2.6, 1.8, -1.8);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.5);
    this.rimLight.position.set(0.2, 2.2, -2.8);
    this.scene.add(this.rimLight);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.ShadowMaterial({ opacity: 0.24 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.0005;
    shadowPlane.receiveShadow = true;
    this.scene.add(shadowPlane);

    const floorDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({
        map: makeStudioFloorTexture(),
        transparent: true,
        depthWrite: false,
      })
    );
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.y = 0.001;
    this.scene.add(floorDisc);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 0.42;
    this.controls.maxDistance = 5.0;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.set(0, 0.73, 0);
    this.controls.update();
  }

  _initMaterials() {
    this.mat = {
      absWhite: new THREE.MeshPhysicalMaterial({
        color: 0xf4f6f9,
        roughness: 0.26,
        metalness: 0.04,
        clearcoat: 0.35,
        clearcoatRoughness: 0.22,
      }),
      absShell: new THREE.MeshPhysicalMaterial({
        color: 0xf0f3f7,
        roughness: 0.28,
        metalness: 0.05,
        clearcoat: 0.28,
        clearcoatRoughness: 0.26,
        transparent: false,
        opacity: 1,
      }),
      absWorktop: new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.22,
        metalness: 0.03,
        clearcoat: 0.42,
        clearcoatRoughness: 0.18,
      }),
      anodizedDark: new THREE.MeshStandardMaterial({ color: 0x2c3340, metalness: 0.72, roughness: 0.34 }),
      rubberDark: new THREE.MeshStandardMaterial({ color: 0x1a1e26, metalness: 0.05, roughness: 0.88 }),
      tprGrey: new THREE.MeshStandardMaterial({ color: 0x5c6470, metalness: 0.05, roughness: 0.78 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.16 }),
      brushedSteel: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.86, roughness: 0.28 }),
      galvanizedSteel: new THREE.MeshStandardMaterial({ color: 0xb5bec9, metalness: 0.84, roughness: 0.34 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd6a847, metalness: 0.9, roughness: 0.24 }),
      drawerBin: new THREE.MeshPhysicalMaterial({
        color: 0xeef2f7,
        roughness: 0.34,
        metalness: 0.02,
        transparent: true,
        opacity: 0.90,
      }),
      redBrake: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.08 }),
      ecoflowBody: new THREE.MeshStandardMaterial({ color: 0x1f232c, roughness: 0.42, metalness: 0.16 }),
      ecoflowTrim: new THREE.MeshStandardMaterial({ color: 0x4b5362, roughness: 0.36, metalness: 0.35 }),
      aioBody: new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.30, metalness: 0.65 }),
      relayCase: new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.44, metalness: 0.14 }),
      phoenixGreen: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.38, metalness: 0.06 }),
      racewayGrey: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.12 }),
      smokedCover: new THREE.MeshPhysicalMaterial({
        color: 0x334155,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.38,
      }),
      blueMount: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4, metalness: 0.08 }),
    };
  }

  /**
   * Hex bolt / screw heads as one InstancedMesh (positions in parent-local meters, axis = bolt direction)
   */
  _addBoltHeads(parent, positions, axis = 'y', rMM = 3.5, hMM = 2.5, mat = null) {
    if (!positions.length) return null;
    const geo = new THREE.CylinderGeometry(mm(rMM), mm(rMM), mm(hMM), 6);
    if (axis === 'x') geo.rotateZ(Math.PI / 2);
    if (axis === 'z') geo.rotateX(Math.PI / 2);
    const inst = new THREE.InstancedMesh(geo, mat || this.mat.chrome, positions.length);
    const m4 = new THREE.Matrix4();
    positions.forEach((p, i) => {
      m4.makeTranslation(p[0], p[1], p[2]);
      inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
    return inst;
  }

  _registerPickable(obj, compId) {
    obj.traverse((child) => {
      if (child.isMesh) child.userData.compId = compId;
    });
    this.pickables.push({ object: obj, compId });
  }

  _buildCart() {
    this.cartRoot = new THREE.Group();
    this.scene.add(this.cartRoot);

    const { W, D, topD, H } = this;

    // 1. FOUR REALISTIC BAILIDA Ø125mm WHITE-SHROUDED HOSPITAL CASTERS (Wheelbase 568.6 × 270 mm)
    // Exact BAILIDA EMB3741 factory setup: 2× Front Total Lock (Red) + 1× Rear-Left Directional (Green) + 1× Rear-Right Free Swivel
    for (const [cx, cz, pedalMode] of [
      [-284.3, 355, 'brake'],
      [284.3,  355, 'brake'],
      [-284.3, 85,  'dir'],
      [284.3,  85,  'free'],
    ]) {
      const caster = this._createMedicalCaster(pedalMode);
      caster.position.set(...posMM(cx, 0, cz));
      this.cartRoot.add(caster);
    }

    // 2. SOLID POWDER-COATED BASE CHASSIS (Y = 150..185 mm = 35 mm thick, clean wrap bumper)
    const baseChassis = new THREE.Mesh(
      new RoundedBoxGeometry(W + mm(6), mm(35), D + mm(6), 3, 0.006),
      this.mat.absWhite
    );
    baseChassis.position.set(...posMM(0, 167.5, 220));
    baseChassis.castShadow = true;
    baseChassis.receiveShadow = true;
    this.cartRoot.add(baseChassis);

    // Subtle dark rubber wrap-around bumper strip on lower perimeter
    const bumper = new THREE.Mesh(
      new RoundedBoxGeometry(W + mm(16), mm(14), D + mm(16), 3, 0.006),
      this.mat.anodizedDark
    );
    bumper.position.set(...posMM(0, 156, 220));
    bumper.castShadow = true;
    this.cartRoot.add(bumper);

    // 3. FOUR ROUNDED HOSPITAL-GRADE CORNER EXTRUSIONS (BAILIDA sleek light-grey/silver aluminum, Y = 185..1074 mm)
    const colH = mm(889);
    const colY = 185 + 889 / 2;
    const cornerMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe2ea,
      roughness: 0.30,
      metalness: 0.25,
      clearcoat: 0.32,
    });
    const postGeo = new RoundedBoxGeometry(mm(32), colH, mm(32), 4, 0.010);
    for (const [px, pz] of [
      [-415.5 + 16, 440 - 16],
      [415.5 - 16, 440 - 16],
      [-415.5 + 16, 16],
      [415.5 - 16, 16],
    ]) {
      const post = new THREE.Mesh(postGeo, cornerMat);
      post.position.set(...posMM(px, colY, pz));
      post.castShadow = true;
      post.receiveShadow = true;
      this.cartRoot.add(post);
    }

    // 4. LEFT & RIGHT SIDE PANELS (wall thickness 30 mm -> inner width 771 mm)
    const sideGeo = new RoundedBoxGeometry(mm(26), colH, mm(382), 2, 0.003);
    for (const sx of [-415.5 + 15, 415.5 - 15]) {
      const panel = new THREE.Mesh(sideGeo, this.mat.absShell);
      panel.position.set(...posMM(sx, colY, 220));
      panel.castShadow = true;
      panel.receiveShadow = true;
      this.cartRoot.add(panel);
      this.shellMeshes.push(panel);
    }

    // 5. INTERNAL HORIZONTAL SHELF DIVIDER AT Y = 434 mm (EXACT 245 mm inner lower bay height: Y = 185..430 mm!)
    // Leaves a 32 mm rear wiring slot (Z = 15..47) for lock harnesses dropping cleanly to lower bay!
    const divider = new THREE.Mesh(new THREE.BoxGeometry(mm(771), mm(8), mm(380)), this.mat.brushedSteel);
    divider.position.set(...posMM(0, 434, 237));
    divider.receiveShadow = true;
    this.cartRoot.add(divider);

    // 6. MOLDED ABS WORKTOP + RAISED 3-SIDED SAFETY RIM (Y = 1074..1106 mm, rear lip to 1140.2 mm)
    const topDeck = new THREE.Mesh(new RoundedBoxGeometry(W + mm(14), mm(32), topD, 4, 0.01), this.mat.absWorktop);
    topDeck.position.set(...posMM(0, 1090, 220));
    topDeck.castShadow = true;
    topDeck.receiveShadow = true;
    this.cartRoot.add(topDeck);

    const topMat = new THREE.Mesh(
      new RoundedBoxGeometry(W - mm(64), mm(3), topD - mm(64), 2, 0.002),
      new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.72, metalness: 0.02 })
    );
    topMat.position.set(...posMM(0, 1106.5, 226));
    topMat.receiveShadow = true;
    this.cartRoot.add(topMat);

    // Raised Rear Lip (to exact 1140.2 mm)
    const rearLip = new THREE.Mesh(
      new RoundedBoxGeometry(W + mm(14), mm(34.2), mm(20), 3, 0.006),
      this.mat.absWorktop
    );
    rearLip.position.set(...posMM(0, 1106 + 34.2 / 2 - 1, -11));
    rearLip.castShadow = true;
    this.cartRoot.add(rearLip);

    for (const sx of [-415.5 - 1, 415.5 + 1]) {
      const sLip = new THREE.Mesh(
        new RoundedBoxGeometry(mm(16), mm(22), topD - mm(12), 3, 0.005),
        this.mat.absWorktop
      );
      sLip.position.set(...posMM(sx, 1106 + 10, 220));
      sLip.castShadow = true;
      this.cartRoot.add(sLip);
    }

    // 7. LEFT-SIDE PUSH HANDLE (C02: extends 41.5 mm left to total 872.5 mm)
    const handleGroup = this._createPushHandle(-1);
    handleGroup.position.set(...posMM(-415.5 - 4, 1042, 220));
    this.cartRoot.add(handleGroup);

    // 8. FRONT HEADER FASCIA (C15: Y = 986..1074 mm = 88 mm, Master Key Lock at X = 357 mm)
    const headerBar = new THREE.Mesh(new THREE.BoxGeometry(mm(771), mm(88), mm(20)), [
      this.mat.absWhite,
      this.mat.absWhite,
      this.mat.absWhite,
      this.mat.absWhite,
      new THREE.MeshPhysicalMaterial({ map: makeCartHeaderTexture(), roughness: 0.28, metalness: 0.06, clearcoat: 0.3 }),
      this.mat.absWhite,
    ]);
    headerBar.position.set(...posMM(0, 1030, 430));
    headerBar.castShadow = true;
    this.cartRoot.add(headerBar);

    const lockRing = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.008, 24), this.mat.chrome);
    lockRing.rotation.x = Math.PI / 2;
    lockRing.position.set(...posMM(357, 1030, 442));
    this.cartRoot.add(lockRing);

    const keySlot = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.010, 0.004), this.mat.rubberDark);
    keySlot.position.set(...posMM(357, 1030, 446));
    this.cartRoot.add(keySlot);

    // Front Full-Height Side Cheeks flanking the exact 600 mm drawer + lower door opening (X = ±300 .. ±385.5)
    for (const tx of [-342.75, 342.75]) {
      const trim = new THREE.Mesh(new RoundedBoxGeometry(mm(85.5), mm(801), mm(18), 2, 0.003), this.mat.absShell);
      trim.position.set(...posMM(tx, 185 + 801 / 2, 431));
      trim.castShadow = true;
      trim.receiveShadow = true;
      this.cartRoot.add(trim);
      this.shellMeshes.push(trim);
    }

    // 9. 35 REAL-PROPORTION MOLDED ABS MEDICATION BINS ON 7 SLIDING TRAYS
    // Real caliper/tape measurements: Tray = 595 × 72 × 410 mm (Bin inner depth 325 mm + rear lock deck 90 mm -> ~35 mm clearance behind trays!)
    const dw = mm(110);
    const dh = mm(70);
    const dd = mm(325);

    // v5: Each row = FIXED SHELF (bolted to cabinet frame) + 5 INDEPENDENT BIN DRAWERS (ID1–ID5)
    // Every bin has its OWN pair of mini ball-bearing slides + its OWN rear strike -> each lock locks only its own bin
    const shelfMat = this.mat.galvanizedSteel;
    const DIV_X = [-295, -177, -59, 59, 177, 295]; // 1.5 mm vertical dividers between bins (pitch 118 mm)
    const shelfBolts = [];
    const slideFixScrews = [];
    for (let r = 0; r < 7; r++) {
      const y0 = ROW_Y[r];
      // Fixed shelf floor plate (594 × 2 × 318 mm, Z = 110..428)
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(mm(594), mm(2), mm(318)), shelfMat);
      shelf.position.set(...posMM(0, y0 - 37, 269));
      shelf.receiveShadow = true;
      this.cartRoot.add(shelf);
      // Vertical dividers / slide carriers between bins
      for (const dx of DIV_X) {
        const outer = Math.abs(dx) > 290;
        const div = new THREE.Mesh(new THREE.BoxGeometry(mm(outer ? 3 : 1.5), mm(66), mm(318)), shelfMat);
        div.position.set(...posMM(dx + (outer ? Math.sign(dx) * 1.5 : 0), y0 - 3, 269));
        this.cartRoot.add(div);
      }
      // L-brackets: shelf side plates -> cabinet frame (2 per side) with bolts both ends
      for (const sgn of [-1, 1]) {
        for (const bz of [70, 400]) {
          const br = new THREE.Mesh(new THREE.BoxGeometry(mm(88), mm(3), mm(20)), shelfMat);
          br.position.set(...posMM(sgn * 342, y0 - 37, bz));
          this.cartRoot.add(br);
          shelfBolts.push(posMM(sgn * 312, y0 - 35, bz), posMM(sgn * 376, y0 - 35, bz));
        }
      }
      // Horizontal rear lock mounting deck (595 × 4 × 90 mm) behind each row (fixed)
      const lockDeck = new THREE.Mesh(new THREE.BoxGeometry(mm(595), mm(4), mm(90)), this.mat.absWhite);
      lockDeck.position.set(...posMM(0, y0 - 34, 67));
      this.cartRoot.add(lockDeck);
      // Fixed slide members (2 per bin) on divider faces + 3 screws each
      for (let c = 0; c < 5; c++) {
        for (const sgn of [-1, 1]) {
          const sx = COL_X[c] + sgn * 57.5;
          const fixed = new THREE.Mesh(new THREE.BoxGeometry(mm(2), mm(17), mm(300)), this.mat.brushedSteel);
          fixed.position.set(...posMM(sx, y0 - 12, 272));
          this.cartRoot.add(fixed);
          for (const sz of [150, 272, 394]) slideFixScrews.push(posMM(sx - sgn * 1.2, y0 - 12, sz));
        }
      }
    }
    this._addBoltHeads(this.cartRoot, shelfBolts, 'y', 3.5, 2.2);
    this._addBoltHeads(this.cartRoot, slideFixScrews, 'x', 2.6, 1.6);

    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        const num = r * 5 + c + 1;
        const basePos = posMM(COL_X[c], ROW_Y[r], 432);
        const dGroup = new THREE.Group();
        dGroup.position.set(...basePos);

        const frontFace = new THREE.Mesh(new RoundedBoxGeometry(dw, dh, mm(14), 3, 0.004), this.mat.absWhite);
        frontFace.castShadow = true;
        frontFace.receiveShadow = true;
        frontFace.userData.drawerNum = num;
        dGroup.add(frontFace);

        // Sculpted recessed finger-pull scoop at top-center of bin front (matches real BAILIDA bin photo!)
        const scoop = new THREE.Mesh(
          new RoundedBoxGeometry(mm(34), mm(14), mm(8), 2, 0.004),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.08 })
        );
        scoop.position.set(0, mm(18), mm(5.5));
        scoop.userData.drawerNum = num;
        dGroup.add(scoop);

        const labelTex = makeDrawerLabelTexture(num, num === 18);
        const labelPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(dw - 0.006, dh - 0.006),
          new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.24, metalness: 0.02, clearcoat: 0.35 })
        );
        labelPlane.position.z = 0.0074;
        labelPlane.userData.drawerNum = num;
        dGroup.add(labelPlane);

        // Full 325 mm deep translucent medication bin body
        const binBody = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.006, dh - 0.008, dd - 0.014), this.mat.drawerBin);
        binBody.position.set(0, -0.002, -(dd - 0.014) / 2 - 0.007);
        binBody.userData.drawerNum = num;
        dGroup.add(binBody);

        // Moving slide members (travel with THIS bin only) + 2 screws each
        const slideScrews = [];
        for (const sgn of [-1, 1]) {
          const mv = new THREE.Mesh(new THREE.BoxGeometry(mm(1.5), mm(12), mm(290)), this.mat.chrome);
          mv.position.set(sgn * mm(55.6), -mm(12), -mm(160));
          mv.userData.drawerNum = num;
          dGroup.add(mv);
          slideScrews.push([sgn * mm(54.6), -mm(12), -mm(60)], [sgn * mm(54.6), -mm(12), -mm(260)]);
        }
        this._addBoltHeads(dGroup, slideScrews, 'x', 2.6, 1.6);

        // Rear strike plate (own lock hook) bolted to bin back with 2 screws
        const strikePlate = new THREE.Mesh(new THREE.BoxGeometry(mm(40), mm(22), mm(2)), this.mat.brushedSteel);
        strikePlate.position.set(0, -mm(18), -dd + 0.012);
        dGroup.add(strikePlate);
        const strikeHook = new THREE.Mesh(new THREE.BoxGeometry(mm(14), mm(16), mm(14)), this.mat.chrome);
        strikeHook.position.set(0, -mm(18), -dd + 0.004);
        dGroup.add(strikeHook);
        this._addBoltHeads(dGroup, [[-mm(14), -mm(18), -dd + 0.0105], [mm(14), -mm(18), -dd + 0.0105]], 'z', 2.6, 1.6);

        this.cartRoot.add(dGroup);
        this.drawers.push({ num, group: dGroup, baseZ: basePos[2], open: false, currentOffset: 0 });
      }
    }

    // 10. LOWER SERVICE DOOR (Exact 600 × 240 mm matching 600×245×400 mm lower bay, right-hinged at X=+300!)
    const doorW = mm(600);
    const doorH = mm(240);
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(...posMM(300, 308, 434));
    this.cartRoot.add(this.doorPivot);

    const doorPanel = new THREE.Mesh(new RoundedBoxGeometry(doorW, doorH, mm(16), 3, 0.004), this.mat.absShell);
    doorPanel.position.set(-doorW / 2, 0, 0);
    doorPanel.castShadow = true;
    doorPanel.receiveShadow = true;
    this.doorPivot.add(doorPanel);
    this.shellMeshes.push(doorPanel);

    // Subtle intake louver slots on lower-left of service door (cooling air intake for 80mm rear fan!)
    for (let lv = 0; lv < 5; lv++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(mm(110), mm(6), mm(18)), this.mat.anodizedDark);
      slot.position.set(-doorW + mm(105), mm(-62 + lv * 14), 0);
      this.doorPivot.add(slot);
    }

    for (const hy of [-0.075, 0.075]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.034, 16), this.mat.chrome);
      hinge.position.set(0.003, hy, 0.006);
      this.doorPivot.add(hinge);
    }

    const doorHandle = new THREE.Mesh(new RoundedBoxGeometry(mm(16), mm(46), mm(12), 2, 0.004), this.mat.chrome);
    doorHandle.position.set(-doorW + 0.032, 0.01, 0.011);
    this.doorPivot.add(doorHandle);

    // 11. REMOVABLE REAR PANEL WITH REAL OPEN 80×80 mm FAN CUTOUT (X=-150, Y=290)
    // Built from 4 precision panels around the fan opening so the spinning Sunon 80mm fan is visible from behind!
    this.backPanelGroup = new THREE.Group();
    const bpAdd = (x, y, w, h) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(mm(w), mm(h), mm(10), 2, 0.002), this.mat.absShell);
      m.position.set(...posMM(x, y, 5));
      m.castShadow = true;
      m.receiveShadow = true;
      this.backPanelGroup.add(m);
      this.shellMeshes.push(m);
    };
    // Fan opening: X = -190..-110 (80mm), Y = 250..330 (80mm); Full rear panel: X = -385.5..+385.5 (771mm), Y = 185..1074 (889mm)
    bpAdd(0, 702, 771, 744);         // Top section (Y = 330..1074)
    bpAdd(0, 217.5, 771, 65);        // Bottom section (Y = 185..250)
    bpAdd(-287.75, 290, 195.5, 80);  // Left of fan (X = -385.5..-190)
    bpAdd(137.75, 290, 495.5, 80);   // Right of fan (X = -110..+385.5)
    this.cartRoot.add(this.backPanelGroup);

    // 12. BAILIDA SXP POLE (Exact 260 mm height) + INDUSTRIAL AIO 15.6" (Y=1340 mm center)
    this._buildSxpAioAssembly();

    // 13. HONEYWELL VOYAGER XP 1470g + CURVED GOOSENECK STAND (~175 mm tall)
    this._buildBarcodeScanner();
  }

  _createMedicalCaster(pedalMode) {
    const g = new THREE.Group();
    const wheelR = 0.0625; // Exact Ø125 mm (5 inch)

    // Authentic BAILIDA white-shrouded hospital caster (32 mm TPR tread + molded white ABS hood)
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.032, 36), this.mat.tprGrey);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(0, wheelR, 0);
    tire.castShadow = true;
    g.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.72, wheelR * 0.72, 0.034, 28), this.mat.absWhite);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(0, wheelR, 0);
    g.add(hub);

    const axleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.038, 18), this.mat.chrome);
    axleCap.rotation.z = Math.PI / 2;
    axleCap.position.set(0, wheelR, 0);
    g.add(axleCap);

    // Molded white hospital caster shroud housing connecting seamlessly to base at Y = 150 mm
    const shroud = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.072, 0.082, 3, 0.012), this.mat.absWhite);
    shroud.position.set(0, wheelR + 0.044, 0.004);
    shroud.castShadow = true;
    g.add(shroud);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.028, 24), this.mat.chrome);
    stem.position.set(0, 0.138, 0);
    g.add(stem);

    if (pedalMode === 'brake' || pedalMode === 'dir') {
      const pMat = pedalMode === 'brake' ? this.mat.redBrake : this.mat.phoenixGreen;
      const pedal = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.012, 0.052, 2, 0.004), pMat);
      pedal.position.set(0, wheelR + 0.046, 0.048);
      pedal.rotation.x = 0.25;
      pedal.castShadow = true;
      g.add(pedal);
    }
    return g;
  }

  _createPushHandle(dir) {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.14),
      new THREE.Vector3(dir * 0.036, 0, -0.12),
      new THREE.Vector3(dir * 0.0415, 0, 0),
      new THREE.Vector3(dir * 0.036, 0, 0.12),
      new THREE.Vector3(0, 0, 0.14),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.011, 14, false), this.mat.chrome);
    tube.castShadow = true;
    g.add(tube);
    for (const fz of [-0.14, 0.14]) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), this.mat.anodizedDark);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(0, 0, fz);
      g.add(flange);
    }
    return g;
  }

  /**
   * Exact SolidWorks v4 BAILIDA SXP Rear-Mounted Pole + Industrial AIO 15.6" with Twin Wi-Fi Antennas!
   */
  _buildSxpAioAssembly() {
    const g = new THREE.Group();

    // Rear-mounted SXP wall bracket bolted to upper back panel (exact SolidWorks v4 preview_v4_back_cord.png!)
    const rearClamp = new THREE.Mesh(new RoundedBoxGeometry(mm(105), mm(145), mm(36), 2, 0.004), this.mat.anodizedDark);
    rearClamp.position.set(...posMM(0, 1025, -18));
    rearClamp.castShadow = true;
    g.add(rearClamp);

    // Black circular locking knob on rear SXP clamp
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(mm(18), mm(18), mm(14), 24), this.mat.rubberDark);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(...posMM(0, 1025, -40));
    g.add(knob);

    // Rectangular anodized SXP vertical column rising flush behind rear lip
    const sxpCol = new THREE.Mesh(new RoundedBoxGeometry(mm(74), mm(310), mm(44), 2, 0.005), this.mat.brushedSteel);
    sxpCol.position.set(...posMM(0, 1210, -14));
    sxpCol.castShadow = true;
    g.add(sxpCol);

    // VESA Articulated Head reaching forward from SXP column
    const arm = new THREE.Mesh(new RoundedBoxGeometry(mm(54), mm(54), mm(75), 2, 0.005), this.mat.anodizedDark);
    arm.position.set(...posMM(0, 1340, 26));
    g.add(arm);

    const vesaPlate = new THREE.Mesh(new RoundedBoxGeometry(mm(120), mm(120), mm(6), 2, 0.003), this.mat.anodizedDark);
    vesaPlate.position.set(...posMM(0, 1340, 63));
    g.add(vesaPlate);

    // Mounting points + bolts: VESA 100×100 (4) · arm flange on SXP column (4) · rear SXP clamp to back panel (4)
    const vesaBolts = [];
    for (const vx of [-50, 50]) for (const vy of [-50, 50]) vesaBolts.push(posMM(vx, 1340 + vy, 59.5));
    this._addBoltHeads(g, vesaBolts, 'z', 4, 3);
    const armFlange = new THREE.Mesh(new RoundedBoxGeometry(mm(74), mm(90), mm(5), 2, 0.002), this.mat.anodizedDark);
    armFlange.position.set(...posMM(0, 1340, 10.5));
    g.add(armFlange);
    const flangeBolts = [];
    for (const fx of [-27, 27]) for (const fy of [-34, 34]) flangeBolts.push(posMM(fx, 1340 + fy, 14));
    this._addBoltHeads(g, flangeBolts, 'z', 3.5, 3);
    const clampBolts = [];
    for (const cx of [-38, 38]) for (const cy of [-55, 55]) clampBolts.push(posMM(cx, 1025 + cy, -37.5));
    this._addBoltHeads(g, clampBolts, 'z', 5, 3.5);

    // Industrial AIO 15.6" Panel PC — Exact iDEETECH I156-PIF (390 W × 247.6 H × 68 D mm: 20mm IP65 front + 48mm rear finned chassis)
    const aioGroup = new THREE.Group();
    aioGroup.position.set(...posMM(0, 1345, 100));
    aioGroup.rotation.x = -0.10;

    // Front IP65 housing (390 × 247.6 × 20 mm)
    const frontHousing = new THREE.Mesh(new RoundedBoxGeometry(mm(390), mm(247.6), mm(20), 3, 0.006), this.mat.aioBody);
    frontHousing.position.z = mm(24);
    frontHousing.castShadow = true;
    aioGroup.add(frontHousing);

    // Rear aluminum heatsink chassis (362 × 220 × 48 mm -> Total exact depth = 68 mm)
    const rearChassis = new THREE.Mesh(new RoundedBoxGeometry(mm(362), mm(220), mm(48), 3, 0.006), this.mat.anodizedDark);
    rearChassis.position.z = -mm(10);
    rearChassis.castShadow = true;
    aioGroup.add(rearChassis);

    // Twin Industrial Wi-Fi Antennas + Brass SMA Connectors
    for (const ax of [-mm(155), mm(155)]) {
      const sma = new THREE.Mesh(new THREE.CylinderGeometry(mm(5.5), mm(5.5), mm(10), 14), this.mat.brass);
      sma.position.set(ax, mm(110 + 5), -mm(10));
      aioGroup.add(sma);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(mm(3.5), mm(5), mm(108), 14), this.mat.rubberDark);
      ant.position.set(ax, mm(110 + 60), -mm(10));
      ant.castShadow = true;
      aioGroup.add(ant);
    }

    // Horizontal rear heatsink cooling fins + VESA 100×100 mm M4 bolts
    for (let i = -4; i <= 4; i++) {
      const fy = mm(i * 22);
      if (Math.abs(i * 22) > 56) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(mm(330), mm(5), mm(8)), this.mat.aioBody);
        fin.position.set(0, fy, -mm(35));
        aioGroup.add(fin);
      }
    }
    for (const vx of [-mm(50), mm(50)]) {
      for (const vy of [-mm(50), mm(50)]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(mm(3.5), mm(3.5), mm(6), 12), this.mat.chrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(vx, vy, -mm(35));
        aioGroup.add(bolt);
      }
    }

    // Bottom I/O Port Strip (2× DB9 RS-232/485, 2× GbE LAN, 4× USB 3.0, DC 9–36V Phoenix)
    const rsPort = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.016), this.mat.phoenixGreen);
    rsPort.position.set(-0.095, -mm(112), -mm(10));
    aioGroup.add(rsPort);
    for (const lx of [-0.045, -0.020]) {
      const lan = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.016), this.mat.chrome);
      lan.position.set(lx, -mm(112), -mm(10));
      aioGroup.add(lan);
    }
    const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.010, 0.016), this.mat.blueMount);
    usbPort.position.set(0.035, -mm(112), -mm(10));
    aioGroup.add(usbPort);

    this.monitorScreenMat = new THREE.MeshPhysicalMaterial({
      map: makeMonitorScreenTexture(18),
      emissiveMap: makeMonitorScreenTexture(18),
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.44,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(mm(346), mm(195)), this.monitorScreenMat);
    screen.position.set(0, 0.002, mm(34.5));
    aioGroup.add(screen);

    const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    pwrLed.position.set(0.172, -0.108, mm(34.8));
    aioGroup.add(pwrLed);

    g.add(aioGroup);
    this.cartRoot.add(g);
    this._registerPickable(g, 'aio');
  }

  /**
   * Honeywell Voyager XP 1470g + Flexible Gooseneck Stand (exact ~175 mm height)
   */
  _buildBarcodeScanner() {
    const g = new THREE.Group();
    g.position.set(...posMM(290, 1107, 120));

    // Stand base mounting plate bolted to worktop (4 bolts)
    const scanPlate = new THREE.Mesh(new RoundedBoxGeometry(mm(120), mm(3), mm(120), 2, 0.001), this.mat.brushedSteel);
    scanPlate.position.y = mm(1.5);
    g.add(scanPlate);
    const scanBolts = [];
    for (const bx of [-50, 50]) for (const bz of [-50, 50]) scanBolts.push([mm(bx), mm(4), mm(bz)]);
    this._addBoltHeads(g, scanBolts, 'y', 3.5, 2.5);

    // Weighted circular stand base (Ø96 mm)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(mm(44), mm(48), mm(14), 28), this.mat.rubberDark);
    base.position.y = mm(10);
    base.castShadow = true;
    g.add(base);

    // Curved gooseneck arm
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, mm(12), 0),
      new THREE.Vector3(0, mm(65), -mm(18)),
      new THREE.Vector3(0, mm(118), -mm(8)),
      new THREE.Vector3(0, mm(135), mm(8)),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 20, mm(5.5), 12, false), this.mat.anodizedDark);
    neck.castShadow = true;
    g.add(neck);

    // Ergonomic Honeywell 1470g handheld body
    const handle = new THREE.Mesh(new RoundedBoxGeometry(mm(26), mm(82), mm(30), 3, 0.009), this.mat.aioBody);
    handle.position.set(0, mm(112), mm(2));
    handle.rotation.x = -0.38;
    handle.castShadow = true;
    g.add(handle);

    const head = new THREE.Mesh(new RoundedBoxGeometry(mm(44), mm(38), mm(74), 3, 0.011), this.mat.aioBody);
    head.position.set(0, mm(154), mm(26));
    head.rotation.x = 0.28;
    head.castShadow = true;
    g.add(head);

    const lens = new THREE.Mesh(new THREE.PlaneGeometry(mm(28), mm(18)), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    lens.position.set(0, mm(146), mm(63));
    lens.rotation.x = 0.28;
    g.add(lens);

    this.cartRoot.add(g);
    this._registerPickable(g, 'scanner');
  }

  _buildElectronics() {
    this.elecRoot = new THREE.Group();
    this.cartRoot.add(this.elecRoot);

    // ------------------------------------------------------------------
    // 1. Lower-Right Bay (Inside X = +50..+295): Perforated Plate + EcoFlow RIVER 3 Plus + Tie-Down Straps + Delta EADP-120GRA
    // ------------------------------------------------------------------
    const perfPlate = new THREE.Mesh(
      new THREE.BoxGeometry(mm(250), mm(4), mm(385)),
      new THREE.MeshStandardMaterial({ map: makePerforatedMetalTexture(), metalness: 0.78, roughness: 0.35 })
    );
    perfPlate.position.set(...posMM(172, 187, 215));
    perfPlate.receiveShadow = true;
    this.elecRoot.add(perfPlate);

    // EcoFlow RIVER 3 Plus — 100% Real Geometry (Advice SKU A0179874: 234 W × 232 D × 146 H mm, 4.7 kg)
    const eco = new THREE.Group();
    eco.position.set(...posMM(172, 262, 290));

    // Main horizontal graphite-black shell (234 × 146 × 232 mm) with smooth rounded corners
    const ecoMain = new THREE.Mesh(new RoundedBoxGeometry(mm(234), mm(146), mm(232), 5, 0.018), this.mat.ecoflowBody);
    ecoMain.castShadow = true;
    ecoMain.receiveShadow = true;
    eco.add(ecoMain);

    // 4 low-profile corner rubber feet (height 4 mm)
    for (const fx of [-mm(92), mm(92)]) {
      for (const fz of [-mm(86), mm(86)]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(mm(26), mm(4), mm(26)), this.mat.rubberDark);
        foot.position.set(fx, -mm(74), fz);
        eco.add(foot);
      }
    }

    // Flat stackable top inlay panel + rear recessed carry handle trough
    const ecoTopPad = new THREE.Mesh(new RoundedBoxGeometry(mm(196), mm(3), mm(168), 3, 0.004), this.mat.ecoflowTrim);
    ecoTopPad.position.set(0, mm(72.5), mm(16));
    eco.add(ecoTopPad);
    const rearHandlePocket = new THREE.Mesh(new RoundedBoxGeometry(mm(152), mm(26), mm(28), 3, 0.006), this.mat.rubberDark);
    rearHandlePocket.position.set(0, mm(46), -mm(106));
    eco.add(rearHandlePocket);

    // Front recessed glossy-black faceplate (+Z = +116 mm)
    const frontBezel = new THREE.Mesh(new RoundedBoxGeometry(mm(204), mm(112), mm(6), 4, 0.012), this.mat.rubberDark);
    frontBezel.position.set(0, mm(4), mm(114));
    eco.add(frontBezel);

    // Front upper-left: Round covered 12V car outlet cap (Ø34 mm) + pull tab
    const carCap = new THREE.Mesh(new THREE.CylinderGeometry(mm(17), mm(17), mm(7), 24), this.mat.ecoflowTrim);
    carCap.rotation.x = Math.PI / 2;
    carCap.position.set(-mm(66), mm(26), mm(117.5));
    eco.add(carCap);
    const carTab = new THREE.Mesh(new THREE.BoxGeometry(mm(10), mm(6), mm(4)), this.mat.ecoflowTrim);
    carTab.position.set(-mm(66), mm(8), mm(117.5));
    eco.add(carTab);

    // Front upper-center: Wide LCD/OLED display screen (76 × 32 mm)
    const ecoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(mm(76), mm(32)),
      new THREE.MeshStandardMaterial({
        map: makeEcoFlowScreenTexture(),
        emissiveMap: makeEcoFlowScreenTexture(),
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.72,
        roughness: 0.1,
      })
    );
    ecoScreen.position.set(-mm(2), mm(30), mm(117.6));
    eco.add(ecoScreen);

    // Front center below screen: USB-A | USB-C 100W | USB-A + white LED dot
    for (const ux of [-mm(26), mm(22)]) {
      const usbA = new THREE.Mesh(new THREE.BoxGeometry(mm(13), mm(5.5), mm(3)), this.mat.anodizedDark);
      usbA.position.set(ux, mm(5), mm(117.2));
      eco.add(usbA);
    }
    const usbC = new THREE.Mesh(new RoundedBoxGeometry(mm(9.5), mm(3.8), mm(3), 2, 0.0015), this.mat.anodizedDark);
    usbC.position.set(-mm(2), mm(5), mm(117.2));
    eco.add(usbC);
    const statusDot = new THREE.Mesh(
      new THREE.CircleGeometry(mm(1.8), 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    statusDot.position.set(-mm(2), -mm(7), mm(117.7));
    eco.add(statusDot);

    // Front upper-right: 1× Universal Thai AC Output socket (42 × 42 mm)
    const frontAc = new THREE.Mesh(new RoundedBoxGeometry(mm(42), mm(42), mm(4), 2, 0.003), this.mat.ecoflowTrim);
    frontAc.position.set(mm(64), mm(24), mm(117));
    eco.add(frontAc);
    for (const hy of [-mm(9), mm(9)]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(mm(18), mm(4), mm(2)), this.mat.rubberDark);
      slot.position.set(mm(64), mm(24) + hy, mm(118.5));
      eco.add(slot);
    }

    // Front buttons: DC ON/OFF (left), LIGHT ON/OFF (lower-left), Main Power (lower-center), AC ON/OFF (right)
    for (const [bx, by] of [[-mm(66), -mm(9)], [-mm(66), -mm(30)], [mm(64), -mm(9)]]) {
      const pillBtn = new THREE.Mesh(new RoundedBoxGeometry(mm(18), mm(7), mm(4), 2, 0.003), this.mat.ecoflowTrim);
      pillBtn.position.set(bx, by, mm(117.2));
      eco.add(pillBtn);
    }
    const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(mm(7.5), mm(7.5), mm(4), 20), this.mat.ecoflowTrim);
    pwrBtn.rotation.x = Math.PI / 2;
    pwrBtn.position.set(-mm(2), -mm(30), mm(117.2));
    eco.add(pwrBtn);

    // Front bottom edge: Full-width frosted white LED light bar (176 × 8 mm)
    const ledBar = new THREE.Mesh(
      new RoundedBoxGeometry(mm(176), mm(8.5), mm(5), 3, 0.004),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xf8fafc, emissiveIntensity: 0.25, roughness: 0.25 })
    );
    ledBar.position.set(0, -mm(52), mm(115.5));
    eco.add(ledBar);

    // Left & Right sides: Angled 45° diagonal ventilation louvers (76 × 52 mm)
    for (const sideSign of [-1, 1]) {
      const ventFrame = new THREE.Mesh(new RoundedBoxGeometry(mm(3), mm(52), mm(76), 2, 0.004), this.mat.rubberDark);
      ventFrame.position.set(sideSign * mm(116.5), mm(18), mm(6));
      eco.add(ventFrame);
      for (let vi = -4; vi <= 4; vi++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(mm(4), mm(36), mm(2.6)), this.mat.ecoflowTrim);
        slat.position.set(sideSign * mm(117), mm(18), mm(6) + vi * mm(7.5));
        slat.rotation.x = Math.PI / 4;
        eco.add(slat);
      }
    }

    // Back panel (-Z = -116 mm): Center inputs (IEC AC IN left, Orange XT60 center, White USB-B right) + 2× Rear AC outputs
    const rearIec = new THREE.Mesh(new RoundedBoxGeometry(mm(26), mm(20), mm(5), 2, 0.002), this.mat.rubberDark);
    rearIec.position.set(-mm(24), mm(10), -mm(115.5));
    eco.add(rearIec);
    const acInPlug = new THREE.Mesh(new RoundedBoxGeometry(mm(22), mm(18), mm(22), 2, 0.004), this.mat.anodizedDark);
    acInPlug.position.set(-mm(24), mm(10), -mm(125));
    eco.add(acInPlug);

    // Orange XT60 Solar/Car input
    const xt60 = new THREE.Mesh(
      new RoundedBoxGeometry(mm(16), mm(10), mm(5), 2, 0.002),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 })
    );
    xt60.position.set(mm(4), mm(12), -mm(115.5));
    eco.add(xt60);

    // White USB-B UPS comms port
    const usbB = new THREE.Mesh(
      new RoundedBoxGeometry(mm(12), mm(12), mm(5), 2, 0.002),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
    );
    usbB.position.set(mm(24), mm(12), -mm(115.5));
    eco.add(usbB);

    // 2× Rear Universal AC Output sockets (lower-left & lower-right) with AIO & Delta plugs inserted
    for (const rx of [-mm(68), mm(68)]) {
      const sock = new THREE.Mesh(new RoundedBoxGeometry(mm(40), mm(40), mm(5), 2, 0.003), this.mat.ecoflowTrim);
      sock.position.set(rx, -mm(22), -mm(115.5));
      eco.add(sock);
      const plug = new THREE.Mesh(new RoundedBoxGeometry(mm(22), mm(22), mm(22), 2, 0.004), this.mat.anodizedDark);
      plug.position.set(rx, -mm(22), -mm(126));
      eco.add(plug);
    }

    // Custom 2.5mm Stainless Sheet-Metal Battery Base Lock Cradle (21_EcoFlow_Base_Lock_Bracket) + 4× M5 Bolts
    const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(mm(284), mm(3), mm(238)), this.mat.brushedSteel);
    cradleBase.position.set(0, -mm(76.5), 0);
    eco.add(cradleBase);
    for (const wx of [-mm(119), mm(119)]) {
      const sideLip = new THREE.Mesh(new THREE.BoxGeometry(mm(2.5), mm(28), mm(238)), this.mat.brushedSteel);
      sideLip.position.set(wx, -mm(61), 0);
      eco.add(sideLip);
    }
    for (const bx of [-mm(131), mm(131)]) {
      for (const bz of [-mm(85), mm(85)]) {
        const m5Bolt = new THREE.Mesh(new THREE.CylinderGeometry(mm(4.5), mm(4.5), mm(5), 6), this.mat.chrome);
        m5Bolt.position.set(bx, -mm(73.5), bz);
        eco.add(m5Bolt);
      }
    }

    // Two black nylon hold-down straps securing EcoFlow during hospital transport
    for (const sz of [-mm(52), mm(52)]) {
      const strapTop = new THREE.Mesh(new THREE.BoxGeometry(mm(240), mm(3), mm(16)), this.mat.rubberDark);
      strapTop.position.set(0, mm(74.2), sz);
      eco.add(strapTop);
      for (const sx of [-mm(119), mm(119)]) {
        const strapSide = new THREE.Mesh(new THREE.BoxGeometry(mm(3), mm(148), mm(16)), this.mat.rubberDark);
        strapSide.position.set(sx, 0, sz);
        eco.add(strapSide);
      }
    }

    this.elecRoot.add(eco);
    this._registerPickable(eco, 'ecoflow');

    // Delta EADP-120GRA (exact 155 × 40 × 70 mm) behind EcoFlow (Z = 54..124 mm -> ~50 mm cooling gap)
    this.psu12vGroup = new THREE.Group();
    this.psu12vGroup.position.set(...posMM(172, 209, 89));
    // 22_Delta_Adapter_Bracket: U-cradle + 4× M4 bolts to floor plate
    const cradleU = new THREE.Mesh(new THREE.BoxGeometry(mm(164), mm(2), mm(76)), this.mat.brushedSteel);
    cradleU.position.y = -mm(21);
    this.psu12vGroup.add(cradleU);
    for (const ux of [-80, 80]) {
      const uWall = new THREE.Mesh(new THREE.BoxGeometry(mm(4), mm(28), mm(76)), this.mat.brushedSteel);
      uWall.position.set(mm(ux), -mm(8), 0);
      this.psu12vGroup.add(uWall);
    }
    for (const fx of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(mm(14), mm(2), mm(76)), this.mat.brushedSteel);
      foot.position.set(fx * mm(89), -mm(21), 0);
      this.psu12vGroup.add(foot);
    }
    this._addBoltHeads(this.psu12vGroup, [[-mm(90), -mm(18.5), -mm(26)], [-mm(90), -mm(18.5), mm(26)], [mm(90), -mm(18.5), -mm(26)], [mm(90), mm(-18.5), mm(26)]], 'y', 3.5, 3);
    const deltaBrick = new THREE.Mesh(new RoundedBoxGeometry(mm(155), mm(40), mm(70), 3, 0.005), this.mat.aioBody);
    deltaBrick.castShadow = true;
    this.psu12vGroup.add(deltaBrick);

    const deltaLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(mm(115), mm(44)),
      new THREE.MeshStandardMaterial({ map: makePerforatedMetalTexture(), roughness: 0.4, metalness: 0.4 })
    );
    deltaLabel.rotation.x = -Math.PI / 2;
    deltaLabel.position.y = mm(20.6);
    this.psu12vGroup.add(deltaLabel);

    const deltaLed = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    deltaLed.position.set(-mm(64), mm(21), 0);
    this.psu12vGroup.add(deltaLed);

    this.elecRoot.add(this.psu12vGroup);
    this._registerPickable(this.psu12vGroup, 'psu12v');

    this.cigPlugGroup = new THREE.Group();
    this.cigPlugGroup.position.set(...posMM(95, 241, 145));
    const cigCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.05, 20), this.mat.rubberDark);
    cigCyl.rotation.x = Math.PI / 2;
    this.cigPlugGroup.add(cigCyl);
    this.cigPlugGroup.visible = false;
    this.elecRoot.add(this.cigPlugGroup);

    // ------------------------------------------------------------------
    // 2. Lower-Left Bay (X = -295..+35): 3 Front-to-Back TS35 DIN Rails + 2× Slotted Wire Ducts 25×25 mm
    // ------------------------------------------------------------------
    for (const rx of [-245, -135, -25]) {
      const din = new THREE.Mesh(new THREE.BoxGeometry(mm(35), mm(7.5), mm(380)), this.mat.brushedSteel);
      din.position.set(...posMM(rx, 189, 205));
      this.elecRoot.add(din);
    }

    const bayScrews = [];
    for (const rx of [-245, -135, -25]) for (const sz of [30, 130, 280, 380]) bayScrews.push(posMM(rx, 193.5, sz));
    for (const wx of [-190, -80]) for (const sz of [20, 390]) bayScrews.push(posMM(wx, 211, sz));
    this._addBoltHeads(this.elecRoot, bayScrews, 'y', 3.5, 2);

    for (const wx of [-190, -80]) {
      const duct = new THREE.Mesh(new RoundedBoxGeometry(mm(25), mm(25), mm(380), 2, 0.002), this.mat.racewayGrey);
      duct.position.set(...posMM(wx, 198, 205));
      duct.castShadow = true;
      this.elecRoot.add(duct);
      // Slotted comb teeth along Wire Duct sides for realism
      for (let tz = 30; tz <= 380; tz += 22) {
        const slotMark = new THREE.Mesh(new THREE.BoxGeometry(mm(26), mm(14), mm(4)), this.mat.anodizedDark);
        slotMark.position.set(...posMM(wx, 201, tz));
        this.elecRoot.add(slotMark);
      }
    }

    for (const rx of [-350, 350]) {
      const vDuct = new THREE.Mesh(new RoundedBoxGeometry(mm(25), mm(860), mm(25), 2, 0.003), this.mat.racewayGrey);
      vDuct.position.set(...posMM(rx, 635, 25));
      this.elecRoot.add(vDuct);
    }

    // ------------------------------------------------------------------
    // 3. 5× Waveshare Modbus RTU Relay (D) rotated 90° along DIN rails (90 × 40 × 175 mm)
    // ------------------------------------------------------------------
    const relaysGroup = new THREE.Group();
    for (const slot of RELAY_SLOTS) {
      const board = this._createWaveshareRelayFlat(slot.id);
      board.rotation.y = Math.PI / 2;
      board.position.set(...posMM(slot.x, 213, slot.z));
      relaysGroup.add(board);
    }
    this.elecRoot.add(relaysGroup);
    this._registerPickable(relaysGroup, 'relays');

    // ------------------------------------------------------------------
    // 4. WP-665A2 12-Way Fuse Box (exact 85 × 37 × 138 mm on Rail 3 Rear, X=-25, Z=110)
    // ------------------------------------------------------------------
    const fuseBox = new THREE.Group();
    fuseBox.position.set(...posMM(-25, 211, 110));
    fuseBox.rotation.y = Math.PI / 2;

    const fbBase = new THREE.Mesh(new RoundedBoxGeometry(mm(138), mm(37), mm(85), 2, 0.004), this.mat.aioBody);
    fbBase.castShadow = true;
    fuseBox.add(fbBase);

    // M5 Brass Main Input Studs (+IN & -GND) + Integrated Brass GND Busbar
    const gndStrip = new THREE.Mesh(new THREE.BoxGeometry(mm(124), mm(6), mm(10)), this.mat.brass);
    gndStrip.position.set(0, mm(20), mm(31));
    fuseBox.add(gndStrip);

    const fuse1AMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3 });
    const fuse5AMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 });
    const fuseFanMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
    const ledOkMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    for (let i = 0; i < 6; i++) {
      const fx = mm(-52 + i * 20.8);
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(mm(11), mm(12), mm(13)), i < 5 ? fuse1AMat : fuseFanMat);
      fTop.position.set(fx, mm(21), -mm(20));
      fuseBox.add(fTop);
      const lTop = new THREE.Mesh(new THREE.SphereGeometry(0.002, 8, 8), ledOkMat);
      lTop.position.set(fx, mm(21), -mm(31));
      fuseBox.add(lTop);

      const fBot = new THREE.Mesh(new THREE.BoxGeometry(mm(11), mm(12), mm(13)), i < 5 ? fuse5AMat : fuse1AMat);
      fBot.position.set(fx, mm(21), mm(6));
      fuseBox.add(fBot);
      const lBot = new THREE.Mesh(new THREE.SphereGeometry(0.002, 8, 8), ledOkMat);
      lBot.position.set(fx, mm(21), mm(17));
      fuseBox.add(lBot);
    }

    for (const ex of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(mm(14), mm(3), mm(30)), this.mat.aioBody);
      ear.position.set(ex * mm(76), -mm(17), 0);
      fuseBox.add(ear);
    }
    this._addBoltHeads(fuseBox, [[-mm(77), -mm(14.5), 0], [mm(77), -mm(14.5), 0]], 'y', 3.5, 2.5);

    const fbCover = new THREE.Mesh(new RoundedBoxGeometry(mm(140), mm(15), mm(87), 2, 0.004), this.mat.smokedCover);
    fbCover.position.y = mm(24);
    fuseBox.add(fbCover);

    this.elecRoot.add(fuseBox);
    this._registerPickable(fuseBox, 'fusebox');

    // ------------------------------------------------------------------
    // 5. Sunon 80×80×25 mm 12V Cooling Fan (Mounted inside open rear panel cutout X=-150, Y=290!)
    // ------------------------------------------------------------------
    const fanGroup = new THREE.Group();
    fanGroup.position.set(...posMM(-150, 290, 14));

    const fanFrame = new THREE.Mesh(new RoundedBoxGeometry(mm(80), mm(80), mm(25), 2, 0.004), this.mat.rubberDark);
    fanFrame.castShadow = true;
    fanGroup.add(fanFrame);

    const fanCutout = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(36), mm(36), mm(26), 28),
      new THREE.MeshStandardMaterial({ color: 0x0f131a, roughness: 0.8 })
    );
    fanCutout.rotation.x = Math.PI / 2;
    fanGroup.add(fanCutout);

    this.fanRotor = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(mm(13), mm(13), mm(16), 20), this.mat.anodizedDark);
    hub.rotation.x = Math.PI / 2;
    this.fanRotor.add(hub);
    for (let b = 0; b < 7; b++) {
      const ang = (b / 7) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(mm(22), mm(9), mm(3)), this.mat.anodizedDark);
      blade.position.set(Math.cos(ang) * mm(22), Math.sin(ang) * mm(22), 0);
      blade.rotation.z = ang;
      blade.rotation.x = 0.45;
      this.fanRotor.add(blade);
    }
    fanGroup.add(this.fanRotor);

    for (const rRing of [mm(14), mm(24), mm(34)]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rRing, 0.0014, 8, 28), this.mat.chrome);
      ring.position.z = -mm(14);
      fanGroup.add(ring);
    }
    for (const ang of [0, Math.PI / 2]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, mm(74), 8), this.mat.chrome);
      bar.rotation.z = ang;
      bar.position.z = -mm(14);
      fanGroup.add(bar);
    }

    this._addBoltHeads(fanGroup, [[-mm(36), -mm(36), -mm(14)], [mm(36), -mm(36), -mm(14)], [-mm(36), mm(36), -mm(14)], [mm(36), mm(36), -mm(14)]], 'z', 2.6, 2);

    this.elecRoot.add(fanGroup);
    this._registerPickable(fanGroup, 'fan80');

    // ------------------------------------------------------------------
    // 6. SolidWorks v4 Rear Bulkhead: Rubber Grommet + Vertical Looped AC Cord + 3-Prong Plug (X=+210)
    // ------------------------------------------------------------------
    const grommetGroup = new THREE.Group();
    const grommet = new THREE.Mesh(new THREE.TorusGeometry(mm(14), mm(5), 14, 28), this.mat.rubberDark);
    grommet.position.set(...posMM(195, 270, -1));
    grommetGroup.add(grommet);

    // Rear cord hook higher up (Y=420) just like preview_v4_back_cord.png
    const hookBar = new THREE.Mesh(new RoundedBoxGeometry(mm(36), mm(10), mm(24), 2, 0.003), this.mat.chrome);
    hookBar.position.set(...posMM(218, 420, -12));
    grommetGroup.add(hookBar);

    // Vertical looped black AC charging cord hanging over the hook with 3-prong plug at bottom!
    const cordLoop = new THREE.CatmullRomCurve3([
      vecMM(195, 270, -6),
      vecMM(195, 418, -16),
      vecMM(236, 418, -16),
      vecMM(236, 250, -16),
    ]);
    const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(cordLoop, 32, 0.0052, 10, false), this.mat.rubberDark);
    cordMesh.castShadow = true;
    grommetGroup.add(cordMesh);

    // 3-prong AC plug body + brass prongs hanging at bottom of cord
    const plugBody = new THREE.Mesh(new RoundedBoxGeometry(mm(26), mm(38), mm(22), 2, 0.003), this.mat.rubberDark);
    plugBody.position.set(...posMM(236, 232, -16));
    grommetGroup.add(plugBody);
    for (const px of [-mm(6), mm(6)]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(mm(3), mm(14), mm(2)), this.mat.brass);
      prong.position.set(...posMM(236 + px * 1000, 206, -16));
      grommetGroup.add(prong);
    }

    this.elecRoot.add(grommetGroup);
    this._registerPickable(grommetGroup, 'grommet');

    // ------------------------------------------------------------------
    // 7. 35× 12V 4-Wire Electric Locks (73.5 × 58 × 13.5 mm) mounted horizontally on real 90 mm rear lock deck (Z=65)!
    // ------------------------------------------------------------------
    const locksGroup = new THREE.Group();
    const lockGeo = new RoundedBoxGeometry(mm(58), mm(18), mm(73.5), 2, 0.002);
    const jstGeo = new THREE.BoxGeometry(mm(14), mm(8), mm(8));
    const jstMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        const lx = COL_X[c];
        const ly = ROW_Y[r] - 22;
        const lockBody = new THREE.Mesh(lockGeo, this.mat.rubberDark);
        lockBody.position.set(...posMM(lx, ly, 65));
        lockBody.castShadow = true;
        locksGroup.add(lockBody);

        const jst = new THREE.Mesh(jstGeo, jstMat);
        jst.position.set(...posMM(lx + 22, ly, 28));
        locksGroup.add(jst);
      }
    }
    const lockBolts = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) for (const bz of [38, 92]) lockBolts.push(posMM(COL_X[c], ROW_Y[r] - 12, bz));
    this._addBoltHeads(locksGroup, lockBolts, 'y', 3.5, 2.2);

    this.elecRoot.add(locksGroup);
    this._registerPickable(locksGroup, 'locks');
  }

  _createWaveshareRelayFlat(boardId) {
    const g = new THREE.Group();
    // Exact 175 × 40 × 90 mm
    const bw = mm(175);
    const bh = mm(40);
    const bd = mm(90);

    const body = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 3, 0.004), this.mat.relayCase);
    body.castShadow = true;
    g.add(body);

    const faceTex = makeRelayFaceplateTexture(boardId);
    const facePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(bw - 0.01, bd - 0.026),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.08 })
    );
    facePlane.rotation.x = -Math.PI / 2;
    facePlane.position.y = bh / 2 + 0.0008;
    g.add(facePlane);

    for (const tz of [-bd / 2 + 0.008, bd / 2 - 0.008]) {
      const termBlock = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.01, 0.022, 0.014, 2, 0.002), this.mat.phoenixGreen);
      termBlock.position.set(0, bh / 2 - 0.006, tz);
      g.add(termBlock);

      for (let s = 0; s < 10; s++) {
        const sx = -bw / 2 + 0.014 + s * ((bw - 0.028) / 9);
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 8), this.mat.chrome);
        screw.position.set(sx, bh / 2 + 0.006, tz);
        g.add(screw);
      }
    }

    const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    pwrLed.position.set(0.062, bh / 2 + 0.002, 0.018);
    g.add(pwrLed);

    const txLed = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    txLed.position.set(0.048, bh / 2 + 0.002, 0.018);
    g.add(txLed);
    this.relayLeds.push({ mesh: txLed, phase: boardId * 1.1 });

    return g;
  }

  /**
   * Toggleable 3D CAD Engineering Dimension Lines (exact mm verification!)
   */
  _buildDimensionLines() {
    this.dimsGroup = new THREE.Group();
    const lineMat = new THREE.LineBasicMaterial({ color: 0x6d4aff });

    const addDim = (p1, p2, labelText, offset) => {
      const v1 = vecMM(...p1);
      const v2 = vecMM(...p2);
      const geo = new THREE.BufferGeometry().setFromPoints([v1, v2]);
      this.dimsGroup.add(new THREE.Line(geo, lineMat));

      const mid = v1.clone().add(v2).multiplyScalar(0.5).add(new THREE.Vector3(...offset));
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(12, 8, 232, 48, 12);
      ctx.fill();
      ctx.strokeStyle = '#6d4aff';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(labelText, 128, 41);

      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
      sp.position.copy(mid);
      sp.scale.set(0.22, 0.055, 1);
      this.dimsGroup.add(sp);
    };

    // Width 831 mm (front floor)
    addDim([-415.5, 20, 500], [415.5, 20, 500], '831 mm', [0, 0.04, 0]);
    // Depth 440 mm (right floor)
    addDim([470, 20, 0], [470, 20, 440], '440 mm', [0.07, 0.04, 0]);
    // Top Worktop Depth 482 mm (right top)
    addDim([470, 1106, -21], [470, 1106, 461], '482 mm', [0.08, 0.04, 0]);
    // Worktop Height 1106 mm (right vertical)
    addDim([480, 0, 220], [480, 1106, 220], '1106 mm', [0.10, 0, 0]);
    // Total Height ~1465 mm (left vertical)
    addDim([-490, 0, 168], [-490, 1465, 168], '1465 mm', [-0.10, 0, 0]);
    // Lower Bay Inner 600 × 245 mm (front reference)
    addDim([-300, 185, 468], [300, 185, 468], '600 mm (ช่องล่าง)', [0, -0.04, 0]);
    addDim([-325, 185, 468], [-325, 430, 468], '245 mm', [-0.09, 0, 0]);

    this.dimsGroup.visible = false;
    this.cartRoot.add(this.dimsGroup);
  }

  _addWireMM(bus, mmPoints, colorHex, radius = 0.0036, withPulse = true, modeTag = 'both') {
    const vecs = mmPoints.map(([x, y, z]) => vecMM(x, y, z));
    const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.08);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(20, vecs.length * 10), radius, 10, false);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.36, metalness: 0.14 });
    const mesh = new THREE.Mesh(tubeGeo, mat);
    mesh.castShadow = true;
    mesh.userData.modeTag = modeTag;
    this.elecRoot.add(mesh);
    this.wireGroups[bus].push(mesh);

    if (withPulse) {
      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.75, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      pulse.userData.modeTag = modeTag;
      this.elecRoot.add(pulse);
      this.flowPulses.push({
        mesh: pulse,
        curve,
        speed: 0.16 + Math.random() * 0.1,
        t: Math.random(),
        bus,
        modeTag,
      });
    }
  }

  _buildWires() {
    // 1. AC 220V (Grey) — strictly routed along right side away from RS-485
    this._addWireMM('ac', [
      [246, 250, 165],
      [220, 260, 48],
      [195, 270, -2],
    ], 0x94a3b8, 0.0046);

    this._addWireMM('ac', [
      [114, 282, 165],
      [350, 282, 125],
      [350, 282, 25],
      [350, 1084, 25],
      [18, 1084, 25],
      [18, 1220, 25],
      [24, 1235, 86],
    ], 0x94a3b8, 0.0044);

    this._addWireMM('ac', [
      [156, 282, 165],
      [156, 226, 115],
      [205, 210, 124],
    ], 0x94a3b8, 0.0042, true, 'adp');

    // 2. +12V Red Bus: Delta (172, 209, 89) -> WP-665A2 (-25, 211, 110) -> Ducts (-80, -190) -> B1..B5
    this._addWireMM('v12', [
      [96, 210, 89],
      [42, 210, 89],
      [42, 214, 110],
      [12, 214, 110],
    ], 0xef4444, 0.0044, true, 'adp');

    this._addWireMM('v12', [
      [95, 241, 145],
      [42, 214, 145],
      [12, 214, 110],
    ], 0xef4444, 0.0044, true, 'cig');

    // WP-665A2 F11 (1A) -> Sunon 80mm Fan at X=-150, Y=290
    this._addWireMM('v12', [
      [-60, 224, 90],
      [-80, 206, 90],
      [-80, 206, 26],
      [-150, 206, 26],
      [-154, 284, 26],
    ], 0xef4444, 0.0028);

    // +12V distribution through Wire Ducts (-80, -190) to 5× Waveshare boards
    this._addWireMM('v12', [
      [-60, 222, 110],
      [-80, 204, 110],
      [-80, 204, 295],
      [-190, 204, 295],
      [-190, 204, 110],
    ], 0xef4444, 0.0038);

    // 7 Tray-by-Tray Lock Power Harnesses (+12V Relay NO + Common GND) with 12-Pin Quick-Disconnect Plugs!
    // Each tray (5 locks × 4 wires -> reduced to 12 wires via Common GND + Common DGND) unplugs independently at rear-left (X=-320)
    const plugMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.15 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.1 });
    // Vertical spiral-wrapped main trunk (7 bundles × 12 wires = 84 wires, Ø22mm) at rear-left X=-332, Z=28
    const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(mm(11), mm(11), mm(770), 14), trunkMat);
    mainTrunk.position.set(...posMM(-332, 580, 28));
    this.elecRoot.add(mainTrunk);

    for (let r = 0; r < 7; r++) {
      const ly = ROW_Y[r] - 22;
      // 12-Pin Quick-Disconnect Connector block (Yellow) at rear-left of each tray
      const plug = new THREE.Mesh(new RoundedBoxGeometry(mm(24), mm(18), mm(16), 2, 0.002), plugMat);
      plug.position.set(...posMM(-314, ly, 28));
      this.elecRoot.add(plug);

      // Horizontal +12V Relay NO loom along rear of tray (Z=30) from Quick-Disconnect to all 5 locks
      this._addWireMM('v12', [
        [-332, ly, 28],
        [-314, ly, 28],
        [COL_X[4], ly, 30],
      ], 0xef4444, 0.0026, r === 0);

      // Short branch taps forward from tray loom into each of the 5 locks on this tray
      for (let c = 0; c < 5; c++) {
        this._addWireMM('v12', [
          [COL_X[c] - 6, ly, 30],
          [COL_X[c] - 6, ly, 58],
        ], 0xef4444, 0.0016, false);
      }
    }
    // Lower bay distribution from vertical trunk (-332, 204, 28) -> Wire Ducts (-190, -80) -> Waveshare B1..B5
    for (let b = 0; b < 5; b++) {
      const slot = RELAY_SLOTS[b];
      const ductX = slot.x < -180 ? -190 : -80;
      this._addWireMM('v12', [
        [-332, 204, 28],
        [ductX, 204, 28],
        [ductX, 204, slot.z],
        [slot.x, 224, slot.z],
      ], 0xef4444, 0.0028, b === 0);
    }

    // 3. GND Black Bus: Delta -> WP-665A2 integrated GND bus -> Boards & Fan
    this._addWireMM('gnd', [
      [96, 202, 79],
      [40, 202, 79],
      [40, 214, 145],
      [8, 222, 145],
    ], 0x1e293b, 0.0042, true, 'adp');

    this._addWireMM('gnd', [
      [-146, 284, 26],
      [-146, 200, 26],
      [-80, 200, 26],
      [-80, 200, 145],
      [-45, 222, 145],
    ], 0x1e293b, 0.0026, false);

    this._addWireMM('gnd', [
      [-45, 222, 145],
      [-80, 200, 145],
      [-80, 200, 295],
      [-190, 200, 295],
      [-190, 200, 110],
    ], 0x1e293b, 0.0036);

    // 4. RS-485 Purple Daisy-Chain from AIO 15.6" -> Left Vertical Duct (X=-350) -> B1..B5
    this._addWireMM('rs485', [
      [-85, 1222, 92],
      [-18, 1222, 25],
      [-18, 1084, 25],
      [-350, 1084, 25],
      [-350, 214, 25],
      [-350, 228, 295],
      [-245, 228, 295], // ID1 (B1)
      [-135, 228, 295], // ID2 (B2)
      [-25, 228, 295],  // ID3 (B3)
      [-25, 228, 200],
      [-245, 228, 200],
      [-245, 228, 110], // ID4 (B4)
      [-135, 228, 110], // ID5 (B5)
    ], 0xa855f7, 0.0036);

    // 5. DI Sensor Green Lines (Passive Dry Contact: DIx + Common DGND) per Tray -> Quick-Disconnect -> Waveshare B1..B5
    for (let r = 0; r < 7; r++) {
      const ly = ROW_Y[r] - 22;
      this._addWireMM('sensor', [
        [-332, ly - 5, 24],
        [-314, ly - 5, 24],
        [COL_X[4], ly - 5, 24],
      ], 0x10b981, 0.0022, false);
      for (let c = 0; c < 5; c++) {
        this._addWireMM('sensor', [
          [COL_X[c] + 6, ly - 5, 24],
          [COL_X[c] + 6, ly - 5, 58],
        ], 0x10b981, 0.0014, false);
      }
    }
    for (let b = 0; b < 5; b++) {
      const slot = RELAY_SLOTS[b];
      const ductX = slot.x < -180 ? -190 : -80;
      this._addWireMM('sensor', [
        [-332, 200, 22],
        [ductX + 6, 200, 22],
        [ductX + 6, 200, slot.z],
        [slot.x + 18, 224, slot.z],
      ], 0x10b981, 0.0024, false);
    }

    // 6. Honeywell 1470g USB -> SXP Pole -> AIO
    this._addWireMM('hdmi', [
      [290, 1114, 120],
      [290, 1084, 45],
      [6, 1084, 45],
      [6, 1300, 45],
      [35, 1222, 86],
    ], 0x3b82f6, 0.0032);
  }

  _initLabels() {
    this.labelsEl.innerHTML = '';
    this.labelsEl.style.display = this.state.showLabels ? 'block' : 'none';
    for (const c of COMPONENTS_META) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'lbl';
      el.textContent = c.name;
      el.dataset.id = c.id;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.focusComponent(c.id);
      });
      this.labelsEl.appendChild(el);
      this.labelEls.set(c.id, { el, meta: c });
    }
  }

  _initEvents() {
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.cartRoot.children, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        if (hit.object.userData.drawerNum) {
          this.toggleDrawer(hit.object.userData.drawerNum);
          return;
        }
        if (hit.object.userData.compId) {
          this.focusComponent(hit.object.userData.compId);
          return;
        }
      }
    });

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.stageEl.clientWidth;
    const h = this.stageEl.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  toggleDrawer(num) {
    const d = this.drawers.find((x) => x.num === num);
    if (!d) return;
    d.open = !d.open;
    if (num === 18) {
      this.state.drawer18Open = d.open;
      const cb = document.getElementById('chk-d18');
      if (cb) cb.checked = d.open;
    }
    if (d.open && this.monitorScreenMat) {
      const tex = makeMonitorScreenTexture(num);
      this.monitorScreenMat.map = tex;
      this.monitorScreenMat.emissiveMap = tex;
      this.monitorScreenMat.needsUpdate = true;
    }
  }

  setState(patch) {
    Object.assign(this.state, patch);

    this.mat.absShell.transparent = this.state.xray;
    this.mat.absShell.opacity = this.state.xray ? 0.16 : 1.0;
    this.mat.absShell.depthWrite = !this.state.xray;
    this.mat.absShell.needsUpdate = true;

    const d18 = this.drawers.find((x) => x.num === 18);
    if (d18) d18.open = this.state.drawer18Open;

    if (this.backPanelGroup) {
      this.backPanelGroup.visible = !this.state.backRemoved;
    }

    if (this.dimsGroup) {
      this.dimsGroup.visible = !!this.state.showDims;
    }

    if (this.psu12vGroup && this.cigPlugGroup) {
      this.psu12vGroup.visible = this.state.powerMode === 'adp';
      this.cigPlugGroup.visible = this.state.powerMode === 'cig';
    }

    for (const [bus, meshes] of Object.entries(this.wireGroups)) {
      const busOn = !!this.state.wireVis[bus];
      for (const m of meshes) {
        const tag = m.userData.modeTag || 'both';
        m.visible = busOn && (tag === 'both' || tag === this.state.powerMode);
      }
    }

    this.labelsEl.style.display = this.state.showLabels ? 'block' : 'none';
  }

  setLighting(mode) {
    this.state.lighting = mode;
    this.stageEl.classList.remove('theme-dark', 'theme-clinic');
    if (mode === 'dark') {
      this.stageEl.classList.add('theme-dark');
      this.scene.environmentIntensity = 0.55;
      this.keyLight.intensity = 1.45;
      this.hemiLight.intensity = 0.55;
      this.rimLight.intensity = 0.95;
    } else if (mode === 'clinic') {
      this.stageEl.classList.add('theme-clinic');
      this.scene.environmentIntensity = 0.85;
      this.keyLight.intensity = 1.75;
      this.hemiLight.intensity = 1.0;
      this.rimLight.intensity = 0.55;
    } else {
      this.scene.environmentIntensity = 0.72;
      this.keyLight.intensity = 1.65;
      this.hemiLight.intensity = 0.85;
      this.rimLight.intensity = 0.5;
    }
  }

  setCameraPreset(preset) {
    // Full-cart framing (0..1463 mm fits 100% cleanly inside viewport with studio margins!)
    const presets = {
      front: { pos: [0.0, 0.86, 2.76], tgt: [0, 0.73, 0] },
      back:  { pos: [0.0, 0.84, -2.68], tgt: [0, 0.72, 0] },
      iso:   { pos: [1.78, 1.34, 2.38], tgt: [0, 0.73, 0] },
      side:  { pos: [2.72, 0.84, 0.14], tgt: [0, 0.73, 0] },
    };
    const p = presets[preset] || presets.iso;
    this._animateCamera(p.pos, p.tgt);
  }

  focusComponent(compId) {
    const meta = COMPONENTS_META.find((c) => c.id === compId);
    if (!meta) return;
    this.selectedCompId = compId;

    if (['ecoflow', 'relays', 'fusebox'].includes(compId) && !this.state.doorOpen) {
      this.setState({ doorOpen: true });
      const cb = document.getElementById('chk-door');
      if (cb) cb.checked = true;
    }
    if (['locks', 'psu12v', 'fan80', 'grommet'].includes(compId) && !this.state.backRemoved) {
      this.setState({ backRemoved: true });
      const cb = document.getElementById('chk-back');
      if (cb) cb.checked = true;
    }

    this._animateCamera(meta.camPos, meta.target);

    for (const [id, item] of this.labelEls.entries()) {
      item.el.classList.toggle('hi', id === compId);
    }
    if (this.onSelectComponent) this.onSelectComponent(meta);
  }

  _animateCamera(posArr, tgtArr) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...posArr),
      startTgt: this.controls.target.clone(),
      endTgt: new THREE.Vector3(...tgtArr),
      t: 0,
    };
  }

  _updateLabels() {
    if (!this.state.showLabels) return;
    const w = this.stageEl.clientWidth;
    const h = this.stageEl.clientHeight;
    const v = new THREE.Vector3();
    const placed = [];

    for (const [id, { el, meta }] of this.labelEls.entries()) {
      const isInternal = meta.group === 'power';
      const internalVisible = this.state.xray || this.state.doorOpen || this.state.backRemoved;
      if (isInternal && !internalVisible && id !== this.selectedCompId) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      v.set(...meta.labelPos).project(this.camera);
      if (v.z > 1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      let x = (v.x * 0.5 + 0.5) * w;
      let y = (-v.y * 0.5 + 0.5) * h;

      for (const p of placed) {
        if (Math.abs(x - p.x) < 115 && Math.abs(y - p.y) < 26) {
          y = p.y - 28;
        }
      }
      placed.push({ x, y });

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -135%)`;
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.camAnim) {
      this.camAnim.t += dt * 2.4;
      const ease = 1 - Math.pow(1 - Math.min(this.camAnim.t, 1), 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTgt, this.camAnim.endTgt, ease);
      if (this.camAnim.t >= 1) this.camAnim = null;
    }

    for (const d of this.drawers) {
      const target = d.open ? 0.175 : 0;
      d.currentOffset += (target - d.currentOffset) * Math.min(1, dt * 10);
      d.group.position.z = d.baseZ + d.currentOffset;
    }

    if (this.doorPivot) {
      const targetRot = this.state.doorOpen ? 1.88 : 0;
      this.doorPivot.rotation.y += (targetRot - this.doorPivot.rotation.y) * Math.min(1, dt * 8);
    }

    if (this.fanRotor) {
      this.fanRotor.rotation.z -= dt * 14;
    }

    for (const led of this.relayLeds) {
      led.mesh.visible = Math.sin(elapsed * 7 + led.phase) > 0.35;
    }

    for (const p of this.flowPulses) {
      const modeOk = p.modeTag === 'both' || p.modeTag === this.state.powerMode;
      const show = this.state.animateFlow && this.state.wireVis[p.bus] && modeOk;
      p.mesh.visible = show;
      if (show) {
        p.t = (p.t + dt * p.speed) % 1;
        p.curve.getPointAt(p.t, p.mesh.position);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this._updateLabels();
  }
}
