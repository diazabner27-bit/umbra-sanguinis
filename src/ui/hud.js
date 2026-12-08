/**
 * Gothic HUD Controller — Updates vitality, blood, shadow, XP/Alcance, crystals,
 * active Boss health bar, and debug telemetry.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class HUD {
    constructor() {
      this.root = document.getElementById('hud');
      this.barHp = document.getElementById('bar-hp');
      this.valHp = document.getElementById('val-hp');
      this.barBlood = document.getElementById('bar-blood');
      this.valBlood = document.getElementById('val-blood');
      this.barShadow = document.getElementById('bar-shadow');
      this.valShadow = document.getElementById('val-shadow');
      this.levelEl = document.getElementById('hud-level');
      this.crystalsEl = document.getElementById('hud-crystals');
      this.stageNameEl = document.getElementById('hud-stage-name');
      this.rangeReadoutEl = document.getElementById('hud-range-readout');

      this.bossBarWrap = document.getElementById('boss-bar-wrap');
      this.bossNameEl = document.getElementById('boss-name');
      this.bossHpFill = document.getElementById('boss-hp-fill');

      this.debugPanel = document.getElementById('debug-panel');
      this.dbgFps = document.getElementById('dbg-fps');
      this.dbgState = document.getElementById('dbg-state');
      this.dbgPos = document.getElementById('dbg-pos');
      this.dbgVel = document.getElementById('dbg-vel');
      this.dbgGround = document.getElementById('dbg-ground');
      this.dbgInput = document.getElementById('dbg-input');
    }

    setVisible(visible) {
      if (!this.root) return;
      this.root.classList.toggle('hidden', !visible);
    }

    setStageName(name) {
      if (this.stageNameEl) this.stageNameEl.textContent = name;
    }

    update(player, fps, input, showDebug, boss) {
      const s = player.stats;
      const hpPct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
      const bloodPct = Math.max(0, Math.min(100, (s.blood / s.maxBlood) * 100));
      const shadowPct = Math.max(0, Math.min(100, (s.shadow / s.maxShadow) * 100));

      this.barHp.style.width = `${hpPct}%`;
      this.valHp.textContent = `${Math.round(s.hp)} / ${s.maxHp}`;
      this.barBlood.style.width = `${bloodPct}%`;
      this.valBlood.textContent = `${Math.round(s.blood)} / ${s.maxBlood}`;
      this.barShadow.style.width = `${shadowPct}%`;
      this.valShadow.textContent = `${Math.round(s.shadow)} / ${s.maxShadow}`;

      this.levelEl.textContent = `NV ${s.level}`;
      this.crystalsEl.textContent = String(s.crystals);

      if (this.rangeReadoutEl) {
        const w = player.getEquippedWeapon();
        this.rangeReadoutEl.textContent =
          `${w.name} • Alcance: ${player.getProjectileRange()}px • XP ${s.xp}/${s.xpToNext}`;
      }

      // Boss Health Bar when within boss arena range
      if (this.bossBarWrap) {
        const showBoss = boss && boss.alive && Math.abs(boss.x - player.x) < 950;
        this.bossBarWrap.classList.toggle('hidden', !showBoss);
        if (showBoss) {
          this.bossNameEl.textContent = boss.name + (boss.rageStacks ? ` (Furia x${boss.rageStacks})` : '');
          this.bossHpFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
        }
      }

      if (this.debugPanel) {
        this.debugPanel.classList.toggle('hidden', !showDebug);
        if (showDebug) {
          this.dbgFps.textContent = String(Math.round(fps));
          this.dbgState.textContent = player.state;
          this.dbgPos.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
          this.dbgVel.textContent = `${Math.round(player.vx)}, ${Math.round(player.vy)}`;
          this.dbgGround.textContent = String(player.grounded);
          this.dbgInput.textContent = `${input.activeDevice} (${input.moveX.toFixed(2)}, ${input.moveY.toFixed(2)})`;
        }
      }
    }
  }

  Umbra.HUD = HUD;
})(window);
