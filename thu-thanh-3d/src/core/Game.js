import { EventBus } from './EventBus.js';
import { Grid } from './Grid.js';
import { MAP, RULES } from '../config/map.js';
import { SceneManager } from '../graphics/SceneManager.js';

// Trung tâm: giữ trạng thái + danh sách thực thể + vòng lặp. Không chứa luật chơi cụ thể.
export class Game {
  constructor(container) {
    this.bus = new EventBus();
    this.grid = new Grid(MAP);
    this.view = new SceneManager(container, this.grid);
    this.gold = RULES.startGold;
    this.lives = RULES.startLives;
    this.state = 'playing'; // playing | over | won
    this.enemies = []; this.towers = []; this.projectiles = [];
    this.systems = [];
  }
  addSystem(s) { this.systems.push(s); s.init?.(this); return this; }

  addGold(n) { this.gold += n; this.bus.emit('stats'); }
  loseLife() {
    this.lives--; this.bus.emit('stats');
    if (this.lives <= 0) this.end('over');
  }
  end(state) { this.state = state; this.bus.emit('end', state); }

  update(dt) {
    if (this.state !== 'playing') return;
    this.systems.forEach(s => s.update?.(dt));
    for (const list of ['enemies', 'towers', 'projectiles']) {
      this[list].forEach(e => e.update(dt));
      this[list] = this[list].filter(e => !e.dead || (e.dispose(), false));
    }
  }

  start() {
    let last = performance.now();
    const loop = now => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      this.update(dt);
      this.view.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
