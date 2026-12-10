import { esc, $ } from '../ui/dom.js';

export class CampaignEditor {
  constructor(store, root) { this.store = store; this.root = root; this.camp = this.blank(); this.refresh(); }
  blank() { return { id: 'cp_' + Date.now().toString(36), name: 'Chiến dịch mới', description: '', published: false, levelIds: [] }; }
  async refresh() { this.levels = await this.store.listLevels(); this.camps = await this.store.listCampaigns(); this.render(); }

  render() {
    const C = this.camp, r = this.root, name = id => this.levels.find(l => l.id === id)?.name;
    r.innerHTML = `
      <aside class="side"><button id="new">+ Chiến dịch mới</button>
        ${this.camps.map(c => `<div class="item ${c.id === C.id ? 'on' : ''}" data-id="${esc(c.id)}">${esc(c.name)} ${c.published ? '🟢' : '⚪'}</div>`).join('')}</aside>
      <section class="main">
        <div class="row"><label>Tên <input id="name" value="${esc(C.name)}"></label>
          <label>Mô tả <input id="desc" size="40" value="${esc(C.description)}"></label>
          <label><input id="pub" type="checkbox" ${C.published ? 'checked' : ''}> Đăng (hiện trên menu)</label></div>
        <div class="cols">
          <div><b>Kho màn chơi</b>${this.levels.map(l => `<div class="item"><span>${esc(l.name)}</span><button data-add="${esc(l.id)}">＋</button></div>`).join('')}</div>
          <div><b>Thứ tự trong chiến dịch</b>${C.levelIds.map((id, i) => `<div class="item"><span>${i + 1}. ${esc(name(id) ?? '(đã xoá)')}</span>
            <button data-up="${i}">↑</button><button data-dn="${i}">↓</button><button data-rm="${i}">✕</button></div>`).join('') || '<p class="hint">Chưa có màn nào.</p>'}</div>
        </div>
        <div id="msg"></div>
        <div class="row"><button id="save" class="pri">💾 Lưu</button><button id="del" class="danger">Xoá chiến dịch</button></div>
        <p class="hint">Đăng cho mọi người: lưu ở đây, bấm "Xuất published.js" ở trên cùng, rồi ghi đè file data/published.js trong dự án.</p>
      </section>`;
    r.querySelectorAll('.item[data-id]').forEach(el => el.onclick = () => { this.camp = structuredClone(this.camps.find(c => c.id === el.dataset.id)); this.render(); });
    $(r, '#new').onclick = () => { this.camp = this.blank(); this.render(); };
    $(r, '#name').oninput = e => { C.name = e.target.value; };
    $(r, '#desc').oninput = e => { C.description = e.target.value; };
    $(r, '#pub').onchange = e => { C.published = e.target.checked; };
    r.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { C.levelIds.push(b.dataset.add); this.render(); });
    r.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { C.levelIds.splice(+b.dataset.rm, 1); this.render(); });
    const swap = (i, j) => { if (j < 0 || j >= C.levelIds.length) return; [C.levelIds[i], C.levelIds[j]] = [C.levelIds[j], C.levelIds[i]]; this.render(); };
    r.querySelectorAll('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
    r.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => swap(+b.dataset.dn, +b.dataset.dn + 1));
    $(r, '#save').onclick = () => this.save();
    $(r, '#del').onclick = async () => { if (confirm('Xoá chiến dịch này?')) { await this.store.deleteCampaign(C.id); this.camp = this.blank(); this.refresh(); } };
  }

  async save() {
    const C = this.camp, errs = [];
    if (!C.name.trim()) errs.push('Chưa đặt tên.');
    if (!C.levelIds.length) errs.push('Cần ít nhất 1 màn.');
    if (C.levelIds.some(id => !this.levels.some(l => l.id === id))) errs.push('Có màn đã bị xoá, hãy bỏ khỏi danh sách.');
    if (!errs.length) { await this.store.saveCampaign(C); await this.refresh(); }
    const m = $(this.root, '#msg');
    m.className = errs.length ? 'errs' : 'ok';
    m.innerHTML = errs.length ? errs.map(e => '• ' + esc(e)).join('<br>') : 'Đã lưu.';
  }
}
