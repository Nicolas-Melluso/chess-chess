# Chess Chess 3x3

Prototipo mobile-first de un puzzle de ajedrez 3x3.

El jugador parte de un tablero aleatorio con Torre, Alfil, Caballo, Reina y Rey. Cada carta objetivo muestra una configuracion completa del tablero. La carta puede rotarse o voltearse, y cada transformacion cuenta como un movimiento.

## Loop jugable

- Tocar una pieza selecciona sus destinos legales.
- Tocar una casilla legal mueve la pieza y suma un movimiento.
- Rotar o voltear la carta tambien suma un movimiento.
- La mano termina cuando el tablero coincide con la carta transformada actual.
- Cada nueva mano genera tablero y carta de forma aleatoria, pero valida que exista solucion.

## Modos disponibles

- Tutorial: 5 lecciones guiadas para aprender movimiento, giros, espejos, combo y caballo.
- Infinito: mazo libre con tablero persistente entre cartas.
- Contra reloj: runs de 2, 5 o 10 minutos con timer visible.
- Daily: desafios deterministas de 2026 con archivo anual local.
- Torre: 12 niveles deterministas de una carta, organizados desde Tierra hasta Cima, con limite de movimientos, estrellas guardadas por nivel y desbloqueo progresivo.
- Exploracion: mapa procedural con niebla, peon explorador, cofres, 5 vidas y loot segun estrellas.
- Logros y coleccion: progreso local con logros derivados, insignias, skins de tablero y sets de piezas desbloqueables.

## Roadmap actual

1. Pulir el loop principal.
2. Agregar contenido real.
3. Definir identidad visual y sonora.
4. Agregar logros.
5. Agregar colecciones de insignias, piezas, skins de tablero y skins de piezas.
6. Prototipar exploracion procedural con mapa, niebla, cofres, vidas y loot. Estado: v1 jugable.
7. Evolucionar exploracion con mapas disenados por matriz, puertas/escaleras, desbloqueo de zonas y loot que desbloquee cosmeticos reales.

## Estructura

- `src/game`: reglas, tablero, piezas, transformaciones, generador y solver.
- `src/game/modes`: definiciones de modos, opciones y contenido inicial.
- `src/ui`: renderizado, sprites SVG e iconos.
- `src/main.js`: orquestacion de eventos.
- `tests/game.test.js`: pruebas basicas de reglas y solvencia.

## Ejecutar

Abrir `index.html` desde un servidor local. Por ejemplo:

```powershell
python -m http.server 5173
```

Luego entrar a `http://localhost:5173`.

## Probar reglas

```powershell
npm test
```
# chess-chess
