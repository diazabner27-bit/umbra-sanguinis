/**
 * Enemies, Elite Creatures, and the 3 Act Bosses:
 * - Dalki (Act I): Dragon-headed wingless scaled humanoid; gains rage/power per normal hit;
 *   exposes his Vital Core so devastating/blood/shadow/transform attacks shatter him.
 * - Thanatos (Act II): Ancient Vampire duel with blood bolts, shadow dashes & portals.
 * - Primum Mortus (Act III): God of Death with twin Shadow Serpents emerging from his back.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class Enemy extends Umbra.Entity {
    constructor(opts) {
      super(opts.x, opts.y, opts.width || 44, opts.height || 72);
      this.kind = opts.kind || 'ghoul';
      this.name = opts.name || 'Espectro Carmesí';
      this.isBoss = Boolean(opts.isBoss);
      this.isFlying = Boolean(opts.isFlying);

      this.maxHp = opts.hp || 65;
      this.hp = this.maxHp;
      this.damage = opts.damage || 12;
      this.speed = opts.speed || 115;
      this.xpReward = opts.xp || 25;
      this.crystalValue = opts.crystals || 8;
      this.crystalCount = opts.crystalCount || 2;
      this.aggroRange = opts.aggroRange || 520;
      this.attackRange = opts.attackRange || 58;

      this.alive = true;
      this.animTime = Math.random() * 6;
      this.attackTimer = 0.6;
      this.hurtTimer = 0;
      this.blindedTimer = 0;
      this.charmedTimer = 0;
      this.patrolOriginX = this.x;
      this.patrolDir = 1;
    }

    takeDamage(amount, info = {}) {
      if (!this.alive) return;
      const finalDamage = Math.max(1, Math.round(amount));
      this.hp -= finalDamage;
      this.hurtTimer = 0.16;
      if (info.knockX) {
        this.vx += info.knockX * (this.isBoss ? 0.25 : 0.75);
      }

      if (info.combat) {
        info.combat.addFloatingText(
          this.getCenterX(),
          this.y - 8,
          `-${finalDamage}`,
          info.isSpecial ? '#fbbf24' : '#fda4af',
          info.isSpecial ? 17 : 14
        );
      }

      if (this.hp <= 0) {
        this.hp = 0;
        this.alive = false;
        this._onDeath(info);
      }
    }

    _onDeath(info) {
      if (info.pickups) {
        info.pickups.spawnCrystalShower(this.getCenterX(), this.getCenterY(), this.crystalCount, this.crystalValue);
      }
      if (info.player) {
        info.player.enemiesDefeated = (info.player.enemiesDefeated || 0) + 1;
        info.player.gainXp(this.xpReward, info.combat);
      }
      if (info.combat && info.combat.particles) {
        info.combat.particles.emitBurst(this.getCenterX(), this.getCenterY(), this.isBoss ? 48 : 16, {
          color: this.isBoss ? '#fbbf24' : '#ff2e55',
          speedMin: 70,
          speedMax: 260,
          glow: true
        });
      }
    }

    update(dt, stage, player, combat) {
      if (!this.alive) return;
      this.animTime += dt;
      if (this.hurtTimer > 0) this.hurtTimer -= dt;
      if (this.blindedTimer > 0) this.blindedTimer -= dt;
      if (this.charmedTimer > 0) this.charmedTimer -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;

      const effectiveSpeed = this.charmedTimer > 0 ? 0 : this.blindedTimer > 0 ? this.speed * 0.35 : this.speed;
      const dx = player.getCenterX() - this.getCenterX();
      const dy = player.getCenterY() - this.getCenterY();
      const dist = Math.hypot(dx, dy);

      if (this.charmedTimer <= 0 && dist < this.aggroRange && !player.isStealthed()) {
        this.facing = dx >= 0 ? 1 : -1;

        if (this.kind === 'cultist') {
          // Ranged dark caster keeps medium distance & fires dark bolts
          if (dist < 180) {
            this.vx = -this.facing * effectiveSpeed * 0.7;
          } else if (dist > 340) {
            this.vx = this.facing * effectiveSpeed;
          } else {
            this.vx *= 0.85;
          }
          if (this.attackTimer <= 0 && dist < 480) {
            this.attackTimer = this.blindedTimer > 0 ? 2.6 : 1.75;
            const aimLen = Math.hypot(dx, dy) || 1;
            combat.spawnProjectile({
              x: this.getCenterX() + this.facing * 20,
              y: this.getCenterY() - 8,
              vx: (dx / aimLen) * 380,
              vy: (dy / aimLen) * 380,
              radius: 7,
              damage: this.damage,
              owner: 'enemy',
              kind: 'enemy_bolt',
              color: '#a855f7',
              maxRange: 640
            });
          }
        } else if (this.isFlying) {
          // Flying Wraith swoops toward player
          const hoverY = player.y - 30 + Math.sin(this.animTime * 4) * 28;
          this.vx = this.facing * effectiveSpeed;
          this.vy = Math.max(-180, Math.min(180, (hoverY - this.y) * 3.5));
          if (dist < 46 && this.attackTimer <= 0) {
            this.attackTimer = 1.1;
            player.receiveDamage(this.damage, this.facing, combat);
          }
        } else {
          // Melee charger (Ghoul, ShadowBeast, DalkiMinion, GiantBeast)
          if (Math.abs(dx) > this.attackRange * 0.75) {
            this.vx = this.facing * effectiveSpeed;
          } else {
            this.vx *= 0.75;
          }
          // ShadowBeast leaps when closing in
          if (this.kind === 'beast' && this.grounded && Math.abs(dx) > 120 && Math.abs(dx) < 230 && Math.random() < dt * 1.4) {
            this.vy = -440;
          }
          if (dist < this.attackRange && this.attackTimer <= 0) {
            this.attackTimer = this.blindedTimer > 0 ? 1.8 : 1.05;
            player.receiveDamage(this.damage, this.facing, combat);
          }
        }
      } else {
        // Patrol gently around spawn
        if (Math.abs(this.x - this.patrolOriginX) > 130) {
          this.patrolDir = this.x > this.patrolOriginX ? -1 : 1;
        }
        this.facing = this.patrolDir;
        this.vx = this.patrolDir * effectiveSpeed * 0.45;
      }

      if (!this.isFlying) {
        this.vy = Math.min(Umbra.CONFIG.MAX_FALL_SPEED, this.vy + Umbra.CONFIG.GRAVITY * dt);
        stage.resolveEntityPhysics(this, dt, false);
      } else {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
      }
    }

    render(ctx, camX, camY) {
      if (!this.alive) return;
      const sx = this.getCenterX() - camX;
      const sy = this.y + this.height - camY;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(this.facing, 1);

      if (this.hurtTimer > 0) {
        ctx.filter = 'brightness(1.9)';
      }

      this._drawBody(ctx);
      ctx.restore();

      // Overhead mini HP bar for damaged non-boss enemies
      if (!this.isBoss && this.hp < this.maxHp) {
        const bw = 42;
        const bx = sx - bw * 0.5;
        const by = this.y - camY - 12;
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(bx, by, bw, 5);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(bx, by, bw * (this.hp / this.maxHp), 5);
      }

      // Status icon (blinded in shadow dome / charmed)
      if (this.charmedTimer > 0) {
        ctx.fillStyle = '#ff4d79';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥ ENCANTADO', sx, this.y - camY - 18);
      } else if (this.blindedTimer > 0) {
        ctx.fillStyle = '#c084fc';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CEGADO', sx, this.y - camY - 18);
      }
    }

    _drawBody(ctx) {
      const t = this.animTime;
      const stride = Math.sin(t * 8) * 6;

      if (this.kind === 'beast' || this.kind === 'giant_beast') {
        const sc = this.kind === 'giant_beast' ? 1.55 : 1.0;
        ctx.scale(sc, sc);
        // Shadow Beast / Giant Beast quadruped silhouette
        ctx.fillStyle = '#190c24';
        ctx.beginPath();
        ctx.ellipse(0, -24, 24, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        // Spines
        ctx.fillStyle = '#6d28d9';
        for (let i = -14; i <= 10; i += 8) {
          ctx.beginPath();
          ctx.moveTo(i, -36);
          ctx.lineTo(i + 4, -48);
          ctx.lineTo(i + 8, -35);
          ctx.fill();
        }
        // Head & glowing fangs
        ctx.fillStyle = '#251236';
        ctx.beginPath();
        ctx.arc(20, -30, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2e55';
        ctx.beginPath();
        ctx.arc(24, -32, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Legs
        ctx.strokeStyle = '#12071b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-14, -14); ctx.lineTo(-14 - stride, 0);
        ctx.moveTo(14, -14); ctx.lineTo(14 + stride, 0);
        ctx.stroke();
      } else if (this.kind === 'cultist') {
        // Robed Dark Cultist with glowing violet orb staff
        ctx.fillStyle = '#1b0f2a';
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(14, 0);
        ctx.lineTo(9, -52);
        ctx.lineTo(-9, -52);
        ctx.closePath();
        ctx.fill();
        // Hooded head
        ctx.fillStyle = '#11081a';
        ctx.beginPath();
        ctx.arc(0, -58, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(3, -60, 5, 2.5);
        // Staff
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(12, 0); ctx.lineTo(14, -64);
        ctx.stroke();
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(14, -66, 6 + Math.sin(t * 6), 0, Math.PI * 2);
        ctx.fill();
      } else if (this.kind === 'wraith') {
        // Flying Winged Wraith
        const flap = Math.sin(t * 11) * 16;
        ctx.fillStyle = '#230d32';
        ctx.beginPath();
        ctx.moveTo(0, -32);
        ctx.lineTo(-34, -46 + flap);
        ctx.lineTo(-18, -22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3b154f';
        ctx.beginPath();
        ctx.ellipse(0, -32, 12, 18, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2e55';
        ctx.beginPath();
        ctx.arc(5, -42, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.kind === 'dalki_minion') {
        // Armored Scaled Draconic Warrior
        ctx.fillStyle = '#2a161c';
        ctx.fillRect(-13, -54, 26, 32);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(-10, -50, 20, 12);
        ctx.fillStyle = '#3f2027';
        ctx.beginPath();
        ctx.moveTo(-6, -68); ctx.lineTo(14, -62); ctx.lineTo(6, -54); ctx.lineTo(-8, -54);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(4, -64, 5, 2.5);
        ctx.strokeStyle = '#1a0c10';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-6, -22); ctx.lineTo(-6 - stride, 0);
        ctx.moveTo(6, -22); ctx.lineTo(6 + stride, 0);
        ctx.stroke();
      } else {
        // Crimson Ghoul (fast melee)
        ctx.fillStyle = '#2d1322';
        ctx.beginPath();
        ctx.roundRect(-10, -50, 20, 28, 4);
        ctx.fill();
        ctx.fillStyle = '#5c1831';
        ctx.beginPath();
        ctx.arc(2, -57, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(4, -59, 4, 2.5);
        // Claws & legs
        ctx.strokeStyle = '#4c1428';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(6, -42); ctx.lineTo(22, -36 + Math.sin(t * 10) * 4);
        ctx.moveTo(-5, -22); ctx.lineTo(-5 - stride, 0);
        ctx.moveTo(5, -22); ctx.lineTo(5 + stride, 0);
        ctx.stroke();
      }
    }
  }

  /**
   * ACT I BOSS: DALKI
   * Humanoid with dragon head & scaled body, NO wings.
   * Gains strength each time he takes normal damage; exposes Vital Core
   * that shatters under devastating/special attacks (Blood Burst, Transform, Shadow, Heavy).
   */
  class BossDalki extends Enemy {
    constructor(x, y) {
      super({
        x,
        y,
        width: 78,
        height: 126,
        kind: 'boss_dalki',
        name: 'DALKI — SEÑOR ESCAMADO',
        isBoss: true,
        hp: 520,
        damage: 22,
        speed: 145,
        xp: 220,
        crystals: 15,
        crystalCount: 10,
        aggroRange: 720,
        attackRange: 92
      });
      this.rageStacks = 0;
      this.coreExposedTimer = 0;
      this.chargeTimer = 0;
    }

    takeDamage(amount, info = {}) {
      if (!this.alive) return;
      let finalAmt = amount;

      if (info.isSpecial) {
        // Devastating / Blood / Shadow / Transform attacks shatter Dalki's core!
        finalAmt = Math.round(amount * (this.coreExposedTimer > 0 ? 1.85 : 1.35));
        this.rageStacks = Math.max(0, this.rageStacks - 2);
        if (info.combat) {
          info.combat.addFloatingText(this.getCenterX(), this.y - 26, '¡NÚCLEO VULNERABLE!', '#fbbf24', 14);
        }
      } else {
        // Normal hits make Dalki grow stronger (per design spec!)
        this.rageStacks = Math.min(10, this.rageStacks + 1);
        finalAmt = Math.max(4, Math.round(amount * (1 - this.rageStacks * 0.06)));
        if (this.rageStacks >= 4) {
          this.coreExposedTimer = 3.2; // Exposes his pulsing Vital Core after absorbing hits
        }
      }

      super.takeDamage(finalAmt, info);
    }

    update(dt, stage, player, combat) {
      if (!this.alive) return;
      this.animTime += dt;
      if (this.hurtTimer > 0) this.hurtTimer -= dt;
      if (this.blindedTimer > 0) this.blindedTimer -= dt;
      if (this.coreExposedTimer > 0) this.coreExposedTimer -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;

      const dx = player.getCenterX() - this.getCenterX();
      const dist = Math.hypot(dx, player.getCenterY() - this.getCenterY());

      if (dist < this.aggroRange) {
        this.facing = dx >= 0 ? 1 : -1;
        const speedBoost = this.speed + this.rageStacks * 12;
        if (Math.abs(dx) > 74) {
          this.vx = this.facing * (this.blindedTimer > 0 ? speedBoost * 0.4 : speedBoost);
        } else {
          this.vx *= 0.8;
        }

        if (this.attackTimer <= 0) {
          if (dist < 105) {
            this.attackTimer = 1.15;
            const hitDmg = this.damage + this.rageStacks * 2;
            player.receiveDamage(hitDmg, this.facing, combat);
          } else if (dist < 460) {
            this.attackTimer = 2.0;
            // Draconic scale-shockwave or fire-fang bolt
            combat.spawnProjectile({
              x: this.getCenterX() + this.facing * 32,
              y: this.y + 42,
              vx: this.facing * 420,
              vy: 0,
              radius: 10,
              damage: this.damage + this.rageStacks * 2,
              owner: 'enemy',
              kind: 'enemy_bolt',
              color: '#f97316',
              maxRange: 540
            });
          }
        }
      }

      this.vy = Math.min(Umbra.CONFIG.MAX_FALL_SPEED, this.vy + Umbra.CONFIG.GRAVITY * dt);
      stage.resolveEntityPhysics(this, dt, false);
    }

    _drawBody(ctx) {
      const t = this.animTime;
      const rageGlow = this.rageStacks / 10;

      // Muscular scaled torso (NO wings, per spec)
      ctx.fillStyle = '#3b1518';
      ctx.beginPath();
      ctx.roundRect(-24, -92, 48, 56, 8);
      ctx.fill();

      // Overlapping dragon scales chest plate
      ctx.strokeStyle = rageGlow > 0.4 ? '#f97316' : '#991b1b';
      ctx.lineWidth = 2;
      ctx.strokeRect(-22, -90, 44, 52);

      // Pulsing Vital Core in chest when exposed!
      if (this.coreExposedTimer > 0 || this.rageStacks >= 4) {
        ctx.save();
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(4, -68, 7 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dragon Head & Horns (wingless)
      ctx.fillStyle = '#4c1a1d';
      ctx.beginPath();
      ctx.moveTo(-14, -124);
      ctx.lineTo(24, -116);
      ctx.lineTo(28, -104);
      ctx.lineTo(12, -94);
      ctx.lineTo(-14, -94);
      ctx.closePath();
      ctx.fill();

      // Horns
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-8, -122); ctx.lineTo(-22, -140); ctx.lineTo(-2, -118);
      ctx.closePath();
      ctx.fill();

      // Dragon Eye
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(11, -112, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Powerful Arms & Legs
      const stride = Math.sin(t * 6) * 8;
      ctx.strokeStyle = '#2b0f12';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -36); ctx.lineTo(-10 - stride, 0);
      ctx.moveTo(12, -36); ctx.lineTo(12 + stride, 0);
      ctx.moveTo(14, -84); ctx.lineTo(32, -62 + Math.sin(t * 7) * 6);
      ctx.stroke();
    }
  }

  /**
   * ACT II BOSS: THANATOS (Ancient Legendary Vampire Duel)
   */
  class BossThanatos extends Enemy {
    constructor(x, y) {
      super({
        x,
        y,
        width: 52,
        height: 92,
        kind: 'boss_thanatos',
        name: 'THANATOS — VAMPIRO ANTIGUO',
        isBoss: true,
        hp: 760,
        damage: 26,
        speed: 230,
        xp: 360,
        crystals: 22,
        crystalCount: 12,
        aggroRange: 780,
        attackRange: 84
      });
      this.phaseTimer = 0;
    }

    update(dt, stage, player, combat) {
      if (!this.alive) return;
      this.animTime += dt;
      this.phaseTimer += dt;
      if (this.hurtTimer > 0) this.hurtTimer -= dt;
      if (this.blindedTimer > 0) this.blindedTimer -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;

      const dx = player.getCenterX() - this.getCenterX();
      const dy = player.getCenterY() - this.getCenterY();
      const dist = Math.hypot(dx, dy);

      if (dist < this.aggroRange) {
        this.facing = dx >= 0 ? 1 : -1;
        this.vx = Math.abs(dx) > 75 ? this.facing * this.speed : 0;

        if (this.attackTimer <= 0) {
          if (dist < 95) {
            this.attackTimer = 0.9;
            player.receiveDamage(this.damage, this.facing, combat);
            combat.spawnBloodBurst(this.getCenterX(), this.getCenterY(), 95, 16, 'enemy', '#a855f7', false);
          } else {
            this.attackTimer = 1.45;
            // Vampire triple blood-shadow barrage
            for (let a = -1; a <= 1; a++) {
              const angle = Math.atan2(dy, dx) + a * 0.16;
              combat.spawnProjectile({
                x: this.getCenterX() + this.facing * 20,
                y: this.getCenterY() - 10,
                vx: Math.cos(angle) * 480,
                vy: Math.sin(angle) * 480,
                radius: 8,
                damage: 18,
                owner: 'enemy',
                kind: 'enemy_bolt',
                color: a === 0 ? '#ff2e55' : '#a855f7',
                maxRange: 680
              });
            }
          }
        }
      }

      this.vy = Math.min(Umbra.CONFIG.MAX_FALL_SPEED, this.vy + Umbra.CONFIG.GRAVITY * dt);
      stage.resolveEntityPhysics(this, dt, false);
    }

    _drawBody(ctx) {
      const t = this.animTime;
      // Flowing crimson-violet cape
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.moveTo(0, -76);
      ctx.lineTo(-28, -4 + Math.sin(t * 8) * 6);
      ctx.lineTo(10, -8);
      ctx.closePath();
      ctx.fill();

      // Ancient Vampire Armor
      ctx.fillStyle = '#170a24';
      ctx.beginPath();
      ctx.roundRect(-14, -68, 28, 40, 5);
      ctx.fill();
      ctx.strokeStyle = '#d4a656';
      ctx.lineWidth = 2;
      ctx.strokeRect(-14, -68, 28, 40);

      // Head & Silver Hair
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(2, -80, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(5, -83, 5, 3);

      // Legs
      const stride = Math.sin(t * 9) * 8;
      ctx.strokeStyle = '#0f0718';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-6, -28); ctx.lineTo(-6 - stride, 0);
      ctx.moveTo(6, -28); ctx.lineTo(6 + stride, 0);
      ctx.stroke();
    }
  }

  /**
   * ACT III FINAL BOSS: PRIMUM MORTUS (God of Death & Creator of Vampires)
   * Twin Shadow Serpents emerge from his back to strike the protagonist!
   */
  class BossPrimumMortus extends Enemy {
    constructor(x, y) {
      super({
        x,
        y,
        width: 72,
        height: 130,
        kind: 'boss_primum',
        name: 'PRIMUM MORTUS — DIOS DE LA MUERTE',
        isBoss: true,
        hp: 1250,
        damage: 32,
        speed: 170,
        xp: 1000,
        crystals: 50,
        crystalCount: 18,
        aggroRange: 900,
        attackRange: 135
      });
    }

    update(dt, stage, player, combat) {
      if (!this.alive) return;
      this.animTime += dt;
      if (this.hurtTimer > 0) this.hurtTimer -= dt;
      if (this.blindedTimer > 0) this.blindedTimer -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;

      const dx = player.getCenterX() - this.getCenterX();
      const dy = player.getCenterY() - this.getCenterY();
      const dist = Math.hypot(dx, dy);
      const phase2 = this.hp < this.maxHp * 0.5;

      if (dist < this.aggroRange) {
        this.facing = dx >= 0 ? 1 : -1;
        this.vx = Math.abs(dx) > 105 ? this.facing * (phase2 ? this.speed * 1.25 : this.speed) : 0;

        if (this.attackTimer <= 0) {
          this.attackTimer = phase2 ? 1.05 : 1.45;
          if (dist < 145) {
            player.receiveDamage(this.damage, this.facing, combat);
            combat.spawnBloodBurst(this.getCenterX(), this.getCenterY(), 145, 22, 'enemy', '#9333ea', false);
          } else {
            // Twin Shadow Serpent strike projectiles + dark ring
            for (let s = -1; s <= 1; s++) {
              const ang = Math.atan2(dy, dx) + s * 0.22;
              combat.spawnProjectile({
                x: this.getCenterX() + this.facing * 26,
                y: this.y + 40,
                vx: Math.cos(ang) * 510,
                vy: Math.sin(ang) * 510,
                radius: 11,
                damage: 24,
                owner: 'enemy',
                kind: 'enemy_bolt',
                color: s === 0 ? '#e11d48' : '#7c3aed',
                maxRange: 800
              });
            }
          }
        }
      }

      this.vy = Math.min(Umbra.CONFIG.MAX_FALL_SPEED, this.vy + Umbra.CONFIG.GRAVITY * dt);
      stage.resolveEntityPhysics(this, dt, false);
    }

    _drawBody(ctx) {
      const t = this.animTime;

      // Twin Shadow Serpents emerging from his back (per design spec!)
      for (let s = -1; s <= 1; s += 2) {
        ctx.save();
        ctx.strokeStyle = '#6d28d9';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(-10, -78);
        const wave1 = Math.sin(t * 4 + s) * 24;
        const wave2 = Math.cos(t * 5 + s) * 22;
        const headX = -22 + s * 28 + wave2;
        const headY = -126 + s * 14 + wave1 * 0.4;
        ctx.bezierCurveTo(-48, -98 + wave1, -46, -135, headX, headY);
        ctx.stroke();

        // Serpent glowing eyes
        ctx.fillStyle = '#ff2e55';
        ctx.beginPath();
        ctx.arc(headX + 5, headY - 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // God of Death Obsidian Armor & Crown
      ctx.fillStyle = '#0f0718';
      ctx.beginPath();
      ctx.roundRect(-22, -96, 44, 62, 6);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-22, -96, 44, 62);

      // Crowned Skull/Divine Face
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, -110, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-14, -120); ctx.lineTo(-8, -138); ctx.lineTo(0, -124); ctx.lineTo(8, -138); ctx.lineTo(14, -120);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff1e4d';
      ctx.fillRect(4, -113, 6, 3.5);

      // Floating dark robes
      ctx.fillStyle = '#1e0b36';
      ctx.beginPath();
      ctx.moveTo(-22, -34);
      ctx.lineTo(22, -34);
      ctx.lineTo(28, 0);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.fill();
    }
  }

  Umbra.Enemy = Enemy;
  Umbra.BossDalki = BossDalki;
  Umbra.BossThanatos = BossThanatos;
  Umbra.BossPrimumMortus = BossPrimumMortus;
})(window);
