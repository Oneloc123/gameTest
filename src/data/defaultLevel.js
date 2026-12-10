import { MAP, RULES } from '../config/map.js';
import { buildWave } from '../config/units.js';

// Màn + chiến dịch dựng sẵn trong code, luôn có mặt.
export const DEFAULT_LEVEL = {
  id: 'default', name: 'Đồng cỏ', cols: MAP.cols, rows: MAP.rows, tile: MAP.tile, path: MAP.path,
  startGold: RULES.startGold, startLives: RULES.startLives,
  terrain: {}, commandCenter: { enabled: true, hp: 500 },
  waves: Array.from({ length: RULES.totalWaves }, (_, i) => buildWave(i + 1)),
};
export const DEFAULT_CAMPAIGN = { id: 'default', name: 'Chiến dịch mẫu', description: 'Màn khởi đầu.', published: true, levelIds: ['default'] };
