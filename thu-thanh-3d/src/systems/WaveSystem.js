import { ENEMIES } from '../config/units.js';
import { Enemy } from '../entities/Enemy.js';

// Đọc wave từ game.level.waves (mỗi wave = mảng nhóm {type,count,gap}).
export class WaveSystem {
  init(game) {
    this.game = game; this.wave = 0; this.queue = []; this.time = 0; this.active = false;
    game.bus.on('startWave', () => this.start());
  }
  start() {
    if (this.active || this.game.state !== 'playing') return;
    this.wave++; this.active = true; this.time = 0; this.queue = [];
    let t = 0;
    for (const g of this.game.level.waves[this.wave - 1]) {
      for (let i = 0; i < g.count; i++) { this.queue.push({ at: t, type: g.type }); t += g.gap; }
    }
    this.game.bus.emit('wave', this.wave);
  }
  update(dt) {
    if (!this.active) return;
    this.time += dt;
    while (this.queue.length && this.queue[0].at <= this.time) {
      this.game.enemies.push(new Enemy(this.game, ENEMIES[this.queue.shift().type]));
    }
    if (!this.queue.length && !this.game.enemies.some(e => !e.dead)) {
      this.active = false;
      this.game.bus.emit('waveCleared', this.wave);
      if (this.wave >= this.game.level.waves.length) this.game.end('won');
    }
  }
}
