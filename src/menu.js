import { LevelStore } from './data/LevelStore.js';
import { esc } from './ui/dom.js';

async function main() {
  const store = new LevelStore();
  const list = document.getElementById('list');
  const camps = await store.listCampaigns(true);
  list.innerHTML = '';
  for (const c of camps) {
    const done = await store.getProgress(c.id);
    const levels = await Promise.all(c.levelIds.map(id => store.getLevel(id)));
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = `<h2>${esc(c.name)}</h2><p>${esc(c.description)}</p><div class="lv">` + levels.map((l, i) => {
      const ok = l && i <= done;
      const label = `${i + 1}. ${esc(l?.name ?? '(thiếu màn)')}${i < done ? ' ✓' : ''}`;
      return ok ? `<a href="play.html?campaign=${encodeURIComponent(c.id)}&idx=${i}">${label}</a>` : `<span class="lock">🔒 ${label}</span>`;
    }).join('') + '</div>';
    list.appendChild(card);
  }
  if (!camps.length) list.textContent = 'Chưa có chiến dịch nào được đăng.';
}
main();
