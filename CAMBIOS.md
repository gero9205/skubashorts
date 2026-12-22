# Cambios

## 1.4.0
Primera versión pública, con licencia MIT. **Antes se llamaba cortos-3d**; si tenías esa carpeta en `.claude/skills`, bórrala para que no queden dos.
- **Firma opcional:** «Hecho con SkubaShorts», chico, arriba a la derecha, y una línea con el enlace en `publicar.txt`. Se quita con
  `"firma": false` en `marca.json` o en `video.json`; con `"texto"` queda solo en la descripción. La portada nunca la lleva.
- **Videos en inglés**, además de español: `nuevo <nombre> --idioma en`, o `"idioma": "en"` en `video.json`. Cambian la firma, la tarjeta final, `publicar.txt`, el letrero del
  borrador, la voz de Gemini (Charon, nativa de Estados Unidos) y la forma de contar sílabas y cifras, de donde salen los subtítulos. Los tres ejemplos y la guía vienen en los dos idiomas.
- `plan` avisa si el guion está en un idioma y el video en otro.
- `preparar` y `plan` dicen de qué canal es el video y avisan si el `marca.json` viene de una carpeta de más arriba, que puede ser de otro canal.
- `plan` avisa si quedó «Tu canal» en `marca.json`, si no conoce el color y si la escena todavía no tiene un plano de la escaleta.
- Colores nuevos por nombre: naranja, azul, rojo, amarillo y verde, en español o en inglés.
- En `hoja.jpg`, cada plano lleva su título, no el nombre interno.
- Corregido: al volver a dibujar un solo plano con corte directo, a veces se colaba un cuadro vacío al principio.
- Las pruebas vienen incluidas, en `pruebas/`.
- Se instala y se actualiza con git.

Las versiones anteriores no se publicaron: se cuentan aquí para que se sepa de dónde viene cada cosa.

## 1.3.0
**Nuevo**
- `borrador`: un video chico y rápido para ver el movimiento antes de montar, con la voz o sin ella. El de 2 minutos 16 segundos tardó minuto y
  medio, contra casi 14 minutos del final, en una PC con tarjeta RTX 4060 Ti.
- `portada`: sin subtítulo y con letras grandes, del segundo que elijas. Se puede dejar escrita en `video.json`.
- `montar` deja `publicar.txt` (título, descripción, capítulos, fuentes y hashtags) y los subtítulos aparte, en `.srt`. `textos` los rehace.
- Siete **recetas**: agua, lluvia, nieve, humo, la Tierra, un interior con vela y una máquina. Son escenas cortas para empezar sin tener que
  leer la del volcán completa. Traen una pieza nueva, `clima`.
- Ahora apruebas en dos momentos: primero el guion con la foto del primer plano, y después todas las fotos con el borrador.

**Corregido**
- Si a la grabación le falta una frase larga, `voz` y `plan` suelen avisarlo (en las pruebas, 15 de 19 veces). Con las cortas falla más: 9 de 19.
  Oye siempre tu grabación contra el guion.
- `plan` avisa si una cifra en pantalla no está en el guion y si quedaron el título o las fuentes de ejemplo.
- Una opción mal escrita (`--orientacion` en vez de `--formato`) ya no se ignora: te dice cuál es la correcta.
- Un montaje rápido (`--tomas 16`) ya no borra los planos buenos que ya tenías.
- El montaje ya no se detiene si se corta la salida de la terminal.

Los videos que ya tenías siguen igual. La primera vez que montes uno de antes se vuelven a dibujar todos sus planos.

## 1.2.0
- **Videos horizontales** de 1920 x 1080, además de los verticales. Se piden al crear el video: `nuevo <nombre> --formato horizontal`, o con
  `"formato": "horizontal"` en `video.json`. Títulos, letras, subtítulos, tarjetas, cierre y portada tienen su propio acomodo, y la cámara se
  encuadra para lo ancho. Funciona con los cuatro estilos y con los once tipos de plano.
- Cada plano puede afinar su encuadre a lo ancho con `camara.horizontal`. Las escenas que ya tenías también sirven: la cámara se acomoda sola.
- `revisar` comprueba que el video mida lo que pediste.
- Probado con un video horizontal de 2 minutos 16 segundos. Antes, lo más largo eran 65 segundos.
- Si corriges una de tus escenas, `montar` solo vuelve a dibujar los planos que la usan. Antes repetía los de todas las escenas del video.
- Lo vertical no cambió: los videos de antes salen igual.

## 1.1.1
- La llave de Gemini solo se toma del `.env` que está junto a `marca.json`. Antes también buscaba en las carpetas de arriba y podía usar la de
  otro proyecto. Para usar otro archivo: `voz <carpeta> --gemini --env <archivo>`.
- En las cifras con coma, la palabra de abajo («metros») ya no queda pegada.

## 1.1.0
- Tres estilos nuevos, además del realista: **papel**, **plastilina** y **neón**. Cambian la escena, las letras, los subtítulos, los fondos y
  la tarjeta final. La misma escena sirve para los tres.
- Pieza `estilos` y dos ejemplos: el faro de Alejandría (`nuevo <nombre> --de faro`) y un cohete que despega.
- Letra a elegir: `letra` y `letra_texto`, de Google Fonts o de un archivo propio.
- La voz y su tono también se pueden fijar para un solo video.
- Los videos hechos con la 1.0 siguen igual: sin `estilo`, todo sale realista.

## 1.0.0
Primera versión: motor 3D, seis piezas, tres escenas de ejemplo, once tipos de plano, voz propia o de Gemini, subtítulos que se acomodan
solos, montaje que sigue donde se quedó y revisión automática.
