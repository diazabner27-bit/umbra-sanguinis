/**
 * Unified Input Manager (Keyboard, Mobile 360° Touch Joystick, Gamepad).
 * Exposes analog vector (moveX, moveY, magnitude) + action states (down, pressed, released).
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  const ACTION_LIST = [
    'jump',
    'melee',
    'shoot',
    'shadow',
    'charm',
    'defend',
    'wings',
    'transform',
    'shop',
    'mount',
    'summon',
    'switchWeapon',
    'pause',
    'debug'
  ];

  class InputManager {
    constructor() {
      this.keysDown = new Set();
      this.touchActionsDown = new Set();
      this.gamepadActionsDown = new Set();

      // Analog 360° joystick vector from mobile touch (-1..1)
      this.touchVector = { x: 0, y: 0, magnitude: 0, active: false };

      // Unified frame output
      this.moveX = 0;
      this.moveY = 0;
      this.magnitude = 0;
      this.sprintHeld = false;
      this.aimX = 1;
      this.aimY = 0;
      this.activeDevice = 'keyboard';

      this._prevActions = new Set();
      this._currActions = new Set();
      this._justPressed = new Set();
      this._justReleased = new Set();

      this._bindKeyboard();
    }

    _bindKeyboard() {
      global.addEventListener('keydown', (e) => {
        // Prevent browser scrolling on Space / Arrows during gameplay
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.code === 'F3') {
          e.preventDefault();
        }
        this.keysDown.add(e.code);
        this.activeDevice = 'keyboard';
      });

      global.addEventListener('keyup', (e) => {
        this.keysDown.delete(e.code);
      });

      global.addEventListener('blur', () => {
        this.keysDown.clear();
        this.touchActionsDown.clear();
        this.setTouchVector(0, 0, false);
      });
    }

    setTouchVector(x, y, active) {
      const mag = Math.min(1, Math.hypot(x, y));
      this.touchVector.x = x;
      this.touchVector.y = y;
      this.touchVector.magnitude = mag;
      this.touchVector.active = active;
      if (active) {
        this.activeDevice = 'touch';
      }
    }

    setTouchAction(action, isDown) {
      if (isDown) {
        this.touchActionsDown.add(action);
        this.activeDevice = 'touch';
      } else {
        this.touchActionsDown.delete(action);
      }
    }

    _isKeyBindingDown(bindingName) {
      const codes = Umbra.CONFIG.KEYBINDINGS[bindingName];
      if (!codes) return false;
      for (let i = 0; i < codes.length; i++) {
        if (this.keysDown.has(codes[i])) return true;
      }
      return false;
    }

    _pollGamepad() {
      this.gamepadActionsDown.clear();
      let gpMoveX = 0;
      let gpMoveY = 0;
      let gpActive = false;

      if (!navigator.getGamepads) return { gpMoveX, gpMoveY, gpActive };
      const pads = navigator.getGamepads();
      const pad = pads && (pads[0] || pads[1] || pads[2] || pads[3]);
      if (!pad || !pad.connected) return { gpMoveX, gpMoveY, gpActive };

      const deadzone = 0.18;
      const ax0 = pad.axes[0] || 0;
      const ax1 = pad.axes[1] || 0;
      const rawMag = Math.hypot(ax0, ax1);
      if (rawMag > deadzone) {
        const scaled = (rawMag - deadzone) / (1 - deadzone);
        const clamped = Math.min(1, scaled);
        gpMoveX = (ax0 / rawMag) * clamped;
        gpMoveY = (ax1 / rawMag) * clamped;
        gpActive = true;
      }

      // Standard Gamepad mapping
      const btn = (idx) => Boolean(pad.buttons[idx] && pad.buttons[idx].pressed);
      if (btn(14)) { gpMoveX = -1; gpActive = true; } // D-pad left
      if (btn(15)) { gpMoveX = 1; gpActive = true; }  // D-pad right
      if (btn(12)) { gpMoveY = -1; gpActive = true; } // D-pad up
      if (btn(13)) { gpMoveY = 1; gpActive = true; }  // D-pad down

      if (btn(0)) this.gamepadActionsDown.add('jump');      // A / Cross
      if (btn(2)) this.gamepadActionsDown.add('melee');     // X / Square
      if (btn(1)) this.gamepadActionsDown.add('shoot');     // B / Circle
      if (btn(3)) this.gamepadActionsDown.add('shadow');    // Y / Triangle
      if (btn(4)) this.gamepadActionsDown.add('defend');    // LB / L1
      if (btn(5)) this.gamepadActionsDown.add('wings');     // RB / R1
      if (btn(6)) this.gamepadActionsDown.add('transform'); // LT / L2
      if (btn(7)) this.gamepadActionsDown.add('mount');     // RT / R2
      if (btn(9)) this.gamepadActionsDown.add('pause');     // Start

      if (gpActive || this.gamepadActionsDown.size > 0) {
        this.activeDevice = 'gamepad';
      }

      return { gpMoveX, gpMoveY, gpActive };
    }

    /**
     * Must be called once per fixed/update tick before reading state.
     */
    update() {
      // Shift previous frame actions
      this._prevActions = new Set(this._currActions);
      this._currActions.clear();
      this._justPressed.clear();
      this._justReleased.clear();

      const { gpMoveX, gpMoveY, gpActive } = this._pollGamepad();

      // Keyboard directional input
      let kbX = 0;
      let kbY = 0;
      if (this._isKeyBindingDown('moveLeft')) kbX -= 1;
      if (this._isKeyBindingDown('moveRight')) kbX += 1;
      if (this._isKeyBindingDown('moveUp')) kbY -= 1;
      if (this._isKeyBindingDown('moveDown')) kbY += 1;
      this.sprintHeld = this._isKeyBindingDown('sprint');

      if (this.touchVector.active) {
        this.moveX = this.touchVector.x;
        this.moveY = this.touchVector.y;
        this.magnitude = this.touchVector.magnitude;
      } else if (gpActive) {
        this.moveX = gpMoveX;
        this.moveY = gpMoveY;
        this.magnitude = Math.min(1, Math.hypot(gpMoveX, gpMoveY));
      } else if (kbX !== 0 || kbY !== 0) {
        // On keyboard: A/D gives controlled vampire walk; holding Shift engages full sprint.
        // Keep horizontal speed independent of W/S vertical aim so jumping with W never slows horizontal movement.
        const speedScale = this.sprintHeld ? 1.0 : 0.52;
        this.moveX = kbX * speedScale;
        this.moveY = kbY * speedScale;
        this.magnitude = kbX !== 0 ? speedScale : 0;
      } else {
        this.moveX = 0;
        this.moveY = 0;
        this.magnitude = 0;
      }

      // 360-degree aim vector (defaults to facing direction when neutral)
      if (Math.hypot(this.moveX, this.moveY) > 0.2) {
        const len = Math.hypot(this.moveX, this.moveY);
        this.aimX = this.moveX / len;
        this.aimY = this.moveY / len;
      }

      // Resolve action states across all sources
      for (let i = 0; i < ACTION_LIST.length; i++) {
        const act = ACTION_LIST[i];
        const isDown =
          this._isKeyBindingDown(act) ||
          this.touchActionsDown.has(act) ||
          this.gamepadActionsDown.has(act);

        if (isDown) {
          this._currActions.add(act);
          if (!this._prevActions.has(act)) {
            this._justPressed.add(act);
          }
        } else if (this._prevActions.has(act)) {
          this._justReleased.add(act);
        }
      }
    }

    isDown(action) {
      return this._currActions.has(action);
    }

    wasPressed(action) {
      return this._justPressed.has(action);
    }

    wasReleased(action) {
      return this._justReleased.has(action);
    }
  }

  Umbra.InputManager = InputManager;
})(window);
