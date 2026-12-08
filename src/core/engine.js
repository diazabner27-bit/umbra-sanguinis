/**
 * Core Game Engine — Fixed-timestep loop, responsive DPR canvas scaling,
 * combat, enemies, boss encounters, pickups, shop, and 3-Act progression.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  if (global.CanvasRenderingContext2D && !global.CanvasRenderingContext2D.prototype.roundRect) {
    global.CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const radius = Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
      this.beginPath();
      this.moveTo(x + radius, y);
      this.arcTo(x + w, y, x + w, y + h, radius);
      this.arcTo(x + w, y + h, x, y + h, radius);
      this.arcTo(x, y + h, x, y, radius);
      this.arcTo(x, y, x + w, y, radius);
      this.closePath();
      return this;
    };
  }

  class GameEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });

      this.saveData = Umbra.storage.load();
      this.gameState = Umbra.CONFIG.GAME_STATES.TITLE;
      this.showDebug = false;

      // Subsystems
      this.input = new Umbra.InputManager();
      this.particles = new Umbra.ParticleSystem(380);
      this.combat = new Umbra.CombatSystem(this.particles);
      this.pickups = new Umbra.PickupManager(this.particles);
      this.stage = new Umbra.Stage(this.particles, 1);
      this.enemies = this.stage.createEnemiesForAct();
      this.player = new Umbra.Player(this.stage.spawnPoint.x, this.stage.spawnPoint.y, this.particles);
      this.camera = new Umbra.Camera(1280, Umbra.CONFIG.BASE_HEIGHT);

      this.camera.setBounds(this.stage.width, this.stage.height);
      this.camera.snapTo(this.player);

      // UI Subsystems
      this.hud = new Umbra.HUD();
      this.hud.setStageName(this.stage.name);
      this.touchUI = new Umbra.TouchControlsUI(this.input);
      if (this.saveData.settings.showTouchControls !== null) {
        this.touchUI.setVisible(this.saveData.settings.showTouchControls);
      }

      Umbra.audio.setMuted(Boolean(this.saveData.settings.audioMuted));

      this.shopUI = new Umbra.ShopUI(this);
      this.menu = new Umbra.PauseMenu({
        onStart: () => this.startGame(),
        onResume: () => this.resumeGame(),
        onRespawn: () => this.respawnPlayer(),
        onToggleTouch: () => this.toggleTouchControls()
      });

      this._bindHudButtons();
      this._bindOutcomeScreens();

      this.viewW = 1280;
      this.viewH = Umbra.CONFIG.BASE_HEIGHT;
      this.scale = 1;

      this._lastTime = 0;
      this._accumulator = 0;
      this._fps = 60;
      this._fpsTimer = 0;
      this._frameCount = 0;
      this._rafId = null;

      this._handleResize();
      global.addEventListener('resize', () => this._handleResize());
    }

    _bindOutcomeScreens() {
      this.gameoverScreen = document.getElementById('gameover-screen');
      this.gameoverReason = document.getElementById('gameover-reason');
      this.gameoverStats = document.getElementById('gameover-stats');
      this.btnRetryAct = document.getElementById('btn-retry-act');
      this.btnGameoverTitle = document.getElementById('btn-gameover-title');

      this.victoryScreen = document.getElementById('victory-screen');
      this.victoryOverline = document.getElementById('victory-overline');
      this.victoryHeading = document.getElementById('victory-heading');
      this.victoryMessage = document.getElementById('victory-message');
      this.victoryStats = document.getElementById('victory-stats');
      this.btnNextAct = document.getElementById('btn-next-act');
      this.btnVictoryReplay = document.getElementById('btn-victory-replay');

      if (this.btnRetryAct) {
        this.btnRetryAct.addEventListener('click', () => {
          this.gameoverScreen.classList.add('hidden');
          this.loadAct(this.stage.act);
          this.gameState = Umbra.CONFIG.GAME_STATES.PLAYING;
        });
      }
      if (this.btnGameoverTitle) {
        this.btnGameoverTitle.addEventListener('click', () => {
          this.gameoverScreen.classList.add('hidden');
          this.loadAct(1);
          this.gameState = Umbra.CONFIG.GAME_STATES.TITLE;
          this.hud.setVisible(false);
          this.menu.showTitle(true);
        });
      }
      if (this.btnNextAct) {
        this.btnNextAct.addEventListener('click', () => {
          this.victoryScreen.classList.add('hidden');
          if (this.stage.act < 3) {
            this.loadAct(this.stage.act + 1);
            this.gameState = Umbra.CONFIG.GAME_STATES.PLAYING;
          } else {
            this.loadAct(1);
            this.gameState = Umbra.CONFIG.GAME_STATES.TITLE;
            this.hud.setVisible(false);
            this.menu.showTitle(true);
          }
        });
      }
      if (this.btnVictoryReplay) {
        this.btnVictoryReplay.addEventListener('click', () => {
          this.victoryScreen.classList.add('hidden');
          this.loadAct(1);
          this.gameState = Umbra.CONFIG.GAME_STATES.PLAYING;
        });
      }
    }

    triggerGameOver(reason) {
      if (this.gameState === Umbra.CONFIG.GAME_STATES.GAMEOVER) return;
      this.gameState = Umbra.CONFIG.GAME_STATES.GAMEOVER;
      if (this.gameoverReason) this.gameoverReason.textContent = reason;
      if (this.gameoverStats) {
        this.gameoverStats.innerHTML =
          `<span>${this.stage.name}</span><span>Nivel ${this.player.stats.level}</span><span>Cristales: ${this.player.stats.crystals}</span><span>Enemigos: ${this.player.enemiesDefeated}</span>`;
      }
      if (this.gameoverScreen) this.gameoverScreen.classList.remove('hidden');
    }

    triggerVictory() {
      if (this.gameState === Umbra.CONFIG.GAME_STATES.VICTORY) return;
      this.gameState = Umbra.CONFIG.GAME_STATES.VICTORY;
      const isFinal = this.stage.act >= 3;
      if (this.victoryOverline) {
        this.victoryOverline.textContent = isFinal ? 'FIN DEL JUEGO — LEYENDA INMORTAL' : `ACTO ${this.stage.act} COMPLETADO`;
      }
      if (this.victoryHeading) {
        this.victoryHeading.textContent = isFinal ? '¡FELICITACIONES! FIN DEL JUEGO' : '¡FELICITACIONES!';
      }
      if (this.victoryMessage) {
        this.victoryMessage.textContent = isFinal
          ? 'Has derrotado a Primum Mortus, el Dios de la Muerte, y culminado UMBRA SANGUINIS.'
          : this.stage.act === 1
            ? 'Has derrotado a Dalki y protegido las tierras fronterizas. El Dominio de los Vampiros te aguarda.'
            : 'Has vencido a Thanatos. Solo queda el Trono de la Muerte ante ti.';
      }
      if (this.btnNextAct) {
        this.btnNextAct.textContent = isFinal ? 'VOLVER AL MENÚ PRINCIPAL' : `AVANZAR AL ACTO ${this.stage.act + 1}`;
      }
      if (this.victoryStats) {
        this.victoryStats.innerHTML =
          `<span>Nivel ${this.player.stats.level}</span><span>Cristales: ${this.player.stats.crystals}</span><span>Enemigos: ${this.player.enemiesDefeated}</span><span>Alcance: ${this.player.getProjectileRange()}px</span>`;
      }
      if (this.victoryScreen) this.victoryScreen.classList.remove('hidden');
    }

    loadAct(actNumber) {
      this.combat.clear();
      this.pickups.clear();
      this.stage.loadAct(actNumber);
      this.enemies = this.stage.createEnemiesForAct();
      this.player.resetTo(this.stage.spawnPoint.x, this.stage.spawnPoint.y);
      this.camera.setBounds(this.stage.width, this.stage.height);
      this.camera.snapTo(this.player);
      this.hud.setStageName(this.stage.name);
      this._bossVictoryAnnounced = false;
      this._victoryDelayTimer = 0;
      this.combat.addFloatingText(this.player.getCenterX(), this.player.y - 40, this.stage.name, '#fbbf24', 18, 1.8);
    }

    _bindHudButtons() {
      this.btnSwitchWeapon = document.getElementById('btn-switch-weapon');
      this.btnShop = document.getElementById('btn-open-shop');
      this.btnTouch = document.getElementById('btn-toggle-touch');
      this.btnAudio = document.getElementById('btn-toggle-audio');
      this.btnDebug = document.getElementById('btn-toggle-debug');
      this.btnPause = document.getElementById('btn-pause');

      if (this.btnSwitchWeapon) {
        this.btnSwitchWeapon.addEventListener('click', () => {
          if (this.gameState === Umbra.CONFIG.GAME_STATES.PLAYING) {
            this.player.cycleWeapon(this.combat);
          }
        });
      }
      if (this.btnShop) {
        this.btnShop.addEventListener('click', () => {
          if (this.gameState !== Umbra.CONFIG.GAME_STATES.TITLE) {
            this.shopUI.toggle();
          }
        });
      }
      if (this.btnTouch) {
        this.btnTouch.classList.toggle('active', this.touchUI.enabled);
        this.btnTouch.addEventListener('click', () => this.toggleTouchControls());
      }
      if (this.btnAudio) {
        this._syncAudioIcon();
        this.btnAudio.addEventListener('click', () => {
          Umbra.audio.unlock();
          const muted = Umbra.audio.toggleMute();
          this.saveData.settings.audioMuted = muted;
          Umbra.storage.save(this.saveData);
          this._syncAudioIcon();
        });
      }
      if (this.btnDebug) {
        this.btnDebug.addEventListener('click', () => this.toggleDebug());
      }
      if (this.btnPause) {
        this.btnPause.addEventListener('click', () => this.togglePause());
      }
    }

    _syncAudioIcon() {
      if (!this.btnAudio) return;
      this.btnAudio.innerHTML = Umbra.audio.muted ? '<span>🔇</span>' : '<span>🔊</span>';
    }

    _handleResize() {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const cssW = Math.max(320, global.innerWidth);
      const cssH = Math.max(240, global.innerHeight);

      this.canvas.width = Math.floor(cssW * dpr);
      this.canvas.height = Math.floor(cssH * dpr);

      this.viewH = Umbra.CONFIG.BASE_HEIGHT;
      this.scale = cssH / this.viewH;
      this.viewW = cssW / this.scale;
      this.dpr = dpr;

      this.camera.setViewport(this.viewW, this.viewH);
    }

    start() {
      this._lastTime = performance.now();
      const loop = (now) => {
        this._tick(now);
        this._rafId = global.requestAnimationFrame(loop);
      };
      this._rafId = global.requestAnimationFrame(loop);
    }

    startGame() {
      Umbra.audio.unlock();
      this.gameState = Umbra.CONFIG.GAME_STATES.PLAYING;
      this.menu.showTitle(false);
      this.menu.showPause(false);
      this.hud.setVisible(true);
      this.camera.snapTo(this.player);
    }

    pauseGame() {
      if (this.gameState !== Umbra.CONFIG.GAME_STATES.PLAYING) return;
      this.gameState = Umbra.CONFIG.GAME_STATES.PAUSED;
      this.menu.showPause(true);
    }

    resumeGame() {
      if (this.gameState === Umbra.CONFIG.GAME_STATES.TITLE) {
        this.menu.showPause(false);
        return;
      }
      Umbra.audio.unlock();
      this.gameState = Umbra.CONFIG.GAME_STATES.PLAYING;
      this.menu.showPause(false);
    }

    togglePause() {
      if (this.shopUI && this.shopUI.isOpen()) {
        this.shopUI.close();
        return;
      }
      if (this.gameState === Umbra.CONFIG.GAME_STATES.PLAYING) {
        this.pauseGame();
      } else if (this.gameState === Umbra.CONFIG.GAME_STATES.PAUSED) {
        this.resumeGame();
      }
    }

    respawnPlayer() {
      this.player.resetTo(this.stage.spawnPoint.x, this.stage.spawnPoint.y);
      this.camera.snapTo(this.player);
      this.resumeGame();
    }

    toggleTouchControls() {
      const enabled = this.touchUI.toggle();
      this.saveData.settings.showTouchControls = enabled;
      Umbra.storage.save(this.saveData);
      if (this.btnTouch) {
        this.btnTouch.classList.toggle('active', enabled);
      }
    }

    toggleDebug() {
      this.showDebug = !this.showDebug;
      if (this.btnDebug) {
        this.btnDebug.classList.toggle('active', this.showDebug);
      }
    }

    _tick(now) {
      const rawDt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      const frameDt = Math.min(Umbra.CONFIG.MAX_FRAME_DT, Math.max(0, rawDt));

      this._frameCount++;
      this._fpsTimer += frameDt;
      if (this._fpsTimer >= 0.4) {
        this._fps = this._frameCount / this._fpsTimer;
        this._frameCount = 0;
        this._fpsTimer = 0;
      }

      const fixedDt = Umbra.CONFIG.FIXED_DT;
      this._accumulator += frameDt;

      while (this._accumulator >= fixedDt) {
        this.input.update();

        if (this.input.wasPressed('pause')) {
          this.togglePause();
        }
        if (this.input.wasPressed('shop') && this.gameState !== Umbra.CONFIG.GAME_STATES.TITLE) {
          this.shopUI.toggle();
        }
        if (this.input.wasPressed('debug')) {
          this.toggleDebug();
        }

        if (this.gameState === Umbra.CONFIG.GAME_STATES.PLAYING) {
          this.stage.update(fixedDt);
          this.player.update(fixedDt, this.input, this.stage, this.enemies, this.combat, this.pickups);

          for (let i = 0; i < this.enemies.length; i++) {
            this.enemies[i].update(fixedDt, this.stage, this.player, this.combat);
          }

          this.combat.update(fixedDt, this.stage, this.player, this.enemies, this.pickups);
          this.pickups.update(fixedDt, this.stage, this.player, this.combat);
          this.particles.update(fixedDt);
          this.camera.update(fixedDt, this.player);

          // Check Game Over (Abyss fall or Lethal damage)
          if (this.player.fellInAbyss) {
            this.triggerGameOver('Caíste al abismo sin fondo.');
            break;
          }
          if (this.player.dead) {
            this.triggerGameOver(this.player.deathReason || 'Has sufrido un daño fatal.');
            break;
          }

          // Check Boss Defeated -> announce and trigger Victory on Portal or after 3.2s
          if (this.stage.boss && !this.stage.boss.alive) {
            if (!this._bossVictoryAnnounced) {
              this._bossVictoryAnnounced = true;
              this._victoryDelayTimer = 3.2;
              this.combat.addFloatingText(
                this.player.getCenterX(),
                this.player.y - 48,
                '¡JEFE DERROTADO! CRUZA EL PORTAL →',
                '#fde047',
                18,
                2.8
              );
            } else {
              this._victoryDelayTimer -= fixedDt;
              const portalX = this.stage.width - 140;
              if (Math.abs(this.player.getCenterX() - portalX) < 58 || this._victoryDelayTimer <= 0) {
                this.triggerVictory();
                break;
              }
            }
          }
        } else if (this.gameState === Umbra.CONFIG.GAME_STATES.TITLE) {
          this.stage.update(fixedDt * 0.6);
          this.particles.update(fixedDt);
          this.player.animTime += fixedDt;
          this.player.renderer.updateCape(this.player, fixedDt);
        }

        this._accumulator -= fixedDt;
      }

      this._render();

      if (this.gameState !== Umbra.CONFIG.GAME_STATES.TITLE) {
        this.hud.update(this.player, this._fps, this.input, this.showDebug, this.stage.boss);
      }
    }

    _render() {
      const ctx = this.ctx;
      const totalScale = this.scale * this.dpr;
      const camX = this.camera.getRenderX();
      const camY = this.camera.getRenderY();

      ctx.save();
      ctx.setTransform(totalScale, 0, 0, totalScale, 0, 0);

      this.stage.renderBackground(ctx, camX, camY, this.viewW, this.viewH);
      this.stage.renderWorld(ctx, camX, camY, this.viewW, this.viewH);

      // Render Pickups & Enemies
      this.pickups.render(ctx, camX, camY);
      for (let i = 0; i < this.enemies.length; i++) {
        this.enemies[i].render(ctx, camX, camY);
      }

      // Render Protagonist & Mount/Summon
      this.player.render(ctx, camX, camY, this.showDebug);

      // Render Projectiles, Blood Bursts, Shadow Domes & Portals
      this.combat.render(ctx, camX, camY);

      this.particles.render(ctx, camX, camY);
      this.stage.renderForegroundAtmosphere(ctx, camX, camY, this.viewW, this.viewH);

      ctx.restore();
    }
  }

  Umbra.GameEngine = GameEngine;
})(window);
