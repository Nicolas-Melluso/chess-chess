# Plan de implementacion del roadmap

Este plan convierte el roadmap de modos, multiplayer, rankings y progresion en una secuencia de trabajo concreta.

## Objetivo

Hacer crecer Chess Chess 3x3 sin romper el loop que ya funciona.

La estrategia:

- Pulir el loop principal hasta que cada modo tenga cierre claro.
- Sumar contenido real antes de abrir sistemas mas grandes.
- Definir identidad visual y sonora.
- Agregar progresion liviana con logros.
- Agregar colecciones cosmeticas que no afecten gameplay.
- Prototipar exploracion como modo nuevo cuando la base sea solida.

## Orden de producto actual

Este es el orden decidido para avanzar sin romper lo construido:

1. Pulir el loop principal.
2. Contenido real.
3. Identidad.
4. Expandir logros.
5. Expandir colecciones de insignias, piezas, skins de tablero y skins de piezas.
6. Modo exploracion procedural con mapa, niebla, cofres, vidas y loot.

Todo lo que aparezca despues debe entrar como detalle de una de estas capas o quedar en backlog futuro.

## Estado de avance

### Ya construido

- Loop jugable 3x3.
- Piezas: Torre, Alfil, Caballo, Reina y Rey.
- Carta objetivo con rotacion y espejos.
- Tablero persistente entre cartas.
- Cartas infinitas generadas aleatoriamente.
- Solver para estimar minimo de movimientos.
- Estrellas por rendimiento.
- Historial de cartas completadas.
- Repaso de movimientos.
- Reintento para mejorar una carta pasada.
- Animaciones y feedback visual.
- Selector de modos desde la primera pantalla.
- Modo Contra Reloj con duraciones de 2, 5 y 10 minutos.
- Modo Daily/Weekly local con archivo anual 2026, futuros bloqueados y progreso local.
- Modo Torre inicial con 12 niveles tematicos, limite de movimientos y estrellas guardadas por nivel.
- Modo Tutorial inicial con 5 lecciones guiadas.
- Logros y coleccion v1 con desbloqueos locales derivados del progreso.

### Lectura correcta del estado actual

Lo actual es una v1 avanzada del loop infinito con arquitectura de modos inicial.

Los modos `infinite`, `timeAttack`, `daily` y `tower` ya viven separados. El proximo paso es completar progreso local, records y resumen/ranking por modo antes de sumar historia o multiplayer.

## Capa 1: Pulir el loop principal

Objetivo:

- Que jugar una run completa sea claro, fluido y satisfactorio en todos los modos existentes.

Incluye:

- Final claro de modo infinito.
- Final claro de contra reloj.
- Final claro de daily/weekly.
- Final claro de torre.
- CTA obvia al terminar: continuar, reintentar, siguiente pendiente, volver al menu o ver replay.
- Resumen de resultado con estrellas, movimientos, reinicios, eficiencia, racha y record.
- Mensajes de "mejoraste" o "no mejoraste" cuando corresponda.
- Replays mas visuales.
- Timings de animacion consistentes.
- Mobile polish: alto maximo de paneles, scroll contenido, botones grandes y sin overflow.

Criterios:

- Ningun modo termina en un estado ambiguo.
- El jugador siempre sabe que logro y que puede hacer despues.
- Completar una carta no traba la interaccion.
- El historial y los pasos no crecen fuera de su contenedor.
- El resultado importante queda guardado en progreso local.

### Sprint actual recomendado: cierre de loop

Orden de implementacion:

1. Revisar finales de modo y estados terminados.
2. Normalizar resumen final por modo.
3. Agregar CTAs consistentes: continuar, reintentar, siguiente pendiente, menu, replay.
4. Mostrar record anterior vs resultado nuevo.
5. Mejorar replay visual con timeline, play/pause y estado inicial/final.
6. Revisar performance del movimiento final de carta.
7. Ajustar mobile: paneles con alto maximo, scroll interno y sin saltos de layout.

Resultado esperado:

- Infinito, Contra reloj, Daily/Weekly y Torre se sienten completos aunque todavia falte contenido.

## Capa 2: Contenido real

Objetivo:

- Reemplazar contenido de placeholder por contenido jugable, disenado y progresivo.

Incluye:

- Mas niveles de torre hechos a mano.
- Niveles de torre con tematicas de ascenso: tierra, cantera, muralla, castillo, cielo.
- Daily y weekly con seeds disponibles desde inicio de anio hasta la fecha actual.
- Tutorial avanzado para reglas menos obvias.
- Variantes de dificultad por cantidad de movimientos, transformaciones y posicion inicial.

Criterios:

