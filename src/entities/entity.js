/**
 * Base Entity class for protagonist, enemies, bosses, summons, and mounts.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class Entity {
    constructor(x, y, width, height) {
      this.x = x || 0;
      this.y = y || 0;
      this.width = width || 40;
      this.height = height || 80;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1 = right, -1 = left
      this.grounded = false;
      this.wasGrounded = false;
      this.active = true;
    }

    getCenterX() {
      return this.x + this.width * 0.5;
    }

    getCenterY() {
      return this.y + this.height * 0.5;
    }
  }

  Umbra.Entity = Entity;
})(window);
