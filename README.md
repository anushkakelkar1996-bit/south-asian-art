# South Asian Archive

A Cosmos style visual archive and search page for open access South Asian art in museum collections. Modern by default. Historical work appears only when you search for it.

Status: v1 prototype built and design locked (Ashwood Bold Filter). This folder holds the design reference, the imported UI skills, and the build out notes. The production app will be scaffolded here as a Next.js repo.

## Design, locked 2026-12-09
- Sticky top header: dot mark, South Asian Archive, black + Board pill, full width pill search with black Search button, filter pills (Featured, Photography, Fashion, Textiles, Posters, Architecture, Painting, Portraits, Film, Design).
- Ashwood framework below: two counter flowing marquee rows, sharp greige tiles (#F3F2EE) on white, captions with title left and museum right, bold 30px headline.
- No accent colour. Colour comes from the works. No em dashes in copy.

## Data sources, all open access, no keys for v1
- The Met Collection API: CC0, public domain filtered.
- V&A Collections API: no key, IIIF images, rights vary per object and are shown per work.
- Planned: Art Institute of Chicago (CC0), Smithsonian Freer and Sackler (free key), Wikimedia Commons for Indian museums without APIs.

## Rules
- Default feed: 1950 to now. Vintage, antique, miniature, ancient or historic in the search lifts the date filter.
- Every work shows museum and licence. Download only when public domain.
- Images are hotlinked from the museums, never rehosted. Metadata is cached, images are not.

## UI skills
Imported from https://github.com/emilkowalski/skills into `skills/`. See `UI_SKILLS.md` for the distilled rules and the taste rules learned from Anushka.

## Licence
Code: MIT. Images: under their museum licences, per work.
