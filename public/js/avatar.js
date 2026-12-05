// Nhân vật chibi mặc áo tràng: đi, ngồi bồ đoàn, chắp tay, lạy.
import * as THREE from 'three';
import { makeSandal } from './sandals.js';
import { makeBroom } from './leaves.js';

export const ROBES = [
  { robe: '#9a9e98', sash: '#d9b44a' },
  { robe: '#8b6b4e', sash: '#e6b354' },
  { robe: '#bdb5a3', sash: '#c98a3c' },
  { robe: '#6f8088', sash: '#e3c06b' },
  { robe: '#a8784a', sash: '#f0d48a' },
  { robe: '#7d8a6c', sash: '#e2b85e' },
];
const SKINS = ['#f1c9a0', '#e9b98c', '#f5d3b0', '#dfb087'];

const G = {};
function geos() {
  if (G.ready) return G;
  G.skirt = new THREE.CylinderGeometry(0.3, 0.44, 0.4, 22).translate(0, 0.2, 0);
  G.torso = new THREE.CylinderGeometry(0.25, 0.31, 0.44, 22).translate(0, 0.22, 0);
  G.sash = new THREE.BoxGeometry(0.1, 0.56, 0.03);
  G.collar = new THREE.TorusGeometry(0.19, 0.045, 8, 22).rotateX(Math.PI / 2);
  G.head = new THREE.SphereGeometry(0.36, 28, 20);
  G.topknot = new THREE.SphereGeometry(0.085, 12, 10);
  G.eye = new THREE.SphereGeometry(0.032, 10, 8);
  G.smile = new THREE.TorusGeometry(0.035, 0.009, 6, 12, Math.PI).rotateZ(Math.PI);
  G.cheek = new THREE.SphereGeometry(0.05, 10, 8);
  G.ear = new THREE.SphereGeometry(0.07, 10, 8);
  G.sleeve = new THREE.CylinderGeometry(0.075, 0.11, 0.34, 12).translate(0, -0.17, 0);
  G.hand = new THREE.SphereGeometry(0.07, 12, 10);
  G.foot = new THREE.SphereGeometry(0.09, 12, 8);
  G.incStick = new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0);
  G.ember = new THREE.SphereGeometry(0.018, 8, 6);
  G.emberMat = new THREE.MeshBasicMaterial({ color: '#ff6a1a' });
  G.ready = true;
  return G;
}
const matCache = new Map();
function mat(color, rough = 0.85) {
  const k = color + rough;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough }));
  return matCache.get(k);
}

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const mix = (a, b, t) => a + (b - a) * t;
function dampAngle(a, b, k, dt) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-k * dt));
}

export class Avatar {
  // look (tuỳ chọn): người đời thường / sư / ni — { shirt, pants, hat: 'non' | 'khan' | 'hair' | 'bun' | 'bald', scale }
  constructor({ id, name, robe = 0, skin, isPlayer = false, speed, novice = false, look = null }) {
    this.id = id;
    this.name = name;
    this.isPlayer = isPlayer;
    this.novice = novice;
    this.look = look;
    this.speed = speed ?? (isPlayer ? 2.8 : novice ? 2.3 : 1.7);
    this.pos = new THREE.Vector3();
    this.ry = Math.PI;
    this.faceRy = null;
    this.goal = null;
    this.goalSeat = null;
    this.seat = null;
    this.action = null;
    this.seed = Math.random() * 100;
    this.p = { walk: 0, sit: 0, gassho: 0, bow: 0, stoop: 0, broom: 0, wipe: 0, pull: 0, lean: 0, basket: 0 };
    this.hasBroom = false;
    this.hasBasket = false;
    this.sweepPhase = 0;
    this.phase = 0;
    this.time = 0;
    this.onArrive = null;
    this.wearing = false;
    this.mount = null; // xe đang cưỡi: { model, seatY, pose: 'pedal' | 'sit' }
    this.extraY = 0; // ngồi trên xe người khác chở (khách xích lô, xe ngựa): nâng lên bằng chỗ ngồi
    this.rideSit = false;
    this.pedalA = 0;
    const colors = look ? { robe: look.shirt, sash: look.sash ?? look.shirt, pants: look.pants } : novice ? { robe: '#c47a2b', sash: '#7a2618' } : ROBES[robe % ROBES.length];
    this.build(colors, skin ?? SKINS[Math.floor(Math.random() * SKINS.length)]);
    if (novice) this.root.scale.setScalar(0.82);
    if (look?.scale) this.root.scale.setScalar(look.scale);
  }

