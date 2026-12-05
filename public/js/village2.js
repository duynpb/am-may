// Phần mở rộng Làng Mây — dựng theo làng quê Bắc Bộ thời xưa:
// lũy tre xanh bao quanh làng, cổng làng xây gạch có cửa vòm và mái chồng diêm, cây đa cổ thụ đầu làng
// (bệ gạch, miếu nhỏ dưới gốc, quán nước chè xanh), điếm canh, đường gạch nghiêng, đình làng năm gian
// (sân gạch, cột đồng trụ, hồ bán nguyệt, cây đu tre), chợ làng (lều chợ, sạp hàng, hàng ngồi), trường làng
// (ba lớp học, trống trường, cây bàng, cây phượng), trạm xá (giàn phơi thuốc, lò sắc thuốc, vườn thuốc nam),
// bến nước bên sông có con đò, cánh đồng lúa hai bên đường sang làng.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { curvedRoof, dragonsOnRidge } from './arch.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export function buildVillageExtras(ctx) {
  const { scene, std, updaters, stat, pickables, m, bx, cy, flat, M, dirt, brick, GY, smokeSpots, lodAdd, T } = ctx;
  const W = ctx.VILLAGE;
  const anim = new THREE.Group(); // các vật động (con đò, cây đu, tán đa, lá tre)
  scene.add(anim);
  lodAdd(anim, W.cx, W.cz, 185);
  const moving = [];

  const C = {
    plaster: std('#e3d8bf', { roughness: 0.95 }),
    plasterOld: std('#cbbd9c', { roughness: 0.97 }),
    lime: std('#efe9d8', { roughness: 0.95 }),
    moss: std('#6f7454', { roughness: 1 }),
    brickR: std('#9c4f35', { roughness: 0.9 }),
    lacquer: std('#7d2217', { roughness: 0.4 }),
    lacquerD: std('#561710', { roughness: 0.45 }),
    gold: std('#c9973f', { metalness: 0.75, roughness: 0.35 }),
    bronze: std('#7c5a32', { metalness: 0.8, roughness: 0.4 }),
    column: std('#5e3d27', { roughness: 0.6 }),
    darkWood: std('#2e1c12', { roughness: 0.75 }),
    teal: std('#3e6b66', { roughness: 0.7 }),
    bamboo: std('#a8995c', { roughness: 0.85 }),
    bambooG: std('#7d9a4c', { roughness: 0.6 }),
    rattan: std('#b99a5c', { roughness: 0.95 }),
    clay: std('#9a5a36', { roughness: 0.7 }),
    clayD: std('#5e3a26', { roughness: 0.6 }),
    white: std('#f4f1e8', { roughness: 0.9 }),
    net: new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
    board: std('#2f3a33', { roughness: 0.9 }),
    leafG: std('#4a7a34', { roughness: 0.85 }),
    leafL: std('#6f9a3e', { roughness: 0.85 }),
    red: std('#b8322a', { roughness: 0.6 }),
    rice: std('#efe8d6', { roughness: 0.9 }),
    fish: std('#aab4b8', { roughness: 0.35, metalness: 0.3 }),
    orange: std('#e9902a', { roughness: 0.6 }),
    yellow: std('#e8c53a', { roughness: 0.6 }),
    water: new THREE.MeshStandardMaterial({ color: '#2e5c63', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.82 }),
    mud: std('#6f5f42', { roughness: 1 }),
    stone: M.stone,
    tile: M.tile,
    ridge: M.ridge,
    thatch: M.thatch,
    thatchD: M.thatchDark,
  };
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  // hộp vô hình để bấm vào (mô hình chi tiết vẫn được gộp chung cho nhẹ)
  const hit = (task, w, h, d, x, y, z, extra = {}) => {
    const g = new THREE.Group();
    g.userData = { kind: 'village', task, ...extra };
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
    b.position.set(x, y, z);
    g.add(b);
    scene.add(g);
    pickables.push(g);
    return g;
  };
  // nhóm con có toạ độ riêng (gắn vào nhóm đứng yên để được gộp)
  const grp = (x, z, ry = 0, y = GY) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    stat.add(g);
    return g;
  };
  const board = (lines, w, h, mat = null, o = {}) => mat ?? new THREE.MeshStandardMaterial({ map: T.boardTexture(lines, o), roughness: 0.45 });
  const plane = (w, h, mat, x, y, z, parent, ry = 0) => {
    const p = m(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, false);
    p.rotation.y = ry;
    return p;
  };
  // mái hai dốc đơn giản: nóc chạy theo trục x của nhóm, dốc về hai phía z
  function gableRoof(g, len, half, rise, yEave, mat, { thick = 0.14, ridge = true, over = 0.4 } = {}) {
    const th = Math.atan2(rise, half), L = Math.hypot(half, rise) + over;
    for (const s of [-1, 1]) {
      const r = bx(len, thick, L, mat, 0, yEave + rise / 2, (s * half) / 2, g);
      r.rotation.x = s * th;
    }
    if (ridge) bx(len + 0.2, 0.24, 0.3, mat === C.thatch ? C.thatchD : C.ridge, 0, yEave + rise + 0.08, 0, g);
  }
  // vách đầu hồi tam giác (trong mặt phẳng x = const của nhóm)
  function gable(g, x, half, rise, yEave, mat) {
    const sh = new THREE.Shape();
    sh.moveTo(-half, 0);
    sh.lineTo(half, 0);
    sh.lineTo(0, rise);
    sh.closePath();
    const o = m(new THREE.ShapeGeometry(sh), mat, x, yEave, 0, g);
    o.rotation.y = Math.PI / 2;
    const b = m(new THREE.ShapeGeometry(sh), mat, x, yEave, 0, g);
    b.rotation.y = -Math.PI / 2;
  }
  // ống cong thuôn dần (cành, rễ cây)
  const taper = (pts, r0, r1, seg = 8, n = 12) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, n, 1, seg, false);
    const p = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      curve.getPointAt(i / n, c);
      const r = r0 + (r1 - r0) * (i / n);
      for (let j = 0; j <= seg; j++) {
        const k = i * (seg + 1) + j;
        v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    return geo;
  };

  // =====================================================================
  // Đường gạch nghiêng: từ cổng vào giữa làng, đường giữa làng; lối đất rẽ vào đình, chợ, trường, trạm xá
  // =====================================================================
  {
    const L = W.lane, S = W.street;
    flat(L.x1 - L.x0, L.z1 - L.z0, brick, (L.x0 + L.x1) / 2, (L.z0 + L.z1) / 2, GY + 0.028);
    flat(S.x1 - S.x0, W.z1 - S.z0, brick, (S.x0 + S.x1) / 2, (S.z0 + W.z1) / 2, GY + 0.029);
    // gạch chỉ dựng nghiêng hai bên mép đường
    for (const z of [L.z0 - 0.1, L.z1 + 0.1]) bx(L.x1 - L.x0, 0.08, 0.14, C.brickR, (L.x0 + L.x1) / 2, GY + 0.04, z);
    for (const x of [S.x0 - 0.1, S.x1 + 0.1]) bx(0.14, 0.08, W.z1 - S.z0, C.brickR, x, GY + 0.04, (S.z0 + W.z1) / 2);
    flat(6, 4, dirt, 163, -70.5, GY + 0.022); // lối vào sân đình
    flat(5, 4, dirt, 172.5, -78.5, GY + 0.022); // lối vào chợ
    flat(5, 18, dirt, 141.5 + 20.5 / 2 + 2.5, 70, GY + 0.021); // ra sân trường
    flat(4, 6, dirt, 172, 70, GY + 0.022); // ra trạm xá
    flat(2.4, 13, dirt, 141, -55, GY + 0.022); // lối từ cây đa lên sân đình
    flat(3, 5, dirt, 131.5, -28.5, GY + 0.022); // trước điếm canh
  }

  // =====================================================================
  // Lũy tre xanh bao quanh làng (chừa chỗ cổng làng và lối ra bến nước)
  // =====================================================================
  {
    const spots = [];
    const edge = (ax, az, bx2, bz, out) => {
      const L = Math.hypot(bx2 - ax, bz - az), n = Math.round(L / 3.1);
      for (let i = 0; i <= n; i++) {
        const x = ax + ((bx2 - ax) * i) / n + rnd(-0.5, 0.5) * Math.abs(out[1]) + out[0] * rnd(-0.4, 0.6);
        const z = az + ((bz - az) * i) / n + rnd(-0.5, 0.5) * Math.abs(out[0]) + out[1] * rnd(-0.4, 0.6);
        if (Math.abs(x - W.gate.x) < 7.5 && Math.abs(z - W.gate.z) < 6.5) continue; // cổng làng
        if (z > W.z1 - 3 && x > 161 && x < 175) continue; // lối ra bến nước
        spots.push([x, z, out]);
      }
    };
    const x0 = W.x0 + 0.8, x1 = W.x1 - 0.8, z0 = W.z0 + 0.8, z1 = W.z1 - 0.8;
    edge(x0, z0, x0, z1, [-1, 0]);
    edge(x1, z0, x1, z1, [1, 0]);
    edge(x0, z0, x1, z0, [0, -1]);
    edge(x0, z1, x1, z1, [0, 1]);
    // bụi tre hai bên bến nước
    for (const [x, z] of [[160, 98], [176, 99], [158, 101.5], [178, 102.5]]) spots.push([x, z, [0, 1]]);
    const per = 9;
    const stalkGeo = new THREE.CylinderGeometry(0.045, 0.075, 1, 5).translate(0, 0.5, 0);
    const stalks = new THREE.InstancedMesh(stalkGeo, C.bambooG, spots.length * per);
    const leafMat = new THREE.MeshStandardMaterial({ map: T.bambooLeaves(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
    const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 3), leafMat, spots.length * 8);
    const o = new THREE.Object3D(), up = new THREE.Vector3();
    let si = 0, li = 0;
    for (const [x, z, out] of spots) {
      const H = rnd(8, 12.5);
      for (let k = 0; k < per; k++) {
        const a = rnd(0, Math.PI * 2), r = rnd(0, 0.55);
        const lean = rnd(0.04, 0.2);
        o.position.set(x + Math.cos(a) * r, GY - 0.05, z + Math.sin(a) * r);
        // nghiêng ra ngoài làng và tỏa ra quanh khóm, ngọn tre cong rủ
        o.rotation.set(Math.sin(a) * lean * 0.6 + out[1] * lean, 0, -(Math.cos(a) * lean * 0.6 + out[0] * lean));
        o.scale.set(1, H * rnd(0.75, 1.05), 1);
        o.updateMatrix();
        stalks.setMatrixAt(si++, o.matrix);
      }
      for (let k = 0; k < 8; k++) {
        up.set(out[0] * rnd(0.2, 1.8) + rnd(-1.2, 1.2), rnd(H * 0.45, H * 0.95), out[1] * rnd(0.2, 1.8) + rnd(-1.2, 1.2));
        o.position.set(x + up.x, GY + up.y, z + up.z);
        o.rotation.set(rnd(-0.5, 0.5), rnd(0, Math.PI), rnd(-0.4, 0.4));
        o.scale.setScalar(rnd(0.9, 1.5));
        o.updateMatrix();
        leaves.setMatrixAt(li++, o.matrix);
      }
    }
    stalks.castShadow = true;
    leaves.castShadow = true;
    scene.add(stalks);
    anim.add(leaves);
    moving.push((t) => (leaves.rotation.z = Math.sin(t * 0.55) * 0.0025));
  }

  // =====================================================================
  // Cổng làng: khối cửa vòm xây gạch trát vữa, mái chồng diêm hai tầng, hai cánh tường, hai trụ biểu
  // có lồng đèn trên đỉnh, câu đối hai bên, biển tên "LÀNG MÂY", cánh cổng gỗ mở vào trong.
  // Toạ độ trong nhóm: bề ngang cổng theo trục x của nhóm (= trục bắc – nam), đường đi qua theo trục z.
  // =====================================================================
  {
    const G = W.gate;
    const g = grp(G.x, G.z, Math.PI / 2);
    const D = 2.6; // bề dày khối cổng
    bx(12.2, 0.28, D + 0.8, C.stone, 0, 0.14, 0, g); // nền đá
    // khối giữa có lỗ cửa vòm
    const sh = new THREE.Shape();
    sh.moveTo(-2.75, 0);
    sh.lineTo(2.75, 0);
    sh.lineTo(2.75, 5.0);
    sh.lineTo(-2.75, 5.0);
    sh.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-1.6, 0);
    hole.lineTo(-1.6, 2.4);
    hole.absarc(0, 2.4, 1.6, Math.PI, 0, true);
    hole.lineTo(1.6, 0);
    hole.closePath();
    sh.holes.push(hole);
    const body = m(new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 18 }), C.plaster, 0, 0.28, -D / 2, g);
    body.scale.y = 1;
    // chân tường rêu phong, gờ chỉ ngang, diềm trên
    for (const s of [-1, 1]) {
      bx(1.2, 0.5, D + 0.06, C.moss, s * 2.17, 0.53, 0, g);
      bx(0.26, 2.4, D + 0.08, C.brickR, s * 1.73, 0.28 + 1.2, 0, g); // đố gạch hai bên lòng cửa
    }
    bx(5.9, 0.18, D + 0.2, C.plasterOld, 0, 0.28 + 4.15, 0, g);
    bx(6.1, 0.28, D + 0.3, C.plasterOld, 0, 0.28 + 5.05, 0, g);
    // viền vòm gạch hai mặt
    for (const s of [-1, 1]) {
      const ring = m(new THREE.RingGeometry(1.6, 1.9, 24, 1, 0, Math.PI), C.brickR, 0, 0.28 + 2.4, s * (D / 2 + 0.012), g, false);
      if (s < 0) ring.rotation.y = Math.PI;
    }
    // biển tên hai mặt: khung gỗ sơn son, chữ thiếp vàng
    const sign = board(['LÀNG MÂY'], 2.7, 0.78, null, { w: 1024, h: 300, size: 150 });
    for (const s of [-1, 1]) {
      bx(2.95, 0.98, 0.1, C.lacquerD, 0, 0.28 + 4.62, s * (D / 2 + 0.05), g);
      plane(2.7, 0.78, sign, 0, 0.28 + 4.62, s * (D / 2 + 0.11), g, s > 0 ? 0 : Math.PI);
    }
    // cánh cổng gỗ lim mở ép vào hai bên lòng cửa, có đinh đồng
    for (const s of [-1, 1]) {
      bx(0.09, 3.0, 1.45, C.darkWood, s * 1.5, 0.28 + 1.5, -0.45, g);
      for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) bx(0.03, 0.06, 0.06, C.gold, s * 1.44, 0.28 + 0.5 + k * 0.7, -0.95 + j * 0.5, g);
    }
    // mái chồng diêm: tầng dưới, tầng diêm có ô cửa tròn, tầng trên; hồ lô trên nóc
    // mái dựng to gấp đôi rồi thu nhỏ một nửa, để đầu đao cong vừa tầm với cổng nhỏ
    const sroof = (y, hx, hz, h, sh, lift) => {
      const rg = new THREE.Group();
      rg.position.y = y;
      rg.scale.setScalar(0.5);
      g.add(rg);
      const r = curvedRoof(rg, 0, 0, 0, hx * 2, hz * 2, h * 2, sh * 2, { lift: lift * 2 });
      return { yTop: y + r.yTop * 0.5 };
    };
    const r1 = sroof(0.28 + 5.2, 3.7, 2.05, 0.75, 1.0, 0.45);
    bx(3.0, 0.95, 1.5, C.plaster, 0, r1.yTop + 0.3, 0, g);
    for (const s of [-1, 1]) {
      const c = m(new THREE.CircleGeometry(0.26, 16), C.darkWood, 0, r1.yTop + 0.32, s * 0.76, g, false);
      if (s < 0) c.rotation.y = Math.PI;
      for (const dx of [-0.9, 0.9]) {
        const c2 = m(new THREE.CircleGeometry(0.17, 12), C.darkWood, dx, r1.yTop + 0.32, s * 0.76, g, false);
        if (s < 0) c2.rotation.y = Math.PI;
      }
    }
    const r2 = sroof(r1.yTop + 0.72, 2.7, 1.45, 0.85, 0.85, 0.4);
    m(new THREE.SphereGeometry(0.2, 12, 10), C.gold, 0, r2.yTop + 0.65, 0, g);
    m(new THREE.SphereGeometry(0.13, 12, 10), C.gold, 0, r2.yTop + 0.92, 0, g);
    m(new THREE.ConeGeometry(0.05, 0.25, 8), C.gold, 0, r2.yTop + 1.12, 0, g);
    // hai cánh tường thấp, mỗi bên có ô thoáng tròn hoa chanh, đỉnh tường lợp ngói
    for (const s of [-1, 1]) {
      const cx = s * 3.95;
      bx(2.4, 3.0, 1.1, C.plaster, cx, 0.28 + 1.5, 0, g);
      bx(2.4, 0.5, 1.14, C.moss, cx, 0.28 + 0.25, 0, g);
      bx(2.6, 0.16, 1.3, C.plasterOld, cx, 0.28 + 3.08, 0, g);
      for (const k of [-1, 1]) {
        const t = bx(2.6, 0.08, 0.85, C.tile, cx, 0.28 + 3.33, k * 0.33, g);
        t.rotation.x = k * 0.55;
      }
      bx(2.7, 0.14, 0.18, C.ridge, cx, 0.28 + 3.5, 0, g);
      for (const k of [-1, 1]) {
        const c = m(new THREE.RingGeometry(0.28, 0.42, 20), C.brickR, cx, 0.28 + 1.9, k * 0.56, g, false);
        if (k < 0) c.rotation.y = Math.PI;
        const c2 = m(new THREE.CircleGeometry(0.28, 20), C.darkWood, cx, 0.28 + 1.9, k * 0.555, g, false);
        if (k < 0) c2.rotation.y = Math.PI;
        for (const a of [0, Math.PI / 2]) {
          const bar = bx(0.56, 0.05, 0.03, C.brickR, cx, 0.28 + 1.9, k * 0.565, g);
          bar.rotation.z = a + Math.PI / 4;
        }
      }
      // trụ biểu: thân vuông, đầu lồng đèn, hồ lô trên chóp, câu đối hai mặt
      const px = s * 5.55;
      bx(1.05, 0.55, 1.05, C.plasterOld, px, 0.28 + 0.27, 0, g);
      bx(0.78, 4.4, 0.78, C.plaster, px, 0.28 + 2.75, 0, g);
      bx(0.98, 0.18, 0.98, C.plasterOld, px, 0.28 + 4.95, 0, g);
      bx(0.62, 0.72, 0.62, C.plaster, px, 0.28 + 5.4, 0, g);
      for (const k of [-1, 1]) {
        bx(0.3, 0.42, 0.02, C.darkWood, px, 0.28 + 5.42, k * 0.32, g);
        bx(0.02, 0.42, 0.3, C.darkWood, px + k * 0.32, 0.28 + 5.42, 0, g);
      }
      bx(0.86, 0.12, 0.86, C.plasterOld, px, 0.28 + 5.82, 0, g);
      const cap = m(new THREE.ConeGeometry(0.62, 0.55, 4), C.tile, px, 0.28 + 6.15, 0, g);
      cap.rotation.y = Math.PI / 4;
      m(new THREE.SphereGeometry(0.12, 10, 8), C.gold, px, 0.28 + 6.5, 0, g);
      m(new THREE.SphereGeometry(0.08, 10, 8), C.gold, px, 0.28 + 6.66, 0, g);
    }
    const left = board(['PHONG', 'ĐIỀU', 'VŨ', 'THUẬN'], 0.5, 2.6, null, { w: 220, h: 1100, size: 130 });
    const right = board(['QUỐC', 'THÁI', 'DÂN', 'AN'], 0.5, 2.6, null, { w: 220, h: 1100, size: 130 });
    for (const k of [-1, 1]) {
      // mặt ngoài làng (z âm của nhóm) và mặt trong làng
      for (const s of [-1, 1]) plane(0.5, 2.6, s * k > 0 ? left : right, s * 5.55, 0.28 + 2.9, k * 0.4, g, k > 0 ? 0 : Math.PI);
      for (const s of [-1, 1]) plane(0.42, 1.9, s * k > 0 ? left : right, s * 2.2, 0.28 + 2.2, k * (D / 2 + 0.013), g, k > 0 ? 0 : Math.PI);
    }
  }

  // =====================================================================
  // Cây đa cổ thụ đầu làng: nhiều gốc quấn, rễ bạnh, rễ phụ buông, tán xòe rộng; bệ gạch, miếu nhỏ, ghế đá
  // =====================================================================
  {
    const B = W.banyan, K = 1.35;
    const barkM = std('#ffffff', { map: T.bark(), roughness: 0.95 });
    const P = (x, y, z) => new THREE.Vector3(B.x + x, GY + y, B.z + z);
    const UP = new THREE.Vector3(0, 1, 0);
    // bệ gạch tròn quanh gốc
    m(new THREE.CylinderGeometry(2.4, 2.5, 0.45, 28, 1, true), C.brickR, B.x, GY + 0.225, B.z, stat);
    const top = m(new THREE.RingGeometry(1.0, 2.5, 28), C.stone, B.x, GY + 0.455, B.z, stat, false);
    top.rotation.x = -Math.PI / 2;
    const soil = m(new THREE.CircleGeometry(1.05, 20), C.mud, B.x, GY + 0.44, B.z, stat, false);
    soil.rotation.x = -Math.PI / 2;
    m(taper([P(0, -0.1, 0), P(0.05, 2.6, 0), P(0, 5.6, 0.05)], 0.8, 0.55, 12, 8), barkM);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(0.55, 0.78);
      const pts = [];
      for (let k = 0; k <= 5; k++) {
        const t = k / 5, tw = a + t * 1.3;
        const rr = r * (1 - 0.4 * t) + 0.25 * t * t;
        pts.push(P(Math.cos(tw) * rr, -0.1 + t * 5.5, Math.sin(tw) * rr));
      }
      m(taper(pts, rnd(0.36, 0.48), rnd(0.24, 0.32), 9, 14), barkM);
    }
    // rễ bạnh trườn qua thành bệ xuống đất
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + rnd(-0.15, 0.15), L = rnd(1.8, 2.8), bend = rnd(-0.25, 0.25);
      const pts = [0, 0.3, 0.6, 0.85, 1].map((t) => {
        const aa = a + bend * t, rr = 0.6 + t * L;
        return P(Math.cos(aa) * rr, (rr < 2.45 ? 0.45 : 0) + 0.7 * (1 - t) ** 2 + 0.03, Math.sin(aa) * rr);
      });
      m(taper(pts, rnd(0.3, 0.4), 0.05, 7, 12), barkM);
    }
    const tips = [], hang = [];
    function limb(p0, dir, len, r, depth) {
      const pts = [p0.clone()];
      const d = dir.clone();
      let p = p0.clone();
      for (let k = 1; k <= 4; k++) {
        d.x += rnd(-0.15, 0.15);
        d.z += rnd(-0.15, 0.15);
        d.y += rnd(-0.1, 0.08);
        d.normalize();
        p = p.clone().addScaledVector(d, len / 4);
        pts.push(p);
      }
      const r1 = r * 0.55;
      m(taper(pts, r, r1, depth > 1 ? 9 : 6, depth > 1 ? 14 : 8), barkM);
      if (depth >= 1) for (let k = 1; k < pts.length; k++) if (Math.random() < 0.85) hang.push(pts[k].clone().lerp(pts[k - 1], Math.random()));
      tips.push(p);
      if (depth === 0) return;
      const n = depth > 1 ? 3 : 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const nd = d.clone().applyAxisAngle(UP, rnd(-0.75, 0.75));
        nd.y += rnd(0.05, 0.3);
        limb(p, nd.normalize(), len * rnd(0.55, 0.7), r1, depth - 1);
      }
    }
    for (let i = 0; i < 9; i++) {
      const a2 = (i / 9) * Math.PI * 2 + rnd(-0.15, 0.15);
      const dir = new THREE.Vector3(Math.cos(a2), rnd(0.28, 0.42), Math.sin(a2)).normalize();
      limb(P(Math.cos(a2) * 0.35, rnd(4.6, 5.5), Math.sin(a2) * 0.35), dir, rnd(4.6, 5.8) * (K / 1.25), rnd(0.34, 0.42), 2);
    }
    // rễ phụ: gần gốc vài rễ to cắm đất thành cột, xa hơn là chùm rễ mảnh buông lơ lửng
    let pillars = 0;
    for (const h of hang) {
      const dx = h.x - B.x, dz = h.z - B.z, dist = Math.hypot(dx, dz);
      if (dist < 1.4) continue;
      if (dist > 2.7 && dist < 6 && pillars < 7 && Math.random() < 0.35 && !(dz > 2 && Math.abs(dx) < 3)) {
        pillars++;
        const top2 = h.y - GY;
        m(taper([P(dx, top2, dz), P(dx + rnd(-0.1, 0.1), top2 * 0.5, dz + rnd(-0.1, 0.1)), P(dx + rnd(-0.15, 0.15), -0.05, dz + rnd(-0.15, 0.15))], 0.06, rnd(0.11, 0.18), 6, 6), barkM);
        continue;
      }
      for (let s = 0, n = 1 + Math.floor(rnd(0, 3)); s < n; s++) {
        const x = dx + rnd(-0.25, 0.25), z = dz + rnd(-0.25, 0.25);
        const bottom = Math.max(2.6, h.y - GY - rnd(1.2, 3.8));
        if (h.y - GY - bottom < 0.4) continue;
        m(taper([P(x, h.y - GY, z), P(x + rnd(-0.05, 0.05), (h.y - GY + bottom) / 2, z + rnd(-0.05, 0.05)), P(x + rnd(-0.08, 0.08), bottom, z + rnd(-0.08, 0.08))], rnd(0.02, 0.035), 0.008, 4, 5), barkM, 0, 0, 0, stat, false);
      }
    }
    // tán lá
    const crown = new THREE.Group();
    crown.position.set(B.x, GY, B.z);
    anim.add(crown);
    const cardMat = new THREE.MeshStandardMaterial({ map: T.banyanLeaves(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 });
    const spots = [];
    for (const t of tips) for (let k = 0; k < 4; k++) spots.push([t.x - B.x + rnd(-1.2, 1.2), t.y - GY + rnd(-0.4, 1.1), t.z - B.z + rnd(-1.2, 1.2)]);
    for (let i = 0; i < 300; i++) {
      const a = rnd(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 8.8;
      spots.push([Math.cos(a) * r, 8.2 + 3.6 * Math.sqrt(Math.max(0, 1 - (r / 9.3) ** 2)) + rnd(-0.7, 0.5), Math.sin(a) * r]);
    }
    const cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6), cardMat, spots.length);
    const o = new THREE.Object3D(), tint = new THREE.Color();
    spots.forEach(([x, y, z], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rnd(-0.9, 0.9) - 0.6, rnd(0, Math.PI), rnd(-0.5, 0.5));
      o.scale.setScalar(rnd(0.85, 1.35));
      o.updateMatrix();
      cards.setMatrixAt(i, o.matrix);
      cards.setColorAt(i, tint.setHSL(0, 0, y > 10.5 ? rnd(0.95, 1.1) : rnd(0.7, 0.9)));
    });
    cards.castShadow = true;
    cards.receiveShadow = true;
    crown.add(cards);
    moving.push((t) => {
      crown.rotation.z = Math.sin(t * 0.5) * 0.004;
      crown.rotation.x = Math.sin(t * 0.37 + 1) * 0.003;
    });
    // miếu nhỏ thờ thần cây dưới gốc (phía bắc), bát hương, ghế đá ba phía
    const mg = grp(B.x, B.z - 2.05, 0, GY + 0.45);
    bx(0.9, 0.12, 0.7, C.stone, 0, 0.06, 0, mg);
    bx(0.8, 0.75, 0.6, C.plaster, 0, 0.5, 0, mg);
    bx(0.42, 0.45, 0.02, C.lacquer, 0, 0.45, 0.31, mg);
    for (const s of [-1, 1]) {
      const r = bx(1.0, 0.06, 0.48, C.tile, 0, 0.98, s * 0.17, mg);
      r.rotation.x = s * 0.6;
    }
    cy(0.07, 0.06, 0.08, C.bronze, 0, 0.2, 0.42, mg, 10);
    for (const k of [-1, 0, 1]) cy(0.006, 0.006, 0.22, C.red, k * 0.02, 0.33, 0.42, mg, 4);
    for (const [dx, dz, ry] of [[3.6, 0.6, Math.PI / 2], [-3.4, 0.4, Math.PI / 2], [0.4, 3.5, 0]]) {
      const sg = grp(B.x + dx, B.z + dz, ry);
      bx(2.0, 0.12, 0.55, C.stone, 0, 0.46, 0, sg);
      for (const k of [-0.75, 0.75]) bx(0.2, 0.4, 0.45, C.stone, k, 0.2, 0, sg);
    }
  }

  // =====================================================================
  // Quán nước chè xanh dưới gốc đa: lều mái rạ dựa, chõng tre, ấm tích ủ trong giỏ, bát, lọ kẹo lạc, nải chuối
  // =====================================================================
  {
    const Q = W.tea;
    const g = grp(Q.x, Q.z);
    for (const [x, z, h] of [[-1.8, -1.6, 2.5], [1.8, -1.6, 2.5], [-1.8, 0.9, 1.85], [1.8, 0.9, 1.85]]) cy(0.05, 0.06, h, C.bamboo, x, h / 2, z, g, 6);
    const r = bx(4.2, 0.22, 3.2, C.thatch, 0, 2.2, -0.35, g);
    r.rotation.x = 0.24;
    bx(3.7, 0.06, 0.06, C.bamboo, 0, 1.8, 0.9, g);
    // chõng tre
    bx(2.4, 0.06, 0.95, C.rattan, 0, 0.55, -0.7, g);
    for (let k = 0; k < 12; k++) bx(0.03, 0.02, 0.95, C.bamboo, -1.15 + k * 0.21, 0.59, -0.7, g);
    for (const x of [-1.1, 1.1]) for (const z of [-1.1, -0.3]) cy(0.03, 0.03, 0.55, C.bamboo, x, 0.27, z, g, 5);
    // giỏ ủ ấm tích, ấm, bát chè, lọ kẹo, khay
    cy(0.2, 0.17, 0.28, C.rattan, -0.6, 0.72, -0.8, g, 12);
    m(new THREE.SphereGeometry(0.13, 12, 10), C.white, -0.6, 0.92, -0.8, g);
    for (let k = 0; k < 4; k++) cy(0.05, 0.035, 0.05, C.white, -0.1 + k * 0.16, 0.61, -0.45, g, 10);
    for (let k = 0; k < 3; k++) {
      cy(0.08, 0.08, 0.2, new THREE.MeshStandardMaterial({ color: '#d9e6e4', roughness: 0.1, transparent: true, opacity: 0.6 }), 0.5 + k * 0.2, 0.68, -0.95, g, 10);
      cy(0.07, 0.07, 0.1, k === 1 ? C.yellow : C.orange, 0.5 + k * 0.2, 0.63, -0.95, g, 10);
    }
    // nải chuối treo trên xà
    for (let k = 0; k < 6; k++) {
      const b = cy(0.03, 0.022, 0.2, C.yellow, 1.1 + (k % 3) * 0.06, 1.55 - Math.floor(k / 3) * 0.12, 0.9 + (k % 2) * 0.05, g, 5);
      b.rotation.z = 0.4;
    }
    // ghế băng tre cho khách, vò nước vối
    bx(2.6, 0.06, 0.32, C.rattan, 0, 0.42, 0.4, g);
    for (const x of [-1.15, 1.15]) bx(0.05, 0.42, 0.28, C.bamboo, x, 0.21, 0.4, g);
    const jar = m(new THREE.SphereGeometry(0.3, 12, 10), C.clay, 1.55, 0.32, -1.25, g);
    jar.scale.y = 1.2;
    hit('tea', 4.2, 2.6, 3.2, Q.x, GY + 1.3, Q.z - 0.4);
  }

  // =====================================================================
  // Điếm canh cạnh cổng làng: nhà nhỏ tường gạch mái ngói, mõ tre treo hiên, chiếc trống nhỏ, đèn dầu
  // =====================================================================
  {
    const E = W.watch;
    const g = grp(E.x, E.z);
    bx(3.0, 0.25, 2.8, C.stone, 0, 0.12, 0, g);
    bx(0.2, 2.2, 2.6, C.brickR, -1.3, 1.35, 0, g);
    for (const s of [-1, 1]) bx(2.6, 2.2, 0.2, C.brickR, 0, 1.35, s * 1.2, g);
    for (const s of [-1, 1]) cy(0.08, 0.09, 2.2, C.column, 1.3, 1.35, s * 1.15, g, 8);
    const rg = new THREE.Group();
    rg.rotation.y = Math.PI / 2;
    g.add(rg);
    gableRoof(rg, 3.6, 1.7, 1.0, 2.45, C.tile);
    gable(g, -1.3, 1.4, 0.9, 2.45, C.plasterOld);
    gable(g, 1.3, 1.4, 0.9, 2.45, C.plasterOld);
    bx(1.8, 0.06, 1.0, C.rattan, -0.3, 0.6, 0, g); // phản nằm
    for (const x of [-1.1, 0.5]) for (const z of [-0.4, 0.4]) bx(0.06, 0.48, 0.06, C.bamboo, x, 0.36, z, g);
    // mõ tre treo dưới xà hiên
    const mo = cy(0.11, 0.11, 0.8, C.bamboo, 1.45, 1.7, 0, g, 10);
    mo.rotation.x = Math.PI / 2;
    bx(0.02, 0.05, 0.55, C.darkWood, 1.56, 1.7, 0, g);
    cy(0.006, 0.006, 0.55, C.darkWood, 1.45, 2.05, 0, g, 4);
    // trống nhỏ trên giá
    const dr = cy(0.25, 0.25, 0.35, C.lacquer, 0.6, 0.85, 0.7, g, 14);
    dr.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) bx(0.05, 0.7, 0.05, C.column, 0.6 + s * 0.22, 0.6, 0.7, g);
    // đèn dầu treo
    cy(0.07, 0.09, 0.2, new THREE.MeshStandardMaterial({ color: '#fff1c8', emissive: '#ffb45e', emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }), 1.4, 2.0, 0.85, g, 8);
    hit('watch', 3.0, 3.2, 2.8, E.x, GY + 1.6, E.z);
  }

  // =====================================================================
  // Đình làng: năm gian, nền đá cao, 24 cột lim trên chân tảng, mái cong đao vút lợp ngói mũi hài,
  // lưỡng long chầu nguyệt trên bờ nóc; trong đình có hậu cung thờ Thành hoàng, hoành phi, câu đối,
  // trống đình và chiêng. Trước đình: sân gạch, cột đồng trụ, hồ bán nguyệt, cây đu tre.
  // =====================================================================
  {
    const D = W.dinh, Y0 = 0.7;
    const g = grp(D.x, D.z);
    bx(D.hw * 2 + 1.6, Y0, D.hd * 2 + 1.6, C.stone, 0, Y0 / 2, 0, g);
    bx(D.hw * 2 + 1.7, 0.08, D.hd * 2 + 1.7, C.plasterOld, 0, Y0 + 0.02, 0, g);
    // bậc thềm ba cấp ở gian giữa và hai bên
    for (const sx of [-5, 0, 5]) for (let k = 0; k < 3; k++) bx(sx === 0 ? 4.2 : 2.6, 0.23, 0.42, C.stone, sx, (Y0 * (k + 1)) / 3 - 0.115, D.hd + 0.8 + 0.42 * (2 - k) + 0.21, g);
    // sàn gỗ
    const fl = m(new THREE.PlaneGeometry(D.hw * 2 - 0.4, D.hd * 2 - 0.4), std('#7a5236', { roughness: 0.6 }), 0, Y0 + 0.07, 0, g, false);
    fl.rotation.x = -Math.PI / 2;
    // cột và chân tảng
    const xs = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], zs = [-4.3, -1.45, 1.45, 4.3];
    for (const z of zs) {
      const outer = Math.abs(z) > 3;
      const h = outer ? 3.1 : 4.3, r = outer ? 0.2 : 0.27;
      for (const x of xs) {
        bx(r * 2.6, 0.22, r * 2.6, C.stone, x, Y0 + 0.11, z, g);
        cy(r * 0.92, r, h, C.column, x, Y0 + 0.22 + h / 2, z, g, 14);
      }
      bx(16.4, 0.3, 0.3, C.column, 0, Y0 + 0.22 + h - 0.1, z, g); // xà dọc
    }
    for (const x of xs) {
      bx(0.26, 0.34, 8.9, C.column, x, Y0 + 0.22 + 3.0, 0, g); // xà ngang
      bx(0.22, 0.3, 3.2, C.column, x, Y0 + 0.22 + 4.2, 0, g); // câu đầu
      bx(0.2, 0.9, 0.2, C.column, x, Y0 + 0.22 + 4.7, 0, g); // trụ trốn
    }
    // tường hậu và hai đầu hồi, lan can gỗ phía trước (chừa gian giữa)
    bx(D.hw * 2 - 0.2, 3.0, 0.22, C.plasterOld, 0, Y0 + 1.6, -4.55, g);
    for (const s of [-1, 1]) bx(0.22, 3.0, D.hd * 2 - 0.6, C.plasterOld, s * (D.hw - 0.2), Y0 + 1.6, 0, g);
    for (const x0 of [-7.5, -4.5, 1.5, 4.5]) {
      bx(3.0, 0.08, 0.1, C.darkWood, x0 + 1.5, Y0 + 0.8, 4.3, g);
      bx(3.0, 0.06, 0.08, C.darkWood, x0 + 1.5, Y0 + 0.3, 4.3, g);
      for (let k = 1; k < 10; k++) bx(0.04, 0.5, 0.04, C.darkWood, x0 + k * 0.3, Y0 + 0.55, 4.3, g);
    }
    // mái đình
    const roof = curvedRoof(g, 0, Y0 + 3.15, 0, 10.8, 6.9, 3.6, 3.6, { lift: 1.5 });
    dragonsOnRidge(g, 0, roof.yTop + 0.4, 0, roof.rx);
    // hậu cung, ban thờ, lư hương, cây nến, đôi hạc
    bx(3.6, 2.6, 1.6, C.lacquer, 0, Y0 + 1.4, -3.5, g);
    bx(3.8, 0.2, 1.8, C.gold, 0, Y0 + 2.8, -3.5, g);
    bx(1.6, 1.7, 0.04, C.lacquerD, 0, Y0 + 1.5, -2.69, g);
    bx(2.6, 0.9, 1.0, C.lacquer, 0, Y0 + 0.52, -2.1, g);
    bx(2.7, 0.08, 1.08, C.gold, 0, Y0 + 0.98, -2.1, g);
    cy(0.2, 0.16, 0.25, C.bronze, 0, Y0 + 1.15, -2.1, g, 14);
    for (const s of [-1, 1]) {
      cy(0.04, 0.07, 0.5, C.bronze, s * 0.8, Y0 + 1.25, -2.1, g, 8);
      cy(0.03, 0.03, 0.15, C.white, s * 0.8, Y0 + 1.57, -2.1, g, 8);
      // hạc đứng trên lưng rùa
      cy(0.16, 0.18, 0.1, C.bronze, s * 1.7, Y0 + 0.12, -1.9, g, 10);
      cy(0.015, 0.015, 0.7, C.bronze, s * 1.7, Y0 + 0.5, -1.9, g, 5);
      const body = m(new THREE.SphereGeometry(0.16, 10, 8), C.bronze, s * 1.7, Y0 + 0.92, -1.9, g);
      body.scale.set(0.8, 0.9, 1.4);
      const neck = cy(0.02, 0.025, 0.5, C.bronze, s * 1.7, Y0 + 1.22, -1.82, g, 5);
      neck.rotation.x = 0.3;
    }
    // hoành phi trên xà gian giữa, câu đối trên hai cột cái
    const hp = board(['ĐÌNH LÀNG MÂY'], 3.4, 0.82, null, { w: 1024, h: 250, size: 130 });
    plane(3.4, 0.82, hp, 0, Y0 + 3.95, 4.47, g);
    plane(3.4, 0.82, hp, 0, Y0 + 3.6, 1.62, g);
    const cd1 = board(['ĐỨC', 'BÁC', 'HỘ', 'DÂN'], 0.42, 2.4, null, { w: 200, h: 1100, size: 120 });
    const cd2 = board(['ÂN', 'BAN', 'TOÀN', 'XÃ'], 0.42, 2.4, null, { w: 200, h: 1100, size: 120 });
    plane(0.42, 2.4, cd1, -1.5, Y0 + 1.9, 4.53, g);
    plane(0.42, 2.4, cd2, 1.5, Y0 + 1.9, 4.53, g);
    plane(0.42, 2.4, cd1, -1.5, Y0 + 2.1, 1.75, g);
    plane(0.42, 2.4, cd2, 1.5, Y0 + 2.1, 1.75, g);
    // trống đình (gian trái) và chiêng (gian phải)
    for (const x of [-6.6, -5.4]) bx(0.12, 2.0, 0.12, C.column, x, Y0 + 1.0, 0, g);
    bx(1.4, 0.12, 0.12, C.column, -6.0, Y0 + 2.0, 0, g);
    const drum = cy(0.62, 0.62, 0.9, C.lacquer, -6.0, Y0 + 1.15, 0, g, 22);
    drum.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      const sk = m(new THREE.CircleGeometry(0.6, 22), std('#d8c08a', { roughness: 0.8 }), -6.0 + s * 0.46, Y0 + 1.15, 0, g, false);
      sk.rotation.y = (s * Math.PI) / 2;
    }
    for (const x of [5.4, 6.6]) bx(0.12, 2.3, 0.12, C.column, x, Y0 + 1.15, 0, g);
    bx(1.4, 0.12, 0.12, C.column, 6.0, Y0 + 2.3, 0, g);
    const gong = cy(0.45, 0.45, 0.08, C.bronze, 6.0, Y0 + 1.55, 0, g, 24);
    gong.rotation.x = Math.PI / 2;
    cy(0.1, 0.1, 0.1, C.gold, 6.0, Y0 + 1.55, 0.06, g, 12).rotation.x = Math.PI / 2;
    hit('dinh', D.hw * 2 + 1.6, 7.5, D.hd * 2 + 1.6, D.x, GY + 3.7, D.z);

    // sân đình lát gạch, viền gạch chỉ
    const YD = W.dinhYard;
    flat(YD.x1 - YD.x0, YD.z1 - YD.z0, brick, (YD.x0 + YD.x1) / 2, (YD.z0 + YD.z1) / 2, GY + 0.03);
    for (const z of [YD.z0, YD.z1]) bx(YD.x1 - YD.x0, 0.1, 0.18, C.brickR, (YD.x0 + YD.x1) / 2, GY + 0.05, z);
    for (const x of [YD.x0, YD.x1]) bx(0.18, 0.1, YD.z1 - YD.z0, C.brickR, x, GY + 0.05, (YD.z0 + YD.z1) / 2);
    // hai cột đồng trụ ở đầu sân
    for (const x of [D.x - 9.5, D.x + 9.5]) {
      const pg = grp(x, YD.z1 - 0.8);
      bx(1.0, 0.5, 1.0, C.plasterOld, 0, 0.25, 0, pg);
      bx(0.62, 4.6, 0.62, C.lime, 0, 2.8, 0, pg);
      bx(0.85, 0.16, 0.85, C.plasterOld, 0, 5.15, 0, pg);
      bx(0.5, 0.6, 0.5, C.lime, 0, 5.53, 0, pg);
      for (const k of [-1, 1]) {
        bx(0.24, 0.34, 0.02, C.darkWood, 0, 5.55, k * 0.26, pg);
        bx(0.02, 0.34, 0.24, C.darkWood, k * 0.26, 5.55, 0, pg);
      }
      const cap = m(new THREE.ConeGeometry(0.5, 0.45, 4), C.tile, 0, 6.05, 0, pg);
      cap.rotation.y = Math.PI / 4;
      // chim phượng chầu trên đỉnh
      const bird = m(new THREE.SphereGeometry(0.14, 10, 8), C.lime, 0, 6.4, 0, pg);
      bird.scale.set(0.7, 0.8, 1.4);
      const tail = m(new THREE.ConeGeometry(0.08, 0.4, 6), C.lime, 0, 6.5, -0.25, pg);
      tail.rotation.x = -0.9;
      const cd = board(x < D.x ? ['VĂN', 'HIẾN', 'CỔ', 'LÀNG'] : ['NGÀN', 'NĂM', 'BỀN', 'VỮNG'], 0.38, 2.4, null, { w: 200, h: 1100, size: 120 });
      plane(0.38, 2.4, cd, 0, 3.0, 0.32, pg);
    }
    // hồ bán nguyệt: cạnh thẳng phía đình, vòng cung phía nam; bờ đá, lá sen, hoa sen
    const H = W.halfMoon;
    const bank = m(new THREE.CircleGeometry(H.r + 0.45, 40, Math.PI, Math.PI), C.stone, H.x, GY + 0.035, H.z, stat, false);
    bank.rotation.x = -Math.PI / 2;
    const bot = m(new THREE.CircleGeometry(H.r, 40, Math.PI, Math.PI), std('#1a2a27', { roughness: 1 }), H.x, GY + 0.04, H.z, stat, false);
    bot.rotation.x = -Math.PI / 2;
    const wtr = m(new THREE.CircleGeometry(H.r, 40, Math.PI, Math.PI), C.water, H.x, GY + 0.075, H.z, stat, false);
    wtr.rotation.x = -Math.PI / 2;
    m(new THREE.TorusGeometry(H.r + 0.2, 0.2, 6, 40, Math.PI), C.stone, H.x, GY + 0.08, H.z, stat).rotation.x = Math.PI / 2;
    bx(H.r * 2 + 0.8, 0.3, 0.4, C.stone, H.x, GY + 0.1, H.z - 0.1);
    const padMat = std('#4f8a3a', { roughness: 0.7, side: THREE.DoubleSide });
    const pads = new THREE.InstancedMesh(new THREE.CircleGeometry(0.32, 12, 0.3, Math.PI * 2 - 0.3).rotateX(-Math.PI / 2), padMat, 26);
    const o = new THREE.Object3D();
    for (let i = 0; i < 26; i++) {
      const a = rnd(0.15, Math.PI - 0.15), r = rnd(0.6, H.r - 0.5);
      o.position.set(H.x + Math.cos(a) * r, GY + 0.085, H.z + Math.sin(a) * r);
      o.rotation.set(0, rnd(0, 6.28), 0);
      o.scale.setScalar(rnd(0.8, 1.4));
      o.updateMatrix();
      pads.setMatrixAt(i, o.matrix);
    }
    scene.add(pads);
    const lotus = std('#f0a3b4', { roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const a = rnd(0.3, Math.PI - 0.3), r = rnd(1, H.r - 1);
      const x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r;
      cy(0.012, 0.012, 0.6, C.leafG, x, GY + 0.35, z, stat, 4);
      m(new THREE.ConeGeometry(0.12, 0.22, 7), lotus, x, GY + 0.72, z).rotation.x = Math.PI;
    }
    // cây đu tre trong sân đình (chơi ngày hội làng)
    {
      const sx = YD.x1 - 3.2, sz = YD.z0 + 4.5;
      for (const s of [-1, 1]) {
        const p = cy(0.07, 0.09, 6.4, C.bamboo, sx, GY + 3.1, sz + s * 1.4, stat, 7);
        p.rotation.x = -s * 0.08;
      }
      cy(0.06, 0.06, 3.0, C.bamboo, sx, GY + 6.3, sz, stat, 7).rotation.x = Math.PI / 2;
      const sw = new THREE.Group();
      sw.position.set(sx, GY + 6.3, sz);
      anim.add(sw);
      for (const s of [-1, 1]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 5.6, 4), C.rattan);
        rope.position.set(0, -2.8, s * 0.35);
        sw.add(rope);
      }
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.9), C.bamboo);
      seat.position.y = -5.6;
      seat.castShadow = true;
      sw.add(seat);
      moving.push((t) => (sw.rotation.z = Math.sin(t * 1.25) * 0.18));
    }
  }

  // =====================================================================
  // Chợ làng: hai dãy lều chợ cột gỗ (một lợp ngói, một lợp rạ), sạp tre hai bên lối đi bày đủ thứ hàng
  // (rau, quả, cá, gạo, nồi đất, vải, nón lá), hàng ngồi giữa chợ có thúng mẹt, đòn gánh; cổng chợ có biển tên.
  // =====================================================================
  {
    const MK = W.market;
    flat(MK.x1 - MK.x0, MK.z1 - MK.z0, dirt, (MK.x0 + MK.x1) / 2, (MK.z0 + MK.z1) / 2, GY + 0.02);
    const goods = ['veg', 'fruit', 'fish', 'rice', 'pot', 'cloth', 'hat', 'veg2', 'fruit2', 'egg'];
    const cloths = ['#3f5f7a', '#b8433a', '#d9c27a', '#5b4a6e', '#2b2826'].map((c) => std(c, { roughness: 0.95 }));
    const vegM = [std('#4f8a35'), std('#6aa33a'), std('#2f6b2c')];
    const met = (x, y, z, parent) => cy(0.42, 0.38, 0.05, C.rattan, x, y + 0.025, z, parent, 14);
    function ware(kind, x, y, z, g) {
      if (kind === 'veg' || kind === 'veg2') {
        met(x, y, z, g);
        for (let k = 0; k < 7; k++) {
          const v = m(new THREE.IcosahedronGeometry(0.1, 0), vegM[k % 3], x + rnd(-0.25, 0.25), y + 0.1, z + rnd(-0.25, 0.25), g);
          v.scale.set(1, kind === 'veg' ? 0.6 : 1.4, 1);
        }
      } else if (kind === 'fruit' || kind === 'fruit2') {
        met(x, y, z, g);
        for (let k = 0; k < 9; k++) m(new THREE.SphereGeometry(0.075, 8, 6), kind === 'fruit' ? C.orange : C.yellow, x + rnd(-0.22, 0.22), y + 0.11 + (k > 5 ? 0.1 : 0), z + rnd(-0.22, 0.22), g);
      } else if (kind === 'fish') {
        cy(0.4, 0.4, 0.04, C.rattan, x, y + 0.02, z, g, 14);
        for (let k = 0; k < 6; k++) {
          const f = m(new THREE.SphereGeometry(0.06, 8, 6), C.fish, x + rnd(-0.22, 0.22), y + 0.07, z + rnd(-0.22, 0.22), g);
          f.scale.set(3, 0.6, 1);
          f.rotation.y = rnd(0, 3);
        }
        cy(0.22, 0.18, 0.3, std('#55807a', { roughness: 0.2 }), x + 0.5, y + 0.15, z, g, 12); // chậu cá sống
      } else if (kind === 'rice') {
        cy(0.3, 0.24, 0.35, C.rattan, x - 0.2, y + 0.18, z, g, 12);
        const r = m(new THREE.SphereGeometry(0.28, 12, 8), C.rice, x - 0.2, y + 0.35, z, g);
        r.scale.y = 0.45;
        const sack = m(new THREE.CylinderGeometry(0.22, 0.25, 0.5, 10), std('#cbb98e', { roughness: 1 }), x + 0.35, y + 0.25, z, g);
        sack.rotation.z = 0.05;
      } else if (kind === 'pot') {
        for (let k = 0; k < 3; k++) {
          const p = m(new THREE.SphereGeometry(0.17 - k * 0.02, 12, 10), k === 1 ? C.clayD : C.clay, x - 0.35 + k * 0.35, y + 0.16, z, g);
          p.scale.y = 0.85;
          cy(0.09, 0.1, 0.06, k === 1 ? C.clayD : C.clay, x - 0.35 + k * 0.35, y + 0.31, z, g, 10);
        }
      } else if (kind === 'cloth') {
        for (let k = 0; k < 4; k++) {
          const c = cy(0.08, 0.08, 0.7, cloths[k % 5], x, y + 0.08 + Math.floor(k / 2) * 0.15, z - 0.12 + (k % 2) * 0.22, g, 10);
          c.rotation.z = Math.PI / 2;
        }
      } else if (kind === 'hat') {
        for (let s = 0; s < 2; s++) for (let k = 0; k < 5; k++) m(new THREE.ConeGeometry(0.3, 0.18, 16, 1, true), std('#e3cf98', { side: THREE.DoubleSide, roughness: 0.9 }), x - 0.3 + s * 0.6, y + 0.1 + k * 0.04, z, g);
      } else if (kind === 'egg') {
        cy(0.28, 0.22, 0.2, C.rattan, x, y + 0.1, z, g, 12);
        for (let k = 0; k < 8; k++) {
          const e = m(new THREE.SphereGeometry(0.045, 8, 6), std('#efe2c8', { roughness: 0.6 }), x + rnd(-0.15, 0.15), y + 0.2, z + rnd(-0.15, 0.15), g);
          e.scale.y = 1.3;
        }
      }
    }
    W.marketSheds.forEach((S, si) => {
      const g = grp(S.x, S.z);
      const n = 9, step = (S.hw * 2) / (n - 1);
      for (const z of [-3.0, 3.0]) {
        for (let k = 0; k < n; k++) {
          const x = -S.hw + k * step;
          bx(0.4, 0.15, 0.4, C.stone, x, 0.075, z, g);
          cy(0.11, 0.12, 2.5, C.column, x, 1.3, z, g, 8);
        }
        bx(S.hw * 2 + 0.3, 0.2, 0.2, C.column, 0, 2.55, z, g);
      }
      for (let k = 0; k < n; k++) {
        bx(0.18, 0.2, 6.2, C.column, -S.hw + k * step, 2.62, 0, g);
        bx(0.12, 1.4, 0.12, C.column, -S.hw + k * step, 3.3, 0, g);
      }
      gableRoof(g, S.hw * 2 + 1.2, 3.6, 1.6, 2.6, S.thatch ? C.thatch : C.tile, { thick: S.thatch ? 0.32 : 0.14, over: 0.7 });
      gable(g, -S.hw - 0.05, 3.2, 1.45, 2.65, S.thatch ? C.thatchD : C.plasterOld);
      gable(g, S.hw + 0.05, 3.2, 1.45, 2.65, S.thatch ? C.thatchD : C.plasterOld);
      // sạp tre hai bên lối đi
      for (const zs of [-2.0, 2.0]) {
        bx(S.hw * 2 - 2, 0.06, 1.3, C.rattan, 0, 0.55, zs, g);
        for (let k = 0; k <= 10; k++) for (const dz of [-0.55, 0.55]) cy(0.035, 0.035, 0.55, C.bamboo, -S.hw + 1 + k * ((S.hw * 2 - 2) / 10), 0.27, zs + dz, g, 5);
        for (let k = 0; k < 10; k++) ware(goods[(k + si * 3 + (zs > 0 ? 5 : 0)) % goods.length], -S.hw + 2.2 + k * 2.4, 0.58, zs, g);
      }
      hit('market', S.hw * 2 + 1, 4.2, 7, S.x, GY + 2.1, S.z);
    });
    // hàng ngồi giữa chợ: chiếu, thúng, mẹt, đòn gánh
    const midZ = (W.marketSheds[0].z + W.marketSheds[1].z) / 2;
    for (let k = 0; k < 6; k++) {
      const x = 181 + k * 4.4, g = grp(x, midZ + (k % 2 ? 2.6 : -2.6));
      flat(1.6, 1.2, std('#c9b27a', { roughness: 1 }), x, midZ + (k % 2 ? 2.6 : -2.6), GY + 0.03);
      ware(goods[(k * 3) % goods.length], -0.35, 0.03, 0, g);
      cy(0.26, 0.2, 0.36, C.rattan, 0.5, 0.18, -0.2, g, 12);
      cy(0.26, 0.2, 0.36, C.rattan, 0.5, 0.18, 0.45, g, 12);
      const pole = cy(0.025, 0.025, 1.6, C.bamboo, 0.5, 0.42, 0.12, g, 5);
      pole.rotation.x = Math.PI / 2;
    }
    // cổng chợ ở lối vào
    const gx = MK.x0 - 0.4, gz = -78.5;
    for (const s of [-1, 1]) cy(0.12, 0.14, 3.6, C.column, gx, GY + 1.8, gz + s * 2.2, stat, 8);
    bx(0.2, 0.2, 5.0, C.column, gx, GY + 3.5, gz);
    const sg = board(['CHỢ LÀNG'], 2.4, 0.6, null, { w: 1024, h: 260, size: 140 });
    for (const s of [-1, 1]) plane(2.4, 0.6, sg, gx + s * 0.11, GY + 3.05, gz, stat, (s * Math.PI) / 2);
    bx(0.12, 0.7, 2.6, C.lacquerD, gx, GY + 3.05, gz);
  }

  // =====================================================================
  // Trường làng: dãy ba lớp học tường vôi, mái ngói, hiên cột gỗ; trong lớp có bảng đen, bàn thầy, bàn ghế dài;
  // trống trường ở đầu hiên; sân có cây bàng, cây phượng, ô ăn quan và ô lò cò kẻ trên sân.
  // =====================================================================
  {
    const S = W.school;
    const g = grp(S.x, S.z);
    const L = S.hd * 2, Wd = S.hw * 2, y0 = 0.4, ye = 3.2;
    bx(Wd + 2.4, y0, L + 0.6, C.stone, 0.9, y0 / 2, 0, g);
    const wh = ye - y0, wy = y0 + wh / 2;
    bx(0.22, wh, L, C.lime, -S.hw, wy, 0, g); // tường sau
    for (const s of [-1, 1]) bx(Wd, wh, 0.22, C.lime, 0, wy, s * S.hd, g); // hai đầu hồi
    for (const z of [-S.hd / 3, S.hd / 3]) bx(Wd, wh, 0.16, C.lime, 0, wy, z, g); // vách ngăn lớp
    const roomZ = [-L / 3, 0, L / 3];
    // tường trước: mỗi lớp một cửa giữa, hai cửa sổ có cánh chớp xanh
    for (const rz of roomZ) {
      const seg = L / 3;
      for (const s of [-1, 1]) bx(0.22, wh, seg / 2 - 0.7, C.lime, S.hw, wy, rz + s * (seg / 4 + 0.35), g);
      bx(0.22, wh - 2.2, 1.4, C.lime, S.hw, y0 + 2.2 + (wh - 2.2) / 2, rz, g);
      for (const s of [-1, 1]) {
        const wz = rz + s * 2.2;
        bx(0.06, 1.0, 1.1, C.darkWood, S.hw + 0.12, y0 + 1.5, wz, g);
        for (let k = -1; k <= 1; k++) bx(0.05, 1.0, 0.05, C.column, S.hw + 0.16, y0 + 1.5, wz + k * 0.3, g);
        for (const k of [-1, 1]) {
          const sh = bx(0.04, 1.05, 0.55, C.teal, S.hw + 0.4, y0 + 1.5, wz + k * 0.83, g);
          sh.rotation.y = k * 0.5;
        }
        // cửa ra vào: hai cánh mở hé
        const d = bx(0.05, 2.1, 0.68, C.teal, S.hw + 0.2, y0 + 1.05, rz + s * 0.95, g);
        d.rotation.y = s * 0.9;
      }
      // trong lớp: bảng đen, bàn thầy, bốn dãy bàn ghế dài
      bx(0.06, 1.0, 2.4, C.board, -S.hw + 0.15, y0 + 1.5, rz, g);
      bx(0.1, 1.1, 2.55, C.column, -S.hw + 0.12, y0 + 1.5, rz, g);
      bx(1.0, 0.75, 0.6, C.column, -S.hw + 1.3, y0 + 0.37, rz + 1.6, g);
      for (let r = 0; r < 4; r++) {
        for (const s of [-1, 1]) {
          const dx = -S.hw + 2.3 + r * 1.15, dz = rz + s * 1.15;
          bx(0.42, 0.06, 1.7, C.column, dx, y0 + 0.62, dz, g);
          for (const k of [-0.75, 0.75]) bx(0.38, 0.6, 0.05, C.column, dx, y0 + 0.3, dz + k, g);
          bx(0.24, 0.05, 1.7, C.column, dx + 0.42, y0 + 0.38, dz, g);
        }
      }
    }
    // hiên trước: cột gỗ trên chân tảng, xà hiên
    for (let k = 0; k <= 6; k++) {
      const z = -S.hd + k * (L / 6);
      cy(0.1, 0.11, wh, C.column, S.hw + 1.9, wy, z, g, 8);
      bx(0.32, 0.12, 0.32, C.stone, S.hw + 1.9, y0 + 0.06, z, g);
    }
    bx(0.2, 0.22, L + 0.4, C.column, S.hw + 1.9, ye - 0.1, 0, g);
    // mái hai dốc (nóc chạy dọc dãy lớp)
    const rg = new THREE.Group();
    rg.position.x = 0.95;
    rg.rotation.y = Math.PI / 2;
    g.add(rg);
    gableRoof(rg, L + 1.2, 3.55, 2.0, ye, C.tile, { over: 0.55 });
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(-3.3, 0);
      sh.lineTo(3.3, 0);
      sh.lineTo(0, 1.9);
      sh.closePath();
      const gm = m(new THREE.ShapeGeometry(sh), C.lime, 0.95 - 0.05, ye, s * S.hd, g);
      if (s < 0) gm.rotation.y = Math.PI;
    }
    // biển trường trên xà hiên
    const sign = board(['TRƯỜNG LÀNG MÂY'], 3.6, 0.7, null, { w: 1024, h: 200, size: 120 });
    plane(3.6, 0.7, sign, S.hw + 2.03, ye + 0.3, 0, g, Math.PI / 2);
    bx(0.08, 0.85, 3.8, C.lacquerD, S.hw + 1.98, ye + 0.3, 0, g);
    hit('school', Wd + 2.2, 5.5, L + 0.6, S.x + 1.0, GY + 2.7, S.z);

    // trống trường trên giá gỗ
    {
      const Dm = W.drum;
      const dg = grp(Dm.x, Dm.z);
      for (const s of [-1, 1]) bx(0.12, 1.9, 0.12, C.column, 0, 0.95, s * 0.6, dg);
      bx(0.14, 0.14, 1.4, C.column, 0, 1.9, 0, dg);
      const d = cy(0.38, 0.38, 0.55, C.lacquer, 0, 1.25, 0, dg, 20);
      d.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const sk = m(new THREE.CircleGeometry(0.37, 20), std('#d8c08a', { roughness: 0.8 }), s * 0.28, 1.25, 0, dg, false);
        sk.rotation.y = (s * Math.PI) / 2;
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          m(new THREE.SphereGeometry(0.018, 5, 4), C.gold, s * 0.27, 1.25 + Math.sin(a) * 0.34, Math.cos(a) * 0.34, dg);
        }
      }
      const stick = cy(0.02, 0.025, 0.5, C.column, 0.35, 0.95, 0.45, dg, 5);
      stick.rotation.z = 0.5;
      hit('drum', 1.0, 2.0, 1.5, Dm.x, GY + 1.0, Dm.z);
    }
    // sân trường: nền đất nện, cây bàng tán tầng, cây phượng hoa đỏ, ô ăn quan, ô lò cò
    const SY = W.schoolYard;
    flat(SY.x1 - SY.x0, SY.z1 - SY.z0, std('#c9b791', { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), (SY.x0 + SY.x1) / 2, (SY.z0 + SY.z1) / 2, GY + 0.024);
    {
      const tx = 155, tz = 63.5;
      cy(0.22, 0.32, 3.4, M.trunk, tx, GY + 1.7, tz, stat, 9);
      for (let k = 0; k < 4; k++) {
        const y = 2.6 + k * 0.85, r = 3.4 - k * 0.65;
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * Math.PI * 2 + k;
          const br = cy(0.04, 0.07, r, M.trunk, tx + (Math.cos(a) * r) / 2, GY + y, tz + (Math.sin(a) * r) / 2, stat, 5);
          br.rotation.set(Math.sin(a) * 1.45, 0, -Math.cos(a) * 1.45);
        }
        // mỗi tầng tán là một vòng chùm lá dẹt (lá bàng xếp tầng như chiếc ô)
        for (let j = 0; j < 7; j++) {
          const a = (j / 7) * Math.PI * 2 + k * 0.7, d = j === 6 ? 0 : r * 0.62;
          const blob = m(new THREE.IcosahedronGeometry(r * (j === 6 ? 0.5 : 0.42), 1), (j + k) % 2 ? M.leaf : M.leaf2, tx + Math.cos(a) * d, GY + y + 0.2 + rnd(-0.08, 0.08), tz + Math.sin(a) * d);
          blob.scale.y = 0.28;
        }
      }
      // cây phượng
      const fx = 155, fz = 78;
      const t = cy(0.18, 0.28, 3.2, M.trunk, fx, GY + 1.6, fz, stat, 8);
      t.rotation.z = 0.08;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const c = m(new THREE.IcosahedronGeometry(1.6, 1), M.leaf2, fx + Math.cos(a) * 2.0, GY + 4.0 + (k % 2) * 0.5, fz + Math.sin(a) * 2.0);
        c.scale.y = 0.55;
      }
      m(new THREE.IcosahedronGeometry(2.0, 1), M.leaf, fx, GY + 4.8, fz).scale.y = 0.55;
      const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), std('#e23b24', { roughness: 0.6 }), 140);
      const o = new THREE.Object3D();
      for (let i = 0; i < 140; i++) {
        const a = rnd(0, 6.28), r = rnd(0.5, 3.6);
        o.position.set(fx + Math.cos(a) * r, GY + 4.4 + rnd(0, 1.2) - r * 0.12, fz + Math.sin(a) * r);
        o.scale.setScalar(rnd(0.7, 1.4));
        o.updateMatrix();
        flowers.setMatrixAt(i, o.matrix);
      }
      scene.add(flowers);
      // ô ăn quan (hai quan, mười ô dân) và ô lò cò kẻ phấn trên sân
      const chalk = std('#f1ece0', { roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const ox = 148, oz = 73;
      for (const dz of [-0.5, 0.5]) flat(0.05, 5.0, chalk, ox + dz, oz, GY + 0.04);
      for (let k = 0; k <= 5; k++) flat(1.0, 0.05, chalk, ox, oz - 2.5 + k, GY + 0.04);
      for (const s of [-1, 1]) {
        const arc = m(new THREE.RingGeometry(0.47, 0.52, 16, 1, 0, Math.PI), chalk, ox, GY + 0.04, oz + s * 2.5, stat, false);
        arc.rotation.x = -Math.PI / 2;
        if (s > 0) arc.rotation.z = Math.PI;
      }
      for (let k = 0; k < 12; k++) m(new THREE.SphereGeometry(0.04, 5, 4), C.stone, ox + rnd(-0.4, 0.4), GY + 0.06, oz + rnd(-2.3, 2.3));
      for (let k = 0; k < 7; k++) {
        const z = 66 + k * 0.7, w = k === 3 || k === 5 ? 1.2 : 0.6;
        for (const x of [-w / 2, w / 2]) flat(0.04, 0.7, chalk, 150 + x, z, GY + 0.04);
        flat(w, 0.04, chalk, 150, z - 0.35, GY + 0.04);
      }
    }
  }

  // =====================================================================
  // Trạm xá: nhà tường vôi, mái ngói, cửa chớp xanh, biển chữ thập đỏ; trong có giường tre với màn,
  // tủ thuốc; hiên có ghế chờ; ngoài sân: giàn phơi thuốc nam trên nong nia, lò sắc thuốc bốc khói,
  // vườn thuốc nam (tía tô, ngải cứu, sả, gừng, húng, rau má) có rào tre.
  // =====================================================================
  {
    const Cl = W.clinic;
    const g = grp(Cl.x, Cl.z, Math.PI); // mặt trước quay sang tây (trục x âm của làng)
    const L = Cl.hd * 2, Wd = Cl.hw * 2, y0 = 0.4, ye = 3.0;
    const wh = ye - y0, wy = y0 + wh / 2;
    bx(Wd + 2.2, y0, L + 0.6, C.stone, 0.8, y0 / 2, 0, g);
    bx(0.22, wh, L, C.white, -Cl.hw, wy, 0, g);
    for (const s of [-1, 1]) bx(Wd, wh, 0.22, C.white, 0, wy, s * Cl.hd, g);
    bx(Wd, wh, 0.16, C.white, 0, wy, -2.5, g);
    for (const [z0, z1] of [[-Cl.hd, -1.0], [1.0, Cl.hd]]) {
      // tường trước có cửa sổ
      const n = Math.round((z1 - z0) / 2.4);
      for (let k = 0; k < n; k++) {
        const zc = z0 + (k + 0.5) * ((z1 - z0) / n);
        bx(0.22, 1.0, (z1 - z0) / n, C.white, Cl.hw, y0 + 0.5, zc, g);
        bx(0.22, wh - 2.0, (z1 - z0) / n, C.white, Cl.hw, y0 + 2.0 + (wh - 2.0) / 2, zc, g);
        for (const s of [-1, 1]) bx(0.22, 1.0, 0.35, C.white, Cl.hw, y0 + 1.5, zc + s * ((z1 - z0) / n / 2 - 0.17), g);
        for (const s of [-1, 1]) {
          const sh = bx(0.04, 1.0, 0.5, C.teal, Cl.hw + 0.32, y0 + 1.5, zc + s * 0.82, g);
          sh.rotation.y = s * 0.6;
        }
        bx(0.05, 1.0, 1.1, C.darkWood, Cl.hw + 0.05, y0 + 1.5, zc, g);
      }
    }
    bx(0.22, wh - 2.2, 2.0, C.white, Cl.hw, y0 + 2.2 + (wh - 2.2) / 2, 0, g);
    for (const s of [-1, 1]) {
      const d = bx(0.05, 2.15, 0.95, C.teal, Cl.hw + 0.3, y0 + 1.08, s * 0.95, g);
      d.rotation.y = s * 0.9;
    }
    // biển trạm xá có chữ thập đỏ
    const crossTex = T.canvasTexture(1024, 256, (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#3e6b66';
      c.lineWidth = 12;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#d42a2a';
      c.fillRect(70, 98, 120, 60);
      c.fillRect(100, 68, 60, 120);
      c.fillStyle = '#2b3a36';
      c.font = '700 120px "Noto Serif", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('TRẠM XÁ', 600, 136);
    });
    plane(3.2, 0.8, new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.6 }), Cl.hw + 1.95, ye + 0.32, 0, g, Math.PI / 2);
    bx(0.08, 0.92, 3.35, C.teal, Cl.hw + 1.9, ye + 0.32, 0, g);
    // hiên, ghế chờ
    for (let k = 0; k <= 5; k++) {
      const z = -Cl.hd + k * (L / 5);
      cy(0.09, 0.1, wh, C.column, Cl.hw + 1.75, wy, z, g, 8);
    }
    bx(0.2, 0.2, L + 0.3, C.column, Cl.hw + 1.75, ye - 0.1, 0, g);
    for (const s of [-1, 1]) {
      bx(0.4, 0.06, 2.8, C.column, Cl.hw + 0.75, y0 + 0.45, s * 4.4, g);
      for (const k of [-1.2, 1.2]) bx(0.35, 0.45, 0.06, C.column, Cl.hw + 0.75, y0 + 0.22, s * 4.4 + k, g);
    }
    const rg = new THREE.Group();
    rg.position.x = 0.85;
    rg.rotation.y = Math.PI / 2;
    g.add(rg);
    gableRoof(rg, L + 1.0, 3.4, 1.8, ye, C.tile, { over: 0.5 });
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(-3.1, 0);
      sh.lineTo(3.1, 0);
      sh.lineTo(0, 1.7);
      sh.closePath();
      const gm = m(new THREE.ShapeGeometry(sh), C.white, 0.8, ye, s * Cl.hd, g);
      if (s < 0) gm.rotation.y = Math.PI;
    }
    // trong: giường tre có màn, tủ thuốc nhiều ngăn với lọ thuốc
    for (const z of [-6.2, -4.2, 2.4, 4.4, 6.4]) {
      bx(1.9, 0.06, 0.95, C.rattan, -Cl.hw + 1.3, y0 + 0.5, z, g);
      for (const dx of [-0.85, 0.85]) for (const dz of [-0.4, 0.4]) bx(0.05, 0.5, 0.05, C.bamboo, -Cl.hw + 1.3 + dx, y0 + 0.25, z + dz, g);
      bx(1.95, 1.3, 1.0, C.net, -Cl.hw + 1.3, y0 + 1.2, z, g).castShadow = false;
      bx(0.5, 0.1, 0.35, C.white, -Cl.hw + 0.55, y0 + 0.58, z, g);
    }
    bx(0.5, 1.9, 2.2, C.column, -Cl.hw + 0.4, y0 + 0.95, -0.2, g);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      cy(0.05, 0.05, 0.14, [C.clay, C.white, C.clayD][(r + k) % 3], -Cl.hw + 0.7, y0 + 0.35 + r * 0.42, -1.1 + k * 0.36, g, 8);
    }
    hit('clinic', Wd + 2.2, 5, L + 0.6, Cl.x - 0.8, GY + 2.5, Cl.z);

    // giàn phơi thuốc nam: khung tre hai tầng, nong nia tròn bày lá thuốc
    {
      const R = W.racks;
      const rg2 = grp(R.x, R.z);
      for (const x of [-2.1, 0, 2.1]) for (const z of [-0.6, 0.6]) cy(0.04, 0.045, 1.5, C.bamboo, x, 0.75, z, rg2, 6);
      for (const y of [0.7, 1.4]) {
        for (const z of [-0.6, 0.6]) {
          const bar = cy(0.03, 0.03, 4.4, C.bamboo, 0, y, z, rg2, 5);
          bar.rotation.z = Math.PI / 2;
        }
        for (let k = 0; k < 4; k++) {
          const x = -1.6 + k * 1.07;
          cy(0.55, 0.55, 0.04, C.rattan, x, y + 0.04, 0, rg2, 18);
          const herb = cy(0.48, 0.48, 0.03, [std('#6e7a3a'), std('#8a6a3c'), std('#4f6a34'), std('#a58a5a')][(k + (y > 1 ? 2 : 0)) % 4], x, y + 0.075, 0, rg2, 16);
          herb.scale.set(1, 1, 1);
        }
      }
      hit('racks', 4.6, 1.8, 1.6, R.x, GY + 0.9, R.z);
    }
    // lò sắc thuốc: bếp đất, ấm sắc thuốc, bó củi; khói bay lên
    {
      const sx = 189.5, sz = 77;
      const sg2 = grp(sx, sz);
      cy(0.35, 0.42, 0.45, C.clay, 0, 0.22, 0, sg2, 14);
      bx(0.25, 0.2, 0.1, C.darkWood, 0, 0.12, 0.38, sg2);
      const pot = m(new THREE.SphereGeometry(0.24, 14, 10), C.clayD, 0, 0.62, 0, sg2);
      pot.scale.y = 0.9;
      const sp = cy(0.03, 0.04, 0.25, C.clayD, 0.25, 0.68, 0, sg2, 6);
      sp.rotation.z = -1.0;
      for (let k = 0; k < 5; k++) {
        const w = cy(0.04, 0.04, 0.8, C.column, 0.8, 0.05 + k * 0.08, -0.3 + (k % 2) * 0.1, sg2, 5);
        w.rotation.x = Math.PI / 2;
      }
      smokeSpots.push(new THREE.Vector3(sx, GY + 0.9, sz));
    }
    // vườn thuốc nam: luống đất, cây thuốc nhiều sắc lá, rào tre thưa
    {
      const Hb = W.herbs;
      const ground = flat(Hb.x1 - Hb.x0, Hb.z1 - Hb.z0, dirt, (Hb.x0 + Hb.x1) / 2, (Hb.z0 + Hb.z1) / 2, GY + 0.025, scene);
      ground.userData = { kind: 'village', task: 'herbs' };
      pickables.push(ground);
      const beds = [];
      for (let x = Hb.x0 + 1.2; x < Hb.x1 - 0.6; x += 1.7) beds.push(x);
      for (const x of beds) bx(1.0, 0.16, Hb.z1 - Hb.z0 - 1.4, M.bed, x, GY + 0.08, (Hb.z0 + Hb.z1) / 2);
      const kinds = [
        { geo: new THREE.IcosahedronGeometry(0.2, 0), h: 0.32, s: [0.86, 0.55, 0.36] }, // tía tô
        { geo: new THREE.IcosahedronGeometry(0.22, 0), h: 0.55, s: [0.3, 0.2, 0.6] }, // ngải cứu
        { geo: new THREE.ConeGeometry(0.16, 0.9, 5), h: 0.45, s: [0.27, 0.45, 0.35] }, // sả
        { geo: new THREE.ConeGeometry(0.1, 0.6, 5), h: 0.3, s: [0.22, 0.55, 0.3] }, // gừng
        { geo: new THREE.IcosahedronGeometry(0.15, 0), h: 0.15, s: [0.3, 0.6, 0.38] }, // rau má
      ];
      kinds.forEach((kd, ki) => {
        const list = [];
        beds.forEach((x, b) => {
          if (b % kinds.length !== ki) return;
          for (let z = Hb.z0 + 1.1; z < Hb.z1 - 0.8; z += 0.55) list.push([x + rnd(-0.25, 0.25), z]);
        });
        if (!list.length) return;
        const inst = new THREE.InstancedMesh(kd.geo, std('#ffffff', { roughness: 0.8, flatShading: true }), list.length);
        const o = new THREE.Object3D(), c = new THREE.Color();
        list.forEach(([x, z], i) => {
          o.position.set(x, GY + 0.16 + kd.h / 2, z);
          o.rotation.set(rnd(-0.1, 0.1), rnd(0, 6.28), rnd(-0.1, 0.1));
          o.scale.setScalar(rnd(0.8, 1.2));
          o.updateMatrix();
          inst.setMatrixAt(i, o.matrix);
          inst.setColorAt(i, c.setHSL(kd.s[0] + rnd(-0.02, 0.02), kd.s[1], kd.s[2] + rnd(-0.04, 0.04)));
        });
        inst.castShadow = true;
        scene.add(inst);
      });
      // rào tre thưa quanh vườn (chừa lối vào phía tây)
      const posts = [];
      for (let x = Hb.x0; x <= Hb.x1; x += 1.0) for (const z of [Hb.z0 - 0.3, Hb.z1 + 0.3]) posts.push([x, z]);
      for (let z = Hb.z0; z <= Hb.z1; z += 1.0) if (z < (Hb.z0 + Hb.z1) / 2 - 1 || z > (Hb.z0 + Hb.z1) / 2 + 1) posts.push([Hb.x0 - 0.3, z]);
      const pi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 5), C.bamboo, posts.length);
      const o = new THREE.Object3D();
      posts.forEach(([x, z], i) => {
        o.position.set(x, GY + 0.45, z);
        o.rotation.set(rnd(-0.06, 0.06), 0, rnd(-0.06, 0.06));
        o.updateMatrix();
        pi.setMatrixAt(i, o.matrix);
      });
      scene.add(pi);
      for (const z of [Hb.z0 - 0.3, Hb.z1 + 0.3]) for (const y of [0.35, 0.75]) cy(0.02, 0.02, Hb.x1 - Hb.x0, C.bamboo, (Hb.x0 + Hb.x1) / 2, GY + y, z, stat, 4).rotation.z = Math.PI / 2;
    }
  }

  // =====================================================================
  // Bến nước: bậc đá xuống sông, phiến đá giặt, cột buộc thuyền, con đò mui tre khẽ dập dềnh
  // =====================================================================
  {
    const Wf = W.wharf;
    flat(8.4, 10.5, std('#a39d90', { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), Wf.x, Wf.z - 3.25, GY + 0.032);
    for (let k = 0; k < 4; k++) bx(7.2 - k * 0.3, 0.16, 0.7, C.stone, Wf.x, GY - 0.1 - k * 0.15, Wf.z + 2.3 + k * 0.7);
    for (const s of [-1, 1]) {
      bx(0.5, 0.5, 4.5, C.stone, Wf.x + s * 4.1, GY + 0.1, Wf.z + 2.0);
      bx(1.3, 0.12, 0.8, C.stone, Wf.x + s * 2.4, GY - 0.5, Wf.z + 5.3); // phiến đá giặt
    }
    cy(0.1, 0.12, 1.6, C.column, Wf.x + 3.7, GY + 0.3, Wf.z + 4.7, stat, 8);
    // con đò
    const boat = new THREE.Group();
    boat.position.set(Wf.x + 4.6, GY - 0.05, Wf.z + 8.2);
    boat.rotation.y = 0.15;
    anim.add(boat);
    const hs = new THREE.Shape();
    hs.moveTo(-3.0, 0);
    hs.quadraticCurveTo(-1.6, 0.75, 0, 0.8);
    hs.quadraticCurveTo(1.6, 0.75, 3.0, 0);
    hs.quadraticCurveTo(1.6, -0.75, 0, -0.8);
    hs.quadraticCurveTo(-1.6, -0.75, -3.0, 0);
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.55, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 10 }), std('#4a3322', { roughness: 0.75 }));
    hull.rotation.x = -Math.PI / 2;
    hull.position.y = -0.2;
    hull.castShadow = true;
    boat.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 1.2), C.rattan);
    deck.position.y = 0.38;
    boat.add(deck);
    const mui = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.0, 14, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), std('#8a6a3a', { roughness: 1, side: THREE.DoubleSide }));
    mui.position.set(0.2, 0.42, 0);
    mui.castShadow = true;
    boat.add(mui);
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 5), C.column);
    oar.rotation.set(0, 0, 1.1);
    oar.position.set(-2.4, 0.7, 0.4);
    boat.add(oar);
    moving.push((t) => {
      boat.position.y = GY - 0.05 + Math.sin(t * 1.1) * 0.04;
      boat.rotation.z = Math.sin(t * 0.8) * 0.025;
      boat.rotation.x = Math.sin(t * 0.9 + 1) * 0.015;
    });
    hit('wharf', 8, 1.2, 4, Wf.x, GY + 0.3, Wf.z + 2.5);
  }

  // =====================================================================
  // Cánh đồng lúa hai bên đường sang làng: ô ruộng có bờ, khóm lúa xanh, bù nhìn, cò trắng
  // =====================================================================
  {
    // khóm lúa: 7 lá mảnh xòe ra từ gốc
    const blades = [];
    for (let k = 0; k < 7; k++) {
      const b = new THREE.PlaneGeometry(0.035, 0.62, 1, 3).translate(0, 0.31, 0);
      const pp = b.attributes.position;
      for (let v = 0; v < pp.count; v++) {
        const y = pp.getY(v);
        pp.setX(v, pp.getX(v) * (1 - y / 0.7)); // thon dần lên ngọn
        pp.setZ(v, (y * y) * 0.35); // cong rủ ra ngoài
      }
      b.rotateX(-0.12 - (k % 3) * 0.1).rotateY((k / 7) * Math.PI * 2);
      blades.push(b);
    }
    const tuft = mergeGeometries(blades);
    tuft.computeVertexNormals();
    const pts = [];
    for (const P of W.paddy) {
      const ground = flat(P.x1 - P.x0, P.z1 - P.z0, std('#4f6448', { roughness: 0.22, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), (P.x0 + P.x1) / 2, (P.z0 + P.z1) / 2, GY + 0.02, scene);
      ground.userData = { kind: 'village', task: 'rice' };
      pickables.push(ground);
      // bờ ruộng: chia ô khoảng 6 × 4,7 m
      const nx = Math.round((P.x1 - P.x0) / 6), nz = 2;
      for (let i = 0; i <= nx; i++) bx(0.4, 0.14, P.z1 - P.z0, M.mud, P.x0 + ((P.x1 - P.x0) * i) / nx, GY + 0.07, (P.z0 + P.z1) / 2);
      for (let j = 0; j <= nz; j++) bx(P.x1 - P.x0, 0.14, 0.4, M.mud, (P.x0 + P.x1) / 2, GY + 0.07, P.z0 + ((P.z1 - P.z0) * j) / nz);
      for (let x = P.x0 + 0.5; x < P.x1 - 0.3; x += 0.5) for (let z = P.z0 + 0.5; z < P.z1 - 0.3; z += 0.5) pts.push([x + rnd(-0.06, 0.06), z + rnd(-0.06, 0.06)]);
    }
    const inst = new THREE.InstancedMesh(tuft, std('#ffffff', { roughness: 0.8, side: THREE.DoubleSide }), pts.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    pts.forEach(([x, z], i) => {
      o.position.set(x, GY + 0.02, z);
      o.rotation.set(rnd(-0.12, 0.12), rnd(0, 6.28), rnd(-0.12, 0.12));
      o.scale.set(rnd(0.9, 1.2), rnd(0.8, 1.15), rnd(0.9, 1.2));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      inst.setColorAt(i, c.setHSL(0.25 + rnd(-0.02, 0.03), 0.55, 0.36 + rnd(-0.05, 0.05)));
    });
    inst.castShadow = true;
    scene.add(inst);
    // bù nhìn rơm đội nón
    const bx0 = 101, bz0 = -41;
    cy(0.04, 0.04, 1.9, C.column, bx0, GY + 0.95, bz0, stat, 5);
    cy(0.03, 0.03, 1.5, C.column, bx0, GY + 1.45, bz0, stat, 5).rotation.x = Math.PI / 2;
    m(new THREE.CylinderGeometry(0.22, 0.32, 0.8, 8), std('#3f5f7a'), bx0, GY + 1.25, bz0);
    m(new THREE.SphereGeometry(0.2, 10, 8), M.straw, bx0, GY + 1.85, bz0);
    m(new THREE.ConeGeometry(0.45, 0.28, 16, 1, true), std('#e3cf98', { side: THREE.DoubleSide }), bx0, GY + 2.1, bz0);
    // cò trắng đứng trong ruộng
    for (const [x, z, ry] of [[92, -24, 0.4], [113, -43, 2.2], [117, -42, 2.9]]) {
      const cg = grp(x, z, ry);
      const body = m(new THREE.SphereGeometry(0.16, 10, 8), C.white, 0, 0.72, 0, cg);
      body.scale.set(0.8, 0.85, 1.6);
      const neck = cy(0.03, 0.04, 0.35, C.white, 0, 0.95, 0.2, cg, 6);
      neck.rotation.x = 0.4;
      m(new THREE.SphereGeometry(0.06, 8, 6), C.white, 0, 1.12, 0.3, cg);
      const beak = m(new THREE.ConeGeometry(0.018, 0.2, 5), C.yellow, 0, 1.11, 0.43, cg);
      beak.rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) cy(0.01, 0.01, 0.6, M.trunk, s * 0.05, 0.3, 0, cg, 4);
    }
  }

  updaters.push((t) => {
    if (!anim.visible) return;
    for (const f of moving) f(t);
  });
}
