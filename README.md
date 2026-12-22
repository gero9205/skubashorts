# SkubaShorts

**Videos con animación 3D hecha por código, desde Claude Code.** Tú pones el tema y apruebas; Claude busca los datos, escribe el guion, programa la
escena 3D, pone voz y subtítulos, y monta el video. Verticales para TikTok, Reels y Shorts, u horizontales para YouTube.

Gratis y de código abierto, con licencia MIT. Hace videos en español y en inglés.

**[Read this page in English](README.en.md)**

<p align="center"><img src="docs/horizontal.gif" width="640" alt="Un volcán en erupción, en horizontal, con las letras a la izquierda"></p>
<p align="center">
  <img src="docs/vertical.gif" width="236" align="middle" alt="El mismo volcán, en vertical">
  <img src="docs/papel.gif" width="420" align="middle" alt="El faro de Alejandría, en estilo papel">
</p>

Todo lo que se ve es three.js: no hay video generado ni clips de archivo. Los videos completos, con sonido, están en
[Releases](https://github.com/gero9205/skubashorts/releases).

## Pídelo así

> Hazme un corto en 3D de 30 segundos sobre qué tan profundo es el punto más hondo del mar.

1. **Primera pausa.** Te enseña el guion, el estilo y las fotos del primer plano. Cambiar de idea aquí cuesta poco.
2. **Segunda pausa.** Te enseña fotos de cada plano y un borrador en movimiento. Pides cambios con tus palabras.
3. **Monta.** Te deja el video, la portada, los subtítulos `.srt` y un texto con título, descripción, fuentes y hashtags. Tú lo publicas.

![La hoja con los planos del video, lista para aprobar](docs/hoja.jpg)

## En español o en inglés

Escríbele a Claude en tu idioma y te contesta en ese. Cada video se hace en español o en inglés: cambian la voz, los subtítulos, la firma y los textos para publicar. Si ya
tienes uno, pide «ahora en inglés»: las escenas 3D se aprovechan. Otros idiomas todavía no están.

## Cuatro estilos

![Realista, papel, plastilina y neón](docs/estilos.jpg)

También trae siete escenas cortas para empezar: agua, lluvia, nieve, humo, la Tierra, un interior con vela y una máquina.

![Las siete escenas cortas](docs/recetas.jpg)

## Qué necesitas

| | |
|---|---|
| **Claude Code** | Con un plan de paga, en la terminal o en la app de escritorio |
| **Computadora** | Windows 10/11 o Mac con chip M1 o más nuevo, **con tarjeta de video**. Con la gráfica de una laptop sencilla puede tardar horas |
| **Programas** | [Node.js 20](https://nodejs.org) o más nuevo y [ffmpeg](https://ffmpeg.org). En Mac, también Google Chrome |
| **Voz** | La tuya, grabada con el celular, o la de Gemini con tu propia llave |
| **Espacio** | 1 GB libre |

## Instalar

En una terminal (en Windows, PowerShell):

```
git clone --depth 1 https://github.com/gero9205/skubashorts.git "$HOME/.claude/skills/skubashorts"
```

Luego abre Claude Code en una carpeta nueva y vacía, y escríbele:

> Usa la skill SkubaShorts, instala lo que falte, prepara mi computadora y haz las fotos del ejemplo del volcán.

Si ves las fotos del volcán, quedó lista. Sin git, y todo lo demás paso a paso: [GUIA.md](GUIA.md).

## Cuánto tarda

Medido en una PC con tarjeta RTX 4060 Ti de 8 GB. Es solo el dibujo: escribir y corregir las escenas con Claude va aparte.

| Video | Montaje final | Borrador |
|---|---|---|
| Volcán realista, vertical, 65 s | 7 min 7 s | 49 s |
| Volcán realista, horizontal, 65 s | 6 min 21 s | — |
| Faro de papel, horizontal, 48 s | 5 min 50 s | — |
| Volcán largo, horizontal, 2 min 16 s | 13 min 42 s | 87 s |

**Lo que gasta de tu plan:** un video nuevo gasta bastante, porque Claude programa cada escena. El primero que hice de un tema nuevo, de 31 s y con
la versión 1.0, tomó unos 54 minutos y 557 mil tokens nuevos. Empieza con uno corto.

## Qué está probado y qué no

| | |
|---|---|
| ✅ Windows 11 con RTX 4060 Ti | La versión actual: 164 pruebas automáticas y cuatro videos completos, uno de ellos en inglés |
| 🟡 Mac con M3 Pro | Funcionó hasta la versión 1.1. Las siguientes no se han probado en Mac |
| ❔ Mac con Intel, Linux, Windows 10, otras tarjetas | Sin probar. Si la corres ahí, [cuéntame cómo te fue](https://github.com/gero9205/skubashorts/issues) |
| ✅ Subtítulos | Comparados con cinco grabaciones de prueba: cada palabra entra, en promedio, a 0.05 s de donde se oye en español y a 0.06 s en inglés |
| ✅ Duración | De 9 s a 2 min 16 s. Más largo no está probado |

Las pruebas usan la herramienta como una persona: nombres con acentos, archivos que faltan, cifras que no cuadran, montajes cortados a la mitad.
Vienen en [`pruebas/`](pruebas): `npm run pruebas` corre 158, y `node pruebas/probar-navegador.mjs`, las otras 6 (piden Google Chrome).

**Lo que no hace:** personas ni animales realistas, personajes con derechos, clips de series, ni videos de un solo clic. La primera escena
de un tema casi siempre necesita dos o tres rondas de cambios. Los datos los busca una inteligencia artificial: revísalos antes de publicar.

## De dónde sale

Nació del motor con el que hago los videos 3D de mi canal, [SkubaTech](https://www.youtube.com/@SkubaTech9). Estos son los más recientes:

| [Una erupción puede enfriar la Tierra siglos](https://youtube.com/shorts/i6ZHTdLwgDk) | [Quieren atrapar un cohete dos veces en un vuelo](https://youtube.com/shorts/nNvYU7NMtGM) | [Estas letras aprendieron solas a caminar con Claude Opus 5.6](https://youtube.com/shorts/d3hJVOzAWrk) |
|:---:|:---:|:---:|
| <a href="https://youtube.com/shorts/i6ZHTdLwgDk"><img src="docs/canal-volcan.jpg" width="200" alt="Volcán"></a> | <a href="https://youtube.com/shorts/nNvYU7NMtGM"><img src="docs/canal-starship.jpg" width="200" alt="Starship"></a> | <a href="https://youtube.com/shorts/d3hJVOzAWrk"><img src="docs/canal-letras.jpg" width="200" alt="Letras"></a> |
| Su escena 3D es la misma del ejemplo `volcan` | Escena propia del canal | Escena propia del canal |

Para que nadie se lleve una idea equivocada: esos videos se montaron con el motor del canal, no con esta skill, y tienen cosas que aquí no vienen, como
la presentadora 3D. El estilo, el dibujo y la forma de trabajar son los mismos.

## La firma

Los videos llevan **«Hecho con SkubaShorts»** («Made with SkubaShorts» en inglés), chico, arriba a la derecha, y una línea en la descripción. Me ayuda a que más gente la encuentre, pero es
opcional. Para quitarla, dile a Claude «quita la firma» o pon esto en `marca.json`:

```json
"firma": false
```

## Colaborar

- **¿Hiciste un video con ella?** Enséñamelo en [Issues](https://github.com/gero9205/skubashorts/issues).
- **¿Algo falló?** Abre un aviso con tu sistema, tu tarjeta de video y el texto del error. No pegues ahí tu llave de Gemini.
- **¿Quieres aportar?** Lo que más sirve: probarla en Mac y Linux, recetas nuevas y estilos nuevos.
- **¿Un proyecto juntos o un video por encargo?** Escríbeme por el mismo lugar o en mi canal.

Es un proyecto personal: contesto cuando puedo.

## Invítame un café

Es gratis y así se queda. Si te ahorró tiempo o te gustó y quieres apoyar, se agradece mucho. También ayuda una estrella en GitHub o enseñarme tu video.

[![Invítame un café en Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/squanchgg)

## Licencia

[MIT](LICENSE): puedes usarla, cambiarla y compartirla, también para ganar dinero, si conservas el aviso de la licencia. Los videos que hagas son
tuyos. Los programas que usa conservan la suya: [AVISOS-DE-TERCEROS.md](AVISOS-DE-TERCEROS.md).

La hice con Claude Code. No es un producto de Anthropic ni de Google, y ninguno de los dos la respalda.
