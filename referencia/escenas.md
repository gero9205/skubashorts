# Cómo se hace una escena 3D

Una escena es un archivo en `mis-videos/<nombre>/escenas/`. Empieza copiando `escenas/plantilla.js` (lo hace `nuevo`). Tiene uno o
varios **mundos** (lo que existe) y varios **planos** (dónde está la cámara y qué pasa). Cada mundo se arma una sola vez.

```js
import {marca, THREE, V, lerp, ease, tramo, malla, luzConSombra} from 'escenario';
import {escenaBase, cieloDia} from 'piezas/naturaleza';
export default function (motor, b, D) { /* b.plano: cuál; b.dur: cuánto dura */ return esc; }
```

| En `esc` | Qué es |
|---|---|
| `scene` | La escena de three.js |
| `camara` | `{pos, mira, fov, foco, lente, cy, giro}`; se cambia dentro de `actualizar`. `lente` desenfoca el fondo |
| `camara.horizontal` | Lo que cambia de ese plano si el video es de 1920 x 1080. Ver «Escenas a lo ancho» |
| `actualizar(t)` | Pone todo en su lugar para el segundo `t` del plano. **Solo depende de `t`** |
| `luces(i, {mover, cielo, sol, N})` | Mueve las luces en cada toma: de ahí salen las sombras suaves |
| `subtiempos`, `obturador`, `exposicion`, `saturacion`, `vineta`, `bloom` | Acabado |
| `volumen` | Humo y fuego de verdad: `fuegoHumo(…)` o la pieza `ceniza` |
| `anclas` | Puntos para los letreros: `{nombre: () => Vector3}` |

- `marca(b, 'triple', 1.5)`: en qué segundo se dice esa marca (1.5 si no está).
- Nada de `Math.random` ni `Date`: usa `azar(semilla)`. Si no, la imagen parpadea.
- Cada cuadro es el promedio de 64 tomas (16 en las fotos de prueba, por eso se ven con puntitos).

## Recetas: empieza por aquí
Escenas cortas y completas, de un solo plano (`toma`), que ya corren en los dos formatos. Lee la que se parezca a tu tema, copia lo que
sirve a tu escena y cambia lo marcado en MAYÚSCULAS. Verla: `probar agua toma` (las fotos quedan en `./pruebas`).

| Receta | Se ve | Marcas |
|---|---|---|
| `recetas/agua.js` | Lago o mar al atardecer, con olas, reflejo y algo que flota | — |
| `recetas/lluvia.js` | Noche de tormenta, relámpago y ventanas que se prenden | `rayo`, `luz` |
| `recetas/nieve.js` | Nieva y todo se va cubriendo: suelo, pinos y objetos | `nieva` |
| `recetas/humo.js` | Columna de humo que crece. Es lo que más tarda en dibujarse | — |
| `recetas/tierra.js` | El planeta desde el espacio con un punto en un lugar real | `punto` (ancla: `lugar`) |
| `recetas/interior.js` | Una mesa a la luz de una vela, con sombras que tiemblan | — |
| `recetas/maquina.js` | Engranes que embonan y un pistón, en metal | — |

Son de estilo realista. Para papel, plastilina o neón, parte de `escenas/cohete.js`, que también es corta.

