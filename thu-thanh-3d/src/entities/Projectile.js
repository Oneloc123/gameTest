import * as THREE from 'three';
import { createProjectileMesh } from '../graphics/Models.js';

export class Projectile {
  constructor(game, from, target, def) {
    this.game = game; this.def = def; this.target = target; this.dead = false;
    this.pos = from.clone();
    this.aim = target.pos.clone();
    this.mesh = createProjectileMesh(def);
    this.mesh.position.copy(this.pos);
    game.view.add(this.mesh);
  }
  update(dt) {
    if (!this.target.dead) this.aim.copy(this.target.pos);
    const to = new THREE.Vector3().subVectors(this.aim, this.pos);
    const step = this.def.projSpeed * dt;
    if (to.length() <= step) { this.hit(); return; }
    this.pos.addScaledVector(to.normalize(), step);
    this.mesh.position.copy(this.pos);
  }
  hit() {
    this.dead = true;
    if (this.def.splash) {
      this.game.enemies.forEach(e => { if (e.pos.distanceTo(this.aim) <= this.def.splash) e.damage(this.def.damage); });
    } else this.target.damage(this.def.damage);
  }
  dispose() { this.game.view.remove(this.mesh); }
}
