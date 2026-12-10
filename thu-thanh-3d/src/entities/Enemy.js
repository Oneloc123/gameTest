import * as THREE from 'three';
import { createEnemyMesh, createHpBar } from '../graphics/Models.js';

export class Enemy {
  constructor(game, def) {
    this.game = game; this.def = def;
    this.hp = def.hp; this.dead = false; this.next = 1;
    this.pos = game.grid.waypoints[0].clone(); this.pos.y = def.size;
    this.mesh = createEnemyMesh(def);
    this.bar = createHpBar();
    game.view.add(this.mesh); game.view.add(this.bar);
  }
  // Độ tiến trên đường đi: tháp dùng để ưu tiên đánh con đi xa nhất
  get progress() { return this.next - this.pos.distanceTo(this.game.grid.waypoints[this.next] ?? this.pos) / 100; }

  update(dt) {
    const wp = this.game.grid.waypoints[this.next];
    const to = new THREE.Vector3(wp.x - this.pos.x, 0, wp.z - this.pos.z);
    const step = this.def.speed * dt;
    if (to.length() <= step) {
      this.pos.x = wp.x; this.pos.z = wp.z; this.next++;
      if (this.next >= this.game.grid.waypoints.length) { this.dead = true; this.game.loseLife(); }
    } else this.pos.addScaledVector(to.normalize(), step);

    this.mesh.position.copy(this.pos);
    this.bar.position.set(this.pos.x, this.pos.y + this.def.size + 0.5, this.pos.z);
    this.bar.quaternion.copy(this.game.view.camera.quaternion);
    const f = Math.max(this.hp / this.def.hp, 0.001);
    this.bar.userData.fg.scale.x = f;
    this.bar.userData.fg.position.x = -(1 - f) / 2;
  }

  damage(n) {
    if (this.dead) return;
    this.hp -= n;
    if (this.hp <= 0) { this.dead = true; this.game.addGold(this.def.reward); }
  }
  dispose() { this.game.view.remove(this.mesh); this.game.view.remove(this.bar); }
}
