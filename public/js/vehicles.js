// Xe đi lại giữa chùa và Làng Mây: xe đạp (tự đạp), xích lô (bác xích lô đạp, khách ngồi ghế trước),
// xe ngựa (bác đánh xe ngồi đầu xe, khách ngồi trong thùng xe có mui).
// Mỗi mô hình: gốc toạ độ ở mặt đất ngay dưới yên của người điều khiển, đầu xe hướng +z.
// userData: seatY (độ cao yên), pose ('pedal' | 'sit'), passenger (chỗ khách: x, y, z so với gốc),
// tick(dist, t) — gọi mỗi khung hình với quãng đường vừa đi để quay bánh xe, đạp pê-đan, ngựa bước.
import * as THREE from 'three';

const mats = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }));
  return mats.get(k);
}
const BLACK = () => mat('#1c1b1d', { roughness: 0.35, metalness: 0.5 });
const CHROME = () => mat('#c9ccd0', { roughness: 0.2, metalness: 0.9 });
const RUBBER = () => mat('#151414', { roughness: 0.9 });
const WOOD = () => mat('#6b4426', { roughness: 0.7 });
const WOOD_D = () => mat('#3e2716', { roughness: 0.7 });
const RATTAN = () => mat('#b99a5c', { roughness: 0.95 });

function add(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  parent.add(o);
  return o;
}
// ống thẳng nối hai điểm
function tube(parent, a, b, r, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const L = A.distanceTo(B);
  const o = add(parent, new THREE.CylinderGeometry(r, r, L, 8), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
}
// bánh xe nan hoa: lốp, vành, may-ơ, nan; quay quanh trục x
function wheel(parent, x, y, z, r, { spokes = 16, wood = false, tire = 0.032 } = {}) {
  const w = new THREE.Group();
  w.position.set(x, y, z);
  parent.add(w);
  if (wood) {
    add(w, new THREE.TorusGeometry(r, tire, 8, 28).rotateY(Math.PI / 2), WOOD_D());
    add(w, new THREE.TorusGeometry(r - tire, 0.012, 6, 28).rotateY(Math.PI / 2), mat('#3a3a3c', { metalness: 0.6, roughness: 0.4 })); // đai sắt
    add(w, new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12).rotateZ(Math.PI / 2), WOOD_D());
  } else {
    add(w, new THREE.TorusGeometry(r, tire, 8, 30).rotateY(Math.PI / 2), RUBBER());
    add(w, new THREE.TorusGeometry(r - tire, 0.012, 6, 30).rotateY(Math.PI / 2), CHROME());
    add(w, new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10).rotateZ(Math.PI / 2), CHROME());
  }
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2;
    const s = add(w, new THREE.CylinderGeometry(wood ? 0.018 : 0.003, wood ? 0.024 : 0.003, r - tire, wood ? 6 : 3), wood ? WOOD() : CHROME());
    s.position.set(0, (Math.cos(a) * (r - tire)) / 2, (Math.sin(a) * (r - tire)) / 2);
    s.rotation.x = a;
  }
  return w;
}
// bộ đùi đĩa và pê-đan (quay quanh trục x)
function crankset(parent, y, z) {
  const c = new THREE.Group();
  c.position.set(0, y, z);
  parent.add(c);
  add(c, new THREE.TorusGeometry(0.1, 0.012, 6, 20).rotateY(Math.PI / 2), CHROME(), 0.05, 0, 0);
  for (const s of [-1, 1]) {
    const arm = add(c, new THREE.BoxGeometry(0.02, 0.13, 0.025), CHROME(), s * 0.07, s * 0.065, 0);
    const ped = add(c, new THREE.BoxGeometry(0.1, 0.02, 0.06), BLACK(), s * 0.12, s * 0.13, 0);
    arm.userData.keep = ped.userData.keep = true;
  }
  return c;
}

