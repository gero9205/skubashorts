# SkubaShorts

**Videos with 3D animation written in code, made from Claude Code.** You bring the topic and approve; Claude checks the facts, writes the script, codes
the 3D scene, adds voice and subtitles, and renders the video. Vertical for TikTok, Reels and Shorts, or horizontal for YouTube.

Free and open source, under the MIT license. Makes videos in English and Spanish. · [Español](README.md)

<p align="center"><img src="docs/en/horizontal.gif" width="640" alt="An erupting volcano, horizontal, with the lettering on the left"></p>
<p align="center">
  <img src="docs/en/vertical.gif" width="236" align="middle" alt="The same volcano, vertical">
  <img src="docs/en/papel.gif" width="420" align="middle" alt="The Lighthouse of Alexandria in paper style">
</p>

Everything you see is three.js: no generated video, no stock clips. The full videos, with sound, are in
[Releases](https://github.com/gero9205/skubashorts/releases).

## Ask for it like this

> Make me a 30-second 3D short in English about how deep the deepest point of the ocean is.

1. **First stop.** You see the script, the style and photos of the opening shot. Changing your mind here is cheap.
2. **Second stop.** You see photos of every shot and a moving draft, and ask for changes in plain words.
3. **Render.** You get the video, a cover, `.srt` subtitles and a text file with title, description, sources and hashtags. You publish it.

![The sheet with every shot, ready to approve](docs/en/hoja.jpg)

## In English or Spanish

Write to Claude in your language and it answers in it. Each video is made in English or Spanish: the voice, the subtitles, the signature and the text for publishing change
with it. Already have one? Ask for "the same video in Spanish": the 3D scenes are reused. Other languages are not supported yet.

I built this in Mexico, so the skill's own files, its commands and the tool's messages are written in Spanish. Claude reads them and talks to you in English;
you do not need to.

## Four styles

![Realistic, paper, clay and neon](docs/en/estilos.jpg)

It also ships seven short starter scenes: water, rain, snow, smoke, the Earth, a candle-lit interior and a machine.

![The seven starter scenes](docs/en/recetas.jpg)

## What you need

| | |
|---|---|
| **Claude Code** | On a paid plan, in the terminal or the desktop app |
| **Computer** | Windows 10/11, or a Mac with an M1 chip or newer, **with a graphics card**. Basic laptop graphics can take hours |
| **Programs** | [Node.js 20](https://nodejs.org) or newer and [ffmpeg](https://ffmpeg.org). On Mac, Google Chrome too |
| **Voice** | Your own, recorded on a phone, or Gemini's with your own key |
| **Disk** | 1 GB free |

## Install

In a terminal (PowerShell on Windows):

```
git clone --depth 1 https://github.com/gero9205/skubashorts.git "$HOME/.claude/skills/skubashorts"
```

Then open Claude Code in a new, empty folder and write:

> Use the SkubaShorts skill in English: install what's missing, set up my computer and take the photos of the volcano example.

If you see the volcano, it works. Without git, and everything else step by step: [GUIDE.md](GUIDE.md).

## How long it takes

Measured on a PC with an 8 GB RTX 4060 Ti. This is drawing time only: writing and fixing scenes with Claude is extra.

| Video | Final render | Draft |
|---|---|---|
| Realistic volcano, vertical, 65 s | 7 min 7 s | 49 s |
| Realistic volcano, horizontal, 65 s | 6 min 21 s | — |
| Paper lighthouse, horizontal, 48 s | 5 min 50 s | — |
| Long volcano, horizontal, 2 min 16 s | 13 min 42 s | 87 s |

**Plan usage:** a new video uses a fair amount, because Claude codes every scene. The first one I made on a new topic, 31 s long and with version 1.0, took
about 54 minutes and 557 thousand new tokens. Start with a short one.

## What is tested and what is not

| | |
|---|---|
| ✅ Windows 11 with an RTX 4060 Ti | Current version: 164 automatic tests and four full videos, one of them in English |
| 🟡 Mac with M3 Pro | Worked up to version 1.1. Later versions have not been tried on a Mac |
| ❔ Intel Mac, Linux, Windows 10, other cards | Not tested. If you run it there, [tell me how it went](https://github.com/gero9205/skubashorts/issues) |
| ✅ Subtitles | Compared with five test recordings: each word lands, on average, within 0.06 s of where it is heard in English, and 0.05 s in Spanish |
| ✅ Length | From 9 s to 2 min 16 s. Longer is untested |

The tests are in [`pruebas/`](pruebas): `npm run pruebas` runs 158 of them, and `node pruebas/probar-navegador.mjs` the other 6 (they need Google Chrome).

**What it does not do:** realistic people or animals, copyrighted characters, clips from shows, or one-click videos. The first scene on a topic almost
always needs two or three rounds of changes. An AI looks up the facts: check them before you publish.

## Where it comes from

It grew out of the engine I use for the 3D videos on my channel, [SkubaTech](https://www.youtube.com/@SkubaTech9) (in Spanish). The latest ones:

| [An eruption can cool the Earth for centuries](https://youtube.com/shorts/i6ZHTdLwgDk) | [Catching a rocket twice in one flight](https://youtube.com/shorts/nNvYU7NMtGM) | [These letters learned to walk on their own](https://youtube.com/shorts/d3hJVOzAWrk) |
|:---:|:---:|:---:|
| <a href="https://youtube.com/shorts/i6ZHTdLwgDk"><img src="docs/canal-volcan.jpg" width="200" alt="Volcano"></a> | <a href="https://youtube.com/shorts/nNvYU7NMtGM"><img src="docs/canal-starship.jpg" width="200" alt="Starship"></a> | <a href="https://youtube.com/shorts/d3hJVOzAWrk"><img src="docs/canal-letras.jpg" width="200" alt="Letters"></a> |
| Its 3D scene is the same one in the `volcan` example | The channel's own scene | The channel's own scene |

To be clear: those videos were rendered with the channel's engine, not with this skill, and include things that are not here, such as the 3D presenter.
The style, the drawing and the way of working are the same.

## The signature

Videos carry a small **“Made with SkubaShorts”** at the top right and one line in the description. It helps more people find the project, but it is
optional. To remove it, tell Claude “remove the signature” or put this in `marca.json`:

```json
"firma": false
```

## Contributing

- **Made a video with it?** Show me in [Issues](https://github.com/gero9205/skubashorts/issues).
- **Something broke?** Open an issue with your system, your graphics card and the error text. Do not paste your Gemini key.
- **Want to help?** Most useful: trying it on Mac and Linux, new starter scenes, new styles.
- **A project together, or a commissioned video?** Write to me there or on my channel.

This is a personal project: I answer when I can, in English or Spanish.

## Buy me a coffee

It is free and it stays free. If it saved you time, or you just like it and want to support it, thank you. A GitHub star or showing me your video helps too.

[![Support me on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/squanchgg)

## License

[MIT](LICENSE): use it, change it and share it, commercially too, as long as you keep the license notice. The videos you make are yours. The programs it
uses keep their own licenses: [AVISOS-DE-TERCEROS.md](AVISOS-DE-TERCEROS.md).

Built with Claude Code. Not a product of Anthropic or Google, and not endorsed by either.
