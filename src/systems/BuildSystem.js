import { TOWERS } from '../config/units.js';
import { Tower } from '../entities/Tower.js';

export class BuildSystem {
  init(game) {
    this.game = game; this.selected = 'arrow';
    game.bus.on('select', id => { this.selected = id; });
    const el = game.view.renderer.domElement;
    el.addEventListener('pointermove', e => this.hover(e));
    el.addEventListener('pointerdown', e => this.place(e));
  }
  hover(e) {
    const cell = this.game.view.pickCell(e.clientX, e.clientY);
    const m = this.game.view.marker;
    m.visible = !!cell;
    if (cell) {
      m.position.copy(this.game.grid.toWorld(...cell)); m.position.y = 0.06;
      m.material.color.set(this.game.grid.isBuildable(...cell) ? 0xffffff : 0xff4040);
    }
  }
  place(e) {
    const { game } = this;
    const cell = game.view.pickCell(e.clientX, e.clientY);
    const def = TOWERS[this.selected];
    if (!cell || game.state !== 'playing' || !game.grid.isBuildable(...cell) || game.gold < def.cost) return;
    game.grid.occupied.add(game.grid.key(...cell));
    game.towers.push(new Tower(game, def, cell));
    game.addGold(-def.cost);
  }
}
