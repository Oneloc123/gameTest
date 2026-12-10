// Cấu hình mặc định được dùng làm mẫu; admin có thể ghi đè mọi trường trong gameplay settings.
export const TOWERS = {
  arrow:  { name: 'Cung thủ', enabled: true, cost: 40, range: 5, damage: 12, cooldown: 0.6, projSpeed: 16, hp: 100, color: '#3fa7ff', targeting: 'farthest' },
  cannon: { name: 'Pháo', enabled: true, cost: 80, range: 4.5, damage: 30, cooldown: 1.6, projSpeed: 10, hp: 180, color: '#ff7043', targeting: 'farthest', splash: 2 },
};

export const ENEMIES = {
  grunt: { name: 'Lính', enabled: true, hp: 40, speed: 2.2, reward: 8, color: '#7bd36b', size: 0.6, behavior: 'path', canAttackTowers: false, towerDamage: 8, attackRange: 1.4, attackCooldown: 1.2 },
  fast:  { name: 'Quái nhanh', enabled: true, hp: 25, speed: 4.0, reward: 10, color: '#ffe14a', size: 0.45, behavior: 'free', canAttackTowers: false, towerDamage: 6, attackRange: 1.4, attackCooldown: 0.8 },
  tank:  { name: 'Quái giáp dày', enabled: true, hp: 160, speed: 1.4, reward: 25, color: '#b15cff', size: 0.85, behavior: 'hunter', canAttackTowers: true, towerDamage: 20, attackRange: 1.6, attackCooldown: 1.2 },
};

export const ALLIES = {
  soldier: { name: 'Lính cận chiến', type: 'soldier', enabled: true, cost: 35, hp: 90, damage: 14, range: 1.5, speed: 3, cooldown: 0.8, color: '#58b5ff' },
  hero: { name: 'Anh hùng', type: 'hero', enabled: true, cost: 120, hp: 280, damage: 36, range: 2.2, speed: 3.4, cooldown: 0.55, color: '#ffc44d' },
};

export const TERRAINS = {
  grass: { name: 'Cỏ', color: '#538f50', buildable: true, speedMultiplier: 1, damagePerSecond: 0 },
  road: { name: 'Đường', color: '#b89b6a', buildable: false, speedMultiplier: 1, damagePerSecond: 0 },
  dirt: { name: 'Đất mềm', color: '#9b744c', buildable: true, speedMultiplier: 0.85, damagePerSecond: 0 },
  stone: { name: 'Đá', color: '#858b96', buildable: true, speedMultiplier: 1.15, damagePerSecond: 0 },
  water: { name: 'Nước', color: '#3278b6', buildable: false, speedMultiplier: 0.6, damagePerSecond: 0 },
  forest: { name: 'Rừng', color: '#285d3b', buildable: false, speedMultiplier: 0.8, damagePerSecond: 0 },
  mountain: { name: 'Núi', color: '#77818d', buildable: false, speedMultiplier: 0.55, damagePerSecond: 0 },
  lava: { name: 'Dung nham', color: '#bd4b24', buildable: false, speedMultiplier: 1, damagePerSecond: 10 },
};

// Sinh wave mặc định. Số lượng, loại quái và khoảng cách spawn vẫn chỉnh được trong editor của từng màn.
export function buildWave(n) {
  const list = [{ type: 'grunt', count: 5 + n * 2, gap: 0.9 }];
  if (n >= 2) list.push({ type: 'fast', count: n * 2, gap: 0.6 });
  if (n >= 4) list.push({ type: 'tank', count: Math.floor(n / 2), gap: 1.8 });
  return list;
}
