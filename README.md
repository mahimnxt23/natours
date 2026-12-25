# Natours

**Scroll through a lake valley, a sea at dusk and a snowy ridge. A 3D showpiece for a fictional tour company.**

[**See it live**](https://natours-journey.netlify.app)

[![Scrolling the home page from the valley to the sea, the forest and the snow](docs/media/journey.gif)](https://natours-journey.netlify.app)

The page is one long camera move. As you scroll, the camera travels through 3D landscapes, and mist covers the change from one to the next. Each tour also has its own page that follows the trip day by day.

This is a portfolio piece. The company is made up, and you can't book anything.

## The three tours

| [The Sea Explorer](https://natours-journey.netlify.app/tours/sea-explorer/) | [The Forest Hiker](https://natours-journey.netlify.app/tours/forest-hiker/) | [The Snow Adventurer](https://natours-journey.netlify.app/tours/snow-adventurer/) |
|---|---|---|
| ![A tall ship at anchor below cliffs at dusk](docs/media/sea.jpg) | ![A wide valley seen from a lookout among firs](docs/media/forest.jpg) | ![Snowy peaks under a blue sky](docs/media/snow.jpg) |
| Three days under sail | Seven days along one lake | Five days up and over a summit |

### The map keeps up with you

Every tour page has its own map. The route is drawn as you scroll, and the current stop lights up.

![The route on the forest map being drawn while the camera follows the lake](docs/media/route-map.gif)

![Day four of the snow tour, with the summit marked on the map](docs/media/summit.jpg)

## How it works

- **Real ground.** The valley is shaped from elevation data of Yosemite, and the snowy ridge from the Teton Range. The lake is invented.
- **One camera path per page.** Each section has a planned camera position, and a smooth curve joins them. The paths are in [`src/world/shots.ts`](src/world/shots.ts).
- **Only what the page needs.** A tour page loads only the landscapes it shows, behind a preloader that follows the real download.
- **Lighter on weaker devices.** Phones, slow connections and small computers get smaller textures, fewer trees and fewer pixels.
- **Works without motion.** The Motion switch swaps the 3D world for still pictures. Visitors who ask their system for less motion start there, and so does anyone whose browser can't run the 3D.

## Built with

[Astro](https://astro.build), TypeScript and Sass for the pages. [three.js](https://threejs.org) with [React Three Fiber](https://r3f.docs.pmnd.rs) for the 3D world. [GSAP](https://gsap.com) and [Lenis](https://lenis.dev) for the scrolling. Hosted on Netlify.

## Run it yourself

You need Node 22.23.4 or newer. The live site is built with Node 26.

```sh
git clone https://github.com/mahimnxt23/natours.git
cd natours
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site on your computer |
| `npm run build` | Builds the finished site into `dist` |
| `npm run preview` | Shows the built site |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |

## Where things are

| Folder | What is in it |
|---|---|
| `src/pages` | The home page and the tour pages |
| `src/data` | Texts, prices and day plans of the tours |
| `src/world` | The 3D landscapes and the camera |
| `src/scripts` | Scrolling, the preloader and the Motion switch |
| `public/worlds` | Terrain, textures and models |
| `tools` | Scripts that prepared the 3D files and take screenshots |

## Credits and licence

Natours began as a project in the course Advanced CSS and Sass by [Jonas Schmedtmann](https://natours.netlify.app). The name, logos, photos and the idea of the three tours come from there. The design, the 3D world and the code of this version are new.

The code is under the [MIT licence](LICENSE). Pictures, models, map data and the typeface keep their own terms, listed in [CREDITS.md](CREDITS.md).
