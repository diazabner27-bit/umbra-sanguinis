/**
 * UMBRA SANGUINIS — Application Entry Point
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      console.error('No se encontró el elemento #game-canvas.');
      return;
    }

    const engine = new Umbra.GameEngine(canvas);
    Umbra.engine = engine;
    engine.start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
