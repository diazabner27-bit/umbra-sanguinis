/**
 * Articulated 2D Vampire Protagonist Renderer.
 * Renders:
 * - Dynamic flowing cape, armor palettes & perks (Invisible stealth, Spiked, Archangelic)
 * - Manifested Vampire / Shadow / Archangelic Wings (when O is active or Transformed)
 * - Visible Shadow Shroud orbiting tendrils (when Shadow skill L is active)
 * - Equipped Sword, Spear, or Bow in hand with combo slash arcs
 * - Distinct Transformation visuals (Vampiric Unleashed & Archangelic Form)
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class PlayerRenderer {
    constructor() {
      this.capeNodes = [
        { x: 0, y: 0 },
        { x: -10, y: 18 },
        { x: -18, y: 38 },
        { x: -24, y: 56 }
      ];
    }

    updateCape(player, dt) {
      const anchorX = player.getCenterX() - player.facing * 6;
      const anchorY = player.y + (player.state === 'crouch' ? 24 : 20);

      this.capeNodes[0].x = anchorX;
      this.capeNodes[0].y = anchorY;

      const windX = -player.facing * 36 - player.vx * 0.22;
      const flutter = Math.sin(player.animTime * (player.state === 'run' ? 14 : 4.5)) * (player.state === 'run' ? 28 : 9);

      for (let i = 1; i < this.capeNodes.length; i++) {
        const prev = this.capeNodes[i - 1];
        const curr = this.capeNodes[i];

        curr.x += (windX + flutter * (i * 0.35)) * dt * 2.5;
        curr.y += (145 - Math.min(90, Math.abs(player.vy) * 0.12)) * dt;

        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const segLen = player.state === 'crouch' ? 12 : 17;
        curr.x = prev.x + (dx / dist) * segLen;
        curr.y = prev.y + (dy / dist) * segLen;
      }
    }

    render(ctx, player, camX, camY) {
      const cx = player.getCenterX() - camX;
      const bottomY = player.y + player.height - camY;
      const t = player.animTime;
      const st = player.state;
      const armor = player.getEquippedArmor();
      const weapon = player.getEquippedWeapon();
      const isTransformed = player.transformed;
      const isArchangel = isTransformed && player.canUseArchangel();

      // Ground contact shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      const shadowW = st === 'crouch' ? 28 : player.grounded ? 24 : 15;
      ctx.beginPath();
      ctx.ellipse(cx, bottomY - 1, shadowW, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Flowing cape behind protagonist
      this._renderCape(ctx, player, camX, camY, armor, isTransformed);

      const pose = this._computePose(player, st, t);

      ctx.save();
      ctx.translate(cx, bottomY);
      ctx.scale(player.facing, 1);

      if (player.isStealthed()) {
        ctx.globalAlpha = 0.35;
      }

      // Scale slightly larger when transformed for palpable physical power!
      if (isTransformed) {
        ctx.scale(1.12, 1.12);
      }

      // 1. Wings (when Wings [O] toggled ON or Transformed [T])
      if (player.wingsActive || isTransformed) {
        this._renderWings(ctx, t, isTransformed, isArchangel, player.grounded);
      }

      // 2. Transformation Halo & Aura
      if (isTransformed) {
        this._renderTransformAura(ctx, t, isArchangel);
      }

      // 3. Guard Shield Ward
      if (st === 'defend') {
        this._renderGuardWard(ctx, t);
      }

      if (player.hurtTimer > 0 && Math.floor(player.hurtTimer * 24) % 2 === 0) {
        ctx.filter = 'brightness(1.7) saturate(1.6)';
      }

      ctx.translate(0, pose.hipOffsetY);
      ctx.rotate(pose.bodyLean);

      // Back Arm
      this._drawArm(ctx, -5, -48 + pose.torsoY, pose.backShoulder, pose.backElbow, true, null, armor);

      // Back Leg (tucked when mounted!)
      if (!player.mountedCreature) {
        this._drawLeg(ctx, -4, -28 + pose.hipY, pose.backHip, pose.backKnee, true, armor);
      }

      // Torso (Armor palette + Spikes if Spiked Armor + Transformed runes)
      this._drawTorso(ctx, pose.torsoY, armor, isTransformed, isArchangel);

      // Front Leg
      if (!player.mountedCreature) {
        this._drawLeg(ctx, 4, -28 + pose.hipY, pose.frontHip, pose.frontKnee, false, armor);
      } else {
        // Riding seated leg
        this._drawLeg(ctx, 4, -26 + pose.hipY, 0.85, 0.75, false, armor);
      }

      // Head, Hair & Glowing Eyes
      this._drawHead(ctx, pose.torsoY, pose.headTilt, t, st, isTransformed, isArchangel);

      // Front Arm + Equipped Weapon + Attack Slash Arc
      this._drawArm(
        ctx,
        6,
        -48 + pose.torsoY,
        pose.frontShoulder,
        pose.frontElbow,
        false,
        weapon,
        armor,
        st === 'attack',
        player.comboStep,
        isTransformed
      );

      ctx.restore();

      // 4. Shadow Cloak Swirl Overlay (when Shadow skill [L] is active!)
      if (player.shadowCloakTimer > 0) {
        this._renderShadowShroud(ctx, cx, bottomY - 42, t, player.shadowCloakTimer);
      }
    }

    _renderWings(ctx, t, isTransformed, isArchangel, grounded) {
      const flapSpeed = grounded ? 3.5 : 11.5;
      const flap = Math.sin(t * flapSpeed) * (grounded ? 8 : 22);

      ctx.save();
      ctx.translate(-8, -48);

      if (isArchangel) {
        // Dark Archangelic Wings: obsidian-violet + golden crimson-tipped pinions
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
        for (let w = 0; w < 2; w++) {
          ctx.save();
          ctx.scale(w === 0 ? 1 : 0.82, w === 0 ? 1 : 0.85);
          ctx.rotate((w === 0 ? -0.15 : 0.08) + flap * 0.012);

          const wGrad = ctx.createLinearGradient(0, 0, -72, -36);
          wGrad.addColorStop(0, '#1e0b36');
          wGrad.addColorStop(0.55, '#881337');
          wGrad.addColorStop(1, '#fbbf24');
          ctx.fillStyle = wGrad;

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-36, -42 + flap, -76, -28 + flap);
          ctx.lineTo(-56, -8 + flap * 0.6);
          ctx.lineTo(-68, 6 + flap * 0.4);
          ctx.lineTo(-42, 12);
          ctx.lineTo(-50, 24);
          ctx.lineTo(-16, 16);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Bat-like Vampire Shadow & Crimson Wings
        ctx.shadowColor = isTransformed ? '#ff2e55' : '#6d28d9';
        ctx.shadowBlur = 12;

        // Wing membrane
        const memGrad = ctx.createLinearGradient(0, -10, -64, 18);
        memGrad.addColorStop(0, 'rgba(28, 12, 42, 0.94)');
        memGrad.addColorStop(1, isTransformed ? 'rgba(190, 18, 60, 0.86)' : 'rgba(88, 28, 135, 0.8)');
        ctx.fillStyle = memGrad;

        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(-26, -30 + flap * 0.7);
        ctx.lineTo(-64, -22 + flap);
        ctx.quadraticCurveTo(-48, -2 + flap * 0.5, -52, 16 + flap * 0.4);
        ctx.quadraticCurveTo(-34, 8, -32, 22);
        ctx.quadraticCurveTo(-18, 12, -12, 20);
        ctx.closePath();
        ctx.fill();

        // Wing bones
        ctx.strokeStyle = isTransformed ? '#ff2e55' : '#94a3b8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(-26, -30 + flap * 0.7);
        ctx.lineTo(-64, -22 + flap);
        ctx.moveTo(-26, -30 + flap * 0.7);
        ctx.lineTo(-52, 16 + flap * 0.4);
        ctx.moveTo(-26, -30 + flap * 0.7);
        ctx.lineTo(-32, 22);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderShadowShroud(ctx, cx, cy, t, timer) {
      ctx.save();
      const alpha = Math.min(1, timer);
      ctx.globalAlpha = 0.8 * alpha;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 18;

      // Orbiting dark shadow ribbons wrapping around the vampire
      for (let i = 0; i < 4; i++) {
        const ang = t * 5.2 + i * (Math.PI * 0.5);
        const rx = Math.cos(ang) * 28;
        const ry = Math.sin(ang * 1.4) * 34;
        ctx.strokeStyle = i % 2 === 0 ? '#7c3aed' : '#1e0b36';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, ang, ang + 1.15);
        ctx.stroke();

        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(cx + rx, cy + ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _computePose(player, st, t) {
      const pose = {
        hipOffsetY: 0,
        hipY: 0,
        torsoY: 0,
        bodyLean: 0,
        headTilt: 0,
        frontHip: 0.1,
        frontKnee: 0.12,
        backHip: -0.1,
        backKnee: 0.14,
        frontShoulder: 0.2,
        frontElbow: -0.35,
        backShoulder: -0.2,
        backElbow: -0.25
      };

      if (player.mountedCreature) {
        pose.hipOffsetY = -12;
        pose.bodyLean = 0.08;
      }

      if (st === 'idle') {
        const breath = Math.sin(t * 2.6);
        pose.torsoY = breath * 1.4;
        pose.frontHip = 0.14;
        pose.backHip = -0.14;
        pose.frontShoulder = 0.15 + breath * 0.04;
        pose.frontElbow = -0.42;
        pose.backShoulder = -0.18 - breath * 0.03;
        pose.backElbow = -0.3;
      } else if (st === 'walk') {
        const cyc = t * 7.2;
        const s = Math.sin(cyc);
        const c = Math.cos(cyc);
        pose.hipOffsetY += Math.abs(c) * -2.5;
        pose.bodyLean = 0.06;
        pose.frontHip = s * 0.55;
        pose.frontKnee = Math.max(0.05, -c * 0.55 + 0.22);
        pose.backHip = -s * 0.55;
        pose.backKnee = Math.max(0.05, c * 0.55 + 0.22);
        pose.frontShoulder = -s * 0.45;
        pose.frontElbow = -0.45;
        pose.backShoulder = s * 0.45;
        pose.backElbow = -0.35;
      } else if (st === 'run') {
        const cyc = t * 13.5;
        const s = Math.sin(cyc);
        const c = Math.cos(cyc);
        pose.hipOffsetY += Math.abs(c) * -5.5;
        pose.bodyLean = 0.24;
        pose.headTilt = -0.12;
        pose.frontHip = s * 0.92;
        pose.frontKnee = Math.max(0.1, -c * 0.95 + 0.35);
        pose.backHip = -s * 0.92;
        pose.backKnee = Math.max(0.1, c * 0.95 + 0.35);
        pose.frontShoulder = -s * 0.85 + 0.15;
        pose.frontElbow = -0.95;
        pose.backShoulder = s * 0.85 - 0.1;
        pose.backElbow = -0.85;
      } else if (st === 'crouch') {
        pose.hipOffsetY = 16;
        pose.bodyLean = 0.18;
        pose.frontHip = 0.78;
        pose.frontKnee = 1.25;
        pose.backHip = -0.55;
        pose.backKnee = 1.1;
        pose.frontShoulder = 0.45;
        pose.frontElbow = -0.9;
        pose.backShoulder = -0.35;
        pose.backElbow = -0.6;
      } else if (st === 'jump') {
        pose.bodyLean = 0.12;
        pose.frontHip = 0.72;
        pose.frontKnee = 1.05;
        pose.backHip = -0.32;
        pose.backKnee = 0.55;
        pose.frontShoulder = -0.85;
        pose.frontElbow = -0.55;
        pose.backShoulder = 0.65;
        pose.backElbow = -0.45;
      } else if (st === 'fall') {
        pose.bodyLean = -0.05;
        pose.frontHip = 0.38;
        pose.frontKnee = 0.62;
        pose.backHip = -0.42;
        pose.backKnee = 0.45;
        pose.frontShoulder = -1.15;
        pose.frontElbow = -0.35;
        pose.backShoulder = 0.95;
        pose.backElbow = -0.35;
      } else if (st === 'land') {
        pose.hipOffsetY = 9;
        pose.bodyLean = 0.16;
        pose.frontHip = 0.55;
        pose.frontKnee = 0.95;
        pose.backHip = -0.35;
        pose.backKnee = 0.85;
        pose.frontShoulder = 0.42;
        pose.frontElbow = -0.6;
      } else if (st === 'attack') {
        const p = Math.min(1, player.stateTimer / 0.24);
        const slash = Math.sin(p * Math.PI);
        pose.bodyLean = 0.26 * slash;
        pose.frontHip = 0.48;
        pose.backHip = -0.46;
        pose.frontShoulder = player.comboStep === 2 ? -2.0 + slash * 2.8 : -1.55 + slash * 2.1;
        pose.frontElbow = -0.2;
        pose.backShoulder = -0.65;
        pose.backElbow = -0.7;
      } else if (st === 'shoot') {
        pose.bodyLean = 0.08;
        pose.frontShoulder = -1.45;
        pose.frontElbow = -0.1;
        pose.backShoulder = -1.1;
        pose.backElbow = -0.45;
      } else if (st === 'defend') {
        pose.hipOffsetY = 4;
        pose.bodyLean = -0.08;
        pose.frontHip = 0.32;
        pose.backHip = -0.34;
        pose.frontShoulder = -0.95;
        pose.frontElbow = -1.25;
        pose.backShoulder = -0.55;
        pose.backElbow = -1.0;
      } else if (st === 'hurt') {
        pose.bodyLean = -0.28;
        pose.headTilt = -0.22;
      } else if (st === 'transform') {
        pose.hipOffsetY = -6 + Math.sin(t * 16) * 2;
        pose.bodyLean = -0.14;
        pose.headTilt = -0.25;
        pose.frontShoulder = -1.35;
        pose.frontElbow = -0.4;
        pose.backShoulder = 1.25;
        pose.backElbow = -0.4;
      }

      return pose;
    }

    _renderCape(ctx, player, camX, camY, armor, isTransformed) {
      const n = this.capeNodes;
      const x0 = n[0].x - camX;
      const y0 = n[0].y - camY;
      const x1 = n[1].x - camX;
      const y1 = n[1].y - camY;
      const x2 = n[2].x - camX;
      const y2 = n[2].y - camY;
      const x3 = n[3].x - camX;
      const y3 = n[3].y - camY;
      const f = player.facing;

      ctx.save();
      if (player.isStealthed()) ctx.globalAlpha = 0.3;

      ctx.fillStyle = isTransformed ? '#9f1239' : armor.trim || '#5f0d1f';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1 - f * 5, y1, x3 - f * 10, y3 + 4);
      ctx.lineTo(x3 + f * 11, y3 - 2);
      ctx.quadraticCurveTo(x2 + f * 10, y2, x0 + f * 6, y0 + 8);
      ctx.closePath();
      ctx.fill();

      const cloakGrad = ctx.createLinearGradient(x0, y0, x3, y3);
      cloakGrad.addColorStop(0, armor.primary || '#130b1c');
      cloakGrad.addColorStop(0.65, '#1d1029');
      cloakGrad.addColorStop(1, '#09050e');
      ctx.fillStyle = cloakGrad;
      ctx.beginPath();
      ctx.moveTo(x0 - f * 2, y0 - 2);
      ctx.quadraticCurveTo(x1 - f * 9, y1, x3 - f * 15, y3 + 6);
      ctx.lineTo(x3 - f * 2, y3 + 1);
      ctx.lineTo(x3 + f * 6, y3 + 5);
      ctx.quadraticCurveTo(x2 + f * 2, y2, x0 + f * 4, y0 + 5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isTransformed ? '#fbbf24' : 'rgba(184, 29, 58, 0.55)';
      ctx.lineWidth = isTransformed ? 1.8 : 1.2;
      ctx.stroke();
      ctx.restore();
    }

    _drawTorso(ctx, torsoY, armor, isTransformed, isArchangel) {
      ctx.fillStyle = armor.trim || '#881337';
      ctx.beginPath();
      ctx.moveTo(-10, -28 + torsoY);
      ctx.lineTo(10, -28 + torsoY);
      ctx.lineTo(12, -20 + torsoY);
      ctx.lineTo(-12, -20 + torsoY);
      ctx.closePath();
      ctx.fill();

      const chestGrad = ctx.createLinearGradient(-12, -54 + torsoY, 12, -26 + torsoY);
      chestGrad.addColorStop(0, isArchangel ? '#3b1c47' : armor.primary || '#2a1f36');
      chestGrad.addColorStop(0.5, '#1a1224');
      chestGrad.addColorStop(1, '#0f0a16');
      ctx.fillStyle = chestGrad;

      ctx.beginPath();
      ctx.moveTo(-12, -52 + torsoY);
      ctx.lineTo(13, -52 + torsoY);
      ctx.lineTo(9, -27 + torsoY);
      ctx.lineTo(-9, -27 + torsoY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isTransformed ? '#fbbf24' : armor.trim || '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Chest Crest
      ctx.fillStyle = isArchangel ? '#fbbf24' : '#be123c';
      ctx.beginPath();
      ctx.moveTo(2, -48 + torsoY);
      ctx.lineTo(7, -41 + torsoY);
      ctx.lineTo(2, -33 + torsoY);
      ctx.lineTo(-3, -41 + torsoY);
      ctx.closePath();
      ctx.fill();

      // Spiked Armor visual spikes
      if (armor.thorns) {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(8, -52 + torsoY); ctx.lineTo(15, -62 + torsoY); ctx.lineTo(13, -48 + torsoY);
        ctx.moveTo(-8, -52 + torsoY); ctx.lineTo(-16, -62 + torsoY); ctx.lineTo(-12, -48 + torsoY);
        ctx.fill();
      }

      // High Collar
      ctx.fillStyle = '#1b0d24';
      ctx.strokeStyle = armor.trim || '#b81d3a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-11, -52 + torsoY);
      ctx.lineTo(-15, -66 + torsoY);
      ctx.lineTo(-3, -56 + torsoY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pauldron
      ctx.fillStyle = isTransformed ? '#581c87' : '#332542';
      ctx.beginPath();
      ctx.ellipse(3, -50 + torsoY, 10, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isTransformed ? '#fbbf24' : '#d4a656';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    _drawHead(ctx, torsoY, headTilt, t, st, isTransformed, isArchangel) {
      ctx.save();
      ctx.translate(1, -56 + torsoY);
      ctx.rotate(headTilt);

      ctx.fillStyle = '#c8bed0';
      ctx.fillRect(-3, -5, 6, 7);

      ctx.fillStyle = isTransformed ? '#f1e8f7' : '#dcd4e6';
      ctx.beginPath();
      ctx.moveTo(-7, -19);
      ctx.lineTo(7, -18);
      ctx.lineTo(9, -10);
      ctx.lineTo(5, -3);
      ctx.lineTo(-5, -3);
      ctx.lineTo(-8, -11);
      ctx.closePath();
      ctx.fill();

      // Glowing Crimson / Gold-Crimson Eyes
      ctx.save();
      ctx.shadowColor = isArchangel ? '#fbbf24' : '#ff1e4d';
      ctx.shadowBlur = isTransformed ? 15 : 9;
      ctx.fillStyle = isArchangel ? '#fde047' : '#ff2952';
      ctx.beginPath();
      ctx.ellipse(4.2, -11.5, 3.3, 1.6, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Flowing Dark Hair (or Silver-Crimson energy hair when Transformed!)
      ctx.fillStyle = isTransformed ? '#2e1042' : '#0e0914';
      ctx.beginPath();
      ctx.moveTo(-9, -12);
      ctx.quadraticCurveTo(-11, -25, 1, -25);
      ctx.quadraticCurveTo(10, -24, 9, -15);
      ctx.lineTo(4, -16);
      ctx.lineTo(1, -13);
      ctx.lineTo(-2, -16);
      ctx.lineTo(-7, -8);
      ctx.lineTo(isTransformed ? -20 : -15, -5 + Math.sin(t * 9) * 2.5);
      ctx.lineTo(-10, -11);
      ctx.closePath();
      ctx.fill();

      // Archangelic Dark-Light Crown Halo
      if (isArchangel) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -29, 12, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawLeg(ctx, originX, originY, hipAngle, kneeAngle, isBack, armor) {
      ctx.save();
      ctx.translate(originX, originY);
      ctx.rotate(hipAngle);

      ctx.fillStyle = isBack ? '#160e20' : armor.primary || '#241833';
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 9, 15, 3);
      ctx.fill();

      ctx.translate(0, 14);
      ctx.rotate(kneeAngle);

      ctx.fillStyle = isBack ? '#120b1a' : '#1f152c';
      ctx.beginPath();
      ctx.roundRect(-4, 0, 8, 13, 2);
      ctx.fill();

      ctx.fillStyle = isBack ? '#4c0d1b' : armor.trim || '#7f1229';
      ctx.fillRect(-4, 2, 8, 2.5);

      ctx.fillStyle = isBack ? '#0d0812' : '#181022';
      ctx.beginPath();
      ctx.moveTo(-4, 11);
      ctx.lineTo(8, 12);
      ctx.lineTo(9, 15);
      ctx.lineTo(-4, 15);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawArm(ctx, originX, originY, shoulderAngle, elbowAngle, isBack, weapon, armor, isAttacking, comboStep, isTransformed) {
      ctx.save();
      ctx.translate(originX, originY);
      ctx.rotate(shoulderAngle);

      ctx.fillStyle = isBack ? '#170f21' : armor.primary || '#291c38';
      ctx.beginPath();
      ctx.roundRect(-3.5, 0, 7, 13, 3);
      ctx.fill();

      ctx.translate(0, 12);
      ctx.rotate(elbowAngle);

      ctx.fillStyle = isBack ? '#120c1a' : '#231830';
      ctx.beginPath();
      ctx.roundRect(-3.2, 0, 6.4, 12, 2);
      ctx.fill();

      ctx.fillStyle = '#d6cde0';
      ctx.beginPath();
      ctx.arc(0, 13, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Draw Equipped Weapon in front hand
      if (!isBack && weapon) {
        this._drawWeapon(ctx, weapon, isAttacking, comboStep, isTransformed);
      }

      ctx.restore();
    }

    _drawWeapon(ctx, weapon, isAttacking, comboStep, isTransformed) {
      ctx.save();
      ctx.translate(0, 13);

      if (weapon.category === 'sword') {
        ctx.rotate(0.4);
        ctx.fillStyle = '#d4a656';
        ctx.fillRect(-4, -2, 8, 3);
        ctx.fillStyle = weapon.color || '#cbd5e1';
        const bladeLen = weapon.id === 'sword_greatsword' ? 42 : 32;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(2, 0);
        ctx.lineTo(1.5, bladeLen);
        ctx.lineTo(0, bladeLen + 7);
        ctx.lineTo(-1.5, bladeLen);
        ctx.closePath();
        ctx.fill();
      } else if (weapon.category === 'spear') {
        ctx.rotate(0.2);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-1.5, -22, 3, 66);
        ctx.fillStyle = weapon.color || '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(0, 56);
        ctx.lineTo(-4, 42);
        ctx.lineTo(4, 42);
        ctx.closePath();
        ctx.fill();
      } else if (weapon.category === 'bow') {
        ctx.strokeStyle = weapon.color || '#d4a656';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(2, 0, 18, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(4, -17);
        ctx.lineTo(4, 17);
        ctx.stroke();
      }

      if (isAttacking) {
        ctx.strokeStyle = isTransformed ? '#fbbf24' : weapon.color || '#ff2e55';
        ctx.lineWidth = comboStep === 2 ? 5 : 3;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 6, (weapon.reach || 68) * 0.48, -1.1, 1.2);
        ctx.stroke();
      }

      ctx.restore();
    }

    _renderGuardWard(ctx, t) {
      ctx.save();
      const pulse = 0.85 + Math.sin(t * 10) * 0.15;
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.9)';
      ctx.fillStyle = 'rgba(109, 40, 217, 0.22)';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.ellipse(10, -42, 28 * pulse, 44 * pulse, 0, -Math.PI * 0.6, Math.PI * 0.6);
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    _renderTransformAura(ctx, t, isArchangel) {
      ctx.save();
      const pulse = 1 + Math.sin(t * 14) * 0.12;
      const aura = ctx.createRadialGradient(0, -44, 6, 0, -44, 66 * pulse);
      aura.addColorStop(0, isArchangel ? 'rgba(251, 191, 36, 0.42)' : 'rgba(255, 46, 85, 0.45)');
      aura.addColorStop(0.55, 'rgba(147, 51, 234, 0.28)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -44, 66 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  Umbra.PlayerRenderer = PlayerRenderer;
})(window);
