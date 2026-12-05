// Máy chủ Am Mây: phục vụ file tĩnh + WebSocket cho các chánh điện nhiều người.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { applyEvent, newProfile, publicProfile, vnDate, CLIENT_KINDS } from './public/js/karma.js';
import { openStorage } from './storage.js';
import { DUST_IDS, lahanSpot } from './public/js/statues.js';
import { PLOTS, RIPE_AGE, plotRect, VEG_PLOTS, VEG_RIPE_AGE, vegRect, ORCHARD_COUNT, FRUIT_RIPE_AGE, ORCHARD_TREES } from './public/js/field.js';

const PORT = Number(process.env.PORT) || 3000;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const MAX_PER_ROOM = 120;
// Phòng của hai khu: Am Mây (chánh điện) và Tam Chúc (hồ lớn) — giống public/js/net.js
const ROOMS = [
  ...Array.from({ length: 2 }, (_, i) => ({ id: `chanh-dien-${i + 1}`, name: `Chánh điện ${i + 1}`, site: 'ammay' })),
  ...Array.from({ length: 2 }, (_, i) => ({ id: `tam-chuc-${i + 1}`, name: `Tam Chúc ${i + 1}`, site: 'tamchuc' })),
  // các chùa miền Nam dựng kỹ (chua.html?site=…), mỗi chùa một phòng
  ...[['vinhnghiem', 'vinh-nghiem', 'Vĩnh Nghiêm'], ['chuadoi', 'chua-doi', 'Chùa Dơi'], ['baden', 'ba-den', 'Núi Bà Đen'], ['phatdai', 'phat-dai', 'Phật Đài'],
    ['thienmu', 'thien-mu', 'Thiên Mụ'], ['linhungbb', 'linh-ung', 'Linh Ứng'], ['longson', 'long-son', 'Long Sơn'], ['truclamdl', 'truc-lam', 'Trúc Lâm'],
    ['baidinh', 'bai-dinh', 'Bái Đính'], ['yentu', 'yen-tu', 'Yên Tử'], ['bavang', 'ba-vang', 'Ba Vàng'], ['taythien', 'tay-thien', 'Tây Thiên'],
    ['chuaha', 'chua-ha', 'Chùa Hà'], ['motcot', 'mot-cot', 'Một Cột'], ['tranquoc', 'tran-quoc', 'Trấn Quốc'], ['quansu', 'quan-su', 'Quán Sứ'],
    ['buulong', 'buu-long', 'Bửu Long'], ['vinhtrang', 'vinh-trang', 'Vĩnh Tràng'], ['hoquoc', 'ho-quoc', 'Hộ Quốc'], ['tayan', 'tay-an', 'Tây An'],
    ['giaclam', 'giac-lam', 'Giác Lâm'], ['ngochoang', 'ngoc-hoang', 'Ngọc Hoàng'], ['vnquoctu', 'quoc-tu', 'Quốc Tự'], ['ang', 'chua-ang', 'Chùa Âng'],
    ['linhungnn', 'non-nuoc', 'Non Nước'], ['hanglyson', 'chua-hang', 'Chùa Hang'], ['linhphuoc', 'linh-phuoc', 'Linh Phước'], ['tuhieu', 'tu-hieu', 'Từ Hiếu'], ['hoangsa', 'hoang-sa', 'Hoàng Sa'], ['tslon', 'truong-sa-lon', 'Trường Sa Lớn'], ['songtutay', 'song-tu-tay', 'Song Tử Tây'], ['nuimot', 'nui-mot', 'Núi Một'], ['sonca', 'son-ca', 'Sơn Ca'], ['namyet', 'nam-yet', 'Nam Yết'], ['sinhton', 'sinh-ton', 'Sinh Tồn'], ['tudam', 'tu-dam', 'Từ Đàm'], ['thienan', 'thien-an', 'Thiên Ấn'], ['quangduc', 'quang-duc-tanh-linh', 'Quảng Đức (Tánh Linh)'], ['buuson', 'buu-son', 'Bửu Sơn'], ['vanthien', 'van-thien', 'Vạn Thiện'], ['phathoc', 'phat-hoc-phan-thiet', 'Phật Học (Phan Thiết)'], ['ngamison', 'nga-mi-son', 'Nga Mi Sơn'], ['kimson', 'kim-son', 'Kim Sơn'], ['phaphoi', 'phap-hoi', 'Pháp Hội'], ['linhquangpq', 'linh-quang-phu-quy', 'Linh Quang (Phú Quý)'], ['lienhoapq', 'lien-hoa-phu-quy', 'Liên Hoa (Phú Quý)'], ['lang', 'lang', 'Láng'], ['kimlien', 'kim-lien', 'Kim Liên'], ['bada', 'ba-da', 'Bà Đá'], ['tramgian', 'tram-gian', 'Trăm Gian'], ['boda', 'bo-da', 'Bổ Đà'], ['tieuson', 'tieu-son', 'Tiêu Sơn'], ['phuluu', 'phu-luu', 'Phù Lưu'], ['hoayen', 'hoa-yen', 'Hoa Yên'], ['truclamyt', 'truc-lam-yen-tu', 'Trúc Lâm Yên Tử'], ['huongtich', 'huong-tich', 'Hương Tích'], ['baoquoc', 'bao-quoc', 'Báo Quốc'], ['huyenkhong', 'huyen-khong', 'Huyền Không Sơn Thượng'], ['phuocduyen', 'phuoc-duyen', 'Phước Duyên'], ['thienlam', 'thien-lam', 'Thiền Lâm'], ['chuacau', 'chua-cau', 'Chùa Cầu'], ['phuoclam', 'phuoc-lam', 'Phước Lâm'], ['tamthai', 'tam-thai', 'Tam Thai'], ['haitang', 'hai-tang', 'Hải Tạng'], ['linhunbana', 'linh-ung-ba-na', 'Linh Ứng Bà Nà'], ['longkhanh', 'long-khanh', 'Long Khánh'], ['ongnui', 'ong-nui', 'Ông Núi'], ['linhsondl', 'linh-son-da-lat', 'Linh Sơn (Đà Lạt)'], ['vanhanh', 'van-hanh', 'Vạn Hạnh'], ['xaloi', 'xa-loi', 'Xá Lợi'], ['giacvien', 'giac-vien', 'Giác Viên'], ['hoangphap', 'hoang-phap', 'Hoằng Pháp'], ['hoison', 'hoi-son', 'Hội Sơn'], ['phapvan', 'phap-van', 'Pháp Vân'], ['vanduc', 'van-duc', 'Vạn Đức'], ['vanlinh', 'van-linh', 'Vạn Linh'], ['hangchaudoc', 'hang-chau-doc', 'Hang (Châu Đốc)'], ['dau', 'dau', 'Dâu'], ['butthap', 'but-thap', 'Bút Tháp'], ['phattich', 'phat-tich', 'Phật Tích'], ['vinhnghiembg', 'vinh-nghiem-bg', 'Vĩnh Nghiêm (Bắc Giang)'], ['tayyentu', 'tay-yen-tu', 'Tây Yên Tử'], ['caibau', 'cai-bau', 'Cái Bầu'], ['conson', 'con-son', 'Côn Sơn'], ['thanhmai', 'thanh-mai', 'Thanh Mai'], ['duhang', 'du-hang', 'Dư Hàng'], ['tamthanh', 'tam-thanh', 'Tam Thanh'], ['thay', 'thay', 'Thầy'], ['tayphuong', 'tay-phuong', 'Tây Phương'], ['mia', 'mia', 'Mía'], ['huong', 'huong', 'Hương'], ['bichdong', 'bich-dong', 'Bích Động'], ['badanh', 'ba-danh', 'Bà Đanh'], ['doison', 'doi-son', 'Đọi Sơn'], ['keo', 'keo', 'Keo'], ['phominh', 'pho-minh', 'Phổ Minh'], ['cole', 'co-le', 'Cổ Lễ'], ['hoikhanh', 'hoi-khanh', 'Hội Khánh'], ['buuphong', 'buu-phong', 'Bửu Phong'], ['kleang', 'kleang', 'Kh\'Leang'], ['phudung', 'phu-dung', 'Phù Dung'], ['truclampn', 'truc-lam-phuong-nam', 'Trúc Lâm Phương Nam'], ['taku', 'ta-cu', 'Tà Cú'], ['chucthanh', 'chuc-thanh', 'Chúc Thánh'], ['thapthap', 'thap-thap', 'Thập Tháp'], ['cothach', 'co-thach', 'Cổ Thạch'], ['minhthanh', 'minh-thanh', 'Minh Thành'], ['khaidoan', 'khai-doan', 'Khải Đoan'], ['daitue', 'dai-tue', 'Đại Tuệ']]
    .map(([site, id, name]) => ({ id: `${id}-1`, name: `${name} 1`, site })),
];
const siteOf = (roomId) => ROOMS.find((r) => r.id === roomId)?.site || 'ammay';
const rooms = new Map(ROOMS.map((r) => [r.id, new Map()]));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/rooms') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(ROOMS.map((r) => ({ ...r, count: rooms.get(r.id).size }))));
    return;
  }
  if (url.pathname === '/api/merit') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(meritPublic()));
    return;
  }
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(PUBLIC, path.normalize(rel));
  if (!file.startsWith(PUBLIC)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error('not file');
    const ext = path.extname(file);
    const modified = s.mtime.toUTCString();
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': 'no-cache',
      'last-modified': modified,
      'accept-ranges': 'bytes',
    };
    // trình duyệt đã có bản mới nhất
    const since = Date.parse(req.headers['if-modified-since'] || '');
    if (since && Math.floor(s.mtimeMs / 1000) * 1000 <= since) {
      res.writeHead(304, headers).end();
      return;
    }
    const body = await readFile(file);
    // tải theo đoạn — Safari cần để phát audio
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      let start = range[1] ? +range[1] : body.length - +range[2];
      let end = range[1] && range[2] ? +range[2] : body.length - 1;
      start = Math.max(0, start);
      end = Math.min(end, body.length - 1);
      if (start > end) {
        res.writeHead(416, { 'content-range': `bytes */${body.length}` }).end();
        return;
      }
      res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${body.length}`, 'content-length': end - start + 1 });
      res.end(req.method === 'HEAD' ? undefined : body.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { ...headers, 'content-length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Không tìm thấy');
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 });
let nextId = 1;

const clean = (s) => String(s ?? '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 20) || 'Khách';
const clamp = (v, a, b) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : 0);

// ---------- Công đức: đếm chung cả chùa theo ngày giờ Việt Nam ----------
const MERIT_PER_DAY = 3; // mỗi người
const MERIT_PER_IP = 30; // chặn lạm dụng (nhiều người dùng chung mạng vẫn đủ)
const merit = { date: vnDate(), total: 0, recent: [], byUser: new Map(), byIp: new Map() };
let meritDirty = false;
function meritToday() {
  const d = vnDate();
  if (merit.date !== d) {
    Object.assign(merit, { date: d, total: 0, recent: [], byUser: new Map(), byIp: new Map() });
    meritDirty = true;
  }
  return merit;
}
const meritPublic = () => ({ date: meritToday().date, total: merit.total, recent: merit.recent });

// ---------- Lưu trữ lâu dài (Postgres hoặc file) ----------
const storage = await openStorage({ dataDir: DATA_DIR });
const profiles = await storage.loadProfiles();
console.log(`Lưu trữ: ${storage.kind === 'postgres' ? 'cơ sở dữ liệu Postgres' : 'file trong ' + DATA_DIR} · đã nạp ${profiles.size} hồ sơ Phật tử`);
{
  const saved = await storage.loadKV('merit');
  if (saved?.date === vnDate()) {
    Object.assign(merit, { ...saved, byUser: new Map(saved.byUser), byIp: new Map(saved.byIp) });
  }
}
const dirtyProfiles = new Set();
let flushing = null;
// Ghi những hồ sơ đã đổi + sổ công đức (gom lại mỗi vài giây)
async function flush() {
  if (flushing) return flushing;
  const uids = [...dirtyProfiles];
  const meritChanged = meritDirty;
  if (!uids.length && !meritChanged) return;
  dirtyProfiles.clear();
  meritDirty = false;
  flushing = (async () => {
    try {
      await storage.saveProfiles(uids.map((u) => [u, profiles.get(u)]));
      if (meritChanged) {
        await storage.saveKV('merit', { ...merit, byUser: [...merit.byUser], byIp: [...merit.byIp] });
      }
    } catch (e) {
      // lỗi mạng tạm thời: để lần sau ghi lại
      console.error('Không lưu được dữ liệu:', e.message);
      uids.forEach((u) => dirtyProfiles.add(u));
      if (meritChanged) meritDirty = true;
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}
setInterval(flush, 4000);
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    await flush();
    await flush(); // phần đổi trong lúc đang ghi
    await storage.close();
    process.exit(0);
  });
}

// ---------- Hồ sơ Phật tử: điểm phước / nghiệp ----------
function getProfile(uid, name) {
  let p = profiles.get(uid);
  if (!p) {
    p = newProfile(name);
    profiles.set(uid, p);
    dirtyProfiles.add(uid);
  }
  return p;
}
// Ghi nhận một việc; nếu được tính điểm thì báo cho chính người đó
function award(ws, uid, kind, opts) {
  const p = profiles.get(uid);
  const entry = p && applyEvent(p, kind, opts);
  if (!entry) return;
  dirtyProfiles.add(uid);
  if (!entry.silent) ws.send(JSON.stringify({ t: 'karma', entry, phuoc: p.phuoc, nghiep: p.nghiep }));
}

function broadcast(roomId, msg, exceptId) {
  const data = JSON.stringify(msg);
  for (const [id, m] of rooms.get(roomId)) if (id !== exceptId && m.ws.readyState === 1) m.ws.send(data);
}
const sendCount = (roomId) => broadcast(roomId, { t: 'count', n: rooms.get(roomId).size });

// ---------- Lá rơi trên sân: mỗi chánh điện một sân, mọi người cùng thấy ----------
// Lá: [id, x, z, góc xoay, màu]. Trình duyệt tự đẩy lá ra khỏi bệ tượng, hồ, bụi cây.
const LEAF_MAX = 90;
const leafRooms = new Map(ROOMS.map((r) => [r.id, { list: new Map(), next: 1 }]));
const r2 = (v) => Math.round(v * 100) / 100;
function spawnLeaves(roomId, n) {
  const L = leafRooms.get(roomId);
  const add = [];
  for (let i = 0; i < n && L.list.size < LEAF_MAX; i++) {
    const leaf = [L.next++, r2(-15 + Math.random() * 30), r2(23 + Math.random() * 15.5), r2(Math.random() * 6.28), (Math.random() * 4) | 0];
    L.list.set(leaf[0], leaf);
    add.push(leaf);
  }
  return add;
}
for (const r of ROOMS) spawnLeaves(r.id, 45);
// lá rụng thêm dần khi có người trong chùa
setInterval(() => {
  for (const r of ROOMS) {
    if (r.site !== 'ammay' || !rooms.get(r.id).size) continue;
    const add = spawnLeaves(r.id, 1 + ((Math.random() * 3) | 0));
    if (add.length) broadcast(r.id, { t: 'leaves', add });
  }
}, 10000);

// ---------- Ruộng lúa, vườn rau, vườn cây ăn trái (khu Am Mây): mỗi chánh điện dùng chung ----------
// Mỗi ô lưu thời điểm trồng (ms); lúc mở máy chủ cho tuổi ngẫu nhiên để có sẵn vài ô chín.
const fieldRooms = new Map(ROOMS.filter((r) => r.site === 'ammay').map((r) => [r.id, Array.from({ length: PLOTS }, () => Date.now() - Math.random() * RIPE_AGE * 1.6 * 1000)]));
const fieldAges = (roomId) => fieldRooms.get(roomId)?.map((t) => Math.round((Date.now() - t) / 1000));
const vegRooms = new Map(ROOMS.filter((r) => r.site === 'ammay').map((r) => [r.id, Array.from({ length: VEG_PLOTS }, () => Date.now() - (VEG_RIPE_AGE + 10 + Math.random() * 60) * 1000)]));
const vegAges = (roomId) => vegRooms.get(roomId)?.map((t) => Math.round((Date.now() - t) / 1000));
const orchardRooms = new Map(ROOMS.filter((r) => r.site === 'ammay').map((r) => [r.id, Array.from({ length: ORCHARD_COUNT }, () => Date.now() - Math.random() * FRUIT_RIPE_AGE * 1.6 * 1000)]));
const orchardAges = (roomId) => orchardRooms.get(roomId)?.map((t) => Math.round((Date.now() - t) / 1000));

// ---------- Tượng La Hán bám bụi: mỗi chánh điện một hành lang, mọi người cùng thấy ----------
const DUST_MAX = 40;
const dustRooms = new Map(ROOMS.map((r) => [r.id, new Set()]));
function dustSome(roomId, n) {
  const D = dustRooms.get(roomId);
  const clean = DUST_IDS.filter((id) => !D.has(id));
  const add = [];
  while (n-- > 0 && clean.length && D.size < DUST_MAX) {
    const id = clean.splice((Math.random() * clean.length) | 0, 1)[0];
    D.add(id);
    add.push(id);
  }
  return add;
}
for (const r of ROOMS) dustSome(r.id, 24);
// bụi bám thêm dần khi có người trong chùa
setInterval(() => {
  for (const r of ROOMS) {
    if (r.site !== 'ammay' || !rooms.get(r.id).size) continue;
    const add = dustSome(r.id, 1);
    if (add.length) broadcast(r.id, { t: 'dust', add });
  }
}, 30000);

wss.on('connection', (ws, req) => {
  let me = null;
  let roomId = null;
  let uid = null;
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  let tokens = 20;
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  const refill = setInterval(() => (tokens = Math.min(20, tokens + 5)), 1000);
  let bellTimes = []; // phát hiện thỉnh chuông dồn dập
  let lastChat = 0;

  ws.on('message', (buf) => {
    if (--tokens < 0) return; // giới hạn tốc độ
    let m;
    try { m = JSON.parse(buf); } catch { return; }

    if (m.t === 'hello' && !me) {
      roomId = rooms.has(m.room) ? m.room : ROOMS[0].id;
      const members = rooms.get(roomId);
      if (members.size >= MAX_PER_ROOM) {
        ws.send(JSON.stringify({ t: 'full' }));
        ws.close();
        return;
      }
      me = {
        id: String(nextId++), name: clean(m.name), robe: clamp(m.robe, 0, 50) | 0,
        sandals: clamp(m.sandals, 0, 50) | 0, x: 0, z: 16, seat: null,
      };
      uid = typeof m.uid === 'string' && /^[a-z0-9]{8,32}$/i.test(m.uid) ? m.uid : 'ip:' + ip;
      const used = meritToday().byUser.get(uid) || 0;
      getProfile(uid, me.name).name = me.name;
      dirtyProfiles.add(uid);
      ws.send(JSON.stringify({
        t: 'welcome', id: me.id, room: roomId, peers: [...members.values()].map((p) => p.p),
        merit: { ...meritPublic(), used },
        leaves: [...leafRooms.get(roomId).list.values()],
        dust: [...dustRooms.get(roomId)],
        field: fieldAges(roomId),
        veg: vegAges(roomId),
        orchard: orchardAges(roomId),
      }));
      broadcast(roomId, { t: 'join', p: me });
      members.set(me.id, { ws, p: me, uid });
      sendCount(roomId);
      award(ws, uid, 'visit');
      return;
    }
    if (!me) return;

    if (m.t === 'move') {
      // trong chánh điện và ngoài sân (khu Quan Âm)
      // khu Tam Chúc rộng hơn nhiều (hồ, sân lớn, sườn núi)
      const wide = siteOf(roomId) !== 'ammay'; // Tam Chúc và các chùa miền Nam: khu rộng
      me.x = clamp(m.x, wide ? -260 : -60, wide ? 260 : 212); // tới hết Làng Mây phía đông
      me.z = clamp(m.z, wide ? -320 : -220, wide ? 320 : 160); // z dưới -100: tầng 2 khu tự học (toạ độ ảo)
      me.seat = Number.isInteger(m.seat) && m.seat >= 0 && m.seat < 128 ? m.seat : null;
      // w: đi nhanh bằng bản đồ — người khác thấy hiện ngay ở chỗ mới
      // ride: đang đi xe đạp / ngồi xích lô / xe ngựa ở Làng Mây
      const ride = ['bike', 'cyclo', 'cart'].includes(m.ride) ? m.ride : undefined;
      broadcast(roomId, { t: 'move', id: me.id, x: me.x, z: me.z, seat: me.seat, w: m.w ? 1 : undefined, ride }, me.id);
    } else if (m.t === 'act' && ['gassho', 'bow', 'bell', 'drum', 'incense', 'greatbell', 'wipe'].includes(m.a)) {
      const to = typeof m.to === 'string' ? m.to.slice(0, 12) : undefined;
      const n = m.a === 'incense' ? (m.n === 3 ? 3 : 1) : undefined;
      const place = m.a === 'incense' && typeof m.place === 'string' && /^[a-z0-9]{1,16}$/.test(m.place) ? m.place : undefined; // tên lư hương (mỗi khu một bộ)
      const statue = m.a === 'wipe' && DUST_IDS.includes(m.id) ? m.id : undefined; // đang lau tượng nào
      broadcast(roomId, { t: 'act', id: me.id, a: m.a, to, n, place, statue }, me.id);
      if (m.a === 'bow') award(ws, uid, 'bow');
      else if (m.a === 'incense') award(ws, uid, 'incense', { n });
      else if (m.a === 'bell' || m.a === 'drum' || m.a === 'greatbell') {
        const now = Date.now();
        bellTimes = bellTimes.filter((t) => now - t < 30e3);
        bellTimes.push(now);
        if (bellTimes.length >= 5) {
          bellTimes = [];
          award(ws, uid, 'noise');
        } else {
          award(ws, uid, 'bell');
        }
      }
    } else if (m.t === 'merit') {
      const st = meritToday();
      const used = st.byUser.get(uid) || 0;
      const ipUsed = st.byIp.get(ip) || 0;
      if (used >= MERIT_PER_DAY || ipUsed >= MERIT_PER_IP) {
        ws.send(JSON.stringify({ t: 'merit-denied', used: Math.max(used, MERIT_PER_DAY) }));
        return;
      }
      st.byUser.set(uid, used + 1);
      st.byIp.set(ip, ipUsed + 1);
      st.total++;
      const name = m.anon ? null : me.name;
      st.recent.unshift({ name, at: Date.now() });
      st.recent.length = Math.min(st.recent.length, 12);
      meritDirty = true;
      ws.send(JSON.stringify({ t: 'merit-ok', used: used + 1, total: st.total, recent: st.recent }));
      broadcast(roomId, { t: 'merit', id: me.id, total: st.total, recent: st.recent }, me.id);
      award(ws, uid, 'merit');
    } else if (m.t === 'karma' && CLIENT_KINDS.includes(m.kind)) {
      award(ws, uid, m.kind);
    } else if (m.t === 'profile') {
      // xem hồ sơ: 'me' hoặc mã người đang ở cùng chánh điện (không lộ mã người dùng)
      const member = m.id === 'me' ? { uid } : rooms.get(roomId).get(String(m.id));
      const p = member && profiles.get(member.uid);
      ws.send(JSON.stringify({ t: 'profile', req: m.req, profile: p ? publicProfile(p) : null }));
    } else if (m.t === 'take-sandal') {
      // lấy một chiếc dép của người đang ở cùng chánh điện
      const target = rooms.get(roomId).get(String(m.id));
      if (!target || target.p.id === me.id || target.p.missing) return;
      target.p.missing = true;
      broadcast(roomId, { t: 'sandal-taken', id: target.p.id, by: me.id });
      award(ws, uid, 'steal');
    } else if (m.t === 'sandal-return') {
      if (!me.missing) return;
      me.missing = false;
      broadcast(roomId, { t: 'sandal-returned', id: me.id }, me.id);
    } else if (m.t === 'broom') {
      // cầm / trả chổi quét sân
      me.broom = !!m.on;
      broadcast(roomId, { t: 'broom', id: me.id, on: me.broom }, me.id);
    } else if (m.t === 'harvest' && Number.isInteger(m.i) && m.i >= 0 && m.i < PLOTS) {
      // gặt một ô lúa đã chín; phải đang đứng (hoặc vừa đi tới) trong ô đó
      const F = fieldRooms.get(roomId);
      if (!F || (Date.now() - F[m.i]) / 1000 < RIPE_AGE) return;
      const r = plotRect(m.i);
      if (me.x < r.minX - 2 || me.x > r.maxX + 2 || me.z < r.minZ - 2 || me.z > r.maxZ + 2) return;
      F[m.i] = Date.now();
      broadcast(roomId, { t: 'field', i: m.i, age: 0, by: me.id });
      award(ws, uid, 'harvest');
    } else if (m.t === 'pick-veg' && Number.isInteger(m.i) && m.i >= 0 && m.i < VEG_PLOTS) {
      // hái một luống rau đã tươi tốt; phải đang đứng gần luống đó
      const V = vegRooms.get(roomId);
      if (!V || (Date.now() - V[m.i]) / 1000 < VEG_RIPE_AGE) return;
      const r = vegRect(m.i);
      if (me.x < r.minX - 2.5 || me.x > r.maxX + 2.5 || me.z < r.minZ - 2.5 || me.z > r.maxZ + 2.5) return;
      V[m.i] = Date.now();
      broadcast(roomId, { t: 'veg', i: m.i, age: 0, by: me.id });
      award(ws, uid, 'veg');
    } else if (m.t === 'pick-fruit' && Number.isInteger(m.i) && m.i >= 0 && m.i < ORCHARD_COUNT) {
      // hái trái cây chín ở vườn cạnh điện Quan Âm; phải đứng gần gốc cây
      const O = orchardRooms.get(roomId);
      if (!O || (Date.now() - O[m.i]) / 1000 < FRUIT_RIPE_AGE) return;
      const tr = ORCHARD_TREES[m.i];
      if (Math.hypot(me.x - tr.x, me.z - tr.z) > 3.5) return;
      O[m.i] = Date.now();
      broadcast(roomId, { t: 'orchard', i: m.i, age: 0, by: me.id });
      award(ws, uid, 'fruit');
    } else if (m.t === 'sweep' && Array.isArray(m.ids)) {
      if (!me.broom) return;
      const L = leafRooms.get(roomId);
      const gone = [];
      for (const id of m.ids.slice(0, 12)) if (L.list.delete(id)) gone.push(id);
      if (!gone.length) return;
      broadcast(roomId, { t: 'leaves', gone, by: me.id }, me.id);
      award(ws, uid, 'sweep', { n: gone.length });
    } else if (m.t === 'wipe' && Number.isInteger(m.id)) {
      // lau sạch một tượng La Hán đang bám bụi; phải đứng trước tượng đó
      const D = dustRooms.get(roomId);
      if (!D.has(m.id)) return;
      const sp = lahanSpot(m.id);
      if (Math.hypot(me.x - sp.standX, me.z - sp.z) > 2.5) return;
      D.delete(m.id);
      broadcast(roomId, { t: 'dust', gone: [m.id], by: me.id }, me.id);
      award(ws, uid, 'wipe');
    } else if (m.t === 'chat') {
      // lời chat hiện trên đầu người nói; tối đa 80 ký tự, cách nhau ít nhất 1 giây
      const text = String(m.text ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
      const now = Date.now();
      if (!text || now - lastChat < 1000) return;
      lastChat = now;
      broadcast(roomId, { t: 'chat', id: me.id, text }, me.id);
    } else if (m.t === 'name') {
      me.name = clean(m.name);
      const p = profiles.get(uid);
      if (p) {
        p.name = me.name;
        dirtyProfiles.add(uid);
      }
      broadcast(roomId, { t: 'name', id: me.id, name: me.name }, me.id);
    }
  });

  ws.on('close', () => {
    clearInterval(refill);
    if (!me) return;
    rooms.get(roomId).delete(me.id);
    broadcast(roomId, { t: 'leave', id: me.id });
    sendCount(roomId);
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

server.listen(PORT, () => console.log(`Am Mây đang chạy tại http://localhost:${PORT}`));
