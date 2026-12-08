/**
 * Interactive Gothic Shop & Inventory UI ([B] key or HUD Shop button).
 * Buy, Equip, and Upgrade Weapons, Arrows, Armors, Combat Styles, Skills & Mounts;
 * also switch between unlocked Acts I, II, and III.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  class ShopUI {
    constructor(engine) {
      this.engine = engine;
      this.overlay = document.getElementById('shop-screen');
      this.listEl = document.getElementById('shop-items-grid');
      this.crystalsEl = document.getElementById('shop-crystals');
      this.statsSummaryEl = document.getElementById('shop-stats-summary');
      this.tabs = Array.from(document.querySelectorAll('.shop-tab'));
      this.btnClose = document.getElementById('btn-close-shop');
      this.currentTab = 'weapons';

      if (this.btnClose) {
        this.btnClose.addEventListener('click', () => this.close());
      }
      for (const tab of this.tabs) {
        tab.addEventListener('click', () => {
          this.currentTab = tab.dataset.tab;
          this.tabs.forEach((t) => t.classList.toggle('active', t === tab));
          this.render();
        });
      }
    }

    isOpen() {
      return this.overlay && !this.overlay.classList.contains('hidden');
    }

    open() {
      if (!this.overlay) return;
      this.overlay.classList.remove('hidden');
      this.engine.gameState = Umbra.CONFIG.GAME_STATES.PAUSED;
      this.render();
    }

    close() {
      if (!this.overlay) return;
      this.overlay.classList.add('hidden');
      this.engine.gameState = Umbra.CONFIG.GAME_STATES.PLAYING;
    }

    toggle() {
      if (this.isOpen()) this.close();
      else this.open();
    }

    render() {
      const player = this.engine.player;
      const cat = Umbra.CATALOG;
      if (this.crystalsEl) this.crystalsEl.textContent = String(player.stats.crystals);
      if (this.statsSummaryEl) {
        this.statsSummaryEl.textContent =
          `NV ${player.stats.level} • Alcance Proyectil: ${player.getProjectileRange()}px • Alcance Ráfaga: ${player.getBloodBurstRange()}px`;
      }

      this.listEl.innerHTML = '';

      if (this.currentTab === 'weapons') {
        cat.WEAPONS.forEach((w) => {
          const owned = player.inventory.weapons.includes(w.id);
          const equipped = player.equipped.weaponId === w.id;
          const upg = player.inventory.upgrades[w.id] || 0;
          const upgCost = 25 + upg * 25;
          this._renderCard({
            title: `${w.name} ${upg > 0 ? `+${upg}` : ''}`,
            badge: `${w.rarity} • ${w.category.toUpperCase()}`,
            desc: `${w.desc} (Daño: ${w.damage + upg * 6}, Alcance: ${w.reach})`,
            price: owned ? (equipped ? 'EQUIPADO' : 'EQUIPAR') : `${w.price} Cristales`,
            owned,
            equipped,
            canAfford: player.stats.crystals >= w.price,
            upgradeText: owned ? `Mejorar (${upgCost})` : null,
            canUpgrade: owned && player.stats.crystals >= upgCost,
            onAction: () => {
              if (!owned) {
                if (player.stats.crystals < w.price) return;
                player.stats.crystals -= w.price;
                player.inventory.weapons.push(w.id);
                player.equipped.weaponId = w.id;
              } else {
                player.equipped.weaponId = w.id;
              }
              this.render();
            },
            onUpgrade: () => {
              if (player.stats.crystals < upgCost) return;
              player.stats.crystals -= upgCost;
              player.inventory.upgrades[w.id] = upg + 1;
              this.render();
            }
          });
        });
      } else if (this.currentTab === 'arrows') {
        cat.ARROWS.forEach((a) => {
          const owned = player.inventory.arrows.includes(a.id);
          const equipped = player.equipped.arrowId === a.id;
          this._renderCard({
            title: a.name,
            badge: `x${a.damageMult} DAÑO`,
            desc: a.desc,
            price: owned ? (equipped ? 'EQUIPADA' : 'EQUIPAR') : `${a.price} Cristales`,
            owned,
            equipped,
            canAfford: player.stats.crystals >= a.price,
            onAction: () => {
              if (!owned) {
                if (player.stats.crystals < a.price) return;
                player.stats.crystals -= a.price;
                player.inventory.arrows.push(a.id);
              }
              player.equipped.arrowId = a.id;
              this.render();
            }
          });
        });
      } else if (this.currentTab === 'armors') {
        cat.ARMORS.forEach((arm) => {
          const owned = player.inventory.armors.includes(arm.id);
          const equipped = player.equipped.armorId === arm.id;
          const upg = player.inventory.upgrades[arm.id] || 0;
          const upgCost = 30 + upg * 30;
          this._renderCard({
            title: `${arm.name} ${upg > 0 ? `+${upg}` : ''}`,
            badge: `${arm.rarity} • DEF ${Math.round((arm.def + upg * 0.04) * 100)}%`,
            desc: arm.desc,
            price: owned ? (equipped ? 'EQUIPADA' : 'EQUIPAR') : `${arm.price} Cristales`,
            owned,
            equipped,
            canAfford: player.stats.crystals >= arm.price,
            upgradeText: owned ? `Mejorar (${upgCost})` : null,
            canUpgrade: owned && player.stats.crystals >= upgCost,
            onAction: () => {
              if (!owned) {
                if (player.stats.crystals < arm.price) return;
                player.stats.crystals -= arm.price;
                player.inventory.armors.push(arm.id);
              }
              player.equipped.armorId = arm.id;
              this.render();
            },
            onUpgrade: () => {
              if (player.stats.crystals < upgCost) return;
              player.stats.crystals -= upgCost;
              player.inventory.upgrades[arm.id] = upg + 1;
              this.render();
            }
          });
        });
      } else if (this.currentTab === 'skills') {
        cat.CREATURES_AND_SKILLS.forEach((sk) => {
          const owned = player.inventory.skills.includes(sk.id);
          this._renderCard({
            title: sk.name,
            badge: sk.category === 'creature' ? 'CRIATURA / MONTURA' : 'HABILIDAD',
            desc: sk.desc,
            price: owned ? 'DESBLOQUEADO' : `${sk.price} Cristales`,
            owned,
            equipped: owned,
            canAfford: player.stats.crystals >= sk.price,
            onAction: () => {
              if (owned || player.stats.crystals < sk.price) return;
              player.stats.crystals -= sk.price;
              player.inventory.skills.push(sk.id);
              this.render();
            }
          });
        });
      } else if (this.currentTab === 'styles') {
        cat.COMBAT_STYLES.forEach((st) => {
          const unlocked = player.stats.level >= st.unlockLevel;
          const equipped = player.equipped.styleId === st.id;
          this._renderCard({
            title: st.name,
            badge: `NV ${st.unlockLevel}+`,
            desc: st.desc,
            price: !unlocked ? `Requiere NV ${st.unlockLevel}` : equipped ? 'ACTIVO' : 'ACTIVAR',
            owned: unlocked,
            equipped,
            canAfford: unlocked,
            onAction: () => {
              if (!unlocked) return;
              player.equipped.styleId = st.id;
              this.render();
            }
          });
        });
      } else if (this.currentTab === 'acts') {
        [
          { act: 1, name: 'Acto I: Defensa de la Tierra', boss: 'Jefe: Dalki' },
          { act: 2, name: 'Acto II: Dominio de los Vampiros', boss: 'Jefe: Thanatos' },
          { act: 3, name: 'Acto III: El Trono de la Muerte', boss: 'Ejército + Primum Mortus' }
        ].forEach((a) => {
          const current = this.engine.stage.act === a.act;
          this._renderCard({
            title: a.name,
            badge: a.boss,
            desc: 'Viaja directamente a esta etapa para combatir enemigos y su jefe.',
            price: current ? 'EN CURSO' : 'VIAJAR',
            owned: true,
            equipped: current,
            canAfford: true,
            onAction: () => {
              this.engine.loadAct(a.act);
              this.close();
            }
          });
        });
      }
    }

    _renderCard(cfg) {
      const card = document.createElement('div');
      card.className = `shop-card ${cfg.equipped ? 'equipped' : ''}`;

      card.innerHTML = `
        <div class="shop-card-head">
          <span class="shop-card-title">${cfg.title}</span>
          <span class="shop-card-badge">${cfg.badge}</span>
        </div>
        <p class="shop-card-desc">${cfg.desc}</p>
        <div class="shop-card-actions">
          <button class="shop-btn-main ${!cfg.owned && !cfg.canAfford ? 'disabled' : ''}" type="button">${cfg.price}</button>
          ${cfg.upgradeText ? `<button class="shop-btn-upg ${!cfg.canUpgrade ? 'disabled' : ''}" type="button">${cfg.upgradeText}</button>` : ''}
        </div>
      `;

      const mainBtn = card.querySelector('.shop-btn-main');
      mainBtn.addEventListener('click', cfg.onAction);

      const upgBtn = card.querySelector('.shop-btn-upg');
      if (upgBtn && cfg.onUpgrade) {
        upgBtn.addEventListener('click', cfg.onUpgrade);
      }

      this.listEl.appendChild(card);
    }
  }

  Umbra.ShopUI = ShopUI;
})(window);
