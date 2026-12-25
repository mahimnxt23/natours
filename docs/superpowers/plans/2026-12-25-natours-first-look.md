# Natours first look: implementation plan

**Goal:** a real, running slice of the 3D journey (arrival, valley, sea) for the owner to judge the look.
**Spec:** ../specs/2026-12-25-natours-3d-journey-design.md, steps 1 and 2 of "Order of work". Later steps get their own plan after the look is agreed.
**Execution:** native, in one session. The owner asked for visuals first, so scenes come before tour pages.

## Architecture
A fixed CSS sky, then the hero word, then a transparent WebGL canvas, then the HTML. Mountains can therefore pass in front of the word "Outdoors". Scroll position becomes a fractional scene index ("journey position"), which drives camera, light and fog.

## Constraints
- Text is real HTML and readable without JavaScript or WebGL.
- React and Three.js load only after first content.
- No control may look like a browser default. No links that lead nowhere.
- Nothing private in the repo. One purpose per commit, each commit builds.

## Tasks
- [x] 1. Replace the old static site with an Astro project; keep photos and logos.
- [x] 2. `src/data/tours.ts`: typed facts for all three tours. Test: itinerary-relevant facts match the spec.
- [x] 3. `src/lib/journey.ts`: `journeyPosition(viewCentre, centres): number`. Tests: clamps at both ends, exact at centres, linear between, handles 0 and 1 sections.
- [x] 4. `src/lib/quality.ts`: `pickQuality(device): 'high' | 'low'`. Tests: phones and weak devices get low.
- [x] 5. Page content, type, colour, trail navigation.
- [x] 6. `src/world/`: landscape, trees, water, mist, camera and mood. Test: river bed stays below water, camera stays above ground.
- [x] 7. Sea scene: rock arch, sailboat, birds, sunset mood.
- [x] 8. Motion switch and still pictures for reduced motion or missing WebGL.
- [x] 9. Check desktop and phone sizes by screenshot, console clean, bundle sizes within spec.

## Review focus
- Reduced motion on: no canvas, stills visible, switch turns motion on.
- WebGL missing: page stays complete.
- Window resized or phone rotated mid-journey: scene still matches the section.
- Deep link to a section: camera starts there.
- Tab hidden and shown again: no jump.