// ---------- Xe đạp kiểu xưa: khung sơn đen, ghi-đông cao, giỏ mây phía trước, baga sau, chắn bùn, chuông ----------
export function makeBicycle(color = '#1c1b1d') {
  const g = new THREE.Group();
  const frame = mat(color, { roughness: 0.35, metalness: 0.45 });
  const R = 0.3, rz = -0.32, fz = 0.66, seatY = 0.62;
  const wheels = [wheel(g, 0, R, rz, R), wheel(g, 0, R, fz, R)];
  const crank = crankset(g, 0.3, 0.12);
  // khung: ống yên, ống trên, ống dưới, càng sau, phuộc trước, cổ lái
  tube(g, [0, 0.3, 0.12], [0, seatY - 0.04, -0.02], 0.022, frame);
  tube(g, [0, seatY - 0.08, -0.01], [0, 0.78, 0.5], 0.02, frame);
  tube(g, [0, 0.3, 0.12], [0, 0.72, 0.52], 0.024, frame);
  for (const s of [-1, 1]) {
    tube(g, [s * 0.04, 0.3, 0.12], [s * 0.04, R, rz], 0.012, frame);
    tube(g, [s * 0.04, seatY - 0.06, -0.01], [s * 0.04, R, rz], 0.011, frame);
    tube(g, [s * 0.04, 0.74, 0.54], [s * 0.04, R, fz], 0.014, frame);
  }
  tube(g, [0, 0.72, 0.52], [0, 1.18, 0.5], 0.02, CHROME()); // cổ lái cao
  tube(g, [-0.3, 1.2, 0.48], [0.3, 1.2, 0.48], 0.016, CHROME()); // ghi-đông
  for (const s of [-1, 1]) {
    tube(g, [s * 0.3, 1.2, 0.48], [s * 0.33, 1.2, 0.36], 0.016, CHROME());
    add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8).rotateX(Math.PI / 2), BLACK(), s * 0.33, 1.2, 0.33); // tay nắm
  }
  add(g, new THREE.SphereGeometry(0.03, 10, 8), CHROME(), 0.2, 1.24, 0.48); // chuông
  // yên da có lò xo
  const saddle = add(g, new THREE.SphereGeometry(0.11, 12, 8), mat('#3a2418', { roughness: 0.5 }), 0, seatY, -0.03);
  saddle.scale.set(0.9, 0.35, 1.4);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), CHROME(), s * 0.04, seatY - 0.05, -0.1);
  // chắn bùn, baga sau, giỏ mây trước, đèn pha, chân chống
  for (const [z, a0] of [[rz, 0.2], [fz, Math.PI - 1.6]]) {
    const mg = add(g, new THREE.TorusGeometry(R + 0.05, 0.022, 4, 16, 1.4).rotateY(Math.PI / 2), frame, 0, R, z);
    mg.rotation.x = a0;
  }
  add(g, new THREE.BoxGeometry(0.2, 0.02, 0.36), CHROME(), 0, R + 0.38, rz + 0.02);
  for (const s of [-1, 1]) tube(g, [s * 0.09, R + 0.37, rz - 0.12], [s * 0.04, R, rz], 0.008, CHROME());
  const basket = add(g, new THREE.CylinderGeometry(0.17, 0.14, 0.2, 12, 1, true), mat('#b99a5c', { roughness: 0.95, side: THREE.DoubleSide }), 0, 0.98, 0.72);
  basket.scale.set(1.2, 1, 0.85);
  add(g, new THREE.CylinderGeometry(0.035, 0.03, 0.06, 10).rotateX(Math.PI / 2), mat('#f6eccc', { emissive: '#ffd890', emissiveIntensity: 0.2 }), 0, 0.84, 0.58);
  const stand = tube(g, [0.05, 0.3, 0.0], [0.17, 0.0, -0.08], 0.008, CHROME());
  g.userData = {
    kind: 'bike',
    seatY,
    pose: 'pedal',
    crankY: 0.3 - seatY,
    crankZ: 0.12,
    handle: { y: 1.2 - seatY, z: 0.4 },
    lean: 0.06, // đỗ chống chân thì hơi nghiêng
    stand,
    tick(dist) {
      for (const w of wheels) w.rotation.x += dist / R;
      crank.rotation.x += dist / 0.55;
    },
    crankAngle: () => crank.rotation.x,
  };
  return g;
}

