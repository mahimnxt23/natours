# Natours 3D journey: design

Status: awaiting owner approval. Date: 2026-12-25.

## Intent
Turn Natours, an old one-page CSS practice site for a fictional tour company, into a 3D, animation-led showpiece for the owner's portfolio. Success: a visitor remembers it, stays to the end, and sees that its maker can do ambitious front-end work that is also fast and accessible.

## Decided by the owner
- 3D and animation are the centre of the project.
- It is a portfolio showpiece, not a real business.
- No control may look like a browser default.
- Stack is our choice. Hosting moves to Netlify and GitHub Pages is retired.
- Booking is on hold and will be designed later.
- The world must look as real as possible. This replaced the first low-poly version after the owner judged it on 2026-12-25.
- The three photos in the about section are plain pictures. Opening them as full-screen worlds was built, tried and withdrawn as too much.
- All three tours are on the home page.
- Work is committed in small, organized steps, never one huge commit.

## Goals
- One continuous scroll-driven journey on the home page, plus a page per tour.
- Smooth on a mid-range phone, usable without 3D, readable by search engines.

## Non-goals (this round)
- Booking form, calendar, dropdowns, number stepper, database, server functions, e-mails, payments, accounts, admin, CMS.
- Sound, multiple languages, bought 3D models.

## Anti-goals
- Text that only exists inside the 3D canvas. Scroll that feels stuck or hijacked. Buttons that lead nowhere.

## Approaches considered
1. **Animate the current HTML** with GSAP. Cheapest, but still reads as the old template.
2. **3D journey behind real HTML** (chosen, approved in conversation). Most of the impact, while text stays real, fast and searchable.
3. **Fully 3D, game-like site.** Most striking, but heavy on phones, weak for search, hard to make accessible.

## Experience: home page
A fixed full-screen canvas sits behind normal HTML sections. Scroll position moves the camera along one path. Native scroll position stays the source of truth; Lenis only smooths it. No section locks the scroll.

| # | Scene | World | HTML content |
|---|---|---|---|
| 1 | Arrival | Yosemite Valley from real elevation data with an invented lake, afternoon sun; the word "Outdoors" in the open sky above the peaks, never covered; slight mouse parallax | Logo, "Outdoors is where life happens", "Discover our tours" (goes to scene 3) |
| 2 | Valley | Camera glides over the lake towards Half Dome | About text; four benefits; photos nat-1 to nat-3 floating in layers |
| 3a | The Sea Explorer | Reflecting sea at sunset, tall ship, scanned cliffs, gulls | Name, facts, price, "Explore this tour" |
| 3b | The Forest Hiker | Photo nat-6 with measured depth, moving clouds | Same |
| 3c | The Snow Adventurer | Teton Range from real elevation data, computed snow cover, falling snow | Same |
| 4 | Stories | Night, stars, campfire with flickering light | Two testimonials |
| 5 | Dawn | Base camp with tents at first light | Closing line, links back to the three tours, footer |

Scene 5 is where booking will later live. For now it has no form and no "Book" buttons anywhere; the main action is always "Explore this tour".

## Experience: tour pages
The Sea Explorer is built first, to settle the form before the other two follow. Its page keeps to one stage, and each day has its own camera position on a single path (`src/world/shots.ts`). A sea chart in the corner draws the route while the days scroll by, and its numbered stops lead to each day. On phones the chart stands above the days. The Forest Hiker opens on the photo lookout and then walks the lake in the 3D valley. Its seven days are told in five parts, because some days belong together. Its map is drawn from the measured height of that same valley (`tools/assets/contours.mjs`), so the stops lie where the camera passes. The Snow Adventurer stays on the ridge: up the east side, close to the summit on day four, down the south side. Its map is drawn from that mountain's heights in the same way. Pages fade into each other where the browser can do it, and only when motion is welcome.

`/tours/sea-explorer`, `/tours/forest-hiker`, `/tours/snow-adventurer`. Each has:
- a hero reusing that tour's 3D scene;
- the facts (length, group size, guides, lodging, difficulty, price);
- an animated route: a 2D illustrated (SVG) terrain map where a line draws itself with scroll, one stop per day (our call: 2D is lighter, accessible and works without WebGL);
- a day-by-day itinerary matching the tour length (3, 7, 5 days);
- a link to the next tour.
Page changes use a short transition. A designed 404 page is included.

## Content
- Tour names, facts and prices stay as they are today:
  - Sea: 3 days, up to 30 people, 2 guides, cozy hotels, easy, $297.
  - Forest: 7 days, up to 40 people, 6 guides, provided tents, medium, $497.
  - Snow: 5 days, up to 15 people, 3 guides, provided tents, hard, $897.
