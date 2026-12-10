import { DEFAULT_LEVEL, DEFAULT_CAMPAIGN } from './defaultLevel.js';
import { normalizeLevel } from './schema.js';

// Lớp lưu trữ DUY NHẤT. API đều async nên sau này thay bằng fetch() tới server mà không đụng code khác.
// Nguồn dữ liệu: (1) mặc định trong code, (2) data/published.js (chung cho mọi người chơi), (3) localStorage (bản nháp của admin).
const K = { levels: 'td_levels', campaigns: 'td_campaigns', progress: 'td_progress' };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const upsert = (arr, x) => { const i = arr.findIndex(y => y.id === x.id); i < 0 ? arr.push(x) : (arr[i] = x); return arr; };
const merge = (...lists) => [...new Map(lists.flat().map(x => [x.id, x])).values()];

export class LevelStore {
  // data/published.js nạp bằng <script> và gán window.PUBLISHED_DATA (fetch bị chặn khi mở file trực tiếp)
  async _pub() { return { levels: [], campaigns: [], ...(globalThis.PUBLISHED_DATA || {}) }; }
  async listLevels() { const p = await this._pub(); return merge([DEFAULT_LEVEL], p.levels, read(K.levels, [])).map(normalizeLevel); }
  async getLevel(id) { return (await this.listLevels()).find(l => l.id === id) || null; }
  async saveLevel(l) { write(K.levels, upsert(read(K.levels, []), l)); }
  async deleteLevel(id) { write(K.levels, read(K.levels, []).filter(x => x.id !== id)); }

  async listCampaigns(onlyPublished = false) {
    const p = await this._pub();
    const all = merge([DEFAULT_CAMPAIGN], p.campaigns, read(K.campaigns, []));
    return onlyPublished ? all.filter(c => c.published) : all;
  }
  async getCampaign(id) { return (await this.listCampaigns()).find(c => c.id === id) || null; }
  async saveCampaign(c) { write(K.campaigns, upsert(read(K.campaigns, []), c)); }
  async deleteCampaign(id) { write(K.campaigns, read(K.campaigns, []).filter(x => x.id !== id)); }

  // Tiến độ người chơi: số màn đã hoàn thành trong 1 chiến dịch
  async getProgress(cid) { return read(K.progress, {})[cid] || 0; }
  async setProgress(cid, n) { const p = read(K.progress, {}); p[cid] = Math.max(p[cid] || 0, n); write(K.progress, p); }

  // Gói để đăng cho mọi người: lưu thành data/published.json
  async exportBundle() {
    const campaigns = (await this.listCampaigns(true)).filter(c => c.id !== 'default');
    const ids = new Set(campaigns.flatMap(c => c.levelIds));
    const levels = (await this.listLevels()).filter(l => ids.has(l.id) && l.id !== 'default');
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem('td_game_settings') || '{}'); } catch {}
    return { levels, campaigns, settings };
  }
  async importBundle(b) {
    if (b.settings) write('td_game_settings', b.settings);
    for (const l of b.levels || []) await this.saveLevel(l);
    for (const c of b.campaigns || []) await this.saveCampaign(c);
  }
}
