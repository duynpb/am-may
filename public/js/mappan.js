// Kéo thả và thu phóng bản đồ trong hộp "Bản đồ chùa".
// box: khung cuộn (.map-scroll) chứa svg. Kéo bằng chuột / một ngón, phóng bằng con lăn / hai ngón / nút + −.
// Bấm tên một nơi vẫn đi nhanh như cũ; chỉ khi kéo quá vài điểm ảnh thì không tính là bấm.
export function enableMapPan(box, svg, { minZ = 1, maxZ = 8 } = {}) {
  let z = 0; // 1 = bản đồ vừa khít bề ngang khung
  const base = () => box.clientWidth || 1;
  const setZ = (nz) => {
    z = Math.min(maxZ, Math.max(minZ, nz));
    svg.style.width = base() * z + 'px';
  };
  const init = () => {
    if (z) return;
    const w = svg.getBoundingClientRect().width;
    setZ(w > 0 ? w / base() : 1); // giữ cỡ mặc định trong CSS lần đầu
  };
  // phóng quanh một điểm trên màn hình để chỗ đó đứng yên dưới tay
  const zoomAt = (nz, cx, cy) => {
    init();
    const r = box.getBoundingClientRect();
    const px = cx - r.left, py = cy - r.top;
    const ux = box.scrollLeft + px, uy = box.scrollTop + py;
    const old = z;
    setZ(nz);
    const k = z / old;
    box.scrollLeft = ux * k - px;
    box.scrollTop = uy * k - py;
  };
  const zoomCenter = (f) => {
    const r = box.getBoundingClientRect();
    zoomAt(z * f, r.left + r.width / 2, r.top + r.height / 2);
  };

  box.addEventListener('wheel', (e) => {
    e.preventDefault();
    init();
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(z * Math.exp(-d * 0.0018), e.clientX, e.clientY);
  }, { passive: false });

  const pts = new Map();
  let start = null, moved = false, pinch = null;
  box.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('.map-zoom')) return;
    init();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      start = { x: e.clientX, y: e.clientY, sl: box.scrollLeft, st: box.scrollTop };
      moved = false;
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z };
      moved = true;
      for (const id of pts.keys()) try { box.setPointerCapture(id); } catch {}
    }
  });
  box.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pts.size >= 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      zoomAt(pinch.z * (d / pinch.d), (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) > 5) {
      moved = true;
      box.classList.add('dragging');
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    if (moved) {
      box.scrollLeft = start.sl - dx;
      box.scrollTop = start.st - dy;
    }
  });
  const end = (e) => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) {
      // còn một ngón: kéo tiếp từ chỗ đó
      const [p] = [...pts.values()];
      start = { x: p.x, y: p.y, sl: box.scrollLeft, st: box.scrollTop };
    } else if (!pts.size) {
      start = null;
      box.classList.remove('dragging');
    }
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // vừa kéo xong thì không tính là bấm vào tên nơi
  box.addEventListener('click', (e) => {
    if (moved) {
      e.stopPropagation();
      e.preventDefault();
      moved = false;
    }
  }, true);

  // nút + − và "vừa khung" nằm đè ở góc bản đồ
  const wrap = box.parentElement;
  if (wrap && !wrap.querySelector('.map-zoom')) {
    const bar = document.createElement('div');
    bar.className = 'map-zoom';
    const btn = (txt, label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = txt;
      b.setAttribute('aria-label', label);
      b.title = label;
      b.addEventListener('click', fn);
      bar.append(b);
    };
    btn('+', 'Phóng to', () => zoomCenter(1.4));
    btn('−', 'Thu nhỏ', () => zoomCenter(1 / 1.4));
    btn('⤢', 'Xem cả bản đồ', () => { init(); setZ(1); box.scrollLeft = box.scrollTop = 0; });
    wrap.append(bar);
  }

  return {
    // đưa một điểm (theo tọa độ viewBox của svg) vào giữa khung
    centerOn(vx, vy) {
      init();
      const vb = svg.viewBox.baseVal;
      if (!vb || !vb.width) return;
      const k = svg.clientWidth / vb.width;
      box.scrollLeft = (vx - vb.x) * k - box.clientWidth / 2;
      box.scrollTop = (vy - vb.y) * k - box.clientHeight / 2;
    },
  };
}
