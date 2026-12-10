import { Game } from './core/Game.js';
import { WaveSystem } from './systems/WaveSystem.js';
import { BuildSystem } from './systems/BuildSystem.js';
import { HUD } from './ui/HUD.js';
import { LevelStore } from './data/LevelStore.js';

async function main() {
  // play.html?campaign=ID&idx=0  (chơi trong chiến dịch)   |   play.html?level=ID  (chơi thử 1 màn)
  const q = new URLSearchParams(location.search);
  const store = new LevelStore();
  const cid = q.get('campaign'), idx = +(q.get('idx') || 0);

  let level = null, campaign = null;
  if (cid) {
    campaign = await store.getCampaign(cid);
    const unlocked = campaign ? await store.getProgress(cid) >= idx : false;
    if (campaign && unlocked) level = await store.getLevel(campaign.levelIds[idx]);
  } else if (q.get('level')) level = await store.getLevel(q.get('level'));
  if (!level) { location.replace('index.html'); return; }

  const game = new Game(document.getElementById('game'), level);
  // Runtime extension dùng các tham chiếu này để nạp cấu hình gameplay đã xuất bản.
  window.__TD_GAME__ = game;
  window.__TD_LEVEL__ = level;
  game.addSystem(new WaveSystem()).addSystem(new BuildSystem());
  const hasNext = campaign && idx + 1 < campaign.levelIds.length;
  new HUD(game, document.getElementById('hud'), {
    title: level.name,
    nextHref: hasNext ? `play.html?campaign=${encodeURIComponent(cid)}&idx=${idx + 1}` : null,
  });
  game.bus.on('end', s => { if (s === 'won' && campaign) store.setProgress(cid, idx + 1); });
  game.start();
}
main();
