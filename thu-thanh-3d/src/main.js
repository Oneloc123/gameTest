import { Game } from './core/Game.js';
import { WaveSystem } from './systems/WaveSystem.js';
import { BuildSystem } from './systems/BuildSystem.js';
import { HUD } from './ui/HUD.js';

// Điểm lắp ráp: thêm tính năng mới = addSystem(...) ở đây.
const game = new Game(document.getElementById('game'));
game.addSystem(new WaveSystem()).addSystem(new BuildSystem());
new HUD(game, document.getElementById('hud'));
game.start();
