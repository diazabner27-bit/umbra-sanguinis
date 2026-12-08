/**
 * Title Screen & Pause/Controls Modal Controller.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class PauseMenu {
    constructor(callbacks) {
      this.titleScreen = document.getElementById('title-screen');
      this.pauseScreen = document.getElementById('pause-screen');
      this.modalHeading = document.getElementById('modal-heading');

      this.btnStart = document.getElementById('btn-start-game');
      this.btnShowControls = document.getElementById('btn-show-controls');
      this.btnResume = document.getElementById('btn-resume-game');
      this.btnRespawn = document.getElementById('btn-respawn');
      this.btnModalTouch = document.getElementById('btn-modal-touch');

      this.btnStart.addEventListener('click', () => callbacks.onStart());
      this.btnShowControls.addEventListener('click', () => {
        this.modalHeading.textContent = 'GUÍA DE CONTROLES';
        this.pauseScreen.classList.remove('hidden');
      });
      this.btnResume.addEventListener('click', () => callbacks.onResume());
      this.btnRespawn.addEventListener('click', () => callbacks.onRespawn());
      this.btnModalTouch.addEventListener('click', () => callbacks.onToggleTouch());
    }

    showTitle(show) {
      this.titleScreen.classList.toggle('hidden', !show);
    }

    showPause(show) {
      this.modalHeading.textContent = 'CRÓNICA EN PAUSA';
      this.pauseScreen.classList.toggle('hidden', !show);
    }
  }

  Umbra.PauseMenu = PauseMenu;
})(window);
