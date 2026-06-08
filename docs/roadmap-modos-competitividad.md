# Roadmap de modos, multiplayer y competitividad

Este documento ordena la evolucion de Chess Chess 3x3 como juego mobile first, web y escritorio, manteniendo una base modular para que puedan sumarse modos, contenido, rankings y multiplayer sin romper el loop actual.

## Vision

Chess Chess 3x3 debe sentirse simple de jugar y profundo de optimizar.

La gracia central:

- Mover piezas segun reglas de ajedrez en un tablero 3x3.
- Rotar o voltear la carta objetivo como parte de la solucion.
- Encadenar cartas desde la posicion donde quedaron las piezas.
- Resolver con la menor cantidad de movimientos posible.
- Competir por eficiencia, velocidad, racha, estrellas o progreso.

## Estado actual

Lo construido hasta ahora funciona como el nucleo del modo infinito:

- Tablero persistente entre cartas.
- Mazo infinito con cartas generadas aleatoriamente.
- Estrellas basadas en el minimo calculado por el solver.
- Historial de cartas completadas.
- Repaso de movimientos.
- Reintento para mejorar una carta pasada.
- Animaciones de carta, feedback de victoria y movimientos de carta.
- Selector de modos.
- Contra reloj local en 2, 5 y 10 minutos.
- Daily/Weekly local con archivo anual 2026, futuros bloqueados, racha y records locales.
- Torre inicial con 12 niveles tematicos, limite de movimientos y estrellas locales por nivel.
- Logros y colecciones v1 con desbloqueos locales derivados del progreso.

El modo infinito ya tiene base oficial, pero todavia falta llevarlo a calidad de producto:

- Replays mas visuales y comparables.
- Ranking global.
- Expandir logros, colecciones y equipamiento visual.
- Mejor tutorializacion de records, eficiencia y rachas.
- Separacion futura de historia, exploracion y multiplayer con backend.

## Principios de diseno

- Primero claridad, despues complejidad.
- Todo modo competitivo debe ser reproducible con seed y lista de acciones.
- La UI debe explicar las reglas sin texto excesivo.
- Los modos con ranking deben tener desempates claros.
- El modo historia puede priorizar narrativa sobre ranking.
- Las reglas base del tablero no deben depender del modo.
- Los ataques multiplayer deben sentirse justos, legibles y anticipables.

## Roadmap por capas

### Capa 1: Core infinito

Objetivo: convertir el loop actual en un modo oficial llamado `infinite`.

Incluye:

- Modo Infinito / Run libre.
- Inicio de run.
- Carta actual.
- Cartas completadas.
- Movimientos totales.
- Eficiencia promedio.
- Mejor racha de 3 estrellas.
- Resumen al abandonar o reiniciar.
- Ranking local de runs.

Es la base para el resto del juego.

### Capa 2: Competencia single player

#### Contra reloj

Resolver la mayor cantidad de cartas en un limite de tiempo.

Duraciones:

- 2 minutos.
- 5 minutos.
- 10 minutos.

Metricas:

- Cartas completadas.
- Estrellas totales.
- Movimientos totales.
- Eficiencia promedio.
- Tiempo restante.

Rankings:

- Local.
- Global.
- Por duracion.
- Por temporada.

Desempate sugerido:

1. Mas cartas completadas.
2. Mas estrellas.
3. Menos movimientos.
4. Menor tiempo usado o mayor tiempo restante.

#### Desafios diarios y semanales

Todos los jugadores reciben la misma seed.

Formatos posibles:

- Una carta perfecta.
- Mini-run de 5 cartas.
- Contra reloj diario.
- Desafio semanal mas largo.

Ventaja:

- Es competitivo sin requerir multiplayer en tiempo real.
- Permite ranking global justo.
- Es ideal para temporadas y eventos.

### Capa 3: Progresion single player

#### Modo torre

Modo estilo Candy Crush con camino, niveles y dificultad ascendente.

Estructura:

- Mapa de nodos.
- Niveles disenados por el equipo.
- Movimiento limite por nivel.
- Estrellas por rendimiento.
- Bloqueo/desbloqueo de niveles.
- Posibles vidas o intentos diarios.

Rankings:

- Local por nivel.
- Global por nivel.
- Global por torre/evento.

Notas:

- Este modo es bueno para contenido recurrente.
- Puede sumar eventos semanales con torres temporales.

#### Modo historia

Modo narrativo con personajes, dialogos y situaciones disenadas.

Estructura:

- Mapa o capitulos.
- Sprite de personaje.
- Dialogo antes del puzzle.
- Tablero con situacion a resolver.
- Dialogo posterior a la partida.
- Desbloqueo de escenas.

Ranking:

- No necesita ranking global.
- Puede guardar progreso, estrellas y coleccionables locales.

Notas:

- Este modo sirve para identidad, mundo y retencion emocional.
- Conviene construirlo despues de tener niveles como datos.

### Capa 4: Multiplayer

#### 1v1 por velocidad

