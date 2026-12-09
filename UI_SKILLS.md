# UI Skills reference - aiforui.dev/skills
Source: https://aiforui.dev/skills - Emil Kowalski, public summaries only. Full skills are paid course content, not downloadable. This file distils the public descriptions for this project. No em dashes.

## Skills we are using for this project
- /prototype: Build a few genuinely different versions, one at a time at full size on its own route, behind a picker with instant switching and a number per version. Save the chosen version in the URL. After a choice, implement that one and remove the prototype switcher.
- /emil-design-eng: Main design engineering skill. Decide if something should animate based on frequency and context. Use custom easing like cubic-bezier(0.23, 1, 0.32, 1), not built in curves. Responsive press states, origin aware popovers, tooltips that skip delay once one is open. Review changes in a Before, After, Why table.
- /animate: Build animation with the right ingredients only where it helps.
- /animation-vocabulary: Use exact motion words when describing intent.
- /pick-ui-library: Choose a library from real options before building, do not default blindly.
- /animation-performance: Keep animation at 60fps, transform and opacity only.
- /fix-layout-shift: Reserve image space with aspect ratios so the masonry feed does not jump.
- /interrupt-ui: Animations must reverse mid way. Hover and sheet states must not trap the user.
- /break-ui: Test with long titles, no image, no maker, very old dates, mixed scripts.
- /learn-taste: Turn Anushka corrections into rules for the next build.

## Rules applied to v1
1. Prototype first: 3 different versions, switcher at top, version in URL hash.
2. Animate rarely: feed load and detail open only. No animation on repeated search keystrokes.
3. Images keep their aspect ratio. No cropping South Asian objects into squares.
4. Every card shows source museum and licence. Download only when public domain.
5. Motion: 160 to 220ms, cubic-bezier(0.23, 1, 0.32, 1), transform and opacity only.
6. Reduced motion respected.

## Project: South Asian visual archive, Cosmos style
- Sources v1: Met (CC0, no key), V and A (no key, IIIF, check rights per object), Art Institute of Chicago (CC0).
- Later: Smithsonian Freer Sackler (free key), Wikimedia Commons for Indian museums with no API, Rijksmuseum.
- Core: Explore masonry feed, poetic trending searches, clusters, object detail with provenance, save to board in localStorage.
- Stack: Next.js for the open source repo, this prototype is a standalone preview.
- Licence: MIT for code. Images remain under their museum licences.

## Taste rule learned 2026-12-08 (learn-taste)
- Aesthetic reference is Cosmos Explore: modern, white, airy, large contemporary imagery.
- Default feed skews modern (1950 to now, photography, fashion, design, architecture, contemporary art).
- Old, antique or vintage looking work only on an explicit vintage or historic search.
- Skills imported in full from https://github.com/emilkowalski/skills into skills/ in this folder: prototype, emil-design-eng, animate, choreograph, gestures, apple-design, animation-performance, fix-layout-shift, interrupt-ui, find-animation-opportunities, learn-taste, pick-ui-library.

## Installed 2026-12-09
All 22 skills from github.com/emilkowalski/skills installed for this project in .agents/skills/ (the standard location the skills CLI uses) and mirrored in skills/. The npx installer hung waiting for an interactive prompt, so the files were installed directly from the same repo, identical content.

## Taste correction 2026-12-09
- Content does not need to be modern. All centuries welcome by default, like Cosmos Public Work. The UI is the modern part. The 1950 floor is removed.
