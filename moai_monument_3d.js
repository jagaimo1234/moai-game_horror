/**
 * 🗿 Moai Monument 3D (moai_monument_3d.js)
 * これまで世に送り出したモアイ作品を 3D (おすわりモアイ.glb) で
 * 積み上げたり、工場コンベヤーや配達タウンの動くジオラマで楽しむインタラクティブ統計ビューア
 */

const THREE_CDN = 'three';
const ORBIT_CDN = 'three/addons/controls/OrbitControls.js';
const GLTF_CDN = 'three/addons/loaders/GLTFLoader.js';
const ENV_CDN = 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = 'models/osuwari_moai_lite.glb';
const MOAI_UNIT_HEIGHT_CM = 7.5; // 1体あたり約7.5cm換算
const MAX_INSTANCES = 3000;
const LEGACY_OFFSET_KEY = 'moai_monument_legacy_offset_v1';

// イベント別の地層カラーパレット
const EVENT_PALETTE = [
  '#22d3ee', // シアン
  '#fb7185', // コーラルピンク
  '#fbbf24', // サンゴールド
  '#a78bfa', // パープル
  '#38bdf8', // スカイブルー
  '#34d399', // エメラルド
  '#fb923c', // オレンジ
  '#f472b6', // マゼンタ
];
const LEGACY_COLOR = '#94a3b8';
const SIM_COLOR = '#fde047';

// ランドマーク換算リスト (height in meters)
const LANDMARKS = [
  { name: '実物大モアイ像（標準）', icon: '🗿', meters: 4.0 },
  { name: '鎌倉の大仏', icon: '🙏', meters: 11.3 },
  { name: '牛久大仏の顔', icon: '😮', meters: 20.0 },
  { name: '自由の女神（像本体）', icon: '🗽', meters: 46.0 },
  { name: '五重塔（東寺）', icon: '🏯', meters: 55.0 },
  { name: '通天閣', icon: '🗼', meters: 103.0 },
  { name: 'ギザの大ピラミッド', icon: '🔺', meters: 138.0 },
  { name: '東京タワー', icon: '🗼', meters: 333.0 },
  { name: '東京スカイツリー', icon: '✨', meters: 634.0 },
];

// 既知のイベント順序（古い順 = 地層の下から上）
const CHRONO_HINT = [
  'kurima',
  'designfesta',
  'hmj',
  'Kanazawa2026',
  'designfesta64',
  'sapporo2026',
  'osakahmj20261212',
  'minne',
];

const FALLBACK_LABELS = {
  kurima: 'クリマ54',
  designfesta: 'デザフェス63',
  hmj: 'HMJ 26 7月',
  Kanazawa2026: '金沢ハンドメイドマルシェ',
  designfesta64: 'デザフェス64',
  sapporo2026: 'モノヴィレ',
  osakahmj20261212: '大阪HMJ 12月',
  minne: 'minne',
};

const STORY_BADGE_INFO = {
  pyramid: '🏛️ モアイ・ピラミッド：イベントの歴史が地層になって積み上がる神殿',
  tower: '🗼 バベルの塔：天空へ螺旋階段のように伸びるモアイタワー',
  army: '🏟️ モアイ兵馬俑：全員があなたを見つめてウェーブする大行進',
  mound: '🏔️ ジャラジャラ山盛り：バケツからぶちまけたようなモアイの山',
  planet: '🪐 モアイ惑星：宇宙に浮かぶモアイだけの星',
  factory: '🏭 モアイ工場ライン：3D造形 → 検品レーザー → コンベヤー出荷パレットへ！',
  delivery: '🚚 お客さんの元へ配達タウン：中央の工房から光の宅配便でお家へお届け中！',
  carnival: '🎡 モアイ遊園地＆UFO：3段メリーゴーランド＋上空のUFOビーム祭！',
};

function easeOutBounce(t) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// 決定的な疑似乱数
function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// 工場コンベヤーの折れ線パス上の位置と向きを取得 (t: 0..1)
function sampleFactoryPath(t) {
  // パス: (-11.5, 0) -> (-2.5, 0) [印刷&直線] -> (2.5, 0) [検品ゲート] -> (7.5, 0) [出荷端]
  // さらに手前に折り返すL字ラインで見た目も楽しく！
  // Seg1 (0..0.55): (-11, 1.35, -3.5) -> (6.5, 1.35, -3.5)  (メインコンベヤー)
  // Seg2 (0.55..0.82): (6.5, 1.35, -3.5) -> (6.5, 1.35, 4.5) (ターンテーブル→出荷コンベヤー)
  // Seg3 (0.82..1.0): (6.5, 1.35, 4.5) -> 出荷パレットへジャンプ着地！
  if (t <= 0.55) {
    const u = t / 0.55;
    return {
      x: -11.0 + u * 17.5,
      y: 1.35,
      z: -3.5,
      ry: Math.PI / 2,
      stage: u < 0.14 ? 'printing' : (u > 0.48 && u < 0.62 ? 'scanning' : 'belt'),
      stageU: u < 0.14 ? u / 0.14 : u,
    };
  }
  if (t <= 0.84) {
    const u = (t - 0.55) / 0.29;
    return {
      x: 6.5,
      y: 1.35,
      z: -3.5 + u * 8.0,
      ry: 0,
      stage: 'belt2',
      stageU: u,
    };
  }
  // ジャンプして出荷エリアに着地
  const u = (t - 0.84) / 0.16;
  const arcY = Math.sin(u * Math.PI) * 2.4;
  return {
    x: 6.5 + u * 3.2,
    y: 1.35 * (1 - u) + arcY,
    z: 4.5 + u * 1.4,
    ry: u * Math.PI * 2,
    stage: 'jump',
    stageU: u,
  };
}

class MoaiMonument3DController {
  constructor() {
    this.initialized = false;
    this.initializing = false;
    this.THREE = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.instancedMesh = null;
    this.groundMesh = null;
    this.ringMesh = null;
    this.starsMesh = null;

    // ストーリー演出ジオラマ用グループ＆動的パーツ参照
    this.dioramaGroups = {};
    this.factoryAnim = null;
    this.deliveryAnim = null;
    this.carnivalAnim = null;

    this.baseGeometry = null;
    this.baseMaterial = null;
    this.modelLoaded = false;

    this.formation = 'pyramid'; // pyramid | tower | army | mound | planet | factory | delivery | carnival
    this.colorMode = 'strata';  // strata | original | rainbow
    this.autoRotate = true;
    this.waveEnabled = true;
    this.speedMultiplier = 1.0;

    this.realBreakdown = [];
    this.realTotal = 0;
    this.posOnlyTotal = 0;
    this.archiveTotal = 0;
    this.legacyOffset = parseInt(localStorage.getItem(LEGACY_OFFSET_KEY) || '0', 10) || 0;
    this.simExtra = 0;

    this.activeCount = 0;
    this.targets = [];
    this.starts = [];
    this.animMode = 'drop';
    this.animStartTime = 0;
    this.animDuration = 1.6;
    this.storyClock = 0;
    this.lastFrameTime = 0;

    this.rafId = null;
    this.resizeObserver = null;
    this.dummy = null;
    this.tmpColor = null;
    this.desiredDistance = null;
    this.defaultCameraState = null;

    this.dbCtx = null;
  }

  getTotalCount() {
    return Math.min(MAX_INSTANCES, Math.max(0, this.realTotal + this.legacyOffset + this.simExtra));
  }

  async mount(dbCtx) {
    this.dbCtx = dbCtx || this.dbCtx;
    const container = document.getElementById('moai-monument-canvas-wrap');
    if (!container) return;

    if (this.initialized) {
      this.handleResize();
      await this.refreshData({ animate: false });
      return;
    }
    if (this.initializing) return;
    this.initializing = true;

    this.setLoadingStatus('🗿 3Dエンジンと「おすわりモアイ」を読み込み中...');

    try {
      const [THREE, orbitMod, gltfMod, envMod] = await Promise.all([
        import(THREE_CDN),
        import(ORBIT_CDN),
        import(GLTF_CDN),
        import(ENV_CDN),
      ]);

      this.THREE = THREE;
      this.dummy = new THREE.Object3D();
      this.tmpColor = new THREE.Color();

      this.setupScene(container, orbitMod.OrbitControls, envMod.RoomEnvironment);
      this.buildStoryDioramas();
      this.bindUIControls();

      await Promise.all([
        this.loadOsuwariModel(gltfMod.GLTFLoader),
        this.fetchAllShippedData(),
      ]);

      this.initialized = true;
      this.initializing = false;
      this.hideLoadingOverlay();
      this.updateSummaryUI();
      this.rebuildMonument({ animMode: 'drop' });
      this.startLoop();
    } catch (err) {
      this.initializing = false;
      console.error('[MoaiMonument3D] Init error:', err);
      this.setLoadingStatus('⚠️ 3Dビューアの読み込みに失敗しました: ' + (err?.message || err));
    }
  }