// ---------- Hình người điều khiển giản lược (dùng khi xe chở người chơi khác: không có nhân vật bác tài thật) ----------
function dummyDriver(parent, y, z, { pedal = false } = {}) {
  const g = new THREE.Group();
  g.position.set(0, y, z);
  parent.add(g);
  const shirt = mat('#e8e1cf', { roughness: 0.9 }), skin = mat('#e9b98c', { roughness: 0.7 });
  add(g, new THREE.CylinderGeometry(0.28, 0.4, 0.4, 14), mat('#2b2826', { roughness: 0.9 }), 0, 0.2, 0);
  add(g, new THREE.CylinderGeometry(0.24, 0.29, 0.44, 14), shirt, 0, 0.62, 0);
  add(g, new THREE.SphereGeometry(0.34, 16, 12), skin, 0, 1.18, 0);
  const non = add(g, new THREE.ConeGeometry(0.62, 0.38, 20, 1, true), mat('#e3cf98', { roughness: 0.9, side: THREE.DoubleSide }), 0, 1.6, 0);
  non.castShadow = true;
  for (const s of [-1, 1]) {
    const arm = add(g, new THREE.CylinderGeometry(0.07, 0.1, 0.38, 8), shirt, s * 0.3, 0.68, 0.18);
    arm.rotation.x = -1.2;
    if (pedal) add(g, new THREE.SphereGeometry(0.09, 8, 6), mat('#3d3833'), s * 0.13, -0.38, 0.15);
  }
  return g;
}

// ---------- Xích lô: ghế khách phía trước có mui xếp, hai bánh trước, người đạp ngồi yên cao phía sau ----------
export function makeCyclo({ dummy = false, color = '#2f5a7a' } = {}) {
  const g = new THREE.Group();
  const paint = mat(color, { roughness: 0.4, metalness: 0.3 });
  const R = 0.32, seatY = 0.78;
  const wheels = [wheel(g, 0, R, -0.42, R), wheel(g, -0.56, 0.3, 1.25, 0.3), wheel(g, 0.56, 0.3, 1.25, 0.3)];
  const crank = crankset(g, 0.32, 0.12);
  // khung sau (như xe đạp) nối vào thùng ghế phía trước
  tube(g, [0, 0.32, 0.12], [0, seatY - 0.04, -0.03], 0.022, BLACK());
  tube(g, [0, 0.32, 0.12], [0, 0.58, 0.72], 0.026, BLACK());
  tube(g, [0, seatY - 0.07, -0.02], [0, 0.7, 0.62], 0.022, BLACK());
  for (const s of [-1, 1]) {
    tube(g, [s * 0.04, 0.32, 0.12], [s * 0.04, R, -0.42], 0.012, BLACK());
    tube(g, [s * 0.04, seatY - 0.06, -0.02], [s * 0.04, R, -0.42], 0.011, BLACK());
  }
  add(g, new THREE.SphereGeometry(0.11, 12, 8), mat('#3a2418', { roughness: 0.5 }), 0, seatY, -0.04).scale.set(0.9, 0.35, 1.4);
  // thùng ghế khách: sàn để chân, ghế đệm, tựa lưng, hai tay vịn, trục bánh trước
  tube(g, [-0.62, 0.3, 1.25], [0.62, 0.3, 1.25], 0.025, BLACK());
  const body = new THREE.Group();
  g.add(body);
  add(body, new THREE.BoxGeometry(0.95, 0.06, 0.55), paint, 0, 0.36, 1.42); // sàn để chân
  add(body, new THREE.BoxGeometry(0.95, 0.42, 0.06), paint, 0, 0.55, 1.7); // tấm chắn trước
  add(body, new THREE.BoxGeometry(0.95, 0.12, 0.62), mat('#7a2a22', { roughness: 0.8 }), 0, 0.62, 1.0); // đệm ghế
  add(body, new THREE.BoxGeometry(0.95, 0.5, 0.08), paint, 0, 0.92, 0.7); // tựa lưng
  add(body, new THREE.BoxGeometry(0.85, 0.42, 0.04), mat('#7a2a22', { roughness: 0.8 }), 0, 0.92, 0.75);
  for (const s of [-1, 1]) {
    add(body, new THREE.BoxGeometry(0.06, 0.55, 0.95), paint, s * 0.5, 0.6, 1.2); // thành ghế
    add(body, new THREE.BoxGeometry(0.08, 0.05, 0.75), CHROME(), s * 0.5, 0.9, 1.1); // tay vịn
    tube(body, [s * 0.5, 0.36, 1.6], [s * 0.56, 0.3, 1.25], 0.015, BLACK());
  }
  // mui xếp (gấp lại phía sau ghế): bốn vòng cung và tấm vải bạt
  for (let k = 0; k < 4; k++) {
    const arc = add(body, new THREE.TorusGeometry(0.5, 0.012, 4, 14, Math.PI), BLACK(), 0, 0.92, 0.68 - k * 0.04);
    arc.rotation.x = -0.2 - k * 0.25;
  }
  const hood = add(body, new THREE.CylinderGeometry(0.5, 0.5, 0.22, 14, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), mat('#2a2a28', { roughness: 0.9, side: THREE.DoubleSide }), 0, 0.98, 0.58);
  hood.rotation.x = -0.7;
  // ghi-đông người đạp (ngay sau lưng ghế khách), chuông, đèn
  tube(g, [0, 0.7, 0.62], [0, 1.18, 0.5], 0.02, CHROME());
  tube(g, [-0.32, 1.18, 0.48], [0.32, 1.18, 0.48], 0.016, CHROME());
  add(g, new THREE.SphereGeometry(0.03, 10, 8), CHROME(), 0.22, 1.22, 0.48);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.04, 0.035, 0.06, 10).rotateX(Math.PI / 2), mat('#f6eccc', { emissive: '#ffd890', emissiveIntensity: 0.25 }), s * 0.42, 0.5, 1.72);
  if (dummy) dummyDriver(g, seatY - 0.04, 0, { pedal: true });
  g.userData = {
    kind: 'cyclo',
    seatY,
    pose: 'pedal',
    crankY: 0.32 - seatY,
    crankZ: 0.12,
    handle: { y: 1.18 - seatY, z: 0.4 },
    passenger: { x: 0, y: 0.68, z: 1.0 },
    tick(dist) {
      for (const w of wheels) w.rotation.x += dist / R;
      crank.rotation.x += dist / 0.6;
    },
    crankAngle: () => crank.rotation.x,
  };
  return g;
}

