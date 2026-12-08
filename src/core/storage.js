/**
 * Persistent save state manager (localStorage).
 * Prepared to store crystals, level, unlocked skills, weapons, armors, and settings.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});
  const STORAGE_KEY = 'umbra_sanguinis_save_v1';

  class StorageManager {
    constructor() {
      this.memoryFallback = null;
    }

    getDefaultSave() {
      return {
        version: Umbra.CONFIG.VERSION,
        settings: {
          audioMuted: false,
          showTouchControls: null // null = auto-detect
        },
        progress: {
          level: 1,
          xp: 0,
          crystals: 0,
          unlockedStage: 1
        }
      };
    }

    load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return this.getDefaultSave();
        const parsed = JSON.parse(raw);
        return Object.assign(this.getDefaultSave(), parsed);
      } catch (_err) {
        return this.memoryFallback || this.getDefaultSave();
      }
    }

    save(data) {
      this.memoryFallback = data;
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (_err) {
        // Ignore storage quota / private mode restrictions gracefully
      }
    }
  }

  Umbra.storage = new StorageManager();
})(window);
