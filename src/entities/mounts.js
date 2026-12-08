/**
 * Summonable Shadow Creatures & Mounts:
 * - Shadow Horse: high-speed gallop, extended leaps, mounted sword/spear/bow combat.
 * - Shadow Dragon: aerial flight ally, breathes dark fire automatically, rideable mount.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class ShadowCreature {
    constructor(kind, x, y) {
      this.kind = kind; // 'horse' | 'dragon'
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.animTime = 0;
      this.attackTimer = 0;
      this.mounted = false;
      this.active = true;
    }

    updateAsAlly(dt, stage, player, enemies, combat) {
      this.animTime += dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;

      // Follow player at an offset
      const targetX = player.getCenterX() - player.facing * (this.kind === 'dragon' ? 95 : 80);
      const targetY = this.kind === 'dragon' ? player.y - 68 + Math.sin(this.animTime * 3.5) * 14 : player.y + 12;

      const dx = targetX - this.x;
      const dy = targetY - this.y;
      this.vx = dx * 4.2;
      this.x += this.vx * dt;

      if (this.kind === 'dragon') {
        this.y += dy * 4.0 * dt;
      } else {
        this.vy += Umbra.CONFIG.GRAVITY * dt;
        this.y += this.vy * dt;
        // Snap horse to ground below
        for (let i = 0; i < stage.platforms.length; i++) {
          const p = stage.platforms[i];
          if (this.x >= p.x && this.x <= p.x + p.w && this.y + 56 >= p.y && this.y + 56 <= p.y + 32 && this.vy >= 0) {
            this.y = p.y - 56;
            this.vy = 0;
          }
        }
      }

      if (Math.abs(this.vx) > 20) {
        this.facing = this.vx > 0 ? 1 : -1;
      } else {
        this.facing = player.facing;
      }

      // Autonomous attack against nearby enemies
      if (this.attackTimer <= 0 && enemies.length > 0) {
        let nearest = null;
        let bestDist = 420;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (!e.alive) continue;
          const d = Math.hypot(e.getCenterX() - this.x, e.getCenterY() - this.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = e;
          }
        }
        if (nearest) {
          this.attackTimer = this.kind === 'dragon' ? 1.1 : 1.5;
          const ang = Math.atan2(nearest.getCenterY() - this.y, nearest.getCenterX() - this.x);
          this.facing = nearest.getCenterX() >= this.x ? 1 : -1;
          combat.spawnProjectile({
            x: this.x + this.facing * 24,
            y: this.y + 14,
            vx: Math.cos(ang) * 560,
            vy: Math.sin(ang) * 560,
            radius: this.kind === 'dragon' ? 9 : 6,
            damage: this.kind === 'dragon' ? 28 + player.stats.level * 4 : 18 + player.stats.level * 2,
            owner: 'player',
            kind: 'dragon_fire',
            color: this.kind === 'dragon' ? '#c084fc' : '#ff2e55',
            maxRange: 520,
            isSpecial: true
          });
        }
      }
    }

    syncWithMountedPlayer(player, dt) {
      this.animTime += dt;
      this.facing = player.facing;
      this.x = player.getCenterX();
      this.y = player.y + player.height - (this.kind === 'dragon' ? 40 : 54);
    }

    render(ctx, camX, camY) {
      const sx = this.x - camX;
      const sy = this.y - camY;
      const t = this.animTime;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(this.facing, 1);

      if (this.kind === 'dragon') {
        const wingFlap = Math.sin(t * 9) * 24;
        // Shadow Dragon Wings
        ctx.fillStyle = 'rgba(88, 28, 135, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-6, 8);
        ctx.lineTo(-42, -26 + wingFlap);
        ctx.lineTo(-22, 6);
        ctx.closePath();
        ctx.fill();

        // Dragon serpentine body & tail
        ctx.fillStyle = '#1a0b2e';
        ctx.beginPath();
        ctx.ellipse(0, 12, 34, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Tail
        ctx.strokeStyle = '#2e1065';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-30, 12);
        ctx.quadraticCurveTo(-52, 6 + Math.sin(t * 7) * 8, -68, 16);
        ctx.stroke();

        // Head & Crimson Eye
        ctx.fillStyle = '#261144';
        ctx.beginPath();
        ctx.moveTo(24, 2); ctx.lineTo(48, 8); ctx.lineTo(42, 18); ctx.lineTo(22, 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ff2e55';
        ctx.beginPath();
        ctx.arc(38, 9, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Shadow Horse
        const gallop = Math.sin(t * 14) * 9;
        // Body
        ctx.fillStyle = '#140920';
        ctx.beginPath();
        ctx.ellipse(0, 16, 28, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9333ea';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Neck & Head
        ctx.fillStyle = '#1d0d2e';
        ctx.beginPath();
        ctx.moveTo(16, 12); ctx.lineTo(30, -10); ctx.lineTo(42, -4); ctx.lineTo(28, 18);
        ctx.closePath();
        ctx.fill();

        // Glowing Mane & Eye
        ctx.fillStyle = '#ff2e55';
        ctx.beginPath();
        ctx.arc(34, -4, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Galloping Legs
        ctx.strokeStyle = '#0c0514';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-18, 24); ctx.lineTo(-20 - gallop, 52);
        ctx.moveTo(-8, 24); ctx.lineTo(-6 + gallop, 52);
        ctx.moveTo(14, 24); ctx.lineTo(16 - gallop, 52);
        ctx.moveTo(22, 24); ctx.lineTo(24 + gallop, 52);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  Umbra.ShadowCreature = ShadowCreature;
})(window);
