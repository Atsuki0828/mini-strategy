/* 全ユニットの3Dモデル。どのユニットも「部品の形 × 材質」の組み合わせで作り、
   同じ組み合わせは InstancedMesh 1回で描くので、種類や体数が増えても軽い。 */
(function (root) {
  'use strict';
  const T = globalThis.THREE;
  const PI = Math.PI;

  /* ---------- 部品の形（0=近く 1=遠く） ---------- */
  function shapes(level) {
    const n = level ? 6 : 14, half = level ? 4 : 9;
    const V = (p) => new T.Vector2(p[0], p[1]);
    const lathe = (pts) => new T.LatheGeometry(pts.filter((_, i) => !level || i % 2 === 0 || i === pts.length - 1).map(V), n); // 遠くの兵は輪郭を半分に間引く
    const extrude = (draw) => { const s = new T.Shape(); draw(s); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: level ? 3 : 10 }); g.translate(0, 0, -0.5); return g; };
    return {
      box: level ? new T.BoxGeometry(1, 1, 1) : new T.RoundedBoxGeometry(1, 1, 1, 2, 0.08),
      cyl: new T.CylinderGeometry(0.5, 0.5, 1, n),
      ball: new T.SphereGeometry(0.5, n, Math.max(4, half - 2)),
      cone: new T.ConeGeometry(0.5, 1, n),
      dome: new T.SphereGeometry(0.5, n, half, 0, PI * 2, 0, PI / 2),
      ring: new T.TorusGeometry(0.5, 0.05, level ? 3 : 5, level ? 8 : 18),
      arc: new T.TorusGeometry(0.5, 0.025, level ? 3 : 5, n, PI * 0.8),
      gem: new T.OctahedronGeometry(0.5),
      hips: lathe([[0.001, -0.14], [0.19, -0.12], [0.2, 0.06], [0.001, 0.1]]),
      skirt: lathe([[0.26, -0.2], [0.215, 0.05]]),
      waist: lathe([[0.19, -0.02], [0.205, 0.08], [0.23, 0.17]]).scale(1, 1, 0.76),
      torso: lathe([[0.2, 0], [0.245, 0.06], [0.275, 0.18], [0.25, 0.29], [0.16, 0.37], [0.09, 0.4], [0.001, 0.4]]).scale(1, 1, 0.74),
      helm: lathe([[0.135, -0.02], [0.155, 0.04], [0.16, 0.14], [0.15, 0.22], [0.11, 0.29], [0.001, 0.32]]),
      /* 腕と脚。長さ1の下向きで、付け根が原点。筋肉のふくらみを持つ */
      upper: lathe([[0.001, -1.04], [0.3, -1], [0.37, -0.88], [0.44, -0.6], [0.5, -0.34], [0.5, -0.12], [0.4, 0.04], [0.2, 0.12], [0.001, 0.14]]),
      fore: lathe([[0.001, -1.04], [0.28, -1.02], [0.3, -0.9], [0.4, -0.6], [0.5, -0.3], [0.48, -0.12], [0.4, 0], [0.24, 0.08], [0.001, 0.1]]),
      thigh: lathe([[0.001, -1.06], [0.3, -1.02], [0.38, -0.9], [0.44, -0.6], [0.5, -0.3], [0.5, -0.08], [0.42, 0.05], [0.2, 0.12], [0.001, 0.13]]),
      calf: lathe([[0.001, -1.03], [0.3, -1], [0.32, -0.84], [0.42, -0.58], [0.5, -0.32], [0.47, -0.14], [0.43, 0], [0.26, 0.08], [0.001, 0.1]]),
      /* 頭。あごが細い卵形。face は前側だけの薄い面で、顔の絵を貼る */
      skull: lathe([[0.001, -0.5], [0.16, -0.47], [0.3, -0.36], [0.41, -0.16], [0.48, 0.08], [0.48, 0.24], [0.4, 0.4], [0.24, 0.48], [0.001, 0.5]]),
      face: new T.SphereGeometry(0.5, 12, 10, PI / 2 - 0.95, 1.9, 0.62, 1.9),
      /* 足。つま先が丸い靴 */
      boot: (() => { const g = new T.SphereGeometry(0.5, level ? 6 : 14, level ? 4 : 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i), z = p.getZ(i); if (y < -0.28) y = -0.28; if (z > 0) y *= 1 - z * 0.7; p.setXYZ(i, p.getX(i) * (1 + z * 0.25), y, z); } g.computeVertexNormals(); return g; })(),
      /* 馬。胴は+zが頭側で長さ1、首と頭は根元が原点で上（先）へ伸びる */
      barrel: lathe([[0.001, -0.5], [0.2, -0.47], [0.38, -0.38], [0.48, -0.24], [0.47, -0.08], [0.46, 0.08], [0.49, 0.24], [0.44, 0.38], [0.26, 0.47], [0.001, 0.5]]).rotateX(PI / 2),
      neck: lathe([[0.001, -0.12], [0.42, -0.08], [0.5, 0.06], [0.4, 0.35], [0.3, 0.7], [0.27, 0.95], [0.16, 1.05], [0.001, 1.08]]),
      muzzle: lathe([[0.001, -0.14], [0.36, -0.1], [0.5, 0.08], [0.46, 0.3], [0.34, 0.55], [0.3, 0.8], [0.33, 0.93], [0.22, 1.02], [0.001, 1.05]]),
      leg: lathe([[0.001, -1.04], [0.24, -1], [0.26, -0.8], [0.34, -0.5], [0.5, -0.15], [0.46, 0.05], [0.24, 0.16], [0.001, 0.18]]),
      cannon: lathe([[0.001, -1.02], [0.42, -1], [0.44, -0.9], [0.32, -0.8], [0.3, -0.3], [0.46, -0.06], [0.42, 0.04], [0.001, 0.1]]),
      drape: (() => { const g = new T.CylinderGeometry(0.5, 0.5, 1, level ? 6 : 14, 1, true, -PI * 0.62, PI * 1.24).rotateX(PI / 2).rotateZ(PI), p = g.attributes.position; let lo = 9, hi = -9; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); } if (Math.abs(lo) > hi) g.rotateZ(PI); g.computeVertexNormals(); return g; })(),
      collar: lathe([[0.15, 0], [0.13, 0.06], [0.115, 0.1]]),
      limb: new T.CapsuleGeometry(0.5, 1, level ? 1 : 3, level ? 5 : 9).scale(1, 0.8, 1),
      blade: extrude((s) => { s.moveTo(-0.5, 0); s.lineTo(-0.4, 0.86); s.lineTo(0, 1); s.lineTo(0.4, 0.86); s.lineTo(0.5, 0); }),
      axe: extrude((s) => { s.moveTo(0, -0.18); s.quadraticCurveTo(0.6, -0.5, 1, -0.5); s.quadraticCurveTo(1.2, 0, 1, 0.5); s.quadraticCurveTo(0.6, 0.5, 0, 0.18); }),
      kite: extrude((s) => { s.moveTo(-0.5, 0.35); s.quadraticCurveTo(0, 0.55, 0.5, 0.35); s.quadraticCurveTo(0.45, -0.2, 0, -0.65); s.quadraticCurveTo(-0.45, -0.2, -0.5, 0.35); }),
      cape: (() => { const g = new T.PlaneGeometry(0.54, 1.0, level ? 2 : 8, level ? 3 : 10); g.translate(0, -0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), h = -p.getY(i); p.setXYZ(i, x * (1 + h * 0.3), -h, -h * 0.14 - Math.sin(x * 22) * 0.02 * h); } g.computeVertexNormals(); return g; })(),
    };
  }

  const MATS = {
    steel: [0xb9c0c9, 0.92, 0.3], iron: [0x6d737b, 0.85, 0.45], blade: [0xe6ebf2, 1, 0.18], gold: [0xd5a84a, 0.95, 0.32], bronze: [0xb07a3c, 0.85, 0.38],
    mail: [0x565d66, 0.8, 0.6], scale: [0x8a7a55, 0.75, 0.45], wood: [0x6b4626, 0, 0.8], leather: [0x4a2d1c, 0.05, 0.75], fur: [0x7a6248, 0, 1], bone: [0xd9d0b8, 0, 0.7],
    skin: [0xc58c66, 0, 0.75], hair: [0x2b1d12, 0, 0.9], dark: [0x141519, 0.4, 0.6], lacquer: [0x3a1612, 0.35, 0.35], camo: [0x4d5a35, 0, 0.95],
    olive: [0x56603a, 0.35, 0.65], grey: [0x5d646b, 0.45, 0.6], canvas: [0xa89b74, 0, 0.95], rubber: [0x1c1c1e, 0, 0.95], white: [0xe8e6e0, 0, 0.7], red: [0xb3261e, 0, 0.6],
    horse: [0x5a3a24, 0, 0.85], horse2: [0x2f231c, 0, 0.85], elephant: [0x7d7672, 0, 0.95], ivory: [0xeee4cc, 0, 0.5],
    cloth: [0xffffff, 0.05, 0.82], crest: [0xffffff, 0.25, 0.5],
  };

  /* ---------- 骨組みを作る道具 ---------- */
  function builder() {
    const root3 = new T.Object3D(), nodes = [];
    const joint = (parent, x, y, z) => { const g = new T.Object3D(); g.position.set(x, y, z); parent.add(g); return g; };
    /* 部品を1つ付ける */
    const P = (parent, shape, mat, pos, scale, rot) => {
      const g = new T.Object3D();
      if (pos) g.position.set(pos[0], pos[1], pos[2]);
      if (scale) g.scale.set(scale[0], scale[1], scale[2]);
      if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
      parent.add(g); nodes.push([g, shape, mat]); return g;
    };
    /* 近くの兵にだけ描く細かい部品 */
    const D = (...a) => { const g = P(...a); nodes[nodes.length - 1][4] = true; return g; };
    return { root: root3, nodes, joint, P, D };
  }

  /* 服装ごとの材質: 胴, 腕と脚, 特徴 */
  const BODY = {
    none: ['skin', 'skin'], fur: ['fur', 'skin'], leather: ['leather', 'leather'], bone: ['bone', 'skin'], bronze: ['bronze', 'leather'], scale: ['scale', 'leather'],
    mail: ['mail', 'mail'], plate: ['steel', 'steel'], coat: ['cloth', 'cloth'], camo: ['camo', 'camo'], yoroi: ['lacquer', 'lacquer'], robe: ['dark', 'dark'], vest: ['cloth', 'cloth'],
  };

  /* ---------- 武器（原点=握り、+Z が先端） ---------- */
  function weapon(b, hand, shape) {
    const P = b.P, along = [PI / 2, 0, 0];
    const rod = (len, r, mat, from) => P(hand, 'cyl', mat || 'wood', [0, 0, (from || 0) + len / 2], [r, len, r], along);
    const blade = (len, w, z, mat) => P(hand, 'blade', mat || 'blade', [0, 0, z], [w, len, 0.014], along);
    switch (shape) {
      case 'sword': blade(0.95, 0.08, 0.1); P(hand, 'box', 'gold', [0, 0, 0.09], [0.28, 0.045, 0.05]); rod(0.2, 0.045, 'leather', -0.11); break;
      case 'great': blade(1.35, 0.11, 0.2); P(hand, 'box', 'iron', [0, 0, 0.19], [0.4, 0.05, 0.05]); rod(0.4, 0.05, 'leather', -0.2); break;
      case 'short': blade(0.55, 0.085, 0.08); rod(0.17, 0.045, 'leather', -0.09); break;
      case 'dagger': blade(0.3, 0.06, 0.07); rod(0.14, 0.04, 'leather', -0.07); break;
      case 'curved': blade(0.5, 0.08, 0.1); P(hand, 'blade', 'blade', [0, 0.04, 0.58], [0.09, 0.42, 0.014], [PI / 2 - 0.22, 0, 0]); P(hand, 'box', 'gold', [0, 0, 0.09], [0.14, 0.04, 0.04]); rod(0.2, 0.045, 'leather', -0.11); break;
      case 'rapier': blade(1.05, 0.035, 0.1); P(hand, 'dome', 'steel', [0, 0, 0.1], [0.14, 0.12, 0.14], [-PI / 2, 0, 0]); rod(0.18, 0.04, 'leather', -0.1); break;
      case 'spear': rod(2.0, 0.035, 'wood', -0.7); blade(0.26, 0.09, 1.3, 'iron'); break;
      case 'pike': rod(3.6, 0.035, 'wood', -0.9); blade(0.24, 0.07, 2.7, 'iron'); break;
      case 'lance': rod(2.8, 0.06, 'wood', -0.7); blade(0.3, 0.09, 2.1); P(hand, 'cone', 'cloth', [0, 0.14, 1.85], [0.04, 0.34, 0.5], [0, 0, PI / 2]); break;
      case 'halberd': rod(2.3, 0.04, 'wood', -0.8); blade(0.35, 0.06, 1.5); P(hand, 'axe', 'blade', [0, 0, 1.38], [0.24, 0.3, 0.012], [0, -PI / 2, 0]); break;
      case 'bayonet': rod(1.0, 0.04, 'wood', -0.25); rod(0.9, 0.022, 'iron', 0.45); blade(0.4, 0.035, 1.35); break;
      case 'axe': rod(0.8, 0.045, 'wood', -0.15); P(hand, 'axe', 'iron', [0, 0, 0.55], [0.22, 0.24, 0.02], [0, -PI / 2, 0]); break;
      case 'bigaxe': rod(1.35, 0.05, 'wood', -0.35); for (const s of [1, -1]) P(hand, 'axe', 'iron', [0, 0, 0.9], [0.26, 0.34 * s, 0.022], [0, -PI / 2 * s, 0]); break;
      case 'mace': rod(0.7, 0.04, 'wood', -0.1); P(hand, 'gem', 'iron', [0, 0, 0.66], [0.2, 0.2, 0.2]); P(hand, 'ball', 'iron', [0, 0, 0.66], [0.13, 0.13, 0.13]); break;
      case 'flail': rod(0.55, 0.04, 'wood', -0.1); P(hand, 'cyl', 'iron', [0, -0.08, 0.52], [0.012, 0.2, 0.012], [0.6, 0, 0]); P(hand, 'gem', 'iron', [0, -0.18, 0.6], [0.2, 0.2, 0.2]); break;
      case 'club': rod(0.5, 0.05, 'wood', -0.1); P(hand, 'limb', 'wood', [0, 0, 0.6], [0.15, 0.42, 0.15], along); break;
      case 'sling': P(hand, 'cyl', 'leather', [0, -0.18, 0.05], [0.014, 0.4, 0.014]); P(hand, 'ball', 'grey', [0, -0.38, 0.05], [0.09, 0.07, 0.09]); break;
      case 'javelin': rod(1.5, 0.028, 'wood', -0.6); blade(0.2, 0.05, 0.9, 'iron'); break;
      case 'crossbow': P(hand, 'box', 'wood', [0, 0, 0.2], [0.06, 0.07, 0.65]); P(hand, 'arc', 'iron', [0, 0, 0.2], [0.7, 0.55, 0.9], [-PI / 2, 0, PI * 0.1]); break;
      case 'longgun': P(hand, 'box', 'wood', [0, -0.02, 0.02], [0.055, 0.11, 0.5]); rod(1.0, 0.035, 'iron', 0.15); P(hand, 'box', 'wood', [0, -0.025, 0.55], [0.045, 0.04, 0.55]); break;
      case 'gun': P(hand, 'box', 'wood', [0, -0.02, 0], [0.055, 0.1, 0.36]); rod(0.6, 0.035, 'iron', 0.1); break;
      case 'smg': P(hand, 'box', 'dark', [0, 0, 0.14], [0.055, 0.09, 0.42]); rod(0.34, 0.028, 'dark', 0.3); P(hand, 'box', 'dark', [0, -0.12, 0.18], [0.04, 0.2, 0.07], [0.25, 0, 0]); break;
      case 'mg': P(hand, 'box', 'dark', [0, 0, 0.18], [0.08, 0.12, 0.6]); rod(0.65, 0.05, 'iron', 0.45); P(hand, 'box', 'olive', [-0.09, -0.08, 0.2], [0.12, 0.12, 0.16]); for (const s of [-1, 1]) P(hand, 'cyl', 'dark', [s * 0.07, -0.14, 0.9], [0.022, 0.3, 0.022], [0, 0, s * 0.45]); break;
      case 'pistol': P(hand, 'box', 'dark', [0, 0.01, 0.1], [0.045, 0.07, 0.22]); P(hand, 'box', 'wood', [0, -0.06, 0.02], [0.04, 0.11, 0.06], [0.3, 0, 0]); break;
      case 'tube': rod(1.2, 0.11, 'olive', -0.4); P(hand, 'cone', 'olive', [0, 0, -0.45], [0.18, 0.16, 0.18], [PI / 2, 0, 0]); break;
      case 'grenade': P(hand, 'ball', 'olive', [0, -0.02, 0.05], [0.11, 0.13, 0.11]); P(hand, 'cyl', 'wood', [0, -0.11, 0.05], [0.035, 0.14, 0.035]); break;
      default: break;
    }
  }

  function shield(b, at, look) {
    const P = b.P;
    if (look === 'round' || look === 'hide') {
      P(at, 'cyl', look === 'hide' ? 'leather' : 'wood', [0, 0, 0], [0.66, 0.045, 0.66], [PI / 2, 0, 0]);
      P(at, 'ring', 'bronze', [0, 0, 0.02], [0.64, 0.64, 0.7]); P(at, 'dome', 'bronze', [0, 0, 0.02], [0.2, 0.16, 0.2], [PI / 2, 0, 0]);
      P(at, 'ring', 'cloth', [0, 0, 0.026], [0.42, 0.42, 1.4]);
    } else if (look === 'tower' || look === 'pavise') {
      const h = look === 'pavise' ? 1.25 : 1.05;
      P(at, 'box', 'cloth', [0, -0.06, 0], [0.6, h, 0.06]); P(at, 'box', 'bronze', [0, -0.06, 0.035], [0.07, h * 0.9, 0.02]); P(at, 'dome', 'bronze', [0, -0.06, 0.04], [0.18, 0.14, 0.18], [PI / 2, 0, 0]);
    } else {
      const h = look === 'kite' ? 0.85 : 0.65;
      P(at, 'kite', 'steel', [0, 0, -0.005], [0.62, h, 0.04]); P(at, 'kite', 'cloth', [0, 0.01, 0.02], [0.53, h * 0.86, 0.022]);
      P(at, 'box', 'crest', [0, -0.02, 0.036], [0.06, h * 0.7, 0.012]); P(at, 'box', 'crest', [0, 0.08, 0.036], [0.36, 0.06, 0.012]);
    }
  }

  function headgear(b, head, look, who = 0) {
    const P = b.P, D = b.D;
const face = () => { P(head, 'skull', 'skin', [0, 0.115, 0], [0.235, 0.29, 0.25]); D(head, 'face', 'face' + (1 + who % 4), [0, 0.115, 0.002], [0.232, 0.27, 0.246]); D(head, 'cone', 'skin', [0, 0.115, 0.122], [0.034, 0.07, 0.035], [-0.35, 0, 0]); for (const s of [-1, 1]) D(head, 'ball', 'skin', [s * 0.114, 0.115, -0.01], [0.026, 0.06, 0.045]); };
    const open = !['great', 'iron', 'bascinet', 'plate', 'gas'].includes(look);
    if (open) face();
    switch (look) {
      case 'hair': P(head, 'dome', 'hair', [0, 0.125, -0.014], [0.262, 0.315, 0.285], [-0.3, 0, 0]); P(head, 'ball', 'hair', [0, 0.09, -0.06], [0.25, 0.24, 0.18]); break;
      case 'hood': P(head, 'dome', 'leather', [0, 0.12, -0.025], [0.3, 0.34, 0.31], [-0.4, 0, 0]); break;
      case 'feather': P(head, 'ring', 'leather', [0, 0.19, 0], [0.26, 0.26, 0.5], [PI / 2, 0, 0]); for (let i = -2; i <= 2; i++) P(head, 'limb', i % 2 ? 'red' : 'white', [i * 0.05, 0.33, -0.08], [0.035, 0.2, 0.012], [-0.3, 0, -i * 0.18]); break;
      case 'cap': P(head, 'dome', 'leather', [0, 0.14, 0], [0.28, 0.28, 0.29]); break;
      case 'bronze': P(head, 'dome', 'bronze', [0, 0.15, 0], [0.29, 0.34, 0.3]); P(head, 'box', 'bronze', [0, 0.12, 0.125], [0.03, 0.11, 0.02]); P(head, 'box', 'crest', [0, 0.34, -0.02], [0.035, 0.1, 0.24]); break;
      case 'crest': P(head, 'dome', 'gold', [0, 0.15, 0], [0.29, 0.32, 0.3]); for (let i = 0; i < 7; i++) { const a = -0.7 + i * 0.27; P(head, 'limb', 'crest', [0, 0.2 + Math.cos(a) * 0.19, -Math.sin(a) * 0.2], [0.05, 0.16, 0.07], [-a - 0.4, 0, 0]); } break;
      case 'morion': P(head, 'dome', 'iron', [0, 0.16, -0.005], [0.28, 0.32, 0.3]); P(head, 'ball', 'iron', [0, 0.165, 0], [0.4, 0.035, 0.44]); P(head, 'box', 'iron', [0, 0.31, -0.01], [0.022, 0.08, 0.24]); break;
      case 'iron': P(head, 'helm', 'iron', [0, 0, 0]); P(head, 'box', 'dark', [0, 0.15, 0.15], [0.19, 0.03, 0.03]); break;
      case 'great': P(head, 'cyl', 'steel', [0, 0.11, 0], [0.33, 0.3, 0.33]); P(head, 'dome', 'steel', [0, 0.26, 0], [0.33, 0.1, 0.33]); P(head, 'box', 'dark', [0, 0.15, 0.16], [0.2, 0.025, 0.02]); P(head, 'box', 'gold', [0, 0.09, 0.166], [0.025, 0.2, 0.012]); P(head, 'box', 'crest', [0, 0.34, 0], [0.04, 0.12, 0.2]); break;
      case 'bascinet': case 'plate': P(head, 'helm', 'steel', [0, 0, 0]); P(head, 'cone', 'steel', [0, 0.11, 0.14], [0.17, 0.13, 0.14], [PI / 2, 0, 0]); P(head, 'box', 'dark', [0, 0.17, 0.155], [0.18, 0.022, 0.02]); P(head, 'cone', 'crest', [0, 0.38, -0.02], [0.08, 0.14, 0.08]); break;
      case 'kabuto': P(head, 'dome', 'lacquer', [0, 0.16, 0], [0.31, 0.3, 0.32]); P(head, 'cyl', 'lacquer', [0, 0.13, -0.05], [0.42, 0.04, 0.4]); for (const s of [-1, 1]) P(head, 'blade', 'gold', [s * 0.05, 0.24, 0.12], [0.035, 0.24, 0.01], [0, 0, -s * 0.55]); break;
      case 'shako': P(head, 'cyl', 'dark', [0, 0.29, 0], [0.25, 0.2, 0.25]); P(head, 'box', 'dark', [0, 0.2, 0.13], [0.2, 0.015, 0.09]); P(head, 'gem', 'gold', [0, 0.28, 0.127], [0.07, 0.07, 0.02]); P(head, 'ball', 'crest', [0, 0.42, 0.09], [0.07, 0.1, 0.07]); break;
      case 'steel': P(head, 'dome', 'olive', [0, 0.15, 0], [0.33, 0.3, 0.35]); P(head, 'cyl', 'olive', [0, 0.155, 0], [0.36, 0.018, 0.38]); break;
      case 'gas': P(head, 'ball', 'dark', [0, 0.11, 0], [0.25, 0.28, 0.26]); P(head, 'dome', 'olive', [0, 0.15, 0], [0.33, 0.3, 0.35]); for (const s of [-1, 1]) P(head, 'cyl', 'steel', [s * 0.05, 0.13, 0.13], [0.07, 0.02, 0.07], [PI / 2, 0, 0]); P(head, 'cyl', 'olive', [0, 0.04, 0.15], [0.09, 0.09, 0.09], [PI / 2, 0, 0]); break;
      default: break;
    }
  }

  /* 背負い物・腰の装備 */
  function kit(b, chest, hips, look) {
    const P = b.P;
    switch (look) {
      case 'quiver': P(chest, 'cyl', 'leather', [-0.1, 0.16, -0.27], [0.13, 0.55, 0.13], [0, 0, 0.45]); for (let i = 0; i < 4; i++) P(chest, 'gem', 'white', [-0.2 - i * 0.025, 0.46 + (i % 2) * 0.04, -0.27], [0.05, 0.09, 0.05]); break;
      case 'pouch': P(hips, 'ball', 'leather', [0.23, -0.03, 0.06], [0.14, 0.17, 0.13]); P(hips, 'ball', 'leather', [-0.23, -0.03, 0.02], [0.11, 0.13, 0.1]); break;
      case 'flag': P(chest, 'cyl', 'wood', [0, 0.75, -0.26], [0.035, 2.0, 0.035]); P(chest, 'box', 'cloth', [0.3, 1.5, -0.26], [0.56, 0.42, 0.015]); P(chest, 'box', 'crest', [0.3, 1.5, -0.26], [0.34, 0.08, 0.025]); P(chest, 'gem', 'gold', [0, 1.8, -0.26], [0.1, 0.14, 0.1]); break;
      case 'drum': P(hips, 'cyl', 'cloth', [0, 0.04, 0.34], [0.42, 0.3, 0.42]); P(hips, 'cyl', 'canvas', [0, 0.2, 0.34], [0.4, 0.02, 0.4]); P(hips, 'ring', 'gold', [0, 0.18, 0.34], [0.43, 0.43, 0.3], [PI / 2, 0, 0]); break;
      case 'radio': P(chest, 'box', 'olive', [0, 0.14, -0.29], [0.34, 0.42, 0.18]); P(chest, 'cyl', 'dark', [0.13, 0.65, -0.29], [0.012, 0.7, 0.012]); break;
      case 'medkit': P(chest, 'box', 'white', [0, 0.1, -0.28], [0.32, 0.3, 0.14]); P(chest, 'cyl', 'cloth', [0, 0.1, -0.352], [0.17, 0.014, 0.17], [PI / 2, 0, 0]); P(chest, 'box', 'leather', [0, 0.26, -0.28], [0.1, 0.03, 0.04]); break;
      case 'box': P(chest, 'box', 'wood', [0, 0.12, -0.3], [0.38, 0.3, 0.2]); P(chest, 'box', 'iron', [0, 0.12, -0.3], [0.4, 0.05, 0.22]); break;
      case 'pack': P(chest, 'box', 'canvas', [0, 0.1, -0.29], [0.36, 0.38, 0.19]); P(chest, 'limb', 'leather', [0, 0.34, -0.29], [0.14, 0.42, 0.14], [0, 0, PI / 2]); break;
      case 'tools': P(chest, 'cyl', 'wood', [0.06, 0.12, -0.27], [0.04, 0.8, 0.04], [0, 0, -0.5]); P(chest, 'box', 'iron', [0.25, 0.46, -0.27], [0.2, 0.09, 0.05], [0, 0, -0.5]); P(chest, 'cyl', 'wood', [-0.06, 0.12, -0.3], [0.04, 0.8, 0.04], [0, 0, 0.5]); P(chest, 'blade', 'iron', [-0.24, 0.42, -0.3], [0.14, 0.2, 0.012], [0, 0, 0.5]); break;
      case 'horn': P(hips, 'cone', 'bone', [0.26, 0.02, 0], [0.12, 0.42, 0.12], [1.2, 0, 0.3]); break;
      case 'scope': P(chest, 'cyl', 'dark', [-0.05, 0.1, 0.23], [0.075, 0.13, 0.075], [PI / 2, 0, 0]); P(chest, 'cyl', 'dark', [0.05, 0.1, 0.23], [0.075, 0.13, 0.075], [PI / 2, 0, 0]); break;
      case 'ladder': for (const s of [-0.2, 0.2]) P(chest, 'box', 'wood', [s, 0.3, -0.32], [0.05, 2.0, 0.05]); for (let i = 0; i < 7; i++) P(chest, 'box', 'wood', [0, -0.55 + i * 0.28, -0.32], [0.42, 0.04, 0.04]); break;
      case 'tent': P(chest, 'limb', 'canvas', [0, 0.36, -0.28], [0.18, 0.56, 0.18], [0, 0, PI / 2]); break;
      default: break;
    }
  }

  /* 背中には大きい物を1つだけ。腰と胸の小物は重ねて持てる */
  const SMALL = { pouch: 1, scope: 1, horn: 1 };
  const pickLooks = (l) => { const big = l.find((k) => k && k !== 'none' && !SMALL[k]); return [big, ...l.filter((k) => SMALL[k])].filter(Boolean); };

  /* ---------- 人 ---------- */
  function human(b, parent, f, o) {
    const P = b.P, D = b.D, J = b.joint;
    const look = f.body ? f.body.look : 'none';
    const [bm, lm] = BODY[look] || BODY.none;
    const body = J(parent, 0, 0, 0);
    const hips = J(body, 0, 0.98, 0), waist = J(hips, 0, 0.08, 0), chest = J(waist, 0, 0.16, 0);
    const neck = J(chest, 0, 0.4, 0), head = J(neck, 0, 0.02, 0);
    P(hips, 'hips', bm === 'skin' ? 'leather' : bm);
    P(hips, 'skirt', 'cloth', null, [1, 1, 0.82]);
    P(waist, 'waist', bm); P(chest, 'torso', bm); P(neck, 'cyl', 'skin', [0, 0.02, 0], [0.16, 0.09, 0.16]);
    if (bm !== 'cloth') P(chest, 'kite', 'cloth', [0, 0.18, 0.2], [0.17, 0.22, 0.012], [-0.06, 0, 0]); // 胸の印に軍の色
    if (bm !== 'cloth' && look !== 'none') for (const x of [-1, 1]) P(chest, 'ball', 'cloth', [x * 0.21, 0.31, 0], [0.16, 0.09, 0.2], [0, 0, -x * 0.4]); // 肩の布
    if (look === 'scale' || look === 'yoroi' || look === 'bone') for (let i = 0; i < 4; i++) P(chest, 'box', look === 'bone' ? 'bone' : look === 'yoroi' ? 'cloth' : 'bronze', [0, -0.02 + i * 0.075, 0], [0.5, 0.018, 0.4]);
    if (look === 'plate') { P(chest, 'box', 'gold', [0, 0.16, 0.2], [0.02, 0.24, 0.02]); P(waist, 'ring', 'gold', [0, 0.01, 0], [0.4, 0.31, 0.4], [PI / 2, 0, 0]); }
    if (look === 'vest') { P(chest, 'torso', 'olive', [0, -0.012, 0], [1.08, 0.95, 1.12]); P(waist, 'waist', 'olive', [0, 0.03, 0], [1.09, 0.9, 1.12]); for (const x of [-1, 0, 1]) D(waist, 'box', 'canvas', [x * 0.115, 0.07, 0.19 - Math.abs(x) * 0.03], [0.095, 0.12, 0.05], [0, x * 0.45, 0]); }
    /* 帯とえり、服ごとの細工 */
    D(hips, 'cyl', 'leather', [0, 0.075, 0], [0.425, 0.05, 0.34]); D(hips, 'box', look === 'coat' || look === 'camo' ? 'iron' : 'bronze', [0, 0.075, 0.172], [0.07, 0.055, 0.02]);
    if (bm === 'steel' || look === 'mail') D(chest, 'collar', bm, [0, 0.34, 0], [1.1, 1, 1.05]); else if (bm !== 'skin') D(chest, 'collar', bm === 'cloth' ? 'cloth' : 'leather', [0, 0.35, 0]);
    if (bm === 'skin') { for (const x of [-1, 1]) D(chest, 'ball', 'skin', [x * 0.095, 0.2, 0.125], [0.2, 0.17, 0.12]); D(chest, 'box', 'leather', [0, 0.16, 0], [0.05, 0.56, 0.42], [0, 0, 0.75]); }
    if (['leather', 'bronze', 'scale'].includes(look)) for (let i = 0; i < 9; i++) { const t = (i - 4) * 0.36; D(hips, 'box', 'leather', [Math.sin(t) * 0.235, -0.11, Math.cos(t) * 0.2], [0.062, 0.24, 0.02], [0, t, 0]); }
    if (look === 'plate') for (const x of [-1, 1]) { D(hips, 'kite', 'steel', [x * 0.12, -0.1, 0.165], [0.2, 0.22, 0.02], [-0.18, x * 0.25, 0]); D(chest, 'box', 'gold', [x * 0.13, 0.3, 0.12], [0.1, 0.012, 0.02], [0, x * 0.5, -x * 0.35]); }
    if (look === 'mail') D(hips, 'skirt', 'mail', [0, 0.02, 0], [1.03, 1.15, 0.86]);
    if (look === 'coat' || look === 'camo') { for (let i = 0; i < 4; i++) D(chest, 'ball', 'gold', [0.05, 0.29 - i * 0.085, 0.208 - Math.abs(i - 1.5) * 0.008], [0.024, 0.024, 0.016]); D(chest, 'box', 'leather', [0, 0.14, 0], [0.045, 0.56, 0.43], [0, 0, -0.75]); }
    if (look === 'bronze') { for (const x of [-1, 1]) D(chest, 'ball', 'bronze', [x * 0.1, 0.2, 0.14], [0.2, 0.17, 0.12]); }
    if (look === 'fur') P(chest, 'ring', 'fur', [0, 0.31, 0], [0.42, 0.34, 1.6], [PI / 2, 0, 0]);
    headgear(b, head, f.head ? f.head.look : 'hair', f.i || 0);
    const limbArmor = f.limb ? (f.limb.look === 'glove' ? 'leather' : f.limb.J > 100 ? 'steel' : 'bronze') : null;
    const arm = (x) => {
      const clav = J(chest, x * 0.2, 0.29, 0);
      const upper = J(clav, x * 0.11, 0, 0); upper.rotation.order = 'YXZ';
      const fore = J(upper, 0, -0.29, 0), hand = J(fore, 0, -0.28, 0);
      if (bm === 'steel' || bm === 'bronze' || look === 'yoroi' || look === 'scale') P(clav, 'dome', bm, [x * 0.12, -0.01, 0], [0.27, 0.22, 0.27], [0, 0, -x * 0.5]);
      P(upper, 'upper', lm, null, [0.145, 0.3, 0.15]); P(fore, 'fore', lm, null, [0.12, 0.27, 0.125]);
      if (!['steel', 'bronze'].includes(bm) && look !== 'yoroi' && look !== 'scale') D(clav, 'ball', lm, [x * 0.1, -0.005, 0], [0.17, 0.16, 0.17]);
      if (limbArmor) P(fore, 'fore', limbArmor, [0, -0.03, 0], [0.145, 0.2, 0.15]); else if (lm === 'skin') D(fore, 'cyl', 'leather', [0, -0.2, 0], [0.09, 0.07, 0.09]); else if (lm === 'cloth') D(fore, 'cyl', 'dark', [0, -0.235, 0], [0.098, 0.04, 0.1]);
      if (look === 'plate') D(fore, 'ball', 'steel', [0, 0.005, -0.015], [0.15, 0.13, 0.16]);
      const hm = limbArmor && limbArmor !== 'leather' && look === 'plate' ? 'steel' : limbArmor === 'leather' || look === 'coat' && x > 0 ? 'leather' : 'skin'; // 握った手：甲・指・親指
      if (!(x > 0 && f.shield)) { P(hand, 'ball', hm, [0, -0.045, 0], [0.085, 0.105, 0.07]); D(hand, 'limb', hm, [0, -0.082, 0.022], [0.042, 0.055, 0.042], [0, 0, PI / 2]); D(hand, 'limb', hm, [-x * 0.032, -0.045, 0.034], [0.03, 0.045, 0.03], [0.9, 0, x * 0.4]); } // 盾を持つ手は盾の裏に隠れる
      return { clav, upper, fore, hand };
    };
    const R = arm(-1), L = arm(1);
    const legs = [-0.13, 0.13].map((x) => {
      const thigh = J(hips, x, -0.04, 0); thigh.rotation.order = 'ZXY';
      const shin = J(thigh, 0, -0.44, 0), foot = J(shin, 0, -0.43, 0);
      P(thigh, 'thigh', lm, null, [0.205, 0.44, 0.21]); P(shin, 'calf', look === 'coat' || look === 'camo' ? 'leather' : lm, null, [0.155, 0.4, 0.165]);
      if (look === 'plate') D(shin, 'ball', 'steel', [0, 0.01, 0.03], [0.17, 0.16, 0.17]); if (lm === 'skin') D(shin, 'cyl', 'leather', [0, -0.33, 0], [0.115, 0.1, 0.12]);
      if (limbArmor && limbArmor !== 'leather') P(shin, 'calf', limbArmor, [0, -0.04, 0.008], [0.18, 0.3, 0.185]);
      P(foot, 'boot', look === 'none' || look === 'fur' ? 'fur' : look === 'plate' ? 'steel' : 'leather', [0, -0.02, 0.06], [0.125, 0.2, 0.29]); D(foot, 'box', 'dark', [0, -0.078, 0.06], [0.11, 0.02, 0.25]);
      return { thigh, shin, foot };
    });
    const shape = o.weapon;
    const leftHeld = shape === 'bow' || shape === 'longbow';
    let held = null, blade = null;
    if (leftHeld) {
      held = J(L.hand, 0, -0.06, 0);
      const h = shape === 'longbow' ? 1.6 : 1.1;
      P(held, 'arc', 'wood', [0, 0, -h * 0.33], [h, h, 1.6], [0, -PI / 2, 0]).rotation.set(0, -PI / 2, -PI * 0.4);
      P(held, 'cyl', 'white', [0, 0, -h * 0.18], [0.008, h * 0.92, 0.008]);
    } else { held = J(R.hand, 0, -0.06, 0.02); held.rotation.x = 0.35; weapon(b, held, shape); blade = held; }
    let sh = null;
    if (f.shield) { sh = J(L.fore, 0.02, -0.2, 0.185); shield(b, sh, f.shield.look); }
    for (const k of new Set([].concat(o.kit || []))) kit(b, chest, hips, k);
    let cape = null;
    if (o.cape) { cape = J(chest, 0, 0.37, -0.23); P(cape, 'cape', 'cloth'); }
    return { body, hips, waist, chest, neck, head, R, L, legs, shield: sh, cape, held, blade };
  }

  /* ---------- 動き ---------- */
  const REST = { sx: -0.35, sy: 0, sz: -0.22, se: -0.85, wr: 0.15, lx: -0.55, ly: 0.1, lz: 0.22, le: -0.95, tw: 0, lean: 0.03, cr: 0, shield: 0 };
  const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const blend = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const o = {}; for (const k in REST) o[k] = mix(a[k] ?? REST[k], b[k] ?? REST[k], t * t * (3 - 2 * t)); return o; };
  const AIM = { sx: -1.25, sy: 0.35, sz: -0.15, se: -0.35, wr: 0.9, lx: -1.45, ly: -0.45, lz: 0.1, le: -0.35, tw: -0.25, lean: 0.06 };
  const DRAW = { sx: -1.5, sy: -0.6, sz: -0.5, se: -2.1, lx: -1.55, ly: 0.05, lz: 0.05, le: -0.05, tw: -0.55 };

  function pose(f) {
    const shape = f.shot ? f.shot.shape : null;
    const a = f.atk && f.atk[f.state];
    if (a) {
      const heavy = f.state === 'heavy', thrust = f.melee.type === 'thrust';
      const up = thrust ? { sx: 0.35, sy: 0, sz: -0.25, se: -1.9, wr: 1.3, tw: -0.5, lean: -0.05 } : heavy ? { sx: -2.95, sy: -0.15, sz: -0.3, se: -0.7, wr: -0.5, tw: -0.35, lean: -0.2 } : { sx: -1.5, sy: -1.35, sz: -0.2, se: -0.55, wr: 0, tw: -0.65 };
      const end = thrust ? { sx: -1.45, sy: 0.15, sz: -0.05, se: -0.1, wr: 1.15, tw: 0.45, lean: heavy ? 0.4 : 0.22, cr: heavy ? 0.14 : 0.05 } : heavy ? { sx: -0.6, sy: 0.15, sz: -0.1, se: -0.15, wr: 0.45, tw: 0.3, lean: 0.45, cr: 0.16 } : { sx: -1.35, sy: 0.85, sz: -0.1, se: -0.15, wr: 0.15, tw: 0.6, lean: 0.16, cr: 0.05 };
      if (f.t < a.wind) return blend(REST, up, f.t / (a.wind * 0.8));
      if (f.t < a.wind + a.act) return blend(up, end, (f.t - a.wind) / a.act);
      return blend(end, REST, (f.t - a.wind - a.act) / a.rec);
    }
    if (f.state === 'guard') return blend(REST, { lx: -1.25, ly: -0.55, lz: 0.1, le: -0.9, sx: -0.2, se: -1.2, tw: -0.12, lean: 0.12, cr: 0.12, shield: 1 }, 1);
    if (f.state === 'dodge') return blend(REST, { lean: 0.55, cr: 0.32, sx: 0.5, lx: -0.2 }, Math.sin((f.t / 0.42) * PI));
    if (f.state === 'hit') return blend(REST, { lean: -0.38, sx: 0.25, sz: -0.6, lx: 0, lz: 0.65, tw: 0.25 }, 1 - f.t / 0.34);
    if (f.state === 'stun') return blend(REST, { lean: 0.3, sx: 0.1, se: -0.2, lx: -0.1, le: -0.2, cr: 0.14, tw: Math.sin(f.t * 9) * 0.2 }, 1);
    if (f.state === 'dead') return blend(REST, { sx: -0.4, sz: -1, lz: 1, se: -0.2 }, f.t / 0.8);
    if (shape) {
      const bow = shape === 'bow' || shape === 'longbow';
      if (shape === 'javelin' || shape === 'grenade' || shape === 'sling' || shape === 'axe') {
        const cock = { sx: -2.6, sz: -0.4, se: -1.3, wr: shape === 'javelin' ? 1.4 : 0, tw: -0.6, lean: -0.15 };
        if (f.state === 'shoot') return blend(cock, { sx: -0.8, se: -0.2, tw: 0.5, lean: 0.3 }, f.t / 0.2);
        return f.cd < 0.7 && f.target >= 0 ? blend(REST, cock, 1 - f.cd / 0.7) : REST;
      }
      const up = bow ? DRAW : AIM;
      if (f.state === 'shoot') return blend(up, { ...up, sx: up.sx - 0.2, lean: -0.08 }, Math.sin((f.t / 0.35) * PI));
      if (f.moving > 0.2) return blend(REST, { sx: -0.6, se: -1.1, lx: -0.9, ly: -0.5, le: -0.8 }, 1);
      return f.cd < 1.5 ? blend(REST, up, 1) : blend(REST, { sx: -0.55, se: -1.3, lx: -0.9, ly: -0.6, le: -1.1, lean: 0.12 }, 1); // 装填中
    }
    return REST;
  }

  const L1 = 0.44, L2 = 0.43;
  function legIK(dz, dy) {
    const d = Math.max(0.25, Math.min(L1 + L2 - 0.001, Math.hypot(dz, dy)));
    const cos = (v) => Math.acos(Math.max(-1, Math.min(1, v)));
    return [-Math.atan2(dz, -dy) - cos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), PI - cos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))];
  }

  /* 人の姿勢を当てはめる。seat: 'ride' なら脚を開いて座る */
  function animateHuman(h, f, m, dt, time, seat) {
    const p = pose(f), k = m.snap ? 1 : 1 - Math.exp(-dt * (f.atk && f.atk[f.state] ? 45 : 14));
    const cur = m.cur;
    for (const key in cur) cur[key] += (p[key] - cur[key]) * k;
    const sw = Math.sin(m.walk) * m.amount * m.dirZ * (seat ? 0 : 1);
    h.R.upper.rotation.set(cur.sx - sw * 0.14, cur.sy, cur.sz); h.R.fore.rotation.x = cur.se; h.R.hand.rotation.x = cur.wr;
    h.L.upper.rotation.set(cur.lx + sw * 0.1, cur.ly, cur.lz); h.L.fore.rotation.x = cur.le; h.L.hand.rotation.x = -0.15;
    h.R.clav.rotation.z = -Math.max(0, -cur.sx - 1) * 0.22; h.L.clav.rotation.z = Math.max(0, -cur.lx - 1) * 0.3;
    if (h.shield) h.shield.rotation.set(-(cur.lx + cur.le) * 0.85 - cur.lean, -cur.ly * 0.7 - 0.15 * (1 - cur.shield), -cur.lz);
    h.hips.rotation.y = cur.tw * 0.15; h.waist.rotation.set(cur.lean * 0.45, cur.tw * 0.35, 0); h.chest.rotation.set(cur.lean * 0.55, cur.tw * 0.5, 0);
    h.neck.rotation.set(-cur.lean * 0.3, -cur.tw * 0.5, 0); h.head.rotation.set(-cur.lean * 0.25, -cur.tw * 0.4, 0);
    h.hips.position.y = 0.98 - (seat ? 0 : cur.cr) - Math.abs(Math.sin(m.walk)) * 0.025 * m.amount + Math.sin(time * 2 + f.i) * 0.005;
    h.legs.forEach((leg, i) => {
      const side = i ? 1 : -1;
      if (seat) { leg.thigh.rotation.set(-1.25, 0, side * 0.55); leg.shin.rotation.x = 1.35; leg.foot.rotation.set(-0.1, 0, -side * 0.55); return; }
      const t = ((m.walk / (PI * 2) + i * 0.5) % 1 + 1) % 1;
      const along = t < 0.5 ? 1 - t * 4 : -1 + (t - 0.5) * 4, lift = t < 0.5 ? 0 : Math.sin((t - 0.5) * PI * 2);
      const fz = (i ? 0.15 : -0.15) * (1 - m.amount) + along * 0.3 * m.amount * m.dirZ, fx = side * 0.02 + along * 0.18 * m.amount * m.dirX;
      const fy = 0.085 + lift * 0.14 * m.amount - (h.hips.position.y - 0.04);
      const [thigh, knee] = legIK(fz, fy), spread = Math.atan2(fx, -fy);
      leg.thigh.rotation.set(thigh, -h.hips.rotation.y, spread); leg.shin.rotation.x = knee;
      leg.foot.rotation.set(-(thigh + knee) - lift * 0.35 * m.amount, 0, -spread);
    });
    if (h.cape) h.cape.rotation.x = (seat ? 0.5 : 0.08) + m.amount * 0.5 + Math.sin(time * (3 + m.amount * 5) + f.i) * 0.04;
  }

  /* ---------- 馬・象 ---------- */
  function beast(b, parent, f, type) {
    const P = b.P, J = b.joint;
    const ele = type === 'elephant';
    const coat = ele ? 'elephant' : f.i % 3 ? 'horse' : 'horse2';
    const s = ele ? 2.1 : 1, body = J(parent, 0, 0, 0);
    const trunk = J(body, 0, 1.05 * s, 0);
    if (ele) P(trunk, 'limb', coat, [0, 0, 0], [0.62 * s, 0.8 * s, 0.68 * s], [PI / 2, 0, 0]); else P(trunk, 'barrel', coat, [0, 0, 0], [0.6, 0.66, 1.42]);
    if (f.barding) { const m = f.barding.J > 80 ? 'steel' : 'leather'; if (ele) P(trunk, 'box', m, [0, 0.05 * s, 0], [0.68 * s, 0.5 * s, 1.0 * s]); else { P(trunk, 'barrel', m, [0, 0.03, 0.04], [0.65, 0.68, 1.4]); P(trunk, 'drape', 'cloth', [0, -0.02, 0], [0.72, 0.78, 1.16]); } }
    else if (ele) P(trunk, 'box', 'cloth', [0, 0.14 * s, 0], [0.66 * s, 0.34 * s, 0.6 * s]); else P(trunk, 'drape', 'cloth', [0, 0.01, -0.02], [0.63, 0.7, 0.62]);
    if (!ele) { P(trunk, 'boot', 'leather', [0, 0.36, -0.03], [0.32, 0.16, 0.5]); b.D(trunk, 'cyl', 'leather', [0, 0, 0.04], [0.625, 0.07, 0.69], [PI / 2, 0, 0]); for (const x of [-1, 1]) b.D(trunk, 'cyl', 'leather', [x * 0.33, 0.06, 0.04], [0.02, 0.5, 0.03]); }
    const neck = J(trunk, 0, 0.12 * s, 0.6 * s), head = J(neck, 0, ele ? 0.3 : 0.48, ele ? 0.4 : 0.22);
    if (ele) {
      P(head, 'ball', coat, [0, 0, 0], [1.0, 1.1, 0.95]);
      for (const x of [-1, 1]) { P(head, 'ball', coat, [x * 0.62, 0, -0.1], [0.12, 1.1, 0.85], [0, x * 0.5, 0]); P(head, 'cone', 'ivory', [x * 0.26, -0.45, 0.55], [0.13, 0.9, 0.13], [2.2, 0, 0]); }
    } else {
      P(neck, 'neck', coat, [0, -0.06, -0.1], [0.34, 0.66, 0.52], [0.5, 0, 0]);
      P(head, 'muzzle', coat, [0, 0.06, -0.02], [0.21, 0.48, 0.27], [PI / 2 + 0.62, 0, 0]);
      for (const x of [-1, 1]) { P(head, 'cone', coat, [x * 0.065, 0.2, -0.04], [0.06, 0.15, 0.05], [-0.1, 0, -x * 0.15]); b.D(head, 'ball', 'dark', [x * 0.092, 0.05, 0.09], [0.025, 0.04, 0.045]); b.D(head, 'ball', 'dark', [x * 0.04, -0.2, 0.36], [0.03, 0.03, 0.03]); }
      for (let i = 0; i < 5; i++) b.D(neck, 'limb', 'hair', [0, 0.1 + i * 0.1, -0.24 + i * 0.075], [0.05, 0.14, 0.13], [0.5, 0, 0]); b.D(head, 'limb', 'hair', [0, 0.14, 0.05], [0.05, 0.13, 0.05], [0.9, 0, 0]);
      b.D(head, 'cyl', 'leather', [0, -0.1, 0.24], [0.165, 0.025, 0.2], [0.62, 0, 0]); b.D(head, 'cyl', 'leather', [0, 0.02, 0.06], [0.215, 0.025, 0.28], [0.62, 0, 0]);
      if (f.barding) P(head, 'muzzle', f.barding.J > 80 ? 'steel' : 'leather', [0, 0.075, 0.0], [0.2, 0.36, 0.25], [PI / 2 + 0.62, 0, 0]);
    }
    const parts = [];
    let joint = null;
    if (ele) { joint = J(head, 0, -0.45, 0.45); let at = joint; for (let i = 0; i < 4; i++) { P(at, 'limb', coat, [0, -0.19, 0], [0.34 - i * 0.055, 0.26, 0.34 - i * 0.055]); parts.push(at); at = J(at, 0, -0.34, 0); } }
    const tail = J(trunk, 0, 0.14 * s, -0.66 * s);
    P(tail, 'limb', ele ? coat : 'hair', [0, -0.28 * s, -0.05], [0.09 * s, 0.34 * s, 0.09 * s]);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => {
      const hip = J(trunk, x * 0.2 * s, -0.15 * s, z * 0.46 * s), knee = J(hip, 0, -0.45 * s, 0);
      if (ele) { P(hip, 'limb', coat, [0, -0.22 * s, 0], [0.17 * s, 0.3 * s, 0.2 * s]); P(knee, 'limb', coat, [0, -0.2 * s, 0], [0.11 * s * 1.5, 0.29 * s, 0.11 * s * 1.5]); } else { P(hip, 'leg', coat, [0, 0.02, 0], [0.2, 0.5, z < 0 ? 0.34 : 0.26]); P(knee, 'cannon', coat, [0, 0, 0], [0.12, 0.4, 0.13]); }
      P(knee, 'cyl', ele ? coat : 'dark', [0, -0.42 * s, 0.01], [0.14 * s, 0.08 * s, 0.15 * s]);
      return { hip, knee };
    });
    let seatY = 1.36 - 0.98, howdah = null;
    if (ele) {
      howdah = J(trunk, 0, 0.66, -0.1);
      P(howdah, 'box', 'wood', [0, 0, 0], [1.1, 0.12, 1.1]);
      for (const [x, z, w, d] of [[0.55, 0, 0.08, 1.1], [-0.55, 0, 0.08, 1.1], [0, 0.55, 1.1, 0.08], [0, -0.55, 1.1, 0.08]]) P(howdah, 'box', 'cloth', [x, 0.3, z], [w, 0.5, d]);
      seatY = 2.95 - 0.98;
    }
    return { body, trunk, neck, tail, legs, parts, seatY, type };
  }
  function animateBeast(a, f, m, time) {
    const speed = a.type === 'elephant' ? 0.45 : 0.7;
    a.legs.forEach((leg, i) => {
      const ph = m.walk * speed + [0, PI, PI * 0.6, PI * 1.6][i];
      leg.hip.rotation.x = Math.sin(ph) * 0.55 * m.amount;
      leg.knee.rotation.x = (i < 2 ? 1 : -1) * Math.max(0, Math.cos(ph)) * 0.7 * m.amount;
    });
    a.trunk.position.y = (a.type === 'elephant' ? 2.1 * 1.05 : 1.05) + Math.abs(Math.sin(m.walk * speed)) * 0.07 * m.amount;
    a.neck.rotation.x = Math.sin(m.walk * speed) * 0.12 * m.amount + Math.sin(time * 1.3 + f.i) * 0.03;
    a.tail.rotation.x = -0.25 - m.amount * 0.5 + Math.sin(time * 2 + f.i) * 0.1;
    a.parts.forEach((p, i) => { p.rotation.x = Math.sin(time * 1.6 + i * 0.9 + f.i) * 0.14 + (i === 0 ? -0.1 : 0.12); });
  }

  /* ---------- 車両・兵器 ---------- */
  function machine(b, parent, f) {
    const P = b.P, J = b.joint, v = f.veh;
    const body = J(parent, 0, 0, 0), wheels = [], arms = {};
    const wheel = (x, y, z, r, w, mat) => {
      const g = J(body, x, y, z);
      P(g, 'cyl', mat || 'rubber', [0, 0, 0], [r * 2, w, r * 2], [0, 0, PI / 2]);
      P(g, 'box', 'iron', [0, 0, 0], [w * 1.15, r * 1.5, r * 0.22]); P(g, 'box', 'iron', [0, 0, 0], [w * 1.15, r * 0.22, r * 1.5]);
      wheels.push({ g, r }); return g;
    };
    const turretAt = (y, z) => J(body, 0, y, z);
    const gun = (at, len, r, z, mat) => { P(at, 'cyl', mat || 'olive', [0, 0, z + len / 2], [r, len, r], [PI / 2, 0, 0]); P(at, 'cyl', 'iron', [0, 0, z + len], [r * 1.5, r * 1.6, r * 1.5], [PI / 2, 0, 0]); };
    const flag = (x, y, z) => { P(body, 'cyl', 'wood', [x, y, z], [0.04, 1.2, 0.04]); P(body, 'box', 'cloth', [x + 0.22, y + 0.42, z], [0.42, 0.3, 0.015]); P(body, 'box', 'crest', [x + 0.22, y + 0.42, z], [0.26, 0.06, 0.025]); };
    let turret = null;
    const tracked = { tankette: [2.4, 1.6, 0.55, 0.9, 0.8], ltank: [3.4, 2.1, 0.7, 1.3, 1.6], mtank: [4.3, 2.6, 0.8, 1.7, 2.4], htank: [5, 3.1, 0.9, 2.0, 3.0], shtank: [6.4, 3.6, 1.1, 2.5, 3.6], td: [4.3, 2.6, 0.8, 0, 3.0], assault: [4.2, 2.6, 0.75, 0, 1.8], spg: [4.3, 2.6, 0.75, 0, 3.2], spaa: [3.8, 2.3, 0.7, 1.5, 1.6] };
    if (tracked[v]) {
      const [L, W, H, tw, gl] = tracked[v], paint = f.i % 2 ? 'olive' : 'grey';
      for (const s of [-1, 1]) {
        P(body, 'limb', 'dark', [s * (W / 2 - 0.22), 0.38, 0], [0.42, L * 0.62, 0.66], [PI / 2, 0, 0]);
        for (let i = 0; i < 5; i++) wheel(s * (W / 2), 0.34, -L * 0.36 + i * L * 0.18, 0.27, 0.12, 'iron');
        P(body, 'box', paint, [s * (W / 2 - 0.2), 0.76, 0], [0.55, 0.08, L * 0.98]);
      }
      P(body, 'box', paint, [0, 0.55 + H / 2, -0.1], [W * 0.72, H, L * 0.86]);
      P(body, 'box', paint, [0, 0.55 + H * 0.5, L * 0.4], [W * 0.72, H * 0.7, L * 0.22], [0.55, 0, 0]);
      P(body, 'box', 'cloth', [0, 0.57 + H, -L * 0.34], [W * 0.5, 0.04, 0.5]);
      for (const s of [-0.25, 0.25]) P(body, 'cyl', 'dark', [s * W, 0.8, -L * 0.5], [0.18, 0.4, 0.18], [PI / 2, 0, 0]);
      if (tw) {
        turret = turretAt(0.55 + H, 0.1);
        P(turret, v === 'spaa' ? 'box' : 'cyl', paint, [0, 0.28, 0], [tw, 0.55, v === 'spaa' ? tw * 0.7 : tw]);
        P(turret, 'dome', paint, [0, 0.55, 0], [tw * 0.45, 0.25, tw * 0.45]);
        if (v === 'spaa') for (const x of [-0.25, 0.25]) { const g = J(turret, x, 0.55, 0.2); g.rotation.x = -0.7; gun(g, gl, 0.08, 0, 'iron'); }
        else gun(J(turret, 0, 0.3, 0), gl, tw * 0.09 + 0.02, tw * 0.45, paint);
      } else {
        turret = turretAt(0.55 + H, -0.1);
        P(turret, 'box', paint, [0, 0.28, -0.2], [W * 0.66, 0.6, L * 0.42]);
        const g = J(turret, 0, 0.3, 0); if (v === 'spg') g.rotation.x = -0.35; gun(g, gl, 0.2, 0.2, paint);
      }
      if (f.coax) P(turret, 'cyl', 'dark', [0.3, 0.3, (tw || 1.4) * 0.7], [0.05, 0.6, 0.05], [PI / 2, 0, 0]);
      flag(-W * 0.3, 1.6 + H, -L * 0.3);
      return { body, wheels, turret, arms, fixed: !tw };
    }
    if (v === 'car' || v === 'truck' || v === 'armcar' || v === 'apc') {
      const L = v === 'truck' ? 4.6 : v === 'car' ? 3 : 4.2, W = v === 'car' ? 1.6 : 2, p = v === 'car' || v === 'truck' ? 'olive' : 'grey';
      for (const s of [-1, 1]) for (const z of v === 'car' ? [-0.95, 0.95] : [-L * 0.34, -L * 0.1, L * 0.33]) wheel(s * W / 2, 0.44, z, 0.44, 0.28);
      P(body, 'box', p, [0, 0.72, 0], [W * 0.9, 0.35, L]);
      if (v === 'truck') { P(body, 'box', p, [0, 1.45, L * 0.3], [W, 1.1, 1.2]); P(body, 'box', 'dark', [0, 1.65, L * 0.3 + 0.61], [W * 0.8, 0.45, 0.02]); P(body, 'limb', 'canvas', [0, 1.6, -L * 0.17], [W * 1.02, L * 0.33, 1.35], [PI / 2, 0, 0]); }
      else if (v === 'car') { P(body, 'box', p, [0, 1.05, 0.95], [W * 0.8, 0.35, 1.0]); P(body, 'box', 'dark', [0, 1.4, 0.45], [W * 0.82, 0.5, 0.05], [-0.2, 0, 0]); P(body, 'box', p, [0, 1.0, -0.8], [W, 0.4, 1.1]); }
      else { P(body, 'box', p, [0, 1.25, -0.2], [W, 0.75, L * 0.78]); P(body, 'box', p, [0, 1.1, L * 0.42], [W, 0.6, 0.8], [0.6, 0, 0]); }
      turret = turretAt(v === 'armcar' ? 1.65 : v === 'apc' ? 1.65 : v === 'car' ? 1.35 : 2.0, v === 'truck' ? L * 0.3 : -0.3);
      if (v === 'armcar') { P(turret, 'cyl', p, [0, 0.22, 0], [1.2, 0.45, 1.2]); gun(J(turret, 0, 0.25, 0), 1.3, 0.09, 0.5, 'iron'); }
      else if (v !== 'truck') { P(turret, 'box', 'iron', [0, 0.15, 0.2], [0.5, 0.35, 0.05]); gun(J(turret, 0, 0.22, 0), 0.8, 0.07, 0.1, 'iron'); }
      P(body, 'box', 'cloth', [0, 0.93, -L * 0.46], [W * 0.92, 0.12, 0.3]);
      flag(-W * 0.4, v === 'truck' ? 2.6 : 2.0, -L * 0.4);
      return { body, wheels, turret, arms };
    }
    if (v === 'moto') {
      for (const z of [-0.65, 0.65]) wheel(0, 0.36, z, 0.36, 0.13);
      P(body, 'box', 'olive', [0, 0.62, 0], [0.24, 0.26, 0.9]); P(body, 'ball', 'olive', [0, 0.82, 0.18], [0.3, 0.24, 0.45]); P(body, 'cyl', 'iron', [0, 0.78, 0.6], [0.05, 0.75, 0.05], [-0.4, 0, 0]); P(body, 'cyl', 'iron', [0, 1.14, 0.48], [0.04, 0.7, 0.04], [0, 0, PI / 2]);
      return { body, wheels, turret: null, arms };
    }
    if (v === 'train') {
      for (let c = 0; c < 2; c++) {
        const z = 2.3 - c * 4.8;
        P(body, 'box', 'grey', [0, 1.35, z], [2.2, 1.6, 4.4]); P(body, 'box', 'iron', [0, 0.55, z], [1.8, 0.3, 4.4]); P(body, 'box', 'cloth', [0, 2.18, z], [1.2, 0.08, 2.6]);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) wheel(s * 0.95, 0.4, z - 1.6 + i * 1.05, 0.4, 0.18, 'iron');
        for (let i = 0; i < 5; i++) for (const s of [-1.11, 1.11]) P(body, 'box', 'dark', [s, 1.5, z - 1.6 + i * 0.8], [0.02, 0.16, 0.4]);
      }
      for (let i = -8; i < 9; i++) P(body, 'box', 'wood', [0, 0.04, i * 0.8], [2.4, 0.06, 0.25]);
      turret = turretAt(2.2, 2.4); P(turret, 'cyl', 'grey', [0, 0.35, 0], [1.7, 0.7, 1.7]); gun(J(turret, 0, 0.35, 0), 2.4, 0.17, 0.8, 'grey'); flag(0.8, 3, -4);
      return { body, wheels, turret, arms };
    }
    const spoke = (y, z, r, x) => { for (const s of [-1, 1]) wheel(s * x, y, z, r, 0.12, 'wood'); };
    if (v === 'chariot') {
      spoke(0.55, -0.9, 0.55, 0.95);
      P(body, 'box', 'wood', [0, 0.62, -0.9], [1.5, 0.12, 1.1]); P(body, 'box', 'bronze', [0, 1.0, -0.35], [1.5, 0.7, 0.08]);
      for (const s of [-0.72, 0.72]) P(body, 'box', 'cloth', [s, 0.92, -0.85], [0.07, 0.5, 0.95]);
      P(body, 'box', 'wood', [0, 0.75, 0.6], [0.1, 0.1, 2.4]);
      return { body, wheels, turret: null, arms };
    }
    if (v === 'ram' || v === 'tower' || v === 'hospital' || v === 'wagon') {
      spoke(0.45, 0.9, 0.45, 1.05); spoke(0.45, -0.9, 0.45, 1.05);
      P(body, 'box', 'wood', [0, 0.65, 0], [1.9, 0.18, 2.6]);
      if (v === 'ram') { for (const x of [-0.85, 0.85]) for (const z of [-1.1, 1.1]) P(body, 'box', 'wood', [x, 1.4, z], [0.12, 1.5, 0.12]); for (const s of [-1, 1]) P(body, 'box', 'leather', [s * 0.5, 2.3, 0], [1.25, 0.1, 2.8], [0, 0, -s * 0.55]); arms.ram = J(body, 0, 1.25, 0); P(arms.ram, 'cyl', 'wood', [0, 0, 0.3], [0.45, 3.2, 0.45], [PI / 2, 0, 0]); P(arms.ram, 'cone', 'bronze', [0, 0, 2.05], [0.55, 0.5, 0.55], [PI / 2, 0, 0]); }
      if (v === 'tower') { P(body, 'box', 'wood', [0, 2.6, -0.1], [1.8, 3.8, 1.9]); for (let i = 0; i < 4; i++) P(body, 'box', 'leather', [0, 1.2 + i * 0.95, 0.87], [1.9, 0.7, 0.06]); P(body, 'box', 'wood', [0, 4.6, 0], [2.3, 0.14, 2.3]); for (const [x, z, w, d] of [[1.12, 0, 0.1, 2.3], [-1.12, 0, 0.1, 2.3], [0, 1.12, 2.3, 0.1]]) P(body, 'box', 'cloth', [x, 5.0, z], [w, 0.7, d]); }
      if (v === 'wagon') { P(body, 'limb', 'canvas', [0, 1.35, -0.1], [1.8, 1.25, 1.5], [PI / 2, 0, 0]); for (const x of [-0.6, 0.6]) P(body, 'cyl', 'wood', [x, 0.9, 1.6], [0.45, 0.7, 0.45]); }
      if (v === 'hospital') { P(body, 'box', 'white', [0, 1.45, 0], [2.2, 1.4, 2.8]); for (const s of [-1, 1]) P(body, 'box', 'canvas', [s * 0.62, 2.45, 0], [1.5, 0.08, 3.0], [0, 0, -s * 0.55]); for (const x of [-1.12, 1.12]) { P(body, 'box', 'red', [x, 1.5, 0], [0.02, 0.22, 0.75]); P(body, 'box', 'red', [x, 1.5, 0], [0.02, 0.75, 0.22]); } }
      flag(-0.8, v === 'tower' ? 5.6 : 2.6, -1.2);
      return { body, wheels, turret: null, arms };
    }
    /* 砲・投射兵器 */
    if (v === 'catapult' || v === 'trebuchet') {
      const big = v === 'trebuchet' ? 1.8 : 1;
      spoke(0.35, 0.9 * big, 0.35, 0.8 * big); spoke(0.35, -0.9 * big, 0.35, 0.8 * big);
      for (const x of [-0.65, 0.65]) { P(body, 'box', 'wood', [x * big, 0.5, 0], [0.18, 0.18, 2.6 * big]); P(body, 'box', 'wood', [x * big, 0.5 + 0.8 * big, 0], [0.16, 1.7 * big, 0.16]); }
      P(body, 'box', 'wood', [0, 0.5 + 1.6 * big, 0], [1.5 * big, 0.14, 0.14]);
      arms.throw = J(body, 0, 0.5 + 1.55 * big, 0);
      P(arms.throw, 'box', 'wood', [0, 0, -0.6 * big], [0.14, 0.14, 2.8 * big]); P(arms.throw, 'ball', 'grey', [0, 0.14, -1.95 * big], [0.34 * big, 0.3 * big, 0.34 * big]);
      P(arms.throw, 'box', 'iron', [0, -0.3 * big, 0.75 * big], [0.6 * big, 0.6 * big, 0.5 * big]);
      flag(-0.9 * big, 2, -1);
      return { body, wheels, turret: null, arms };
    }
    if (v === 'ballista') {
      spoke(0.42, -0.2, 0.42, 0.6);
      P(body, 'box', 'wood', [0, 0.7, 0], [0.25, 0.2, 1.9]); P(body, 'box', 'wood', [0, 0.45, -0.7], [0.16, 0.8, 0.16]);
      for (const s of [-1, 1]) { P(body, 'box', 'wood', [s * 0.65, 0.95, 0.55], [1.2, 0.12, 0.1], [0, s * 0.3, 0]); P(body, 'cyl', 'bronze', [s * 0.22, 0.95, 0.7], [0.2, 0.5, 0.2]); }
      P(body, 'cyl', 'wood', [0, 0.9, 0.4], [0.06, 1.7, 0.06], [PI / 2, 0, 0]); P(body, 'cone', 'iron', [0, 0.9, 1.35], [0.12, 0.26, 0.12], [PI / 2, 0, 0]);
      return { body, wheels, turret: null, arms };
    }
    if (v === 'mortar') {
      P(body, 'cyl', 'iron', [0, 0.06, -0.3], [0.7, 0.1, 0.7]);
      const g = J(body, 0, 0.1, -0.3); g.rotation.x = -PI / 2 + 0.6; arms.recoil = g; gun(g, 1.1, 0.24, 0, 'olive');
      for (const s of [-1, 1]) P(body, 'cyl', 'iron', [s * 0.25, 0.42, 0.25], [0.05, 0.9, 0.05], [-0.3, 0, s * 0.35]);
      for (let i = 0; i < 4; i++) P(body, 'limb', 'olive', [-0.6 + i * 0.13, 0.2, -0.7], [0.1, 0.25, 0.1]);
      return { body, wheels, turret: null, arms };
    }
    if (v === 'fort') {
      P(body, 'cyl', 'grey', [0, 0.55, 0], [5.4, 1.1, 5.4]); P(body, 'dome', 'grey', [0, 1.1, 0], [3.6, 2.2, 3.6]);
      turret = turretAt(1.6, 0); gun(J(turret, 0, 0, 0), 3.2, 0.42, 1.0, 'iron'); flag(0, 2.8, -1.8);
      return { body, wheels, turret, arms };
    }
    if (v === 'railgun') {
      for (let i = -8; i < 9; i++) P(body, 'box', 'wood', [0, 0.04, i * 0.8], [2.4, 0.06, 0.25]);
      P(body, 'box', 'iron', [0, 0.9, 0], [2.0, 0.6, 8]); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) wheel(s * 0.95, 0.4, -3.5 + i, 0.4, 0.18, 'iron');
      P(body, 'box', 'grey', [0, 1.7, -0.8], [2.2, 1.2, 3]);
      const g = J(body, 0, 2.1, 0); g.rotation.x = -0.45; arms.recoil = g; gun(g, 7, 0.55, 0, 'grey'); flag(-1, 2.8, -3);
      return { body, wheels, turret: null, arms };
    }
    // cannon / howitzer / atgun / aagun / rocket / multigun
    spoke(0.55, 0, v === 'atgun' ? 0.4 : 0.55, 0.75);
    for (const s of [-1, 1]) P(body, 'box', v === 'cannon' || v === 'multigun' ? 'wood' : 'olive', [s * 0.35, 0.35, -0.9], [0.14, 0.14, 1.9], [-0.3, s * 0.18, 0]);
    const g = J(body, 0, 0.82, 0); arms.recoil = g;
    if (v === 'rocket') { g.rotation.x = -0.4; P(g, 'box', 'iron', [0, 0, 0], [1.2, 0.1, 1.6]); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P(g, 'cyl', 'olive', [-0.42 + i * 0.28, 0.17 + j * 0.24, 0], [0.19, 1.8, 0.19], [PI / 2, 0, 0]); }
    else if (v === 'multigun') { for (let i = 0; i < 6; i++) P(g, 'cyl', 'iron', [Math.cos(i * PI / 3) * 0.11, Math.sin(i * PI / 3) * 0.11, 0.55], [0.07, 1.3, 0.07], [PI / 2, 0, 0]); P(g, 'cyl', 'bronze', [0, 0, 0.1], [0.34, 0.5, 0.34], [PI / 2, 0, 0]); }
    else {
      const len = v === 'howitzer' ? 1.5 : v === 'aagun' ? 2.6 : v === 'atgun' ? 2.2 : 1.8, r = v === 'howitzer' ? 0.34 : v === 'aagun' ? 0.17 : 0.24;
      g.rotation.x = v === 'howitzer' ? -0.5 : v === 'aagun' ? -0.75 : -0.04;
      gun(g, len, r, -0.3, v === 'cannon' ? 'bronze' : 'olive');
      if (v !== 'cannon') P(body, 'box', 'olive', [0, 1.0, 0.25], [1.5, 0.75, 0.06], [-0.1, 0, 0]);
    }
    return { body, wheels, turret: null, arms };
  }

  /* ---------- ユニット1体分 ---------- */
  const NO_CREW = { tankette: 1, ltank: 1, mtank: 1, htank: 1, shtank: 1, td: 1, assault: 1, spaa: 1, apc: 1, armcar: 1, train: 1, hospital: 1 };
  function unit(f) {
    const b = builder();
    const m = { walk: 0, amount: 0, dirX: 0, dirZ: 1, cur: Object.assign({}, REST), snap: true, fall: 0 };
    const gearLook = f.def.back || (f.gear && (f.gear.looks ? pickLooks(f.gear.looks) : f.gear.look));
    const shape = f.shot && !f.veh ? f.shot.shape : f.melee && f.melee.shape ? f.melee.shape : f.shot ? f.shot.shape : f.def.support ? 'none' : 'short';
    const people = []; let steed = null, mach = null, height = 2.1;
    if (f.veh) {
      mach = machine(b, b.root, f);
      height = { tower: 6, mtank: 3, htank: 3.3, shtank: 3.8, train: 3.6, truck: 2.8, fort: 3.6, railgun: 3.6, trebuchet: 4.6, catapult: 2.8, hospital: 3.2, wagon: 2.6, ram: 3 }[f.veh] || 2.2;
      const add = (x, y, z, wpn, seat) => { const at = b.joint(mach.body, x, y, z); people.push({ h: human(b, at, f, { weapon: wpn, kit: people.length ? null : gearLook }), seat }); };
      if (f.veh === 'chariot') { add(-0.35, 0.68, -1.0, 'none'); add(0.35, 0.68, -0.95, f.shot ? f.shot.shape : 'spear'); steed = [-0.45, 0.45].map((x) => { const at = b.joint(mach.body, x, 0, 1.1); return beast(b, at, f, 'horse'); }); height = 2.7; }
      else if (f.veh === 'tower') add(0, 4.66, 0.4, f.shot ? f.shot.shape : 'spear');
      else if (f.veh === 'ram') { add(-1.25, 0, -0.6, 'none'); add(1.25, 0, -0.6, 'none'); }
      else if (f.veh === 'wagon') { add(0, 0.55, 1.15, 'none', true); steed = [beast(b, b.joint(mach.body, 0, 0, 2.6), f, 'horse')]; }
      else if (f.veh === 'moto') add(0, 0.82 - 0.98, -0.15, shape === 'smg' ? 'none' : shape, true);
      else if (f.veh === 'car' || f.veh === 'truck') add(f.veh === 'car' ? 0.35 : 1.6, f.veh === 'car' ? 0.2 : 0, f.veh === 'car' ? -0.1 : 0, 'none', f.veh === 'car');
      else if (!NO_CREW[f.veh]) { add(-1.1, 0, -0.9, 'none'); if (f.radius > 1) add(1.1, 0, -0.8, 'none'); }
    } else if (f.mount) {
      steed = [beast(b, b.root, f, f.mount)];
      const at = b.joint(steed[0].body, 0, steed[0].seatY, f.mount === 'elephant' ? -0.1 : -0.05);
      people.push({ h: human(b, at, f, { weapon: shape, kit: gearLook, cape: f.head && f.head.look === 'crest' }), seat: true });
      height = f.mount === 'elephant' ? 4.7 : 2.8;
    } else {
      const cape = f.head && (f.head.look === 'crest' || f.head.look === 'great' || f.head.look === 'bascinet');
      people.push({ h: human(b, b.root, f, { weapon: shape, kit: gearLook, cape }), seat: false });
    }
    /* 頭上の印: 熟練度 1〜7 */
    const mark = [];
    for (let i = 0; i <= f.rank; i++) mark.push(b.P(b.root, 'gem', 'crest', [(i - f.rank / 2) * 0.09, height, 0], [0.075, 0.075, 0.075]));
    const size = f.veh ? 1 : 1 + f.rank * 0.012;
    let fired = 0;
    return {
      root: b.root, nodes: b.nodes, mark, blade: people[0] && people[0].h.blade,
      update(u, dt, time) {
        const r = b.root, vx = u.x - r.position.x, vz = u.z - r.position.z, moved = m.snap ? 0 : Math.hypot(vx, vz);
        r.position.set(u.x, 0, u.z); r.rotation.y = u.yaw; r.scale.setScalar(size);
        const walking = u.state !== 'dead' && u.state !== 'hit' ? Math.min(1, moved / Math.max(dt, 1e-4) / Math.max(1.5, u.speed * 0.7)) : 0;
        m.amount += (walking - m.amount) * (1 - Math.exp(-dt * 10));
        if (moved > 1e-4 && moved < 2) {
          const s = Math.sin(u.yaw), c = Math.cos(u.yaw);
          m.dirX = (vx * c - vz * s) / moved; m.dirZ = (vx * s + vz * c) / moved;
          m.walk += moved * (u.mount || u.veh ? 2.6 : 4.2);
        }
        m.fall += ((u.hp > 0 ? 0 : 1) - m.fall) * Math.min(1, dt * 5);
        if (m.snap) m.fall = u.hp > 0 ? 0 : 1;
        for (const p of people) animateHuman(p.h, u, m, dt, time, p.seat);
        if (steed) for (const s of steed) animateBeast(s, u, m, time);
        if (mach) {
          for (const w of mach.wheels) w.g.rotation.x += (moved * m.dirZ) / w.r;
          const rel = Math.atan2(Math.sin(u.aim - u.yaw), Math.cos(u.aim - u.yaw));
          if (mach.turret && !mach.fixed && u.hp > 0) mach.turret.rotation.y = rel;
          if (u.state === 'shoot' && u.t < 0.1) fired = 1;
          fired = Math.max(0, fired - dt * 1.2);
          if (mach.arms.recoil) mach.arms.recoil.position.z = -fired * 0.3;
          if (mach.arms.throw) mach.arms.throw.rotation.x = u.state === 'shoot' ? Math.min(1, u.t / 0.18) * 1.5 : 1.5 * Math.min(1, u.cd / (u.shot ? u.shot.reload * 0.9 : 1)) - 0.55;
          if (mach.arms.ram) mach.arms.ram.position.z = u.atk && u.atk[u.state] ? Math.sin(Math.min(1, u.t / (u.atk[u.state].wind + 0.14)) * PI) * 0.9 : 0;
        }
        /* 倒れる: 人は後ろへ、動物は横へ、車両は傾いて止まる */
        for (const p of people) if (!steed && !mach) p.h.body.rotation.x = -m.fall * 1.45, p.h.body.position.y = m.fall * 0.2;
        if (steed && !mach) { steed[0].body.rotation.z = m.fall * 1.4; steed[0].body.position.y = m.fall * 0.25; }
        if (mach) mach.body.rotation.z = m.fall * 0.14;
        for (const g of mark) g.visible = u.hp > 0;
        m.snap = false;
        r.updateMatrixWorld(true);
      },
      snap() { m.snap = true; },
    };
  }

  /* ---------- 表面の絵 ---------- */
  /* assets/empire/model/ の白黒の絵を材質に掛ける。値は [絵の名前, 1mに何枚並べるか, 凹凸の深さ(m)] */
  const SKIN = {
    steel: ['steel', 2.2, 0.0015], iron: ['iron', 2.6, 0.004], bronze: ['bronze', 2.6, 0.003], mail: ['mail', 3.4, 0.008], scale: ['scale', 3.2, 0.012], leather: ['leather', 2.6, 0.006], fur: ['fur', 2.4, 0.014],
    cloth: ['cloth', 3.4, 0.002], canvas: ['canvas', 3.2, 0.004], wood: ['wood', 2.2, 0.004], camo: ['camo', 1.5, 0], horse: ['horse', 1.8, 0.003], horse2: ['horse', 1.8, 0.003], elephant: ['elephant', 1, 0.014], olive: ['iron', 1.6, 0.002],
  };
  const loaded = {};
  function picture(name, ext, wrap) {
    if (loaded[name]) return loaded[name];
    const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); if (wrap) { g.fillStyle = '#cccccc'; g.fillRect(0, 0, 4, 4); }
    const t = loaded[name] = new T.Texture(c); t.needsUpdate = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
    const im = new Image(); im.onload = () => { t.dispose(); t.image = im; t.needsUpdate = true; }; im.src = `assets/empire/model/${name}.${ext}`; // 無ければ無地のまま
    return t;
  }
  /* 部品ごとに大きさが違っても、模様の大きさがそろうように3方向から貼る */
  function dress(m, key) {
    const [name, per, deep] = SKIN[key], map = picture(name, 'jpg', true); if (key === 'camo') m.color.set(0xd8d8c8);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.skinMap = { value: map };
      sh.vertexShader = 'varying vec3 vSkinP; varying vec3 vSkinN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 skinS = vec3(1.0);
        #ifdef USE_INSTANCING
          skinS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vSkinP = position * skinS * ${per.toFixed(2)}; vSkinN = normalize(normal / max(skinS, vec3(0.001)));`);
      sh.fragmentShader = 'uniform sampler2D skinMap; varying vec3 vSkinP; varying vec3 vSkinN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec3 skinW = pow(abs(normalize(vSkinN)), vec3(6.0)); skinW /= (skinW.x + skinW.y + skinW.z);
        vec3 skinC = texture2D(skinMap, vSkinP.zy).rgb * skinW.x + texture2D(skinMap, vSkinP.xz).rgb * skinW.y + texture2D(skinMap, vSkinP.xy).rgb * skinW.z;
        diffuseColor.rgb *= ${key === 'camo' ? 'skinC' : 'min(skinC * 1.62, vec3(1.35))'};`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (0.6 - skinC.g) * 0.5, 0.12, 1.0);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${deep ? `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), hx = dFdx(skinC.g) * ${deep.toFixed(4)}, hy = dFdy(skinC.g) * ${deep.toFixed(4)};
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }` : ''}`);
    };
    m.customProgramCacheKey = () => 'skin' + key; return m;
  }

  /* ---------- まとめて描く ---------- */
  function createArmy(scene, rankColors, teamColors) {
    const mats = {};
    for (const [k, [c, metal, rough]] of Object.entries(MATS)) mats[k] = new T.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, side: k === 'cloth' ? T.DoubleSide : T.FrontSide });
    /* 近くの兵だけ、表面の絵と顔を付ける */
    const near0 = {}; for (const k in mats) near0[k] = SKIN[k] ? dress(mats[k].clone(), k) : mats[k];
    for (let i = 1; i <= 4; i++) near0['face' + i] = new T.MeshStandardMaterial({ map: picture('face' + i, 'png'), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
    const geos = [shapes(0), shapes(1)], low = {}; // low: 遠くの兵の部品。大きさだけ合わせた箱
    for (const k in geos[1]) { const g = geos[1][k]; g.computeBoundingBox(); const x = g.boundingBox, d = x.getSize(new T.Vector3()), c = x.getCenter(new T.Vector3()), r = /box|blade|axe|kite/.test(k) ? 1 : 0.84; low[k] = new T.BoxGeometry(d.x * r, d.y, d.z * r).translate(c.x, c.y, c.z); }
    const colors = { cloth: teamColors.map((c) => new T.Color(c)), crest: rankColors.map((c) => new T.Color(c)) };
    const flat = new T.MeshLambertMaterial({ vertexColors: true });

    /* 数が足りなくなったら広げる、まとめ描きの入れ物 */
    const entries = new Map();
    function entry(key, geo, mat, tinted, shadow) {
      let e = entries.get(key);
      if (!e) entries.set(key, e = { mesh: null, n: 0, cap: 0, geo, mat, tinted, shadow });
      return e;
    }
    function grow(e) {
      const old = e.mesh, cap = e.cap ? e.cap * 2 : 16, m = e.mesh = new T.InstancedMesh(e.geo, e.mat, cap);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = !!e.shadow; if (e.mat.map) m.castShadow = false;
      if (e.tinted) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); if (e.tinted) m.instanceColor.array.set(old.instanceColor.array); scene.remove(old); old.dispose(); }
      e.cap = cap; scene.add(m);
    }
    function put(e, matrix, color) { if (e.n >= e.cap) grow(e); matrix.toArray(e.mesh.instanceMatrix.array, e.n * 16); if (color) color.toArray(e.mesh.instanceColor.array, e.n * 3); e.n++; }

    /* ---- 遠くの兵: 姿ごとに、決まった姿勢の形を1つに焼いておき、位置と向きだけを変えて並べる ---- */
    const WALK = 6, looks = new Map(), M = new T.Matrix4(), V = new T.Vector3(), N = new T.Matrix3(), C = new T.Color();
    const keyOf = (f) => f.look + '|' + f.team + '|' + f.rank;
    function lookFor(f) { const k = keyOf(f); let l = looks.get(k); if (!l) looks.set(k, l = { f: Object.assign(Object.create(Object.getPrototypeOf(f)), f), key: k, pose: {}, free: [], rep: null }); return l; }
    function stand(l, name) { // 姿勢 name をとらせた模型
      const u = l.f, m = l.rep || (l.rep = unit(u)), still = (o) => { Object.assign(u, { x: 0, z: 0, yaw: 0, aim: 0, hp: u.hpMax, state: 'free', prev: 'free', t: 0, cd: 0, i: 0 }, o); m.snap(); m.update(u, 0.05, 0); };
      if (name[0] === 'w') { const step = Math.PI * 2 / WALK / (u.mount || u.veh ? 2.6 : 4.2), dt = step / Math.max(1.5, u.speed * 0.7); still({}); for (let k = 0; k < WALK * 5 + +name[1]; k++) { u.z += step; m.update(u, dt, 0); } return m; }
      const a = u.atk && u.atk.light, o = { idle: {}, load: { cd: u.shot ? u.shot.reload * 0.5 : 0 }, shoot: { state: 'shoot', t: 0.1 }, guard: { state: 'guard' }, hit: { state: 'hit', t: 0.05 }, dead: { state: 'dead', hp: 0, t: 1 }, wind: a ? { state: 'light', t: a.wind * 0.95 } : {}, act: a ? { state: 'light', t: a.wind + a.act * 0.7 } : {} }[name];
      still(o); return m;
    }
    function bake(l, name) {
      const m = stand(l, name), at = m.root.position, out = [];
      for (const lod of [0, 1]) {
        const pos = [], nor = [], col = [], idx = [];
        for (const [node, shape, mat, , detail] of m.nodes) {
          if (detail || !node.visible || !mats[mat]) continue;
          const g = (lod ? low : geos[1])[shape]; M.copy(node.matrixWorld); M.elements[12] -= at.x; M.elements[14] -= at.z;
          if (lod) { const b = g.boundingBox || (g.computeBoundingBox(), g.boundingBox), e = M.elements, x = Math.hypot(e[0], e[1], e[2]) * (b.max.x - b.min.x), y = Math.hypot(e[4], e[5], e[6]) * (b.max.y - b.min.y), z = Math.hypot(e[8], e[9], e[10]) * (b.max.z - b.min.z); if (Math.max(x, y, z) < 0.17) continue; }
          N.getNormalMatrix(M); const p = g.attributes.position, q = g.attributes.normal, base = pos.length / 3;
          if (mat === 'cloth') C.copy(colors.cloth[l.f.team]); else if (mat === 'crest') C.copy(colors.crest[l.f.rank]); else C.setHex(MATS[mat][0]).multiplyScalar(1 - MATS[mat][1] * 0.3);
          for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(V.x, V.y, V.z); V.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); nor.push(V.x, V.y, V.z); col.push(C.r, C.g, C.b); }
          if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i);
        }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
        out.push(entry(l.key + '|' + name + '|' + lod, g, flat));
      }
      return l.pose[name] = out;
    }
    function poseOf(f, walk, moving) {
      if (f.hp <= 0) return 'dead'; const st = f.state;
      if (st === 'light' || st === 'heavy') return f.atk && f.t < f.atk[st].wind ? 'wind' : 'act';
      if (st === 'shoot' || st === 'guard') return st; if (st === 'hit' || st === 'stun') return 'hit';
      return moving > 0.6 ? 'w' + ((Math.floor(walk) % WALK + WALK) % WALK) : f.shot && f.cd > 0.4 ? 'load' : 'idle';
    }

    let look = [], held = [], lx = new Float32Array(0), lz = lx, walk = lx, pace = lx, dist = lx, pick = [];
    const frustum = new T.Frustum(), ball = new T.Sphere(new T.Vector3(), 2.5), pv = new T.Matrix4();
    const wipe = () => { for (const e of entries.values()) if (e.mesh) { scene.remove(e.mesh); e.mesh.dispose(); if (e.mat === flat) e.geo.dispose(); } entries.clear(); looks.clear(); };
    return {
      reset(units) {
        for (let i = 0; i < held.length; i++) if (held[i]) look[i].free.push(held[i]);
        if (looks.size > 80) wipe();
        const n = units.length; look = units.map(lookFor); held = new Array(n).fill(null); pick = [];
        lx = Float32Array.from(units, (f) => f.x); lz = Float32Array.from(units, (f) => f.z); walk = Float32Array.from(units, (f, i) => (i * 2.4) % WALK); pace = new Float32Array(n); dist = new Float32Array(n);
        for (const l of new Set(look)) if (!l.pose.idle) bake(l, 'idle');
        if (!n) for (const e of entries.values()) if (e.mesh) { e.n = 0; e.mesh.count = 0; e.mesh.visible = false; }
      },
      get models() { return held.filter(Boolean); },
      /* 近い full 体は1体ずつ動かし（さらに近い fine 体は細かい形で）、残りは焼いた形で描く */
      draw(units, dt, time, camera, { full = 150, fine = 28 } = {}) {
        const cp = camera.position, n = units.length; pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
        for (const e of entries.values()) e.n = 0;
        const near = [];
        for (let i = 0; i < n; i++) {
          const f = units[i], mx = f.x - lx[i], mz = f.z - lz[i], moved = Math.hypot(mx, mz); lx[i] = f.x; lz[i] = f.z;
          if (dt > 0) { pace[i] += (moved / dt - pace[i]) * Math.min(1, dt * 10); walk[i] += moved * (f.mount || f.veh ? 2.6 : 4.2) * WALK / (Math.PI * 2) * (mx * Math.sin(f.yaw) + mz * Math.cos(f.yaw) < 0 ? -1 : 1); }
          ball.center.set(f.x, 1.2, f.z); ball.radius = 2 + f.radius * 2;
          dist[i] = frustum.intersectsSphere(ball) ? Math.hypot(cp.x - f.x, cp.y - 1, cp.z - f.z) : -1;
          if (dist[i] >= 0 && (dist[i] < 95 || n <= full)) near.push(i);
        }
        near.sort((a, b) => dist[a] - dist[b]); if (near.length > full) near.length = full;
        const want = new Uint8Array(n); near.forEach((i, k) => { want[i] = k < fine && dist[i] < 70 ? 2 : 1; });
        for (const i of pick) if (!want[i] && held[i]) { look[i].free.push(held[i]); held[i] = null; }
        let make = n <= full ? 1e9 : 14, baked = 5; pick = near;
        for (let i = 0; i < n; i++) {
          if (dist[i] < 0) continue; const f = units[i], l = look[i];
          if (want[i] && !held[i] && (l.free.length || make-- > 0)) { held[i] = l.free.pop() || unit(l.f); held[i].snap(); }
          if (held[i]) {
            const m = held[i], lv = want[i] === 2 ? 0 : 1; m.update(f, dt || 0.016, time);
            for (const nd of m.nodes) {
              const [node, shape, mat, , detail] = nd; if (!node.visible || detail && lv) continue; if (lv && !mats[mat]) continue;
              const pair = nd[3] || (nd[3] = []), e = pair[lv] || (pair[lv] = entry(shape + '|' + mat + '|' + lv, geos[lv][shape], lv ? mats[mat] : near0[mat], mat === 'cloth' || mat === 'crest', !lv && !!mats[mat]));
              put(e, node.matrixWorld, e.tinted ? (mat === 'cloth' ? colors.cloth[f.team] : colors.crest[f.rank]) : null);
            }
            continue;
          }
          const name = poseOf(f, walk[i], pace[i]); let p = l.pose[name]; if (!p) p = baked-- > 0 ? bake(l, name) : l.pose.idle;
          const s = Math.sin(f.yaw), c = Math.cos(f.yaw), a = M.elements; a[0] = c; a[1] = 0; a[2] = -s; a[3] = 0; a[4] = 0; a[5] = 1; a[6] = 0; a[7] = 0; a[8] = s; a[9] = 0; a[10] = c; a[11] = 0; a[12] = f.x; a[13] = 0; a[14] = f.z; a[15] = 1;
          put(p[dist[i] > 60 ? 1 : 0], M, null);
        }
        for (const e of entries.values()) {
          const m = e.mesh; if (!m) continue; m.count = e.n; m.visible = e.n > 0; if (!e.n) continue;
          m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, e.n * 16); m.instanceMatrix.needsUpdate = true;
          if (e.tinted) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, e.n * 3); m.instanceColor.needsUpdate = true; }
        }
      },
      stats() { let calls = 0, tris = 0; for (const e of entries.values()) if (e.n) { calls++; tris += e.n * (e.geo.index ? e.geo.index.count : e.geo.attributes.position.count) / 3; } return { calls, tris: Math.round(tris), looks: looks.size, full: held.filter(Boolean).length }; },
    };
  }
  root.Models = { createArmy, unit };
})(globalThis.MSF);
