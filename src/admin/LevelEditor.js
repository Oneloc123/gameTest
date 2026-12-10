import { ENEMIES, buildWave } from '../config/units.js';
import { newLevel, validateLevel, pathCells, LIMITS } from '../data/schema.js';
import { esc, $ } from '../ui/dom.js';

export class LevelEditor {
  constructor(store, root) { this.store = store; this.root = root; this.level = newLevel(); this.refresh(); }
  async refresh() { this.levels = await this.store.listLevels(); this.render(); }

  render() {
    const L = this.level, r = this.root;
    r.innerHTML = `
      <aside class="side"><button id="new">+ Màn mới</button>
        ${this.levels.map(l => `<div class="item ${l.id === L.id ? 'on' : ''}" data-id="${esc(l.id)}">${esc(l.name)}</div>`).join('')}</aside>
      <section class="main">
        <div class="row">
          <label>Tên <input id="name" value="${esc(L.name)}"></label>
          <label>Cột <input id="cols" type="number" value="${L.cols}"></label>
          <label>Hàng <input id="rows" type="number" value="${L.rows}"></label>
          <label>Vàng <input id="startGold" type="number" value="${L.startGold}"></label>
          <label>Mạng <input id="startLives" type="number" value="${L.startLives}"></label>
        </div>
        <p class="hint">Bấm ô theo thứ tự từ điểm xuất phát đến căn cứ. Bấm ô không thẳng hàng, editor tự thêm góc ngoặt.</p>
        <div id="grid" class="egrid"></div>
        <div class="row"><button id="undo">↩ Bỏ điểm cuối</button><button id="clear">Xoá đường</button></div>
        <h4>Các wave</h4><div id="waves"></div>
        <div class="row"><button id="addw">+ Wave</button>
          <label>Tự tạo <input id="auto" type="number" value="8" min="1" max="30"> wave</label><button id="autob">Tạo</button></div>
        <div id="msg"></div>
        <div class="row"><button id="save" class="pri">💾 Lưu</button><button id="test">▶ Lưu & chơi thử</button><button id="del" class="danger">Xoá màn</button></div>
      </section>`;
    this.bind(); this.drawGrid(); this.drawWaves();
  }

  bind() {
    const r = this.root, L = this.level;
    r.querySelectorAll('.item').forEach(el => el.onclick = () => { this.level = structuredClone(this.levels.find(l => l.id === el.dataset.id)); this.render(); });
    $(r, '#new').onclick = () => { this.level = newLevel(); this.render(); };
    $(r, '#name').oninput = e => { L.name = e.target.value; };
    for (const f of ['cols', 'rows', 'startGold', 'startLives']) {
      $(r, '#' + f).oninput = e => {
        L[f] = +e.target.value;
        if ((f === 'cols' || f === 'rows') && L.cols >= LIMITS.minSize && L.rows >= LIMITS.minSize) {
          if (L.path.some(([c, y]) => c >= L.cols || y >= L.rows)) L.path = [];
          this.drawGrid();
        }
      };
    }
    $(r, '#grid').onclick = e => { const c = e.target.dataset; if (c.c !== undefined) { this.addPoint(+c.c, +c.r); this.drawGrid(); } };
    $(r, '#undo').onclick = () => { L.path.pop(); this.drawGrid(); };
    $(r, '#clear').onclick = () => { L.path = []; this.drawGrid(); };
    $(r, '#addw').onclick = () => { L.waves.push([{ type: 'grunt', count: 5, gap: 1 }]); this.drawWaves(); };
    $(r, '#autob').onclick = () => { L.waves = Array.from({ length: +$(r, '#auto').value || 8 }, (_, i) => buildWave(i + 1)); this.drawWaves(); };
    $(r, '#save').onclick = () => this.save();
    $(r, '#test').onclick = async () => { if (await this.save()) window.open('play.html?level=' + encodeURIComponent(L.id), '_blank'); };
    $(r, '#del').onclick = async () => {
      if (!confirm('Xoá màn này (bản đã lưu trong trình duyệt)?')) return;
      await this.store.deleteLevel(L.id); this.level = newLevel(); this.refresh();
    };
    const w = $(r, '#waves');
    w.oninput = e => {
      const d = e.target.dataset; if (!d.f) return;
      this.level.waves[d.w][d.g][d.f] = d.f === 'type' ? e.target.value : +e.target.value;
    };
    w.onclick = e => {
      const d = e.target.dataset, W = this.level.waves;
      if (d.a === 'rmw') W.splice(d.w, 1);
      else if (d.a === 'addg') W[d.w].push({ type: 'grunt', count: 5, gap: 1 });
      else if (d.a === 'rmg') W[d.w].splice(d.g, 1);
      else return;
      this.drawWaves();
    };
  }

  addPoint(c, r) {
    const p = this.level.path;
    if (!p.length) return void p.push([c, r]);
    const [lc, lr] = p.at(-1);
    if (lc === c && lr === r) return;
    if (lc !== c && lr !== r) p.push([c, lr]); // tự thêm góc ngoặt
    p.push([c, r]);
  }

  drawGrid() {
    const L = this.level, g = $(this.root, '#grid'), set = pathCells(L.path);
    g.style.gridTemplateColumns = `repeat(${L.cols}, 26px)`;
    let h = '';
    for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
      const i = L.path.findIndex(p => p[0] === c && p[1] === r);
      h += `<div class="cell ${set.has(c + ',' + r) ? 'p' : ''}" data-c="${c}" data-r="${r}">${i >= 0 ? i + 1 : ''}</div>`;
    }
    g.innerHTML = h;
  }

  drawWaves() {
    const opts = t => Object.entries(ENEMIES).map(([id, d]) => `<option value="${id}" ${id === t ? 'selected' : ''}>${esc(d.name)}</option>`).join('');
    $(this.root, '#waves').innerHTML = this.level.waves.map((w, i) => `
      <div class="wave"><b>Wave ${i + 1}</b> <button data-a="rmw" data-w="${i}">✕ wave</button>
        ${w.map((g, j) => `<div class="grp">
          <select data-w="${i}" data-g="${j}" data-f="type">${opts(g.type)}</select>
          SL <input type="number" min="1" data-w="${i}" data-g="${j}" data-f="count" value="${g.count}">
          cách (giây) <input type="number" min="0.1" step="0.1" data-w="${i}" data-g="${j}" data-f="gap" value="${g.gap}">
          <button data-a="rmg" data-w="${i}" data-g="${j}">✕</button></div>`).join('')}
        <button data-a="addg" data-w="${i}">+ nhóm quái</button></div>`).join('');
  }

  async save() {
    const L = this.level, msg = $(this.root, '#msg'), errs = validateLevel(L);
    if (errs.length) { msg.className = 'errs'; msg.innerHTML = errs.map(e => '• ' + esc(e)).join('<br>'); return false; }
    await this.store.saveLevel(L);
    this.levels = await this.store.listLevels();
    this.render(); $(this.root, '#msg').className = 'ok'; $(this.root, '#msg').textContent = 'Đã lưu.';
    return true;
  }
}
