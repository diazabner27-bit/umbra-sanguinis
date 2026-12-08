/**
 * Lightweight Particle System for atmospheric ash, blood sparks, shadow wisps, and dust.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class ParticleSystem {
    constructor(maxParticles = 320) {
      this.maxParticles = maxParticles;
      this.particles = [];
    }

    spawn(opts) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      this.particles.push({
        x: opts.x || 0,
        y: opts.y || 0,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        gravity: opts.gravity !== undefined ? opts.gravity : 0,
        size: opts.size || 3,
        endSize: opts.endSize !== undefined ? opts.endSize : 0.5,
        life: opts.life || 0.5,
        maxLife: opts.life || 0.5,
        color: opts.color || '#ff2e55',
        alpha: opts.alpha !== undefined ? opts.alpha : 0.9,
        glow: Boolean(opts.glow)
      });
    }

    emitBurst(x, y, count, config) {
      for (let i = 0; i < count; i++) {
        const angle = (config.angleMin || 0) + Math.random() * ((config.angleMax || Math.PI * 2) - (config.angleMin || 0));
        const speed = (config.speedMin || 30) + Math.random() * ((config.speedMax || 120) - (config.speedMin || 30));
        this.spawn({
          x: x + (Math.random() - 0.5) * (config.spreadX || 8),
          y: y + (Math.random() - 0.5) * (config.spreadY || 4),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: config.gravity !== undefined ? config.gravity : 240,
          size: (config.sizeMin || 2) + Math.random() * ((config.sizeMax || 5) - (config.sizeMin || 2)),
          endSize: config.endSize !== undefined ? config.endSize : 0.2,
          life: (config.lifeMin || 0.22) + Math.random() * ((config.lifeMax || 0.55) - (config.lifeMin || 0.22)),
          color: config.color || '#cbd5e1',
          alpha: config.alpha || 0.85,
          glow: Boolean(config.glow)
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    render(ctx, camX, camY) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const t = Math.max(0, p.life / p.maxLife);
        const radius = p.endSize + (p.size - p.endSize) * t;
        const sx = p.x - camX;
        const sy = p.y - camY;

        ctx.save();
        ctx.globalAlpha = p.alpha * t;
        if (p.glow) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, radius), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  Umbra.ParticleSystem = ParticleSystem;
})(window);
