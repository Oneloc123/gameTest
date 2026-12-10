(function () {
  "use strict";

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
    const out = clone(base);
    Object.keys(override).forEach(function (key) {
      const value = override[key];
      if (value && typeof value === "object" && !Array.isArray(value) && out[key] && typeof out[key] === "object" && !Array.isArray(out[key])) {
        out[key] = merge(out[key], value);
      } else {
        out[key] = clone(value);
      }
    });
    return out;
  }
  function readSettings() {
    let local = {};
    try { local = JSON.parse(localStorage.getItem("td_game_settings") || "{}"); } catch (_) {}
    return merge(merge(DEFAULTS, window.PUBLISHED_DATA && window.PUBLISHED_DATA.settings), local);
  }
  function colorHex(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(value || "")) ? value : fallback;
  }
  function colorToNumber(value) { return parseInt(colorHex(value, "#ffffff").slice(1), 16); }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function alive(list) { return list.filter(function (item) { return item && !item.dead; }); }

  function prototypeMesh(game) {
    if (game.towers && game.towers.length && game.towers[0].mesh) return game.towers[0].mesh;
    if (game.enemies && game.enemies.length && game.enemies[0].mesh) return game.enemies[0].mesh;
    const children = game.view.scene.children || [];
    for (let i = 0; i < children.length; i++) {
      const item = children[i];
      if (item && item.isMesh && item.position && item.position.y < -0.1 && item.material && item.material.color) return item;
    }
    for (let j = 0; j < children.length; j++) {
      if (children[j] && children[j].isMesh && children[j].material && children[j].material.color) return children[j];
    }
    return null;
  }
  function makeMesh(game, color, kind, size) {
    const proto = prototypeMesh(game);
    if (!proto) return null;
    const mesh = proto.clone();
    if (Array.isArray(proto.material)) mesh.material = proto.material.map(function (m) { return m.clone(); });
    else mesh.material = proto.material.clone();
    const tint = colorToNumber(color);
    if (Array.isArray(mesh.material)) mesh.material.forEach(function (m) { if (m.color) m.color.setHex(tint); });
    else if (mesh.material.color) mesh.material.color.setHex(tint);
    if (kind === "tower") {
      mesh.scale.set(0.42, 4.8, 0.42);
      mesh.castShadow = true;
    } else {
      const unitSize = clamp(Number(size) || 0.6, 0.25, 1.3);
      mesh.scale.set(0.24 + unitSize * 0.05, 1.15 + unitSize * 1.7, 0.24 + unitSize * 0.05);
      mesh.castShadow = true;
    }
    return mesh;
  }
  function addTerrainDecoration(game, c, r, type) {
    const center = game.grid.toWorld(c, r);
    const addPiece = function (color, scale, x, y, z) {
      const mesh = makeMesh(game, color, "terrain", 1);
      if (!mesh) return;
      mesh.scale.set(scale[0], scale[1], scale[2]);
      mesh.position.set(center.x + x, y, center.z + z);
      mesh.castShadow = true;
      game.view.add(mesh);
    };
    if (type === "forest") {
      addPiece("#5b412c", [0.09, 1.45, 0.09], -0.36, 0.28, -0.24);
      addPiece("#2c7948", [0.25, 2.35, 0.25], -0.36, 0.53, -0.24);
      addPiece("#704c31", [0.08, 1.15, 0.08], 0.34, 0.23, 0.28);
      addPiece("#367f48", [0.22, 2.0, 0.22], 0.34, 0.45, 0.28);
    } else if (type === "mountain") {
      addPiece("#697582", [0.38, 2.7, 0.38], -0.2, 0.48, 0.1);
      addPiece("#939da7", [0.24, 1.9, 0.24], 0.42, 0.34, -0.32);
      addPiece("#4f5b68", [0.18, 1.25, 0.18], -0.48, 0.26, 0.38);
    }
  }

  function terrainFor(game, pos, settings) {
    let cell = [0, 0];
    try { cell = game.grid.toCell(pos); } catch (_) {}
    const key = game.grid.key(cell[0], cell[1]);
    const onPath = game.grid.pathCells && game.grid.pathCells.has(key);
    const id = (game.level.terrain && game.level.terrain[key]) || (onPath ? "road" : settings.rules.defaultTerrain || "grass");
    return settings.terrains[id] || settings.terrains.grass || { speedMultiplier: 1, damagePerSecond: 0, buildable: true, color: "#538f50" };
  }
  function chooseTower(game, settings, pos, maxRange, includeFriendly) {
    let best = null, bestDistance = Infinity;
    alive(game.towers || []).forEach(function (tower) {
      if (!includeFriendly && tower.isFriendlyUnit) return;
      const distance = tower.pos && tower.pos.distanceTo ? tower.pos.distanceTo(pos) : Infinity;
      if (distance <= maxRange && distance < bestDistance) { best = tower; bestDistance = distance; }
    });
    return best;
  }
  function basePosition(game) {
    const points = game.grid.waypoints || [];
    return points.length ? points[points.length - 1].clone() : game.grid.toWorld(0, 0);
  }

  function makeCommandCenter(game, level, settings) {
    const config = level.commandCenter || {};
    const enabled = config.enabled == null ? settings.rules.commandCenterEnabled !== false : config.enabled !== false;
    if (!enabled) return null;
    const pos = basePosition(game);
    const maxHp = Math.max(1, Number(config.hp) || Number(settings.rules.commandCenterHp) || 500);
    const base = makeMesh(game, "#d4ad58", "terrain", 1);
    const crown = makeMesh(game, "#72c8ff", "terrain", 1);
    if (base) {
      base.scale.set(0.56, 3, 0.56);
      base.position.set(pos.x, 0.38, pos.z);
      game.view.add(base);
    }
    if (crown) {
      crown.scale.set(0.24, 1.4, 0.24);
      crown.position.set(pos.x, 0.95, pos.z);
      game.view.add(crown);
    }
    const center = {
      id: "command-center", name: "Công trình chỉ huy", pos: pos,
      mesh: base, parts: [base, crown].filter(Boolean), isCommandCenter: true,
      dead: false, hp: maxHp, maxHp: maxHp,
      takeDamage: function (amount) {
        if (this.dead || game.state !== "playing") return;
        this.hp = Math.max(0, this.hp - Math.max(0, Number(amount) || 0));
        if (this.hp <= 0) {
          this.dead = true;
          this.parts.forEach(function (part) { game.view.remove(part); });
          game.bus.emit("commandCenterDestroyed");
          game.end("over");
        }
      },
      dispose: function () { this.parts.forEach(function (part) { game.view.remove(part); }); }
    };
    return center;
  }
  function removeOccupied(game, tower) {
    if (!tower || !tower.cell) return;
    game.grid.occupied.delete(game.grid.key(tower.cell[0], tower.cell[1]));
  }

  function makeProjectile(game, from, target, rawDef) {
    const def = clone(rawDef);
    const pos = from.clone();
    const aim = target.pos.clone();
    const mesh = makeMesh(game, def.color, "projectile", 0.2);
    if (mesh) {
      mesh.scale.set(0.12, 0.12, 0.12);
      mesh.position.copy(pos);
      game.view.add(mesh);
    }
    return {
      pos: pos, aim: aim, target: target, def: def, mesh: mesh, dead: false,
      update: function (dt) {
        if (!this.target.dead) this.aim.copy(this.target.pos);
        const dx = this.aim.x - this.pos.x;
        const dy = this.aim.y - this.pos.y;
        const dz = this.aim.z - this.pos.z;
        const distance = Math.hypot(dx, dy, dz);
        const step = Math.max(0.1, Number(this.def.projSpeed) || 12) * dt;
        if (distance <= step || distance < 0.001) {
          this.hit();
          return;
        }
        this.pos.x += dx / distance * step;
        this.pos.y += dy / distance * step;
        this.pos.z += dz / distance * step;
        if (this.mesh) this.mesh.position.copy(this.pos);
      },
      hit: function () {
        this.dead = true;
        if (this.target.dead) return;
        const damage = Math.max(0, Number(this.def.damage) || 0);
        if (Number(this.def.splash) > 0) {
          alive(game.enemies).forEach(function (enemy) {
            if (enemy.pos.distanceTo(this.aim) <= Number(this.def.splash)) enemy.damage(damage);
          }, this);
        } else this.target.damage(damage);
      },
      dispose: function () { if (this.mesh) game.view.remove(this.mesh); }
    };
  }

  function makeTower(game, id, def, cell, settings) {
    const pos = game.grid.toWorld(cell[0], cell[1]);
    const mesh = makeMesh(game, def.color, "tower", 1);
    if (mesh) {
      mesh.position.copy(pos);
      mesh.position.y = 0.95;
      game.view.add(mesh);
    }
    const tower = {
      id: id, def: clone(def), cell: cell.slice(), pos: pos, mesh: mesh, dead: false,
      isFriendlyUnit: false, maxHp: Math.max(1, Number(def.hp) || settings.rules.towerHp || 100),
      hp: Math.max(1, Number(def.hp) || settings.rules.towerHp || 100), cd: 0,
      takeDamage: function (amount) {
        if (this.dead) return;
        this.hp -= Math.max(0, Number(amount) || 0);
        if (this.hp <= 0) { this.dead = true; removeOccupied(game, this); }
      },
      update: function (dt) {
        if (this.dead) return;
        this.cd -= dt;
        let target = null, score = -Infinity;
        alive(game.enemies).forEach(function (enemy) {
          const distance = enemy.pos.distanceTo(this.pos);
          if (distance > this.def.range) return;
          let value = enemy.progress || 0;
          if (this.def.targeting === "nearest") value = -distance;
          else if (this.def.targeting === "weakest") value = -(enemy.hp || 0);
          if (!target || value > score) { target = enemy; score = value; }
        }, this);
        if (target && this.mesh) this.mesh.rotation.y = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
        if (target && this.cd <= 0) {
          this.cd = Math.max(0.05, Number(this.def.cooldown) || 0.6);
          const muzzle = this.pos.clone();
          muzzle.y = 1.3;
          game.projectiles.push(makeProjectile(game, muzzle, target, this.def));
        }
      },
      dispose: function () {
        if (mesh) game.view.remove(mesh);
        removeOccupied(game, this);
      }
    };
    return tower;
  }

  function makeEnemy(game, id, rawDef, settings) {
    const def = clone(rawDef);
    const path = game.grid.waypoints || [];
    const start = path.length ? path[0].clone() : game.grid.toWorld(0, 0);
    const enemy = {
      id: id, def: def, pos: start, next: 1, dead: false,
      maxHp: Math.max(1, Number(def.hp) || 1), hp: Math.max(1, Number(def.hp) || 1),
      mesh: makeMesh(game, def.color, "enemy", def.size), attackCd: 0, wanderTarget: null,
      progress: 0,
      damage: function (amount) {
        if (this.dead) return;
        this.hp -= Math.max(0, Number(amount) || 0);
        if (this.hp <= 0) {
          this.dead = true;
          game.addGold(Math.round((Number(this.def.reward) || 0) * (Number(settings.rules.goldMultiplier) || 1)));
        }
      },
      dispose: function () { if (this.mesh) game.view.remove(this.mesh); },
      update: function (dt) {
        if (this.dead) return;
        const terrain = terrainFor(game, this.pos, settings);
        const terrainDamage = Math.max(0, Number(terrain.damagePerSecond) || 0) * dt;
        if (terrainDamage) {
          this.hp -= terrainDamage;
          if (this.hp <= 0) { this.damage(0); return; }
        }
        this.attackCd = Math.max(0, this.attackCd - dt);
        const commandCenter = game.commandCenter;
        const commandRange = Math.max(0.2, Number(this.def.attackRange) || 1.4);
        if (commandCenter && !commandCenter.dead && this.pos.distanceTo(commandCenter.pos) <= commandRange) {
          if (this.attackCd <= 0) {
            commandCenter.takeDamage(Math.max(1, Number(this.def.towerDamage) || 8));
            this.attackCd = Math.max(0.1, Number(this.def.attackCooldown) || 1.2);
          }
          if (this.mesh) {
            this.mesh.position.copy(this.pos);
            this.mesh.position.y = Math.max(0.25, Number(this.def.size) || 0.6);
          }
          return;
        }
        const behavior = this.def.behavior || "path";
        const canAttack = !!this.def.canAttackTowers;
        const towers = alive(game.towers).filter(function (t) { return !t.isFriendlyUnit; });
        let targetTower = null;
        if (canAttack && towers.length && (behavior === "hunter" || behavior === "free")) {
          let nearest = null, distance = Infinity;
          towers.forEach(function (tower) {
            const d = tower.pos.distanceTo(this.pos);
            if (d < distance) { distance = d; nearest = tower; }
          }, this);
          const seekRange = behavior === "hunter" ? Infinity : Math.max(0, Number(settings.rules.towerAggroRange) || 9);
          if (nearest && distance <= seekRange) targetTower = nearest;
        }
        if (behavior === "path") {
          const nearby = canAttack ? chooseTower(game, settings, this.pos, Math.max(0.1, Number(this.def.attackRange) || 1.4), false) : null;
          if (nearby && this.attackCd <= 0) {
            nearby.takeDamage(Number(this.def.towerDamage) || 0);
            this.attackCd = Math.max(0.1, Number(this.def.attackCooldown) || 1.2);
          } else {
            const point = path[this.next];
            if (!point) { this.dead = true; game.loseLife(); return; }
            const dx = point.x - this.pos.x, dz = point.z - this.pos.z, distance = Math.hypot(dx, dz);
            const step = Math.max(0, Number(this.def.speed) || 0) * (Number(settings.rules.enemySpeedMultiplier) || 1) * (Number(terrain.speedMultiplier) || 1) * dt;
            if (distance <= step || distance < 0.001) {
              this.pos.x = point.x; this.pos.z = point.z; this.next++;
              if (this.next >= path.length) {
                if (game.commandCenter && !game.commandCenter.dead) this.next = Math.max(0, path.length - 1);
                else { this.dead = true; game.loseLife(); return; }
              }
            } else { this.pos.x += dx / distance * step; this.pos.z += dz / distance * step; }
          }
          this.progress = this.next + (path.length ? this.pos.distanceTo(path[Math.min(this.next, path.length - 1)]) / 1000 : 0);
        } else {
          const target = targetTower ? targetTower.pos : basePosition(game);
          const dx = target.x - this.pos.x, dz = target.z - this.pos.z, distance = Math.hypot(dx, dz);
          const attackRange = Math.max(0.2, Number(this.def.attackRange) || 1.4);
          const step = Math.max(0, Number(this.def.speed) || 0) * (Number(settings.rules.enemySpeedMultiplier) || 1) * (Number(terrain.speedMultiplier) || 1) * dt;
          if (targetTower && distance <= attackRange) {
            if (this.attackCd <= 0) {
              targetTower.takeDamage(Number(this.def.towerDamage) || 0);
              this.attackCd = Math.max(0.1, Number(this.def.attackCooldown) || 1.2);
            }
          } else if (distance <= step || distance < 0.001) {
            this.pos.x = target.x; this.pos.z = target.z;
            if (!targetTower) { this.dead = true; game.loseLife(); return; }
          } else {
            this.pos.x += dx / distance * step; this.pos.z += dz / distance * step;
          }
          this.progress = 1 - this.pos.distanceTo(basePosition(game)) / 1000;
        }
        if (this.mesh) {
          this.mesh.position.copy(this.pos);
          this.mesh.position.y = Math.max(0.25, Number(this.def.size) || 0.6);
        }
      }
    };
    if (enemy.mesh) {
      enemy.mesh.position.copy(start);
      enemy.mesh.position.y = Math.max(0.25, Number(def.size) || 0.6);
      game.view.add(enemy.mesh);
    }
    return enemy;
  }

  function makeAlly(game, id, def, settings) {
    const points = game.grid.waypoints || [];
    const pos = points.length ? points[points.length - 1].clone() : game.grid.toWorld(0, 0);
    const mesh = makeMesh(game, def.color, "ally", def.type === "hero" ? 0.9 : 0.55);
    const ally = {
      id: id, name: def.name, def: clone(def), pos: pos, mesh: mesh, dead: false,
      isFriendlyUnit: true, maxHp: Math.max(1, Number(def.hp) || 1), hp: Math.max(1, Number(def.hp) || 1), cd: 0,
      takeDamage: function (amount) {
        this.hp -= Math.max(0, Number(amount) || 0);
        if (this.hp <= 0) this.dead = true;
      },
      update: function (dt) {
        if (this.dead) return;
        this.cd = Math.max(0, this.cd - dt);
        let target = null, distance = Infinity;
        alive(game.enemies).forEach(function (enemy) {
          const d = enemy.pos.distanceTo(this.pos);
          if (d < distance && d < 14) { target = enemy; distance = d; }
        }, this);
        if (target && distance <= Math.max(0.2, Number(this.def.range) || 1.5)) {
          if (this.cd <= 0) {
            target.damage(Math.max(0, Number(this.def.damage) || 0));
            this.cd = Math.max(0.1, Number(this.def.cooldown) || 0.8);
          }
        } else if (target && distance > 0.001) {
          const dx = target.pos.x - this.pos.x, dz = target.pos.z - this.pos.z;
          const step = Math.max(0, Number(this.def.speed) || 3) * dt;
          this.pos.x += dx / distance * Math.min(step, distance);
          this.pos.z += dz / distance * Math.min(step, distance);
        }
        if (this.mesh) {
          this.mesh.position.copy(this.pos);
          this.mesh.position.y = this.def.type === "hero" ? 0.95 : 0.62;
          if (target) this.mesh.rotation.y = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
        }
      },
      dispose: function () { if (this.mesh) game.view.remove(this.mesh); }
    };
    if (mesh) { mesh.position.copy(pos); mesh.position.y = def.type === "hero" ? 0.95 : 0.62; game.view.add(mesh); }
    return ally;
  }

  function installGame(game) {
    if (!game || game.__tdEnhanced) return;
    game.__tdEnhanced = true;
    const settings = readSettings();
    game.tdSettings = settings;
    game.commandCenter = makeCommandCenter(game, game.level, settings);
    if (settings.rules.overrideLevelResources) {
      game.gold = Math.max(0, Number(settings.rules.startGold) || 0);
      game.lives = Math.max(1, Number(settings.rules.startLives) || 1);
      game.bus.emit("stats");
    }

    if (game.grid) {
      const oldBuildable = game.grid.isBuildable.bind(game.grid);
      game.grid.isBuildable = function (c, r) {
        if (!settings.rules.canBuildOnPath && this.pathCells && this.pathCells.has(this.key(c, r))) return false;
        if (!this.inBounds(c, r) || this.occupied.has(this.key(c, r))) return false;
        const cellKey = this.key(c, r);
        const onPath = this.pathCells && this.pathCells.has(cellKey);
        const terrainId = (game.level.terrain && game.level.terrain[cellKey]) || (onPath ? "road" : settings.rules.defaultTerrain || "grass");
        const terrain = settings.terrains[terrainId] || settings.terrains.grass;
        return terrain ? terrain.buildable !== false : oldBuildable(c, r);
      };
    }

    const wave = (game.systems || []).find(function (system) { return Array.isArray(system.queue) && "wave" in system && typeof system.start === "function"; });
    if (wave) {
      wave.start = function () {
        if (this.active || game.state !== "playing" || this.wave >= game.level.waves.length) return;
        this.wave++;
        this.active = true;
        this.time = 0;
        this.queue = [];
        let at = 0;
        const groups = game.level.waves[this.wave - 1] || [];
        groups.forEach(function (group) {
          for (let i = 0; i < Math.max(0, Number(group.count) || 0); i++) {
            this.queue.push({ at: at, type: group.type });
            at += Math.max(0.05, Number(group.gap) || 0.9);
          }
        }, this);
        game.bus.emit("wave", this.wave);
      };
      wave.update = function (dt) {
        if (!this.active || game.state !== "playing") return;
        this.time += dt;
        while (this.queue.length && this.queue[0].at <= this.time) {
          const item = this.queue.shift();
          const def = settings.enemies[item.type];
          if (def && def.enabled !== false) game.enemies.push(makeEnemy(game, item.type, def, settings));
        }
        if (!this.queue.length && !game.enemies.some(function (enemy) { return !enemy.dead; })) {
          this.active = false;
          game.bus.emit("waveCleared", this.wave);
          if (this.wave >= game.level.waves.length) game.end("won");
        }
      };
    }

    const builder = (game.systems || []).find(function (system) { return typeof system.place === "function" && "selected" in system; });
    if (builder) {
      builder.place = function (event) {
        const cell = game.view.pickCell(event.clientX, event.clientY);
        const def = settings.towers[this.selected];
        if (!cell || game.state !== "playing" || !def || def.enabled === false || !game.grid.isBuildable(cell[0], cell[1]) || game.gold < Number(def.cost || 0)) return;
        const key = game.grid.key(cell[0], cell[1]);
        game.grid.occupied.add(key);
        game.towers.push(makeTower(game, this.selected, def, cell, settings));
        game.addGold(-Math.max(0, Number(def.cost) || 0));
      };
    }

    const bar = document.getElementById("bar");
    if (bar) {
      const existing = {};
      bar.querySelectorAll("[data-id]").forEach(function (button) { existing[button.dataset.id] = button; });
      Object.keys(settings.towers).forEach(function (id) {
        const def = settings.towers[id];
        let button = existing[id];
        if (!button) {
          button = document.createElement("button");
          button.dataset.id = id;
          button.onclick = function () {
            const buildSystem = (game.systems || []).find(function (system) { return "selected" in system; });
            if (buildSystem) buildSystem.selected = id;
            game.bus.emit("select", id);
            bar.querySelectorAll("[data-id]").forEach(function (other) { other.classList.toggle("active", other.dataset.id === id); });
          };
          const go = bar.querySelector(".go");
          bar.insertBefore(button, go || null);
        }
        button.hidden = def.enabled === false;
        button.textContent = def.name + " (" + def.cost + "💰)";
        button.title = "Sát thương: " + def.damage + " · Tầm: " + def.range + " · Máu tháp: " + def.hp;
      });
      bar.querySelectorAll("[data-id]").forEach(function (button) {
        if (!settings.towers[button.dataset.id]) button.hidden = true;
      });
      Object.keys(settings.allies).forEach(function (id) {
        const def = settings.allies[id];
        if (def.enabled === false) return;
        let button = bar.querySelector('[data-ally-id="' + id + '"]');
        if (!button) {
          button = document.createElement("button");
          button.dataset.allyId = id;
          button.className = "td-ally-button";
          button.onclick = function () {
            if (game.state !== "playing" || game.gold < Number(def.cost || 0)) return;
            game.addGold(-Math.max(0, Number(def.cost) || 0));
            game.towers.push(makeAlly(game, id, def, settings));
          };
          const go = bar.querySelector(".go");
          bar.insertBefore(button, go || null);
        }
        button.textContent = (def.type === "hero" ? "★ " : "⚔ ") + def.name + " (" + def.cost + "💰)";
        button.title = "Máu: " + def.hp + " · Sát thương: " + def.damage + " · Tầm: " + def.range;
      });
    }

    const scene = game.view && game.view.scene;
    if (scene) {
      const children = scene.children || [];
      children.forEach(function (item) {
        if (!item || !item.isMesh || !item.position || item.position.y > -0.1 || !item.material || !item.material.color) return;
        const cell = game.grid.toCell(item.position);
        const key = game.grid.key(cell[0], cell[1]);
        const onPath = game.grid.pathCells && game.grid.pathCells.has(key);
        const type = (game.level.terrain && game.level.terrain[key]) || (onPath ? "road" : settings.rules.defaultTerrain || "grass");
        const def = settings.terrains[type] || settings.terrains.grass;
        if (def) item.material.color.set(colorHex(def.color, "#538f50"));
      });
      let forestCount = 0, mountainCount = 0;
      for (let r = 0; r < game.grid.rows; r++) for (let c = 0; c < game.grid.cols; c++) {
        const key = game.grid.key(c, r);
        if (game.grid.pathCells && game.grid.pathCells.has(key)) continue;
        const type = (game.level.terrain && game.level.terrain[key]) || settings.rules.defaultTerrain || "grass";
        if (type === "forest" && forestCount < 70) { addTerrainDecoration(game, c, r, type); forestCount++; }
        else if (type === "mountain" && mountainCount < 55) { addTerrainDecoration(game, c, r, type); mountainCount++; }
      }
    }

    let overlay = document.getElementById("td-health-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "td-health-overlay";
      const hud = document.getElementById("hud");
      (hud || document.body).appendChild(overlay);
    }
    const oldUpdate = game.update.bind(game);
    game.update = function (dt) {
      oldUpdate(dt);
      if (!settings.rules.showHealthBars || !overlay || game.state === "over" || game.state === "won") {
        overlay.innerHTML = "";
        return;
      }
      const units = alive(game.enemies).concat(alive(game.towers), game.commandCenter && !game.commandCenter.dead ? [game.commandCenter] : []);
      const ids = new Set();
      const width = window.innerWidth, height = window.innerHeight;
      let html = "";
      units.forEach(function (unit, index) {
        if (!unit.pos || !unit.maxHp || !unit.pos.clone) return;
        const point = unit.pos.clone();
        point.y += unit.isCommandCenter ? 2.1 : unit.isFriendlyUnit ? 1.2 : unit.cell ? 2.2 : 1.1;
        if (point.project) point.project(game.view.camera);
        if (point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.25 || Math.abs(point.y) > 1.25) return;
        const hp = clamp(unit.hp / unit.maxHp, 0, 1);
        if (!unit.cell && !unit.isFriendlyUnit && !unit.isCommandCenter && hp > 0.995) return;
        const x = (point.x + 1) * width / 2, y = (1 - point.y) * height / 2;
        const id = "h" + index;
        ids.add(id);
        html += '<div class="td-unit-health" id="' + id + '" style="left:' + x + 'px;top:' + y + 'px"><span>' +
          escapeHtml(unit.name || (unit.def && unit.def.name) || "") + '</span><i><b style="width:' + (hp * 100) + '%"></b></i></div>';
      });
      overlay.innerHTML = html;
    };
  }

  function boot() {
    if (window.__TD_GAME__) {
      installGame(window.__TD_GAME__);
      return true;
    }
    return false;
  }
  if (!boot()) {
    let attempts = 0;
    const timer = setInterval(function () {
      attempts++;
      if (boot() || attempts >= 200) clearInterval(timer);
    }, 50);
  }
})();