  // Đôi dép của nhân vật (màu [đế, quai]); wearSandals(true) = đang mang
  setSandals(colors) {
    this.sandalColors = colors;
    this.soles?.forEach((s) => s.removeFromParent());
    this.soles = this.feet.map(() => {
      const s = makeSandal(colors);
      s.visible = false;
      this.lower.add(s);
      return s;
    });
    this.wearSandals(this.wearing);
  }
  wearSandals(on) {
    this.wearing = on;
    this.soles?.forEach((s) => (s.visible = on));
  }

  build(colors, skin) {
    const g = geos();
    const root = (this.root = new THREE.Group());
    const add = (geo, m, parent, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = true;
      o.receiveShadow = true;
      parent.add(o);
      return o;
    };
    const robe = mat(colors.robe), sash = mat(colors.sash), skinM = mat(skin, 0.7);

    this.lower = new THREE.Group();
    root.add(this.lower);
    this.skirt = add(g.skirt, colors.pants ? mat(colors.pants) : robe, this.lower);
    this.feet = [-1, 1].map((s) => {
      const f = add(g.foot, mat('#3d3833'), this.lower, s * 0.13, 0.04, 0.1);
      f.scale.set(1, 0.6, 1.4);
      return f;
    });

    this.upper = new THREE.Group();
    this.upper.position.y = 0.4;
    root.add(this.upper);
    add(g.torso, robe, this.upper);
    const s1 = add(g.sash, sash, this.upper, 0.02, 0.22, 0.27);
    s1.rotation.set(-0.12, 0, 0.62);
    if (this.look && !this.look.sash) s1.visible = false; // áo bà ba không có dải y
    add(g.collar, sash, this.upper, 0, 0.43, 0);

    this.head = new THREE.Group();
    this.head.position.y = 0.76;
    this.upper.add(this.head);
    add(g.head, skinM, this.head);
    const eyeM = mat('#2b211b', 0.4);
    if (this.novice) {
      // chỏm tóc trái đào của chú tiểu
      add(g.topknot, eyeM, this.head, 0, 0.35, 0.1);
    }
    const hat = this.look?.hat;
    if (hat && hat !== 'bald') {
      // tóc đen phủ nửa trên đầu
      const hair = add(new THREE.SphereGeometry(0.375, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mat('#1d1916', 0.7), this.head, 0, 0.02, -0.03);
      hair.rotation.x = -0.25;
      if (hat === 'bun') add(new THREE.SphereGeometry(0.12, 12, 10), mat('#1d1916', 0.7), this.head, 0, 0.12, -0.36); // búi tóc sau gáy
      if (hat === 'non') {
        // nón lá
        const non = add(new THREE.ConeGeometry(0.66, 0.4, 28, 1, true), mat('#e3cf98', 0.9), this.head, 0, 0.42, 0);
        non.material.side = THREE.DoubleSide;
        add(new THREE.TorusGeometry(0.64, 0.015, 4, 28).rotateX(Math.PI / 2), mat('#c9b37a', 0.9), this.head, 0, 0.23, 0);
      } else if (hat === 'khan') {
        // khăn xếp / khăn rằn quấn đầu
        add(new THREE.TorusGeometry(0.33, 0.07, 8, 22).rotateX(Math.PI / 2), mat(this.look.khan ?? '#3a3236', 0.8), this.head, 0, 0.2, 0);
      }
    }
    for (const s of [-1, 1]) {
      add(g.eye, eyeM, this.head, s * 0.12, 0.0, 0.33).scale.set(1.3, 0.5, 0.6);
      add(g.cheek, mat('#f19c8c', 0.9), this.head, s * 0.2, -0.08, 0.28).scale.set(1, 0.6, 0.4);
      add(g.ear, skinM, this.head, s * 0.35, -0.01, 0).scale.set(0.6, 1, 0.8);
    }
    add(g.smile, eyeM, this.head, 0, -0.1, 0.34);

    this.arms = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.29, 0.37, 0);
      this.upper.add(pivot);
      add(g.sleeve, robe, pivot);
      add(g.hand, skinM, pivot, 0, -0.37, 0);
      pivot.userData.side = s;
      return pivot;
    });

    // Bó nhang cầm giữa hai bàn tay chắp
    this.incense = new THREE.Group();
    this.incense.position.set(0, 0.2, 0.31);
    this.incense.visible = false;
    this.upper.add(this.incense);
    this.incenseSticks = [-1, 0, 1].map((k) => {
      const st = new THREE.Group();
      st.rotation.z = k * 0.12;
      const stem = new THREE.Mesh(g.incStick, mat('#b8322a', 0.6));
      stem.scale.y = 0.13;
      const body = new THREE.Mesh(g.incStick, mat('#7a4a2c', 0.9));
      body.position.y = 0.13;
      body.scale.y = 0.3;
      const ember = new THREE.Mesh(g.ember, g.emberMat);
      ember.position.y = 0.43;
      st.add(stem, body, ember);
      this.incense.add(st);
      return st;
    });
  }

  // Cầm phong bì công đức giữa hai tay chắp
  holdEnvelope(on) {
    if (!this.envelope) {
      this.envelope = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.012), mat('#c8261b', 0.5));
      const seal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.014), mat('#e8b84a', 0.4));
      this.envelope.add(seal);
      this.envelope.position.set(0, 0.3, 0.33);
      this.upper.add(this.envelope);
    }
    this.envelope.visible = on;
  }

  // Cầm chổi tre hai tay, đầu chổi chạm sân phía trước
  holdBroom(on) {
    if (!this.broomRig && on) {
      this.broomRig = new THREE.Group();
      this.broomRig.position.set(0.02, 0.09, 0.26);
      const b = makeBroom();
      b.rotation.x = -0.77;
      this.broomTipObj = new THREE.Object3D();
      this.broomTipObj.position.y = -0.66;
      b.add(this.broomTipObj);
      this.broomRig.add(b);
      this.upper.add(this.broomRig);
    }
    this.hasBroom = on;
    if (this.broomRig) this.broomRig.visible = on;
  }

  // Bưng rổ trái cây hai tay trước ngực (color = màu quả chín, hoặc null/false để cất)
  holdBasket(color) {
    const on = !!color;
    if (!this.basketRig && on) {
      this.basketRig = new THREE.Group();
      this.basketRig.position.set(0, 0.12, 0.34);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.16, 12), mat('#bfa065', 0.9));
      rim.castShadow = true;
      this.basketFruitMat = new THREE.MeshStandardMaterial({ color: typeof color === 'string' ? color : '#f5b82e', roughness: 0.55 });
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), this.basketFruitMat);
      mound.scale.set(1, 0.55, 1);
      mound.position.y = 0.08;
      this.basketRig.add(rim, mound);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), this.basketFruitMat);
        fr.position.set(Math.cos(a) * 0.09, 0.12, Math.sin(a) * 0.09);
        this.basketRig.add(fr);
      }
      this.upper.add(this.basketRig);
    }
    if (on && this.basketFruitMat && typeof color === 'string') {
      this.basketFruitMat.color.set(color);
    }
    this.hasBasket = on;
    if (this.basketRig) this.basketRig.visible = on;
  }

  // Khăn lau tượng cầm ở tay phải
  holdCloth(on) {
    if (!this.cloth && on) {
      this.cloth = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.12), mat('#e9c35a', 0.95));
      this.cloth.position.set(0, -0.43, 0.03);
      this.cloth.rotation.set(0.3, 0, 0.2);
      this.arms[1].add(this.cloth);
    }
    if (this.cloth) this.cloth.visible = on;
  }

  // Vị trí đầu chổi trên sân (để quét lá)
  broomTip(v) {
    return this.broomTipObj.getWorldPosition(v);
  }

  // Cầm n nén nhang (0 = bỏ xuống)
  holdIncense(n) {
    this.incense.visible = n > 0;
    this.incenseSticks.forEach((s, k) => (s.visible = n >= 3 || k === 1));
  }

  // Lên xe: mô hình xe gắn dưới nhân vật (gốc xe ở mặt đất dưới yên); null = xuống xe
  setMount(model) {
    if (this.mount) this.mount.model.removeFromParent();
    if (!model) {
      this.mount = null;
      this.sync();
      return;
    }
    const u = model.userData;
    this.mount = { model, seatY: u.seatY, pose: u.pose };
    model.position.set(0, -u.seatY, 0);
    model.rotation.set(0, 0, 0);
    this.root.add(model);
    this.sync();
  }
  // Ngồi làm khách trên xe (do main.js đặt vị trí theo xe mỗi khung hình)
  setPassenger(y) {
    this.rideSit = y != null;
    this.extraY = y ?? 0;
  }

  get moving() {
    return !!this.goal;
  }
  get sitting() {
    return this.seat != null;
  }

  placeAt(x, z, ry = Math.PI) {
    this.pos.set(x, 0, z);
    this.ry = ry;
    this.goal = null;
    this.sync();
  }

  // Đi tới điểm (x, z); nếu có seat thì ngồi xuống khi tới
  walkTo(x, z, seat = null) {
    this.goal = new THREE.Vector3(x, 0, z);
    this.goalSeat = seat;
    this.seat = null;
    this.faceRy = null;
    this.onArrive = null;
    if (['bow', 'stoop', 'wipe', 'pull'].includes(this.action?.kind)) this.action = null;
  }

  // walkTo dạng Promise — xong khi tới nơi (không xong nếu bị lệnh đi khác chen vào)
  walk(x, z) {
    this.walkTo(x, z);
    return new Promise((res) => (this.onArrive = res));
  }

  sitAt(seat) {
    this.placeAt(seat.x, seat.z, seat.ry ?? Math.PI);
    this.seat = seat.index;
    this.seatRy = seat.ry ?? Math.PI;
    this.p.sit = 1;
    this.sync();
  }

  stop() {
    this.goal = null;
  }

  // kind: 'gassho' (chắp tay) | 'bow' (lạy) | 'stoop' (cúi xuống sắp dép)
  //       | 'wipe' (lau tượng, khoảng 3 giây) | 'pull' (kéo dây chày rồi buông)
  act(kind, faceRy = null) {
    this.action = { kind, start: this.time };
    // đang mang / cởi dép (this.script do main.js gán) thì chỉ làm cử chỉ, không dừng bước
    if (faceRy != null && !this.sitting && !this.script) {
      this.goal = null;
      this.faceRy = faceRy;
    }
  }

  update(dt) {
    this.time += dt;
    let arrived = false;
    let moved = 0;
    let wantRy = this.faceRy ?? (this.sitting ? (this.seatRy ?? Math.PI) : this.ry);
    if (this.goal) {
      const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.04) {
        this.pos.copy(this.goal);
        this.goal = null;
        arrived = true;
        if (this.goalSeat) {
          this.seat = this.goalSeat.index;
          this.seatRy = this.goalSeat.ry ?? Math.PI;
          this.goalSeat = null;
        }
        const cb = this.onArrive;
        this.onArrive = null;
        cb?.();
      } else {
        const step = Math.min(dist, this.speed * dt * (this.mount ? 1 : Math.min(1, 0.4 + this.p.walk)));
        this.pos.x += (dx / dist) * step;
        this.pos.z += (dz / dist) * step;
        wantRy = Math.atan2(dx, dz);
        moved = step;
      }
    }
    this.ry = dampAngle(this.ry, wantRy, this.mount ? 4 : 9, dt);
    if (this.mount) {
      this.mount.model.userData.tick?.(moved, this.time);
      this.pedalA = this.mount.model.userData.crankAngle?.() ?? 0;
    }

    let gT = 0, bT = 0, sT = 0, wT = 0, pT = 0, lT = 0;
    if (this.action) {
      const e = this.time - this.action.start;
      if (this.action.kind === 'wipe') {
        wT = e < 3.0 ? 1 : 0;
        if (e > 3.4) this.action = null;
      } else if (this.action.kind === 'pull') {
        // 0–0,9 s ngả người kéo dây chày lùi ra, rồi buông cho chày lao vào chuông
        pT = e < 1.3 ? 1 : 0;
        lT = e < 0.9 ? 1 : 0;
        if (e > 2.0) this.action = null;
      } else if (this.action.kind === 'gassho') {
        gT = e < 2.2 ? 1 : 0;
        if (e > 2.8) this.action = null;
      } else if (this.action.kind === 'stoop') {
        sT = e < 1.5 ? 1 : 0;
        if (e > 2.0) this.action = null;
      } else {
        gT = e < 3.6 ? 1 : 0;
        bT = e > 0.6 && e < 2.5 ? 1 : 0;
        if (e > 4.2) this.action = null;
      }
    }
    const p = this.p;
    p.walk = damp(p.walk, this.goal && !this.mount ? 1 : 0, 8, dt);
    p.sit = damp(p.sit, this.sitting || this.rideSit || this.mount?.pose === 'sit' ? 1 : 0, 6, dt);
    p.gassho = damp(p.gassho, gT, 7, dt);
    p.bow = damp(p.bow, bT, 3.5, dt);
    p.stoop = damp(p.stoop, sT, 5, dt);
    p.broom = damp(p.broom, this.hasBroom ? 1 : 0, 8, dt);
    p.basket = damp(p.basket, this.hasBasket ? 1 : 0, 8, dt);
    p.wipe = damp(p.wipe, wT, 7, dt);
    p.pull = damp(p.pull, pT, 9, dt);
    p.lean = damp(p.lean, lT, 4, dt);
    this.phase += dt * 9.5 * p.walk;
    this.sweepPhase += dt * 5.5 * p.walk;
    this.sync();
    return arrived;
  }

  sync() {
    const p = this.p, t = this.time + this.seed;
    const bob = Math.abs(Math.sin(this.phase)) * 0.06 * p.walk;
    const [rx, rz] = Avatar.place(this.pos.x, this.pos.z); // chỗ vẽ thật (tầng 2 khu tự học dùng toạ độ ảo)
    const lift = (this.mount?.seatY ?? 0) + this.extraY;
    this.root.position.set(rx, Avatar.ground(this.pos.x, this.pos.z) + bob - 0.04 * p.sit + lift, rz);
    this.root.rotation.y = this.ry;
    this.root.rotation.z = Math.sin(this.phase) * 0.04 * p.walk;
    const pedal = this.mount?.pose === 'pedal' ? this.mount.model.userData : null;

    this.skirt.scale.set(1 + 0.42 * p.sit, 1 - 0.48 * p.sit, 1 + 0.42 * p.sit);
    this.feet.forEach((f, i) => {
      const s = i ? 1 : -1;
      f.position.z = 0.1 + Math.sin(this.phase + (i ? Math.PI : 0)) * 0.14 * p.walk + 0.22 * p.sit;
      f.position.x = s * (0.13 + 0.12 * p.sit);
      f.visible = p.sit < 0.6;
      if (pedal) {
        // hai bàn chân đặt trên pê-đan, quay theo đùi đĩa
        const a = this.pedalA + (i ? Math.PI : 0);
        f.position.set(s * 0.13, pedal.crankY + Math.sin(a) * 0.13, pedal.crankZ - Math.cos(a) * 0.13);
        f.visible = true;
      } else f.position.y = 0.04;
      const sole = this.soles?.[i];
      if (sole) {
        sole.position.set(f.position.x, 0, f.position.z - 0.02);
        sole.visible = this.wearing && f.visible;
      }
    });

    this.upper.position.y = 0.4 - 0.18 * p.sit;
    this.upper.rotation.x = p.bow * mix(0.62, 0.95, p.sit) + p.stoop * 0.95 + 0.12 * p.wipe - 0.32 * p.lean + 0.1 * p.pull * (1 - p.lean) + (pedal ? 0.18 : 0);
    this.upper.scale.y = 1 + Math.sin(t * 1.7) * 0.012;
    this.head.rotation.x = 0.16 * p.sit * (1 - p.bow) + Math.sin(this.phase * 2) * 0.03 * p.walk;
    this.head.rotation.z = Math.sin(t * 0.4) * 0.04 * (1 - p.walk);

    // quét chổi qua lại khi bước đi
    const sweep = Math.sin(this.sweepPhase) * p.walk * p.broom;
    if (this.broomRig) this.broomRig.rotation.y = sweep * 0.6;
    this.upper.rotation.y = sweep * 0.18;
    for (const arm of this.arms) {
      const s = arm.userData.side;
      const swing = Math.sin(this.phase + (s > 0 ? 0 : Math.PI)) * 0.6 * p.walk * (1 - p.broom) * (1 - p.basket * 0.85);
      let rx = mix(0, -0.55, p.sit) + swing;
      let rz = mix(s * 0.12, -s * 0.38, p.sit);
      rx = mix(rx, -1.15, p.gassho);
      rz = mix(rz, -s * 0.64, p.gassho);
      rx = mix(rx, -0.6, p.stoop); // với tay xuống sắp dép
      rz = mix(rz, -s * 0.2, p.stoop);
      rx = mix(rx, -0.75 + s * sweep * 0.15, p.broom); // hai tay cầm cán chổi
      rz = mix(rz, -s * 0.32, p.broom);
      rx = mix(rx, -0.92, p.basket); // hai tay bưng rổ trái cây trước ngực
      rz = mix(rz, -s * 0.34, p.basket);
      // lau tượng: tay phải cầm khăn xoay vòng, tay trái đỡ phía trước
      const w = (this.time + this.seed) * 8;
      rx = mix(rx, s > 0 ? -1.25 + Math.sin(w) * 0.28 : -0.95, p.wipe);
      rz = mix(rz, s > 0 ? -0.25 + Math.cos(w) * 0.22 : 0.25, p.wipe);
      // kéo dây chày: hai tay đưa ra trước nắm dây
      rx = mix(rx, -1.1 + 0.25 * p.lean, p.pull);
      rz = mix(rz, -s * 0.12, p.pull);
      if (pedal) {
        // hai tay nắm ghi-đông
        rx = -1.25;
        rz = -s * 0.15;
      }
      arm.rotation.set(rx, 0, rz);
    }
  }

  // Vị trí trên đầu (để đặt nhãn tên)
  labelAnchor(v) {
    return v.set(this.root.position.x, this.root.position.y + (this.novice ? 1.25 : 1.5) - 0.2 * pSit(this), this.root.position.z);
  }

  dispose() {
    this.root.removeFromParent();
  }
}
const pSit = (a) => a.p.sit;

// Độ cao mặt đất tại (x, z) — main.js gán theo thềm và sân
Avatar.ground = () => 0;
Avatar.place = (x, z) => [x, z];
