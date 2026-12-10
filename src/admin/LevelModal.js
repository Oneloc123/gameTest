(function () {
  "use strict";

  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  const DEFAULT_TERRAINS = {
    grass: { name: "Cỏ", color: "#538f50", buildable: true, speedMultiplier: 1 },
    road: { name: "Đường", color: "#b89b6a", buildable: false, speedMultiplier: 1 },
    water: { name: "Nước", color: "#3278b6", buildable: false, speedMultiplier: 0.6 },
    forest: { name: "Rừng", color: "#285d3b", buildable: false, speedMultiplier: 0.8 },
    mountain: { name: "Núi", color: "#77818d", buildable: false, speedMultiplier: 0.55 }
  };
  const TERRAIN_ICONS = { water: "🌊", forest: "🌲", mountain: "⛰️", lava: "🌋", stone: "🪨", dirt: "🟤" };

  function getSettings() {
    const settings = window.__TD_GAMEPLAY_SETTINGS__ || {};
    settings.rules = settings.rules || {};
    settings.enemies = settings.enemies || {
      grunt: { name: "Lính", enabled: true },
      fast: { name: "Quái nhanh", enabled: true },
      tank: { name: "Quái giáp dày", enabled: true }
    };
    settings.terrains = Object.assign({}, DEFAULT_TERRAINS, settings.terrains || {});
    return settings;
  }
  function safeColor(color) {
    return /^#[0-9a-f]{6}$/i.test(String(color || "")) ? color : "#538f50";
  }
  function ensureLevel(level) {
    if (!level.terrain) level.terrain = {};
    if (!level.commandCenter || typeof level.commandCenter !== "object") {
      const rules = getSettings().rules;
      level.commandCenter = { enabled: rules.commandCenterEnabled !== false, hp: Math.max(1, Number(rules.commandCenterHp) || 500) };
    } else {
      if (level.commandCenter.enabled == null) level.commandCenter.enabled = true;
      if (!(Number(level.commandCenter.hp) > 0)) level.commandCenter.hp = Math.max(1, Number(getSettings().rules.commandCenterHp) || 500);
    }
    if (!Array.isArray(level.path)) level.path = [];
    if (!Array.isArray(level.waves)) level.waves = [];
  }
  function makeNewLevel() {
    const rules = getSettings().rules;
    return {
      id: "lv_" + Date.now().toString(36), name: "Màn mới", cols: 12, rows: 12, tile: 2,
      startGold: 100, startLives: 10, path: [], terrain: {},
      commandCenter: { enabled: rules.commandCenterEnabled !== false, hp: Math.max(1, Number(rules.commandCenterHp) || 500) },
      waves: [[{ type: "grunt", count: 5, gap: 1 }]]
    };
  }
  function addPathPoint(level, c, r) {
    const path = level.path;
    if (!path.length) { path.push([c, r]); return; }
    const last = path[path.length - 1];
    if (last[0] === c && last[1] === r) return;
    if (last[0] !== c && last[1] !== r) path.push([c, last[1]]);
    path.push([c, r]);
  }
  function pathCellSet(path) {
    const cells = new Set();
    for (let i = 0; i < path.length; i++) {
      const point = path[i];
      if (i === 0) cells.add(point[0] + "," + point[1]);
      if (i === 0) continue;
      let c = path[i - 1][0], r = path[i - 1][1];
      const endC = point[0], endR = point[1];
      const dc = Math.sign(endC - c), dr = Math.sign(endR - r);
      while (c !== endC || r !== endR) {
        cells.add(c + "," + r);
        c += dc; r += dr;
      }
      cells.add(endC + "," + endR);
    }
    return cells;
  }
  function terrainOptions(selected) {
    const terrains = getSettings().terrains;
    return '<option value="__default"' + (selected === "__default" ? " selected" : "") + '>Mặc định theo ô/đường đi</option>' +
      Object.keys(terrains).map(function (id) {
        return '<option value="' + esc(id) + '"' + (selected === id ? " selected" : "") + ">" +
          (TERRAIN_ICONS[id] || "🟩") + " " + esc(terrains[id].name || id) + "</option>";
      }).join("");
  }
  function enemyOptions(selected) {
    const enemies = getSettings().enemies;
    return Object.keys(enemies).map(function (id) {
      const enemy = enemies[id];
      return '<option value="' + esc(id) + '"' + (id === selected ? " selected" : "") +
        (enemy.enabled === false ? " disabled" : "") + ">" + esc(enemy.name || id) +
        (enemy.enabled === false ? " (đã tắt)" : "") + "</option>";
    }).join("");
  }
  function displayLevels(editor) {
    const levels = editor.levels || [];
    if (editor.level && !levels.some(function (level) { return level.id === editor.level.id; })) return [editor.level].concat(levels);
    return levels;
  }
  function mapCells(level, interactive) {
    ensureLevel(level);
    const settings = getSettings();
    const path = pathCellSet(level.path);
    const points = level.path;
    let html = "";
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const key = c + "," + r;
        const waypointIndex = points.findIndex(function (point) { return point[0] === c && point[1] === r; });
        const onPath = path.has(key);
        const terrainId = level.terrain[key] || (onPath ? "road" : settings.rules.defaultTerrain || "grass");
        const terrain = settings.terrains[terrainId] || settings.terrains.grass || DEFAULT_TERRAINS.grass;
        let label = TERRAIN_ICONS[terrainId] || "";
        if (waypointIndex === 0) label = "S";
        else if (waypointIndex === points.length - 1 && waypointIndex >= 0) label = "⌂";
        else if (waypointIndex > 0) label = String(waypointIndex + 1);
        const classes = (onPath ? " is-path" : "") + (waypointIndex === 0 ? " is-start" : "") +
          (waypointIndex === points.length - 1 && waypointIndex >= 0 ? " is-end" : "") +
          (level.terrain[key] ? " is-painted" : "");
        const tag = interactive ? "button" : "div";
        html += "<" + tag + ' class="' + (interactive ? "level-map-cell" : "level-preview-cell") + classes +
          '" ' + (interactive ? 'type="button" data-level-cell data-c="' + c + '" data-r="' + r + '" ' : "") +
          'title="Ô ' + key + " · " + esc(terrain.name || terrainId) + '" style="--terrain-color:' + safeColor(terrain.color) + '">' +
          label + "</" + tag + ">";
      }
    }
    return html;
  }
  function modalBody(editor, kind) {
    const level = editor.level;
    const settings = getSettings();
    ensureLevel(level);
    if (kind === "info") {
      return '<section class="function-modal-section"><h3>Thông tin và tài nguyên</h3><p>Đặt tên, kích thước bản đồ và tài nguyên bắt đầu của màn.</p>' +
        '<div class="level-fields"><label><span>Tên màn</span><input id="level-name" type="text" maxlength="70" value="' + esc(level.name) + '"></label>' +
        '<label><span>Số cột (6–20)</span><input id="level-cols" type="number" min="6" max="20" value="' + esc(level.cols) + '"></label>' +
        '<label><span>Số hàng (6–20)</span><input id="level-rows" type="number" min="6" max="20" value="' + esc(level.rows) + '"></label>' +
        '<label><span>Vàng bắt đầu</span><input id="level-gold" type="number" min="0" value="' + esc(level.startGold) + '"></label>' +
        '<label><span>Mạng căn cứ</span><input id="level-lives" type="number" min="1" value="' + esc(level.startLives) + '"></label></div></section>';
    }
    if (kind === "map") {
      return '<section class="function-modal-section"><div class="level-section-heading"><div><h3>Đường đi & địa hình</h3><p>Chọn chế độ, sau đó nhấp vào các ô trên bản đồ.</p></div>' +
        '<div class="level-mode-switch"><button type="button" data-mode="path" class="' + (editor.editMode === "path" ? "on" : "") + '">↝ Vẽ đường</button>' +
        '<button type="button" data-mode="terrain" class="' + (editor.editMode === "terrain" ? "on" : "") + '">🌲 Tô địa hình</button></div></div>' +
        '<div class="level-terrain-controls"' + (editor.editMode === "path" ? ' hidden' : '') + '><label><span>Loại đất muốn tô</span><select id="level-terrain-type">' + terrainOptions(editor.paintTerrain) + '</select></label>' +
        '<span class="level-current-terrain">Chọn loại đất rồi nhấp ô để áp dụng.</span></div>' +
        '<div class="level-grid-wrap"><div id="function-map-grid" class="level-map-grid" style="--map-cols:' + Number(level.cols) + '">' + mapCells(level, true) + '</div></div>' +
        '<div class="level-grid-legend"><span><i class="legend-start">S</i> Xuất phát</span><span><i class="legend-base">⌂</i> Căn cứ</span><span><i class="legend-path"></i> Đường đi</span><span><i class="legend-water">🌊</i> Nước</span><span><i class="legend-forest">🌲</i> Rừng</span><span><i class="legend-mountain">⛰️</i> Núi</span></div>' +
        '<div class="level-grid-actions"><button type="button" data-action="undo-path">↩ Bỏ điểm cuối</button><button type="button" data-action="clear-path" class="danger">Xóa đường đi</button><span id="level-grid-status">' +
        (editor.editMode === "terrain" ? "Chế độ tô địa hình: nhấp ô để thay đổi." : "Chọn điểm xuất phát rồi lần lượt chọn các điểm ngoặt.") +
        '</span></div></section>';
    }
    if (kind === "waves") {
      const waves = level.waves || [];
      return '<section class="function-modal-section"><div class="level-section-heading"><div><h3>Đợt quái (waves)</h3><p>Chỉnh loại quái, số lượng và thời gian giãn cách giữa các lượt xuất hiện.</p></div>' +
        '<button type="button" data-action="add-wave" class="pri">＋ Thêm wave</button></div><div id="function-waves" class="level-wave-list">' +
        (waves.length ? waves.map(function (wave, waveIndex) {
          return '<article class="level-wave-card"><header><div><h4>Wave ' + (waveIndex + 1) + '</h4><p>' + wave.length + ' nhóm quái</p></div><button type="button" data-action="remove-wave" data-wave="' + waveIndex + '" class="danger">Xóa wave</button></header>' +
            wave.map(function (group, groupIndex) {
              return '<div class="level-wave-group"><label><span>Loại quái</span><select data-wave="' + waveIndex + '" data-group="' + groupIndex + '" data-field="type">' + enemyOptions(group.type) + '</select></label>' +
                '<label><span>Số lượng</span><input type="number" min="1" max="1000" data-wave="' + waveIndex + '" data-group="' + groupIndex + '" data-field="count" value="' + esc(group.count) + '"></label>' +
                '<label><span>Giãn cách (giây)</span><input type="number" min="0.1" step="0.1" data-wave="' + waveIndex + '" data-group="' + groupIndex + '" data-field="gap" value="' + esc(group.gap) + '"></label>' +
                '<button type="button" data-action="remove-group" data-wave="' + waveIndex + '" data-group="' + groupIndex + '" class="danger level-remove-group" aria-label="Xóa nhóm quái">✕</button></div>';
            }).join("") + '<button type="button" data-action="add-group" data-wave="' + waveIndex + '" class="level-add-group">＋ Thêm nhóm quái</button></article>';
        }).join("") : '<div class="level-empty-wave"><p>Chưa có wave nào.</p><button type="button" data-action="add-wave" class="pri">＋ Thêm wave đầu tiên</button></div>') +
        '</div></section>';
    }
    if (kind === "command") {
      return '<section class="function-modal-section"><h3>Công trình chỉ huy</h3><p>Công trình xuất hiện ở cuối đường đi. Quái có thể tấn công công trình; khi máu về 0, trận đấu thất bại.</p>' +
        '<div class="level-fields level-command-fields"><label class="level-checkbox"><input id="level-command-enabled" type="checkbox"' + (level.commandCenter.enabled ? " checked" : "") + '><span>Xuất hiện trong màn này</span></label>' +
        '<label><span>Máu tối đa</span><input id="level-command-hp" type="number" min="1" max="1000000" value="' + esc(level.commandCenter.hp) + '"></label></div></section>';
    }
    return "";
  }
  function modalMarkup(editor) {
    if (!editor.modalKind) return "";
    const labels = { info: "Thông tin màn", map: "Bản đồ & địa hình", waves: "Đợt quái", command: "Công trình chỉ huy" };
    return '<div class="function-modal" id="level-function-modal"><button class="function-modal-backdrop" type="button" data-action="close-function" aria-label="Đóng cửa sổ"></button>' +
      '<section class="function-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="function-modal-title">' +
      '<header class="function-modal-header"><div><span class="level-modal-eyebrow">CẤU HÌNH MÀN CHƠI</span><h2 id="function-modal-title">' + labels[editor.modalKind] + '</h2>' +
      '<p>' + esc(editor.level.name || "Màn mới") + '</p></div><button type="button" class="level-modal-close" data-action="close-function" aria-label="Đóng">✕</button></header>' +
      '<div class="function-modal-content">' + modalBody(editor, editor.modalKind) + '<p id="function-modal-message" class="level-modal-message" role="status"></p></div>' +
      '<footer class="function-modal-footer"><button type="button" data-action="close-function">Đóng</button><span class="level-footer-spacer"></span><button type="button" data-action="save">💾 Lưu màn</button><button type="button" data-action="test" class="pri">▶ Lưu & chơi thử</button></footer>' +
      '</section></div>';
  }
  function previewMarkup(level) {
    return '<div class="level-preview-map"><div class="level-map-grid level-preview-grid" style="--map-cols:' + Number(level.cols) + '">' + mapCells(level, false) + '</div></div>';
  }

  function install() {
    const editor = window.__TD_LEVEL_EDITOR__;
    if (!editor || editor.__levelFunctionModalsV3) return !!editor;
    editor.__levelFunctionModalsV3 = true;
    editor.modalKind = null;
    editor.editMode = "path";
    editor.paintTerrain = "__default";
    editor.pageMessage = "";
    editor.level = JSON.parse(JSON.stringify((editor.levels || []).find(function (level) { return level.id === "default"; }) || (editor.levels || [])[0] || makeNewLevel()));
    ensureLevel(editor.level);

    editor.render = function () {
      if (!this.level) this.level = makeNewLevel();
      ensureLevel(this.level);
      const root = this.root;
      const levels = displayLevels(this);
      const activeId = this.level.id;
      const currentIsSaved = (this.levels || []).some(function (level) { return level.id === activeId; });
      const previousModalContent = $(".function-modal-content", root);
      const modalScroll = previousModalContent ? previousModalContent.scrollTop : 0;
      root.innerHTML = '<section class="level-page"><header class="level-page-heading"><div><span class="level-manager-eyebrow">THIẾT KẾ CHIẾN DỊCH</span><h2>Trình chỉnh sửa màn chơi</h2>' +
        '<p>Chọn màn ở danh sách bên trái. Các chức năng chỉnh sửa sẽ mở riêng từng cửa sổ, giữ bản đồ và thông tin tổng quan ngay trên trang.</p></div>' +
        '<button type="button" data-create-level class="pri level-create-button">＋ Tạo màn mới</button></header>' +
        '<div class="level-page-layout"><aside class="level-side-panel"><div class="level-side-heading"><h3>Danh sách màn</h3><span>' + levels.length + '</span></div>' +
        '<label class="level-search-label"><span>Tìm màn chơi</span><input id="level-search" type="search" placeholder="Nhập tên màn..."></label>' +
        '<div class="level-side-list">' + levels.map(function (level) {
          const selected = level.id === activeId;
          return '<button type="button" class="level-side-item' + (selected ? " is-active" : "") + '" data-select-level="' + esc(level.id) + '">' +
            '<span class="level-side-icon">' + (level.id === "default" ? "🏰" : "🗺️") + '</span><span class="level-side-label"><b>' + esc(level.name || "Màn không tên") + '</b>' +
            '<small>' + Number(level.cols) + ' × ' + Number(level.rows) + ' · ' + (level.waves || []).length + ' wave</small></span>' +
            (level.id === activeId && !currentIsSaved ? '<span class="level-draft-tag">Nháp</span>' : "") + '</button>';
        }).join("") + '</div></aside>' +
        '<section class="level-workspace"><header class="level-workspace-heading"><div><span class="level-manager-eyebrow">' + (currentIsSaved ? "MÀN ĐANG CHỌN" : "BẢN NHÁP") + '</span>' +
        '<h2>' + esc(this.level.name || "Màn mới") + '</h2><p>' + esc(this.level.id) + '</p></div>' +
        '<div class="level-workspace-main-actions"><button type="button" data-action="save" class="pri">💾 Lưu màn</button><button type="button" data-action="test">▶ Chơi thử</button></div></header>' +
        '<div class="level-quick-stats"><div><span>Kích thước</span><b>' + this.level.cols + ' × ' + this.level.rows + '</b></div>' +
        '<div><span>Vàng bắt đầu</span><b>🪙 ' + this.level.startGold + '</b></div><div><span>Mạng căn cứ</span><b>❤️ ' + this.level.startLives + '</b></div>' +
        '<div><span>Số wave</span><b>🌊 ' + this.level.waves.length + '</b></div><div><span>Máu chỉ huy</span><b>🛡️ ' + (this.level.commandCenter.enabled ? this.level.commandCenter.hp : "Tắt") + '</b></div></div>' +
        '<div class="level-function-toolbar"><div><h3>Chức năng chỉnh sửa</h3><p>Mỗi nhóm cài đặt mở trong một modal riêng.</p></div>' +
        '<div class="level-function-buttons"><button type="button" data-open-function="info"><span>⚙️</span><b>Thông tin màn</b><small>Tên, kích thước, vàng, mạng</small></button>' +
        '<button type="button" data-open-function="map"><span>🗺️</span><b>Bản đồ & địa hình</b><small>Đường đi, nước, rừng, núi</small></button>' +
        '<button type="button" data-open-function="waves"><span>🌊</span><b>Đợt quái</b><small>Loại quái, số lượng, nhịp</small></button>' +
        '<button type="button" data-open-function="command"><span>🛡️</span><b>Công trình chỉ huy</b><small>Bật/tắt và lượng máu</small></button></div></div>' +
        '<div class="level-inline-map-heading"><div><h3>Xem trước bản đồ</h3><p>Đường đi và địa hình hiện tại. Bấm “Bản đồ & địa hình” để chỉnh từng ô.</p></div>' +
        '<button type="button" data-open-function="map">✎ Chỉnh sửa bản đồ</button></div>' +
        previewMarkup(this.level) +
        '<div class="level-workspace-footer"><span>' + (this.level.terrain ? Object.keys(this.level.terrain).length : 0) + ' ô có địa hình tùy chỉnh</span>' +
        '<div><button type="button" data-action="save" class="pri">💾 Lưu thay đổi</button>' +
        (this.level.id === "default" ? '<button type="button" disabled title="Không thể xóa màn mặc định">Màn mặc định</button>' : '<button type="button" data-action="delete-level" class="danger">Xóa màn</button>') +
        '</div></div><p id="level-page-message" class="level-page-message">' + esc(this.pageMessage) + '</p></section></div></section>' + modalMarkup(this);

      this.bindPage();
      document.body.classList.toggle("function-modal-open", Boolean(this.modalKind));
      const list = $(".level-side-list", root);
      const search = $("#level-search", root);
      if (search && list) search.oninput = function () {
        const query = this.value.trim().toLowerCase();
        list.querySelectorAll(".level-side-item").forEach(function (item) {
          item.hidden = !item.querySelector("b").textContent.toLowerCase().includes(query);
        });
      };
      const modalContent = $(".function-modal-content", root);
      if (modalContent && this.modalKind) modalContent.scrollTop = modalScroll;
    };

    editor.bindPage = function () {
      const self = this;
      this.root.onclick = async function (event) {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.hasAttribute("data-create-level")) {
          self.level = makeNewLevel();
          self.modalKind = null; self.editMode = "path"; self.paintTerrain = "__default"; self.pageMessage = "Đã tạo bản nháp. Hãy cấu hình rồi lưu màn.";
          self.render(); return;
        }
        if (button.dataset.selectLevel) {
          const level = self.levels.find(function (item) { return item.id === button.dataset.selectLevel; }) ||
            (self.level.id === button.dataset.selectLevel ? self.level : null);
          if (!level) return;
          self.level = JSON.parse(JSON.stringify(level));
          ensureLevel(self.level);
          self.modalKind = null; self.editMode = "path"; self.paintTerrain = "__default"; self.pageMessage = "";
          self.render(); return;
        }
        if (button.dataset.openFunction) {
          self.modalKind = button.dataset.openFunction;
          self.render();
          const first = $(".function-modal input, .function-modal select", self.root);
          if (first) first.focus({ preventScroll: true });
          return;
        }
        if (button.dataset.mode) {
          self.editMode = button.dataset.mode;
          self.render(); return;
        }
        const cell = event.target.closest("[data-level-cell]");
        if (cell) {
          ensureLevel(self.level);
          const c = Number(cell.dataset.c), r = Number(cell.dataset.r), key = c + "," + r;
          if (self.editMode === "terrain") {
            if (self.paintTerrain === "__default") delete self.level.terrain[key];
            else self.level.terrain[key] = self.paintTerrain;
          } else {
            addPathPoint(self.level, c, r);
            if (self.level.commandCenter) self.level.commandCenter.enabled = true;
          }
          self.render(); return;
        }
        const action = button.dataset.action;
        if (!action) return;
        if (action === "close-function") { self.closeFunction(); return; }
        if (action === "undo-path") { self.level.path.pop(); self.render(); return; }
        if (action === "clear-path") {
          if (confirm("Xóa toàn bộ đường đi của màn này?")) { self.level.path = []; self.render(); }
          return;
        }
        if (action === "add-wave") {
          const enemyId = Object.keys(getSettings().enemies).find(function (id) { return getSettings().enemies[id].enabled !== false; }) || "grunt";
          self.level.waves.push([{ type: enemyId, count: 5, gap: 1 }]); self.render(); return;
        }
        if (action === "add-group") {
          const wave = self.level.waves[Number(button.dataset.wave)];
          const enemyId = Object.keys(getSettings().enemies).find(function (id) { return getSettings().enemies[id].enabled !== false; }) || "grunt";
          if (wave) wave.push({ type: enemyId, count: 5, gap: 1 });
          self.render(); return;
        }
        if (action === "remove-wave") { self.level.waves.splice(Number(button.dataset.wave), 1); self.render(); return; }
        if (action === "remove-group") {
          const wave = self.level.waves[Number(button.dataset.wave)];
          if (wave) wave.splice(Number(button.dataset.group), 1);
          self.render(); return;
        }
        if (action === "save") { await self.save(); return; }
        if (action === "test") {
          if (await self.save()) window.open("play.html?level=" + encodeURIComponent(self.level.id), "_blank", "noopener");
          return;
        }
        if (action === "delete-level") {
          if (self.level.id === "default") return;
          if (!confirm("Xóa bản lưu của màn này? Thao tác không thể hoàn tác.")) return;
          await self.store.deleteLevel(self.level.id);
          self.levels = await self.store.listLevels();
          self.level = JSON.parse(JSON.stringify(self.levels.find(function (item) { return item.id === "default"; }) || makeNewLevel()));
          self.modalKind = null; self.pageMessage = "Đã xóa màn chơi.";
          self.render();
        }
      };
      this.root.oninput = function (event) {
        const input = event.target;
        if (!input || !input.id) return;
        const level = self.level;
        if (input.id === "level-name") level.name = input.value;
        else if (input.id === "level-cols") level.cols = Number(input.value);
        else if (input.id === "level-rows") level.rows = Number(input.value);
        else if (input.id === "level-gold") level.startGold = Number(input.value);
        else if (input.id === "level-lives") level.startLives = Number(input.value);
        else if (input.id === "level-command-hp") {
          ensureLevel(level);
          level.commandCenter.hp = Number(input.value);
        }
        const title = $("#function-modal-title", self.root);
        if (title && input.id === "level-name") title.textContent = input.value || "Thông tin màn";
      };
      this.root.onchange = function (event) {
        const input = event.target;
        if (!input) return;
        if (input.id === "level-cols" || input.id === "level-rows") {
          const cols = Number(self.level.cols), rows = Number(self.level.rows);
          if (cols >= 6 && cols <= 20 && rows >= 6 && rows <= 20 &&
              self.level.path.some(function (point) { return point[0] >= cols || point[1] >= rows; })) {
            self.level.path = [];
          }
          self.render();
        } else if (input.id === "level-command-enabled") {
          ensureLevel(self.level); self.level.commandCenter.enabled = input.checked;
        } else if (input.id === "level-command-hp") {
          ensureLevel(self.level); self.level.commandCenter.hp = Number(input.value);
        } else if (input.id === "level-terrain-type") {
          self.paintTerrain = input.value; self.render();
        } else if (input.dataset.wave != null && input.dataset.group != null && input.dataset.field) {
          const wave = self.level.waves[Number(input.dataset.wave)];
          const group = wave && wave[Number(input.dataset.group)];
          if (group) {
            if (input.dataset.field === "type") group.type = input.value;
            else group[input.dataset.field] = Number(input.value);
          }
          self.render();
        }
      };
      this.root.onkeydown = function (event) {
        if (event.key === "Escape" && self.modalKind) { event.preventDefault(); self.closeFunction(); }
      };
    };

    editor.closeFunction = function () {
      this.modalKind = null;
      document.body.classList.remove("function-modal-open");
      this.render();
    };
    editor.openFunction = function (kind) {
      this.modalKind = kind;
      this.render();
    };
    editor.save = async function () {
      const level = this.level;
      ensureLevel(level);
      const errors = [];
      if (!level.name || !level.name.trim()) errors.push("Chưa đặt tên màn.");
      if (!(Number(level.cols) >= 6 && Number(level.cols) <= 20 && Number(level.rows) >= 6 && Number(level.rows) <= 20)) errors.push("Kích thước phải từ 6 đến 20.");
      if (!(Number(level.startGold) >= 0) || !(Number(level.startLives) >= 1)) errors.push("Vàng phải từ 0 trở lên và mạng phải ít nhất 1.");
      if (!level.path || level.path.length < 2) errors.push("Đường đi cần ít nhất 2 điểm.");
      level.path.forEach(function (point, index) {
        if (point[0] < 0 || point[1] < 0 || point[0] >= level.cols || point[1] >= level.rows) errors.push("Có điểm đường đi nằm ngoài bản đồ.");
        if (index > 0) {
          const previous = level.path[index - 1];
          if (previous[0] !== point[0] && previous[1] !== point[1]) errors.push("Đường đi chỉ được có đoạn ngang/dọc.");
        }
      });
      if (!level.waves.length) errors.push("Cần ít nhất 1 wave.");
      level.waves.forEach(function (wave, waveIndex) {
        if (!wave.length) errors.push("Wave " + (waveIndex + 1) + " chưa có nhóm quái.");
        wave.forEach(function (group) {
          const enemy = getSettings().enemies[group.type];
          if (!enemy || enemy.enabled === false || !(Number(group.count) >= 1) || !(Number(group.gap) > 0)) {
            errors.push("Wave " + (waveIndex + 1) + " có nhóm quái chưa hợp lệ hoặc đang tắt.");
          }
        });
      });
      if (level.commandCenter.enabled && !(Number(level.commandCenter.hp) >= 1)) errors.push("Máu công trình chỉ huy phải từ 1 trở lên.");
      if (errors.length) {
        this.pageMessage = errors.join(" ");
        this.render();
        const message = $("#function-modal-message", this.root);
        if (message && this.modalKind) { message.className = "level-modal-message is-error"; message.textContent = errors.join(" "); }
        return false;
      }
      await this.store.saveLevel(level);
      this.levels = await this.store.listLevels();
      this.modalKind = null;
      this.pageMessage = "Đã lưu màn chơi thành công.";
      this.render();
      return true;
    };

    thisFixCommandDocument();
    function thisFixCommandDocument() {
      document.body.classList.remove("level-modal-open");
    }

    editor.render();
    return true;
  }

  if (!install()) {
    let attempts = 0;
    const timer = setInterval(function () {
      attempts++;
      if (install() || attempts > 100) clearInterval(timer);
    }, 50);
  }
})();
