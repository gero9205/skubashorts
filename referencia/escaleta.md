# La escaleta: qué se ve en cada frase

`video.json` tiene el guion y la **escaleta**, que es la lista de planos en orden. Cada plano entra cuando la voz dice su frase.

```json
{
 "titulo": "Una erupción puede enfriar la Tierra siglos",
 "guion": "Una erupción como esta puede enfriar la Tierra durante siglos. La columna…",
 "pregunta": "¿Qué te daría más miedo: la erupción o los siglos de frío? Comenta 1 o 2.",
 "color": "ambar",
 "musica": "musica.mp3", "volumen_musica": 0.14,
 "datos": [{"dato": "18 de 22 avances coinciden", "fuentes": ["https://…", "https://…"]}],
 "escaleta": [
  {"tipo": "escena3d", "escena": "volcan", "plano": "erupcion", "titulo": "Una erupción como esta", "sube": 92,
   "lineas": ["ENFRÍA", "LA TIERRA", "¡SIGLOS!"], "acento": 2,
   "marcas": {"l0": "puede enfriar", "l1": "la tierra", "l2": "siglos"}},
  {"tipo": "numeros", "titulo": "El estudio comparó", "desde": "un estudio comparó", "items": ["51", "22"],
   "etiquetas": ["Erupciones", "Avances de hielo"], "marcas": {"n0": "51", "n1": "22"}}
 ]
}
```

