import { ENEMIES } from '../config/units.js';

// Định dạng màn chơi (JSON thuần). Thêm trường mới (vd. towers cho phép xây) = sửa ở đây.
export const LIMITS = { minSize: 6, maxSize: 20 };

export function newLevel() {
  return { id: 'lv_' + Date.now().toString(36), name: 'Màn mới', cols: 12, rows: 12, tile: 2,
           startGold: 100, startLives: 10, path: [], terrain: {}, commandCenter: { enabled: true, hp: 500 }, waves: [[{ type: 'grunt', count: 5, gap: 1 }]] };
}

export function normalizeLevel(l) {
  return { ...newLevel(), ...l, tile: l.tile || 2, path: l.path || [], terrain: l.terrain || {}, commandCenter: l.commandCenter || { enabled: true, hp: 500 }, waves: l.waves || [] };
}

// Tập các ô nằm trên đường đi (đường chỉ gồm đoạn ngang/dọc giữa các điểm ngoặt)
export function pathCells(path) {
  const set = new Set();
  if (path.length === 1) set.add(path[0].join(','));
  for (let i = 0; i < path.length - 1; i++) {
    let [c, r] = path[i]; const [c2, r2] = path[i + 1];
    const dc = Math.sign(c2 - c), dr = Math.sign(r2 - r);
    while (c !== c2 || r !== r2) { set.add(c + ',' + r); c += dc; r += dr; }
    set.add(c2 + ',' + r2);
  }
  return set;
}

export function validateLevel(l) {
  const e = [], { minSize: lo, maxSize: hi } = LIMITS;
  if (!l.name?.trim()) e.push('Chưa đặt tên màn.');
  if (!(l.cols >= lo && l.cols <= hi && l.rows >= lo && l.rows <= hi)) e.push(`Kích thước phải từ ${lo} đến ${hi}.`);
  if (!(l.startGold >= 0) || !(l.startLives >= 1)) e.push('Vàng phải >= 0 và mạng phải >= 1.');
  if (l.path.length < 2) e.push('Đường đi cần ít nhất 2 điểm.');
  if (l.path.some(([c, r]) => c < 0 || r < 0 || c >= l.cols || r >= l.rows)) e.push('Có điểm đường đi nằm ngoài bản đồ.');
  for (let i = 0; i < l.path.length - 1; i++) {
    const [a, b] = [l.path[i], l.path[i + 1]];
    if (a[0] !== b[0] && a[1] !== b[1]) e.push(`Đoạn ${i + 1} bị chéo (chỉ cho phép ngang/dọc).`);
  }
  if (!l.waves.length) e.push('Cần ít nhất 1 wave.');
  l.waves.forEach((w, i) => {
    if (!w.length) e.push(`Wave ${i + 1} chưa có nhóm quái.`);
    w.forEach(g => { if (!ENEMIES[g.type] || !(g.count >= 1) || !(g.gap > 0)) e.push(`Wave ${i + 1}: nhóm quái không hợp lệ.`); });
  });
  return e;
}
