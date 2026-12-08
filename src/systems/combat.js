/**
 * Combat, Projectile, Blood Burst, Shadow Dome, Shadow Portal & Floating Text System.
 * Projectiles (bullets, arrows, blood bolts, shadow bolts) and blood-burst waves
 * dynamically scale their range and power as the protagonist evolves and levels up.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class CombatSystem {
    constructor(particles) {
      this.particles = particles;
      this.projectiles = [];
      this.shockwaves = [];
      this.shadowDomes = [];
      this.portals = [];
      this.floatingTexts = [];
    }

    clear() {
      this.projectiles.length = 0;
      this.shockwaves.length = 0;
      this.shadowDomes.length = 0;
      this.portals.length = 0;
      this.floatingTexts.length = 0;
    }

    addFloatingText(x, y, text, color = '#fff', size = 15, life = 0.85) {
      this.floatingTexts.push({
        x,
        y,
        vy: -52,
        text,
        color,
        size,
        life,
        maxLife: life
      });
    }

    spawnProjectile(opts) {
      const vx = opts.vx || 0;
      const vy = opts.vy || 0;
      this.projectiles.push({
        x: opts.x,
        y: opts.y,
        vx,
        vy,
        radius: opts.radius || 6,
        damage: opts.damage || 18,
        owner: opts.owner || 'player', // 'player' | 'enemy'
        kind: opts.kind || 'blood_bullet', // 'blood_bullet' | 'arrow' | 'shadow_bolt' | 'dragon_fire' | 'enemy_bolt'
        color: opts.color || '#ff2e55',
        trailColor: opts.trailColor || 'rgba(255, 46, 85, 0.4)',
        maxRange: opts.maxRange || 520,
        traveled: 0,
        pierce: opts.pierce || 1,
        explosive: Boolean(opts.explosive),
        lifesteal: opts.lifesteal || 0,
        isSpecial: Boolean(opts.isSpecial), // Breaks Dalki's vital core faster
        hitSet: new Set(),
        redirectedByPortal: false,
        alive: true
      });
    }

    spawnBloodBurst(x, y, maxRadius, damage, owner = 'player', color = '#ff1e4d', isSpecial = true) {
      this.shockwaves.push({
        x,
        y,
        radius: 14,
        maxRadius,
        damage,
        owner,
        color,
        isSpecial,
        life: 0.34,
        maxLife: 0.34,
        hitSet: new Set()
      });
    }

    spawnShadowDome(x, y, radius, duration, owner = 'player') {
      this.shadowDomes.push({
        x,
        y,
        radius,
        life: duration,
        maxLife: duration,
        owner,
        tickTimer: 0
      });
    }

    spawnShadowPortals(inX, inY, outX, outY, facing, duration = 4.5) {
      this.portals = [
        { x: inX, y: inY, role: 'in', facing, life: duration, maxLife: duration, pulse: 0 },
        { x: outX, y: outY, role: 'out', facing, life: duration, maxLife: duration, pulse: 0 }
      ];
    }

    update(dt, stage, player, enemies, pickups) {
      // 1. Update Projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        const stepX = p.vx * dt;
        const stepY = p.vy * dt;
        p.x += stepX;
        p.y += stepY;
        p.traveled += Math.hypot(stepX, stepY);

        // Trail spark
        if (this.particles && Math.random() < 0.55) {
          this.particles.spawn({
            x: p.x,
            y: p.y,
            vx: -p.vx * 0.06,
            vy: -p.vy * 0.06 + (Math.random() - 0.5) * 18,
            size: p.radius * 0.55,
            endSize: 0.2,
            life: 0.18,
            color: p.color,
            alpha: 0.7,
            glow: true
          });
        }

        // Shadow Portal redirection!
        if (!p.redirectedByPortal && this.portals.length === 2) {
          const inPortal = this.portals[0];
          const outPortal = this.portals[1];
          if (Math.hypot(p.x - inPortal.x, p.y - inPortal.y) < 38) {
            p.x = outPortal.x;
            p.y = outPortal.y;
            p.redirectedByPortal = true;
            // Enemy projectiles entering portal become player projectiles aimed outward!
            if (p.owner === 'enemy') {
              p.owner = 'player';
              p.damage = Math.round(p.damage * 1.6);
              p.color = '#c084fc';
              p.isSpecial = true;
              const spd = Math.hypot(p.vx, p.vy) || 460;
              p.vx = outPortal.facing * spd;
              p.vy = 0;
              this.addFloatingText(outPortal.x, outPortal.y - 30, '¡PORTAL REFLEJA!', '#c084fc', 13);
            } else {
              // Boost own projectile speed & range through portal
              p.vx *= 1.25;
              p.maxRange += 220;
              p.damage = Math.round(p.damage * 1.25);
            }
            if (this.particles) {
              this.particles.emitBurst(outPortal.x, outPortal.y, 10, {
                color: '#a855f7',
                speedMin: 60,
                speedMax: 170,
                glow: true
              });
            }
          }
        }

        // Range expiration
        if (p.traveled >= p.maxRange || p.x < 0 || p.x > stage.width) {
          p.alive = false;
        }

        // Solid wall collision
        if (p.alive) {
          for (let s = 0; s < stage.platforms.length; s++) {
            const plat = stage.platforms[s];
            if (plat.type !== 'solid') continue;
            if (p.x >= plat.x && p.x <= plat.x + plat.w && p.y >= plat.y && p.y <= plat.y + plat.h) {
              this._explodeIfNeeded(p, enemies, pickups);
              p.alive = false;
              break;
            }
          }
        }

        // Entity collisions
        if (p.alive && p.owner === 'player') {
          for (let eIdx = 0; eIdx < enemies.length; eIdx++) {
            const e = enemies[eIdx];
            if (!e.alive || p.hitSet.has(e)) continue;
            if (this._circleRect(p.x, p.y, p.radius + 4, e.x, e.y, e.width, e.height)) {
              p.hitSet.add(e);
              e.takeDamage(p.damage, {
                knockX: Math.sign(p.vx) * 140,
                isSpecial: p.isSpecial,
                source: p.kind,
                combat: this,
                player,
                pickups
              });
              if (p.lifesteal > 0) {
                player.heal(p.lifesteal, p.lifesteal * 0.8);
              }
              this._explodeIfNeeded(p, enemies, pickups);
              p.pierce -= 1;
              if (p.pierce <= 0) {
                p.alive = false;
                break;
              }
            }
          }
        } else if (p.alive && p.owner === 'enemy') {
          if (this._circleRect(p.x, p.y, p.radius, player.x, player.y, player.width, player.height)) {
            player.receiveDamage(p.damage, Math.sign(p.vx), this);
            p.alive = false;
          }
        }

        if (!p.alive) {
          this.projectiles.splice(i, 1);
        }
      }

      // 2. Update Blood Burst Shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        const progress = 1 - Math.max(0, sw.life / sw.maxLife);
        sw.radius = 16 + (sw.maxRadius - 16) * progress;

        if (sw.owner === 'player') {
          for (let eIdx = 0; eIdx < enemies.length; eIdx++) {
            const e = enemies[eIdx];
            if (!e.alive || sw.hitSet.has(e)) continue;
            if (this._circleRect(sw.x, sw.y, sw.radius, e.x, e.y, e.width, e.height)) {
              sw.hitSet.add(e);
              const dir = Math.sign(e.getCenterX() - sw.x) || 1;
              e.takeDamage(sw.damage, {
                knockX: dir * 240,
                isSpecial: sw.isSpecial,
                source: 'blood_burst',
                combat: this,
                player,
                pickups
              });
            }
          }
        } else {
          if (!sw.hitSet.has(player) && this._circleRect(sw.x, sw.y, sw.radius, player.x, player.y, player.width, player.height)) {
            sw.hitSet.add(player);
            player.receiveDamage(sw.damage, Math.sign(player.getCenterX() - sw.x) || 1, this);
          }
        }

        if (sw.life <= 0) {
          this.shockwaves.splice(i, 1);
        }
      }

      // 3. Update Shadow Domes
      for (let i = this.shadowDomes.length - 1; i >= 0; i--) {
        const d = this.shadowDomes[i];
        d.life -= dt;
        d.tickTimer -= dt;
        const shouldDamage = d.tickTimer <= 0;
        if (shouldDamage) d.tickTimer = 0.45;

        for (let eIdx = 0; eIdx < enemies.length; eIdx++) {
          const e = enemies[eIdx];
          if (!e.alive) continue;
          const dist = Math.hypot(e.getCenterX() - d.x, e.getCenterY() - d.y);
          if (dist <= d.radius) {
            e.blindedTimer = Math.max(e.blindedTimer || 0, 0.4);
            if (shouldDamage) {
              const shadowMult = player.getArmorPerk('shadowPower') || 1;
              e.takeDamage(Math.round((10 + player.stats.level * 3) * shadowMult), {
                knockX: 0,
                isSpecial: true,
                source: 'shadow_dome',
                combat: this,
                player,
                pickups
              });
            }
          }
        }

        if (d.life <= 0) {
          this.shadowDomes.splice(i, 1);
        }
      }

      // 4. Update Portals
      for (let i = this.portals.length - 1; i >= 0; i--) {
        this.portals[i].life -= dt;
        this.portals[i].pulse += dt * 7;
        if (this.portals[i].life <= 0) {
          this.portals.splice(i, 1);
        }
      }

      // 5. Update Floating Combat Text
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y += ft.vy * dt;
        ft.vy *= 0.94;
        if (ft.life <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    _explodeIfNeeded(p, enemies, pickups) {
      if (!p.explosive) return;
      if (this.particles) {
        this.particles.emitBurst(p.x, p.y, 18, {
          color: p.color,
          speedMin: 80,
          speedMax: 240,
          glow: true
        });
      }
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || p.hitSet.has(e)) continue;
        if (this._circleRect(p.x, p.y, 64, e.x, e.y, e.width, e.height)) {
          p.hitSet.add(e);
          e.takeDamage(Math.round(p.damage * 0.75), {
            knockX: Math.sign(e.getCenterX() - p.x) * 160,
            isSpecial: true,
            source: 'explosion',
            combat: this,
            pickups
          });
        }
      }
    }

    _circleRect(cx, cy, cr, rx, ry, rw, rh) {
      const closestX = Math.max(rx, Math.min(cx, rx + rw));
      const closestY = Math.max(ry, Math.min(cy, ry + rh));
      const dx = cx - closestX;
      const dy = cy - closestY;
      return dx * dx + dy * dy <= cr * cr;
    }

    render(ctx, camX, camY) {
      // 1. Shadow Domes (translucent dark sphere with violet rim)
      for (let i = 0; i < this.shadowDomes.length; i++) {
        const d = this.shadowDomes[i];
        const sx = d.x - camX;
        const sy = d.y - camY;
        const alpha = Math.min(1, d.life / 0.8);

        ctx.save();
        ctx.globalAlpha = alpha;
        const domeGrad = ctx.createRadialGradient(sx, sy, d.radius * 0.2, sx, sy, d.radius);
        domeGrad.addColorStop(0, 'rgba(15, 6, 26, 0.35)');
        domeGrad.addColorStop(0.82, 'rgba(58, 16, 104, 0.42)');
        domeGrad.addColorStop(1, 'rgba(168, 85, 247, 0.72)');
        ctx.fillStyle = domeGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, d.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 8]);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Shadow Portals
      for (let i = 0; i < this.portals.length; i++) {
        const pt = this.portals[i];
        const sx = pt.x - camX;
        const sy = pt.y - camY;
        ctx.save();
        ctx.strokeStyle = pt.role === 'in' ? '#a855f7' : '#ff2e55';
        ctx.fillStyle = 'rgba(14, 5, 24, 0.82)';
        ctx.lineWidth = 3;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 16;
        const rx = 14 + Math.sin(pt.pulse) * 2;
        const ry = 38 + Math.cos(pt.pulse) * 3;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 3. Blood Burst Shockwaves
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        const sx = sw.x - camX;
        const sy = sw.y - camY;
        const t = Math.max(0, sw.life / sw.maxLife);
        ctx.save();
        ctx.globalAlpha = t;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 6 * t + 2;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(sx, sy, sw.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = sw.color === '#ff1e4d' ? 'rgba(255, 30, 77, 0.14)' : 'rgba(168, 85, 247, 0.14)';
        ctx.fill();
        ctx.restore();
      }

      // 4. Projectiles (Bullets, Arrows, Shadow Bolts, Dragon Fire)
      for (let i = 0; i < this.projectiles.length; i++) {
        const p = this.projectiles[i];
        const sx = p.x - camX;
        const sy = p.y - camY;
        const angle = Math.atan2(p.vy, p.vx);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;

        if (p.kind === 'arrow') {
          // Sleek aerodynamic arrow shaft + glowing arrowhead
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.lineTo(12, 0);
          ctx.stroke();

          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(8, -4);
          ctx.lineTo(8, 4);
          ctx.closePath();
          ctx.fill();
        } else {
          // High-speed Blood Bullet / Shadow Bolt / Dragon Fire streak
          const grad = ctx.createLinearGradient(-22, 0, 10, 0);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(0.55, p.color);
          grad.addColorStop(1, '#ffffff');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(-4, 0, p.radius * 2.5, p.radius * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(p.radius * 0.7, 0, p.radius * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Floating Damage / Level-Up Text
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        const sx = ft.x - camX;
        const sy = ft.y - camY;
        const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${ft.size}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, sx + 1, sy + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy);
        ctx.restore();
      }
    }
  }

  Umbra.CombatSystem = CombatSystem;
})(window);