  setupScene(container, OrbitControls, RoomEnvironment) {
    const THREE = this.THREE;
    const width = Math.max(container.clientWidth || 720, 300);
    const height = Math.max(container.clientHeight || 500, 320);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.0095);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 320);
    this.camera.position.set(11, 9.5, 13);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    container.querySelectorAll('canvas').forEach((c) => c.remove());
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    dirLight.position.set(16, 26, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 100;
    const d = 22;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0008;
    this.scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x00d2ff, 0.95);
    rimLight.position.set(-16, 11, -15);
    this.scene.add(rimLight);

    // 台座（モアイ・ステージ）
    const stageGeo = new THREE.CylinderGeometry(16, 17.5, 0.7, 48);
    const stageMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.75,
      metalness: 0.25,
    });
    this.groundMesh = new THREE.Mesh(stageGeo, stageMat);
    this.groundMesh.position.y = -0.35;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    const ringGeo = new THREE.RingGeometry(15.6, 16.0, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#00d2ff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.rotation.x = -Math.PI / 2;
    this.ringMesh.position.y = 0.01;
    this.scene.add(this.ringMesh);

    // 星空パーティクル背景
    const starCount = 340;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 42 + seededRandom(i + 1) * 58;
      const theta = seededRandom(i + 501) * Math.PI * 2;
      const phi = Math.acos(2 * seededRandom(i + 1001) - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 2;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#93c5fd',
      size: 0.35,
      transparent: true,
      opacity: 0.65,
    });
    this.starsMesh = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starsMesh);

    this.renderer.domElement.style.touchAction = 'none';

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enableZoom = true;
    this.controls.zoomSpeed = 0.45; // タッチピンチも穏やかに
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.85;
    this.controls.maxDistance = 85;
    this.controls.minDistance = 4.0;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.target.set(0, 3.5, 0);

    // タッチ操作開始時はホイール補間を解除して競合を防ぐ
    this.controls.addEventListener('start', () => {
      this.desiredDistance = null;
    });

    // OrbitControls標準のホイール拡大縮小はトラックパッドや高速ホイールで急変しやすいため、
    // 移動量に比例した滑らかなカスタムズームに差し替える
    this.renderer.domElement.addEventListener('wheel', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();

      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 28;
      else if (e.deltaMode === 2) dy *= 240;
      if (e.ctrlKey) dy *= 2.5; // トラックパッドのピンチ操作

      const clamped = Math.max(-120, Math.min(120, dy));
      const curDist = this.camera.position.distanceTo(this.controls.target);
      const baseDist = (this.desiredDistance !== null) ? this.desiredDistance : curDist;
      const factor = Math.exp(clamped * 0.0009);
      this.desiredDistance = Math.max(
        this.controls.minDistance,
        Math.min(this.controls.maxDistance, baseDist * factor)
      );
    }, { passive: false, capture: true });

    this.renderer.domElement.addEventListener('dblclick', () => {
      this.triggerExplosion();
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }
    window.addEventListener('resize', () => this.handleResize());
  }

  // =========================================================================
  // 🎬 3種類の「動くストーリージオラマ」用 3Dプロップを構築
  // =========================================================================
  buildStoryDioramas() {
    this.dioramaGroups.factory = this.createFactoryDiorama();
    this.dioramaGroups.delivery = this.createDeliveryDiorama();
    this.dioramaGroups.carnival = this.createCarnivalDiorama();

    Object.values(this.dioramaGroups).forEach((grp) => {
      grp.visible = false;
      this.scene.add(grp);
    });
  }

  // 1) 🏭 モアイ工場コンベヤー
  createFactoryDiorama() {
    const THREE = this.THREE;
    const g = new THREE.Group();

    // 工場フロア
    const floorMat = new THREE.MeshStandardMaterial({ color: '#172030', roughness: 0.8, metalness: 0.15 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.3, 20), floorMat);
    floor.position.set(0, -0.15, 0);
    floor.receiveShadow = true;
    g.add(floor);

    // 黄色×黒の安全ライン枠
    const stripeGeo = new THREE.PlaneGeometry(26.5, 18.5);
    const stripeMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', wireframe: true, transparent: true, opacity: 0.25 });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.y = 0.02;
    g.add(stripe);

    const metalMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.7 });
    const darkBeltMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85, metalness: 0.1 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45, metalness: 0.3 });

    // メインコンベヤー1 (X: -11.5 to 7.2, Z: -3.5)
    const belt1 = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.32, 2.2), darkBeltMat);
    belt1.position.set(-2.1, 1.18, -3.5);
    belt1.castShadow = true;
    belt1.receiveShadow = true;
    g.add(belt1);

    // サイドレール1
    [-1.15, 1.15].forEach((dz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.26, 0.16), yellowMat);
      rail.position.set(-2.1, 1.32, -3.5 + dz);
      g.add(rail);
    });

    // コンベヤー脚1
    for (let lx = -10.5; lx <= 6.5; lx += 4.25) {
      [-0.85, 0.85].forEach((dz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.18, 8), metalMat);
        leg.position.set(lx, 0.59, -3.5 + dz);
        g.add(leg);
      });
    }

    // サブコンベヤー2 (X: 6.5, Z: -3.5 to 5.0)
    const belt2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 9.2), darkBeltMat);
    belt2.position.set(6.5, 1.18, 0.9);
    belt2.castShadow = true;
    belt2.receiveShadow = true;
    g.add(belt2);

    [-1.15, 1.15].forEach((dx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 9.2), yellowMat);
      rail.position.set(6.5 + dx, 1.32, 0.9);
      g.add(rail);
    });

    for (let lz = -2.0; lz <= 4.5; lz += 3.25) {
      [-0.85, 0.85].forEach((dx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.18, 8), metalMat);
        leg.position.set(6.5 + dx, 0.59, lz);
        g.add(leg);
      });
    }

    // 動くコンベヤーのスラット（光の矢印バー）
    const beltSlats1 = [];
    const slatMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.6 });
    for (let i = 0; i < 16; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 1.65), slatMat);
      slat.position.set(-11.0 + i * 1.15, 1.355, -3.5);
      g.add(slat);
      beltSlats1.push(slat);
    }
    const beltSlats2 = [];
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.03, 0.18), slatMat);
      slat.position.set(6.5, 1.355, -3.0 + i * 1.08);
      g.add(slat);
      beltSlats2.push(slat);
    }

    // 🖨️ 3Dプリンター造形ステーション (X = -10.5, Z = -3.5)
    const printerGroup = new THREE.Group();
    printerGroup.position.set(-10.2, 0, -3.5);
    const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.8 });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: '#00d2ff' });
    // 4本柱
    [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.28), frameMat);
      post.position.set(px, 2.3, pz);
      printerGroup.add(post);
    });
    // 上部屋根
    const pRoof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.45, 3.7), frameMat);
    pRoof.position.set(0, 4.65, 0);
    printerGroup.add(pRoof);
    const pTrim = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 3.8), cyanGlowMat);
    pTrim.position.set(0, 4.42, 0);
    printerGroup.add(pTrim);

    // 動く3Dプリントヘッド（ノズル）
    const nozzleGroup = new THREE.Group();
    nozzleGroup.position.set(0, 3.2, 0);
    const gantryBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.22), metalMat);
    nozzleGroup.add(gantryBar);
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.8, 0.75), yellowMat);
    headBox.position.y = -0.3;
    nozzleGroup.add(headBox);
    const laserCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.8, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    laserCone.position.y = -1.35;
    nozzleGroup.add(laserCone);
    printerGroup.add(nozzleGroup);
    g.add(printerGroup);

    // 🔍 検品ゲート (X = -1.2, Z = -3.5)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(-1.2, 0, -3.5);
    const gateMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 });
    [-1.45, 1.45].forEach((dz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.5, 0.38), gateMat);
      pillar.position.set(0, 1.75, dz);
      gateGroup.add(pillar);
    });
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 3.4), gateMat);
    gateTop.position.set(0, 3.55, 0);
    gateGroup.add(gateTop);
    const scanLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.24, 2.7),
      new THREE.MeshBasicMaterial({ color: '#34d399' })
    );
    scanLamp.position.set(0, 3.55, 0);
    gateGroup.add(scanLamp);
    const scanBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.2, 2.5),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.38 })
    );
    scanBeam.position.set(0, 2.35, 0);
    gateGroup.add(scanBeam);
    g.add(gateGroup);

    // 📦 出荷木製パレット台（倉庫の出荷積み上げエリア）
    const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85, metalness: 0.05 });
    const palletLocations = [
      [-6.5, 3.8, 7.6, 6.2],
      [1.0, 3.8, 5.4, 6.2],
      [10.2, 2.6, 5.6, 8.8],
    ];
    palletLocations.forEach(([px, pz, pw, pd]) => {
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.26, pd), woodMat);
      pallet.position.set(px, 0.13, pz);
      pallet.receiveShadow = true;
      g.add(pallet);
    });

    // 🚚 待機中のモアイ出荷トラック（右側奥）
    const truckGroup = new THREE.Group();
    truckGroup.position.set(11.2, 0, -5.8);
    truckGroup.rotation.y = -Math.PI / 2;
    const cargoMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4, metalness: 0.3 });
    const cabMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.25 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.5, 4.6), cargoMat);
    cargo.position.set(0, 1.75, -0.5);
    cargo.castShadow = true;
    truckGroup.add(cargo);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.9, 1.8), cabMat);
    cab.position.set(0, 1.45, 2.8);
    cab.castShadow = true;
    truckGroup.add(cab);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.1), cyanGlowMat);
    windshield.position.set(0, 1.85, 3.71);
    truckGroup.add(windshield);
    [[-1.3, 2.7], [1.3, 2.7], [-1.3, -1.5], [1.3, -1.5]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.38, 16), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.55, wz);
      truckGroup.add(wheel);
    });
    g.add(truckGroup);

    this.factoryAnim = { beltSlats1, beltSlats2, nozzleGroup, headBox, laserCone, scanLamp, scanBeam };
    return g;
  }

  // 2) 🚚 お客さんの元へ配達タウン
  createDeliveryDiorama() {
    const THREE = this.THREE;
    const g = new THREE.Group();

    // 街の芝生ベース
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(17.5, 18.5, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: '#14332a', roughness: 0.9, metalness: 0.05 })
    );
    grass.position.y = -0.2;
    grass.receiveShadow = true;
    g.add(grass);

    // 環状道路リング
    const road = new THREE.Mesh(
      new THREE.RingGeometry(4.6, 7.6, 48),
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.95, side: THREE.DoubleSide })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    g.add(road);

    // 道路の点線ライン
    const dashMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.6 });
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.9), dashMat);
      dash.position.set(Math.cos(ang) * 6.1, 0.03, Math.sin(ang) * 6.1);
      dash.rotation.y = -ang;
      g.add(dash);
    }

    // 🏛️ 中央の「金沢モア太郎 工房」
    const studioGroup = new THREE.Group();
    const studioWall = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.9, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 })
    );
    studioWall.position.y = 1.3;
    studioWall.castShadow = true;
    studioGroup.add(studioWall);

    const studioRoof = new THREE.Mesh(
      new THREE.ConeGeometry(3.3, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35, metalness: 0.4 })
    );
    studioRoof.position.y = 3.5;
    studioRoof.castShadow = true;
    studioGroup.add(studioRoof);

    const beaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.12, 12, 32),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.y = 4.6;
    studioGroup.add(beaconRing);
    g.add(studioGroup);

    // 🏘️ 外周に並ぶお客さんの家々（16軒）
    const houseColors = ['#fb7185', '#38bdf8', '#fbbf24', '#a78bfa', '#34d399', '#fb923c', '#f472b6', '#60a5fa'];
    const houses = [];
    const houseCount = 16;
    const houseRadius = 11.4;

    for (let i = 0; i < houseCount; i++) {
      const angle = (i / houseCount) * Math.PI * 2;
      const hx = Math.cos(angle) * houseRadius;
      const hz = Math.sin(angle) * houseRadius;

      const hGroup = new THREE.Group();
      hGroup.position.set(hx, 0, hz);
      hGroup.rotation.y = Math.atan2(-hx, -hz); // 工房の方向を向く

      const hHeight = 1.6 + seededRandom(i + 51) * 1.1;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, hHeight, 2.1),
        new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.75 })
      );
      wall.position.y = hHeight / 2;
      wall.castShadow = true;
      wall.receiveShadow = true;
      hGroup.add(wall);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.85, 1.25, 4),
        new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.55 })
      );
      roof.position.y = hHeight + 0.62;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      hGroup.add(roof);

      // 暖かい明かりの窓
      const winMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.72), winMat);
      win.position.set(0, hHeight * 0.55, 1.06);
      hGroup.add(win);

      // 到着時にフワッと浮かぶハッピーハート（光る球体クラスター）
      const heartPop = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: '#ff3366', transparent: true, opacity: 0 })
      );
      heartPop.position.set(0, hHeight + 2.0, 0);
      hGroup.add(heartPop);

      // 工房→家への光の配送アーク線
      const curvePts = [];
      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        const px = hx * u;
        const pz = hz * u;
        const py = 4.2 * (1 - u) + (hHeight + 0.8) * u + Math.sin(u * Math.PI) * 4.5;
        curvePts.push(new THREE.Vector3(px, py, pz));
      }
      const arcGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const arcMat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.36 });
      const arcLine = new THREE.Line(arcGeo, arcMat);
      g.add(arcLine);

      g.add(hGroup);
      houses.push({
        x: hx,
        z: hz,
        height: hHeight,
        angle,
        heartPop,
        winMat,
        flashUntil: 0,
      });
    }

    this.deliveryAnim = { houses, beaconRing };
    return g;
  }

  // 3) 🎡 モアイ遊園地＆UFO
  createCarnivalDiorama() {
    const THREE = this.THREE;
    const g = new THREE.Group();

    // メリーゴーランド回転台グループ
    const carouselGroup = new THREE.Group();

    const tierRadii = [11.5, 7.6, 4.0];
    const tierHeights = [0.4, 2.8, 5.2];
    const tierColors = ['#ec4899', '#06b6d4', '#f59e0b'];

    tierRadii.forEach((r, idx) => {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r + 0.3, 0.35, 40),
        new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.4, metalness: 0.5 })
      );
      disc.position.y = tierHeights[idx] - 0.18;
      disc.receiveShadow = true;
      carouselGroup.add(disc);

      const neon = new THREE.Mesh(
        new THREE.TorusGeometry(r + 0.08, 0.09, 10, 48),
        new THREE.MeshBasicMaterial({ color: tierColors[idx] })
      );
      neon.rotation.x = Math.PI / 2;
      neon.position.y = tierHeights[idx];
      carouselGroup.add(neon);
    });

    // 中央ポール＆カラフル屋根
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 9.2, 16),
      new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.25, metalness: 0.8 })
    );
    pole.position.y = 4.6;
    carouselGroup.add(pole);

    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(8.5, 2.4, 16),
      new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.45, metalness: 0.25 })
    );
    canopy.position.y = 9.2;
    carouselGroup.add(canopy);

    g.add(carouselGroup);

    // 🛸 上空をホバリングするモアイUFO！
    const ufoGroup = new THREE.Group();
    ufoGroup.position.set(0, 14.5, 0);

    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 4.2, 0.9, 28),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.25, metalness: 0.85 })
    );
    ufoGroup.add(saucer);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.78 })
    );
    dome.position.y = 0.4;
    ufoGroup.add(dome);

    const ufoRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.6, 0.14, 10, 32),
      new THREE.MeshBasicMaterial({ color: '#34d399' })
    );
    ufoRim.rotation.x = Math.PI / 2;
    ufoGroup.add(ufoRim);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(3.8, 12.5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    beam.position.y = -6.6;
    ufoGroup.add(beam);

    g.add(ufoGroup);

    this.carnivalAnim = { carouselGroup, ufoGroup, beam, tierRadii, tierHeights };
    return g;
  }

  handleResize() {
    if (!this.renderer || !this.camera) return;
    const container = document.getElementById('moai-monument-canvas-wrap');
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w < 50 || h < 50) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  async loadOsuwariModel(GLTFLoader) {
    const THREE = this.THREE;
    const loader = new GLTFLoader();

    return new Promise((resolve, reject) => {
      loader.load(
        MODEL_URL + '?v=1',
        (gltf) => {
          let foundMesh = null;
          gltf.scene.traverse((child) => {
            if (!foundMesh && child.isMesh && child.geometry) {
              foundMesh = child;
            }
          });

          if (!foundMesh) {
            reject(new Error('GLB内にメッシュが見つかりませんでした'));
            return;
          }

          const geom = foundMesh.geometry.clone();
          geom.computeBoundingBox();
          const box = geom.boundingBox;
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const scaleFactor = size.y > 0 ? 1.0 / size.y : 1.0;
          geom.translate(-center.x, -box.min.y, -center.z);
          geom.scale(scaleFactor, scaleFactor, scaleFactor);
          geom.computeVertexNormals();
          geom.computeBoundingBox();

          const origMat = Array.isArray(foundMesh.material) ? foundMesh.material[0] : foundMesh.material;
          let mat;
          if (origMat) {
            mat = origMat.clone();
            if (typeof mat.metalness === 'number') mat.metalness = Math.min(mat.metalness, 0.25);
            if (typeof mat.roughness === 'number') mat.roughness = Math.max(mat.roughness, 0.55);
            mat.color = new THREE.Color('#ffffff');
          } else {
            mat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.75, metalness: 0.1 });
          }

          this.baseGeometry = geom;
          this.baseMaterial = mat;

          this.instancedMesh = new THREE.InstancedMesh(this.baseGeometry, this.baseMaterial, MAX_INSTANCES);
          this.instancedMesh.castShadow = true;
          this.instancedMesh.receiveShadow = true;
          this.instancedMesh.frustumCulled = false;
          this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          this.instancedMesh.count = 0;
          this.scene.add(this.instancedMesh);

          this.modelLoaded = true;
          resolve();
        },
        (xhr) => {
          if (xhr.total > 0) {
            const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
            this.setLoadingStatus(`🗿 おすわりモアイ 3Dモデル読込中... ${pct}%`);
          }
        },
        (err) => reject(err)
      );
    });
  }

  async fetchAllShippedData() {
    const allEvents = (typeof window.getAllEvents === 'function')
      ? window.getAllEvents(window.eventConfigData || {})
      : {};

    const keySet = new Set([
      ...CHRONO_HINT,
      ...Object.keys(allEvents),
    ]);
    keySet.delete('history');
    keySet.delete('moairoom');
    keySet.delete('moai_specialroom');
    keySet.delete('_order');

    const keys = Array.from(keySet);
    const results = [];

    await Promise.all(keys.map(async (evKey) => {
      let recs = [];
      try {
        if (this.dbCtx && this.dbCtx.db && this.dbCtx.doc && this.dbCtx.getDoc) {
          const snap = await this.dbCtx.getDoc(this.dbCtx.doc(this.dbCtx.db, 'settings', 'sales_' + evKey));
          if (snap.exists() && Array.isArray(snap.data().records)) {
            recs = snap.data().records;
          }
        } else {
          const res = await fetch(`https://firestore.googleapis.com/v1/projects/moai-catalog/databases/(default)/documents/settings/sales_${encodeURIComponent(evKey)}`);
          if (res.ok) {
            const json = await res.json();
            const vals = json?.fields?.records?.arrayValue?.values || [];
            recs = vals.map((v) => {
              const items = (v.mapValue?.fields?.items?.arrayValue?.values || []).map((it) => ({
                qty: Number(it.mapValue?.fields?.qty?.integerValue || it.mapValue?.fields?.qty?.doubleValue || 1),
              }));
              const totalAmount = Number(
                v.mapValue?.fields?.totalAmount?.integerValue
                || v.mapValue?.fields?.total?.integerValue
                || 0
              );
              return { items, totalAmount };
            });
          }
        }
      } catch (e) {
        console.warn('[MoaiMonument3D] Failed to fetch sales_' + evKey, e);
      }

      let qty = 0;
      let sales = 0;
      recs.forEach((r) => {
        sales += Number(r.totalAmount !== undefined ? r.totalAmount : (r.total || 0));
        if (Array.isArray(r.items)) {
          r.items.forEach((it) => {
            qty += Number(it.qty || 0);
          });
        }
      });

      if (qty > 0) {
        const evInfo = allEvents[evKey] || {};
        results.push({
          key: evKey,
          label: evInfo.label || FALLBACK_LABELS[evKey] || evKey,
          date: evInfo.date || '',
          count: qty,
          sales,
        });
      }
    }));

    results.sort((a, b) => {
      const ia = CHRONO_HINT.indexOf(a.key);
      const ib = CHRONO_HINT.indexOf(b.key);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return (a.date || '').localeCompare(b.date || '');
    });

    // Also load isolated legacy archive from authenticated private Firestore cache (window.legacyArchiveCache)
    // Never fetch public static JSON so unauthenticated visitors cannot access sales data
    const archiveStrata = [];
    let archiveQtySum = 0;
    try {
      const aData = window.legacyArchiveCache || null;
      if (aData && Array.isArray(aData.sales)) {
        const byYear = {};
        (aData.sales || []).forEach((s) => {
          const yr = String(s.year || '過去');
          if (!byYear[yr]) byYear[yr] = { qty: 0, sales: 0 };
          byYear[yr].qty += Number(s.qty || 1);
          byYear[yr].sales += Number(s.amount || 0);
        });
        Object.keys(byYear).sort().forEach((yr) => {
          const v = byYear[yr];
          if (v.qty > 0) {
            archiveQtySum += v.qty;
            archiveStrata.push({
              key: `archive_${yr}`,
              label: yr === '2026' ? '2026年EC(minne等)' : `${yr}年アーカイブ`,
              date: `${yr}-01-01`,
              count: v.qty,
              sales: v.sales,
              isArchive: true,
            });
          }
        });
      }
    } catch (e) {
      console.warn('[MoaiMonument3D] Legacy archive load skipped:', e);
    }

    const posOnlyTotal = results.reduce((sum, r) => sum + r.count, 0);
    const combined = [...archiveStrata, ...results];
    combined.forEach((item, idx) => {
      item.color = EVENT_PALETTE[idx % EVENT_PALETTE.length];
    });

    this.posOnlyTotal = posOnlyTotal;
    this.archiveTotal = archiveQtySum;
    this.realBreakdown = combined;
    this.realTotal = posOnlyTotal + archiveQtySum;
  }

  async refreshData({ animate = false } = {}) {
    await this.fetchAllShippedData();
    this.updateSummaryUI();
    if (this.modelLoaded) {
      this.rebuildMonument({ animMode: animate ? 'drop' : 'morph' });
    }
  }

  buildInstanceMetaList() {
    const list = [];
    if (this.legacyOffset > 0) {
      for (let i = 0; i < this.legacyOffset; i++) {
        list.push({ color: LEGACY_COLOR, label: 'POS導入前' });
      }
    }
    this.realBreakdown.forEach((ev) => {
      for (let i = 0; i < ev.count; i++) {
        list.push({ color: ev.color, label: ev.label });
      }
    });
    if (this.simExtra > 0) {
      for (let i = 0; i < this.simExtra; i++) {
        list.push({ color: SIM_COLOR, label: '未来シミュ' });
      }
    }
    return list.slice(0, MAX_INSTANCES);
  }

  computeTargets(metaList) {
    const count = metaList.length;
    const targets = [];
    if (count === 0) return { targets, focusY: 2.0, camDist: 14 };

    const formation = this.formation;

    // --- 🏛️ ピラミッド ---
    if (formation === 'pyramid') {
      let n = 1;
      while ((n * (n + 1) * (2 * n + 1)) / 6 < count) n++;
      const stepXZ = 0.72;
      const stepY = 0.88;
      let idx = 0;
      let maxY = 0;

      for (let layer = 0; layer < n && idx < count; layer++) {
        const side = n - layer;
        const offset = ((side - 1) * stepXZ) / 2;
        const y = layer * stepY;
        maxY = y;

        const coords = [];
        for (let gx = 0; gx < side; gx++) {
          for (let gz = 0; gz < side; gz++) {
            const dx = gx - (side - 1) / 2;
            const dz = gz - (side - 1) / 2;
            coords.push({ gx, gz, dist: Math.max(Math.abs(dx), Math.abs(dz)) });
          }
        }
        const isPartialTopLayer = (idx + coords.length > count);
        coords.sort((a, b) => (isPartialTopLayer ? a.dist - b.dist : b.dist - a.dist));

        for (let c = 0; c < coords.length && idx < count; c++) {
          const { gx, gz } = coords[c];
          const x = gx * stepXZ - offset;
          const z = gz * stepXZ - offset;
          const ry = (Math.abs(x) < 0.05 && Math.abs(z) < 0.05) ? 0 : Math.atan2(x, z);
          targets.push({ x, y, z, rx: 0, ry, rz: 0, scale: 1.0, colorHex: metaList[idx].color });
          idx++;
        }
      }
      const radius = (n * stepXZ) * 0.55;
      return { targets, focusY: maxY * 0.45, camDist: Math.max(12, radius * 2.5 + maxY * 0.8) };
    }

    // --- 🗼 バベルの塔 ---
    if (formation === 'tower') {
      const ringCap = count > 800 ? 18 : (count > 250 ? 14 : 10);
      const baseRadius = ringCap * 0.135;
      const stepY = 0.90;
      let maxY = 0;

      for (let i = 0; i < count; i++) {
        const progress = i / Math.max(1, count - 1);
        const layer = Math.floor(i / ringCap);
        const slot = i % ringCap;
        const taper = 1.0 - progress * 0.58;
        const radius = Math.max(0.45, baseRadius * taper);
        const angle = (slot / ringCap) * Math.PI * 2 + layer * 0.35;
        const y = layer * stepY;
        maxY = y;

        if (i === count - 1 && count > ringCap) {
          targets.push({
            x: 0, y: y + stepY * 0.85, z: 0,
            rx: 0, ry: 0, rz: 0, scale: 1.45, colorHex: metaList[i].color,
          });
          maxY = y + stepY * 1.4;
        } else {
          targets.push({
            x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius,
            rx: 0, ry: Math.atan2(Math.cos(angle), Math.sin(angle)), rz: 0,
            scale: 0.96, colorHex: metaList[i].color,
          });
        }
      }
      return { targets, focusY: maxY * 0.50, camDist: Math.max(18, maxY * 1.62) };
    }

    // --- 🏟️ モアイ兵馬俑 ---
    if (formation === 'army') {
      let idx = 0;
      let row = 0;
      let maxR = 2;
      let maxY = 0;

      while (idx < count) {
        const radius = 1.6 + row * 0.92;
        const circumference = Math.PI * 2 * radius;
        const slots = Math.max(6, Math.floor(circumference / 0.78));
        const y = row * 0.28;
        maxR = radius;
        maxY = y;

        for (let s = 0; s < slots && idx < count; s++) {
          const angle = (s / slots) * Math.PI * 2;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          targets.push({
            x, y, z, rx: 0, ry: Math.atan2(x, z), rz: 0,
            scale: 0.98, colorHex: metaList[idx].color,
          });
          idx++;
        }
        row++;
      }
      return { targets, focusY: maxY * 0.4 + 1.0, camDist: Math.max(12, maxR * 2.1) };
    }

    // --- 🏔️ ジャラジャラ山盛り ---
    if (formation === 'mound') {
      const maxH = Math.pow(count, 0.36) * 1.15;
      const baseR = Math.pow(count, 0.36) * 1.45;
      let maxY = 0;

      for (let i = 0; i < count; i++) {
        const p = i / Math.max(1, count - 1);
        const layerH = Math.pow(p, 0.78) * maxH;
        const maxRAtH = Math.max(0.25, baseR * (1 - p * 0.88));
        const r = Math.sqrt(seededRandom(i * 3 + 11)) * maxRAtH;
        const angle = seededRandom(i * 7 + 23) * Math.PI * 2;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const y = Math.max(0, layerH + (seededRandom(i * 11 + 5) - 0.3) * 0.55);
        maxY = Math.max(maxY, y);

        targets.push({
          x, y, z,
          rx: (seededRandom(i * 13 + 7) - 0.5) * 1.15,
          ry: seededRandom(i * 19 + 31) * Math.PI * 2,
          rz: (seededRandom(i * 17 + 19) - 0.5) * 1.15,
          scale: 0.92 + seededRandom(i * 23 + 3) * 0.16,
          colorHex: metaList[i].color,
        });
      }
      return { targets, focusY: maxY * 0.45, camDist: Math.max(12, baseR * 2.4 + maxY * 0.5) };
    }

    // --- 🪐 モアイ惑星 ---
    if (formation === 'planet') {
      const sphereR = Math.max(2.2, Math.sqrt(count) * 0.24);
      const centerY = sphereR + 1.8;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const up = new this.THREE.Vector3(0, 1, 0);
      const dir = new this.THREE.Vector3();
      const quat = new this.THREE.Quaternion();
      const euler = new this.THREE.Euler();

      for (let i = 0; i < count; i++) {
        const yNorm = 1 - (i / Math.max(1, count - 1)) * 2;
        const rAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
        const theta = goldenAngle * i;
        const nx = Math.cos(theta) * rAtY;
        const ny = yNorm;
        const nz = Math.sin(theta) * rAtY;

        dir.set(nx, ny, nz).normalize();
        quat.setFromUnitVectors(up, dir);
        euler.setFromQuaternion(quat);

        targets.push({
          x: nx * sphereR, y: centerY + ny * sphereR, z: nz * sphereR,
          rx: euler.x, ry: euler.y, rz: euler.z,
          scale: 0.92, colorHex: metaList[i].color,
        });
      }
      return { targets, focusY: centerY, camDist: Math.max(12, sphereR * 3.4) };
    }

    // --- 🏭 モアイ工場コンベヤー ---
    if (formation === 'factory') {
      // 末尾の最大34体を「いまコンベヤーを流れている現役モアイ」、残りを3つの木製出荷パレットに山積み！
      const conveyorCount = Math.min(34, Math.max(1, count));
      const palletCount = count - conveyorCount;

      const pallets = [
        { cx: -6.5, cz: 3.8, cols: 9, rows: 7 },
        { cx: 1.0, cz: 3.8, cols: 6, rows: 7 },
        { cx: 10.2, cz: 2.6, cols: 6, rows: 10 },
      ];
      const stepXZ = 0.76;
      const stepY = 0.90;

      for (let i = 0; i < palletCount; i++) {
        const pIdx = i % pallets.length;
        const localIdx = Math.floor(i / pallets.length);
        const pal = pallets[pIdx];
        const perLayer = pal.cols * pal.rows;
        const layer = Math.floor(localIdx / perLayer);
        const slot = localIdx % perLayer;
        const gx = slot % pal.cols;
        const gz = Math.floor(slot / pal.cols);
        const x = pal.cx + (gx - (pal.cols - 1) / 2) * stepXZ;
        const z = pal.cz + (gz - (pal.rows - 1) / 2) * stepXZ;
        const y = 0.26 + layer * stepY;

        targets.push({
          x, y, z, rx: 0, ry: 0, rz: 0, scale: 0.95,
          colorHex: metaList[i].color,
          storyRole: 'pallet',
        });
      }

      for (let j = 0; j < conveyorCount; j++) {
        const idx = palletCount + j;
        const phase = j / conveyorCount;
        const sample = sampleFactoryPath(phase);
        targets.push({
          x: sample.x, y: sample.y, z: sample.z,
          rx: 0, ry: sample.ry, rz: 0, scale: 1.05,
          colorHex: metaList[idx].color,
          storyRole: 'conveyor',
          storyPhase: phase,
        });
      }
      return { targets, focusY: 1.6, camDist: 21, preferredCamPos: [4, 11.5, 17.5] };
    }

    // --- 🚚 お客さんの元へ配達タウン ---
    if (formation === 'delivery') {
      const houses = this.deliveryAnim ? this.deliveryAnim.houses : [];
      const hCount = Math.max(1, houses.length);
      const flyingCount = Math.min(36, Math.max(1, Math.floor(count * 0.08)));
      const deliveredCount = count - flyingCount;

      // 既に届いたモアイたち：各お家の庭先＆屋根＆通りにズラリと幸せに並ぶ！
      for (let i = 0; i < deliveredCount; i++) {
        const hIdx = i % hCount;
        const slot = Math.floor(i / hCount);
        const h = houses[hIdx] || { x: 10, z: 0, height: 2, angle: 0 };

        // お家の周りのグリッド＆庭先に配置（溢れたら屋根の上にもちょこんと座る！）
        const ring = Math.floor(slot / 6);
        const posInRing = slot % 6;
        const spreadAngle = h.angle + (posInRing - 2.5) * 0.068;
        const radialOffset = 2.0 + ring * 0.72;
        const isRoof = (slot > 0 && slot % 11 === 0);

        const x = isRoof
          ? h.x + (seededRandom(i * 3) - 0.5) * 0.8
          : Math.cos(spreadAngle) * (11.4 + (ring % 2 === 0 ? radialOffset : -radialOffset * 0.75));
        const z = isRoof
          ? h.z + (seededRandom(i * 3 + 1) - 0.5) * 0.8
          : Math.sin(spreadAngle) * (11.4 + (ring % 2 === 0 ? radialOffset : -radialOffset * 0.75));
        const y = isRoof ? (h.height + 1.15) : 0;

        targets.push({
          x, y, z,
          rx: 0, ry: Math.atan2(-x, -z), rz: 0,
          scale: isRoof ? 0.85 : 0.92,
          colorHex: metaList[i].color,
          storyRole: 'delivered',
          houseIdx: hIdx,
        });
      }

      // 現在まさに工房から空を飛んでお客さんの家へ配達中のモアイ！
      for (let j = 0; j < flyingCount; j++) {
        const idx = deliveredCount + j;
        const hIdx = j % hCount;
        const phase = j / flyingCount;
        targets.push({
          x: 0, y: 4.5, z: 0,
          rx: 0, ry: 0, rz: 0, scale: 1.08,
          colorHex: metaList[idx].color,
          storyRole: 'flying',
          houseIdx: hIdx,
          storyPhase: phase,
        });
      }
      return { targets, focusY: 2.2, camDist: 34, preferredCamPos: [0, 19.5, 29.0] };
    }

    // --- 🎡 モアイ遊園地＆UFO ---
    const ufoCount = Math.min(20, Math.max(1, Math.floor(count * 0.04)));
    const rideCount = count - ufoCount;
    const tierRadii = [10.6, 9.2, 7.0, 5.6, 3.3];
    const tierY = [0.4, 0.4, 2.8, 2.8, 5.2];

    for (let i = 0; i < rideCount; i++) {
      const tIdx = i % tierRadii.length;
      const slot = Math.floor(i / tierRadii.length);
      const slotsInTier = Math.max(8, Math.ceil(rideCount / tierRadii.length));
      const baseAngle = (slot / slotsInTier) * Math.PI * 2 + tIdx * 0.4;
      const r = tierRadii[tIdx];
      const y = tierY[tIdx];

      targets.push({
        x: Math.cos(baseAngle) * r,
        y,
        z: Math.sin(baseAngle) * r,
        rx: 0,
        ry: Math.atan2(Math.cos(baseAngle), Math.sin(baseAngle)),
        rz: 0,
        scale: 0.95,
        colorHex: metaList[i].color,
        storyRole: 'carousel',
        carouselRadius: r,
        carouselBaseY: y,
        carouselAngle: baseAngle,
        carouselDir: tIdx % 2 === 0 ? 1 : -1,
      });
    }

    for (let j = 0; j < ufoCount; j++) {
      const idx = rideCount + j;
      targets.push({
        x: 0, y: 8.5, z: 0,
        rx: 0, ry: 0, rz: 0, scale: 1.12,
        colorHex: metaList[idx].color,
        storyRole: 'ufo',
        storyPhase: j / ufoCount,
      });
    }
    return { targets, focusY: 6.5, camDist: 32, preferredCamPos: [17, 15.5, 26.5] };
  }

  rebuildMonument({ animMode = 'drop', onlyDropFromIndex = -1 } = {}) {
    if (!this.modelLoaded || !this.instancedMesh) return;

    const metaList = this.buildInstanceMetaList();
    const prevTargets = this.targets;
    const { targets, focusY, camDist, preferredCamPos } = this.computeTargets(metaList);
    const count = targets.length;

    const starts = [];
    for (let i = 0; i < count; i++) {
      const t = targets[i];
      if (onlyDropFromIndex >= 0 && i < onlyDropFromIndex && prevTargets[i]) {
        const p = prevTargets[i];
        starts.push({ x: p.x, y: p.y, z: p.z, rx: p.rx, ry: p.ry, rz: p.rz, delay: 0 });
      } else if (animMode === 'morph' && prevTargets[i]) {
        const p = prevTargets[i];
        starts.push({ x: p.x, y: p.y, z: p.z, rx: p.rx, ry: p.ry, rz: p.rz, delay: (i / Math.max(1, count)) * 0.20 });
      } else {
        const spread = 1.6;
        const dropHeight = 14 + seededRandom(i + 77) * 14;
        const progress = onlyDropFromIndex >= 0
          ? (i - onlyDropFromIndex) / Math.max(1, count - onlyDropFromIndex)
          : i / Math.max(1, count);
        starts.push({
          x: t.x + (seededRandom(i * 5 + 1) - 0.5) * spread,
          y: t.y + dropHeight,
          z: t.z + (seededRandom(i * 5 + 2) - 0.5) * spread,
          rx: t.rx + (seededRandom(i * 5 + 3) - 0.5) * 3.0,
          ry: t.ry + (seededRandom(i * 5 + 4) - 0.5) * 4.0,
          rz: t.rz + (seededRandom(i * 5 + 5) - 0.5) * 3.0,
          delay: progress * (onlyDropFromIndex >= 0 ? 0.45 : 0.90),
        });
      }
    }

    this.targets = targets;
    this.starts = starts;
    this.activeCount = count;
    this.animMode = onlyDropFromIndex >= 0 ? 'drop' : animMode;
    this.animStartTime = performance.now() / 1000;
    this.animDuration = this.animMode === 'morph' ? 0.90 : 1.00;

    this.instancedMesh.count = count;
    this.applyColors();

    // ジオラマプロップの表示切替
    const isStory = (this.formation === 'factory' || this.formation === 'delivery' || this.formation === 'carnival');
    Object.entries(this.dioramaGroups).forEach(([key, grp]) => {
      grp.visible = (key === this.formation);
    });

    if (this.groundMesh && this.ringMesh) {
      const showDefaultStage = !isStory && this.formation !== 'planet';
      this.groundMesh.visible = showDefaultStage;
      this.ringMesh.visible = showDefaultStage;
      if (showDefaultStage) {
        const stageScale = Math.max(0.75, Math.min(2.2, camDist / 16));
        this.groundMesh.scale.set(stageScale, 1, stageScale);
        this.ringMesh.scale.set(stageScale, stageScale, 1);
      }
    }

    // ストーリーバッジテキスト更新
    const badgeEl = document.getElementById('mm3d-story-badge');
    if (badgeEl) {
      badgeEl.textContent = STORY_BADGE_INFO[this.formation] || '';
    }

    if (onlyDropFromIndex < 0) {
      this.desiredDistance = null;
      this.controls.maxPolarAngle = (this.formation === 'planet') ? Math.PI : Math.PI * 0.49;
      this.controls.target.set(0, focusY, 0);
      if (preferredCamPos) {
        this.camera.position.set(preferredCamPos[0], preferredCamPos[1], preferredCamPos[2]);
      } else {
        const curDir = this.camera.position.clone().sub(this.controls.target);
        if (curDir.length() < 0.1) curDir.set(0.65, 0.48, 0.78);
        curDir.normalize().multiplyScalar(camDist);
        if (curDir.y < 2.2) curDir.y = camDist * 0.38;
        this.camera.position.copy(this.controls.target).add(curDir);
      }
      this.controls.maxDistance = Math.max(70, camDist * 2.6);
      this.defaultCameraState = {
        target: this.controls.target.clone(),
        position: this.camera.position.clone(),
      };
    }

    this.updateSummaryUI();
  }

  applyColors() {
    if (!this.instancedMesh) return;
    const count = this.targets.length;
    for (let i = 0; i < count; i++) {
      if (this.colorMode === 'original') {
        this.tmpColor.set('#ffffff');
      } else if (this.colorMode === 'rainbow') {
        const hue = (i / Math.max(1, count)) * 0.88;
        this.tmpColor.setHSL(hue, 0.78, 0.62);
      } else {
        this.tmpColor.set(this.targets[i].colorHex || '#ffffff');
      }
      this.instancedMesh.setColorAt(i, this.tmpColor);
    }
    if (this.instancedMesh.instanceColor) {
      this.instancedMesh.instanceColor.needsUpdate = true;
    }
  }

  triggerExplosion() {
    if (!this.modelLoaded || this.activeCount === 0) return;
    const count = this.activeCount;
    const starts = [];
    for (let i = 0; i < count; i++) {
      const t = this.targets[i];
      const angle = seededRandom(i * 3 + 99) * Math.PI * 2;
      const elev = (seededRandom(i * 3 + 100) - 0.15) * Math.PI * 0.85;
      const force = 12 + seededRandom(i * 3 + 101) * 18;
      starts.push({
        x: t.x + Math.cos(angle) * Math.cos(elev) * force,
        y: Math.max(1.0, t.y + Math.abs(Math.sin(elev)) * force + 4),
        z: t.z + Math.sin(angle) * Math.cos(elev) * force,
        rx: t.rx + (seededRandom(i + 201) - 0.5) * 9,
        ry: t.ry + (seededRandom(i + 202) - 0.5) * 9,
        rz: t.rz + (seededRandom(i + 203) - 0.5) * 9,
        delay: (i / Math.max(1, count)) * 0.35,
      });
    }
    this.starts = starts;
    this.animMode = 'explode';
    this.animStartTime = performance.now() / 1000;
    this.animDuration = 1.65;
  }

  startLoop() {
    if (this.rafId) return;
    this.lastFrameTime = performance.now() / 1000;
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const wrap = document.getElementById('moai-monument-canvas-wrap');
      if (!wrap || wrap.offsetParent === null) return;

      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - this.lastFrameTime));
      this.lastFrameTime = now;
      this.storyClock += dt * this.speedMultiplier;

      this.updateStoryProps(now);
      this.updateInstances(now);

      if (this.starsMesh) {
        this.starsMesh.rotation.y += 0.0005;
      }
      if (this.controls) {
        this.controls.autoRotate = this.autoRotate;
        this.controls.update();
        if (this.desiredDistance !== null) {
          const offset = this.camera.position.clone().sub(this.controls.target);
          const curDist = offset.length();
          if (curDist > 0.001) {
            const alpha = 1 - Math.exp(-14 * dt);
            const nextDist = curDist + (this.desiredDistance - curDist) * alpha;
            offset.multiplyScalar(nextDist / curDist);
            this.camera.position.copy(this.controls.target).add(offset);
            if (Math.abs(this.desiredDistance - nextDist) < 0.02) {
              this.desiredDistance = null;
            }
          }
        }
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    tick();
  }

  // ストーリープロップの動的アニメーション
  updateStoryProps(now) {
    const t = this.storyClock;

    if (this.formation === 'factory' && this.factoryAnim) {
      const { beltSlats1, beltSlats2, nozzleGroup, headBox, laserCone, scanLamp, scanBeam } = this.factoryAnim;
      // スラットがベルト速度に合わせて流れる
      beltSlats1.forEach((s, idx) => {
        const u = ((idx / beltSlats1.length) + t * 0.145) % 1;
        s.position.x = -11.0 + u * 17.8;
      });
      beltSlats2.forEach((s, idx) => {
        const u = ((idx / beltSlats2.length) + t * 0.25) % 1;
        s.position.z = -3.2 + u * 8.0;
      });
      // 3Dプリンターのノズルが高速でジグザグ造形！
      nozzleGroup.position.z = Math.sin(t * 7.5) * 0.55;
      headBox.position.x = Math.cos(t * 11.0) * 0.65;
      laserCone.material.opacity = 0.20 + Math.abs(Math.sin(t * 14.0)) * 0.30;
      // 検品ゲートのレーザーが明滅
      const pulse = 0.5 + 0.5 * Math.sin(t * 6.0);
      scanBeam.material.opacity = 0.12 + pulse * 0.28;
      scanLamp.material.color.setHex(pulse > 0.7 ? 0x6ee7b7 : 0x10b981);
    }

    if (this.formation === 'delivery' && this.deliveryAnim) {
      const { houses, beaconRing } = this.deliveryAnim;
      beaconRing.rotation.z = t * 1.4;
      beaconRing.scale.setScalar(1 + Math.sin(t * 4.0) * 0.1);

      houses.forEach((h) => {
        const rem = h.flashUntil - now;
        if (rem > 0) {
          const p = 1 - rem / 1.1; // 0 -> 1
          h.heartPop.material.opacity = Math.sin(p * Math.PI);
          h.heartPop.position.y = h.height + 1.8 + p * 2.2;
          h.heartPop.rotation.y = p * Math.PI * 3;
          h.heartPop.scale.setScalar(0.7 + Math.sin(p * Math.PI) * 0.65);
          h.winMat.color.setHex(0xfde047);
        } else {
          h.heartPop.material.opacity = 0;
          h.winMat.color.setHex(0xfef08a);
        }
      });
    }

    if (this.formation === 'carnival' && this.carnivalAnim) {
      const { carouselGroup, ufoGroup, beam } = this.carnivalAnim;
      carouselGroup.rotation.y = t * 0.45;
      ufoGroup.position.y = 14.2 + Math.sin(t * 2.2) * 0.65;
      ufoGroup.rotation.y = -t * 1.2;
      beam.material.opacity = 0.14 + Math.abs(Math.sin(t * 4.5)) * 0.14;
    }
  }

  updateInstances(now) {
    if (!this.instancedMesh || this.activeCount === 0) return;

    const dummy = this.dummy;
    const elapsed = now - this.animStartTime;
    const dur = this.animDuration;
    const st = this.storyClock;

    for (let i = 0; i < this.activeCount; i++) {
      const t = this.targets[i];
      const s = this.starts[i];
      const localElapsed = elapsed - (s?.delay || 0);

      let x = t.x;
      let y = t.y;
      let z = t.z;
      let rx = t.rx;
      let ry = t.ry;
      let rz = t.rz;
      let sx = t.scale;
      let sy = t.scale;
      let sz = t.scale;

      if (this.animMode === 'explode') {
        const p = Math.max(0, Math.min(1, localElapsed / dur));
        if (p < 0.45) {
          const e = easeOutCubic(p / 0.45);
          x = t.x + (s.x - t.x) * e;
          y = t.y + (s.y - t.y) * e;
          z = t.z + (s.z - t.z) * e;
          rx = t.rx + (s.rx - t.rx) * e;
          ry = t.ry + (s.ry - t.ry) * e;
          rz = t.rz + (s.rz - t.rz) * e;
        } else {
          const e = easeOutBounce((p - 0.45) / 0.55);
          x = s.x + (t.x - s.x) * e;
          y = s.y + (t.y - s.y) * e;
          z = s.z + (t.z - s.z) * e;
          rx = s.rx + (t.rx - s.rx) * e;
          ry = s.ry + (t.ry - s.ry) * e;
          rz = s.rz + (t.rz - s.rz) * e;
        }
      } else if (t.storyRole === 'conveyor') {
        // 🏭 工場コンベヤー上を流れ続けるモアイ！
        const p = (t.storyPhase + st * 0.08) % 1;
        const sample = sampleFactoryPath(p);
        x = sample.x;
        y = sample.y;
        z = sample.z;
        ry = sample.ry;
        if (sample.stage === 'printing') {
          // 3Dプリンターで下からニョキッと積層造形される演出！
          sy = t.scale * Math.max(0.08, sample.stageU);
          ry = sample.ry + (1 - sample.stageU) * Math.PI * 2;
        } else if (sample.stage === 'scanning') {
          // 検品ゲート通過時にピョコンと喜ぶ
          y += Math.sin(sample.stageU * Math.PI * 2) * 0.16;
        }
      } else if (t.storyRole === 'flying' && this.deliveryAnim) {
        // 🚚 工房から光のアークを描いてお客さんの家へ配達中！
        const houses = this.deliveryAnim.houses;
        const h = houses[t.houseIdx % houses.length];
        const cycle = (t.storyPhase + st * 0.16) % 1;
        if (cycle < 0.82) {
          const u = cycle / 0.82;
          x = h.x * u;
          z = h.z * u;
          y = 4.2 * (1 - u) + (h.height + 0.5) * u + Math.sin(u * Math.PI) * 4.5;
          ry = Math.atan2(h.x, h.z) + u * Math.PI * 2;
          rx = Math.sin(u * Math.PI) * 0.4;
          // 到着直前に家のハッピーハートを発火！
          if (u > 0.94) {
            h.flashUntil = now + 1.1;
          }
        } else {
          // 到着した瞬間に家の前でピョンピョン喜ぶ
          const u = (cycle - 0.82) / 0.18;
          x = h.x * 0.82;
          z = h.z * 0.82;
          y = Math.abs(Math.sin(u * Math.PI * 2)) * 0.7;
          ry = Math.atan2(-h.x, -h.z);
          const fade = 1 - u * 0.4;
          sx = sy = sz = t.scale * fade;
        }
      } else if (t.storyRole === 'carousel') {
        // 🎡 メリーゴーランドでくるくる回りながら上下に弾む！
        const ang = t.carouselAngle + st * 0.45 * t.carouselDir;
        x = Math.cos(ang) * t.carouselRadius;
        z = Math.sin(ang) * t.carouselRadius;
        y = t.carouselBaseY + Math.max(0, Math.sin(st * 3.5 + t.carouselAngle * 3)) * 0.55;
        ry = Math.atan2(x, z);
      } else if (t.storyRole === 'ufo') {
        // 🛸 UFOのトラクタービームでふわふわ吸い上げられ＆降りてくる！
        const p = (t.storyPhase + st * 0.22) % 1;
        const swirlAng = p * Math.PI * 6 + t.storyPhase * Math.PI * 2;
        const r = (1 - p) * 2.2 + 0.25;
        x = Math.cos(swirlAng) * r;
        z = Math.sin(swirlAng) * r;
        y = 5.4 + Math.sin(p * Math.PI) * 8.2;
        ry = swirlAng;
        rx = Math.sin(p * Math.PI * 2) * 0.5;
      } else if (localElapsed < 0) {
        x = s.x;
        y = s.y;
        z = s.z;
        rx = s.rx;
        ry = s.ry;
        rz = s.rz;
        sx = sy = sz = 0.001;
      } else if (localElapsed < dur) {
        const rawP = localElapsed / dur;
        const posE = this.animMode === 'drop' ? easeOutBounce(rawP) : easeOutCubic(rawP);
        const rotE = easeOutCubic(rawP);
        x = s.x + (t.x - s.x) * rotE;
        y = s.y + (t.y - s.y) * posE;
        z = s.z + (t.z - s.z) * rotE;
        rx = s.rx + (t.rx - s.rx) * rotE;
        ry = s.ry + (t.ry - s.ry) * rotE;
        rz = s.rz + (t.rz - s.rz) * rotE;
      } else if (this.waveEnabled) {
        const wave = Math.sin(now * 2.6 - (t.x * 0.45 + t.z * 0.45 + t.y * 0.5));
        if (this.formation === 'army') {
          y = t.y + Math.max(0, wave) * 0.14;
          rz = t.rz + wave * 0.06;
        } else if (this.formation === 'planet') {
          const pulse = 1 + wave * 0.03;
          x = t.x * pulse;
          z = t.z * pulse;
        } else if (t.storyRole === 'delivered') {
          y = t.y + Math.max(0, Math.sin(now * 3.0 + i * 0.4)) * 0.10;
        } else {
          const sc = t.scale * (1 + wave * 0.018);
          sx = sy = sz = sc;
        }
      }

      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  updateSummaryUI() {
    const total = this.getTotalCount();
    const totalMeters = (total * MOAI_UNIT_HEIGHT_CM) / 100;

    const totalEl = document.getElementById('mm3d-total-count');
    if (totalEl) totalEl.textContent = total.toLocaleString();

    const realBadgeEl = document.getElementById('mm3d-count-sub');
    if (realBadgeEl) {
      const parts = [`現行POS: ${this.posOnlyTotal.toLocaleString()}体`];
      if (this.archiveTotal > 0) parts.push(`過去・ECアーカイブ: ${this.archiveTotal.toLocaleString()}体`);
      if (this.legacyOffset > 0) parts.push(`手動加算: +${this.legacyOffset.toLocaleString()}体`);
      if (this.simExtra > 0) parts.push(`✨シミュ中: +${this.simExtra.toLocaleString()}体`);
      realBadgeEl.textContent = parts.join(' / ');
    }

    const heightEl = document.getElementById('mm3d-height-meters');
    if (heightEl) heightEl.textContent = `${totalMeters.toFixed(1)}m`;

    let achieved = null;
    let nextLm = LANDMARKS[LANDMARKS.length - 1];
    for (const lm of LANDMARKS) {
      if (totalMeters >= lm.meters) {
        achieved = lm;
      } else {
        nextLm = lm;
        break;
      }
    }

    const lmTitleEl = document.getElementById('mm3d-landmark-status');
    const lmBarEl = document.getElementById('mm3d-landmark-bar');
    const lmHintEl = document.getElementById('mm3d-landmark-hint');

    if (lmTitleEl && lmBarEl && lmHintEl) {
      const prevM = achieved ? achieved.meters : 0;
      const pct = totalMeters >= nextLm.meters
        ? 100
        : Math.max(3, Math.min(100, ((totalMeters - prevM) / Math.max(0.1, nextLm.meters - prevM)) * 100));
      lmBarEl.style.width = `${pct.toFixed(1)}%`;

      if (totalMeters >= nextLm.meters) {
        lmTitleEl.textContent = `${nextLm.icon} ${nextLm.name} (${nextLm.meters}m) 完全制覇！！`;
        lmHintEl.textContent = '宇宙ステーションを目指して積み上げ続けよう！🚀';
      } else {
        const remainMoais = Math.ceil(((nextLm.meters - totalMeters) * 100) / MOAI_UNIT_HEIGHT_CM);
        const achievedTxt = achieved ? `${achieved.icon} ${achieved.name}突破済 → ` : '';
        lmTitleEl.textContent = `${achievedTxt}次: ${nextLm.icon} ${nextLm.name} (${nextLm.meters}m)`;
        lmHintEl.textContent = `あと ${remainMoais.toLocaleString()}体 送り出すと到達！`;
      }
    }

    const legendEl = document.getElementById('mm3d-event-legend');
    if (legendEl) {
      let html = '';
      if (this.legacyOffset > 0) {
        html += `<span class="mm3d-legend-chip"><span class="mm3d-dot" style="background:${LEGACY_COLOR};"></span>POS以前 <strong>${this.legacyOffset}</strong>体</span>`;
      }
      this.realBreakdown.forEach((ev) => {
        html += `<span class="mm3d-legend-chip"><span class="mm3d-dot" style="background:${ev.color};"></span>${ev.label} <strong>${ev.count}</strong>体</span>`;
      });
      if (this.simExtra > 0) {
        html += `<span class="mm3d-legend-chip" style="border-color:rgba(253,224,71,0.5);"><span class="mm3d-dot" style="background:${SIM_COLOR};"></span>未来シミュ <strong>+${this.simExtra}</strong>体</span>`;
      }
      legendEl.innerHTML = html || '<span style="opacity:0.6; font-size:12px;">販売データを集計中...</span>';
    }

    const resetSimBtn = document.getElementById('mm3d-btn-reset-sim');
    if (resetSimBtn) {
      resetSimBtn.style.display = this.simExtra > 0 ? 'inline-flex' : 'none';
    }

    const offsetInput = document.getElementById('mm3d-legacy-offset');
    if (offsetInput && document.activeElement !== offsetInput) {
      offsetInput.value = this.legacyOffset > 0 ? String(this.legacyOffset) : '';
    }
  }

  zoomBy(ratio) {
    if (!this.camera || !this.controls) return;
    const curDist = this.camera.position.distanceTo(this.controls.target);
    const baseDist = (this.desiredDistance !== null) ? this.desiredDistance : curDist;
    this.desiredDistance = Math.max(
      this.controls.minDistance,
      Math.min(this.controls.maxDistance, baseDist * ratio)
    );
  }

  resetCamera() {
    if (!this.camera || !this.controls || !this.defaultCameraState) return;
    this.desiredDistance = null;
    this.controls.target.copy(this.defaultCameraState.target);
    this.camera.position.copy(this.defaultCameraState.position);
    this.controls.update();
  }

  bindUIControls() {
    const zoomInBtn = document.getElementById('mm3d-btn-zoom-in');
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => this.zoomBy(0.82));

    const zoomOutBtn = document.getElementById('mm3d-btn-zoom-out');
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => this.zoomBy(1.22));

    const zoomResetBtn = document.getElementById('mm3d-btn-zoom-reset');
    if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => this.resetCamera());
    document.querySelectorAll('[data-mm3d-formation]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mm3d-formation');
        if (!mode || mode === this.formation) return;
        this.formation = mode;
        document.querySelectorAll('[data-mm3d-formation]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        this.rebuildMonument({ animMode: 'morph' });
      });
    });

    document.querySelectorAll('[data-mm3d-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mm3d-color');
        if (!mode) return;
        this.colorMode = mode;
        document.querySelectorAll('[data-mm3d-color]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        this.applyColors();
      });
    });

    const speedBtn = document.getElementById('mm3d-btn-speed');
    if (speedBtn) {
      const speeds = [1.0, 2.0, 0.5];
      let sIdx = 0;
      speedBtn.addEventListener('click', () => {
        sIdx = (sIdx + 1) % speeds.length;
        this.speedMultiplier = speeds[sIdx];
        speedBtn.textContent = `⚡ 速度 ${this.speedMultiplier}x`;
      });
    }

    const dropBtn = document.getElementById('mm3d-btn-drop');
    if (dropBtn) dropBtn.addEventListener('click', () => this.rebuildMonument({ animMode: 'drop' }));

    const boomBtn = document.getElementById('mm3d-btn-explode');
    if (boomBtn) boomBtn.addEventListener('click', () => this.triggerExplosion());

    const rotBtn = document.getElementById('mm3d-btn-autorotate');
    if (rotBtn) {
      rotBtn.addEventListener('click', () => {
        this.autoRotate = !this.autoRotate;
        rotBtn.classList.toggle('active', this.autoRotate);
      });
    }

    const waveBtn = document.getElementById('mm3d-btn-wave');
    if (waveBtn) {
      waveBtn.addEventListener('click', () => {
        this.waveEnabled = !this.waveEnabled;
        waveBtn.classList.toggle('active', this.waveEnabled);
      });
    }

    const shotBtn = document.getElementById('mm3d-btn-screenshot');
    if (shotBtn) {
      shotBtn.addEventListener('click', () => {
        if (!this.renderer) return;
        this.renderer.render(this.scene, this.camera);
        const url = this.renderer.domElement.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `moai_monument_${this.getTotalCount()}_${this.formation}.png`;
        a.click();
      });
    }

    const addMore = (delta) => {
      const prevCount = this.getTotalCount();
      this.simExtra = Math.min(MAX_INSTANCES - this.realTotal - this.legacyOffset, this.simExtra + delta);
      const nextCount = this.getTotalCount();
      if (nextCount > prevCount) {
        this.rebuildMonument({ animMode: 'drop', onlyDropFromIndex: prevCount });
      }
    };

    const add10Btn = document.getElementById('mm3d-btn-add10');
    if (add10Btn) add10Btn.addEventListener('click', () => addMore(10));

    const add100Btn = document.getElementById('mm3d-btn-add100');
    if (add100Btn) add100Btn.addEventListener('click', () => addMore(100));

    const to1000Btn = document.getElementById('mm3d-btn-to1000');
    if (to1000Btn) {
      to1000Btn.addEventListener('click', () => {
        const base = this.realTotal + this.legacyOffset;
        if (base < 1000) {
          this.simExtra = 1000 - base;
          this.rebuildMonument({ animMode: 'drop' });
        }
      });
    }

    const resetSimBtn = document.getElementById('mm3d-btn-reset-sim');
    if (resetSimBtn) {
      resetSimBtn.addEventListener('click', () => {
        this.simExtra = 0;
        this.rebuildMonument({ animMode: 'morph' });
      });
    }

    const offsetInput = document.getElementById('mm3d-legacy-offset');
    if (offsetInput) {
      offsetInput.addEventListener('change', () => {
        const val = Math.max(0, Math.min(2000, parseInt(offsetInput.value || '0', 10) || 0));
        this.legacyOffset = val;
        localStorage.setItem(LEGACY_OFFSET_KEY, String(val));
        this.rebuildMonument({ animMode: 'morph' });
      });
    }
  }

  setLoadingStatus(msg) {
    const el = document.getElementById('mm3d-loading-text');
    if (el) el.textContent = msg;
    const overlay = document.getElementById('mm3d-loading-overlay');
    if (overlay) overlay.style.display = 'flex';
  }

  hideLoadingOverlay() {
    const overlay = document.getElementById('mm3d-loading-overlay');
    if (overlay) overlay.style.display = 'none';
  }
}

const singleton = new MoaiMonument3DController();
window.MoaiMonument3D = singleton;
export default singleton;