- El contenido tiene curva de dificultad.
- Los niveles pueden vivir como datos y no como UI hardcodeada.
- Cada modo tiene suficientes ejemplos para sentirse real.

## Capa 3: Identidad

Objetivo:

- Que Chess Chess tenga personalidad propia y no parezca solo un prototipo funcional.

Incluye:

- Logo.
- Marca visual del tablero 3x3.
- Paleta final.
- Sonidos por accion.
- Animaciones diferenciales por modo.
- Iconografia consistente.
- Naming final de conceptos: carta, run, estrellas, seed, repaso, torre.

Criterios:

- La pantalla inicial comunica el juego sin explicar demasiado.
- Cada modo tiene una silueta visual reconocible.
- La UI mantiene legibilidad mobile first.

## Capa 4: Logros

Objetivo:

- Dar objetivos de mediano plazo sin alterar la justicia competitiva.

Estado: v1 implementada con logros locales derivados del progreso de Infinito, Contra reloj, Daily/Weekly y Torre.

Ejemplos:

- Completar 10 cartas.
- Completar 5 cartas seguidas con 3 estrellas.
- Resolver una carta con rotacion y espejo.
- Mejorar una carta historica.
- Completar un daily.
- Mantener 7 dias de racha.
- Completar un piso de torre sin reinicios.
- Terminar contra reloj de 2 minutos con X cartas.

Criterios:

- Los logros se calculan desde progreso local. Estado: implementado.
- El jugador ve progreso parcial. Estado: implementado.
- Los logros no obligan a jugar un unico modo.
- Los logros pueden entregar cosmeticos. Estado: implementado como desbloqueo de coleccion v1.

## Capa 5: Colecciones

Objetivo:

- Crear recompensas coleccionables que motiven sin dar ventaja mecanica.

Estado: v1 implementada con insignias, skins de tablero y sets de piezas desbloqueables por logros.

Tipos:

- Insignias.
- Skins de piezas.
- Skins de tablero.
- Skins de piezas por rareza.
- Marcos de carta.
- Efectos de completar carta.

Reglas:

- Los cosmeticos no modifican movimientos, estrellas ni scoring.
- Pueden desbloquearse por logros, torre, daily, exploracion o eventos.
- Cada item debe tener rareza, origen y fecha de obtencion.

Criterios:

- Existe inventario local. Estado: implementado como coleccion derivada del progreso.
- Existe equipamiento visual. Estado: pendiente.
- Se puede ver que items faltan. Estado: implementado.

## Capa 6: Modo exploracion procedural

Estado: v1 jugable implementada.

Objetivo:

- Crear un modo roguelite ligero donde el puzzle aparece como consecuencia de explorar.

Fantasia:

- El peon camina por un mapa procedural.
- La camara esta con zoom para no mostrar el mapa entero.
- Las zonas no exploradas quedan ofuscadas con negro.
- El jugador descubre cofres y eventos.
- Los cofres se abren resolviendo una partida random.

Controles:

- Flechas del teclado.
- Click o tap para moverse a una casilla cercana.
- Mobile: movimiento por toque o pad discreto si hace falta.

Mapa:

- Grid procedural.
- Fog of war.
- Camara centrada en el peon.
- Zonas exploradas persistentes durante la run.
- Cofres como eventos iniciales.

Cofres:

- Al tocar un cofre se abre una partida random.
- Si obtiene 3 estrellas, tira en la mejor tabla de loot.
- Si obtiene 2 estrellas, tira en una tabla media.
- Si obtiene 1 estrella, tira en una tabla baja.
- Si no obtiene estrellas, pierde vida.

Vidas:

- 5 vidas por run.
- Si llega a 0 vidas, muere y vuelve a empezar.
- Al morir se pierde el mapa de esa run.
- El loot obtenido puede definirse luego si se conserva siempre o solo al salir vivo.

Loot:

- Rarezas iniciales: comun, raro, epico, legendario.
- 3 estrellas: mas chance de raro/epico/legendario.
- 2 estrellas: comun/raro con baja chance epica.
- 1 estrella: comun con baja chance raro.
- 0 estrellas: sin loot y pierde vida.

Evolucion pendiente:

- Cambiar la exploracion para que el jugador no pueda revelar todo solo caminando en campo abierto.
- Definir reglas de descubrimiento mas interesantes: zonas bloqueadas, puertas, llaves, paredes, caminos y areas que se desbloquean al resolver cofres o eventos.
- Conectar loot con recompensas reales: skins de tablero, skins de piezas, insignias, marcos de carta y cosmeticos equipables.
- Implementar drops por porcentaje y rareza: comun, raro, epico, legendario y posibles drops secretos.
- Crear un sistema de mapas disenados a mano con matriz simple para completar valores.
- Permitir mezclar mapas manuales con variaciones procedurales controladas.
- Agregar escaleras, puertas o portales para pasar al siguiente nivel de exploracion.
- Convertir la exploracion en una cadena de pisos o zonas, no un unico mapa aislado.

