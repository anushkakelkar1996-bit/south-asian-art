# Mughal Art Archive

Miniature paintings from the courts of South Asia, drawn live from open museum collections (The Met, V&A, Art Institute of Chicago, Cleveland Museum of Art, Wikimedia Commons, Openverse).

- **Gallery**: an endless wall of works seen through a spherical lens (WebGL, `lib/sphere.js`). Drag, flick or scroll to look around; click a frame to open it.
- **Similar**: from any work, drift to related works; your path collects at the bottom left.
- **Index**: every loaded work as a list, with a preview that follows the cursor.
- **Search**, **Board** (saved works, kept in your browser) and **Info**.

`app/api/img` relays images from the museum hosts so WebGL can read them when a CDN doesn't send CORS headers.

## Licence
Code: MIT. Images: under their museum licences, per work.
