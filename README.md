# Elsewhere

**[Download the ready-to-open journal](https://github.com/FTFSA/for-you-gpt/archive/refs/heads/standalone.zip)** · Extract the ZIP, then open the `index.html` inside it in a web browser. Everything runs offline.

> The sun takes forty years to set here. I arrived with six minutes to spare.

![A red-cloaked traveler by the sea on Aurelia](src/art/aurelia.webp)

An illustrated travel journal from six imaginary worlds. Each place keeps time differently. Follow the traveler in red, open an entry, and touch the glints in the landscape. There’s a letter tucked behind the last of the eighteen field notes.

## Explore

Use the thumbnails, arrow keys, or a swipe to change worlds. The corner icon hides the controls. Click anywhere or press Escape to bring them back.

Sound is optional. The browser builds a different soundscape for each world from filtered noise, oscillators and slowly changing envelopes. Discoveries stay in local browser storage when available, or in memory for the current visit.

## Develop from source

The `index.html` on `main` loads source files through Vite. To work on the journal, use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check the project and create **`dist/index.html`**. That single file contains the entire journal, including the artwork and fonts. It can be copied to another computer and opened in a modern browser.

Run `npm test` to rebuild and exercise the finished file in an offline Chromium session. The tests use `/usr/bin/chromium` when available. Elsewhere, install the Playwright browser once with `npx playwright install chromium`.

## Making the journal

The stories and the coordinates of the observations live together in [worlds.ts](src/worlds.ts). Each place has a landscape and portrait painting, generated with OpenAI’s image generation tool. [Atmosphere.tsx](src/Atmosphere.tsx) adds moving details over the artwork and respects the device’s reduced-motion preference. [sound.ts](src/sound.ts) makes the wind, surf and wildlife with the Web Audio API.

The interface uses React, Newsreader, DM Sans and Lucide. The portable build includes their license notices.