Formato sugerido para mapas manuales:

- Usar una matriz de strings o caracteres legibles.
- `.` camino libre.
- `#` pared o zona bloqueada.
- `P` posicion inicial del peon.
- `C` cofre.
- `D` puerta.
- `K` llave.
- `S` escalera o salida al siguiente nivel.
- `?` evento sorpresa.
- `~` terreno especial o peligro.

Ejemplo conceptual:

```text
#########
#P..C..S#
#.###.#.#
#..K..D.#
#...?...#
#########
```

Criterios:

- El modo usa las mismas reglas base del puzzle. Estado: implementado.
- El mapa y los cofres se pueden reproducir con seed. Estado: implementado.
- La run de exploracion guarda vida, posicion, mapa explorado y cofres abiertos durante la sesion. Estado: implementado en memoria.
- El jugador entiende por que gano o perdio loot. Estado: implementado en resumen y panel de mapa.
- Persistencia profunda de la expedicion entre recargas. Estado: pendiente.
- Inventario/equipamiento conectado al loot. Estado: pendiente.
- Editor o definicion manual de mapas por matriz. Estado: pendiente.
- Puertas, escaleras y continuidad entre niveles. Estado: pendiente.
- Bloqueo/desbloqueo de areas con progresion real. Estado: pendiente.

## Fase 1: Loop base

Estado: casi completa.

Objetivo:

- Que el juego actual se entienda, se sienta bien y no cambie accidentalmente.

Criterios:

- UI clara.
- Carta nueva al completar.
- Tablero persistente.
- Estrellas claras.
- Historial y repaso funcionales.
- Reintento de carta historica funcional.
- Tests de reglas principales.

Pendientes menores:

- Pulir textos finales.
- Revisar mobile en mas tamanos.
- Agregar opcion de reducir animaciones.

## Fase 2: Arquitectura de modos

Estado: proxima fase recomendada.

Objetivo:

- Convertir el loop actual en el primer modo formal: `infinite`.

Crear:

- `GameMode`.
- `Run`.
- `Action`.
- `Replay`.
- `Scoring`.
- `ModeRegistry`.

Cada modo debe definir:

- Como empieza.
- Como genera cartas.
- Como avanza.
- Como calcula estrellas.
- Como calcula score.
- Si tiene limite de tiempo.
- Si tiene limite de movimientos.
- Que pasa al completar.
- Que pasa al fallar.

Criterios:

- El modo infinito actual funciona mediante `GameMode`.
- La UI no contiene reglas especificas del modo.
- Cada accion del jugador queda representada como dato.
- El historial y el replay usan la misma fuente de verdad.

## Fase 3: Seeds y reproducibilidad

Objetivo:

- Que una partida pueda repetirse exactamente.

Crear:

- RNG deterministico.
- Seed de run.
- Seed de carta.
- Generacion reproducible de tablero y cartas.

Necesario para:

- Daily challenge.
- Retos entre amigos.
- Rankings globales.
- Validacion servidor.
- Replays confiables.

Criterios:

- La misma seed genera la misma secuencia.
- Se puede guardar y compartir una seed.
- Tests verifican que dos runs con la misma seed coinciden.

## Fase 4: Modo infinito formal

Objetivo:

- Convertir la v1 actual en "Modo Infinito / Run libre".

Agregar:

- Inicio de run.
- Abandonar run.
- Reiniciar run.
- Resumen final.
- Movimientos totales.
- Cartas completadas.
- Estrellas totales.
- Eficiencia promedio.
- Mejor racha.
- Ranking local de runs.

Criterios:

- El jugador puede empezar y terminar una run.
- El resultado queda guardado localmente.
- Se pueden comparar runs.

## Fase 5: Contra reloj

Objetivo:

- Crear el primer modo competitivo single player.

Estado: primera version implementada.

Duraciones:

- 2 minutos.
- 5 minutos.
- 10 minutos.

Reglas:

- El tablero persiste entre cartas.
- La run termina cuando acaba el tiempo.
- Gana valor resolver muchas cartas sin perder eficiencia.

Metricas:

- Cartas completadas.
- Estrellas.
- Movimientos.
- Eficiencia.
- Tiempo restante.

Criterios:

- Selector de duracion. Estado: implementado.
- Timer visible. Estado: implementado.
- Resumen final.
- Ranking local por duracion.

