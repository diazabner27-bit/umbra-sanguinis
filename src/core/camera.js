/**
 * 2D Side-Scrolling Camera with look-ahead, damping, bounds clamping, and screen shake.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class Camera {
    constructor(viewWidth, viewHeight) {
      this.x = 0;
      this.y = 0;
      this.viewWidth = viewWidth || 1280;
      this.viewHeight = viewHeight || 720;

      this.worldWidth = 4800;
      this.worldHeight = 960;

      this.lookAheadX = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }

    setViewport(width, height) {
      this.viewWidth = width;
      this.viewHeight = height;
    }

    setBounds(worldWidth, worldHeight) {
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;
    }

    shake(intensity, duration) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    snapTo(target) {
      const targetX = target.x + target.width * 0.5 - this.viewWidth * 0.42;
      const targetY = target.y + target.height * 0.5 - this.viewHeight * 0.62;
      this.x = this._clamp(targetX, 0, Math.max(0, this.worldWidth - this.viewWidth));
      this.y = this._clamp(targetY, 0, Math.max(0, this.worldHeight - this.viewHeight));
    }

    update(dt, target) {
      if (target) {
        const desiredLook = target.facing * 110 + target.vx * 0.16;
        this.lookAheadX += (desiredLook - this.lookAheadX) * Math.min(1, dt * 5.5);

        const targetCenterX = target.x + target.width * 0.5 + this.lookAheadX;
        const targetCenterY = target.y + target.height * 0.5;

        const desiredX = targetCenterX - this.viewWidth * 0.45;
        const desiredY = targetCenterY - this.viewHeight * 0.62;

        const smoothX = 1 - Math.exp(-8.5 * dt);
        const smoothY = 1 - Math.exp(-6.5 * dt);

        this.x += (desiredX - this.x) * smoothX;
        this.y += (desiredY - this.y) * smoothY;

        this.x = this._clamp(this.x, 0, Math.max(0, this.worldWidth - this.viewWidth));
        this.y = this._clamp(this.y, 0, Math.max(0, this.worldHeight - this.viewHeight));
      }

      if (this.shakeTimer > 0) {
        this.shakeTimer -= dt;
        const decay = Math.max(0, this.shakeTimer > 0 ? 1 : 0);
        this.shakeOffsetX = (Math.random() * 2 - 1) * this.shakeIntensity * decay;
        this.shakeOffsetY = (Math.random() * 2 - 1) * this.shakeIntensity * decay;
        if (this.shakeTimer <= 0) {
          this.shakeIntensity = 0;
          this.shakeOffsetX = 0;
          this.shakeOffsetY = 0;
        }
      }
    }

    getRenderX() {
      return Math.round(this.x + this.shakeOffsetX);
    }

    getRenderY() {
      return Math.round(this.y + this.shakeOffsetY);
    }

    _clamp(val, min, max) {
      return val < min ? min : val > max ? max : val;
    }
  }

  Umbra.Camera = Camera;
})(window);
