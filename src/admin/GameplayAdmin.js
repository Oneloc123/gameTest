(function () {
  "use strict";
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  const DEFAULTS = {
    rules: {
      overrideLevelResources: false, startGold: 120, startLives: 10,
      enemySpeedMultiplier: 1, goldMultiplier: 1, canBuildOnPath: false,
      defaultTerrain: "grass", showHealthBars: true, towerAggroRange: 9,
      commandCenterEnabled: true, commandCenterHp: 500
    },
    towers: {
      arrow: { name: "Cung thủ", enabled: true, cost: 40, range: 5, damage: 12, cooldown: 0.6, projSpeed: 16, hp: 100, color: "#3fa7ff", targeting: "farthest" },
      cannon: { name: "Pháo", enabled: true, cost: 80, range: 4.5, damage: 30, cooldown: 1.6, projSpeed: 10, hp: 180, color: "#ff7043", targeting: "farthest", splash: 2 }
    },
    enemies: {
      grunt: { name: "Lính", enabled: true, hp: 40, speed: 2.2, reward: 8, size: 0.6, color: "#7bd36b", behavior: "path", canAttackTowers: false, towerDamage: 8, attackRange: 1.4, attackCooldown: 1.2 },
      fast: { name: "Quái nhanh", enabled: true, hp: 25, speed: 4, reward: 10, size: 0.45, color: "#ffe14a", behavior: "free", canAttackTowers: false, towerDamage: 6, attackRange: 1.4, attackCooldown: 0.8 },
      tank: { name: "Quái giáp dày", enabled: true, hp: 160, speed: 1.4, reward: 25, size: 0.85, color: "#b15cff", behavior: "hunter", canAttackTowers: true, towerDamage: 20, attackRange: 1.6, attackCooldown: 1.2 }
    },
    terrains: {
      grass: { name: "Cỏ", color: "#538f50", buildable: true, speedMultiplier: 1, damagePerSecond: 0 },
      road: { name: "Đường", color: "#b89b6a", buildable: false, speedMultiplier: 1, damagePerSecond: 0 },
      dirt: { name: "Đất mềm", color: "#9b744c", buildable: true, speedMultiplier: 0.85, damagePerSecond: 0 },
      stone: { name: "Đá", color: "#858b96", buildable: true, speedMultiplier: 1.15, damagePerSecond: 0 },
      water: { name: "Nước", color: "#3278b6", buildable: false, speedMultiplier: 0.6, damagePerSecond: 0 },
      forest: { name: "Rừng", color: "#285d3b", buildable: false, speedMultiplier: 0.8, damagePerSecond: 0 },
      mountain: { name: "Núi", color: "#77818d", buildable: false, speedMultiplier: 0.55, damagePerSecond: 0 },
      lava: { name: "Dung nham", color: "#bd4b24", buildable: false, speedMultiplier: 1, damagePerSecond: 10 }
    },
    allies: {
      soldier: { name: "Lính cận chiến", type: "soldier", enabled: true, cost: 35, hp: 90, damage: 14, range: 1.5, speed: 3, cooldown: 0.8, color: "#58b5ff" },
      hero: { name: "Anh hùng", type: "hero", enabled: true, cost: 120, hp: 280, damage: 36, range: 2.2, speed: 3.4, cooldown: 0.55, color: "#ffc44d" }
    }
  };
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function merge(base, override) {
    if (!override || typeof override !== "object" || Array.isArray(override)) return clone(base);
    const output = clone(base);
    Object.keys(override).forEach(function (key) {
      const value = override[key];
      if (value && typeof value === "object" && !Array.isArray(value) && output[key] && typeof output[key] === "object" && !Array.isArray(output[key])) {
        output[key] = merge(output[key], value);
      } else output[key] = clone(value);
    });
    return output;
  }
  function readObject(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch (_) { return []; }
  }
  function readSettings() {
    let local = {};
    try { local = JSON.parse(localStorage.getItem("td_game_settings") || "{}"); } catch (_) {}
    return merge(merge(DEFAULTS, window.PUBLISHED_DATA && window.PUBLISHED_DATA.settings), local);
  }
  function setPath(object, path, value) {
    const parts = path.split(".");
    let current = object;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]] || typeof current[parts[i]] !== "object") current[parts[i]] = {};
      current = current[parts[i]];
    }
    current[parts[parts.length - 1]] = value;
  }
  function idFor(prefix, collection) {
    let id = prefix + "_" + Date.now().toString(36);
    while (collection[id]) id += "x";
    return id;
  }
  function field(path, label, value, kind, options) {
    options = options || {};
    let input = "";
    if (kind === "boolean") {
      input = '<input type="checkbox" data-setting="' + esc(path) + '" data-kind="boolean"' + (value ? " checked" : "") + ">";
    } else if (kind === "select") {
      input = '<select data-setting="' + esc(path) + '" data-kind="text">' + options.map(function (option) {
        return '<option value="' + esc(option.value) + '"' + (String(option.value) === String(value) ? " selected" : "") + ">" + esc(option.label) + "</option>";
      }).join("") + "</select>";
    } else {
      input = '<input type="' + (kind === "color" ? "color" : kind === "number" ? "number" : "text") + '" data-setting="' + esc(path) + '" data-kind="' + (kind === "number" ? "number" : kind === "color" ? "color" : "text") + '" value="' + esc(value == null ? "" : value) + '"' +
        (kind === "number" ? ' step="' + esc(options.step || "1") + '" min="' + esc(options.min == null ? "0" : options.min) + '"' : "") + ">";
    }
    return '<label class="gp-field"><span>' + esc(label) + "</span>" + input + "</label>";
  }
  function card(title, description, body, removable) {
    return '<article class="gp-card"><header><div><h3>' + esc(title) + '</h3><p>' + esc(description || "") + "</p></div>" + (removable || "") + "</header><div class=\"gp-fields\">" + body + "</div></article>";
  }
  function sectionTitle(title, detail, button) {
    return '<div class="gp-section-title"><div><h2>' + esc(title) + '</h2><p>' + esc(detail) + "</p></div>" + (button || "") + "</div>";
  }
  function start() {
    if (!document.getElementById("levels") || !document.getElementById("camps")) return;
    const nav = $("header nav");
    if (!nav) return;
    let settings = readSettings();
    window.__TD_GAMEPLAY_SETTINGS__ = settings;
    let activePanel = "overview";
    let paintMode = false;
    let paintType = "grass";
    const paintStatusId = "gp-status";
    const gameTab = document.createElement("button");
    gameTab.dataset.tab = "gameplay";
    gameTab.textContent = "Cấu hình game";
    nav.appendChild(gameTab);
    const root = document.createElement("div");
    root.id = "gameplay";
    root.className = "ed";
    root.hidden = true;
    root.innerHTML = '<section class="gp-shell"><div class="gp-heading"><div><span class="gp-eyebrow">BẢNG ĐIỀU KHIỂN</span><h2>Cấu hình toàn bộ trò chơi</h2><p>Thiết lập pháo, quái, địa hình, quân lính và anh hùng. Thay đổi được lưu tại trình duyệt admin; hãy xuất <code>published.js</code> để phát hành cho người chơi khác.</p></div><div class="gp-heading-actions"><button id="gp-save" class="pri">Lưu cấu hình</button><button id="gp-export">Xuất bản cấu hình</button></div></div><div class="gp-layout"><nav class="gp-subnav"><button data-panel="overview" class="on">Tổng quan</button><button data-panel="towers">Pháo thủ</button><button data-panel="enemies">Quái</button><button data-panel="terrains">Địa hình</button><button data-panel="allies">Lính & anh hùng</button></nav><div class="gp-content"><div id="gp-panel"></div><p id="gp-status" class="gp-status" role="status">Cấu hình đang tải.</p></div></div></section>';
    document.body.appendChild(root);

    function activateTab(name) {
      document.querySelectorAll("header nav [data-tab]").forEach(function (button) { button.classList.toggle("on", button.dataset.tab === name); });
      document.getElementById("levels").hidden = name !== "levels";
      document.getElementById("camps").hidden = name !== "camps";
      root.hidden = name !== "gameplay";
      if (name === "levels" && window.__TD_LEVEL_EDITOR__) window.__TD_LEVEL_EDITOR__.refresh();
      if (name === "camps" && window.__TD_CAMPAIGN_EDITOR__) window.__TD_CAMPAIGN_EDITOR__.refresh();
    }
    gameTab.addEventListener("click", function () { activateTab("gameplay"); });
    nav.querySelectorAll("button[data-tab]").forEach(function (button) {
      if (button === gameTab) return;
      button.addEventListener("click", function () { root.hidden = true; }, true);
    });
    root.addEventListener("click", function (event) {
      const subtab = event.target.closest("[data-panel]");
      if (subtab) {
        activePanel = subtab.dataset.panel;
        root.querySelectorAll("[data-panel]").forEach(function (button) { button.classList.toggle("on", button === subtab); });
        renderPanel();
        return;
      }
      const actionButton = event.target.closest("[data-action]");
      if (!actionButton) return;
      const action = actionButton.dataset.action;
      if (action === "add-tower") {
        const id = idFor("tower_custom", settings.towers);
        settings.towers[id] = { name: "Pháo mới", enabled: true, cost: 60, range: 5, damage: 16, cooldown: 0.8, projSpeed: 14, hp: 120, color: "#4da3ff", targeting: "farthest" };
        renderPanel(); markDirty("Đã thêm pháo mới. Lưu cấu hình để áp dụng.");
      } else if (action === "add-enemy") {
        const id = idFor("enemy_custom", settings.enemies);
        settings.enemies[id] = { name: "Quái mới", enabled: true, hp: 70, speed: 2, reward: 12, size: 0.6, color: "#df6aa8", behavior: "path", canAttackTowers: false, towerDamage: 10, attackRange: 1.4, attackCooldown: 1 };
        renderPanel(); markDirty("Đã thêm loại quái mới. Lưu cấu hình để áp dụng.");
      } else if (action === "add-terrain") {
        const id = idFor("terrain_custom", settings.terrains);
        settings.terrains[id] = { name: "Địa hình mới", color: "#8b8b8b", buildable: true, speedMultiplier: 1, damagePerSecond: 0 };
        renderPanel(); markDirty("Đã thêm loại địa hình. Lưu cấu hình để áp dụng.");
      } else if (action === "add-soldier" || action === "add-hero") {
        const id = idFor(action === "add-hero" ? "hero_custom" : "soldier_custom", settings.allies);
        settings.allies[id] = action === "add-hero"
          ? { name: "Anh hùng mới", type: "hero", enabled: true, cost: 150, hp: 300, damage: 40, range: 2.4, speed: 3.4, cooldown: 0.55, color: "#ffc44d" }
          : { name: "Lính mới", type: "soldier", enabled: true, cost: 40, hp: 100, damage: 15, range: 1.5, speed: 3, cooldown: 0.8, color: "#58b5ff" };
        renderPanel(); markDirty("Đã thêm đơn vị. Lưu cấu hình để áp dụng.");
      } else if (action === "remove") {
        const group = actionButton.dataset.group, id = actionButton.dataset.id;
        const protectedIds = { towers: ["arrow", "cannon"], enemies: ["grunt", "fast", "tank"], terrains: ["grass", "road"], allies: ["soldier", "hero"] };
        if ((protectedIds[group] || []).indexOf(id) >= 0) return;
        if (settings[group] && settings[group][id]) {
          delete settings[group][id];
          renderPanel();
          markDirty("Đã xóa cấu hình " + id + ". Lưu cấu hình để áp dụng.");
        }
      } else if (action === "toggle-paint") {
        paintMode = !paintMode;
        actionButton.classList.toggle("on", paintMode);
        actionButton.textContent = paintMode ? "Đang bật chế độ tô đất" : "Bật chế độ tô đất";
        markDirty(paintMode ? "Chế độ tô đất đã bật: mở tab Màn chơi rồi nhấp vào ô cần đổi." : "Đã tắt chế độ tô đất.");
      } else if (action === "save-terrain") {
        saveTerrain();
      } else if (action === "reset") {
        if (confirm("Khôi phục cấu hình mặc định? Các thay đổi cấu hình gameplay tại trình duyệt này sẽ bị thay thế.")) {
          settings = clone(DEFAULTS);
          window.__TD_GAMEPLAY_SETTINGS__ = settings;
          renderPanel();
          markDirty("Đã khôi phục mặc định. Nhấn Lưu cấu hình để hoàn tất.");
        }
      } else if (action === "save") {
        saveSettings();
      } else if (action === "export") {
        exportPublished();
      }
    });
    root.addEventListener("change", function (event) {
      const input = event.target.closest("[data-setting]");
      if (input) {
        let value = input.value;
        if (input.dataset.kind === "number") value = Number(value);
        else if (input.dataset.kind === "boolean") value = input.checked;
        setPath(settings, input.dataset.setting, value);
        markDirty("Có thay đổi chưa lưu.");
      }
      if (event.target.id === "gp-paint-type") {
        paintType = event.target.value;
        markDirty("Đã chọn loại đất: " + ((settings.terrains[paintType] || {}).name || paintType) + ".");
      }
    });
    $("#gp-save", root).onclick = saveSettings;
    $("#gp-export", root).onclick = exportPublished;
    document.addEventListener("click", function (event) {
      const cell = event.target.closest("#levels .egrid .cell");
      if (!cell || !paintMode) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      const editor = window.__TD_LEVEL_EDITOR__;
      if (!editor || !editor.level) {
        markDirty("Không tìm thấy màn chơi đang mở.");
        return;
      }
      const key = cell.dataset.c + "," + cell.dataset.r;
      if (!editor.level.terrain) editor.level.terrain = {};
      editor.level.terrain[key] = paintType;
      cell.style.background = (settings.terrains[paintType] || {}).color || "#538f50";
      cell.title = (settings.terrains[paintType] || {}).name || paintType;
      markDirty("Đã tô ô " + key + ". Nhấn “Lưu địa hình của màn” để lưu.");
    }, true);

    function markDirty(message) {
      const status = $("#" + paintStatusId, root);
      if (status) { status.textContent = message; status.className = "gp-status is-dirty"; }
    }
    function saveSettings() {
      try {
        window.__TD_GAMEPLAY_SETTINGS__ = settings;
        localStorage.setItem("td_game_settings", JSON.stringify(settings));
        window.PUBLISHED_DATA = Object.assign({}, window.PUBLISHED_DATA || {}, { settings: clone(settings) });
        const status = $("#" + paintStatusId, root);
        status.textContent = "Đã lưu cấu hình vào trình duyệt admin. Để người chơi khác nhận thay đổi, hãy xuất published.js và cập nhật file đó trên repo.";
        status.className = "gp-status is-saved";
      } catch (error) {
        markDirty("Không lưu được: " + error.message);
      }
    }
    async function saveTerrain() {
      const editor = window.__TD_LEVEL_EDITOR__;
      const store = window.__TD_LEVEL_STORE__;
      if (!editor || !editor.level || !store) {
        markDirty("Hãy chuyển sang tab Màn chơi và chọn một màn trước khi lưu địa hình.");
        return;
      }
      try {
        if (!editor.level.terrain) editor.level.terrain = {};
        await store.saveLevel(editor.level);
        await editor.refresh();
        const status = $("#" + paintStatusId, root);
        status.textContent = "Đã lưu địa hình của màn “" + editor.level.name + "”.";
        status.className = "gp-status is-saved";
      } catch (error) {
        markDirty("Không lưu được địa hình: " + error.message);
      }
    }
    function exportBundle() {
      const published = window.PUBLISHED_DATA || { levels: [], campaigns: [] };
      const storedLevels = readObject("td_levels");
      const storedCampaigns = readObject("td_campaigns");
      const campaignsById = new Map();
      (published.campaigns || []).concat(storedCampaigns).forEach(function (campaign) {
        if (campaign && campaign.id) campaignsById.set(campaign.id, campaign);
      });
      const campaigns = Array.from(campaignsById.values()).filter(function (campaign) { return campaign.published; });
      const ids = new Set();
      campaigns.forEach(function (campaign) { (campaign.levelIds || []).forEach(function (id) { ids.add(id); }); });
      const levelsById = new Map();
      (published.levels || []).concat(storedLevels).forEach(function (level) {
        if (level && level.id) levelsById.set(level.id, level);
      });
      const levels = Array.from(levelsById.values()).filter(function (level) { return ids.has(level.id) || level.id === "default"; });
      return { levels: levels, campaigns: campaigns, settings: clone(settings) };
    }
    function exportPublished() {
      const bundle = exportBundle();
      const content = "window.PUBLISHED_DATA = " + JSON.stringify(bundle, null, 2) + ";\n";
      const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "published.js";
      link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      const status = $("#" + paintStatusId, root);
      status.textContent = "Đã xuất published.js kèm cấu hình gameplay, màn chơi và chiến dịch đã đăng.";
      status.className = "gp-status is-saved";
    }
    function importBundle(text) {
      const raw = text.trim();
      const json = raw.indexOf("window.PUBLISHED_DATA") === 0
        ? raw.slice(raw.indexOf("=") + 1).replace(/;\s*$/, "")
        : raw;
      return JSON.parse(json);
    }
    const importInput = document.getElementById("import");
    if (importInput) importInput.onchange = async function (event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const bundle = importBundle(await file.text());
        if (bundle.settings) {
          settings = merge(DEFAULTS, bundle.settings);
          window.__TD_GAMEPLAY_SETTINGS__ = settings;
          localStorage.setItem("td_game_settings", JSON.stringify(settings));
          window.PUBLISHED_DATA = Object.assign({}, window.PUBLISHED_DATA || {}, { settings: clone(settings) });
        }
        ["levels", "campaigns"].forEach(function (group) {
          const key = group === "levels" ? "td_levels" : "td_campaigns";
          const merged = new Map();
          readObject(key).concat(bundle[group] || []).forEach(function (item) { if (item && item.id) merged.set(item.id, item); });
          localStorage.setItem(key, JSON.stringify(Array.from(merged.values())));
        });
        if (window.__TD_LEVEL_EDITOR__) await window.__TD_LEVEL_EDITOR__.refresh();
        if (window.__TD_CAMPAIGN_EDITOR__) await window.__TD_CAMPAIGN_EDITOR__.refresh();
        renderPanel();
        const status = $("#" + paintStatusId, root);
        status.textContent = "Đã nhập cấu hình, màn chơi và chiến dịch từ file.";
        status.className = "gp-status is-saved";
      } catch (error) {
        alert("Không thể nhập file: " + error.message);
      } finally {
        event.target.value = "";
      }
    };

    function renderPanel() {
      const panel = $("#gp-panel", root);
      let html = "";
      if (activePanel === "overview") {
        const r = settings.rules;
        html += sectionTitle("Luật chơi tổng quát", "Điều chỉnh độ khó, tài nguyên và cách đặt công trình.");
        html += '<div class="gp-card-grid">';
        html += card("Tài nguyên", "Có thể dùng luật chung thay cho giá trị ở từng màn.", field("rules.overrideLevelResources", "Dùng vàng/mạng toàn cục", r.overrideLevelResources, "boolean") +
          field("rules.startGold", "Vàng bắt đầu", r.startGold, "number") +
          field("rules.startLives", "Mạng căn cứ", r.startLives, "number"));
        html += card("Độ khó & chiến thuật", "Các hệ số áp dụng trong lúc chơi.", field("rules.enemySpeedMultiplier", "Tốc độ quái toàn cục", r.enemySpeedMultiplier, "number", { step: "0.1" }) +
          field("rules.goldMultiplier", "Hệ số vàng thưởng", r.goldMultiplier, "number", { step: "0.1" }) +
          field("rules.towerAggroRange", "Tầm phát hiện tháp của quái", r.towerAggroRange, "number", { step: "0.5" }) +
          field("rules.commandCenterEnabled", "Mặc định bật cho màn mới", r.commandCenterEnabled !== false, "boolean") +
          field("rules.commandCenterHp", "Máu chỉ huy mặc định", r.commandCenterHp || 500, "number") +
          field("rules.canBuildOnPath", "Cho phép xây tháp trên đường", r.canBuildOnPath, "boolean") +
          field("rules.showHealthBars", "Hiển thị thanh máu", r.showHealthBars, "boolean") +
          field("rules.defaultTerrain", "Địa hình mặc định", r.defaultTerrain, "select", Object.keys(settings.terrains).map(function (id) { return { value: id, label: (settings.terrains[id].name || id) + " (" + id + ")" }; })));
        html += "</div><div class=\"gp-note\"><b>Lưu ý:</b> vàng và mạng của màn vẫn được chỉnh ở tab “Màn chơi”. Bật “Dùng vàng/mạng toàn cục” để ghi đè giá trị riêng của màn khi bắt đầu.</div>";
        html += '<div class="gp-quick-actions"><button data-action="reset" class="danger">Khôi phục cấu hình mặc định</button><button data-action="export" class="pri">Xuất cấu hình cho người chơi</button></div>';
      } else if (activePanel === "towers") {
        html += sectionTitle("Kho pháo", "Thêm loại pháo, chỉnh chi phí, tầm bắn, sát thương và máu công trình.", '<button data-action="add-tower" class="pri">＋ Thêm pháo</button>');
        html += '<div class="gp-card-grid">';
        Object.keys(settings.towers).forEach(function (id) {
          const d = settings.towers[id];
          const remove = ["arrow", "cannon"].indexOf(id) >= 0 ? "" : '<button data-action="remove" data-group="towers" data-id="' + esc(id) + '" class="danger gp-remove">Xóa</button>';
          html += card(d.name || id, "Mã: " + id, field("towers." + id + ".name", "Tên pháo", d.name, "text") +
            field("towers." + id + ".enabled", "Được phép xây", d.enabled !== false, "boolean") +
            field("towers." + id + ".cost", "Chi phí", d.cost, "number") +
            field("towers." + id + ".damage", "Sát thương", d.damage, "number") +
            field("towers." + id + ".range", "Tầm bắn", d.range, "number", { step: "0.1" }) +
            field("towers." + id + ".cooldown", "Thời gian giữa 2 phát (giây)", d.cooldown, "number", { step: "0.1", min: "0.05" }) +
            field("towers." + id + ".hp", "Máu của tháp", d.hp, "number") +
            field("towers." + id + ".projSpeed", "Tốc độ đạn", d.projSpeed || 12, "number", { step: "0.5" }) +
            field("towers." + id + ".splash", "Bán kính nổ (0 = đơn mục tiêu)", d.splash || 0, "number", { step: "0.1" }) +
            field("towers." + id + ".targeting", "Ưu tiên mục tiêu", d.targeting || "farthest", "select", [{ value: "farthest", label: "Quái đi xa nhất" }, { value: "nearest", label: "Quái gần nhất" }, { value: "weakest", label: "Quái ít máu nhất" }]) +
            field("towers." + id + ".color", "Màu pháo", d.color || "#3fa7ff", "color"), remove);
        });
        html += "</div>";
      } else if (activePanel === "enemies") {
        html += sectionTitle("Danh sách quái", "Thiết lập hành vi đi đường, đi tự do và tấn công phá hủy tháp.", '<button data-action="add-enemy" class="pri">＋ Thêm quái</button>');
        html += '<div class="gp-card-grid">';
        Object.keys(settings.enemies).forEach(function (id) {
          const d = settings.enemies[id];
          const remove = ["grunt", "fast", "tank"].indexOf(id) >= 0 ? "" : '<button data-action="remove" data-group="enemies" data-id="' + esc(id) + '" class="danger gp-remove">Xóa</button>';
          html += card(d.name || id, "Mã: " + id, field("enemies." + id + ".name", "Tên quái", d.name, "text") +
            field("enemies." + id + ".enabled", "Được xuất hiện", d.enabled !== false, "boolean") +
            field("enemies." + id + ".hp", "Máu", d.hp, "number") +
            field("enemies." + id + ".speed", "Tốc độ di chuyển", d.speed, "number", { step: "0.1" }) +
            field("enemies." + id + ".reward", "Vàng khi bị hạ", d.reward, "number") +
            field("enemies." + id + ".size", "Kích thước", d.size, "number", { step: "0.05" }) +
            field("enemies." + id + ".behavior", "Cách di chuyển", d.behavior || "path", "select", [{ value: "path", label: "Theo đường chỉ định" }, { value: "free", label: "Đi tự do hướng về căn cứ" }, { value: "hunter", label: "Săn tháp pháo" }]) +
            field("enemies." + id + ".canAttackTowers", "Có thể tấn công tháp", !!d.canAttackTowers, "boolean") +
            field("enemies." + id + ".towerDamage", "Sát thương lên tháp mỗi lần", d.towerDamage, "number") +
            field("enemies." + id + ".attackRange", "Tầm đánh tháp", d.attackRange, "number", { step: "0.1" }) +
            field("enemies." + id + ".attackCooldown", "Nhịp đánh (giây)", d.attackCooldown, "number", { step: "0.1", min: "0.1" }) +
            field("enemies." + id + ".color", "Màu quái", d.color || "#7bd36b", "color"), remove);
        });
        html += "</div><div class=\"gp-note\">Muốn quái phá tháp: bật “Có thể tấn công tháp” và chọn “Đi tự do” hoặc “Săn tháp pháo”. Cấu hình từng wave vẫn nằm trong trình sửa màn chơi.</div>";
      } else if (activePanel === "terrains") {
        html += sectionTitle("Loại địa hình", "Đặt màu, khả năng xây tháp và ảnh hưởng đến tốc độ/máu của quái.", '<button data-action="add-terrain" class="pri">＋ Thêm địa hình</button>');
        html += '<div class="gp-card-grid">';
        Object.keys(settings.terrains).forEach(function (id) {
          const d = settings.terrains[id];
          const remove = ["grass", "road"].indexOf(id) >= 0 ? "" : '<button data-action="remove" data-group="terrains" data-id="' + esc(id) + '" class="danger gp-remove">Xóa</button>';
          html += card(d.name || id, "Mã: " + id, field("terrains." + id + ".name", "Tên địa hình", d.name, "text") +
            field("terrains." + id + ".color", "Màu nền", d.color || "#538f50", "color") +
            field("terrains." + id + ".buildable", "Cho phép xây tháp", d.buildable !== false, "boolean") +
            field("terrains." + id + ".speedMultiplier", "Hệ số tốc độ quái", d.speedMultiplier == null ? 1 : d.speedMultiplier, "number", { step: "0.1" }) +
            field("terrains." + id + ".damagePerSecond", "Sát thương quái nhận mỗi giây", d.damagePerSecond || 0, "number", { step: "0.5" }), remove);
        });
        html += '<div class="gp-note"><b>Đổi địa hình trên bản đồ:</b> mở tab Màn chơi, chọn Chỉnh sửa ở màn cần sửa, chuyển sang chế độ “Tô địa hình”, chọn Nước, Rừng, Núi hoặc loại đất khác rồi bấm các ô muốn thay đổi. Lưu màn để áp dụng.</div>';
      } else if (activePanel === "allies") {
        html += sectionTitle("Quân lính & anh hùng", "Tạo đơn vị đồng minh, điều chỉnh giá mua, máu và sức chiến đấu.", '<div class="gp-heading-actions"><button data-action="add-soldier" class="pri">＋ Thêm lính</button><button data-action="add-hero" class="pri">＋ Thêm anh hùng</button></div>');
        html += '<div class="gp-card-grid">';
        Object.keys(settings.allies).forEach(function (id) {
          const d = settings.allies[id];
          const remove = ["soldier", "hero"].indexOf(id) >= 0 ? "" : '<button data-action="remove" data-group="allies" data-id="' + esc(id) + '" class="danger gp-remove">Xóa</button>';
          html += card(d.name || id, "Mã: " + id, field("allies." + id + ".name", "Tên đơn vị", d.name, "text") +
            field("allies." + id + ".enabled", "Cho phép mua trong trận", d.enabled !== false, "boolean") +
            field("allies." + id + ".type", "Loại đơn vị", d.type || "soldier", "select", [{ value: "soldier", label: "Quân lính" }, { value: "hero", label: "Anh hùng" }]) +
            field("allies." + id + ".cost", "Chi phí chiêu mộ", d.cost, "number") +
            field("allies." + id + ".hp", "Máu", d.hp, "number") +
            field("allies." + id + ".damage", "Sát thương", d.damage, "number") +
            field("allies." + id + ".range", "Tầm đánh", d.range, "number", { step: "0.1" }) +
            field("allies." + id + ".speed", "Tốc độ", d.speed, "number", { step: "0.1" }) +
            field("allies." + id + ".cooldown", "Nhịp đánh (giây)", d.cooldown, "number", { step: "0.1", min: "0.1" }) +
            field("allies." + id + ".color", "Màu đơn vị", d.color || "#58b5ff", "color"), remove);
        });
        html += "</div><div class=\"gp-note\">Lính và anh hùng xuất hiện tại căn cứ, tự tìm quái ở gần để tấn công. Đơn vị mất máu sẽ bị hạ và cần chiêu mộ lại.</div>";
      }
      panel.innerHTML = html;
      const paintSelect = $("#gp-paint-type", panel);
      if (paintSelect) {
        paintSelect.innerHTML = Object.keys(settings.terrains).map(function (id) {
          return '<option value="' + esc(id) + '">' + esc(settings.terrains[id].name || id) + '</option>';
        }).join("");
        paintSelect.value = settings.terrains[paintType] ? paintType : "grass";
        paintType = paintSelect.value;
      }
    }
    function patchLevelEditor() {
      const editor = window.__TD_LEVEL_EDITOR__;
      if (!editor || editor.__gameplayPatched) return;
      editor.__gameplayPatched = true;
      editor.drawWaves = function () {
        const host = $("#waves", this.root);
        if (!host) return;
        const options = function (type) {
          return Object.keys(settings.enemies).map(function (id) {
            return '<option value="' + esc(id) + '"' + (id === type ? " selected" : "") + ">" + esc(settings.enemies[id].name || id) + "</option>";
          }).join("");
        };
        host.innerHTML = this.level.waves.map(function (wave, waveIndex) {
          return '<div class="wave"><b>Wave ' + (waveIndex + 1) + '</b> <button data-a="rmw" data-w="' + waveIndex + '">Xóa wave</button>' +
            wave.map(function (group, groupIndex) {
              return '<div class="grp"><select data-w="' + waveIndex + '" data-g="' + groupIndex + '" data-f="type">' + options(group.type) + '</select>' +
                ' Số lượng <input type="number" min="1" data-w="' + waveIndex + '" data-g="' + groupIndex + '" data-f="count" value="' + esc(group.count) + '">' +
                ' Giãn cách (giây) <input type="number" min="0.1" step="0.1" data-w="' + waveIndex + '" data-g="' + groupIndex + '" data-f="gap" value="' + esc(group.gap) + '">' +
                '<button data-a="rmg" data-w="' + waveIndex + '" data-g="' + groupIndex + '">Xóa nhóm</button></div>';
            }).join("") + '<button data-a="addg" data-w="' + waveIndex + '">＋ Thêm nhóm quái</button></div>';
        }).join("");
      };
      editor.save = async function () {
        const level = this.level;
        const errors = [];
        if (!level.name || !level.name.trim()) errors.push("Chưa đặt tên màn.");
        if (!(level.cols >= 6 && level.cols <= 20 && level.rows >= 6 && level.rows <= 20)) errors.push("Kích thước phải từ 6 đến 20.");
        if (!(level.startGold >= 0) || !(level.startLives >= 1)) errors.push("Vàng phải >= 0 và mạng phải >= 1.");
        if (!level.path || level.path.length < 2) errors.push("Đường đi cần ít nhất 2 điểm.");
        (level.path || []).forEach(function (point, index) {
          if (point[0] < 0 || point[1] < 0 || point[0] >= level.cols || point[1] >= level.rows) errors.push("Có điểm đường đi nằm ngoài bản đồ.");
          if (index > 0) {
            const previous = level.path[index - 1];
            if (previous[0] !== point[0] && previous[1] !== point[1]) errors.push("Đường đi chỉ được có đoạn ngang/dọc.");
          }
        });
        if (!level.waves || !level.waves.length) errors.push("Cần ít nhất 1 wave.");
        (level.waves || []).forEach(function (wave, waveIndex) {
          if (!wave.length) errors.push("Wave " + (waveIndex + 1) + " chưa có nhóm quái.");
          wave.forEach(function (group) {
            if (!settings.enemies[group.type] || settings.enemies[group.type].enabled === false || !(group.count >= 1) || !(group.gap > 0)) {
              errors.push("Wave " + (waveIndex + 1) + ": nhóm quái không hợp lệ hoặc đã bị tắt.");
            }
          });
        });
        const message = $("#msg", this.root);
        if (errors.length) {
          message.className = "errs";
          message.textContent = errors.join(" ");
          return false;
        }
        await this.store.saveLevel(level);
        this.levels = await this.store.listLevels();
        this.render();
        const result = $("#msg", this.root);
        result.className = "ok";
        result.textContent = "Đã lưu.";
        return true;
      };
      editor.render();
    }
    patchLevelEditor();
    renderPanel();

    const oldExport = document.getElementById("export");
    if (oldExport) oldExport.onclick = exportPublished;
    const oldImport = document.getElementById("import");
    if (oldImport) oldImport.title = "Nhập JSON hoặc published.js đã xuất từ trang admin";

    document.getElementById("gp-status").textContent = "Đã tải cấu hình. Hãy chỉnh sửa rồi bấm Lưu cấu hình.";
    document.getElementById("gp-status").className = "gp-status";
    const oldTabButtons = nav.querySelectorAll("button[data-tab]");
    oldTabButtons.forEach(function (button) {
      if (button.dataset.tab !== "gameplay") {
        button.addEventListener("click", function () { root.hidden = true; }, true);
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
