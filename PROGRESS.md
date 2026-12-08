# UMBRA SANGUINIS — Registro de Desarrollo

## Sistemas Implementados y Funcionales

### 1. Motor, Escenarios y 3 Actos
- **Motor 2D (`src/core/engine.js`)**: Bucle de paso fijo (`FIXED_DT = 1/60`), escalado DPR adaptativo, cámara lateral con *look-ahead* y *screen shake*.
- **Escenarios y Jefes (`src/world/stage.js`, `src/entities/enemies.js`)**:
  - **Acto I (Defensa de la Tierra):** Enemigos en el camino (Espectros, Bestias Sombrías, Cultistas Oscuros, Súbditos de Dalki, Espectros Alados) y jefe final **DALKI** al final del recorrido (cabeza de dragón, sin alas; se fortalece con golpes normales y expone su Núcleo Vital para ser destruido con ataques especiales/ráfagas/sombra/transformación).
  - **Acto II (Dominio de los Vampiros):** Enemigos avanzados y duelo contra **THANATOS**.
  - **Acto III (El Trono de la Muerte):** Ejército previo al jefe (oleadas con bestias gigantes y espectros voladores) y jefe final **PRIMUM MORTUS** (dos serpientes de sombra emergen de su espalda).

### 2. Protagonista, Alas, Transformación y Combate
- **Protagonista Articulado (`src/entities/player.js`, `src/entities/playerRenderer.js`)**:
  - Movimiento analógico (caminar/correr), salto variable, *coyote time*, *jump buffer*, agacharse y descenso en plataformas.
  - **Disparo (`K`)**: Lanza proyectiles tipo bala de sangre (o flechas si equipas un arco) cuyo **alcance y velocidad aumentan** conforme el personaje sube de nivel y evoluciona.
  - **Ataque / Combo + Ráfaga de Sangre (`J`)**: Combo cuerpo a cuerpo de 3 golpes que culmina en una Ráfaga de Sangre cuyo alcance también escala con la evolución.
  - **Alas (`O`)**: Despliega alas oscuras articuladas en la espalda del vampiro y habilita vuelo/planeo aéreo con `W` / `Espacio`.
  - **Sombra (`L`)**: Envuelve al personaje en un manto giratorio de sombra, despliega un **Domo de Oscuridad** que ciega y daña enemigos, dispara proyectiles sombríos y abre **Portales de Sombra** que redirigen ataques.
  - **Encanto y Absorción (`I`)**: Pulso carmesí que encanta enemigos cercanos y absorbe vitalidad y sangre.
  - **Defensa (`U`)**: Escudo de sombra que reduce daño y activa sigilo con el Manto Invisible.
  - **Transformación (`T`)**: Transformación visual completa (aura, corona/runas, alas desplegadas, armadura potenciada, mayor velocidad, daño y alcance; evoluciona a **Transformación Arcangélica**).

### 3. Cristales, Tienda, Armamento, Armaduras y Monturas
- **Cristales de Sangre (`src/entities/pickups.js`)**: Cada enemigo y jefe derrotado deja caer cristales recolectables y otorga XP para subir de nivel.
- **Tienda e Inventario (`src/ui/shopUI.js`, tecla `B` o botón 🛒)**: Compra, equipa y mejora Espadas, Lanzas, Arcos, Flechas (convencionales, sangre, sombra, perforantes, explosivas, energía oscura), las 8 Armaduras especiales, Estilos de Combate, Habilidades, Criaturas y selector de Actos.
- **Criaturas y Combate Montado (`src/entities/mounts.js`, teclas `N` / `M`)**: Invoca al **Caballo de Sombra** o al **Dragón de Sombra** (atacan automáticamente como aliados y pueden montarse sin perder la capacidad de atacar con espadas, lanzas, arcos y poderes).

### 4. Controles
- **PC (Teclado/Mando)** y **Móvil (Joystick circular 360° estilo DLS + botones completos de acción)**.
