# Guía rápida

Con esta skill, Claude hace videos con animación 3D, verticales u horizontales: tú pones el tema y apruebas, él escribe, dibuja y monta.
[English version](GUIDE.md)

## Qué necesitas
- **Claude Code** (en la terminal o en la app de escritorio) con un plan de paga. Un video nuevo usa bastante de tu plan: empieza con uno
  corto.
- **Windows 10/11 o Mac** con tarjeta de video. Con una tarjeta de juegos o una Mac M3 Pro, montar un video de un minuto toma de 5 a 20
  minutos: las escenas con humo, agua o nubes son las que más tardan. Con la gráfica de una laptop sencilla pueden ser horas.
- **Node.js 20 o más nuevo:** https://nodejs.org
- **ffmpeg.** Windows: `winget install Gyan.FFmpeg` · Mac: `brew install ffmpeg` (con [Homebrew](https://brew.sh))
- **En Mac, también Google Chrome.** Si el navegador ligero no alcanza la tarjeta de video, la skill usa Chrome. Recomendada: Mac con chip M1 o
  más nuevo.
- **Git**, solo si quieres instalarla y actualizarla con un comando: https://git-scm.com
- Internet, 1 GB libre y tu voz (grabada con el celular sirve) o una llave de Gemini.

## Instalar
1. Pon la skill en la carpeta de skills de Claude. Abre una terminal (en Windows, PowerShell) y corre:
   ```
   git clone --depth 1 https://github.com/gero9205/skubashorts.git "$HOME/.claude/skills/skubashorts"
   ```
   **Sin git:** en la página de GitHub usa Code > Download ZIP, descomprímelo, cámbiale el nombre a la carpeta de `skubashorts-main` a
   `skubashorts` y cópiala en `C:\Users\TU-USUARIO\.claude\skills\` (Windows) o `~/.claude/skills/` (Mac).

   Debe quedar `skills/skubashorts/SKILL.md`, sin otra carpeta en medio. Si no existe `skills`, créala.
   En Mac, `.claude` es una carpeta oculta: en Finder usa Ir > Ir a la carpeta y escribe `~/.claude`.
2. Crea una carpeta nueva y vacía para tus videos (no dentro de la de la skill), ábrela con Claude Code y escríbele:

   > Usa la skill SkubaShorts, instala lo que falte, prepara mi computadora y haz las fotos del ejemplo del volcán.

   Claude te va a pedir permiso para instalar las piezas (unos 310 MB).

Si ves las fotos del volcán, quedó lista.

**¿Prefieres instalar las piezas tú?** Abre una terminal dentro de esa carpeta `skubashorts` y corre estos dos comandos:
```
npm install
npx playwright install chromium --only-shell
```

## Tu primer video
Escríbele a Claude, por ejemplo:

> Hazme un corto en 3D de 30 segundos sobre qué tan profundo es el punto más hondo del mar.

1. Te enseña el **guion, el estilo y las fotos del primer plano**. Es el mejor momento para cambiar de idea: todavía no gasta en lo demás.
2. Hace el resto y te enseña **fotos de cada plano y un borrador en movimiento**. Pide los cambios que quieras: «en el 3, la cámara más
   cerca», «el 5 va muy rápido».
3. Cuando te guste, grabas el guion (o pides la voz de Gemini) y le das el audio.
4. Monta el video y te entrega los archivos. Tú lo publicas.

## Qué te entrega
En `mis-videos/<nombre>/`:
| Archivo | Para qué |
|---|---|
| `<nombre>.mp4` | El video final |
| `portada.jpg` | La portada, con letras grandes y sin subtítulo |
| `publicar.txt` | Título, descripción con fuentes y hashtags, listos para copiar |
| `<nombre>.srt` | Los subtítulos aparte, para subirlos en YouTube |
| `<nombre>-borrador.mp4` | El borrador: chico y con grano. No es para publicar |
| `fotos/hoja.jpg` | Todos los planos en una hoja, para aprobarlos |

En un video largo, pide «ponle capítulos»: salen en la descripción de YouTube.

## Para que rinda tu plan
- Empieza con un video de 30 segundos. Crear escenas nuevas es de lo que más gasta.
- Decide en la primera pausa: cambiar el guion o el estilo cuando ya está todo dibujado es volver a empezar.
- Pide los cambios juntos y por número de plano, no uno por uno.
- La skill trae **recetas** de agua, lluvia, nieve, humo, la Tierra, un interior con vela y una máquina: si tu tema usa alguna, dilo.

## Cuatro estilos
| Estilo | Cómo se ve |
|---|---|
| **Realista** | Como filmado: humo, agua, metal, nieve |
| **Papel** | Una maqueta de papel recortado que se mueve cuadro por cuadro |
| **Plastilina** | Figuras de barro con huellas de dedos, también cuadro por cuadro |
| **Neón** | Líneas de luz, noche y un sol retro |

Díselo a Claude: «hazlo en papel», «ahora enséñamelo en neón». Para ver los tres últimos con la misma historia, pídele las fotos del
ejemplo del faro.

## Vertical u horizontal
Si no dices nada, el video sale **vertical** (1080 x 1920), para TikTok, Reels y Shorts. Si lo quieres **horizontal** (1920 x 1080), para
YouTube, la tele o una presentación, dilo desde el principio:

> Hazme un video horizontal en 3D de un minuto sobre cómo se hizo el Canal de Panamá.

No es el vertical estirado ni recortado: las letras van a la izquierda y la animación a la derecha. También puedes pasar un video que ya tenías al otro
formato con la misma voz; Claude te vuelve a enseñar las fotos, porque algún plano puede necesitar un ajuste.

## Español, inglés o los dos
Cada video tiene su idioma. Si lo quieres en inglés, dilo desde el principio: «hazme un corto en inglés sobre…». Cambian la voz, la firma, la tarjeta final, los
textos para publicar y los tiempos de los subtítulos.

También puedes pedir un video que ya tenías «ahora en inglés»: las escenas se aprovechan, y cambian el guion, las letras y la voz. Si todos los tuyos son en inglés,
Claude pone `"idioma": "en"` en `marca.json`. Otros idiomas todavía no están.

## Cambios que puedes pedir
- **La letra.** «Usa la letra Bangers en los títulos.» Cualquiera de https://fonts.google.com, o un archivo tuyo (.ttf, .otf o .woff2) que
  pongas junto a `marca.json`. Si el archivo no es de Google Fonts, revisa que su licencia te deje usarlo en videos.
- **La voz.** «Más seria», «con acento colombiano», «de hombre», «más despacio» (con Gemini).
- **El color, el nombre del canal y la tarjeta final.**
- **La firma.** Tus videos llevan «Hecho con SkubaShorts», chico, arriba a la derecha, y una línea con el enlace en `publicar.txt`. Es opcional:
  dile a Claude «quita la firma», o pon `"firma": false` en `marca.json`. Con `"firma": "texto"` queda solo la línea de la descripción. La
  portada nunca la lleva.
- **La duración.** No hay un tope puesto. Para TikTok, Reels y Shorts lo mejor es de 30 a 70 segundos. Lo más largo que se ha probado es un
  horizontal realista de 2 minutos 16 segundos: 27 planos, con unos 14 minutos de montaje en una PC con tarjeta RTX 4060 Ti. De ahí en
  adelante no está probado. Cada minuto más es otro tanto de escenas, de plan de Claude y de montaje.

## La voz
- **La tuya:** lee el guion tal cual, en un cuarto callado, con una pausa en cada punto. mp3, m4a o wav.
- **Gemini:** crea un archivo llamado `.env` junto a `marca.json`, con este renglón y tu llave:
  `GEMINI_API_KEY=tu_llave`. No pegues la llave en el chat. Google tiene sus propios límites y precios.
  No pongas la carpeta de tus videos dentro de la de un sitio web (`htdocs`, `www`): ahí el `.env` podría abrirse desde un navegador.
  En `marca.json` puedes poner `"voz": "Kore"` (u otra de Gemini) y `"estilo_voz"`: cómo quieres que hable, con qué acento y ritmo.
  Si no pones nada, los videos en español usan Kore con acento de México, y los de inglés, Charon, que es nativa de Estados Unidos. Google tiene cientos más, por
  país y acento: óyelas en [Google AI Studio](https://aistudio.google.com/generate-speech).

## Actualizar
Dile a Claude «actualiza la skill SkubaShorts», o corre tú:
```
git -C "$HOME/.claude/skills/skubashorts" pull
```
Si la instalaste con el ZIP, copia la carpeta nueva encima de la anterior y acepta reemplazar. Tus videos no se tocan: viven en otra carpeta.
Qué cambió en cada versión: `CAMBIOS.md`.

## Preguntas comunes
- **La portada no me gusta.** Di qué segundo del video quieres y qué letras: «la portada en el segundo 12, que diga ¿SE CAYÓ?».
- **¿Sale perfecto a la primera?** No. La primera escena de un tema casi siempre necesita dos o tres rondas de cambios.
- **¿Qué temas funcionan mejor?** Lo que se puede ver: espacio, máquinas, naturaleza, construcciones. Personas y animales con mucho detalle
  no salen bien.
- **¿Puedo ganar dinero con los videos?** Sí, son tuyos, también los que hagas para clientes. La skill es gratis y de código abierto (`LICENSE`).
- **¿A quién le pregunto?** A tu Claude, con tus palabras: la skill trae sus instrucciones.
- **¿Y si no me corre?** Pídele a Claude que corra `preparar` y te explique qué falta. Si parece una falla de la skill, abre un aviso en
  https://github.com/gero9205/skubashorts/issues con tu sistema, tu tarjeta de video y el texto del error. Es un proyecto personal: contesto cuando puedo.
- **¿Puedo publicar el video del volcán?** Es un ejemplo para practicar y otras personas también lo tienen. Mejor haz el tuyo.
- **Se cortó a la mitad.** Pídele que siga: lo ya dibujado se queda guardado.
- **Va lentísimo.** Pide «corre preparar» y mira qué tarjeta usa. En laptops con dos tarjetas, conéctala a la corriente.
- **Los subtítulos van corridos en una frase.** Primero revisa que tu grabación diga el guion completo: la herramienta avisa si nota que falta
  una frase, pero no siempre se da cuenta. Si está completa, dile a Claude cuál es y en qué segundo se oye.