// ---------- Con ngựa thồ (ngựa ta nhỏ con): thân, cổ, đầu, bờm, đuôi, bốn chân hai đốt có móng, bộ cương ----------
function makeHorse(parent, z0) {
  const h = new THREE.Group();
  h.position.set(0, 0, z0);
  h.scale.setScalar(1.3); // ngựa ta cao tới vai người lớn
  parent.add(h);
  const coat = mat('#7a4a2a', { roughness: 0.75 }), dark = mat('#2a1a12', { roughness: 0.8 }), hoof = mat('#2b2420', { roughness: 0.6 });
  const leather = mat('#3a2216', { roughness: 0.6 }), brass = mat('#c9973f', { metalness: 0.8, roughness: 0.3 });
  const body = new THREE.Group();
  body.position.y = 1.0;
  h.add(body);
  const torso = add(body, new THREE.SphereGeometry(0.42, 18, 14), coat, 0, 0, 0);
  torso.scale.set(0.82, 0.86, 1.75);
  add(body, new THREE.SphereGeometry(0.38, 14, 12), coat, 0, 0.04, 0.42).scale.set(0.9, 0.95, 0.9); // ngực
  add(body, new THREE.SphereGeometry(0.37, 14, 12), coat, 0, 0.06, -0.48).scale.set(0.95, 0.9, 0.95); // mông
  // cổ và đầu
  const neck = new THREE.Group();
  neck.position.set(0, 0.22, 0.58);
  neck.rotation.x = 0.6; // cổ vươn về phía trước
  body.add(neck);
  add(neck, new THREE.CylinderGeometry(0.15, 0.25, 0.7, 12), coat, 0, 0.32, 0);
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.04);
  head.rotation.x = 1.55; // đầu chúi xuống trước
  neck.add(head);
  add(head, new THREE.CylinderGeometry(0.1, 0.15, 0.55, 12), coat, 0, 0.22, 0);
  add(head, new THREE.SphereGeometry(0.11, 12, 10), dark, 0, 0.5, 0.02).scale.set(1, 0.8, 1.1); // mõm
  for (const s of [-1, 1]) {
    add(head, new THREE.ConeGeometry(0.045, 0.16, 6), coat, s * 0.07, -0.08, -0.1).rotation.x = -0.4; // tai
    add(head, new THREE.SphereGeometry(0.025, 8, 6), dark, s * 0.11, 0.06, -0.05); // mắt
    add(head, new THREE.SphereGeometry(0.016, 6, 4), dark, s * 0.06, 0.6, 0.05); // lỗ mũi
  }
  // bộ dàm cương: dây đầu, hàm thiếc
  add(head, new THREE.TorusGeometry(0.13, 0.012, 4, 14).rotateY(Math.PI / 2), leather, 0, 0.32, 0.0);
  add(head, new THREE.TorusGeometry(0.15, 0.012, 4, 14), leather, 0, 0.08, 0.0).rotation.x = Math.PI / 2;
  add(head, new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6).rotateZ(Math.PI / 2), brass, 0, 0.44, 0.02);
  // bờm dọc gáy
  for (let k = 0; k < 9; k++) {
    const mn = add(neck, new THREE.BoxGeometry(0.04, 0.16, 0.08), dark, 0, 0.08 + k * 0.075, -0.17 + k * 0.012);
    mn.rotation.x = -0.4;
  }
  // vòng cổ (ách) và dây yên
  const collar = add(body, new THREE.TorusGeometry(0.27, 0.06, 8, 18), leather, 0, 0.15, 0.62);
  collar.rotation.x = -Math.PI / 2 + 0.6;
  add(body, new THREE.TorusGeometry(0.4, 0.035, 6, 20).rotateY(Math.PI / 2), leather, 0, 0, 0.05).scale.set(1, 1.05, 0.75);
  add(body, new THREE.BoxGeometry(0.52, 0.06, 0.4), mat('#8a2a1c', { roughness: 0.8 }), 0, 0.38, 0.05); // đệm lưng
  for (let k = 0; k < 3; k++) add(body, new THREE.SphereGeometry(0.03, 6, 4), brass, 0, 0.36 - k * 0.05, 0.85 - k * 0.02);
  // đuôi
  const tail = new THREE.Group();
  tail.position.set(0, 0.2, -0.78);
  body.add(tail);
  const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.15, -0.18), new THREE.Vector3(0, -0.5, -0.22), new THREE.Vector3(0, -0.8, -0.16)]);
  add(tail, new THREE.TubeGeometry(tc, 10, 0.06, 6), dark);
  // chân: khớp vai / hông, đốt trên, khớp gối, đốt dưới, móng
  const legs = [];
  for (const [x, z, front] of [[0.2, 0.5, 1], [-0.2, 0.5, 1], [0.2, -0.52, 0], [-0.2, -0.52, 0]]) {
    const hip = new THREE.Group();
    hip.position.set(x, 0.85, z);
    h.add(hip);
    add(hip, new THREE.CylinderGeometry(0.08, 0.06, 0.45, 8), coat, 0, -0.22, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);
    add(knee, new THREE.CylinderGeometry(0.045, 0.04, 0.38, 8), coat, 0, -0.19, 0);
    add(knee, new THREE.CylinderGeometry(0.055, 0.06, 0.06, 8), hoof, 0, -0.38, 0.01);
    add(knee, new THREE.SphereGeometry(0.05, 8, 6), coat, 0, 0, 0);
    legs.push({ hip, knee, front, ph: x > 0 === !!front ? 0 : Math.PI });
  }
  let phase = 0;
  return {
    group: h,
    tick(dist, t) {
      phase += dist * 2.6;
      const moving = dist > 1e-4 ? 1 : 0;
      for (const L of legs) {
        const a = phase + L.ph;
        L.hip.rotation.x = moving * Math.sin(a) * (L.front ? 0.45 : 0.4);
        L.knee.rotation.x = moving * Math.max(0, -Math.cos(a)) * (L.front ? -0.9 : 0.8);
      }
      body.position.y = 1.0 + moving * Math.abs(Math.sin(phase)) * 0.04;
      neck.rotation.x = 0.6 + moving * Math.sin(phase * 2) * 0.05 + (1 - moving) * Math.sin(t * 0.7) * 0.04;
      tail.rotation.z = Math.sin(t * 2.1) * 0.25;
      tail.rotation.x = 0.2 + moving * 0.25;
    },
  };
}