## Piezas listas
| Pieza | Para qué | Uso |
|---|---|---|
| `escenario` | Lo básico: `fuegoHumo`, `luzConSombra`, `entorno`, `lienzo`, `relieve`, `tubo`, `malla`, ruido y tiempos | `import {…} from 'escenario'` |
| `piezas/naturaleza` | Cielo de día, luz de ambiente, nieve, pinos, la base de toda escena | `escenaBase(scene)`, `cieloDia(sol, cenit, bajo, brillo).m`, `ambiente(renderer, …)`, `matNieve()`, `pinoFino()`, `conNieve(material)` |
| `piezas/clima` | Cielo con nubes, agua, nieve, lluvia o ceniza que cae, nieve que se pega, relámpago y vela | `cielo({…})`, `agua()`, `caida({tipo})`, `nevada()`, `relampago()`, `vela()`; cada una con su `poner(t, …)`. Ver las recetas |
| `piezas/medidas` | Regla a escala («3 veces un avión») y conteo («18 de 22») | `regla({alto, tramos})` y `.poner(t, {crece, prende})`; `conteo({geo, mat, total, prenden})`, `.poner(t, inicio)`, `.camara(t, dur)` |
| `piezas/montana` | Terreno erosionado: montañas, islas, valles | `const T = terreno({f, n, tam, gotas}); malla(mallaTerreno(T, {color}), material)`; `T.alto(x, z)` |
| `piezas/ceniza` | Columnas de humo, hongos, nubes que corren por el suelo, rayos | `const ce = ceniza({}); esc.volumen = ce;` y en `actualizar`: `ce.limpiar(); ce.columna({base, S, H, …}); ce.flujo({…}); ce.luz(…)` |
| `piezas/estilos` | Escenas de papel, plastilina o neón | Ver «Escenas con estilo» |
| `piezas/globo` | La Tierra: continentes, nubes, hielo, luces de ciudades, neblina | `const g = crearGlobo(); scene.add(g.domo, g.tapon);` y se mueven `g.u.hielo`, `g.u.sol`…; `enGlobo(lat, lon, r)` |

**Para aprender:** `escenas/plantilla.js` (lo mínimo), las recetas, `escenas/volcan.js` (siete mundos con todas las piezas; muy larga, lee solo el pedazo que necesites),
`escenas/cohete.js` (lo mínimo con estilo), `escenas/faro.js` (un video entero en papel, plastilina o neón) y `escenas/calle-neon.js` (coche, ciudad, lluvia y reflejos; un solo plano, con las marcas `viejo` y `nuevo`).

## Escenas con estilo: `piezas/estilos`
Para `papel`, `plastilina` y `neon`. Se arma una vez con estas formas, y `D.estilo` decide cómo se ven. No uses materiales propios ni
`cieloDia`: rompen el estilo.

```js
import {estilo} from 'piezas/estilos';
export default function (motor, b, D) {
  const scene = new THREE.Scene(), E = estilo(D, motor, {escala: 15});          // escala: tamaño del grano, en unidades de la escena
  const torre = E.caja(10, 40, 10, 'piedra'), mar = E.mar(), cielo = E.cielo({hora: 'dia'}); scene.add(torre, mar.grupo, cielo.grupo);
  const esc = E.escena(scene, {hora: 'dia', centro: V(0, 20, 0), caja: 60});    // luz y acabado; caja: media zona con sombra
  esc.actualizar = t => { const tt = E.paso(t); mar.poner(tt); cielo.poner(tt); torre.rotation.y = tt * .2; esc.camara = {…}; };
  return esc;
}
```
- **`E.paso(t)`**: los objetos se mueven con `tt` (en papel y plastilina da 12 poses por segundo); la cámara, con `t`.
- **Formas** (base en y = 0): `caja(ancho, alto, fondo, color)`, `prisma(radioAbajo, radioArriba, alto, lados, color)`, `bola(r, color)`,
  `roca(r, color, semilla)`, `lamina([[x, y], …], grosor, color)` para siluetas, `isla({r, alto, colores})` y
  `pieza(geometria, color)` para cualquier otra de three.js. `blanda(ancho, alto, fondo, orilla)` da una caja con puntos para deformarla.
- **Al final de cada forma** puede ir `{brillo, orilla, torcido, semilla, ancho}`: luz propia, línea de la orilla, qué tan chueca,
  otra variante y grueso de la línea de neón.
- **Colores**: piedra, piedra2, techo, roca, arena, hoja, madera, vela, hueco, mar, nube, oro; cada estilo tiene su tono. O «#RRGGBB».
- **Ambiente**: `suelo({c, lomas, alto})` es tierra firme con lomas al fondo (un grupo, no se mueve); `mar()` con `poner(t)` y `alto(x, z, t)` para que algo flote; `cielo({hora: 'dia' | 'noche', nubes})`;
  `fuego(r, alcance)` con `poner(t, fuerza)`; `pulso(t, i)`, el temblor de mano entre pose y pose.
- **Arma cada mundo una vez** y guárdalo (`MUNDOS` en `faro.js`): hacer las figuras de plastilina en cada plano es lento.
- Revisa los tres con `probar <escena> <plano> --estilo papel` (o `plastilina`, `neon`).
- En neón se ven las orillas: figuras de pocas caras. En papel, capas y siluetas. En plastilina, formas gordas; lo delgado se pierde.

