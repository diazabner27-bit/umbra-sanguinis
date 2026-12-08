/**
 * Gothic Dark-Fantasy Stage Engine — 3 Acts:
 * Act I: Defensa de la Tierra (Dalki)
 * Act II: Dominio de los Vampiros (Thanatos)
 * Act III: El Trono de la Muerte (Ejército previo + Primum Mortus)
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class Stage {
    constructor(particles, actNumber = 1) {
      this.particles = particles;
      this.time = 0;
      this.loadAct(actNumber);
    }

    loadAct(actNumber) {
      this.act = actNumber;
      this.spawnPoint = { x: 180, y: 610 };
      this.width = actNumber === 3 ? 5400 : 4600;
      this.height = 900;
      this.groundY = 740;
      this.bossSpawned = false;
      this.boss = null;
      this.portalActive = false;

      if (actNumber === 1) {
        this.name = 'ACTO I: DEFENSA DE LA TIERRA';
        this.skyTop = '#07040c';
        this.skyMid = '#15081d';
        this.skyLow = '#280b21';
        this.moonColor = '#e11d48';
      } else if (actNumber === 2) {
        this.name = 'ACTO II: DOMINIO DE LOS VAMPIROS';
        this.skyTop = '#09030b';
        this.skyMid = '#1f071b';
        this.skyLow = '#3a0a24';
        this.moonColor = '#be123c';
      } else {
        this.name = 'ACTO III: EL TRONO DE LA MUERTE';
        this.skyTop = '#040208';
        this.skyMid = '#130726';
        this.skyLow = '#240b42';
        this.moonColor = '#9333ea';
      }

      // Platforms & Terrain
      this.platforms = [
        { x: 0, y: 740, w: 2260, h: 180, type: 'solid', style: 'basalt' },
        { x: 2420, y: 740, w: this.width - 2420, h: 180, type: 'solid', style: 'basalt' },

        { x: 460, y: 615, w: 230, h: 22, type: 'oneway', style: 'gothic_ledge' },
        { x: 760, y: 505, w: 260, h: 22, type: 'oneway', style: 'gothic_ledge' },
        { x: 1120, y: 600, w: 240, h: 22, type: 'oneway', style: 'gothic_ledge' },
        { x: 1470, y: 510, w: 320, h: 30, type: 'solid', style: 'stone_bridge' },
        { x: 1880, y: 610, w: 220, h: 22, type: 'oneway', style: 'gothic_ledge' },
        { x: 2200, y: 660, w: 280, h: 24, type: 'oneway', style: 'gothic_ledge' },
        { x: 2620, y: 615, w: 240, h: 22, type: 'oneway', style: 'gothic_ledge' },
        { x: 2940, y: 495, w: 280, h: 22, type: 'oneway', style: 'gothic_ledge' },
        { x: 3320, y: 585, w: 340, h: 32, type: 'solid', style: 'stone_bridge' },
        { x: 3760, y: 470, w: 240, h: 22, type: 'oneway', style: 'gothic_ledge' }
      ];

      this.braziers = [
        { x: 180, y: 740, color: '#ff3358' },
        { x: 640, y: 740, color: '#a855f7' },
        { x: 900, y: 505, color: '#ff3358' },
        { x: 1380, y: 740, color: '#ff3358' },
        { x: 1630, y: 510, color: '#a855f7' },
        { x: 2140, y: 740, color: '#ff3358' },
        { x: 2540, y: 740, color: '#a855f7' },
        { x: 3080, y: 495, color: '#ff3358' },
        { x: 3490, y: 585, color: '#ff3358' },
        { x: 3980, y: 740, color: '#a855f7' },
        { x: this.width - 360, y: 740, color: '#ff3358' }
      ];

      this.ambientMotes = [];
      for (let i = 0; i < 70; i++) {
        this.ambientMotes.push({
          x: Math.random() * this.width,
          y: 120 + Math.random() * 640,
          r: 1 + Math.random() * 2.2,
          speedX: -12 - Math.random() * 24,
          speedY: -4 + Math.random() * 10,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() > 0.35 ? 'rgba(255, 75, 110, 0.45)' : 'rgba(180, 120, 255, 0.4)'
        });
      }
    }

    createEnemiesForAct() {
      const E = Umbra.Enemy;
      const list = [];

      if (this.act === 1) {
        // ACT I: Path enemies + Dalki's minions + Boss Dalki at end!
        list.push(
          new E({ x: 580, y: 660, kind: 'ghoul', name: 'Espectro Carmesí', hp: 55, damage: 10, speed: 125, xp: 35, crystals: 10, crystalCount: 2 }),
          new E({ x: 860, y: 430, kind: 'cultist', name: 'Cultista Oscuro', hp: 50, damage: 12, speed: 95, xp: 40, crystals: 12, crystalCount: 2 }),
          new E({ x: 1050, y: 660, kind: 'beast', name: 'Bestia Sombría', hp: 80, damage: 14, speed: 155, xp: 45, crystals: 14, crystalCount: 2 }),
          new E({ x: 1580, y: 430, kind: 'ghoul', name: 'Espectro Vigilante', hp: 65, damage: 11, speed: 135, xp: 40, crystals: 12, crystalCount: 2 }),
          new E({ x: 1960, y: 660, kind: 'dalki_minion', name: 'Súbdito de Dalki', hp: 110, damage: 16, speed: 120, xp: 55, crystals: 16, crystalCount: 3 }),
          new E({ x: 2660, y: 660, kind: 'beast', name: 'Bestia del Abismo', hp: 95, damage: 15, speed: 165, xp: 50, crystals: 15, crystalCount: 3 }),
          new E({ x: 3040, y: 410, kind: 'cultist', name: 'Hechicero de Sangre', hp: 70, damage: 15, speed: 100, xp: 55, crystals: 18, crystalCount: 3 }),
          new E({ x: 3440, y: 500, kind: 'dalki_minion', name: 'Guardia Escamado', hp: 125, damage: 18, speed: 125, xp: 65, crystals: 20, crystalCount: 3 }),
          new E({ x: 3820, y: 660, kind: 'wraith', name: 'Espectro Alado', isFlying: true, hp: 75, damage: 14, speed: 150, xp: 55, crystals: 18, crystalCount: 3 })
        );
        this.boss = new Umbra.BossDalki(4280, 600);
        list.push(this.boss);
      } else if (this.act === 2) {
        // ACT II: Dominio de los Vampiros + Boss Thanatos
        list.push(
          new E({ x: 560, y: 660, kind: 'cultist', name: 'Acólito Carmesí', hp: 90, damage: 16, speed: 115, xp: 60, crystals: 18, crystalCount: 3 }),
          new E({ x: 960, y: 660, kind: 'wraith', name: 'Gárgola Sombría', isFlying: true, hp: 110, damage: 18, speed: 170, xp: 65, crystals: 20, crystalCount: 3 }),
          new E({ x: 1480, y: 430, kind: 'dalki_minion', name: 'Caballero Vampiro', hp: 155, damage: 20, speed: 145, xp: 75, crystals: 24, crystalCount: 3 }),
          new E({ x: 2050, y: 660, kind: 'beast', name: 'Sabueso Nocturno', hp: 130, damage: 18, speed: 185, xp: 70, crystals: 22, crystalCount: 3 }),
          new E({ x: 2700, y: 660, kind: 'cultist', name: 'Sacerdote de Sangre', hp: 115, damage: 19, speed: 120, xp: 75, crystals: 25, crystalCount: 3 }),
          new E({ x: 3380, y: 500, kind: 'giant_beast', name: 'Bestia Carmesí Mayor', width: 68, height: 96, hp: 230, damage: 24, speed: 135, xp: 110, crystals: 35, crystalCount: 4 }),
          new E({ x: 3780, y: 390, kind: 'wraith', name: 'Sombra Voladora', isFlying: true, hp: 120, damage: 19, speed: 175, xp: 75, crystals: 25, crystalCount: 3 })
        );
        this.boss = new Umbra.BossThanatos(4280, 620);
        list.push(this.boss);
      } else {
        // ACT III: Extensive Pre-Boss Army + Primum Mortus
        const armySpots = [
          { x: 520, kind: 'ghoul', hp: 110 },
          { x: 740, kind: 'cultist', hp: 120 },
          { x: 980, kind: 'beast', hp: 150 },
          { x: 1250, kind: 'wraith', hp: 135, fly: true },
          { x: 1580, kind: 'dalki_minion', hp: 190 },
          { x: 1920, kind: 'giant_beast', hp: 280 },
          { x: 2550, kind: 'cultist', hp: 140 },
          { x: 2820, kind: 'dalki_minion', hp: 210 },
          { x: 3120, kind: 'wraith', hp: 155, fly: true },
          { x: 3420, kind: 'giant_beast', hp: 320 },
          { x: 3760, kind: 'dalki_minion', hp: 240 },
          { x: 4050, kind: 'wraith', hp: 170, fly: true },
          { x: 4320, kind: 'giant_beast', hp: 360 }
        ];
        for (const s of armySpots) {
          list.push(new E({
            x: s.x,
            y: s.fly ? 460 : 620,
            kind: s.kind,
            name: s.kind === 'giant_beast' ? 'Coloso del Trono' : 'Legión de la Muerte',
            width: s.kind === 'giant_beast' ? 70 : 46,
            height: s.kind === 'giant_beast' ? 98 : 74,
            isFlying: Boolean(s.fly),
            hp: s.hp,
            damage: 22,
            speed: s.fly ? 185 : 155,
            xp: 90,
            crystals: 28,
            crystalCount: 3
          }));
        }
        this.boss = new Umbra.BossPrimumMortus(5040, 600);
        list.push(this.boss);
      }

      return list;
    }

    update(dt) {
      this.time += dt;

      if (this.boss && !this.boss.alive) {
        this.portalActive = true;
      }

      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        m.x += m.speedX * dt;
        m.y += (m.speedY + Math.sin(this.time * 1.4 + m.phase) * 8) * dt;
        if (m.x < 0) m.x += this.width;
        if (m.y < 80) m.y = 730;
        if (m.y > 760) m.y = 90;
      }

      if (this.particles && Math.random() < dt * 18) {
        const b = this.braziers[Math.floor(Math.random() * this.braziers.length)];
        this.particles.spawn({
          x: b.x + (Math.random() - 0.5) * 12,
          y: b.y - 46,
          vx: (Math.random() - 0.5) * 26,
          vy: -38 - Math.random() * 48,
          gravity: -15,
          size: 2.8,
          endSize: 0.4,
          life: 0.6 + Math.random() * 0.5,
          color: b.color,
          alpha: 0.85,
          glow: true
        });
      }
    }

    resolveEntityPhysics(entity, dt, dropThrough) {
      const prevBottom = entity.y + entity.height;
      entity.wasGrounded = entity.grounded;
      entity.grounded = false;
      entity.standingPlatformType = null;

      entity.x += entity.vx * dt;
      if (entity.x < 16) {
        entity.x = 16;
        entity.vx = 0;
      } else if (entity.x + entity.width > this.width - 16) {
        entity.x = this.width - 16 - entity.width;
        entity.vx = 0;
      }

      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (p.type !== 'solid') continue;
        if (this._overlaps(entity.x, entity.y, entity.width, entity.height, p.x, p.y, p.w, p.h)) {
          if (entity.vx > 0) {
            entity.x = p.x - entity.width;
            entity.vx = 0;
          } else if (entity.vx < 0) {
            entity.x = p.x + p.w;
            entity.vx = 0;
          }
        }
      }

      entity.y += entity.vy * dt;
      const newBottom = entity.y + entity.height;

      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        const horizOverlap = entity.x + entity.width > p.x + 2 && entity.x < p.x + p.w - 2;
        if (!horizOverlap) continue;

        if (p.type === 'oneway') {
          if (dropThrough || entity.dropThroughTimer > 0) continue;
          if (entity.vy >= 0 && prevBottom <= p.y + 8 && newBottom >= p.y) {
            entity.y = p.y - entity.height;
            entity.vy = 0;
            entity.grounded = true;
            entity.standingPlatformType = 'oneway';
          }
        } else if (p.type === 'solid') {
          if (this._overlaps(entity.x, entity.y, entity.width, entity.height, p.x, p.y, p.w, p.h)) {
            if (entity.vy >= 0 && prevBottom <= p.y + 20) {
              entity.y = p.y - entity.height;
              entity.vy = 0;
              entity.grounded = true;
              entity.standingPlatformType = 'solid';
            } else if (entity.vy < 0) {
              entity.y = p.y + p.h;
              entity.vy = 0;
            }
          }
        }
      }

      if (entity.y > this.height + 90) {
        if (entity.isPlayer) {
          entity.fellInAbyss = true;
        } else {
          entity.x = Math.max(200, entity.x - 240);
          entity.y = 420;
          entity.vx = 0;
          entity.vy = 0;
        }
      }
    }

    _overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    renderBackground(ctx, camX, camY, viewW, viewH) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      skyGrad.addColorStop(0, this.skyTop);
      skyGrad.addColorStop(0.5, this.skyMid);
      skyGrad.addColorStop(0.85, this.skyLow);
      skyGrad.addColorStop(1, '#120713');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      const moonX = viewW * 0.72 - camX * 0.04;
      const moonY = viewH * 0.22 - camY * 0.03;
      const moonR = Math.min(viewW, viewH) * 0.13;

      const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.1);
      halo.addColorStop(0, this.act === 3 ? 'rgba(147, 51, 234, 0.35)' : 'rgba(225, 29, 72, 0.34)');
      halo.addColorStop(1, 'rgba(10, 4, 15, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      const moonGrad = ctx.createRadialGradient(moonX - moonR * 0.25, moonY - moonR * 0.25, moonR * 0.1, moonX, moonY, moonR);
      moonGrad.addColorStop(0, '#ffd6df');
      moonGrad.addColorStop(0.45, this.moonColor);
      moonGrad.addColorStop(1, '#2b0616');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      this._renderSpiresLayer(ctx, camX * 0.18, viewW, viewH);
      this._renderRuinsLayer(ctx, camX * 0.42, camY * 0.25, viewW, viewH);
      this._renderFenceLayer(ctx, camX * 0.72, camY * 0.7, viewW);
    }

    _renderSpiresLayer(ctx, offsetX, viewW, viewH) {
      const baseH = viewH * 0.78;
      ctx.fillStyle = '#110818';
      const tileW = 480;
      const start = Math.floor(offsetX / tileW) - 1;
      const end = start + Math.ceil(viewW / tileW) + 3;

      for (let i = start; i < end; i++) {
        const x = i * tileW - offsetX;
        ctx.beginPath();
        ctx.moveTo(x, viewH);
        ctx.lineTo(x, baseH - 70);
        ctx.lineTo(x + 70, baseH - 185);
        ctx.lineTo(x + 120, baseH - 95);
        ctx.lineTo(x + 165, baseH - 120);
        ctx.lineTo(x + 185, baseH - 270);
        ctx.lineTo(x + 205, baseH - 120);
        ctx.lineTo(x + 275, baseH - 150);
        ctx.lineTo(x + 340, baseH - 220);
        ctx.lineTo(x + 410, baseH - 105);
        ctx.lineTo(x + tileW, baseH - 70);
        ctx.lineTo(x + tileW, viewH);
        ctx.closePath();
        ctx.fill();
      }
    }

    _renderRuinsLayer(ctx, offsetX, offsetY, viewW, viewH) {
      const floorY = Math.min(viewH * 0.92, 680 - offsetY);
      const span = 380;
      const start = Math.floor(offsetX / span) - 1;
      const end = start + Math.ceil(viewW / span) + 3;

      ctx.fillStyle = '#170b21';
      for (let i = start; i < end; i++) {
        const x = i * span - offsetX;
        ctx.fillRect(x + 30, floorY - 220, 26, 260);
        ctx.fillRect(x + 160, floorY - 190, 26, 230);
        ctx.beginPath();
        ctx.moveTo(x + 30, floorY - 170);
        ctx.quadraticCurveTo(x + 108, floorY - 265, x + 186, floorY - 170);
        ctx.lineTo(x + 186, floorY - 145);
        ctx.quadraticCurveTo(x + 108, floorY - 225, x + 30, floorY - 145);
        ctx.closePath();
        ctx.fill();
      }
    }

    _renderFenceLayer(ctx, offsetX, offsetY, viewW) {
      const groundScreenY = this.groundY - offsetY;
      const spacing = 42;
      const start = Math.floor(offsetX / spacing) - 1;
      const end = start + Math.ceil(viewW / spacing) + 2;

      ctx.strokeStyle = 'rgba(28, 15, 38, 0.9)';
      ctx.fillStyle = 'rgba(28, 15, 38, 0.9)';
      ctx.lineWidth = 3;
      ctx.fillRect(0, groundScreenY - 46, viewW, 5);

      for (let i = start; i < end; i++) {
        const x = i * spacing - offsetX;
        ctx.beginPath();
        ctx.moveTo(x, groundScreenY);
        ctx.lineTo(x, groundScreenY - 58);
        ctx.stroke();
      }
    }

    renderWorld(ctx, camX, camY, viewW, viewH) {
      for (let i = 0; i < this.braziers.length; i++) {
        const b = this.braziers[i];
        const bx = b.x - camX;
        const by = b.y - camY;
        if (bx < -180 || bx > viewW + 180) continue;

        const flicker = 0.86 + Math.sin(this.time * 13 + i * 2.1) * 0.14;
        const glow = ctx.createRadialGradient(bx, by - 48, 4, bx, by - 48, 130 * flicker);
        glow.addColorStop(0, b.color === '#ff3358' ? 'rgba(255, 50, 90, 0.42)' : 'rgba(168, 85, 247, 0.38)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by - 48, 130 * flicker, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1e1627';
        ctx.fillRect(bx - 5, by - 42, 10, 42);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(bx - 8, by - 44);
        ctx.quadraticCurveTo(bx, by - 72 * flicker, bx + 8, by - 44);
        ctx.closePath();
        ctx.fill();
      }

      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        const px = p.x - camX;
        const py = p.y - camY;
        if (px + p.w < -40 || px > viewW + 40) continue;

        if (p.style === 'basalt') {
          const gGrad = ctx.createLinearGradient(0, py, 0, py + p.h);
          gGrad.addColorStop(0, '#271a31');
          gGrad.addColorStop(0.18, '#170f20');
          gGrad.addColorStop(1, '#08050c');
          ctx.fillStyle = gGrad;
          ctx.fillRect(px, py, p.w, p.h);
          ctx.fillStyle = '#3b294a';
          ctx.fillRect(px, py, p.w, 8);
          ctx.fillStyle = 'rgba(184, 29, 58, 0.55)';
          ctx.fillRect(px, py + 8, p.w, 2);
        } else {
          ctx.fillStyle = '#2d1e3b';
          ctx.fillRect(px, py, p.w, p.h);
          ctx.fillStyle = '#533969';
          ctx.fillRect(px, py, p.w, 5);
        }
      }

      // Act Victory Portal at the end of the arena after defeating Boss!
      if (this.portalActive) {
        const px = this.width - 140 - camX;
        const py = this.groundY - 70 - camY;
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.fillStyle = 'rgba(147, 51, 234, 0.45)';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.ellipse(px, py, 32, 62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText(this.act < 3 ? 'PORTAL AL SIGUIENTE ACTO' : '¡TRONO CONQUISTADO!', px, py - 76);
        ctx.restore();
      }
    }

    renderForegroundAtmosphere(ctx, camX, camY, viewW, viewH) {
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        const sx = m.x - camX;
        const sy = m.y - camY;
        if (sx < -10 || sx > viewW + 10 || sy < -10 || sy > viewH + 10) continue;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(sx, sy, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  Umbra.Stage = Stage;
})(window);
