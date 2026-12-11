// Same-origin image relay for the WebGL gallery. Browsers only let WebGL read
// pixels from images served with CORS headers; some museum CDNs don't send them.
// Only known museum hosts are relayed, and responses are cached at the edge.

const ALLOWED = [
  "images.metmuseum.org",
  "framemark.vam.ac.uk",
  "www.artic.edu",
  "artic.edu",
  "openaccess-cdn.clevelandart.org",
  "upload.wikimedia.org",
  "api.openverse.org",
];
const ALLOWED_SUFFIX = [".staticflickr.com", ".wikimedia.org"];

export async function GET(req) {
  const u = new URL(req.url).searchParams.get("u");
  let target;
  try { target = new URL(u); } catch { return new Response("bad url", { status: 400 }); }
  const host = target.hostname;
  if (target.protocol !== "https:" || !(ALLOWED.includes(host) || ALLOWED_SUFFIX.some(s => host.endsWith(s)))) {
    return new Response("host not allowed", { status: 403 });
  }
  const r = await fetch(target, { headers: { "user-agent": "MughalArtArchive/1.0 (image relay)" } }).catch(() => null);
  if (!r || !r.ok) return new Response("upstream error", { status: 502 });
  const type = r.headers.get("content-type") || "";
  if (!type.startsWith("image/")) return new Response("not an image", { status: 415 });
  return new Response(r.body, {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=86400, s-maxage=2592000, immutable",
      "access-control-allow-origin": "*",
    },
  });
}