## Fase 6: Daily y weekly challenge

Objetivo:

- Crear desafios competitivos con la misma seed para todos.

Estado: Daily/Weekly local implementado para el archivo anual 2026, con dias futuros bloqueados y ranking local.

Version local actual:

- Seed por fecha.
- Daily de una mini-run.
- Weekly mas largo.
- Ranking local.
- Racha diaria local.
- Sugerencia de siguiente desafio pendiente.

Version global futura:

- Seed generada por servidor.
- Ranking global diario/semanal.
- Validacion servidor.

Criterios:

- El desafio del dia se mantiene igual durante el dia.
- El jugador puede repetir o se define intento unico.
- El resultado queda guardado.

## Fase 7: Ranking local y temporadas base

Objetivo:

- Probar formulas competitivas sin backend.

Rankings locales:

- Infinito.
- Contra reloj 2 minutos.
- Contra reloj 5 minutos.
- Contra reloj 10 minutos.
- Daily.
- Weekly.
- Torre por nivel cuando exista.

Agregar:

- Tabla de records.
- Mejor intento.
- Fecha.
- Modo.
- Seed.
- Replay asociado.

Temporada local experimental:

- Nombre de temporada.
- Fecha de inicio.
- Fecha de fin.
- Records dentro de la temporada.

Criterios:

- Se puede ver el mejor resultado por modo.
- El score no depende de textos de UI.
- Los empates se ordenan de forma estable.

## Fase 8: Replays y fantasma

Objetivo:

- Hacer que las partidas sean revisables y comparables.

Agregar:

- Reproducir replay desde seed y acciones.
- Ver solucion propia.
- Ver mejor intento propio.
- Competir contra fantasma propio.

Criterios:

- Un replay reproduce el mismo resultado.
- El historial visual usa datos de `Replay`.
- Un intento guardado puede auditarse.

## Fase 9: Multiplayer asincronico

Objetivo:

- Primer multiplayer sin tiempo real.

Formato:

- Crear reto con seed.
- Compartir codigo o link.
- Otro jugador juega la misma secuencia.
- Se comparan resultados.

Variantes:

- Una carta.
- X cartas.
- Mini-run contra reloj.

Criterios:

- No requiere que ambos esten conectados.
- Los resultados son comparables.
- Usa la misma base de seeds y replays.

## Fase 10: 1v1 velocidad

Objetivo:

- Primer duelo live simple.

Formato:

- Ambos jugadores reciben la misma secuencia de X cartas.
- Gana quien completa primero.
- Si nadie termina, gana quien completo mas cartas.

UI necesaria:

- Progreso propio.
- Progreso rival.
- Tiempo.
- Movimientos propios.
- Evento "rival completo una carta".

Criterios:

- No hay ataques.
- No hay reglas especiales.
- El resultado es facil de entender.

## Fase 11: 1v1 eficiencia + velocidad

Objetivo:

- Segundo duelo live, mas estrategico.

Formato:

- Ambos juegan X cartas.
- Gana quien logre mejor score combinado.

Score:

- Cartas completadas.
- Estrellas.
- Movimientos.
- Tiempo.

Criterios:

- Formula visible y testeada.
- Desempates claros.
- Resumen post partida.

## Fase 12: 1v1 con ataques

Objetivo:

- Prototipar el modo mas distintivo sin volverlo injusto.

Condicion inicial:

- Completar una carta con 3 estrellas otorga un ataque.

Decisiones pendientes:

- Ataque automatico o elegido?
- Afecta carta actual o proxima?
- Se puede acumular?
- Se puede defender?
- Cuanto aviso recibe el rival?

Reglas recomendadas:

- Empezar afectando solo la proxima carta.
- Mostrar aviso claro al rival.
- Registrar el ataque en el log.
- Evitar ataques que hagan imposible la carta.
- Limitar cantidad de ataques acumulados.

Criterios:

- El rival entiende que paso.
- La partida sigue siendo justa.
- Cada ataque es reproducible en replay.

## Fase 13: Modo torre

Objetivo:

- Crear progresion tipo Candy Crush.

Estado: primera version expandida implementada con 12 niveles deterministas de una carta, tematicas de ascenso, estrellas locales por nivel y desbloqueo progresivo.

Crear:

- `LevelDefinition`.
- Mapa simple de niveles.
- Estados bloqueado/desbloqueado.
- Estrellas por nivel.
- Movimiento limite.
- Ranking por nivel.

Ejemplo de nivel:

