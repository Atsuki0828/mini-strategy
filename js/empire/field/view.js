/* 3D戦場の描画と視点。戦いの進行は battle.js が持ち、ここは読むだけ */
(function (G) {
  const T = globalThis.THREE, F = globalThis.MSF;
  const RANKS = ['#b9bec6', '#c8a26a', '#8fc07a', '#6fb6d8', '#8f8ce0', '#d883c0', '#ffd257'];
  const MAXSHOT = 1500, MAXRING = 6000;

  function grass() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) {
      const v = Math.random() < 0.6 ? 150 : 255;
      g.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.35})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 5);
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  /* 弾の形。+z が進む向き、中心は重心 */
  const MAXSTUCK = 260, STICK = { bow: 1, longbow: 1, crossbow: 1, javelin: 1, axe: 1 }, BACK = { arrow: 0.3, bolt: 0.14, javelin: 0.62, axe: 0.1 };
  function missileOf(p) {
    const w = p.w, s = w.shape;
    if (s === 'bow' || s === 'longbow') return 'arrow'; if (s === 'crossbow') return 'bolt'; if (s === 'javelin' || s === 'axe' || s === 'grenade') return s; if (s === 'sling') return 'stone';
    if (w.type === 'fire') return 'fire'; if (/ロケット|火箭/.test(w.name || '')) return 'rocket'; if (/大矢|バリスタ/.test(w.name || '')) return 'javelin'; if (/石/.test(w.name || '')) return 'stone2';
    if (w.type === 'bullet' && p.J <= 20000 && !p.lob) return 'bullet'; return w.era >= 5 || w.tnt > 2 ? 'shell' : 'ball';
  }
  function missiles(scene, max, only) {
    const paint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
    const join = (l) => { const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = l.map((g) => g.attributes[k].array), v = new Float32Array(a.reduce((x, y) => x + y.length, 0)); let i = 0; for (const x of a) { v.set(x, i); i += x.length; } o.setAttribute(k, new T.BufferAttribute(v, 3)); } return o; };
    const rod = (r, len, z, hex, r2 = r) => paint(new T.CylinderGeometry(r2, r, len, 6).rotateX(Math.PI / 2).translate(0, 0, z), hex), tip = (r, len, z, hex) => paint(new T.ConeGeometry(r, len, 5).rotateX(Math.PI / 2).translate(0, 0, z), hex);
    const vane = (len, h, z, hex, n = 3) => Array.from({ length: n }, (_, i) => paint(new T.BoxGeometry(0.004, h, len).translate(0, h / 2, z).rotateZ(i * Math.PI * 2 / n), hex)), ball = (r, hex, d = 1) => paint(new T.IcosahedronGeometry(r, d), hex);
    const wood = 0x8a6239, iron = 0xb9c0c8, MAKE = {
      arrow: () => [rod(0.011, 0.72, 0, wood), tip(0.026, 0.09, 0.4, iron), ...vane(0.15, 0.05, -0.28, 0xe9e2d0)], bolt: () => [rod(0.016, 0.36, 0, wood), tip(0.03, 0.08, 0.22, iron), ...vane(0.1, 0.045, -0.13, 0xb98d5a, 2)],
      javelin: () => [rod(0.02, 1.5, -0.1, wood), tip(0.045, 0.24, 0.76, iron), rod(0.026, 0.14, 0.05, 0x5a3a22)], stone: () => [ball(0.06, 0x9a948a, 0)], stone2: () => [ball(0.32, 0x8c867c, 1)],
      axe: () => [paint(new T.BoxGeometry(0.03, 0.55, 0.04).translate(0, -0.1, 0), wood), paint(new T.BoxGeometry(0.02, 0.2, 0.2).translate(0, 0.12, 0.08), iron)], grenade: () => [ball(0.075, 0x3d4433, 1), rod(0.018, 0.14, -0.1, wood)],
      ball: () => [ball(0.14, 0x2b2c30, 2)], shell: () => [rod(0.1, 0.34, -0.08, 0x6d6a4d), tip(0.1, 0.26, 0.22, 0xb08a45), rod(0.104, 0.05, -0.2, 0xb87a3a)], rocket: () => [rod(0.09, 0.8, 0, 0x6a7050), tip(0.09, 0.24, 0.52, 0x9c3a24), ...vane(0.24, 0.16, -0.32, 0x4c5238, 4), tip(0.07, 0.5, -0.65, 0xffb040).rotateZ(0)],
      bullet: () => [rod(0.018, 1.1, -0.5, 0xffe49a, 0.03)], fire: () => [ball(0.22, 0xff8a2a, 1), tip(0.2, 0.7, -0.3, 0xffc24a)],
    };
    const o = {}, lit = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }), glow = new T.MeshBasicMaterial({ vertexColors: true });
    for (const k of only || Object.keys(MAKE)) { const m = o[k] = new T.InstancedMesh(join(MAKE[k]()), k === 'bullet' || k === 'fire' ? glow : lit, max); m.frustumCulled = false; m.count = 0; scene.add(m); }
    return o;
  }

  /* assets/empire/battle/ に絵があれば地面と木に使う。list.js に 'battle/名前' がある物だけ読み込む */
  const TEX = {};
  function tex(name, ext = 'jpg') {
    if (!(G.EMPIRE_ART || []).includes('battle/' + name)) return null;
    if (!TEX[name]) {
      const t = TEX[name] = new T.TextureLoader().load(`assets/empire/battle/${name}.${ext}`);
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      if (ext === 'jpg') t.wrapS = t.wrapT = T.RepeatWrapping;
    }
    return TEX[name];
  }
  /* 地形の縁をぼかす。まるい場所は不ぞろいな輪郭に */
  const EDGE = {};
  function edge(round) {
    if (EDGE[round]) return EDGE[round];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), rand = G.rng(round ? 11 : 12);
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    const blob = (x, y, r) => { const s = g.createRadialGradient(x, y, r * 0.35, x, y, r); s.addColorStop(0, '#fff'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (round) { blob(128, 128, 125); for (let i = 0; i < 46; i++) { const a = rand() * 7, d = 62 + rand() * 40, r = 12 + rand() * 18; blob(128 + Math.sin(a) * d, 128 + Math.cos(a) * d, Math.min(r, 127 - d)); } }
    else { g.filter = 'blur(10px)'; g.fillStyle = '#fff'; g.fillRect(14, 14, 228, 228); }
    return EDGE[round] = Object.assign(new T.CanvasTexture(c), { channel: 1 });
  }
  /* 絵のくり返しは uv、縁のぼかしは元の uv1 を使う */
  function tile(geo, w, h, size) {
    const uv = geo.attributes.uv; geo.setAttribute('uv1', uv.clone());
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / size, uv.getY(i) * h / size);
    return geo;
  }
  const GROUND = { plain: 0x6c8242, forest: 0x55703a, hill: 0x7b7f48, mountain: 0x7a745a, desert: 0xc2a56c, marsh: 0x5c6b47 };

  class FieldView {
    constructor(canvas, hooks) {
      this.cv = canvas; this.hooks = hooks; this.small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560; // スマホ：細かく動かす兵を減らす
      const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping;
      const s = this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(45, 1, 0.5, 4000);
      s.environment = new T.PMREMGenerator(r).fromScene(new T.RoomEnvironment(), 0.04).texture;
      s.background = new T.Color(0x9bb8d3); s.fog = new T.Fog(0x9bb8d3, 600, 2000);
      this.std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 1, envMapIntensity: 0.25 }, o));
      /* 地面と木の絵は、描かれた色のまま見せる（明るさの補正を通すと白くなる） */
      this.dim = (hex) => new T.Color(hex).multiplyScalar(0.46); // 日なたの明るさを差し引く
      this.pic = (o) => this.std(Object.assign({ toneMapped: false, envMapIntensity: 0 }, o, { color: this.dim(o.color ?? 0xffffff) }));
      const map = this.plainMap = grass(); map.repeat.set(180, 180);
      this.floor = new T.Mesh(new T.PlaneGeometry(3200, 3200), this.pic({ map }));
      this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; s.add(this.floor);
      s.add(new T.HemisphereLight(0xcfe2ff, 0x52462c, 0.95));
      this.sun = new T.DirectionalLight(0xfff0d0, 2.4);
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
      s.add(this.sun, this.sun.target);
      this.land = new T.Group(); s.add(this.land);
      this.flags = new T.Group(); s.add(this.flags);
      this.shots = missiles(s, MAXSHOT); this.stuck = missiles(s, MAXSTUCK, ['arrow', 'bolt', 'javelin', 'axe']); this.pins = [];
      this.rings = new T.InstancedMesh(new T.RingGeometry(0.62, 0.84, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.85, depthWrite: false }), MAXRING);
      this.rings.frustumCulled = false; this.rings.count = 0; s.add(this.rings);
      this.mark = new T.Mesh(new T.RingGeometry(0.9, 1.25, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x55ff99, depthTest: false, transparent: true }));
      this.mark.visible = false; s.add(this.mark);
      this.puffGeo = new T.SphereGeometry(1, 8, 6); this.sparkGeo = new T.SphereGeometry(0.05, 4, 3);
      this.sparkMat = { hit: new T.MeshBasicMaterial({ color: 0xff5a3c }), block: new T.MeshBasicMaterial({ color: 0xffe08a }), break: new T.MeshBasicMaterial({ color: 0x9fe4ff }) };
      this.effects = []; this.dummy = new T.Object3D(); this.tint = new T.Color();
      this.armies = new Map(); this.cam = { x: 0, z: 0, yaw: Math.PI / 2, pitch: 0.75, dist: 150 };
      this.ray = new T.Raycaster(); this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
      this.pad = { top: 0, bottom: 0 };
      this.input();
    }

    /* 戦いを読み込む */
    load(b, colors) {
      this.b = b;
      const key = colors.join();
      if (this.army) this.army.reset([]);
      if (!this.armies.has(key)) this.armies.set(key, F.Models.createArmy(this.scene, RANKS, colors));
      this.army = this.armies.get(key);
      this.colors = colors;
      this.clear();
      this.landscape();
      this.units();
      this.overview();
    }
    /* 布陣を変えたあとや開始時に、兵の姿を作り直す */
    units() {
      const f = this.b.sim.f;
      this.army.reset(f);
      this.sim = this.b.sim;
    }
    clear() {
      for (const e of this.effects) { this.scene.remove(e.m); if (e.own) e.m.material.dispose(); }
      this.effects.length = 0; this.pins.length = 0; for (const l of [this.shots, this.stuck]) for (const k in l) l[k].count = 0; this.rings.count = 0; this.time = 0;
      for (const s of [...this.flags.children]) { this.flags.remove(s); s.material.map.dispose(); s.material.dispose(); }
      this.flag = [];
      for (const m of [...this.land.children]) { this.land.remove(m); m.geometry.dispose(); m.material.dispose(); if (m.dispose) m.dispose(); }
    }
    landscape() {
      const b = this.b, g = this.land, X = b.X, Z = b.Z, rand = G.rng(b.seed + 77), d = this.dummy;
      const soil = tex('ground_' + b.land), fm = this.floor.material;
      if (soil) soil.repeat.set(133, 133); // 1枚が約24m
      fm.map = soil || this.plainMap; fm.color.copy(this.dim(soil ? 0xffffff : GROUND[b.land] || GROUND.plain)); fm.needsUpdate = true;
      /* 兵の姿を隠さないように、地形の木は少し透かす。絵がないときは円すい */
      const trunk = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
      const picture = (name, list, opacity) => { // list: {x, z, h}。十字に組んだ2枚の板
        const map = tex(name, 'png'); if (!map || !list.length) return false;
        for (const turn of [0, Math.PI / 2]) add(trunk.clone(), this.pic({ map, alphaTest: 0.35, side: T.DoubleSide, transparent: opacity < 1, opacity }), list.length, (i) => { const t = list[i]; d.position.set(t.x, 0, t.z); d.rotation.y = turn + i * 2.4; d.scale.set(t.h * 0.75, t.h, 1); });
        return true;
      };
      const kinds = b.land === 'desert' ? ['tree_dry'] : b.land === 'mountain' || b.land === 'hill' ? ['tree_pine'] : ['tree_broad', 'tree_pine'];
      const grove = (list, opacity) => { if (!kinds.every((k) => tex(k, 'png'))) return false; kinds.forEach((k, j) => picture(k, list.filter((t, i) => i % kinds.length === j), opacity)); return true; };
      const add = (geo, mat, n, place) => {
        const m = new T.InstancedMesh(geo, mat, n);
        for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.scale.set(1, 1, 1); d.rotation.set(0, 0, 0); place(i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
        g.add(m); return m;
      };
      const per = 2 * (X + Z) * 2;
      add(new T.CylinderGeometry(0.15, 0.2, 1.2, 6), this.std({ color: 0x6b4a2a }), Math.floor(per / 8), (i) => {
        let p = (i * 8) % per, x, z;
        if (p < 2 * X) { x = -X + p; z = -Z - 2; } else if ((p -= 2 * X) < 2 * Z) { x = X + 2; z = -Z + p; } else if ((p -= 2 * Z) < 2 * X) { x = X - p; z = Z + 2; } else { p -= 2 * X; x = -X - 2; z = Z - p; }
        d.position.set(x, 0.6, z);
      });
      const ZONE = { forest: 0x35502a, hill: 0x9a8f52, mud: 0x5a4a34, trench: 0x3d2f1e, wire: 0x6d6a5c, ditch: 0x2c241a };
      b.zones.forEach((zone, i) => {
        if (zone.w) { // 塹壕・鉄条網・対戦車壕
          const map = zone.type === 'wire' ? null : tex(zone.type);
          const strip = new T.Mesh(tile(new T.PlaneGeometry(zone.d, zone.w), zone.d, zone.w, 5), this.pic({ map, alphaMap: edge(false), color: map ? 0xffffff : ZONE[zone.type], transparent: true, opacity: zone.type === 'wire' ? 0.45 : 0.95, depthWrite: false }));
          strip.rotation.x = -Math.PI / 2; strip.position.set(zone.x, 0.05 + i * 0.002, zone.z); strip.receiveShadow = true; g.add(strip);
          if (zone.type === 'wire') add(new T.BoxGeometry(0.12, 1.1, 0.12), this.std({ color: 0x4b3a28 }), Math.floor(zone.w / 2.2) * 2, (k) => { const row = k % 2; d.position.set(zone.x + (row ? 1.6 : -1.6), 0.55, zone.z - zone.w / 2 + (k >> 1) * 2.2 + row * 1.1); });
          else for (const side of [-1, 1]) add(new T.BoxGeometry(0.9, 0.55, 2.3), this.std({ color: 0x8a7450 }), Math.floor(zone.w / 2.4), (k) => { d.position.set(zone.x + side * zone.d / 2, 0.25, zone.z - zone.w / 2 + 1.2 + k * 2.4); });
          return;
        }
        const map = tex('zone_' + zone.type), r = zone.r * 1.08; // ぼかす分だけ少し大きく
        const disc = new T.Mesh(tile(new T.CircleGeometry(r, 40), 2 * r, 2 * r, 14), this.pic({ map, alphaMap: edge(true), color: map ? 0xffffff : ZONE[zone.type], transparent: true, opacity: 0.95, depthWrite: false }));
        disc.rotation.x = -Math.PI / 2; disc.position.set(zone.x, 0.03 + i * 0.002, zone.z); disc.receiveShadow = true; g.add(disc);
        if (zone.type === 'mud') return;
        const inside = () => { const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * zone.r; d.position.set(zone.x + Math.sin(a) * r, 0, zone.z + Math.cos(a) * r); };
        if (zone.type === 'forest') {
          const n = Math.round(zone.r * zone.r / 45);
          /* 木は兵が見えるように細く疎らにする */
          const list = Array.from({ length: n }, () => { inside(); return { x: d.position.x, z: d.position.z, h: 6 + rand() * 3 }; });
          if (!grove(list, 0.72)) add(new T.ConeGeometry(1, 1, 6), this.std({ color: 0x2f4a24, transparent: true, opacity: 0.7 }), n, (k) => { const t = list[k], h = t.h - 3; d.position.set(t.x, 2.2 + h / 2, t.z); d.scale.set(h * 0.28, h, h * 0.28); });
        } else {
          add(new T.DodecahedronGeometry(1), this.std({ color: 0x8b846c }), Math.round(zone.r / 3), () => { inside(); const s = 0.3 + rand() * 0.6; d.scale.set(s, s * 0.6, s); d.position.y = s * 0.2; });
          add(new T.RingGeometry(zone.r - 0.8, zone.r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xd8c878, transparent: true, opacity: 0.5, depthWrite: false }), 1, () => d.position.set(zone.x, 0.08, zone.z));
        }
      });
      const trees = Array.from({ length: 320 }, () => { const a = rand() * Math.PI * 2, r = 1.15 + rand() * 0.8; return { x: Math.sin(a) * r * (X + 60), z: Math.cos(a) * r * (Z + 60), h: 4 + rand() * 6 }; }).filter((t) => Math.abs(t.x) > X + 12 || Math.abs(t.z) > Z + 12);
      if (!grove(trees.map((t) => ({ x: t.x, z: t.z, h: t.h + 2 })), 1)) add(new T.ConeGeometry(1, 1, 7), this.std({ color: b.land === 'desert' ? 0x8a7a48 : 0x2f4a24 }), trees.length, (i) => { const t = trees[i]; d.position.set(t.x, t.h * 0.6 + 0.6, t.z); d.scale.set(t.h * 0.35, t.h, t.h * 0.35); });
      const far = b.land === 'mountain' ? 2.2 : 1;
      add(new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), this.std({ color: 0x5f6f47 }), 24, (i) => { const a = (i / 24) * Math.PI * 2; d.position.set(Math.sin(a) * 1150, -1, Math.cos(a) * 1050); d.scale.set(150 + rand() * 120, (50 + rand() * 90) * far, 150 + rand() * 120); });
    }

    /* ---- 視点 ---- */
    overview() {
      const b = this.b, mine = b.squads.filter((q) => q.team === 0), z = mine.reduce((v, q) => v + q.z, 0) / (mine.length || 1);
      let lo = 0, hi = 0; for (const q of mine) { const w = G.Battle.extent(q).w / 2; lo = Math.min(lo, q.z - z - w); hi = Math.max(hi, q.z - z + w); } // 軍の幅が画面に入る距離まで引く
      const wide = this.cv.clientWidth / Math.max(1, this.cv.clientHeight);
      Object.assign(this.cam, { x: -b.gap * 0.35, z, yaw: Math.PI / 2, pitch: 0.8, dist: Math.min(480, Math.max(110, b.gap * 3.2 / Math.min(1, wide + 0.35), (hi - lo) * 1.15 / Math.max(0.75, wide))) });
    }
    look(x, z) { this.cam.x = x; this.cam.z = z; }
    zoom(k) { this.cam.dist = Math.max(8, Math.min(800, this.cam.dist * k)); }
    /* 画面の (x0,y0) にあった地面が (x1,y1) に来るように動かす。間に do_ を行えば、その点を中心に拡大・回転する */
    grab(x0, y0, x1, y1, do_) {
      this.place(); const a = this.ground(x0, y0), far = this.cam.dist * 3; if (do_) { do_(); this.place(); } const b = this.ground(x1, y1), c = this.cam;
      if (a && b && Math.hypot(a.x - c.x, a.z - c.z) < far && Math.hypot(b.x - c.x, b.z - c.z) < far) { c.x += a.x - b.x; c.z += a.z - b.z; } else this.pan(x1 - x0, y1 - y0); // 空や遠すぎる地面をつかんだとき
      this.bound();
    }
    pan(dx, dy) {
      const c = this.cam, k = c.dist * 1.1 / Math.max(300, this.cv.clientHeight), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
      c.x += (cy * dx + sy * dy) * k; c.z += (-sy * dx + cy * dy) * k;
      this.bound();
    }
    turn(dyaw, dpitch) { this.cam.yaw += dyaw; this.cam.pitch = Math.max(0.12, Math.min(1.45, this.cam.pitch + dpitch)); }
    bound() { const c = this.cam, X = this.b.X + 30, Z = this.b.Z + 30; c.x = Math.max(-X, Math.min(X, c.x)); c.z = Math.max(-Z, Math.min(Z, c.z)); }
    place() {
      const c = this.cam, h = Math.cos(c.pitch) * c.dist;
      this.camera.position.set(c.x - Math.sin(c.yaw) * h, Math.sin(c.pitch) * c.dist + 1, c.z - Math.cos(c.yaw) * h);
      this.camera.lookAt(c.x, 1, c.z);
      this.camera.updateMatrixWorld();
    }
    resize() {
      const w = this.cv.clientWidth, h = this.cv.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); }
      this.camera.aspect = w / h;
      /* 上下の操作盤に隠れない位置が画面の中心になるようにずらす */
      this.camera.setViewOffset(w, h, 0, (this.pad.bottom - this.pad.top) / 2, w, h);
    }

    /* ---- 入力: 1本指で移動。2本指は、つまむ・ひねる・ずらすで拡大・回転・移動、そろえて上下で見下ろす角度。右ドラッグで回転、ホイールで拡大 ---- */
    input() {
      const cv = this.cv, P = new Map();
      let g = null;
      const span = () => { const [a, c] = [...P.values()]; return { d: Math.max(1, Math.hypot(a.x - c.x, a.y - c.y)), a: Math.atan2(c.y - a.y, c.x - a.x), mx: (a.x + c.x) / 2, my: (a.y + c.y) / 2 }; }, near = (v) => Math.atan2(Math.sin(v), Math.cos(v));
      const pair = () => { const q = span(), [a, c] = [...P.values()]; return { two: true, ...q, d0: q.d, a0: q.a, y1: a.y, y2: c.y, mode: null, spin: false }; };
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('pointerdown', (e) => {
        if (!this.b || !this.hooks.enabled()) return;
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 合成イベント */ }
        P.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (P.size > 1) { g = pair(); return; }
        g = { x: e.clientX, y: e.clientY, moved: false, right: e.button === 2, mid: e.button === 1 };
      });
      cv.addEventListener('pointermove', (e) => {
        if (!P.has(e.pointerId) || !g) return;
        const o = P.get(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (g.two) {
          if (P.size < 2) return;
          const q = span(), [a, c] = [...P.values()];
          if (!g.mode) { // 動かし始めの形で、角度を変えるのか、つまんで動かすのかを決める
            const u = a.y - g.y1, v = c.y - g.y2;
            if (Math.abs(q.d - g.d0) > 14 || Math.abs(near(q.a - g.a0)) > 0.14) g.mode = 'pinch';
            else if (Math.abs(u) > 12 && Math.abs(v) > 12 && u * v > 0 && Math.abs(Math.cos(q.a)) > 0.6) g.mode = 'tilt';
            else if (Math.hypot(q.mx - g.mx, q.my - g.my) > 16) g.mode = 'pinch';
            else return;
            Object.assign(g, q); return;
          }
          if (g.mode === 'tilt') this.turn(0, (q.my - g.my) * 0.005);
          else {
            if (!g.spin && Math.abs(near(q.a - g.a0)) > 0.2) { g.spin = true; g.a = q.a; } // 少しのひねりでは回さない
            const turn = g.spin ? near(q.a - g.a) : 0;
            this.grab(g.mx, g.my, q.mx, q.my, () => { this.zoom(g.d / q.d); this.turn(turn, 0); });
          }
          Object.assign(g, q); return;
        }
        if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9) return;
        g.moved = true;
        const dx = e.clientX - o.x, dy = e.clientY - o.y;
        if (g.right || g.mid || this.b.hero) this.turn(-dx * 0.008, dy * 0.006); /* 1兵の操作中は視点がついて行くので、指1本で見回す */ else this.grab(o.x, o.y, e.clientX, e.clientY);
      });
      const up = (e) => {
        if (!P.delete(e.pointerId) || !g) return;
        if (g.two) { // 1本残ったら、そのまま移動を続けられる
          if (P.size > 1) g = pair(); else if (P.size) { const [q] = P.values(); g = { x: q.x, y: q.y, moved: true }; } else g = null;
          return;
        }
        if (e.type === 'pointerup' && !g.moved && this.hooks.enabled()) this.tap(e.clientX, e.clientY, g.right);
        g = null;
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', (e) => { e.preventDefault(); if (this.b) this.grab(e.clientX, e.clientY, e.clientX, e.clientY, () => this.zoom(Math.exp(e.deltaY * 0.0012))); }, { passive: false });
    }
    ground(x, y) {
      const r = this.cv.getBoundingClientRect();
      this.ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, this.camera);
      return this.ray.ray.intersectPlane(this.plane, new T.Vector3());
    }
    screen(x, y, z) {
      const v = new T.Vector3(x, y, z).project(this.camera), r = this.cv.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, front: v.z < 1 };
    }
    /* 押した場所にある分隊（旗か兵）と地面の位置を知らせる */
    tap(x, y, right) {
      let squad = -1, best = 34;
      for (const q of this.b.squads) {
        const s = this.flag[q.id];
        if (!s || !s.visible) continue;
        const p = this.screen(s.position.x, s.position.y, s.position.z), d = Math.hypot(p.x - x, (p.y - y) * 1.6);
        if (p.front && d < best) { best = d; squad = q.id; }
      }
      const at = this.ground(x, y);
      if (squad < 0) {
        let near = 26;
        for (const f of this.b.sim.f) {
          if (f.hp <= 0 || f.squad < 0) continue;
          const p = this.screen(f.x, 1, f.z), d = Math.hypot(p.x - x, p.y - y);
          if (p.front && d < near) { near = d; squad = f.squad; }
        }
      }
      let structure = null;
      if (squad < 0 && at) structure = this.b.sim.f.find((f) => f.structure && f.hp > 0 && Math.hypot(f.x - at.x, f.z - at.z) < f.radius + 4) || null;
      this.hooks.tap({ squad, structure, x: at ? at.x : null, z: at ? at.z : null, right });
    }

    /* ---- 旗 ---- */
    banner(q, text, selected) {
      let s = this.flag[q.id];
      if (!s) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 72;
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
        s = this.flag[q.id] = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false, transparent: true }));
        s.renderOrder = 5; s.center.set(0.5, 0); this.flags.add(s);
      }
      const key = text.join('|') + selected;
      if (s.userData.key !== key) {
        s.userData.key = key;
        const c = s.material.map.image, g = c.getContext('2d');
        g.clearRect(0, 0, 256, 72);
        g.fillStyle = this.colors[q.team]; g.globalAlpha = 0.92; g.fillRect(8, 4, 240, 60); g.globalAlpha = 1;
        g.strokeStyle = selected ? '#ffe27a' : '#10151d'; g.lineWidth = selected ? 8 : 3; g.strokeRect(8, 4, 240, 60);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#10151dcc'; g.fillStyle = '#fff';
        g.font = '700 28px sans-serif'; g.strokeText(text[0], 128, 22); g.fillText(text[0], 128, 22);
        g.font = '700 24px sans-serif'; g.strokeText(text[1], 128, 49); g.fillText(text[1], 128, 49);
        s.material.map.needsUpdate = true;
      }
      const k = Math.min(0.16, Math.max(0.09, 62 / Math.max(360, this.h || 600))) * 0.85;
      s.scale.set(k, k * 72 / 256, 1);
      return s;
    }

    ping(x, z, color) {
      const m = new T.Mesh(new T.RingGeometry(1.6, 2.4, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
      m.position.set(x, 0.2, z); this.scene.add(m); this.effects.push({ m, own: true, t: 0, life: 0.7, ring: true });
    }
    puff(x, y, z, color, size, life, grow = 0) {
      if (this.effects.length > 220) return;
      const m = new T.Mesh(this.puffGeo, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
      m.position.set(x, y, z); m.scale.setScalar(size * 0.3); this.scene.add(m); this.effects.push({ m, own: true, size, life, t: 0, grow });
    }
    spawn(e) {
      if (e.type === 'boom') { this.puff(e.x, 0.6 + (e.y || 0), e.z, 0xffa030, e.size * 0.45, 0.35); this.puff(e.x, 1, e.z, 0x6a6258, e.size * 0.6, 1.6, 1.2); return; }
      if (e.type === 'fire') { const f = this.b.sim.f[e.by]; if (f.shot && f.shot.shape !== 'bow' && f.shot.J > 400 && !e.coax) this.puff(e.x + Math.sin(f.aim) * f.radius * 2, 1.5, e.z + Math.cos(f.aim) * f.radius * 2, e.big ? 0xffc060 : 0xd8d2c4, e.big ? 1.4 : 0.35, e.big ? 0.5 : 0.3); return; }
      if (e.shape) { this.pin(e); if (e.type === 'ground' && !STICK[e.shape] && this.effects.length < 90) this.puff(e.x, 0.12, e.z, 0x8d7c5c, 0.3, 0.45, 0.4); }
      if (this.effects.length > 160 || !this.sparkMat[e.type]) return;
      for (let i = 0; i < 2; i++) {
        const m = new T.Mesh(this.sparkGeo, this.sparkMat[e.type]); m.position.set(e.x, e.y ?? 1.35, e.z); this.scene.add(m);
        this.effects.push({ m, spark: true, t: 0, life: 0.45, v: new T.Vector3((Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6) });
      }
    }
    animate(dt) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const e = this.effects[i]; e.t += dt;
        const k = e.t / e.life;
        if (e.spark) { e.v.y -= 12 * dt; e.m.position.addScaledVector(e.v, dt); }
        else if (e.ring) { e.m.scale.setScalar(1 + k); e.m.material.opacity = Math.max(0, 1 - k); }
        else { e.m.scale.setScalar(e.size * (0.3 + 0.7 * Math.min(1, k * 2))); e.m.material.opacity = 0.85 * Math.max(0, 1 - k); e.m.position.y += e.grow * dt; }
        if (k >= 1) { this.scene.remove(e.m); if (e.own) { e.m.material.dispose(); if (e.ring) e.m.geometry.dispose(); } this.effects.splice(i, 1); }
      }
    }
    /* 飛んでいる弾。計算と同じ位置と向きで描くので、見た目と当たりがずれない */
    drawShots() {
      const d = this.dummy, n = {}, at = this.camera.position;
      for (const k in this.shots) n[k] = 0;
      for (const p of this.b.sim.shots) {
        const k = missileOf(p), m = this.shots[k]; if (n[k] >= MAXSHOT) continue;
        d.position.set(p.x, p.y, p.z); d.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
        if (k === 'axe' || k === 'grenade') d.rotateX(p.t * 14);
        const far = Math.max(1, Math.min(3.2, at.distanceTo(d.position) / 45)), size = k === 'ball' || k === 'shell' ? Math.max(0.6, Math.min(2.2, Math.pow(p.J / 60000, 0.2))) : 1;
        d.scale.set(size * far, size * far, size * Math.sqrt(far)); d.updateMatrix(); m.setMatrixAt(n[k]++, d.matrix);
      }
      for (const k in this.shots) { const m = this.shots[k]; m.count = n[k]; if (n[k]) m.instanceMatrix.needsUpdate = true; }
    }
    /* 地面や体に刺さった矢・投槍 */
    pin(e) {
      const k = missileOf({ w: { shape: e.shape } }); if (!this.stuck[k] || e.type === 'block') return;
      const l = Math.hypot(e.vx, e.vy, e.vz) || 1, o = e.type === 'hit' ? this.b.sim.f[e.to] : null, p = { k, t: 0, o: o || null, dx: e.vx / l, dy: e.vy / l, dz: e.vz / l, x: e.x, y: e.y, z: e.z };
      if (o) { // 体に刺さった矢は、その兵と一緒に動く
        if (o.hp <= 0 || o.veh) return; const c = Math.cos(o.yaw), s = Math.sin(o.yaw), turn = (x, z) => [x * c - z * s, x * s + z * c];
        const r = Math.hypot(e.x - e.ox, e.z - e.oz) || 1, in_ = Math.min(1, 0.2 / r); [p.x, p.z] = turn((e.x - e.ox) * in_, (e.z - e.oz) * in_); [p.dx, p.dz] = turn(p.dx, p.dz);
      }
      this.pins.push(p); if (this.pins.length > MAXSTUCK) this.pins.shift();
    }
    drawPins(dt) {
      if (!this.pins.length && !this.pinned) return; const d = this.dummy, n = {}; for (const k in this.stuck) n[k] = 0;
      this.pins = this.pins.filter((p) => { p.t += dt; return p.o ? p.o.hp > 0 && p.t < 20 : p.t < 90; }); this.pinned = this.pins.length;
      for (const p of this.pins) {
        let { x, y, z, dx, dy, dz } = p; if (p.o) { const c = Math.cos(p.o.yaw), s = Math.sin(p.o.yaw), turn = (a, b) => [a * c + b * s, b * c - a * s]; [x, z] = turn(x, z); [dx, dz] = turn(dx, dz); x += p.o.x; z += p.o.z; }
        const back = BACK[p.k]; d.position.set(x - dx * back, y - dy * back, z - dz * back); d.lookAt(x + dx, y + dy, z + dz); d.scale.set(1, 1, 1); d.updateMatrix(); this.stuck[p.k].setMatrixAt(n[p.k]++, d.matrix);
      }
      for (const k in this.stuck) { this.stuck[k].count = n[k]; this.stuck[k].instanceMatrix.needsUpdate = true; }
    }

    /* selected: 選んでいる分隊番号の集合。dt: 進んだ戦闘の時間 */
    draw(selected, dt, real) {
      const b = this.b;
      this.resize();
      if (this.sim !== b.sim) this.units();
      this.place();
      const f = b.sim.f;
      this.time += dt;
      this.army.draw(f, dt, this.time, this.camera, this.small ? { full: 60, fine: 16 } : { full: 170, fine: 36 });
      this.renderer.shadowMap.enabled = this.sun.castShadow = !this.small || f.length <= 260;
      for (const e of b.fx.splice(0)) this.spawn(e);
      this.animate(real);
      this.drawShots(); this.drawPins(dt);
      let n = 0;
      const d = this.dummy, size = f.length > 400 ? 1 : Math.max(1, this.cam.dist / 130);
      for (const u of f) {
        if (n >= MAXRING) break;
        if (u.hp <= 0 || !selected.has(u.squad)) continue;
        d.position.set(u.x, 0.12, u.z); d.rotation.set(0, 0, 0); d.scale.setScalar(Math.max(u.radius / 0.45, size)); d.updateMatrix(); this.rings.setMatrixAt(n++, d.matrix);
      }
      this.rings.count = n; this.rings.instanceMatrix.needsUpdate = true;
      this.mark.visible = !!b.hero; if (b.hero) this.mark.position.set(b.hero.x, 0.2, b.hero.z);
      for (const q of b.squads) {
        const live = b.alive(q.id);
        if (!live.length) { if (this.flag[q.id]) this.flag[q.id].visible = false; continue; }
        const c = b.center(q.id), broken = live.filter((u) => u.broken).length > live.length / 2;
        const s = this.banner(q, [`${q.team === 0 ? q.number + ' ' : ''}${q.unit}`, `${Math.round(live.length * q.weight)}名${broken ? '　潰走' : ''}`], selected.has(q.id));
        s.visible = true; s.position.set(c.x, 4 + this.cam.dist * 0.012, c.z);
      }
      for (const u of f) {
        if (!u.hq && !u.structure) continue;
        const s = this.banner({ id: 1000 + u.i, team: u.team }, [u.hq ? '本拠地' : '塔', u.hp > 0 ? `${Math.ceil(u.hp / u.hpMax * 100)}%` : '陥落'], false);
        s.position.set(u.x, 9, u.z);
      }
      const e = Math.max(30, Math.min(160, this.cam.dist * 0.7));
      this.sun.target.position.set(this.cam.x, 0, this.cam.z); this.sun.position.set(this.cam.x + e, e * 1.7, this.cam.z + e * 0.7);
      if (Math.abs(e - (this.shade || 0)) > (this.shade || 0) * 0.1) { this.shade = e; Object.assign(this.sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: e * 5 }); this.sun.shadow.camera.updateProjectionMatrix(); }
      this.renderer.render(this.scene, this.camera);
    }
  }
  G.FieldView = FieldView;
})(globalThis.MS);
