/**
 * UMBRA SANGUINIS — Complete Equipment, Combat Styles, Armors, Skills & Summons Catalog
 * Data-driven architecture so new weapons, arrows, armors, and abilities plug in cleanly.
 */
(function (global) {
  'use strict';

  const Umbra = (global.Umbra = global.Umbra || {});

  Umbra.CATALOG = {
    COMBAT_STYLES: [
      { id: 'vampiric', name: 'Combate Vampírico', unlockLevel: 1, speedMult: 1.0, damageMult: 1.0, reach: 66, desc: 'Garras sombrías y ráfagas de sangre equilibradas.' },
      { id: 'kungfu', name: 'Kung Fu Nocturno', unlockLevel: 1, speedMult: 1.35, damageMult: 0.9, reach: 58, desc: 'Golpes rápidos en cadena y patadas giratorias.' },
      { id: 'martial', name: 'Artes Marciales', unlockLevel: 2, speedMult: 1.15, damageMult: 1.15, reach: 64, desc: 'Combinaciones de impacto fuerte y remate aéreo.' },
      { id: 'sword_style', name: 'Esgrima Carmesí', unlockLevel: 1, speedMult: 1.05, damageMult: 1.22, reach: 84, desc: 'Cortes amplios con espada y ondas cortantes.' },
      { id: 'spear_style', name: 'Arte de Lanza', unlockLevel: 2, speedMult: 1.1, damageMult: 1.25, reach: 108, desc: 'Estocadas de largo alcance y lanzamiento perforante.' },
      { id: 'aerial', name: 'Combate Aéreo', unlockLevel: 3, speedMult: 1.2, damageMult: 1.3, reach: 78, desc: 'Especializado en ataques descendentes y giros en el aire.' }
    ],

    WEAPONS: [
      // Espadas
      { id: 'sword_iron', category: 'sword', name: 'Espada Nocturna', rarity: 'Común', price: 0, damage: 18, speed: 1.0, reach: 78, color: '#cbd5e1', desc: 'Hoja de acero templado para cazadores de la noche.', owned: true },
      { id: 'sword_vampire', category: 'sword', name: 'Espada Vampírica', rarity: 'Rara', price: 45, damage: 28, speed: 1.12, reach: 88, color: '#e11d48', lifesteal: 4, desc: 'Absorbe vitalidad con cada corte certero.' },
      { id: 'sword_blood', category: 'sword', name: 'Espada de Sangre', rarity: 'Épica', price: 95, damage: 38, speed: 1.18, reach: 96, color: '#ff1e4d', bloodWave: true, desc: 'Forjada con sangre sólida; proyecta ondas carmesí.' },
      { id: 'sword_shadow', category: 'sword', name: 'Hoja de Sombra', rarity: 'Épica', price: 120, damage: 44, speed: 1.25, reach: 98, color: '#a855f7', shadowBonus: true, desc: 'Espada etérea que corta con oscuridad pura.' },
      { id: 'sword_greatsword', category: 'sword', name: 'Mandoble Dos Manos', rarity: 'Rara', price: 80, damage: 50, speed: 0.78, reach: 115, color: '#94a3b8', desc: 'Espada pesada de dos manos con impacto demoledor.' },
      { id: 'sword_legendary', category: 'sword', name: 'Sanguis Aeterna', rarity: 'Legendaria', price: 220, damage: 68, speed: 1.25, reach: 118, color: '#f59e0b', bloodWave: true, lifesteal: 8, desc: 'Reliquia legendaria capaz de herir a deidades.' },

      // Lanzas
      { id: 'spear_iron', category: 'spear', name: 'Lanza de Hierro', rarity: 'Común', price: 30, damage: 22, speed: 1.05, reach: 112, color: '#cbd5e1', desc: 'Estocadas rápidas de largo alcance.' },
      { id: 'spear_blood', category: 'spear', name: 'Lanza de Sangre', rarity: 'Épica', price: 105, damage: 40, speed: 1.15, reach: 124, color: '#ff2e55', lifesteal: 5, desc: 'Perfora enemigos a distancia e imbuye ráfagas de sangre.' },
      { id: 'spear_shadow', category: 'spear', name: 'Lanza de Sombra', rarity: 'Épica', price: 130, damage: 46, speed: 1.2, reach: 128, color: '#9333ea', desc: 'Lanza espectral que atraviesa defensas.' },
      { id: 'spear_legendary', category: 'spear', name: 'Longinus Umbra', rarity: 'Legendaria', price: 240, damage: 72, speed: 1.25, reach: 140, color: '#fbbf24', lifesteal: 8, desc: 'Lanza mítica destinada a atravesar corazones inmortales.' },

      // Arcos
      { id: 'bow_hunter', category: 'bow', name: 'Arco Crepuscular', rarity: 'Común', price: 35, damage: 20, speed: 1.0, reach: 520, color: '#a8a29e', desc: 'Arco recurvo preciso para disparar flechas a distancia.' },
      { id: 'bow_blood', category: 'bow', name: 'Arco de Sangre', rarity: 'Épica', price: 115, damage: 36, speed: 1.2, reach: 680, color: '#ef4444', desc: 'Acelera el disparo de flechas con energía sanguínea.' },
      { id: 'bow_shadow', category: 'bow', name: 'Arco del Abismo', rarity: 'Legendaria', price: 200, damage: 54, speed: 1.35, reach: 820, color: '#c084fc', desc: 'Dispara ráfagas sombrías de altísimo alcance.' }
    ],

    ARROWS: [
      { id: 'arrow_normal', name: 'Flechas Convencionales', price: 0, damageMult: 1.0, speed: 780, color: '#e2e8f0', owned: true, desc: 'Equilibradas y rápidas.' },
      { id: 'arrow_blood', name: 'Flechas de Sangre', price: 35, damageMult: 1.28, speed: 840, color: '#ff2e55', lifesteal: 3, desc: 'Roban vida al impactar.' },
      { id: 'arrow_shadow', name: 'Flechas de Sombra', price: 45, damageMult: 1.32, speed: 920, color: '#a855f7', desc: 'Trayectoria tensa de alta velocidad.' },
      { id: 'arrow_pierce', name: 'Flechas Perforantes', price: 65, damageMult: 1.25, speed: 980, pierce: 3, color: '#38bdf8', desc: 'Atraviesan hasta 3 enemigos en línea.' },
      { id: 'arrow_explosive', name: 'Flechas Explosivas', price: 85, damageMult: 1.45, speed: 740, explosive: true, color: '#fb923c', desc: 'Detonan al impacto dañando en área.' },
      { id: 'arrow_dark_energy', name: 'Flechas Energía Oscura', price: 120, damageMult: 1.7, speed: 1050, pierce: 2, explosive: true, color: '#e879f9', desc: 'Descarga oscura perforante y explosiva.' }
    ],

    ARMORS: [
      { id: 'vampire_cloak', name: 'Atuendo Vampírico', rarity: 'Inicial', price: 0, def: 0.05, speedMult: 1.0, primary: '#1e132b', trim: '#b81d3a', owned: true, desc: 'Vestimenta clásica del guerrero vampiro.' },
      { id: 'armor_crimson', name: 'Armadura Carmesí', rarity: 'Rara', price: 55, def: 0.25, speedMult: 1.0, primary: '#4c0d1b', trim: '#ff3b5f', desc: 'Reduce un 25% el daño recibido.' },
      { id: 'armor_gale', name: 'Armadura Vendaval', rarity: 'Rara', price: 65, def: 0.14, speedMult: 1.26, primary: '#132a38', trim: '#38bdf8', desc: 'Aumenta drásticamente la velocidad de movimiento.' },
      { id: 'armor_invisible', name: 'Manto Invisible', rarity: 'Épica', price: 95, def: 0.18, speedMult: 1.1, stealth: true, primary: '#161326', trim: '#94a3b8', desc: 'Permite desvanecerse temporalmente al agacharse o defender.' },
      { id: 'armor_winged', name: 'Armadura Alada', rarity: 'Épica', price: 110, def: 0.2, speedMult: 1.12, freeFlight: true, primary: '#221436', trim: '#d4a656', desc: 'Potencia el vuelo sostenido con alas.' },
      { id: 'armor_spiked', name: 'Armadura de Púas', rarity: 'Épica', price: 100, def: 0.22, speedMult: 1.0, thorns: 18, primary: '#29151d', trim: '#fb7185', desc: 'Devuelve daño a los enemigos que te golpean.' },
      { id: 'armor_shadow', name: 'Armadura de Sombra', rarity: 'Épica', price: 140, def: 0.28, speedMult: 1.12, shadowPower: 1.4, primary: '#0e0717', trim: '#a855f7', desc: 'Potencia el daño y duración de los poderes de sombra.' },
      { id: 'armor_ancient_blood', name: 'Sangre Antigua', rarity: 'Legendaria', price: 185, def: 0.34, speedMult: 1.1, regen: 3.5, primary: '#3d0814', trim: '#fda4af', desc: 'Regenera vitalidad y sangre constantemente.' },
      { id: 'armor_archangel', name: 'Armadura Arcangélica', rarity: 'Mítica', price: 280, def: 0.45, speedMult: 1.2, archangelBoost: 1.5, primary: '#1d102c', trim: '#fbbf24', desc: 'Desata el máximo poder de la Transformación Arcangélica.' }
    ],

    CREATURES_AND_SKILLS: [
      { id: 'skill_blood_regen', category: 'skill', name: 'Regeneración Sanguínea', price: 35, desc: 'Aumenta el robo de sangre y curación al usar Encanto (I).' },
      { id: 'skill_shadow_portals', category: 'skill', name: 'Portales de Sombra', price: 50, desc: 'Al usar Sombra (L), abre dos portales que devuelven proyectiles.' },
      { id: 'summon_horse', category: 'creature', name: 'Caballo de Sombra', price: 60, desc: 'Invoca con (N) y monta con (M) para cabalgar velozmente y atacar.' },
      { id: 'summon_dragon', category: 'creature', name: 'Dragón de Sombra', price: 140, desc: 'Invoca con (N) y monta con (M) un dragón oscuro que lanza fuego sombrío.' },
      { id: 'skill_archangel', category: 'skill', name: 'Sello Arcangélico', price: 110, desc: 'Desbloquea la Transformación Arcangélica definitiva con (T).' }
    ]
  };
})(window);
