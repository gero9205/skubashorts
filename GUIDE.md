# Quick guide

With this skill, Claude makes videos with 3D animation, vertical or horizontal: you bring the topic and approve, Claude writes, draws and renders.
[Versión en español](GUIA.md)

The skill's own files and messages are written in Spanish. You do not need to read them: talk to Claude in English and it answers in English.

## What you need
- **Claude Code** (terminal or desktop app) on a paid plan. A new video uses a fair amount of your plan: start with a short one.
- **Windows 10/11 or a Mac** with a graphics card. With a gaming card or an M3 Pro Mac, rendering a one-minute video takes 5 to 20 minutes: scenes
  with smoke, water or clouds take the longest. Basic laptop graphics can take hours.
- **Node.js 20 or newer:** https://nodejs.org
- **ffmpeg.** Windows: `winget install Gyan.FFmpeg` · Mac: `brew install ffmpeg` (with [Homebrew](https://brew.sh))
- **On Mac, Google Chrome too.** If the lightweight browser cannot reach the graphics card, the skill uses Chrome. Recommended: a Mac with an M1 chip
  or newer.
- **Git**, only if you want to install and update with one command: https://git-scm.com
- Internet, 1 GB of free space, and your voice (a phone recording is fine) or a Gemini key.

## Install
1. Put the skill in Claude's skills folder. Open a terminal (PowerShell on Windows) and run:
   ```
   git clone --depth 1 https://github.com/gero9205/skubashorts.git "$HOME/.claude/skills/skubashorts"
   ```
   **Without git:** on the GitHub page use Code > Download ZIP, unzip it, rename the folder from `skubashorts-main` to `skubashorts` and copy it to
   `C:\Users\YOUR-USER\.claude\skills\` (Windows) or `~/.claude/skills/` (Mac).

   You should end up with `skills/skubashorts/SKILL.md`, with no extra folder in between. If `skills` does not exist, create it.
   On Mac, `.claude` is a hidden folder: in Finder use Go > Go to Folder and type `~/.claude`.
2. Create a new, empty folder for your videos (not inside the skill's folder), open it with Claude Code and write:

   > Use the SkubaShorts skill in English: install what's missing, set up my computer and take the photos of the volcano example.

   Claude will ask for permission to install the pieces (about 310 MB).

If you see the volcano, it works.

**Rather install the pieces yourself?** Open a terminal inside that `skubashorts` folder and run these two commands:
```
npm install
npx playwright install chromium --only-shell
```

## Your first video
Write to Claude, for example:

> Make me a 30-second 3D short in English about how deep the deepest point of the ocean is.

1. It shows you the **script, the style and photos of the opening shot**. This is the best moment to change your mind: nothing else has been spent yet.
2. It does the rest and shows you **photos of every shot and a moving draft**. Ask for any change: "in shot 3, bring the camera closer", "shot 5 is
   too fast".
3. When you like it, you record the script (or ask for Gemini's voice) and hand over the audio.
4. It renders the video and gives you the files. You publish it.

## What you get
In `mis-videos/<name>/` ("my videos"):
| File | What for |
|---|---|
| `<name>.mp4` | The final video |
| `portada.jpg` | The cover, with big lettering and no subtitle |
| `publicar.txt` | Title, description with sources, and hashtags, ready to copy |
| `<name>.srt` | Separate subtitles, to upload to YouTube |
| `<name>-borrador.mp4` | The draft: small and grainy. Not for publishing |
| `fotos/hoja.jpg` | Every shot on one sheet, for you to approve |

For a long video, ask it to "add chapters": they go in the YouTube description.

Folder and file names are in Spanish: `mis-videos` is "my videos", `portada` is "cover", `publicar` is "publish", `fotos` is "photos", `borrador` is "draft".

## English, Spanish, or both
Each video has its own language. In English, the voice instructions, the signature, the closing card, the draft label and the text for publishing are in
English, and subtitles follow how English is spoken: "2025" as "twenty twenty-five", "$5" as "five dollars".

- If all your videos are in English, tell Claude so when it sets up your computer. It writes `"idioma": "en"` in `marca.json`.
- Already have a video in one language? Ask for "the same video in Spanish". The scenes are reused; the script, the lettering and the voice change.
- For an American audience, ask for feet, miles, pounds and Fahrenheit.
- Other languages are not supported yet. Each one is a block in `motor/idiomas.mjs`; help is welcome.

## Making the most of your plan
- Start with a 30-second video. Creating new scenes is among the most expensive things.
- Decide at the first stop: changing the script or the style once everything is drawn means starting over.
- Ask for changes together and by shot number, not one by one.
- The skill ships **starter scenes** for water, rain, snow, smoke, the Earth, a candle-lit interior and a machine: if your topic uses one, say so.

## Four styles
| Style | How it looks | In `video.json` |
|---|---|---|
| **Realistic** | As if filmed: smoke, water, metal, snow | `realista` |
| **Paper** | A cut-paper model that moves frame by frame | `papel` |
| **Clay** | Clay figures with fingerprints, also frame by frame | `plastilina` |
| **Neon** | Lines of light, night and a retro sun | `neon` |

Just tell Claude: "make it in paper", "now show it to me in neon". To see the last three with the same story, ask for the photos of the lighthouse
example (`faro`).

## Vertical or horizontal
If you say nothing, the video is **vertical** (1080 x 1920), for TikTok, Reels and Shorts. If you want it **horizontal** (1920 x 1080), for YouTube, TV or
a presentation, say so from the start:

> Make me a one-minute horizontal 3D video in English about how the Panama Canal was built.

It is not the vertical one stretched or cropped: the lettering goes on the left and the animation on the right. You can also turn a video you already have
into the other format with the same voice; Claude shows you the photos again, because some shots may need an adjustment.

## Changes you can ask for
- **The font.** "Use the Bangers font for the titles." Any from https://fonts.google.com, or a file of your own (.ttf, .otf or .woff2) placed next to
  `marca.json`. If the file is not from Google Fonts, check that its license lets you use it in videos.
- **The voice.** "More serious", "with a British accent", "a man's voice", "slower" (with Gemini).
- **The color, the channel name and the closing card.**
- **The signature.** Your videos carry a small "Made with SkubaShorts" at the top right, and one line with the link in `publicar.txt`. It is optional: tell
  Claude "remove the signature", or put `"firma": false` in `marca.json`. With `"firma": "texto"` only the line in the description stays. The cover never
  has it.
- **The length.** There is no fixed limit. For TikTok, Reels and Shorts, 30 to 70 seconds works best. The longest one tested is a realistic horizontal video
  of 2 minutes 16 seconds: 27 shots, about 14 minutes of rendering on a PC with an RTX 4060 Ti. Beyond that is untested. Every extra minute means that much
  more scene work, Claude usage and rendering.

## The voice
- **Yours:** read the script exactly as written, in a quiet room, pausing at every period. mp3, m4a or wav.
- **Gemini:** create a file called `.env` next to `marca.json`, with this line and your key: `GEMINI_API_KEY=your_key`. Do not paste the key in the chat.
  Google has its own limits and prices.
  Do not keep your videos folder inside a website's folder (`htdocs`, `www`): the `.env` file could be opened from a browser there.
  If you set nothing, videos in English use Charon, a native American voice. Google has hundreds more, by country and accent: listen to them in
  [Google AI Studio](https://aistudio.google.com/generate-speech) and put the one you like in `marca.json`, for example `"voz": "en-gb-advisor-1"`, a British one.
  `"estilo_voz"` sets the tone and pace. For the accent, choose a voice from that country; Google advises against asking for it in the style.

## Updating
Tell Claude "update the SkubaShorts skill", or run it yourself:
```
git -C "$HOME/.claude/skills/skubashorts" pull
```
If you installed it from the ZIP, copy the new folder over the old one and accept replacing. Your videos are not touched: they live in another folder.
What changed in each version (in Spanish): `CAMBIOS.md`.

## Common questions
- **I don't like the cover.** Say which second of the video you want and what it should say: "the cover at second 12, saying DID IT FALL?".
- **Is it perfect the first time?** No. The first scene on a topic almost always needs two or three rounds of changes.
- **Which topics work best?** Things you can see: space, machines, nature, buildings. Highly detailed people and animals do not come out well.
- **Can I make money with the videos?** Yes, they are yours, including the ones you make for clients. The skill is free and open source (`LICENSE`).
- **Who do I ask?** Your Claude, in your own words: the skill carries its instructions.
- **What if it doesn't run?** Ask Claude to run `preparar` and explain what is missing. If it looks like a bug in the skill, open an issue at
  https://github.com/gero9205/skubashorts/issues, in English or Spanish, with your system, your graphics card and the error text. This is a personal project:
  I answer when I can.
- **Can I publish the volcano video?** It is an example to practice with, and other people have it too. Better make your own.
- **It stopped halfway.** Ask it to continue: what is already drawn is saved.
- **It is painfully slow.** Ask "run preparar" and look at which card it uses. On laptops with two cards, plug it in.
- **Subtitles are off in one sentence.** First check that your recording says the whole script: the tool warns when it notices a missing sentence, but it
  does not always catch it. If it is complete, tell Claude which sentence it is and at what second you hear it.
