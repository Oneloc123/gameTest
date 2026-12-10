import * as THREE from 'three';
import { createTowerMesh } from '../graphics/Models.js';
import { Projectile } from './Projectile.js';

export class Tower {
  constructor(game, def, cell) {
    this.game = game; this.def = def; this.cell = cell; this.cd = 0; this.dead = false;
    this.maxHp = Math.max(1, Number(def.hp) || 100); this.hp = this.maxHp;
    this.pos = game.grid.toWorld(...cell);
    this.mesh = createTowerMesh(def);
    this.mesh.position.copy(this.pos);
    game.view.add(this.mesh);
  }
  // Chiến thuật chọn mục tiêu: thay hàm này để đổi hành vi (gần nhất, yếu nhất...)
  findTarget() {
    let best = null;
    for (const e of this.game.enemies) {
      if (e.dead || e.pos.distanceTo(this.pos) > this.def.range) continue;
      if (!best || e.progress > best.progress) best = e;
    }
    return best;
  }
  takeDamage(amount) {
    if (this.dead) return;
    this.hp -= Math.max(0, Number(amount) || 0);
    if (this.hp <= 0) {
      this.dead = true;
      this.game.grid.occupied.delete(this.game.grid.key(this.cell[0], this.cell[1]));
    }
  }

  update(dt) {
    this.cd -= dt;
    const t = this.findTarget();
    if (!t) return;
    this.mesh.userData.head.rotation.y = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    if (this.cd <= 0) {
      this.cd = this.def.cooldown;
      const muzzle = this.pos.clone(); muzzle.y = 1.3;
      this.game.projectiles.push(new Projectile(this.game, muzzle, t, this.def));
    }
  }
  dispose() { this.game.view.remove(this.mesh); }
}