Formato:

- Ambos jugadores reciben la misma secuencia de X cartas.
- Gana quien completa todas primero.
- Si se acaba el tiempo, gana quien completo mas cartas.

Desempate:

1. Cartas completadas.
2. Tiempo total.
3. Estrellas.
4. Movimientos.

#### 1v1 por eficiencia + velocidad

Formato:

- Ambos jugadores reciben la misma secuencia de X cartas.
- Gana quien tenga mejor score combinado.

Score sugerido:

- Cartas completadas.
- Estrellas obtenidas.
- Movimientos usados vs objetivo.
- Tiempo usado.

Desempate:

1. Mas cartas completadas.
2. Mas estrellas.
3. Menos movimientos.
4. Menor tiempo.

#### 1v1 con ataques por 3 estrellas

Formato inicial:

- Al completar una carta con 3 estrellas, el jugador obtiene un ataque.
- El ataque altera la carta del oponente o agrega una restriccion temporal.
- El oponente debe recibir un aviso claro antes o en el momento del efecto.

Este es el modo mas complejo y debe prototiparse tarde.

Preguntas clave:

- El ataque afecta la carta actual o la proxima carta?
- El oponente puede ver que viene un ataque?
- El ataque consume un turno, ocurre automatico o se elige?
- Se puede acumular mas de un ataque?
- Como evitamos puzzles imposibles o injustos?
- Como se comunica el cambio sin confundir?

Reglas de seguridad sugeridas:

- Nunca modificar una carta ya completada.
- No aplicar ataques que vuelvan imposible la solucion.
- Registrar cada ataque como `AttackEvent`.
- Mostrar aviso visual y sonoro claro.
- Dejar log visible para ambos jugadores.
- Empezar con ataques simples y reversibles.

Ideas de ataques:

- Rotar la proxima carta del rival.
- Espejar la proxima carta del rival.
- Cambiar el objetivo de una pieza en la proxima carta.
- Bloquear una transformacion de carta por una carta.
- Agregar un movimiento minimo obligatorio.

#### Multiplayer asincronico

Primer multiplayer recomendado antes del tiempo real.

Formato:

- Un jugador genera o comparte un reto.
- Otro jugador juega la misma seed.
- Se comparan resultados.

Ventaja:

- Mas simple que 1v1 live.
- Justo.
- Compatible con replays.
- Bueno para amigos y rankings.

#### Salas privadas, revancha y bots

Sistemas necesarios:

- Crear sala privada.
- Invitar con codigo/link.
- Jugar revancha.
- Mejor de 3.
- Bot de practica.
- Bot para probar matchmaking cuando no hay jugadores.

### Capa 5: Rankings, temporadas y competitividad

Ranking local:

- Primer paso, sin backend.
- Guarda records en el navegador.
- Sirve para probar formulas de scoring.

Ranking global:

- Requiere backend y validacion.
- Debe validar seed, acciones y resultado.

Rankings por modo:

- Infinito.
- Contra reloj 2 minutos.
- Contra reloj 5 minutos.
- Contra reloj 10 minutos.
- Daily.
- Weekly.
- Torre por nivel.
- Torre por evento.
- 1v1 velocidad.
- 1v1 eficiencia.

Excepcion:

- Modo historia no necesita ranking global.

Temporadas:

- Rankings que reinician cada X semanas.
- Recompensas por division.
- Ligas: Bronce, Plata, Oro, Diamante.
- Eventos de tiempo limitado.

Logros y misiones:

- Resolver 10 cartas perfectas.
- Completar 5 cartas seguidas con 3 estrellas.
- Ganar 3 partidas 1v1.
- Completar una torre sin perder vidas.
- Resolver una carta usando rotacion y espejo.
- Mejorar una carta historica.

### Capa 6: UX, replays y progresion liviana

Tutorial interactivo:

- Movimiento de piezas.
- Rotar carta.
- Voltear carta.
- Estrellas.
- Historial.
- Reintento.
- Modos competitivos.

Replays y fantasma:

- Ver una solucion propia.
- Ver una solucion de ranking.
- Competir contra el mejor intento propio.
- Competir contra un amigo de forma asincronica.

Cosmeticos:

- Skins de piezas.
- Marcos de cartas.
- Tableros.
- Efectos al completar.
- Avatares.

Accesibilidad:

- Modo alto contraste.
- Iconos con labels claros.
- Animaciones reducibles.
- Textos legibles en mobile.

### Capa 7: Exploracion procedural

Modo roguelite ligero basado en exploracion y cofres.

Estado actual: v1 jugable implementada.

Fantasia:

- Un peon explora un mapa procedural.
- La camara esta cercana al peon para no mostrar todo el mapa.
- Las zonas no exploradas quedan cubiertas por niebla negra.
- El jugador se encuentra cofres.
- Para abrir un cofre debe resolver una partida random.

Reglas iniciales:

