import * as THREE from 'three';

// Toán học lưới: ô <-> toạ độ thế giới, ô nào xây được.
export class Grid {
  constructor(map) {
    Object.assign(this, { cols: map.cols, rows: map.rows, tile: map.tile });
    this.waypoints = map.path.map(([c, r]) => this.toWorld(c, r));
    this.pathCells = new Set();
    this.occupied = new Set();
    for (let i = 0; i < map.path.length - 1; i++) {
      let [c, r] = map.path[i]; const [c2, r2] = map.path[i + 1];
      const dc = Math.sign(c2 - c), dr = Math.sign(r2 - r);
      while (c !== c2 || r !== r2) { this.pathCells.add(this.key(c, r)); c += dc; r += dr; }
      this.pathCells.add(this.key(c2, r2));
    }
  }
  key(c, r) { return c + ',' + r; }
  toWorld(c, r) { return new THREE.Vector3((c - (this.cols - 1) / 2) * this.tile, 0, (r - (this.rows - 1) / 2) * this.tile); }
  toCell(p) { return [Math.round(p.x / this.tile + (this.cols - 1) / 2), Math.round(p.z / this.tile + (this.rows - 1) / 2)]; }
  inBounds(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  isBuildable(c, r) { const k = this.key(c, r); return this.inBounds(c, r) && !this.pathCells.has(k) && !this.occupied.has(k); }
}
