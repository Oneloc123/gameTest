import { LevelStore } from '../data/LevelStore.js';
import { ADMIN_PASSCODE } from '../config/admin.js';
import { LevelEditor } from './LevelEditor.js';
import { CampaignEditor } from './CampaignEditor.js';

const allowed = sessionStorage.td_admin === '1' ||
  (prompt('Mật khẩu admin:') === ADMIN_PASSCODE && (sessionStorage.td_admin = '1'));
if (!allowed) {
  document.body.innerHTML = '<p>Không có quyền truy cập. <a href="index.html">Về menu</a></p>';
} else {
  const store = new LevelStore();
  const levels = new LevelEditor(store, document.getElementById('levels'));
  const camps = new CampaignEditor(store, document.getElementById('camps'));
  // Cho phần cấu hình gameplay dùng lại editor và kho dữ liệu đang mở.
  window.__TD_LEVEL_STORE__ = store;
  window.__TD_LEVEL_EDITOR__ = levels;
  window.__TD_CAMPAIGN_EDITOR__ = camps;

  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    document.getElementById('levels').hidden = b.dataset.tab !== 'levels';
    document.getElementById('camps').hidden = b.dataset.tab !== 'camps';
    (b.dataset.tab === 'camps' ? camps : levels).refresh();
  });

  document.getElementById('export').onclick = async () => {
    const data = JSON.stringify(await store.exportBundle(), null, 2);
    const blob = new Blob([`window.PUBLISHED_DATA = ${data};\n`], { type: 'text/javascript' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'published.js' });
    a.click(); URL.revokeObjectURL(a.href);
  };
  document.getElementById('import').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { await store.importBundle(JSON.parse((await f.text()).replace(/^\s*window\.PUBLISHED_DATA\s*=\s*/, '').replace(/;\s*$/, ''))); levels.refresh(); camps.refresh(); alert('Đã nhập.'); }
    catch { alert('File JSON không hợp lệ.'); }
  };
}
