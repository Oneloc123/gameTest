(function () {
  "use strict";

  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  const COLOR_FALLBACK = "#538f50";
  const TERRAIN_ICONS = { water: "🌊", forest: "🌲", mountain: "⛰️", lava: "🌋" };
  const DEFAULT_TERRAINS = {
    grass: { name: "Cỏ", color: "#538f50", buildable: true, speedMultiplier: 1 },
    road: { name: "Đường", color: "#b89b6a", buildable: false, speedMultiplier: 1 },
    water: { name: "Nước", color: "#3278b6", buildable: false, speedMultiplier: 0.6 },
    forest: { name: "Rừng", color: "#285d3b", buildable: false, speedMultiplier: 0.8 },
    mountain: { name: "Núi", color: "#77818d", buildable: false, speedMultiplier: 0.55 }
  };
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
    return /^#[0-9a-f]{6}$/i.test(String(color || "")) ? color : COLOR_FALLBACK;
  }
  function ensureLevel(level) {
    if (!level.terrain) level.terrain = {};
    if (!level.commandCenter || typeof level.commandCenter !== "object") {
      const rules = getSettings().rules;
      level.commandCenter = {
        enabled: rules.commandCenterEnabled !== false,
        hp: Math.max(1, Number(rules.commandCenterHp) || 500)
      };
    } else {
      if (level.commandCenter.enabled == null) level.commandCenter.enabled = true;
      if (!(Number(level.commandCenter.hp) > 0)) level.commandCenter.hp = Math.max(1, Number(getSettings().rules.commandCenterHp) || 500);
    }
    if (!Array.isArray(level.path)) level.path = [];
    if (!Array.isArray(level.waves)) level.waves = [];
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
  function makeNewLevel() {
    const rules = getSettings().rules;
    return {
      id: "lv_" + Date.now().toString(36),
      name: "Màn mới", cols: 12, rows: 12, tile: 2,
      startGold: 100, startLives: 10, path: [], terrain: {},
      commandCenter: {
        enabled: rules.commandCenterEnabled !== false,
        hp: Math.max(1, Number(rules.commandCenterHp) || 500)
      },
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
  function terrainOptions(selected) {
    const terrains = getSettings().terrains;
    return '<option value="__default"' + (selected === "__default" ? " selected" : "") + '>Mặc định theo ô/đường đi</option>' +
      Object.keys(terrains).map(function (id) {
        const icon = TERRAIN_ICONS[id] || "🟩";
        return '<option value="' + esc(id) + '"' + (selected === id ? " selected" : "") + ">" + icon + " " + esc(terrains[id].name || id) + "</option>";
      }).join("");
  }
  function waveEnemyOptions(selected) {
    const enemies = getSettings().enemies;
    return Object.keys(enemies).map(function (id) {
      const enemy = enemies[id];
      return '<option value="' + esc(id) + '"' + (id === selected ? " selected" : "") + (enemy.enabled === false ? " disabled" : "") + ">" +
        esc(enemy.name || id) + (enemy.enabled === false ? " (đã tắt)" : "") + "</option>";
    }).join("");
  }
  function modalMarkup(editor) {
    const level = editor.level;
    ensureLevel(level);
    const modePath = editor.editMode !== "terrain";
    const settings = getSettings();
    const terrainName = settings.terrains[editor.paintTerrain] ? settings.terrains[editor.paintTerrain].name : "Mặc định";
    return '<div class="level-modal" id="level-modal"' + (editor.modalOpen ? "" : " hidden") + '>' +
      '<button class="level-modal-backdrop" type="button" data-modal-close aria-label="Đóng cửa sổ chỉnh sửa"></button>' +
      '<section class="level-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="level-modal-title">' +
        '<header class="level-modal-header"><div><span class="level-modal-eyebrow">TRÌNH CHỈNH SỬA MÀN</span>' +
          '<h2 id="level-modal-title">' + esc(level.name || "Màn chơi") + '</h2><p>Chỉnh đường đi, địa hình, công trình chỉ huy và các đợt quái tại một cửa sổ.</p></div>' +
          '<button type="button" class="level-modal-close" data-modal-close aria-label="Đóng">✕</button></header>' +
        '<div class="level-modal-content">' +
          '<section class="level-form-section"><h3>Thông tin màn</h3><div class="level-fields">' +
            '<label><span>Tên màn</span><input id="level-name" type="text" maxlength="70" value="' + esc(level.name) + '"></label>' +
            '<label><span>Số cột (6–20)</span><input id="level-cols" type="number" min="6" max="20" value="' + esc(level.cols) + '"></label>' +
            '<label><span>Số hàng (6–20)</span><input id="level-rows" type="number" min="6" max="20" value="' + esc(level.rows) + '"></label>' +
            '<label><span>Vàng bắt đầu</span><input id="level-gold" type="number" min="0" value="' + esc(level.startGold) + '"></label>' +
            '<label><span>Mạng căn cứ</span><input id="level-lives" type="number" min="1" value="' + esc(level.startLives) + '"></label>' +
          '</div></section>' +
          '<section class="level-form-section"><div class="level-section-heading"><div><h3>Đường đi & địa hình</h3><p>Chọn chế độ rồi bấm các ô. Biểu tượng S là điểm xuất phát, ⌂ là căn cứ.</p></div>' +
            '<div class="level-mode-switch"><button type="button" data-mode="path" class="' + (modePath ? "on" : "") + '">↝ Vẽ đường</button><button type="button" data-mode="terrain" class="' + (!modePath ? "on" : "") + '">🌲 Tô địa hình</button></div></div>' +
            '<div class="level-terrain-controls"' + (modePath ? ' hidden' : '') + '><label><span>Loại đất muốn tô</span><select id="level-terrain-type">' + terrainOptions(editor.paintTerrain) + '</select></label>' +
              '<span class="level-current-terrain">Đang chọn: ' + esc(terrainName) + '</span></div>' +
            '<div class="level-grid-wrap"><div id="level-grid" class="level-map-grid" style="--map-cols:' + Number(level.cols) + '"></div></div>' +
            '<div class="level-grid-legend"><span><i class="legend-start">S</i> Xuất phát</span><span><i class="legend-base">⌂</i> Căn cứ</span><span><i class="legend-path"></i> Đường đi</span><span><i class="legend-water">🌊</i> Nước</span><span><i class="legend-forest">🌲</i> Rừng</span><span><i class="legend-mountain">⛰️</i> Núi</span></div>' +
            '<div class="level-grid-actions"><button type="button" data-action="undo-path">↩ Bỏ điểm cuối</button><button type="button" data-action="clear-path" class="danger">Xóa đường đi</button><span id="level-grid-status"></span></div>' +
          '</section>' +
          '<section class="level-form-section"><div class="level-section-heading"><div><h3>Công trình chỉ huy</h3><p>Quái sẽ tấn công công trình ở cuối đường. Khi máu về 0, trận đấu thất bại.</p></div></div>' +
            '<div class="level-fields level-command-fields"><label class="level-checkbox"><input id="level-command-enabled" type="checkbox"' + (level.commandCenter.enabled ? " checked" : "") + '><span>Xuất hiện trong màn này</span></label>' +
            '<label><span>Máu tối đa</span><input id="level-command-hp" type="number" min="1" max="1000000" value="' + esc(level.commandCenter.hp) + '"></label></div></section>' +
          '<section class="level-form-section"><div class="level-section-heading"><div><h3>Đợt quái (waves)</h3><p>Thiết lập loại quái, số lượng và thời gian giãn cách giữa các lượt xuất hiện.</p></div><button type="button" data-action="add-wave" class="pri">＋ Thêm wave</button></div>' +
            '<div id="level-waves" class="level-wave-list"></div></section>' +
          '<p id="level-modal-message" class="level-modal-message" role="status"></p>' +
        '</div>' +
        '<footer class="level-modal-footer"><button type="button" data-action="delete-level" class="danger level-delete-button"' + (level.id === "default" ? " disabled title=\"Màn mặc định không thể xóa\"" : "") + '>Xóa màn</button>' +
          '<span class="level-footer-spacer"></span><button type="button" data-modal-close>Hủy</button><button type="button" data-action="save" class="pri">💾 Lưu màn</button><button type="button" data-action="test" class="pri">▶ Lưu & chơi thử</button></footer>' +
      '</section></div>';
  }
  function install() {
    const editor = window.__TD_LEVEL_EDITOR__;
    if (!editor || editor.__levelModalV2) return !!editor;
    editor.__levelModalV2 = true;
    editor.modalOpen = false;
    editor.editMode = "path";
    editor.paintTerrain = "grass";

    editor.render = function () {
      const root = this.root;
      const oldModal = $("#level-modal", root);
      const wasModalOpen = !!(oldModal && !oldModal.hidden);
      const oldContent = $(".level-modal-content", root);
      const scrollTop = oldContent ? oldContent.scrollTop : 0;
      const currentList = $(".level-manager-list", root);
      const listScrollTop = currentList ? currentList.scrollTop : 0;
      const levels = this.levels || [];
      const activeId = this.level && this.level.id;
      root.innerHTML = '<section class="level-manager"><header class="level-manager-heading"><div><span class="level-manager-eyebrow">THIẾT KẾ CHIẾN DỊCH</span><h2>Quản lý màn chơi</h2><p>Danh sách màn được giữ gọn tại đây. Bấm “Chỉnh sửa” để mở trình soạn thảo dạng modal.</p></div>' +
        '<button type="button" data-create-level class="pri level-create-button">＋ Tạo màn mới</button></header>' +
        '<div class="level-manager-tools"><label><span>Tìm màn</span><input type="search" id="level-search" placeholder="Nhập tên màn..." aria-label="Tìm màn chơi"></label><span class="level-count">' + levels.length + ' màn chơi</span></div>' +
        '<div class="level-manager-list">' + (levels.length ? levels.map(function (level) {
          const terrainCount = Object.keys(level.terrain || {}).length;
          const waves = (level.waves || []).length;
          const hp = level.commandCenter && level.commandCenter.hp || getSettings().rules.commandCenterHp || 500;
          const commandText = level.commandCenter && level.commandCenter.enabled === false ? "Chỉ huy tắt" : "Chỉ huy " + hp + " HP";
          const labels = '<span>📐 ' + level.cols + ' × ' + level.rows + '</span><span>🌊 ' + waves + ' wave</span><span>🎨 ' + terrainCount + ' ô địa hình riêng</span>';
          return '<article class="level-manager-card' + (level.id === activeId ? " is-selected" : "") + '" data-level-search="' + esc((level.name || "").toLowerCase()) + '">' +
            '<div class="level-manager-card-top"><div class="level-card-number">' + (level.id === "default" ? "🏰" : "🗺️") + '</div><div class="level-card-title"><h3>' + esc(level.name || "Màn không tên") + '</h3><p>' + esc(level.id) + '</p></div></div>' +
            '<div class="level-card-meta">' + labels + '</div><p class="level-command-summary">🛡️ ' + esc(commandText) + '</p>' +
            '<div class="level-card-actions"><button type="button" data-edit-level="' + esc(level.id) + '" class="pri">Chỉnh sửa</button><button type="button" data-test-level="' + esc(level.id) + '">▶ Chơi thử</button>' +
            (level.id === "default" ? '<button type="button" disabled title="Màn mặc định không thể xóa">Mặc định</button>' : '<button type="button" class="danger" data-delete-level="' + esc(level.id) + '">Xóa</button>') +
            '</div></article>';
        }).join("") : '<div class="level-empty"><span>🗺️</span><h3>Chưa có màn chơi</h3><p>Tạo một màn mới để bắt đầu xây bản đồ và cấu hình wave.</p><button type="button" data-create-level class="pri">＋ Tạo màn mới</button></div>') + '</div>' +
        '<p class="level-manager-note">Mẹo: thiết kế đường đi trước, sau đó chuyển sang “Tô địa hình” để đặt nước, rừng, núi và các loại đất khác.</p></section>' +
        modalMarkup(this);

      this.bindManager();
      if (this.modalOpen) {
        this.syncModal();
        const content = $(".level-modal-content", root);
        if (content) content.scrollTop = scrollTop;
        if (!wasModalOpen) {
          const nameInput = $("#level-name", root);
          if (nameInput) nameInput.focus({ preventScroll: true });
        }
      }
      const list = $(".level-manager-list", root);
      if (list) list.scrollTop = listScrollTop;
      const search = $("#level-search", root);
      if (search) search.oninput = function () {
        const query = this.value.trim().toLowerCase();
        root.querySelectorAll(".level-manager-card").forEach(function (card) {
          card.hidden = !card.dataset.levelSearch.includes(query);
        });
      };
    };

    editor.bindManager = function () {
      const self = this;
      this.root.onclick = async function (event) {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.hasAttribute("data-create-level")) {
          self.level = makeNewLevel();
          self.modalOpen = true; self.editMode = "path"; self.paintTerrain = "grass"; self.render();
          return;
        }
        if (button.dataset.editLevel) {
          const level = self.levels.find(function (item) { return item.id === button.dataset.editLevel; });
          if (!level) return;
          self.level = JSON.parse(JSON.stringify(level));
          ensureLevel(self.level);
          self.modalOpen = true; self.editMode = "path"; self.paintTerrain = "grass"; self.render();
          return;
        }
        if (button.dataset.testLevel) {
          const level = self.levels.find(function (item) { return item.id === button.dataset.testLevel; });
          if (!level) return;
          self.level = JSON.parse(JSON.stringify(level));
          ensureLevel(self.level);
          self.modalOpen = true; self.render();
          if (await self.save()) window.open("play.html?level=" + encodeURIComponent(self.level.id), "_blank", "noopener");
          return;
        }
        if (button.dataset.deleteLevel) {
          if (!confirm("Xóa bản lưu của màn này? Thao tác không thể hoàn tác.")) return;
          await self.store.deleteLevel(button.dataset.deleteLevel);
          self.levels = await self.store.listLevels();
          if (self.level && self.level.id === button.dataset.deleteLevel) self.level = makeNewLevel();
          self.modalOpen = false;
          self.render();
          return;
        }
        if (button.hasAttribute("data-modal-close")) {
          self.closeModal();
          return;
        }
        if (button.dataset.mode) {
          self.editMode = button.dataset.mode;
          self.render();
          return;
        }
        const cell = event.target.closest("[data-level-cell]");
        if (cell) {
          const c = Number(cell.dataset.c), r = Number(cell.dataset.r);
          ensureLevel(self.level);
          if (self.editMode === "terrain") {
            const key = c + "," + r;
            if (self.paintTerrain === "__default") delete self.level.terrain[key];
            else self.level.terrain[key] = self.paintTerrain;
          } else addPathPoint(self.level, c, r);
          self.render();
          return;
        }
        const action = button.dataset.action;
        if (!action) return;
        if (action === "undo-path") { self.level.path.pop(); self.render(); return; }
        if (action === "clear-path") {
          if (confirm("Xóa toàn bộ đường đi của màn này?")) { self.level.path = []; self.render(); }
          return;
        }
        if (action === "add-wave") {
          const enemyId = Object.keys(getSettings().enemies).find(function (id) { return getSettings().enemies[id].enabled !== false; }) || "grunt";
          self.level.waves.push([{ type: enemyId, count: 5, gap: 1 }]);
          self.render();
          return;
        }
        if (action === "add-group") {
          const waveIndex = Number(button.dataset.wave);
          const enemyId = Object.keys(getSettings().enemies).find(function (id) { return getSettings().enemies[id].enabled !== false; }) || "grunt";
          if (self.level.waves[waveIndex]) self.level.waves[waveIndex].push({ type: enemyId, count: 5, gap: 1 });
          self.render();
          return;
        }
        if (action === "remove-wave") {
          self.level.waves.splice(Number(button.dataset.wave), 1);
          self.render();
          return;
        }
        if (action === "remove-group") {
          const wave = self.level.waves[Number(button.dataset.wave)];
          if (wave) wave.splice(Number(button.dataset.group), 1);
          self.render();
          return;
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
          self.level = makeNewLevel();
          self.modalOpen = false;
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
          ensureLevel(self.level);
          self.level.commandCenter.enabled = input.checked;
        } else if (input.id === "level-command-hp") {
          ensureLevel(self.level);
          self.level.commandCenter.hp = Number(input.value);
        } else if (input.id === "level-terrain-type") {
          self.paintTerrain = input.value;
          self.render();
        } else if (input.dataset.wave != null && input.dataset.group != null && input.dataset.field) {
          const wave = self.level.waves[Number(input.dataset.wave)];
          const group = wave && wave[Number(input.dataset.group)];
          if (group) {
            if (input.dataset.field === "type") group.type = input.value;
            else group[input.dataset.field] = Number(input.value);
          }
        }
      };
      this.root.onkeydown = function (event) {
        if (event.key === "Escape" && self.modalOpen) { event.preventDefault(); self.closeModal(); }
      };
    };

    editor.syncModal = function () {
      const root = this.root;
      const modal = $("#level-modal", root);
      if (!modal) return;
      modal.hidden = !this.modalOpen;
      document.body.classList.toggle("level-modal-open", this.modalOpen);
      const title = $("#level-modal-title", root);
      if (title) title.textContent = this.level.name || "Màn chơi mới";
      this.drawGrid();
      this.drawWaves();
    };
    editor.openModal = function () {
      this.modalOpen = true;
      this.render();
      const input = $("#level-name", this.root);
      if (input) input.focus();
    };
    editor.closeModal = function () {
      this.modalOpen = false;
      this.render();
      document.body.classList.remove("level-modal-open");
    };
    editor.drawGrid = function () {
      const host = $("#level-grid", this.root);
      if (!host) return;
      const level = this.level;
      ensureLevel(level);
      const settings = getSettings();
      const points = level.path || [];
      const path = pathCellSet(points);
      host.style.setProperty("--map-cols", String(level.cols));
      let html = "";
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const key = c + "," + r;
          const waypointIndex = points.findIndex(function (point) { return point[0] === c && point[1] === r; });
          const isPath = path.has(key);
          const terrainId = level.terrain[key] || (isPath ? "road" : settings.rules.defaultTerrain || "grass");
          const terrain = settings.terrains[terrainId] || settings.terrains.grass || DEFAULT_TERRAINS.grass;
          let label = TERRAIN_ICONS[terrainId] || "";
          if (waypointIndex === 0) label = "S";
          else if (waypointIndex === points.length - 1 && waypointIndex >= 0) label = "⌂";
          else if (waypointIndex > 0) label = String(waypointIndex + 1);
          const currentMode = this.editMode === "terrain" ? "Tô địa hình" : "Vẽ đường đi";
          html += '<button type="button" class="level-map-cell' + (isPath ? " is-path" : "") +
            (waypointIndex === 0 ? " is-start" : "") + (waypointIndex === points.length - 1 && waypointIndex >= 0 ? " is-end" : "") +
            (level.terrain[key] ? " is-painted" : "") + '" data-level-cell data-c="' + c + '" data-r="' + r +
            '" title="Ô ' + key + " · " + esc(terrain.name || terrainId) + " · " + currentMode +
            '" style="--terrain-color:' + safeColor(terrain.color) + '">' + label + "</button>";
        }
      }
      host.innerHTML = html;
      const status = $("#level-grid-status", this.root);
      if (status) status.textContent = this.editMode === "terrain"
        ? "Chế độ tô: " + (settings.terrains[this.paintTerrain] ? settings.terrains[this.paintTerrain].name : "mặc định") + ". Nhấp ô để đổi đất."
        : "Chế độ đường đi: chọn ô đầu tiên rồi lần lượt chọn các điểm ngoặt.";
      const terrainControls = $(".level-terrain-controls", this.root);
      if (terrainControls) terrainControls.hidden = this.editMode !== "terrain";
    };
    editor.drawWaves = function () {
      const host = $("#level-waves", this.root);
      if (!host) return;
      const waves = this.level.waves || [];
      host.innerHTML = waves.length ? waves.map(function (wave, waveIndex) {
        return '<article class="level-wave-card"><header><div><h4>Wave ' + (waveIndex + 1) + '</h4><p>' + wave.length + ' nhóm quái</p></div><button type="button" data-action="remove-wave" data-wave="' + waveIndex + '" class="danger">Xóa wave</button></header>' +
          wave.map(function (group, groupIndex) {
            return '<div class="level-wave-group"><label><span>Loại quái</span><select data-wave="' + waveIndex + '" data-group="' + groupIndex + '" data-field="type">' + waveEnemyOptions(group.type) + '</select></label>' +
              '<label><span>Số lượng</span><input type="number" min="1" max="1000" data-wave="' + waveIndex + '" data-group="' + groupIndex + '" data-field="count" value="' + esc(group.count) + '"></label>' +
              '<label><span>Giãn cách (giây)</span><input type="number" min="0.1" step="0.1" data-wave="' + waveIndex + '" data-group="' + groupIndex + '" data-field="gap" value="' + esc(group.gap) + '"></label>' +
              '<button type="button" data-action="remove-group" data-wave="' + waveIndex + '" data-group="' + groupIndex + '" aria-label="Xóa nhóm quái" class="danger level-remove-group">✕</button></div>';
          }).join("") + '<button type="button" data-action="add-group" data-wave="' + waveIndex + '" class="level-add-group">＋ Thêm nhóm quái</button></article>';
      }).join("") : '<div class="level-empty-wave"><p>Chưa có wave nào. Thêm wave để cấu hình các đợt quái.</p><button type="button" data-action="add-wave" class="pri">＋ Thêm wave đầu tiên</button></div>';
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
      const message = $("#level-modal-message", this.root);
      if (errors.length) {
        if (message) { message.className = "level-modal-message is-error"; message.textContent = errors.join(" "); }
        return false;
      }
      await this.store.saveLevel(level);
      this.levels = await this.store.listLevels();
      this.modalOpen = true;
      this.render();
      const savedMessage = $("#level-modal-message", this.root);
      if (savedMessage) { savedMessage.className = "level-modal-message is-success"; savedMessage.textContent = "Đã lưu màn chơi thành công."; }
      return true;
    };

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