- All lorem ipsum is replaced with original English copy. Routes are fictional places, not real ones.
- Testimonials keep the existing names, with short new text. The footer states that Natours is a fictional company built as a portfolio project, that tours and stories are invented, and credits the owner as today ("Built by Mahi-Bi Alam").
- The footer is the last view of the snow scene: the camera looks up, "See you out there" stands in the sky, and links to the tours, the GitHub repository and the sources sit on the darkening snow.
- Photos: nat-5 (sea), nat-6 (forest), nat-7 (snow), nat-8 and nat-9 (stories), resized to modern formats. The background video is dropped.

## Look
- Realistic world: measured terrain, an aerial photo on the ground, baked sunlight and shade, scanned rocks and trees, photographed skies, water with real reflections. All sources are free and listed in CREDITS.md.
- Scenes that cannot join in one place change behind a short bank of mist. The change waits until the mist is thick, however fast somebody scrolls.
- A preloader (a ridge line that draws itself while the sun rises) covers the page until every scene is loaded and has been drawn once. The owner asked for it, because loading during the scroll made the journey jerk. After 7 seconds it offers to continue without motion; without JavaScript or motion it never shows.
- Brand colours carry over: green #7ed56f to #28b485; orange #ffb900 to #ff7730 (sea); blue-violet #2998ff to #5643fa (snow). The logo stays.
- Typography, spacing and motion details are the builder's, but must not read as a generic template. Fonts are self-hosted.

## Custom controls
Menu, buttons, links, dialog if one is used, scroll progress indicator, scrollbar, text selection, focus outline and a motion on/off switch are all designed. Native semantics and accessible keyboard behaviour remain underneath. The normal cursor stays. Form controls arrive with booking and follow the same rule.

## Technical shape
- Astro (static output, no adapter) with TypeScript; React only for interactive islands.
- React Three Fiber with Three.js for the world; GSAP ScrollTrigger and Lenis for motion; Sass for styling, reusing the existing skill set and variables.
- The JavaScript limit below is firm. The menu and motion switch are semantic HTML with small scripts; React loads only with the 3D code. React Aria Components joins when booking brings complex form controls (our call).
- Tour data lives in one typed source used by home and tour pages.
- Units with clear edges: scroll progress (no 3D knowledge), camera path, one component per scene, quality settings, HTML sections.
- All scenes load up front (about 6 MB) and only the current one is drawn. Their programs are translated together in the background before the preloader opens.
- Each stage has its own number of pixels. It goes down while frames are slow, comes back when they are smooth again, and stays put when fewer pixels do not help (`src/lib/pace.ts`). At the lowest number the forest gets thinner.
- The old site's files are removed on this branch once replaced. Git history keeps them.

## Fallbacks and quality
- **Quality levels:** high and low, chosen from device capability and connection. Low has smaller files, fewer trees and particles, and a capped pixel ratio.
- **Still version:** if WebGL is missing, fails or runs without a graphics card, the device stays below about 7 frames per second, the context is lost, or reduced motion is requested, each section shows a pre-rendered still of its scene. The motion switch gives the same result and is remembered.
- **No JavaScript:** all text, images and links still work.

## Targets
- Largest Contentful Paint under 2.5 s on a simulated mid-range phone; the 3D code loads after first content.
- Initial JavaScript under 100 KB gzipped before 3D; 3D bundle under 350 KB gzipped.
- 60 fps on a typical laptop, at least 30 fps on a mid-range phone.
- Lighthouse 95+ for accessibility, best practices and SEO; 85+ for mobile performance. WCAG 2.2 AA contrast over every scene.

## Testing
- Unit tests for scroll-to-camera mapping, quality selection and tour data.
- Browser tests (Playwright): navigation, keyboard use, reduced motion, WebGL disabled, no console errors, phone and desktop sizes.
- Screenshots of every scene reviewed by eye. Real-phone check by the owner.

## Order of work
1. Tooling, base layout, tour data.
2. Arrival and Sea scenes. **Stop: owner judges the look** on a local server, on desktop and on their phone over the home network. The 30 fps target is measured on that phone.
3. Remaining scenes.
4. Tour pages, transitions, 404.
5. Fallbacks, performance, accessibility pass.
6. Netlify launch, then retire GitHub Pages.

## Commits and delivery
- One branch, `rebuild/3d-journey`, and one PR. Each commit does one thing, builds on its own and has a plain-English message. The PR is merged with a merge commit, so the history is kept.
- GitHub Pages publishes from `main`, so nothing merges until Netlify serves the site.
- Netlify setup, going live and turning off GitHub Pages each need the owner's go-ahead. The repository's website link is updated at the same time.
- The final address (a netlify.app name or a custom domain) and whether the old GitHub Pages link should forward visitors are decided at launch.

## Left to the builder
Exact copy, itineraries, fonts, camera path, shaders, easing, file layout, and test tooling details, within the limits above.
