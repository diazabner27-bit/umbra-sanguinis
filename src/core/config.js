/**
 * UMBRA SANGUINIS — Global Namespace & Configuration
 * Centralizes physics, palette, keybindings, and state constants
 * so future phases extend cleanly without modifying core modules.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  Umbra.CONFIG = {
    TITLE: 'UMBRA SANGUINIS',
    VERSION: '0.1.0-phase1',

    // Virtual reference dimensions for consistent gameplay scaling
    BASE_HEIGHT: 720,
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,

    // World physics
    GRAVITY: 2150,
    MAX_FALL_SPEED: 1180,

    // Protagonist movement tuning (Contra-inspired crispness + analog walk/run)
    PLAYER: {
      WIDTH: 42,
      HEIGHT: 82,
      CROUCH_HEIGHT: 50,
      WALK_SPEED: 220,
      RUN_SPEED: 430,
      GROUND_ACCEL: 2900,
      GROUND_DECEL: 3200,
      AIR_ACCEL: 2100,
      AIR_DECEL: 900,
      JUMP_VELOCITY: -790,
      JUMP_CUT_MULTIPLIER: 0.48,
      COYOTE_TIME: 0.11,
      JUMP_BUFFER_TIME: 0.13,
      RUN_THRESHOLD: 0.58 // Analog joystick magnitude above this transitions walk -> run
    },

    // Palette
    COLORS: {
      obsidian: '#07050a',
      nightSkyTop: '#090510',
      nightSkyMid: '#180920',
      nightSkyLow: '#2b0d24',
      crimson: '#b81d3a',
      crimsonBright: '#ff2e55',
      bloodGlow: 'rgba(255, 46, 85, 0.45)',
      shadowViolet: '#6d28d9',
      shadowBright: '#a855f7',
      silver: '#cbd5e1',
      gold: '#d4a656'
    },

    // Configurable desktop keybindings (rebindable in future phases)
    KEYBINDINGS: {
      moveLeft: ['KeyA', 'ArrowLeft'],
      moveRight: ['KeyD', 'ArrowRight'],
      moveUp: ['KeyW', 'ArrowUp'],
      moveDown: ['KeyS', 'ArrowDown'],
      jump: ['Space', 'KeyW', 'ArrowUp'],
      sprint: ['ShiftLeft', 'ShiftRight'],
      melee: ['KeyJ'],
      shoot: ['KeyK'],
      shadow: ['KeyL'],
      charm: ['KeyI'],
      defend: ['KeyU'],
      wings: ['KeyO'],
      transform: ['KeyT'],
      shop: ['KeyB'],
      mount: ['KeyM'],
      summon: ['KeyN'],
      switchWeapon: ['KeyQ'],
      pause: ['Escape', 'KeyP'],
      debug: ['F3']
    },

    GAME_STATES: {
      TITLE: 'title',
      PLAYING: 'playing',
      PAUSED: 'paused',
      GAMEOVER: 'gameover',
      VICTORY: 'victory'
    }
  };
})(window);