| Campo del video | Qué es |
|---|---|
| `guion`, `pregunta` | Lo que dice la voz, con su puntuación. La puntuación importa: con ella se ubican las palabras |
| `color` | `teal`, `ambar`, `violeta`, `coral`, `lima`, `rosa`, `naranja`, `azul`, `rojo`, `amarillo`, `verde` (o en inglés: `orange`, `blue`…) o uno propio («#FF6A3D»). Sin él, el de `marca.json` |
| `estilo` | `realista` (si no se pone), `papel`, `plastilina` o `neon`. La escena tiene que usar la pieza `estilos` |
| `idioma` | `es` (si no se pone) o `en`. De ahí salen la firma, la tarjeta final, `publicar.txt`, el acento de Gemini y los tiempos de los subtítulos. Es de cada video: en `marca.json` solo decide cómo nacen los nuevos |
| `formato` | `vertical` (si no se pone, 1080 x 1920) u `horizontal` (1920 x 1080). Es de cada video: en `marca.json` solo decide cómo nacen los nuevos |
| `letra`, `letra_texto` | Letra de los títulos grandes y de lo demás: un nombre de Google Fonts («Bangers») o un archivo .ttf, .otf o .woff2 junto a `marca.json` o en la carpeta del video |
| `voz`, `estilo_voz` | Para Gemini: qué voz y cómo habla («seria, pausada, acento colombiano») |
| `etiqueta` | El letrero chico de arriba. Sin él, el de `marca.json` |
| `musica` | Opcional, un archivo tuyo o con licencia. Baja sola cuando habla la voz |
| `cierre` | `false` quita la tarjeta final con el nombre del canal |
| `firma` | «Hecho con SkubaShorts» (en inglés, «Made with SkubaShorts»): `true` (en el video y en `publicar.txt`, si no se pone), `"texto"` (solo en `publicar.txt`) o `false` (sin firma) |
| `ajustes` | `{"dos veces": 4.23}`: si una frase quedó corrida, fija su segundo a mano |
| `datos` | De dónde sale cada cifra, con dos fuentes de sitios distintos |
| `portada` | `{"en": 12.4, "lineas": ["¿SE CAYÓ", "EL FARO?"], "acento": 1}`: segundo del video, hasta 3 renglones cortos y cuál va en color |
| `descripcion` | Lo que va en la descripción: un texto o una lista de párrafos. Las fuentes, los capítulos y la nota de recreación se agregan solos |
| `hashtags` | Lista de hasta 5: `["ciencia", "volcanes"]` |

`estilo`, `letra`, `letra_texto`, `voz`, `estilo_voz`, `color`, `etiqueta` y `firma` también van en `marca.json`, para todos los videos; lo que diga
`video.json` manda.

## `marca.json`: lo que se repite en todos los videos
Está en la carpeta de trabajo, junto a `mis-videos`. Lo crea `preparar`:

```json
{"nombre": "Mi Canal", "usuario": "@micanal", "cierre": "Sígueme para más", "etiqueta": "Ciencia", "color": "ambar", "firma": true}
```
- `nombre`, `cierre` y `usuario` salen en la tarjeta final; `etiqueta`, arriba a la izquierda durante todo el video. Cámbialas todas: `plan` avisa si quedó «Tu canal».
- Si los videos son en inglés, también `"idioma": "en"`. `modelo_voz` cambia el modelo de voz de Gemini.

## Campos de cualquier plano
| Campo | Qué es |
|---|---|
| `desde` | Las primeras palabras de su frase, tal como están en el guion. El primer plano no lo lleva |
| `titulo` | La línea chica de arriba |
| `marcas` | `{"nombre": "palabras del guion"}`: cuándo pasa algo dentro del plano. `"fin:380 mil"` es cuando se termina de decir |
| `corte` | `true`: entra de golpe. Sin él, hay un fundido corto. Entre planos 3D, casi siempre `true` |
| `sin_karaoke` | `true`: sin subtítulo en ese plano |
| `capitulo` | Nombre del capítulo que empieza en ese plano. Son para YouTube: al menos 3, y de 10 s o más cada uno |
| `sube` | Sube el título y las letras (92 deja lugar para tres renglones). En horizontal no hace falta: no cambia nada |

## Tipos
| Tipo | Para qué | Campos | Marcas |
|---|---|---|---|
| `escena3d` | La animación 3D. Abre el video y ocupa casi todo | `escena` (archivo), `plano`, `lineas`, `acento`, `cuenta`, `rotulos` | `l0`, `l1`, `l2`, `inicio`, `fin` y las de la escena |
| `foto` | Una imagen tuya con acercamiento lento | `imagen` (archivo en la carpeta del video), `lado` (-1 o 1), `lineas`, `acento` | `l0`, `l1`, `l2` |
| `titular` | Frase en letras gigantes | `lineas` (hasta 3), `acento`, `fondo` (piso, rayos, ondas, orbitas, franjas, trama) | `l0`, `l1`, `l2` |
| `contador` | Una cifra que sube | `valor`, `de`, `prefijo`, `sufijo`, `decimales`, `unidad`, `nota`, `formato: "anio"` | `inicio`, `fin`, `nota` |
| `numeros` | 2 a 4 números con etiqueta | `items`, `etiquetas` | `aparece`, `n0`…, `e0`… |
| `comparacion` | A contra B | `modo` (`volumen` o `barras`), `a` y `b` (`{valor, etiqueta}`), `texto`, `subtexto` | `crece`, `texto` |
| `barras` | Hasta 5 valores | `barras` (`[{etiqueta, valor, destacada, sufijo}]`), `unidad` | `crece`, `b0`… |
| `linea_tiempo` | Fechas a escala | `inicio`, `puntos` (`[{etiqueta, en}]`), `hasta`, `llenar_hasta`, `cuenta`, `camino` (cerca, lejos, cerca_a_lejos) | `inicio`, `fin`, `origen`, `nota` |
| `personas` | «4 de cada 10» | `n` (hasta 40), `destacadas`, `texto`, `subtexto` | `destaca`, `texto` |
| `particulas` | Una cantidad enorme que cae y hace montón | `valor`, `unidad`, `redondeo` | `fin`, `unidad` |
| `ambiente` | Respirar: una frase sin dato | `color`, `etiquetas` (hasta 4) | — |

**En `escena3d`:**
- `lineas`: golpes de texto. Cada una es texto o `{"texto", "fila", "hasta", "acento"}`; `hasta` es la marca en que se borra, para poner
  otra en su lugar. `acento` es cuál va en color (la primera es 0).
- `cuenta`: `{"a": 72, "unidad": "metros", "prefijo", "sufijo", "decimales"}`. O cuenta o líneas, no las dos.
- `rotulos`: `[{"texto": "UN AVIÓN", "ancla": "avion", "marca": "avion"}]`, letrero con línea hacia un punto que la escena ofrece en `esc.anclas`.

## En horizontal
La escaleta es la misma. Cambia el acomodo:
- **Letras a la izquierda y lo que se ve a la derecha:** `escena3d`, `foto`, `comparacion`, `barras`, `personas`, `particulas`.
- **Todo al centro:** `titular`, `contador`, `numeros`, `linea_tiempo`, `ambiente` y la tarjeta final.
- Una `foto` parada (vertical) se ve completa a la derecha, con ella misma borrosa atrás; una acostada llena la pantalla.
- El subtítulo es un renglón más largo, abajo. Los planos aguantan unos 3 s más que en vertical.
- Letras cortas: a partir de unas 14 letras por renglón se hacen chicas para caber en su columna.

## Reglas que hacen que funcione
- El primer plano es 3D y ya está pasando algo. 25 s o más de 3D en un video de un minuto.
- Un plano por frase, de 2 a 6 s. El último puede durar hasta 11.
- Letras grandes de 1 a 3 palabras. Uno o dos planos sin 3D para respirar; máximo 4 `titular`.
- En pantalla solo salen cifras que la voz dice. `plan` avisa si una no está en el guion ni en `datos`; si es una equivalencia correcta, déjala.
