/**
 * Blood Crystal Pickups — Main currency dropped by defeated enemies and bosses.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class PickupManager {
    constructor(particles) {
      this.particles = particles;
      this.items = [];
    }

    clear() {
      this.items.length = 0;
    }

    spawnCrystal(x, y, value = 5) {
      this.items.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 140,
        vy: -200 - Math.random() * 140,
        value,
        bobPhase: Math.random() * Math.PI * 2,
        life: 45,
        collected: false
      });
    }

    spawnCrystalShower(x, y, count, valueEach) {
      for (let i = 0; i < count; i++) {
        this.spawnCrystal(x + (Math.random() - 0.5) * 40, y - 10, valueEach);
      }
    }

    update(dt, stage, player, combat) {
      const px = player.getCenterX();
      const py = player.getCenterY();

      for (let i = this.items.length - 1; i >= 0; i--) {
        const c = this.items[i];
        c.life -= dt;
        c.bobPhase += dt * 4.5;

        // Gravity & ground bounce
        c.vy += 980 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= 0.96;

        for (let s = 0; s < stage.platforms.length; s++) {
          const p = stage.platforms[s];
          if (c.x >= p.x && c.x <= p.x + p.w && c.y + 10 >= p.y && c.y + 10 <= p.y + 24 && c.vy > 0) {
            c.y = p.y - 10;
            c.vy = -c.vy * 0.35;
            if (Math.abs(c.vy) < 40) c.vy = 0;
          }
        }

        // Magnetic pull when protagonist approaches
        const dx = px - c.x;
        const dy = py - c.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 140) {
          const pull = (1 - dist / 140) * 580 + 180;
          c.x += (dx / (dist || 1)) * pull * dt;
          c.y += (dy / (dist || 1)) * pull * dt;
        }

        if (dist < 32) {
          c.collected = true;
          player.addCrystals(c.value);
          if (combat) {
            combat.addFloatingText(c.x, c.y - 14, `+${c.value} Cristal`, '#ff4d79', 13);
          }
          if (this.particles) {
            this.particles.emitBurst(c.x, c.y, 7, {
              color: '#ff2e55',
              speedMin: 40,
              speedMax: 110,
              glow: true
            });
          }
        }

        if (c.collected || c.life <= 0) {
          this.items.splice(i, 1);
        }
      }
    }

    render(ctx, camX, camY) {
      for (let i = 0; i < this.items.length; i++) {
        const c = this.items[i];
        const sx = c.x - camX;
        const sy = c.y - camY + Math.sin(c.bobPhase) * 3.5;
        const scale = c.value >= 25 ? 1.45 : c.value >= 10 ? 1.2 : 1.0;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(scale, scale);
        ctx.shadowColor = c.value >= 25 ? '#fbbf24' : '#ff2e55';
        ctx.shadowBlur = 12;

        // Faceted Blood Crystal diamond
        ctx.fillStyle = c.value >= 25 ? '#f59e0b' : '#e11d48';
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(7, -2);
        ctx.lineTo(4, 10);
        ctx.lineTo(-4, 10);
        ctx.lineTo(-7, -2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 220, 230, 0.7)';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(3, -2);
        ctx.lineTo(0, 4);
        ctx.lineTo(-3, -2);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
    }
  }

  Umbra.PickupManager = PickupManager;
})(window);
