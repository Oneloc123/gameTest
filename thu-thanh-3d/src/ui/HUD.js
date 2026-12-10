import { TOWERS } from '../config/units.js';
import { RULES } from '../config/map.js';

// Giao diện DOM thuần. Chỉ nói chuyện với game qua bus + đọc trạng thái.
export class HUD {
  constructor(game, root) {
    this.game = game;
    root.innerHTML = `
      <div class="hud-top"><span id="gold"></span><span id="lives"></span><span id="wave"></span></div>
      <div class="hud-bottom" id="bar"></div>
      <div class="hud-msg" id="msg"></div>`;
    const bar = root.querySelector('#bar');
    for (const [id, def] of Object.entries(TOWERS)) {
      const b = document.createElement('button');
      b.textContent = `${def.name} (${def.cost}💰)`; b.dataset.id = id;
      b.onclick = () => { game.bus.emit('select', id); this.mark(id); };
      bar.appendChild(b);
    }
    this.go = document.createElement('button');
    this.go.className = 'go'; this.go.textContent = '▶ Bắt đầu wave';
    this.go.onclick = () => { game.bus.emit('startWave'); this.go.disabled = true; };
    bar.appendChild(this.go);

    this.root = root; this.mark('arrow');
    game.bus.on('stats', () => this.refresh());
    game.bus.on('wave', n => { this.wave = n; this.refresh(); });
    game.bus.on('waveCleared', () => { this.go.disabled = false; });
    game.bus.on('end', s => {
      const m = root.querySelector('#msg'); m.classList.add('show');
      m.textContent = s === 'won' ? '🏆 Chiến thắng!' : '💀 Thất bại';
    });
    this.wave = 0; this.refresh();
  }
  mark(id) { this.root.querySelectorAll('#bar [data-id]').forEach(b => b.classList.toggle('active', b.dataset.id === id)); }
  refresh() {
    const r = this.root;
    r.querySelector('#gold').textContent = `💰 ${this.game.gold}`;
    r.querySelector('#lives').textContent = `❤️ ${this.game.lives}`;
    r.querySelector('#wave').textContent = `🌊 ${this.wave}/${RULES.totalWaves}`;
  }
}