// ---------- Xe ngựa: thùng xe gỗ hai bánh to, mui khum bằng tre phủ cói, càng xe nối vào ngựa ----------
export function makeHorseCart({ dummy = false } = {}) {
  const g = new THREE.Group();
  const seatY = 0.95;
  const R = 0.62;
  const wheels = [wheel(g, -0.88, R, -0.75, R, { spokes: 12, wood: true, tire: 0.05 }), wheel(g, 0.88, R, -0.75, R, { spokes: 12, wood: true, tire: 0.05 })];
  add(g, new THREE.CylinderGeometry(0.04, 0.04, 1.95, 8).rotateZ(Math.PI / 2), mat('#3a3a3c', { metalness: 0.6, roughness: 0.4 }), 0, R, -0.75); // trục
  // thùng xe: sàn ván, thành xe có chấn song, ghế ngang cho khách, ghế bác đánh xe ở đầu
  const bed = new THREE.Group();
  g.add(bed);
  add(bed, new THREE.BoxGeometry(1.5, 0.08, 2.0), WOOD(), 0, 0.82, -0.75);
  for (let k = 0; k < 6; k++) add(bed, new THREE.BoxGeometry(1.48, 0.01, 0.02), WOOD_D(), 0, 0.865, -1.7 + k * 0.38);
  for (const s of [-1, 1]) {
    add(bed, new THREE.BoxGeometry(0.06, 0.06, 2.0), WOOD_D(), s * 0.73, 1.2, -0.75);
    add(bed, new THREE.BoxGeometry(0.06, 0.06, 2.0), WOOD_D(), s * 0.73, 0.9, -0.75);
    for (let k = 0; k < 8; k++) add(bed, new THREE.BoxGeometry(0.04, 0.3, 0.04), WOOD_D(), s * 0.73, 1.05, -1.7 + k * 0.27);
  }
  add(bed, new THREE.BoxGeometry(1.5, 0.35, 0.06), WOOD_D(), 0, 1.04, -1.75);
  add(bed, new THREE.BoxGeometry(1.2, 0.08, 0.38), WOOD(), 0, seatY - 0.04, 0.05); // ghế bác đánh xe
  add(bed, new THREE.BoxGeometry(1.3, 0.08, 0.42), mat('#7a2a22', { roughness: 0.85 }), 0, seatY - 0.08, -0.95); // đệm ghế khách
  // mui khum: vòng tre và tấm cói
  for (let k = 0; k < 5; k++) add(bed, new THREE.TorusGeometry(0.76, 0.02, 4, 16, Math.PI), RATTAN(), 0, 1.2, -1.65 + k * 0.32);
  add(bed, new THREE.CylinderGeometry(0.75, 0.75, 1.3, 16, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), mat('#a88a52', { roughness: 1, side: THREE.DoubleSide }), 0, 1.2, -1.0);
  // càng xe
  for (const s of [-1, 1]) {
    tube(g, [s * 0.6, 0.82, 0.2], [s * 0.52, 1.15, 2.1], 0.035, WOOD());
    tube(g, [s * 0.52, 1.15, 2.1], [s * 0.44, 1.3, 2.5], 0.03, WOOD());
  }
  tube(g, [-0.6, 0.82, 0.2], [0.6, 0.82, 0.2], 0.04, WOOD());
  // đèn bão treo đầu xe
  add(g, new THREE.CylinderGeometry(0.06, 0.07, 0.16, 8), mat('#fff1c8', { emissive: '#ffb45e', emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }), 0.7, 1.32, 0.15);
  add(g, new THREE.ConeGeometry(0.08, 0.08, 8), BLACK(), 0.7, 1.44, 0.15);
  const horse = makeHorse(g, 1.72);
  // dây cương từ hàm ngựa về tay bác đánh xe
  for (const s of [-1, 1]) tube(g, [s * 0.12, 1.95, 3.3], [s * 0.2, 1.25, 0.4], 0.006, mat('#3a2216'));
  if (dummy) dummyDriver(g, seatY - 0.06, 0.05);
  g.userData = {
    kind: 'cart',
    seatY,
    pose: 'sit',
    passenger: { x: 0, y: seatY - 0.04, z: -0.95 },
    tick(dist, t) {
      for (const w of wheels) w.rotation.x += dist / R;
      horse.tick(dist, t);
    },
  };
  return g;
}

export const VEHICLE_NAMES = { bike: 'xe đạp', cyclo: 'xích lô', cart: 'xe ngựa' };
export function makeVehicle(kind, o) {
  return kind === 'bike' ? makeBicycle(o?.color) : kind === 'cyclo' ? makeCyclo(o) : makeHorseCart(o);
}