- 5 vidas por run.
- Resolver con 3 estrellas entrega mejor loot.
- Resolver con 2 estrellas entrega loot medio.
- Resolver con 1 estrella entrega loot bajo.
- Resolver con 0 estrellas no entrega loot y hace perder una vida.
- Al morir, la run vuelve a empezar.

Controles:

- Flechas del teclado.
- Click/tap en una casilla cercana.
- Mobile puede sumar un pad simple si el toque no alcanza.

Sistemas necesarios:

- Generador procedural con seed. Estado: implementado.
- Mapa por grilla. Estado: implementado.
- Camara con zoom. Estado: implementado como viewport 7x7 centrado en el peon.
- Fog of war. Estado: implementado.
- Eventos de cofre. Estado: implementado.
- Estado de run: vida, posicion, cofres abiertos y zonas exploradas. Estado: implementado en memoria.
- Tablas de loot por rareza. Estado: implementado v1.
- Inventario local. Estado: pendiente.

Siguiente refinamiento: persistir la expedicion, conectar loot a colecciones/equipamiento y sumar eventos distintos a cofres.

### Exploracion v2: profundidad real

Problemas actuales de la v1:

- El mapa puede terminar sintiendose como un campo abierto.
- El jugador puede ver/revelar demasiado caminando sin resolver objetivos.
- Los objetos looteados todavia no tienen uso real.
- La run no tiene continuidad por pisos, puertas o escaleras.

Mejoras propuestas:

- Definir mapas con estructura: caminos, paredes, puertas, zonas bloqueadas y salas.
- Hacer que algunas areas solo se revelen o desbloqueen despues de resolver cofres/eventos.
- Agregar escaleras, puertas o portales para pasar al siguiente nivel.
- Convertir la exploracion en una cadena de niveles, pisos o biomas.
- Vincular drops a colecciones reales: skins de piezas, skins de tablero, insignias y cosmeticos.
- Crear tablas de drop por rareza y porcentaje.
- Permitir mapas disenados a mano usando una matriz facil de editar.

Formato sugerido de mapa manual:

```text
#########
#P..C..S#
#.###.#.#
#..K..D.#
#...?...#
#########
```

Leyenda:

- `.` camino libre.
- `#` pared.
- `P` inicio del peon.
- `C` cofre.
- `D` puerta.
- `K` llave.
- `S` escalera/salida.
- `?` evento.
- `~` terreno especial o peligro.

Con esto se podria tener contenido disenado por niveles y, encima, aplicar variaciones procedurales encima sin perder intencion de diseno.

## Arquitectura tecnica sugerida

Separar claramente:

- Reglas base del tablero.
- Transformaciones de carta.
- Generacion de cartas.
- Solver y objetivos.
- Modos de juego.
- Scoring.
- Persistencia local.
- Replays.
- Ranking.
- Matchmaking.
- Contenido de niveles.
- Narrativa.

Conceptos clave:

- `GameMode`: define reglas, limites, avance y scoring.
- `Run`: partida actual con inicio, progreso y final.
- `Seed`: permite reproducir desafios.
- `Action`: representa cada jugada del jugador.
- `Replay`: lista de acciones reproducibles.
- `LevelDefinition`: datos de niveles fijos.
- `StoryNode`: dialogos y eventos narrativos.
- `ChallengeDefinition`: daily, weekly o reto compartido.
- `Match`: partida multiplayer.
- `AttackEvent`: efecto competitivo aplicado al rival.
- `LeaderboardEntry`: resultado clasificable.
- `PlayerProfile`: records, progreso y cosmeticos.

## Validacion servidor

Para rankings globales y multiplayer serio:

- El cliente envia seed inicial y lista de acciones.
- El servidor reproduce la partida.
- El servidor valida movimientos.
- El servidor calcula puntaje final.
- El servidor guarda ranking.

Esto evita confiar ciegamente en el cliente.

## Orden recomendado actual

1. Pulir el loop principal.
2. Contenido real.
3. Identidad.
4. Expandir logros.
5. Expandir colecciones y agregar equipamiento visual.
6. Modo exploracion procedural con mapa, niebla, cofres, vidas y loot.
7. Multiplayer asincronico por seed/link.
8. 1v1 velocidad.
9. 1v1 eficiencia.
10. 1v1 con ataques.
11. Backend de validacion y rankings globales.
12. Modo historia sobre la base de niveles, colecciones y narrativa.

## Preguntas abiertas

- La formula principal de ranking debe premiar mas velocidad, eficiencia o estrellas?
- En contra reloj, una carta incompleta al terminar el tiempo cuenta parcialmente?
- En 1v1, las cartas deben ser exactamente iguales o espejadas para variar?
- En ataques, se afecta la carta actual o la proxima?
- Los ataques se eligen o son automaticos?
- La torre usa vidas siempre o solo en eventos?
- El modo historia tiene estrellas o solo progreso narrativo?
- Los cosmeticos se desbloquean por logros, ranking o historia?
- Queremos bots con dificultad basada en tiempo, movimientos o errores simulados?
