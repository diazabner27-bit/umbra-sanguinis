/**
 * Protagonist Controller — Ancient Vampire Warrior.
 * Implements:
 * - Analog walk/run physics, variable jump, coyote time, jump buffer, drop-through ledges
 * - Melee Combo System + Combat Styles + Blood Burst finisher (range scales with level!)
 * - Ranged Projectile Shooting [K] (bullets/arrows with range scaling as player evolves!)
 * - Shadow Skill [L] (Shadow Shroud + Darkness Dome + Shadow Bolts + Portals)
 * - Vampiric Charm & Blood Absorption [I]
 * - Defense / Guard [U]
 * - Manifested Vampire Wings & Flight [O]
 * - Visible Vampiric / Archangelic Transformation [T]
 * - Summoning [N] & Mounted Combat [M] on Shadow Horse / Shadow Dragon
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class Player extends Umbra.Entity {
    constructor(x, y, particles) {
      const cfg = Umbra.CONFIG.PLAYER;
      super(x, y, cfg.WIDTH, cfg.HEIGHT);

      this.particles = particles;
      this.renderer = new Umbra.PlayerRenderer();
      this.isPlayer = true;
      this.dead = false;
      this.fellInAbyss = false;
      this.deathReason = '';
      this.enemiesDefeated = 0;

      this.stats = {
        level: 1,
        xp: 0,
        xpToNext: 100,
        crystals: 0,
        hp: 100,
        maxHp: 100,
        blood: 100,
        maxBlood: 100,
        shadow: 100,
        maxShadow: 100
      };

      // Progression & Equipment Inventory
      this.inventory = {
        weapons: ['sword_iron', 'bow_hunter'],
        arrows: ['arrow_normal'],
        armors: ['vampire_cloak'],
        skills: [],
        upgrades: {} // itemId -> upgrade level
      };

      this.equipped = {
        weaponId: 'sword_iron',
        arrowId: 'arrow_normal',
        armorId: 'vampire_cloak',
        styleId: 'vampiric'
      };

      // Active States & Powers
      this.wingsActive = false;
      this.transformed = false;
      this.shadowCloakTimer = 0;
      this.summonedCreature = null;
      this.mountedCreature = null;

      // Combat timers
      this.state = 'idle';
      this.animTime = 0;
      this.stateTimer = 0;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.dropThroughTimer = 0;
      this.landTimer = 0;
      this.hurtTimer = 0;
      this.invulnTimer = 0;
      this.stepSoundTimer = 0;

      this.attackCooldown = 0;
      this.shootCooldown = 0;
      this.shadowCooldown = 0;
      this.charmCooldown = 0;
      this.comboStep = 0;
      this.comboResetTimer = 0;
    }

    getEquippedWeapon() {
      const base = Umbra.CATALOG.WEAPONS.find((w) => w.id === this.equipped.weaponId) || Umbra.CATALOG.WEAPONS[0];
      const upg = this.inventory.upgrades[base.id] || 0;
      return Object.assign({}, base, { damage: base.damage + upg * 6 });
    }

    getEquippedArrow() {
      return Umbra.CATALOG.ARROWS.find((a) => a.id === this.equipped.arrowId) || Umbra.CATALOG.ARROWS[0];
    }

    getEquippedArmor() {
      const base = Umbra.CATALOG.ARMORS.find((a) => a.id === this.equipped.armorId) || Umbra.CATALOG.ARMORS[0];
      const upg = this.inventory.upgrades[base.id] || 0;
      return Object.assign({}, base, { def: Math.min(0.7, base.def + upg * 0.04) });
    }

    getCombatStyle() {
      return Umbra.CATALOG.COMBAT_STYLES.find((s) => s.id === this.equipped.styleId) || Umbra.CATALOG.COMBAT_STYLES[0];
    }

    getArmorPerk(perkName) {
      return this.getEquippedArmor()[perkName];
    }

    canUseArchangel() {
      return this.stats.level >= 4 || this.inventory.skills.includes('skill_archangel') || this.equipped.armorId === 'armor_archangel';
    }

    isStealthed() {
      return Boolean(this.getArmorPerk('stealth')) && (this.state === 'crouch' || this.state === 'defend');
    }

    // Projectile & Blood Burst range scales visibly as protagonist evolves!
    getProjectileRange() {
      const weapon = this.getEquippedWeapon();
      const baseRange = weapon.category === 'bow' ? weapon.reach : 340;
      const evolutionBonus = (this.stats.level - 1) * 95;
      const transformBonus = this.transformed ? 170 : 0;
      return baseRange + evolutionBonus + transformBonus;
    }

    getBloodBurstRange() {
      return 95 + (this.stats.level - 1) * 28 + (this.transformed ? 45 : 0);
    }

    addCrystals(amount) {
      this.stats.crystals += amount;
    }

    gainXp(amount, combat) {
      this.stats.xp += amount;
      while (this.stats.xp >= this.stats.xpToNext) {
        this.stats.xp -= this.stats.xpToNext;
        this.stats.level += 1;
        this.stats.xpToNext = Math.round(this.stats.xpToNext * 1.45);
        this.stats.maxHp += 20;
        this.stats.maxBlood += 15;
        this.stats.maxShadow += 15;
        this.stats.hp = this.stats.maxHp;
        this.stats.blood = this.stats.maxBlood;
        this.stats.shadow = this.stats.maxShadow;

        if (combat) {
          combat.addFloatingText(
            this.getCenterX(),
            this.y - 36,
            `¡NIVEL ${this.stats.level}! +ALCANCE Y PODER`,
            '#fbbf24',
            18,
            1.6
          );
          if (this.particles) {
            this.particles.emitBurst(this.getCenterX(), this.getCenterY(), 28, {
              color: '#fbbf24',
              speedMin: 80,
              speedMax: 240,
              glow: true
            });
          }
        }
        Umbra.audio.playTransformCue();
      }
    }

    heal(hpAmt, bloodAmt = 0) {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + hpAmt);
      this.stats.blood = Math.min(this.stats.maxBlood, this.stats.blood + bloodAmt);
    }

    receiveDamage(amount, knockDir, combat) {
      if (this.invulnTimer > 0) return;

      const armor = this.getEquippedArmor();
      const isDefending = this.state === 'defend';
      let finalDmg = amount * (1 - armor.def);
      if (isDefending) finalDmg *= 0.25;
      if (this.transformed) finalDmg *= 0.72;
      finalDmg = Math.max(1, Math.round(finalDmg));

      this.stats.hp = Math.max(0, this.stats.hp - finalDmg);
      this.invulnTimer = 0.45;
      if (!isDefending) {
        this.hurtTimer = 0.25;
        this.vx = (knockDir || -this.facing) * 180;
      }

      if (combat) {
        combat.addFloatingText(
          this.getCenterX(),
          this.y - 12,
          isDefending ? `BLOQUEADO -${finalDmg}` : `-${finalDmg}`,
          isDefending ? '#c084fc' : '#ff2e55',
          14
        );
      }

      if (this.stats.hp <= 0) {
        this.stats.hp = 0;
        this.dead = true;
        this.deathReason = 'Sufriste un daño mortal en combate.';
      }
    }

    resetTo(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.state = 'idle';
      this.stateTimer = 0;
      this.hurtTimer = 0;
      this.dead = false;
      this.fellInAbyss = false;
      this.deathReason = '';
      this.stats.hp = this.stats.maxHp;
      this.stats.blood = this.stats.maxBlood;
      this.stats.shadow = this.stats.maxShadow;
    }

    cycleWeapon(combat) {
      const list = this.inventory.weapons;
      if (!list || list.length <= 1) return;
      const idx = list.indexOf(this.equipped.weaponId);
      const nextId = list[(idx + 1) % list.length];
      this.equipped.weaponId = nextId;
      const w = this.getEquippedWeapon();
      Umbra.audio.playWhoosh(310);
      if (combat) {
        combat.addFloatingText(this.getCenterX(), this.y - 24, `ARMA: ${w.name.toUpperCase()}`, '#fbbf24', 13);
      }
    }

    update(dt, input, stage, enemies = [], combat = null, pickups = null) {
      const cfg = Umbra.CONFIG.PLAYER;
      const armor = this.getEquippedArmor();

      this.animTime += dt;
      this.stateTimer += dt;
      if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
      if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - dt);
      if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
      if (this.shootCooldown > 0) this.shootCooldown = Math.max(0, this.shootCooldown - dt);
      if (this.shadowCooldown > 0) this.shadowCooldown = Math.max(0, this.shadowCooldown - dt);
      if (this.charmCooldown > 0) this.charmCooldown = Math.max(0, this.charmCooldown - dt);
      if (this.shadowCloakTimer > 0) this.shadowCloakTimer = Math.max(0, this.shadowCloakTimer - dt);
      if (this.comboResetTimer > 0) {
        this.comboResetTimer -= dt;
        if (this.comboResetTimer <= 0) this.comboStep = 0;
      }

      // Passive resource regeneration
      const regenBonus = armor.regen || 0;
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + regenBonus * dt);
      this.stats.blood = Math.min(this.stats.maxBlood, this.stats.blood + (2.5 + regenBonus) * dt);
      this.stats.shadow = Math.min(this.stats.maxShadow, this.stats.shadow + 4.5 * dt);

      // Drain blood slowly while Transformed
      if (this.transformed) {
        this.stats.blood = Math.max(0, this.stats.blood - 4.2 * dt);
        if (this.stats.blood <= 0) {
          this.transformed = false;
          if (combat) combat.addFloatingText(this.getCenterX(), this.y - 24, 'SANGRE AGOTADA', '#fda4af', 13);
        }
      }

      if (this.grounded) {
        this.coyoteTimer = cfg.COYOTE_TIME;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.wasPressed('jump')) {
        this.jumpBufferTimer = cfg.JUMP_BUFFER_TIME;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      const holdingDown = input.moveY > 0.62;
      const isDefending = input.isDown('defend') && this.grounded && this.hurtTimer <= 0;

      // 1. Toggle Wings [O]
      if (input.wasPressed('wings')) {
        this.wingsActive = !this.wingsActive;
        Umbra.audio.playWhoosh(this.wingsActive ? 310 : 190);
        if (combat) {
          combat.addFloatingText(
            this.getCenterX(),
            this.y - 24,
            this.wingsActive ? 'ALAS DESPLEGADAS' : 'ALAS GUARDADAS',
            '#c084fc',
            13
          );
        }
        if (this.particles) {
          this.particles.emitBurst(this.getCenterX(), this.getCenterY() - 10, 14, {
            color: '#a855f7',
            speedMin: 60,
            speedMax: 160,
            glow: true
          });
        }
      }

      // 2. Toggle Transformation [T]
      if (input.wasPressed('transform')) {
        if (!this.transformed && this.stats.blood < 20) {
          if (combat) combat.addFloatingText(this.getCenterX(), this.y - 24, 'SANGRE INSUFICIENTE', '#fda4af', 13);
        } else {
          this.transformed = !this.transformed;
          if (this.transformed) {
            this.stats.blood = Math.max(5, this.stats.blood - 15);
            this.state = 'transform';
            this.stateTimer = 0;
            Umbra.audio.playTransformCue();
            if (combat) {
              combat.spawnBloodBurst(this.getCenterX(), this.getCenterY(), 110, 24, 'player', '#fbbf24', true);
              combat.addFloatingText(
                this.getCenterX(),
                this.y - 32,
                this.canUseArchangel() ? '¡TRANSFORMACIÓN ARCANGÉLICA!' : '¡FORMA VAMPÍRICA DESATADA!',
                '#fbbf24',
                16,
                1.3
              );
            }
          } else if (combat) {
            combat.addFloatingText(this.getCenterX(), this.y - 24, 'FORMA BASE', '#cbd5e1', 12);
          }
        }
      }

      // 3. Shadow Skill [L] — Shadow Shroud + Darkness Dome + Shadow Bolts + Portals
      if (input.wasPressed('shadow') && this.shadowCooldown <= 0) {
        this._executeShadowSkill(enemies, combat, pickups);
      }

      // 4. Vampiric Charm & Blood Absorption [I]
      if (input.wasPressed('charm') && this.charmCooldown <= 0) {
        this._executeVampiricCharm(enemies, combat, pickups);
      }

      // 5. Melee / Combo / Blood Burst [J]
      if (input.wasPressed('melee') && this.attackCooldown <= 0) {
        this._executeMeleeAttack(enemies, combat, pickups);
      }

      // 6. Projectile Shoot (Bullets / Arrows) [K]
      if (input.wasPressed('shoot') && this.shootCooldown <= 0) {
        this._executeProjectileShoot(input, combat);
      }

      // 7. Quick Weapon Switch [Q], Summon Creature [N] & Mount/Dismount [M]
      if (input.wasPressed('switchWeapon')) {
        this.cycleWeapon(combat);
      }
      if (input.wasPressed('summon')) {
        this._handleSummon(combat);
      }
      if (input.wasPressed('mount')) {
        this._handleMountToggle(combat);
      }

      // 8. Horizontal Movement (affected by armor, transformation & mount)
      const absX = Math.abs(input.moveX);
      const deadzone = 0.14;
      let targetVx = 0;
      let isRunning = false;

      const speedMult =
        (armor.speedMult || 1.0) *
        (this.transformed ? 1.25 : 1.0) *
        (this.mountedCreature ? (this.mountedCreature.kind === 'horse' ? 1.55 : 1.35) : 1.0);

      if (absX > deadzone && !isDefending && this.state !== 'transform') {
        this.facing = input.moveX > 0 ? 1 : -1;
        const clampedMag = Math.min(1, absX);
        isRunning = input.magnitude >= cfg.RUN_THRESHOLD;

        if (holdingDown && this.grounded && !this.mountedCreature) {
          targetVx = Math.sign(input.moveX) * (cfg.WALK_SPEED * 0.45 * speedMult);
        } else {
          const normalized = (clampedMag - deadzone) / (1 - deadzone);
          const baseSpd = isRunning
            ? cfg.WALK_SPEED + (cfg.RUN_SPEED - cfg.WALK_SPEED) * normalized
            : cfg.WALK_SPEED * Math.max(0.45, normalized * 1.15);
          targetVx = Math.sign(input.moveX) * baseSpd * speedMult;
        }
      }

      const accel = this.grounded
        ? (targetVx !== 0 ? cfg.GROUND_ACCEL : cfg.GROUND_DECEL)
        : (targetVx !== 0 ? cfg.AIR_ACCEL : cfg.AIR_DECEL);

      if (this.vx < targetVx) {
        this.vx = Math.min(targetVx, this.vx + accel * dt);
      } else if (this.vx > targetVx) {
        this.vx = Math.max(targetVx, this.vx - accel * dt);
      }

      // Drop through one-way platforms (Down + Jump on oneway)
      const wantDropThrough =
        holdingDown &&
        input.wasPressed('jump') &&
        this.grounded &&
        this.standingPlatformType === 'oneway' &&
        !this.mountedCreature;

      if (wantDropThrough) {
        this.dropThroughTimer = 0.22;
        this.jumpBufferTimer = 0;
        this.grounded = false;
        this.y += 4;
      }

      // Jump / Sustained Wing Flight / Dragon Flight
      const canFly = this.wingsActive || this.transformed || (this.mountedCreature && this.mountedCreature.kind === 'dragon');
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && !wantDropThrough) {
        const jumpMult = this.mountedCreature && this.mountedCreature.kind === 'horse' ? 1.18 : 1.0;
        this.vy = cfg.JUMP_VELOCITY * jumpMult;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.state = 'jump';
        this.stateTimer = 0;
        Umbra.audio.playJump();
      } else if (canFly && input.wasPressed('jump') && !this.grounded) {
        this.vy = Math.min(this.vy, -380);
        this.state = 'jump';
        Umbra.audio.playWhoosh(280);
        if (this.particles) {
          this.particles.emitBurst(this.getCenterX(), this.y + this.height * 0.7, 7, {
            color: this.transformed ? '#fbbf24' : '#a855f7',
            speedMin: 40,
            speedMax: 120
          });
        }
      }

      if (canFly && !this.grounded) {
        // True directional aerial flight when Wings / Transformation / Dragon are active
        const flyUp = input.isDown('jump') || input.moveY < -0.35;
        const flyDown = input.moveY > 0.45;
        if (flyUp) {
          this.vy += (-360 - this.vy) * Math.min(1, dt * 8.5);
          if (this.particles && Math.random() < dt * 16) {
            this.particles.spawn({
              x: this.getCenterX() - this.facing * 12,
              y: this.y + this.height * 0.55,
              vx: -this.facing * 45,
              vy: 60,
              size: 3,
              life: 0.25,
              color: this.transformed ? '#fbbf24' : '#a855f7',
              alpha: 0.65,
              glow: true
            });
          }
        } else if (flyDown) {
          this.vy += (380 - this.vy) * Math.min(1, dt * 8.5);
        } else {
          // Smooth aerial hover so player can shoot arrows cleanly from mid-air!
          this.vy += (38 - this.vy) * Math.min(1, dt * 6.5);
        }
      } else {
        if (input.wasReleased('jump') && this.vy < -180) {
          this.vy *= cfg.JUMP_CUT_MULTIPLIER;
        }
        const grav = Umbra.CONFIG.GRAVITY;
        this.vy = Math.min(Umbra.CONFIG.MAX_FALL_SPEED, this.vy + grav * dt);
      }

      stage.resolveEntityPhysics(this, dt, wantDropThrough);

      if (!this.wasGrounded && this.grounded) {
        this.landTimer = 0.11;
        Umbra.audio.playLand();
      }

      this._updateStateMachine(isRunning, holdingDown, isDefending);

      // Update Summon / Mount
      if (this.mountedCreature) {
        this.mountedCreature.syncWithMountedPlayer(this, dt);
      } else if (this.summonedCreature) {
        this.summonedCreature.updateAsAlly(dt, stage, this, enemies, combat);
      }

      // Footsteps
      if (this.grounded && !this.mountedCreature && (this.state === 'walk' || this.state === 'run')) {
        this.stepSoundTimer -= dt;
        const interval = this.state === 'run' ? 0.24 : 0.4;
        if (this.stepSoundTimer <= 0) {
          this.stepSoundTimer = interval;
          Umbra.audio.playStep(this.state === 'run');
        }
      }

      this.renderer.updateCape(this, dt);
    }

    _executeMeleeAttack(enemies, combat, pickups) {
      const weapon = this.getEquippedWeapon();
      const style = this.getCombatStyle();
      const isFinisher = this.comboStep === 2;
      const dmgMult = (this.transformed ? 1.45 : 1.0) * style.damageMult * (isFinisher ? 1.45 : 1.0);
      const dmg = Math.round((weapon.damage + this.stats.level * 4) * dmgMult);
      const reach = Math.max(weapon.reach || 75, style.reach) + (this.stats.level - 1) * 8;

      this.attackCooldown = 0.24 / weapon.speed / style.speedMult;
      this.comboResetTimer = 0.7;
      this.state = 'attack';
      this.stateTimer = 0;

      Umbra.audio.playWhoosh(isFinisher ? 180 : 250);

      // Hitbox in front of protagonist
      const hitX = this.facing > 0 ? this.getCenterX() - 10 : this.getCenterX() - reach;
      const hitY = this.y - 10;
      const hitH = this.height + 20;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) continue;
        if (e.x < hitX + reach && e.x + e.width > hitX && e.y < hitY + hitH && e.y + e.height > hitY) {
          e.takeDamage(dmg, {
            knockX: this.facing * (isFinisher ? 260 : 140),
            isSpecial: isFinisher || this.transformed,
            source: 'melee',
            combat,
            player: this,
            pickups
          });
          if (weapon.lifesteal) {
            this.heal(weapon.lifesteal, weapon.lifesteal);
          }
        }
      }

      // 3rd Combo Hit or Blood Sword triggers a Ráfaga de Sangre (Blood Burst) whose reach scales with level!
      if (combat && (isFinisher || weapon.bloodWave) && this.stats.blood >= 8) {
        this.stats.blood -= 8;
        const burstRadius = this.getBloodBurstRange();
        combat.spawnBloodBurst(
          this.getCenterX() + this.facing * 24,
          this.getCenterY() - 6,
          burstRadius,
          Math.round(dmg * 0.7),
          'player',
          '#ff1e4d',
          true
        );
      }

      this.comboStep = (this.comboStep + 1) % 3;
    }

    _executeProjectileShoot(input, combat) {
      if (!combat) return;
      const weapon = this.getEquippedWeapon();
      const isBow = weapon.category === 'bow';
      const arrow = this.getEquippedArrow();

      const useBlood = !isBow;
      if (useBlood && this.stats.blood < 4) {
        combat.addFloatingText(this.getCenterX(), this.y - 20, 'SIN SANGRE', '#fda4af', 12);
        return;
      }
      if (useBlood) this.stats.blood -= 4;

      this.shootCooldown = isBow ? 0.28 / weapon.speed : 0.22;
      this.state = 'shoot';
      this.stateTimer = 0;
      Umbra.audio.playWhoosh(390);

      // 8/360° aiming: defaults to facing horizontal, or diagonal/up if player holds aim direction
      let dirX = Math.abs(input.moveX) > 0.2 ? input.moveX : this.facing;
      let dirY = Math.abs(input.moveY) > 0.25 ? input.moveY : 0;
      const len = Math.hypot(dirX, dirY) || 1;
      dirX /= len;
      dirY /= len;

      const projSpeed = (isBow ? arrow.speed : 760) + (this.stats.level - 1) * 45;
      const maxRange = this.getProjectileRange();
      const baseDmg = isBow
        ? Math.round((weapon.damage + this.stats.level * 5) * arrow.damageMult)
        : Math.round(18 + this.stats.level * 5);

      combat.spawnProjectile({
        x: this.getCenterX() + this.facing * 20,
        y: this.getCenterY() - 12,
        vx: dirX * projSpeed,
        vy: dirY * projSpeed,
        radius: this.transformed ? 8 : 6,
        damage: Math.round(baseDmg * (this.transformed ? 1.4 : 1.0)),
        owner: 'player',
        kind: isBow ? 'arrow' : 'blood_bullet',
        color: isBow ? arrow.color : (this.transformed ? '#fbbf24' : '#ff2e55'),
        maxRange,
        pierce: isBow ? (arrow.pierce || 1) : (this.transformed ? 2 : 1),
        explosive: isBow ? Boolean(arrow.explosive) : false,
        lifesteal: isBow ? (arrow.lifesteal || 0) : 2,
        isSpecial: this.transformed || isBow
      });
    }

    _executeShadowSkill(enemies, combat, pickups) {
      if (this.stats.shadow < 20) {
        if (combat) combat.addFloatingText(this.getCenterX(), this.y - 24, 'SOMBRA INSUFICIENTE', '#c084fc', 13);
        return;
      }
      this.stats.shadow -= 20;
      this.shadowCooldown = 1.6;
      this.shadowCloakTimer = 5.0; // Visibly wraps protagonist in orbiting shadow shroud!
      Umbra.audio.playTransformCue();

      const shadowMult = this.getArmorPerk('shadowPower') || 1.0;

      if (combat) {
        const domeRadius = 175 + (this.stats.level - 1) * 24;
        combat.spawnShadowDome(this.getCenterX(), this.getCenterY(), domeRadius, 4.5, 'player');
        combat.addFloatingText(this.getCenterX(), this.y - 32, '¡DOMO DE SOMBRA!', '#c084fc', 15);

        // Fire 3 fan Shadow Finger-Bolts!
        for (let a = -1; a <= 1; a++) {
          const ang = (this.facing > 0 ? 0 : Math.PI) + a * 0.14;
          combat.spawnProjectile({
            x: this.getCenterX() + this.facing * 20,
            y: this.getCenterY() - 10,
            vx: Math.cos(ang) * 680,
            vy: Math.sin(ang) * 680,
            radius: 7,
            damage: Math.round((24 + this.stats.level * 5) * shadowMult),
            owner: 'player',
            kind: 'shadow_bolt',
            color: '#a855f7',
            maxRange: this.getProjectileRange() + 80,
            pierce: 2,
            isSpecial: true
          });
        }

        // Open bidirectional Shadow Portals if unlocked or level >= 2
        if (this.inventory.skills.includes('skill_shadow_portals') || this.stats.level >= 2) {
          combat.spawnShadowPortals(
            this.getCenterX() + this.facing * 65,
            this.getCenterY(),
            this.getCenterX() + this.facing * 210,
            this.getCenterY() - 20,
            this.facing,
            4.5
          );
        }
      }

      if (this.particles) {
        this.particles.emitBurst(this.getCenterX(), this.getCenterY(), 24, {
          color: '#7c3aed',
          speedMin: 70,
          speedMax: 220,
          glow: true
        });
      }
    }

    _executeVampiricCharm(enemies, combat, pickups) {
      this.charmCooldown = 2.5;
      Umbra.audio.playWhoosh(320);

      const radius = 165 + (this.stats.level - 1) * 20;
      let drained = 0;

      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) continue;
        if (Math.hypot(e.getCenterX() - this.getCenterX(), e.getCenterY() - this.getCenterY()) <= radius) {
          if (!e.isBoss) e.charmedTimer = 2.6;
          e.takeDamage(16 + this.stats.level * 3, {
            knockX: 0,
            isSpecial: true,
            source: 'vampiric_charm',
            combat,
            player: this,
            pickups
          });
          drained += 1;
        }
      }

      if (drained > 0) {
        const bonus = this.inventory.skills.includes('skill_blood_regen') ? 1.6 : 1.0;
        this.heal(Math.round(12 * drained * bonus), Math.round(18 * drained * bonus));
      }

      if (combat) {
        combat.spawnBloodBurst(this.getCenterX(), this.getCenterY(), radius, 0, 'player', '#f43f5e', false);
        combat.addFloatingText(
          this.getCenterX(),
          this.y - 28,
          drained > 0 ? `¡ABSORCIÓN +${drained * 12} HP!` : 'ENCANTO VAMPÍRICO',
          '#fb7185',
          14
        );
      }
    }

    _handleSummon(combat) {
      const hasDragon = this.inventory.skills.includes('summon_dragon');
      const hasHorse = this.inventory.skills.includes('summon_horse');
      if (!hasDragon && !hasHorse) {
        if (combat) {
          combat.addFloatingText(this.getCenterX(), this.y - 26, 'Compra una criatura en la Tienda (B)', '#fbbf24', 13);
        }
        return;
      }

      if (this.mountedCreature) {
        this.mountedCreature = null;
      }

      if (this.summonedCreature) {
        if (hasDragon && hasHorse) {
          const nextKind = this.summonedCreature.kind === 'horse' ? 'dragon' : 'horse';
          this.summonedCreature = new Umbra.ShadowCreature(nextKind, this.getCenterX(), this.y);
          if (combat) {
            combat.addFloatingText(this.getCenterX(), this.y - 26, nextKind === 'dragon' ? 'DRAGÓN INVOCADO' : 'CABALLO INVOCADO', '#c084fc', 14);
          }
        } else {
          this.summonedCreature = null;
          if (combat) combat.addFloatingText(this.getCenterX(), this.y - 24, 'CRIATURA RETIRADA', '#94a3b8', 12);
        }
      } else {
        const kind = hasDragon ? 'dragon' : 'horse';
        this.summonedCreature = new Umbra.ShadowCreature(kind, this.getCenterX() - this.facing * 60, this.y);
        Umbra.audio.playTransformCue();
        if (combat) {
          combat.addFloatingText(this.getCenterX(), this.y - 28, kind === 'dragon' ? '¡DRAGÓN DE SOMBRA!' : '¡CABALLO DE SOMBRA!', '#c084fc', 15);
        }
      }
    }

    _handleMountToggle(combat) {
      if (this.mountedCreature) {
        this.mountedCreature.mounted = false;
        this.mountedCreature = null;
        if (combat) combat.addFloatingText(this.getCenterX(), this.y - 24, 'DESMONTADO', '#cbd5e1', 12);
        return;
      }
      if (!this.summonedCreature) {
        // Auto-summon if owned
        const hasDragon = this.inventory.skills.includes('summon_dragon');
        const hasHorse = this.inventory.skills.includes('summon_horse');
        if (!hasDragon && !hasHorse) {
          if (combat) combat.addFloatingText(this.getCenterX(), this.y - 26, 'Desbloquea Montura en Tienda (B)', '#fbbf24', 13);
          return;
        }
        this.summonedCreature = new Umbra.ShadowCreature(hasDragon ? 'dragon' : 'horse', this.getCenterX(), this.y);
      }
      this.mountedCreature = this.summonedCreature;
      this.mountedCreature.mounted = true;
      Umbra.audio.playWhoosh(260);
      if (combat) combat.addFloatingText(this.getCenterX(), this.y - 28, '¡COMBATE MONTADO!', '#fbbf24', 14);
    }

    _updateStateMachine(isRunning, holdingDown, isDefending) {
      if (this.hurtTimer > 0) {
        this.state = 'hurt';
        return;
      }
      if ((this.state === 'attack' || this.state === 'shoot') && this.stateTimer < 0.22) {
        return;
      }
      if (this.state === 'transform' && this.stateTimer < 0.45) {
        return;
      }

      if (!this.grounded) {
        this.state = this.vy < 40 ? 'jump' : 'fall';
      } else if (isDefending) {
        this.state = 'defend';
      } else if (holdingDown && Math.abs(this.vx) < 80) {
        this.state = 'crouch';
      } else if (this.landTimer > 0 && Math.abs(this.vx) < 90) {
        this.state = 'land';
      } else if (Math.abs(this.vx) > 25) {
        this.state = isRunning || Math.abs(this.vx) > Umbra.CONFIG.PLAYER.WALK_SPEED + 35 ? 'run' : 'walk';
      } else {
        this.state = 'idle';
      }
    }

    render(ctx, camX, camY, showDebug) {
      if (this.summonedCreature) {
        this.summonedCreature.render(ctx, camX, camY);
      }
      this.renderer.render(ctx, this, camX, camY);

      if (showDebug) {
        ctx.save();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(this.x - camX, this.y - camY, this.width, this.height);
        ctx.restore();
      }
    }
  }

  Umbra.Player = Player;
})(window);
