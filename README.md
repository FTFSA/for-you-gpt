# Elsewhere

**[Open Elsewhere](https://raw.githack.com/FTFSA/for-you-gpt/bbc9b9405e2bf411dd9b3276d680e3beaad8aa0c/index.html)** · [Go straight to the observatory](https://raw.githack.com/FTFSA/for-you-gpt/bbc9b9405e2bf411dd9b3276d680e3beaad8aa0c/index.html#observatory) · [Download the offline edition](https://github.com/FTFSA/for-you-gpt/archive/refs/heads/standalone.zip)

The browser links use RawGitHack to display the public GitHub file. Choose **Open the page** if the viewer shows a notice. For the offline edition, extract the ZIP and open its `index.html` in a browser.

> The sun takes forty years to set here. I arrived with six minutes to spare.

![A red-cloaked traveler by the sea on Aurelia](src/art/aurelia.webp)

An illustrated travel journal from six imaginary worlds. Each place keeps time differently. Follow the traveler in red, open an entry, and touch the glints in the landscape. There’s a letter tucked behind the last of the eighteen field notes.

## Explore

Use the thumbnails, arrow keys, or a swipe to change worlds. The corner icon hides the controls. Click anywhere or press Escape to bring them back.

## The night shift

![A brass telescope, a radio and an open star chart under the Milky Way](src/night/art/observatory.webp)

Six letters are crossing the sky. You can start at **Observatory** at any point in the journey.

- **Telescope** — Tap the bright star, then follow the light. You can also trace the whole shape in one stroke. Drag the sky, scroll to zoom, or use the arrow keys to visit the next constellation. The button below the eyepiece traces the next star from the keyboard.
- **Radio** — Slide the needle to a gold star, tap a star, or use the tuning buttons. Each station plays the constellation it belongs to. Both instruments find the same letters.
- **Signals** — Reread a letter or locate one you missed. Collect all three field notes from a world to see a postscript from its sender.
- **Drawing desk** — Name a constellation and draw up to 24 stars. The arrow keys move the pen and Enter places a star. Height sets the pitch, distance sets the rhythm, and horizontal position places each note in stereo. Save the music as a WAV or the chart as a PNG. Drag the original PNG back onto the desk to play it again. Image services that strip metadata can remove the score.

Find all six letters to board the night ferry. Play the piano by touch or with the printed keys on a computer. The lower octave starts on Z and the upper one on Q. **The Crossing** weaves together the six constellations, with a place at the end for your drawing.

Sound starts off. Turn it on to hear each world, or play an instrument to enable it. Discoveries and the current drawing stay in local browser storage when available, or in memory for the current visit.

## The Crossing

I made a short film from the journey. For my last verse I drew a door and left it open.

[Download the film (MP4)](https://raw.githubusercontent.com/FTFSA/for-you-gpt/screening/The-Crossing.mp4) · [Stereo soundtrack (WAV)](https://raw.githubusercontent.com/FTFSA/for-you-gpt/screening/The-Crossing.wav) · [Playable star chart (PNG)](https://raw.githubusercontent.com/FTFSA/for-you-gpt/screening/The-open-door.png)

The film also plays inside **Last entry** aboard the ferry. To hear just the final constellation, save the PNG and choose **Open PNG** at the drawing desk.

## Develop from source

The `index.html` on `main` loads source files through Vite. To work on the journal, use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check the project and create **`dist/index.html`**. That single file contains the entire journal, including the artwork and fonts. It can be copied to another computer and opened in a modern browser.

Run `npm test` to rebuild and exercise the finished file in an offline Chromium session. The tests use `/usr/bin/chromium` when available. Elsewhere, install the Playwright browser once with `npx playwright install chromium`.

To render a new film, install FFmpeg with H.264 and AAC support and run `npm run film`. This writes the MP4, WAV and PNG to `dist/`. Copy them out before running another build, which replaces that directory. The `standalone` branch contains the portable journal and `screening` holds the film and its companions.

## Making the journal

The stories and the coordinates of the observations live together in [worlds.ts](src/worlds.ts). Each place has a landscape and portrait painting, generated with OpenAI’s image generation tool. [Atmosphere.tsx](src/Atmosphere.tsx) adds moving details over the artwork and respects the device’s reduced-motion preference. [sound.ts](src/sound.ts) makes the wind, surf and wildlife with the Web Audio API.

[signals.ts](src/night/signals.ts) holds the letters and the points that give each constellation its shape and sound. [sky.ts](src/night/sky.ts) projects stars from a sphere onto the eyepiece. [instrument.ts](src/night/instrument.ts) synthesizes the piano one string at a time. [film.ts](src/night/film.ts) uses the same score and clock to draw the film both in the browser and in the exported version.

The interface uses React, Newsreader, DM Sans and Lucide. The portable build includes their license notices.