```js
{
  id: "tower-1-001",
  board: { rook: 0, bishop: 4, knight: 2, queen: 8, king: 6 },
  targets: [
    { rook: 3, bishop: 4, knight: 7, queen: 8, king: 6 }
  ],
  moveLimit: 5,
  stars: {
    three: 3,
    two: 4,
    one: 5
  }
}
```

Criterios:

- Completar un nivel desbloquea el siguiente.
- El nivel se puede repetir para mejorar estrellas.
- El contenido vive como datos, no hardcodeado en UI.

## Fase 14: Vidas e intentos diarios

Objetivo:

- Sumar estructura mobile casual sin afectar el infinito competitivo.

Aplicar a:

- Torre.
- Eventos.
- Algunos challenges.

No aplicar a:

- Modo infinito libre.
- Practica.

Criterios:

- El jugador entiende por que pierde una vida.
- Las vidas no bloquean el core del juego.
- La regeneracion es clara.

## Fase 15: Modo historia

Objetivo:

- Crear una experiencia narrativa con puzzles disenados.

Crear:

- `StoryNode`.
- Dialogos.
- Personajes.
- Escenas antes y despues de puzzles.
- Capitulo/mapa.
- Progreso narrativo.

Estructura:

- Dialogo inicial.
- Puzzle.
- Resultado.
- Dialogo posterior.
- Desbloqueo.

Criterios:

- No requiere ranking global.
- Puede guardar estrellas o coleccionables.
- La historia usa niveles como datos.

## Fase 16: Backend y ranking global

Objetivo:

- Permitir rankings globales confiables.

Servidor valida:

- Seed.
- Modo.
- Lista de acciones.
- Resultado declarado.
- Score calculado.

Agregar:

- Cuenta de jugador.
- Leaderboards.
- Temporadas.
- Divisiones.
- Anti-cheat basico.

Criterios:

- El servidor reproduce y valida partidas.
- El ranking no confia ciegamente en el cliente.
- Se pueden resetear temporadas.

## Fase 17: Progresion, logros y cosmeticos

Objetivo:

- Dar motivacion a largo plazo sin tocar la justicia competitiva.

Agregar:

- Logros.
- Misiones diarias.
- Skins de piezas.
- Tableros.
- Marcos de cartas.
- Efectos visuales.
- Avatares.

Criterios:

- Los cosmeticos no afectan gameplay.
- Los logros no obligan a jugar modos que el jugador no quiere.
- La progresion acompana, no tapa el puzzle.

## Primeros sprints recomendados

### Sprint 1: Fundacion de modos

Tareas:

1. Crear `GameMode`.
2. Crear `ModeRegistry`.
3. Crear `Run`.
4. Migrar el loop actual a `infinite`.
5. Mantener UI y comportamiento actual.
6. Tests de compatibilidad.

Resultado:

- El juego se ve igual, pero internamente ya es un modo formal.

### Sprint 2: Actions y replay base

Tareas:

1. Crear modelo de `Action`.
2. Guardar movimientos de pieza como acciones.
3. Guardar rotaciones y espejos como acciones.
4. Hacer que historial y repaso lean de acciones.
5. Reproducir una carta desde acciones.

Resultado:

- El juego empieza a ser auditable y preparado para ranking.

### Sprint 3: Seeds

Tareas:

1. Crear RNG deterministico.
2. Reemplazar generacion aleatoria directa.
3. Guardar seed de run.
4. Guardar seed de carta.
5. Tests de reproducibilidad.

Resultado:

- Podemos compartir retos y crear dailies.

### Sprint 4: Infinito formal

Tareas:

1. Pantalla o panel de inicio de run.
2. Resumen de run.
3. Ranking local de infinito.
4. Mejor racha.
5. Eficiencia promedio.

Resultado:

- El modo infinito queda listo como primer modo real.

### Sprint 5: Contra reloj

Tareas:

1. Selector 2/5/10 minutos.
2. Timer.
3. Fin de partida por tiempo.
4. Resumen.
5. Ranking local por duracion.

Resultado:

- Primer modo competitivo nuevo.

## No hacer todavia

- Backend global antes de seeds y replays.
- 1v1 con ataques antes de 1v1 simple.
- Historia antes de tener niveles como datos.
- Vidas antes de definir bien torre/eventos.
- Ranking global sin validacion servidor.

## Decisiones pendientes

- Formula exacta de score por modo.
- Si daily permite un intento o multiples intentos.
- Si contra reloj premia tiempo restante o solo cartas resueltas.
- Si 1v1 eficiencia usa formula visible o ranking oculto.
- Si ataques se eligen manualmente o se activan solos.
- Si torre usa vidas desde el inicio.
- Si historia usa estrellas, coleccionables o ambos.
