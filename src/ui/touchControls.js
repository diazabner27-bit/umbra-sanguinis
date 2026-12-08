/**
 * Mobile Virtual Controls (DLS-Style 360° Analog Joystick + Action Cluster).
 * Supports multi-touch via Pointer Events so thumb steering and action presses
 * work simultaneously on mobile phones, tablets, and touch laptops.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class TouchControlsUI {
    constructor(inputManager) {
      this.input = inputManager;
      this.root = document.getElementById('touch-controls');
      this.zone = document.getElementById('joystick-zone');
      this.base = document.getElementById('joystick-base');
      this.knob = document.getElementById('joystick-knob');
      this.actionButtons = Array.from(document.querySelectorAll('.action-btn[data-action]'));

      this.enabled = this._detectTouchDevice();
      this.activePointerId = null;
      this.originX = 0;
      this.originY = 0;
      this.maxRadius = 46;

      this._bindJoystick();
      this._bindButtons();
      this.setVisible(this.enabled);
    }

    _detectTouchDevice() {
      return (
        'ontouchstart' in global ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
        global.matchMedia('(pointer: coarse)').matches
      );
    }

    setVisible(visible) {
      this.enabled = Boolean(visible);
      if (!this.root) return;
      if (this.enabled) {
        this.root.classList.remove('hidden');
        this.root.setAttribute('aria-hidden', 'false');
      } else {
        this.root.classList.add('hidden');
        this.root.setAttribute('aria-hidden', 'true');
        this._resetJoystick();
      }
    }

    toggle() {
      this.setVisible(!this.enabled);
      return this.enabled;
    }

    _bindJoystick() {
      if (!this.zone || !this.base || !this.knob) return;

      this.zone.addEventListener('pointerdown', (e) => {
        if (this.activePointerId !== null) return;
        e.preventDefault();
        this.activePointerId = e.pointerId;
        this.zone.setPointerCapture(e.pointerId);

        const rect = this.base.getBoundingClientRect();
        this.originX = rect.left + rect.width * 0.5;
        this.originY = rect.top + rect.height * 0.5;
        this.maxRadius = Math.max(36, rect.width * 0.4);

        this.base.classList.add('active');
        this._updateStick(e.clientX, e.clientY);
      });

      this.zone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        this._updateStick(e.clientX, e.clientY);
      });

      const releaseStick = (e) => {
        if (e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        this._resetJoystick();
      };

      this.zone.addEventListener('pointerup', releaseStick);
      this.zone.addEventListener('pointercancel', releaseStick);
      this.zone.addEventListener('lostpointercapture', releaseStick);
    }

    _updateStick(clientX, clientY) {
      let dx = clientX - this.originX;
      let dy = clientY - this.originY;
      const dist = Math.hypot(dx, dy);

      if (dist > this.maxRadius) {
        dx = (dx / dist) * this.maxRadius;
        dy = (dy / dist) * this.maxRadius;
      }

      this.knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

      const normX = dx / this.maxRadius;
      const normY = dy / this.maxRadius;
      this.input.setTouchVector(normX, normY, true);
    }

    _resetJoystick() {
      this.activePointerId = null;
      if (this.base) this.base.classList.remove('active');
      if (this.knob) this.knob.style.transform = 'translate3d(0, 0, 0)';
      this.input.setTouchVector(0, 0, false);
    }

    _bindButtons() {
      for (const btn of this.actionButtons) {
        const action = btn.dataset.action;
        let heldPointer = null;

        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          heldPointer = e.pointerId;
          btn.setPointerCapture(e.pointerId);
          btn.classList.add('pressed');
          this.input.setTouchAction(action, true);
          Umbra.audio.unlock();
        });

        const releaseBtn = (e) => {
          if (e.pointerId !== heldPointer) return;
          e.preventDefault();
          heldPointer = null;
          btn.classList.remove('pressed');
          this.input.setTouchAction(action, false);
        };

        btn.addEventListener('pointerup', releaseBtn);
        btn.addEventListener('pointercancel', releaseBtn);
        btn.addEventListener('lostpointercapture', releaseBtn);
      }
    }
  }

  Umbra.TouchControlsUI = TouchControlsUI;
})(window);