## Que se vea de verdad
- **A escala real.** Anota arriba del mundo cuánto mide una unidad. Tamaños verificados, nunca a ojo.
- **Que pase algo en cada plano:** crece, cae, se abre, choca, se enciende. La cámara entra; no solo da vueltas.
- **Compara con algo cotidiano** al lado: un avión, un camión, una persona.
- **Que el material reaccione:** la nieve se pega, el metal brilla, la lava alumbra alrededor.
- Salen muy bien máquinas, paisajes, ciudades, espacio y objetos. Personas y animales con detalle, no: muestra el lugar o el objeto.
- Nada de logotipos, personajes ni mundos de otros.

## Dónde va cada cosa en vertical (1080 x 1920)
Título en y 300, letras de y 400 a 700, lo importante de y 700 a 1300 y al centro, subtítulo en y 1380. De y 1500 para abajo y
en la orilla derecha van los botones de TikTok e Instagram.

## Dónde va cada cosa en horizontal (1920 x 1080)
| Zona | Dónde |
|---|---|
| Etiqueta del canal | Arriba a la izquierda, y 80 |
| Título y letras | Columna izquierda, de x 96 a 856: título en y 236, renglones en y 384, 526 y 668 |
| **Lo importante** | A la derecha: de x 900 a 1800 y de y 120 a 860, con centro en x 1250, y 520 |
| Subtítulo | Centrado, y 948. No pongas nada que importe de y 890 para abajo |

Detrás de las letras debe quedar algo tranquilo: cielo, mar, pared. La escena llena toda la pantalla; solo lo importante va a la derecha.

## Escenas a lo ancho
La misma escena sirve para los dos formatos. En horizontal la cámara se acerca 1.25 veces y pone lo que miras (`mira`) en x 1250, y 520; con eso
la mayoría de los planos queda bien. Si uno no, dile qué cambia, sin tocar el vertical:

```js
esc.camara = {pos, mira, fov: 40, cy: 1120, horizontal: {acerca: 1.45, cx: 1360, cy: 530}};
```
- `acerca`: qué tanto se acerca (1 = lo mismo que en vertical). `cx`, `cy`: en qué punto de la pantalla queda `mira`, en px de 1920 x 1080.
- También puede llevar `pos`, `mira`, `fov`, `foco`, `lente` o `giro`.
- Lo alto (torres, cohetes) se corta más fácil: `acerca` de 1 a 1.15, o una cámara que lo recorra. Lo ancho o chico aguanta 1.4 o más.
- `import {HORIZONTAL} from 'escenario'` dice si el video es horizontal, por si el mundo necesita más cosas a los lados: a lo ancho se ve
  mucho más paisaje, y ahí se notan las orillas del suelo o del mar.
- Las piezas `estilos`, `medidas` y las escenas de ejemplo ya vienen ajustadas.

## Si algo sale mal
| Se ve | Es | Se arregla |
|---|---|---|
| Un efecto desaparece en Windows | `smoothstep(a, b, x)` con a > b da 0 | `1.0 - smoothstep(b, a, x)` |
| Humo con forma de cilindro o con cortes | `if` y `min` dentro del recorrido del volumen | `mix`, `step` y `max`, sin ramas |
| Una superficie azulada, como sin luz | Triángulos al revés con `DoubleSide` | Voltear el orden de los índices |
| La sombra no sigue a lo que se deforma | Falta la deformación en `customDepthMaterial` | Repetir ahí la misma fórmula |
| Todo el cuadro negro | Un número inválido pasó por el brillo | `max(…, 0.)` antes de cada `pow` |
| Blanco sin detalle | Sol o reflejo muy fuertes | Bajar `exposicion`, la luz o `envMapIntensity` |
| `revisar` dice «parpadeo» y es un relámpago o un destello tuyo | Sube y baja de golpe, y cansa la vista | Uno solo, que suba y baje en más de medio segundo |
| Puntitos en lo desenfocado | Pocas tomas | Es normal en las fotos; el final lleva 64 |
| Dibujo lentísimo | Se usa el procesador y no la tarjeta | Corre `preparar` y mira qué tarjeta dice |
| Algo se atraviesa | Posiciones a ojo | Mide las distancias con números |
