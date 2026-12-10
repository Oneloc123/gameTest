// Thêm đơn vị mới = thêm 1 mục dữ liệu vào đây. Không cần sửa logic.
export const TOWERS = {
  arrow:  { name: 'Cung thủ', cost: 40, range: 5,   damage: 12, cooldown: 0.6, projSpeed: 16, color: 0x3fa7ff },
  cannon: { name: 'Pháo',     cost: 80, range: 4.5, damage: 30, cooldown: 1.6, projSpeed: 10, color: 0xff7043, splash: 2 },
};

export const ENEMIES = {
  grunt: { name: 'Lính',    hp: 40,  speed: 2.2, reward: 8,  color: 0x7bd36b, size: 0.6 },
  fast:  { name: 'Nhanh',   hp: 25,  speed: 4.0, reward: 10, color: 0xffe14a, size: 0.45 },
  tank:  { name: 'Giáp dày', hp: 160, speed: 1.4, reward: 25, color: 0xb15cff, size: 0.85 },
};

// Sinh wave theo số thứ tự. Muốn wave thủ công: thay bằng mảng.
export function buildWave(n) {
  const list = [{ type: 'grunt', count: 5 + n * 2, gap: 0.9 }];
  if (n >= 2) list.push({ type: 'fast', count: n * 2, gap: 0.6 });
  if (n >= 4) list.push({ type: 'tank', count: Math.floor(n / 2), gap: 1.8 });
  return list;
}
