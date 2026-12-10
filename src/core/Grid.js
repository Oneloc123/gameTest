import * as THREE from 'three';
import { pathCells } from '../data/schema.js';

// Toán học lưới: ô <-> toạ độ thế giới, ô nào xây được. Nhận 1 "level" bất kỳ.
export class Grid {
  constructor(level) {
    Object.assign(this, { cols: level.cols, rows: level.rows, tile: level.tile || 2 });
    this.waypoints = level.path.map(([c, r]) => this.toWorld(c, r));
    this.pathCells = pathCells(level.path);
    this.occupied = new Set();
  }
  key(c, r) { return c + ',' + r; }
  toWorld(c, r) { return new THREE.Vector3((c - (this.cols - 1) / 2) * this.tile, 0, (r - (this.rows - 1) / 2) * this.tile); }
  toCell(p) { return [Math.round(p.x / this.tile + (this.cols - 1) / 2), Math.round(p.z / this.tile + (this.rows - 1) / 2)]; }
  inBounds(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  isBuildable(c, r) { const k = this.key(c, r); return this.inBounds(c, r) && !this.pathCells.has(k) && !this.occupied.has(k); }
}
