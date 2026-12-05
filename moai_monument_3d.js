/**
 * 🗿 Moai Monument 3D (moai_monument_3d.js)
 * これまで世に送り出したモアイ作品を 3D (おすわりモアイ.glb) で
 * 積み上げて眺めて楽しむインタラクティブ統計ビューア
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

// 決定的な疑似乱数（リプレイしても同じ山盛り形状になる）
function seededRandom(seed) {
  let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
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

    this.baseGeometry = null;
    this.baseMaterial = null;
    this.modelLoaded = false;

    this.formation = 'pyramid'; // pyramid | tower | army | mound | planet
    this.colorMode = 'strata';  // strata | original | rainbow
    this.autoRotate = true;
    this.waveEnabled = true;

    this.realBreakdown = []; // [{ key, label, count, sales, color }]
    this.realTotal = 0;
    this.legacyOffset = parseInt(localStorage.getItem(LEGACY_OFFSET_KEY) || '0', 10) || 0;
    this.simExtra = 0;

    // Animation state per instance
    this.activeCount = 0;
    this.targets = []; // [{ x, y, z, rx, ry, rz, scale, colorHex, groupIdx }]
    this.starts = [];  // [{ x, y, z, rx, ry, rz, delay }]
    this.animMode = 'drop'; // drop | morph | explode
    this.animStartTime = 0;
    this.animDuration = 1.6;
    this.explodePhase = 0; // 0: none, 1: exploding, 2: reassembling

    this.rafId = null;
    this.resizeObserver = null;
    this.dummy = null;
    this.tmpColor = null;

    this.dbCtx = null; // { db, doc, getDoc }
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
      this.bindUIControls();

      // モデル読み込みとデータ取得を並列実行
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
    const height = Math.max(container.clientHeight || 460, 320);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#090d16');
    this.scene.fog = new THREE.FogExp2('#090d16', 0.011);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 300);
    this.camera.position.set(11, 9.5, 13);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true, // スクショ保存用
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    // 既存キャンバスがあればクリア
    container.querySelectorAll('canvas').forEach((c) => c.remove());
    container.appendChild(this.renderer.domElement);

    // RoomEnvironment で PBR 質感を美しく発色させる
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    dirLight.position.set(14, 24, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 90;
    const d = 18;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0008;
    this.scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x00d2ff, 0.9);
    rimLight.position.set(-15, 10, -14);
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

    // ネオンリング装飾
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
    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 38 + seededRandom(i + 1) * 55;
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

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 1.1;
    this.controls.maxDistance = 140;
    this.controls.minDistance = 2.5;
    this.controls.target.set(0, 3.5, 0);

    // ダブルクリックでモアイ爆発＆再集合！
    this.renderer.domElement.addEventListener('dblclick', () => {
      this.triggerExplosion();
    });

    // ResizeObserver
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }
    window.addEventListener('resize', () => this.handleResize());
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

          // 底面が y=0、高さが 1.0 になるよう正規化
          const scaleFactor = size.y > 0 ? 1.0 / size.y : 1.0;
          geom.translate(-center.x, -box.min.y, -center.z);
          geom.scale(scaleFactor, scaleFactor, scaleFactor);
          geom.computeVertexNormals();
          geom.computeBoundingBox();

          const origMat = Array.isArray(foundMesh.material) ? foundMesh.material[0] : foundMesh.material;
          let mat;
          if (origMat) {
            mat = origMat.clone();
            // 石膏・3Dプリントの質感が暗く沈みすぎないように調整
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

    // イベントキー収集（重複・非販売系は除外）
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
          // Fallback: Firestore REST API（未ログイン検証時など）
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

    // 時系列順（古いイベントを下層、新しいイベントを上層に）
    results.sort((a, b) => {
      const ia = CHRONO_HINT.indexOf(a.key);
      const ib = CHRONO_HINT.indexOf(b.key);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return (a.date || '').localeCompare(b.date || '');
    });

    results.forEach((item, idx) => {
      item.color = EVENT_PALETTE[idx % EVENT_PALETTE.length];
    });

    this.realBreakdown = results;
    this.realTotal = results.reduce((sum, r) => sum + r.count, 0);
  }

  async refreshData({ animate = false } = {}) {
    await this.fetchAllShippedData();
    this.updateSummaryUI();
    if (this.modelLoaded) {
      this.rebuildMonument({ animMode: animate ? 'drop' : 'morph' });
    }
  }

  // 全インスタンスごとの色・所属グループ配列を生成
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

  // フォーメーション別の配置計算
  computeTargets(metaList) {
    const count = metaList.length;
    const targets = [];
    if (count === 0) return { targets, focusY: 2.0, camDist: 14 };

    const formation = this.formation;

    if (formation === 'pyramid') {
      // 段々ピラミッド（底面 N×N から頂点 1×1 へ）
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

        // 外周から内側に敷き詰めることで、端数の最上段も綺麗に中央へ寄る
        const coords = [];
        for (let gx = 0; gx < side; gx++) {
          for (let gz = 0; gz < side; gz++) {
            const dx = gx - (side - 1) / 2;
            const dz = gz - (side - 1) / 2;
            coords.push({ gx, gz, dist: Math.max(Math.abs(dx), Math.abs(dz)) });
          }
        }
        // 満杯になる段は外周から先に配置（全イベント地層が外側から見えるように）、最上段の端数だけ中央寄せ
        const isPartialTopLayer = (idx + coords.length > count);
        coords.sort((a, b) => isPartialTopLayer ? (a.dist - b.dist) : (b.dist - a.dist));

        for (let c = 0; c < coords.length && idx < count; c++) {
          const { gx, gz } = coords[c];
          const x = gx * stepXZ - offset;
          const z = gz * stepXZ - offset;
          // 外側を向く（中心付近は正面+Z）
          const ry = (Math.abs(x) < 0.05 && Math.abs(z) < 0.05) ? 0 : Math.atan2(x, z);
          targets.push({
            x,
            y,
            z,
            rx: 0,
            ry,
            rz: 0,
            scale: 1.0,
            colorHex: metaList[idx].color,
          });
          idx++;
        }
      }
      const radius = (n * stepXZ) * 0.55;
      return { targets, focusY: maxY * 0.45, camDist: Math.max(12, radius * 2.5 + maxY * 0.8) };
    }

    if (formation === 'tower') {
      // 天空モアイ・バベルの塔（円形リングをらせん状に高く積む）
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

        // 最頂上の1体だけ王座ポジションに
        if (i === count - 1 && count > ringCap) {
          targets.push({
            x: 0,
            y: y + stepY * 0.85,
            z: 0,
            rx: 0,
            ry: 0,
            rz: 0,
            scale: 1.45,
            colorHex: metaList[i].color,
          });
          maxY = y + stepY * 1.4;
        } else {
          targets.push({
            x: Math.cos(angle) * radius,
            y,
            z: Math.sin(angle) * radius,
            rx: 0,
            ry: Math.atan2(Math.cos(angle), Math.sin(angle)),
            rz: 0,
            scale: 0.96,
            colorHex: metaList[i].color,
          });
        }
      }
      return { targets, focusY: maxY * 0.50, camDist: Math.max(18, maxY * 1.62) };
    }

    if (formation === 'army') {
      // モアイ兵馬俑コロシアム（同心円＆階段状に全員がこちらを凝視！）
      let idx = 0;
      let row = 0;
      let maxR = 2;
      let maxY = 0;

      while (idx < count) {
        const radius = 1.6 + row * 0.92;
        const circumference = Math.PI * 2 * radius;
        const slots = Math.max(6, Math.floor(circumference / 0.78));
        const y = row * 0.28; // スタジアム風に奥ほど少し高くなる
        maxR = radius;
        maxY = y;

        for (let s = 0; s < slots && idx < count; s++) {
          const angle = (s / slots) * Math.PI * 2;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          // 全員が外側（見ている側）を向いて整列
          const ry = Math.atan2(x, z);
          targets.push({
            x,
            y,
            z,
            rx: 0,
            ry,
            rz: 0,
            scale: 0.98,
            colorHex: metaList[idx].color,
          });
          idx++;
        }
        row++;
      }
      return { targets, focusY: maxY * 0.4 + 1.0, camDist: Math.max(12, maxR * 2.1) };
    }

    if (formation === 'mound') {
      // ジャラジャラ山盛り（バケツからぶちまけたような有機的なモアイの山！）
      const maxH = Math.pow(count, 0.36) * 1.15;
      const baseR = Math.pow(count, 0.36) * 1.45;
      let maxY = 0;

      for (let i = 0; i < count; i++) {
        const p = i / Math.max(1, count - 1);
        // 下層ほど広く、上層ほど中央に山なりに積もる
        const layerH = Math.pow(p, 0.78) * maxH;
        const maxRAtH = Math.max(0.25, baseR * (1 - p * 0.88));
        const r = Math.sqrt(seededRandom(i * 3 + 11)) * maxRAtH;
        const angle = seededRandom(i * 7 + 23) * Math.PI * 2;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const y = Math.max(0, layerH + (seededRandom(i * 11 + 5) - 0.3) * 0.55);
        maxY = Math.max(maxY, y);

        // ちょっと転がったり傾いたりして山盛り感を演出
        const tilt = (seededRandom(i * 13 + 7) - 0.5) * 1.15;
        const roll = (seededRandom(i * 17 + 19) - 0.5) * 1.15;
        const yaw = seededRandom(i * 19 + 31) * Math.PI * 2;

        targets.push({
          x,
          y,
          z,
          rx: tilt,
          ry: yaw,
          rz: roll,
          scale: 0.92 + seededRandom(i * 23 + 3) * 0.16,
          colorHex: metaList[i].color,
        });
      }
      return { targets, focusY: maxY * 0.45, camDist: Math.max(12, baseR * 2.4 + maxY * 0.5) };
    }

    // formation === 'planet' (モアイ惑星)
    const sphereR = Math.max(2.2, Math.sqrt(count) * 0.24);
    const centerY = sphereR + 1.8;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const up = new this.THREE.Vector3(0, 1, 0);
    const dir = new this.THREE.Vector3();
    const quat = new this.THREE.Quaternion();
    const euler = new this.THREE.Euler();

    for (let i = 0; i < count; i++) {
      const yNorm = 1 - (i / Math.max(1, count - 1)) * 2; // 1 to -1
      const rAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = goldenAngle * i;
      const nx = Math.cos(theta) * rAtY;
      const ny = yNorm;
      const nz = Math.sin(theta) * rAtY;

      dir.set(nx, ny, nz).normalize();
      quat.setFromUnitVectors(up, dir);
      euler.setFromQuaternion(quat);

      targets.push({
        x: nx * sphereR,
        y: centerY + ny * sphereR,
        z: nz * sphereR,
        rx: euler.x,
        ry: euler.y,
        rz: euler.z,
        scale: 0.92,
        colorHex: metaList[i].color,
      });
    }
    return { targets, focusY: centerY, camDist: Math.max(12, sphereR * 3.4) };
  }

  rebuildMonument({ animMode = 'drop', onlyDropFromIndex = -1 } = {}) {
    if (!this.modelLoaded || !this.instancedMesh) return;

    const metaList = this.buildInstanceMetaList();
    const prevTargets = this.targets;
    const { targets, focusY, camDist } = this.computeTargets(metaList);
    const count = targets.length;

    const starts = [];
    for (let i = 0; i < count; i++) {
      const t = targets[i];
      if (onlyDropFromIndex >= 0 && i < onlyDropFromIndex && prevTargets[i]) {
        // 既存分はそのままの位置からスムーズに微調整
        const p = prevTargets[i];
        starts.push({ x: p.x, y: p.y, z: p.z, rx: p.rx, ry: p.ry, rz: p.rz, delay: 0 });
      } else if (animMode === 'morph' && prevTargets[i]) {
        const p = prevTargets[i];
        starts.push({ x: p.x, y: p.y, z: p.z, rx: p.rx, ry: p.ry, rz: p.rz, delay: (i / Math.max(1, count)) * 0.22 });
      } else {
        // 空からパラパラ降ってくる！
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
          delay: progress * (onlyDropFromIndex >= 0 ? 0.45 : 0.95),
        });
      }
    }

    this.targets = targets;
    this.starts = starts;
    this.activeCount = count;
    this.animMode = onlyDropFromIndex >= 0 ? 'drop' : animMode;
    this.animStartTime = performance.now() / 1000;
    this.animDuration = this.animMode === 'morph' ? 0.95 : 1.05;
    this.explodePhase = 0;

    this.instancedMesh.count = count;
    this.applyColors();

    // 台座のサイズとカメラの注視点を自動調整
    if (this.groundMesh && this.ringMesh) {
      const stageScale = Math.max(0.75, Math.min(2.2, camDist / 16));
      this.groundMesh.scale.set(stageScale, 1, stageScale);
      this.ringMesh.scale.set(stageScale, stageScale, 1);
      this.groundMesh.visible = this.formation !== 'planet';
      this.ringMesh.visible = this.formation !== 'planet';
    }

    if (onlyDropFromIndex < 0) {
      this.controls.target.set(0, focusY, 0);
      const curDir = this.camera.position.clone().sub(this.controls.target);
      if (curDir.length() < 0.1) curDir.set(0.65, 0.48, 0.78);
      curDir.normalize().multiplyScalar(camDist);
      if (curDir.y < 2.2) curDir.y = camDist * 0.38;
      this.camera.position.copy(this.controls.target).add(curDir);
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
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const wrap = document.getElementById('moai-monument-canvas-wrap');
      // 統計タブが非表示の間は描画スキップしてCPU/GPU節約
      if (!wrap || wrap.offsetParent === null) return;

      const now = performance.now() / 1000;
      this.updateInstances(now);
      if (this.starsMesh) {
        this.starsMesh.rotation.y += 0.0005;
      }
      if (this.controls) {
        this.controls.autoRotate = this.autoRotate;
        this.controls.update();
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    tick();
  }

  updateInstances(now) {
    if (!this.instancedMesh || this.activeCount === 0) return;

    const dummy = this.dummy;
    const elapsed = now - this.animStartTime;
    const dur = this.animDuration;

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
      let sc = t.scale;

      if (this.animMode === 'explode') {
        // 前半0.45で外側へ吹っ飛び、後半0.55で吸い寄せられて再集合！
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
      } else if (localElapsed < 0) {
        // まだ落下前（上空待機中）
        x = s.x;
        y = s.y;
        z = s.z;
        rx = s.rx;
        ry = s.ry;
        rz = s.rz;
        sc = 0.001;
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
        // 着地後のほのかなぷるぷるウェーブ演出
        const wave = Math.sin(now * 2.6 - (t.x * 0.45 + t.z * 0.45 + t.y * 0.5));
        if (this.formation === 'army') {
          y = t.y + Math.max(0, wave) * 0.14;
          rz = t.rz + wave * 0.06;
        } else if (this.formation === 'planet') {
          const pulse = 1 + wave * 0.03;
          x = t.x * pulse;
          z = t.z * pulse;
        } else {
          sc = t.scale * (1 + wave * 0.018);
        }
      }

      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.setScalar(sc);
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
      const parts = [`POS実績: ${this.realTotal.toLocaleString()}体`];
      if (this.legacyOffset > 0) parts.push(`POS以前: +${this.legacyOffset.toLocaleString()}体`);
      if (this.simExtra > 0) parts.push(`✨シミュ中: +${this.simExtra.toLocaleString()}体`);
      realBadgeEl.textContent = parts.join(' / ');
    }

    const heightEl = document.getElementById('mm3d-height-meters');
    if (heightEl) heightEl.textContent = `${totalMeters.toFixed(1)}m`;

    // ランドマーク比較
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

    // イベント別チップ（地層レジェンド）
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

    // シミュ中リセットボタンの表示
    const resetSimBtn = document.getElementById('mm3d-btn-reset-sim');
    if (resetSimBtn) {
      resetSimBtn.style.display = this.simExtra > 0 ? 'inline-flex' : 'none';
    }

    // オフセット入力欄同期
    const offsetInput = document.getElementById('mm3d-legacy-offset');
    if (offsetInput && document.activeElement !== offsetInput) {
      offsetInput.value = this.legacyOffset > 0 ? String(this.legacyOffset) : '';
    }
  }

  bindUIControls() {
    // フォーメーション切替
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

    // カラーモード切替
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

    // ギミックボタン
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

    // お遊び増量ボタン（＋10 / ＋100 / 1,000体 / 実数に戻す）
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

    // POS導入前オフセット入力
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
