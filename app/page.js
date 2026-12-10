"use client";
import { useEffect, useMemo, useRef, useState } from "react";

const FEATQ = ["Indian miniature painting","Mughal miniature painting","Rajput miniature painting","Pahari miniature painting","Ragamala painting India","illustrated manuscript India","Jain manuscript painting India","Deccan miniature painting","Company school painting India","Buddhist manuscript painting Nepal"];
const WIDEQ = ["India sculpture","India photograph","sari textile India","India architecture","Dhaka photograph","Sri Lanka art","India poster","Bombay portrait"];
const PHRASES = [["Dhaka street photography","Dhaka street photography"],["Saris in motion","sari in motion India textile"],["Bollywood poster colour","Bollywood poster colour India"],["Monsoon architecture","monsoon architecture India"],["Indigo textiles","indigo textiles India"],["Studio portraits of Bombay","Bombay studio portrait photograph"],["Peacocks in miniature","peacock miniature painting India"],["Elephants at court","elephant at court India painting"],["Delhi after dark","Delhi bazaar at night"],["Letters in gold leaf","gold leaf manuscript India calligraphy"]];
const BROWSE = [
  { g:"Schools and courts", items:[
    ["Mughal court",["Mughal court painting","Mughal miniature painting"]],
    ["Rajput kingdoms",["Rajput painting","Rajput miniature painting"]],
    ["Pahari hills",["Pahari miniature painting","Kangra painting India"]],
    ["Deccan sultanates",["Deccan miniature painting","Deccani painting India"]],
    ["Company school",["Company school painting India","Company painting India"]],
    ["Jain manuscripts",["Jain manuscript painting India","Jain illustrated manuscript"]],
    ["Pala and Nepal Buddhist",["Pala manuscript painting","Nepal Buddhist manuscript painting"]],
    ["Mysore and Tanjore",["Mysore painting India","Tanjore painting"]]
  ]},
  { g:"Stories", items:[
    ["Ramayana",["Ramayana miniature painting India","Ramayana illustrated manuscript"]],
    ["Mahabharata",["Mahabharata miniature painting India","Mahabharata manuscript India"]],
    ["Krishna",["Krishna miniature painting India","Krishna Pichhwai India"]],
    ["Shiva and the gods",["Shiva painting India","Hindu gods miniature painting India"]],
    ["Sufi tales and Tuti-nama",["Tuti-nama manuscript","Sufi illustrated manuscript India"]],
    ["Ragamala",["Ragamala painting India","Ragini miniature painting India"]],
    ["Love and longing",["lovers miniature painting India","Radha Krishna painting India"]],
    ["Epics in pictures",["Indian epic illustrated manuscript","Ramayana Mahabharata painting India"]]
  ]},
  { g:"The living world", items:[
    ["Elephants",["elephant India painting","elephant at court India"]],
    ["Horses at court",["horse court painting India","equestrian portrait miniature India"]],
    ["Birds",["bird India painting","birds miniature India"]],
    ["Flowers and gardens",["flower painting India","garden miniature painting India"]],
    ["Trees",["tree painting India","banyan tree India art"]],
    ["Rivers and monsoon",["river India painting","monsoon painting India"]],
    ["Hunting scenes",["hunting scene miniature painting India","royal hunt painting India"]]
  ]},
  { g:"Materials and making", items:[
    ["Gold leaf",["gold leaf painting India","gold manuscript India"]],
    ["Indigo and lapis",["indigo textile India","lapis blue miniature painting India"]],
    ["Ivory",["ivory carving India","ivory painting India"]],
    ["Paper and palm leaf",["palm leaf manuscript India","paper manuscript India"]],
    ["Silk",["silk textile India","silk painting India"]],
    ["Bronze",["bronze sculpture India","bronze deity India"]]
  ]},
  { g:"Beyond miniatures", items:[
    ["Textiles and saris",["sari textile India","Indian textile weaving"]],
    ["Sculpture in stone and bronze",["stone sculpture India","bronze sculpture India"]],
    ["Jewellery",["jewellery India","gold jewelry India"]],
    ["Architecture",["temple architecture India","architecture India photograph"]],
    ["Posters and bazaar art",["India poster","bazaar art India print"]],
    ["Photographs of old India",["old photograph India","19th century India photograph"]]
  ]},
  { g:"Eras", items:[
    ["Ancient",["ancient India sculpture","ancient India art"]],
    ["Medieval",["medieval India art","medieval India sculpture"]],
    ["1600s",["17th century India painting","Mughal painting 1600"]],
    ["1700s",["18th century India painting","India painting 1700s"]],
    ["1800s",["19th century India photograph","India painting 1800s"]],
    ["1900s",["20th century India photograph","India poster 1900s"]],
    ["Today",["contemporary India art","contemporary South Asia photography"]]
  ]}
];
async function fetchMet(q, modern, page, cap) {
  const scan = 60;
  const s = await fetch(`https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&limit=${scan}&offset=${page * scan}&q=${encodeURIComponent(q)}`).then(r => r.json()).catch(() => null);
  const ids = (s && s.objectIDs || []);
  const objs = await Promise.all(ids.map(id => fetch(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`).then(r => r.json()).catch(() => null)));
  return objs.filter(o => o && o.isPublicDomain && o.primaryImage).slice(0, cap).map(o => ({ id:"met"+o.objectID, title:o.title||"Untitled", maker:o.artistDisplayName||"", date:o.objectDate||"", place:[o.country,o.culture].filter(Boolean).join(", "), medium:o.medium||"", credit:o.creditLine||"", acc:o.accessionNumber||"", img:o.primaryImageSmall||o.primaryImage, full:o.primaryImage, museum:"The Met", licence:"CC0, public domain", pd:true, url:o.objectURL }));
}
async function fetchVA(q, modern, page, size) {
  const s = await fetch(`https://api.vam.ac.uk/v2/objects/search?images_exist=1&page_size=${size}&page=${page + 1}&q=${encodeURIComponent(q)}`).then(r => r.json()).catch(() => null);
  return (s && s.records || []).filter(r => r._primaryImageId).map(r => { const img = `https://framemark.vam.ac.uk/collections/${r._primaryImageId}/full/600,/0/default.jpg`; return { id:"va"+r.systemNumber, title:(r._primaryTitle||"Untitled"), maker:(r._primaryMaker && r._primaryMaker.name)||"", date:(r._primaryDate||""), place:(r._primaryPlace||""), medium:"", credit:"", acc:r.accessionNumber||r.systemNumber||"", img, full:img, museum:"V&A", licence:"Check rights on source page", pd:false, url:`https://collections.vam.ac.uk/item/${r.systemNumber}/` }; });
}
async function fetchAIC(q, modern, page, size) {
  const p = new URLSearchParams({ q, limit:String(size), page:String(page + 1), fields:"id,title,image_id,artist_title,date_display,place_of_origin,medium_display,credit_line,api_link" });
  p.set("query[term][is_public_domain]", "true");
  const s = await fetch(`https://api.artic.edu/api/v1/artworks/search?${p.toString()}`).then(r => r.ok ? r.json() : null).catch(() => null);
  const base = (s && s.config && s.config.iiif_url) || "https://www.artic.edu/iiif/2";
  return ((s && s.data) || []).filter(r => r.image_id).map(r => { const img = `${base}/${r.image_id}/full/600,/0/default.jpg`; return { id:"aic"+r.id, title:r.title||"Untitled", maker:r.artist_title||"", date:r.date_display||"", place:r.place_of_origin||"", medium:r.medium_display||"", credit:r.credit_line||"", acc:String(r.id), img, full:`${base}/${r.image_id}/full/843,/0/default.jpg`, museum:"Art Institute of Chicago", licence:"CC0, public domain", pd:true, url:`https://www.artic.edu/artworks/${r.id}` }; });
}
async function fetchCLE(q, modern, page, size) {
  const f = "title,creators,creation_date,culture,technique,accession_number,images,url,creditline";
  const s = await fetch(`https://openaccess-api.clevelandart.org/api/artworks?q=${encodeURIComponent(q)}&has_image=1&cc0=1&limit=${size}&skip=${page * size}&fields=${f}`).then(r => r.json()).catch(() => null);
  return ((s && s.data) || []).filter(r => r.images && r.images.web && r.images.web.url).map(r => ({ id:"cle"+r.accession_number, title:r.title||"Untitled", maker:(r.creators && r.creators[0] && r.creators[0].description)||"", date:r.creation_date||"", place:(r.culture || []).join(", "), medium:r.technique||"", credit:r.creditline||"", acc:r.accession_number||"", img:r.images.web.url, full:(r.images.print && r.images.print.url) || r.images.web.url, museum:"Cleveland Museum of Art", licence:"CC0, public domain", pd:true, url:r.url }));
}
const stripTags = s => String(s || "").replace(/<[^>]*>/g, "").trim();
async function fetchCommons(q, modern, page, size) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&gsrnamespace=6&gsrlimit=${size}&gsroffset=${page * size}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=600`;
  const s = await fetch(u).then(r => r.json()).catch(() => null);
  const pages = (s && s.query && s.query.pages) || {};
  return Object.values(pages).map(p => {
    const ii = (p.imageinfo || [])[0]; if (!ii) return null;
    const lic = stripTags(((ii.extmetadata || {}).LicenseShortName || {}).value);
    const okLic = lic === "Public domain" || lic === "CC0" || /^CC BY \d/.test(lic);
    if (!okLic || !/jpe?g|png/i.test(ii.mime || "") || (ii.width || 0) < 800) return null;
    const title = p.title.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " ");
    const pd = lic === "Public domain" || lic === "CC0";
    return { id:"wm" + p.pageid, title, maker:stripTags(((ii.extmetadata || {}).Artist || {}).value), date:stripTags(((ii.extmetadata || {}).DateTimeOriginal || {}).value).slice(0, 10), place:"", medium:"Photograph or scan", credit:"", acc:"", desc:stripTags(((ii.extmetadata || {}).ImageDescription || {}).value).slice(0, 600), img:ii.thumburl || ii.url, full:ii.url, museum:"Wikimedia Commons", licence:lic, pd, url:ii.descriptionurl };
  }).filter(Boolean);
}
async function fetchOpenverse(q, modern, page, size) {
  const s = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=by,cc0,pdm&page_size=${size}&page=${page + 1}`).then(r => r.ok ? r.json() : null).catch(() => null);
  return ((s && s.results) || []).filter(r => r.url && (!r.width || r.width >= 800)).map(r => {
    const lic = r.license === "cc0" ? "CC0" : r.license === "pdm" ? "Public domain" : `CC BY ${r.license_version || ""}`.trim();
    return { id:"ov" + r.id, title:r.title || "Untitled", maker:r.creator || "", date:"", place:"", medium:"Photograph", credit:"", acc:"", desc:[(r.tags || []).map(t => t.name || t).join(" "), r.foreign_landing_url || ""].join(" "), img:r.thumbnail || r.url, full:r.url, museum:"Openverse", licence:lic, pd:r.license === "cc0" || r.license === "pdm", url:r.foreign_landing_url || r.url };
  });
}
function interleave(lists) {
  const out = []; let i = 0, added = true;
  while (added) { added = false; for (const l of lists) { if (i < l.length) { out.push(l[i]); added = true; } } i++; }
  return out;
}
const SA_STRONG = ["india","indian","pakistan","pakistani","bangladesh","bangladeshi","bengal","bengali","sri lanka","sri lankan","ceylon","lankan","nepal","nepalese","kathmandu","bhutan","bhutanese","maldives","mughal","mogul","rajput","pahari","deccan","kashmir","kashmiri","punjab","punjabi","rajasthan","rajasthani","kerala","tamil","telugu","andhra","telangana","karnataka","maharashtra","gujarat","gujarati","odisha","orissa","assam","assamese","bihar","sindh","sindhi","balochistan","himalaya","himalayan","ganges","ganga","yamuna","delhi","bombay","mumbai","calcutta","kolkata","madras","chennai","lahore","dhaka","karachi","colombo","agra","jaipur","udaipur","mysore","mysuru","hyderabad","lucknow","varanasi","benares","banaras","ajanta","ellora","khajuraho","hampi","thanjavur","tanjore","madurai","puri","amritsar","travancore","chola","gupta","maurya","mauryan","sultanate","maratha","maharaja","maharani","nawab","ganesha","ganesh","krishna","shiva","vishnu","durga","lakshmi","hanuman","jain","sikh","taj mahal","ravi varma","abanindranath","jamini roy","amrita sher-gil","sher-gil","raghubir singh","dayanita singh","homai vyarawalla","bollywood","south asia","south asian","kishangarh","kangra","basohli","mewar","marwar","bikaner","company school","east india","guru nanak","bharatanatyam","kathakali","kathak","ayurveda","ayurvedic","lanka","diwali","deepavali","goa","gandhara","mathura","malwa"];
const SA_WEAK = ["buddha","buddhist","hindu","sari","saree","dhoti","kurta","bazaar"];
const SA_NONSA = ["china","chinese","japan","japanese","korea","korean","tibet","tibetan","mongolia","mongolian","burma","burmese","myanmar","thailand","thai","siam","cambodia","cambodian","khmer","vietnam","vietnamese","indonesia","indonesian","javanese","balinese","java","persia","persian","iran","iranian","iraq","turkey","turkish","ottoman","egypt","egyptian","sudan","ethiopia","nigeria","morocco","greece","greek","roman empire","italy","italian","france","french","spain","spanish","portugal","portuguese","netherlands","germany","german","austria","russia","russian","england","english","scotland","scottish","ireland","irish","america","american","united states","mexico","mexican","peru","peruvian","brazil","canada","canadian","australia","australian","africa","african","europe","european","indiana","polynesia","melanesia","chengdu","beijing","shanghai","hong kong","taiwan","singapore"];
const SA_NEG = ["native american","american indian","plains indian","indiana","new zealand"];
const PRESS_NEG = ["press conference","press release","press photo","news photo","news conference","delegation","officials","official visit","summit meeting","signing ceremony","ambassador"];
const termRe = t => new RegExp("\\b" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "\\b", "i");
const SA_STRONG_RE = SA_STRONG.map(termRe);
const SA_WEAK_RE = SA_WEAK.map(termRe);
const SA_NONSA_RE = SA_NONSA.map(termRe);
const anyRe = (res, s) => res.some(r => r.test(s));
function saGate(it) {
  const hay = [it.title, it.maker, it.place, it.medium, it.desc || ""].join("  ").toLowerCase();
  const place = (it.place || "").toLowerCase();
  const loose = it.museum === "Wikimedia Commons" || it.museum === "Openverse";
  if (loose && PRESS_NEG.some(t => hay.includes(t))) return false;
  if (SA_NEG.some(t => hay.includes(t)) && !anyRe(SA_STRONG_RE, place)) return false;
  if (anyRe(SA_STRONG_RE, hay)) return true;
  if (anyRe(SA_WEAK_RE, hay)) return !anyRe(SA_NONSA_RE, hay);
  return false;
}
function featFilter(it) {
  if (it.museum === "Openverse") return false;
  const title = (it.title || "").toLowerCase();
  if (/photograph|photo print|press|news/.test(title)) return false;
  if (it.museum === "Wikimedia Commons") {
    const d = (it.desc || "").toLowerCase();
    return !PRESS_NEG.some(t => (title + " " + d).includes(t));
  }
  const med = (it.medium || "").toLowerCase();
  return !/photograph|gelatin|albumen|chromogenic|daguerreotype|calotype|salted paper/.test(med);
}
function anchorQuery(q) {
  const s = " " + String(q || "").toLowerCase() + " ";
  return (anyRe(SA_STRONG_RE, s) || anyRe(SA_WEAK_RE, s)) ? q : q + " India";
}
function mulberry32(a) { return function() { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ASPECTS = [0.8, 1, 0.75, 1.25, 1.3333];
function placeBatch(count, seed, W, opts) {
  const o = opts || {};
  const first = !!o.first, density = o.density || 1, vh = o.vh || 900;
  const rng = mulberry32((Math.abs(seed) % 2147483646) + 1);
  const colW = W / 12;
  const topOff = first ? 116 : 10;
  const colH = new Array(12).fill(topOff);
  if (first && o.cardCols) for (let c = 0; c < Math.min(12, o.cardCols); c++) colH[c] = topOff + (o.cardH || 440);
  const entries = [];
  const nL = count >= 16 ? 1 : 0;
  const nM = Math.min(count - nL, Math.round(count * 0.34));
  for (let i = 0; i < count; i++) {
    const cls = i < nL ? "l" : (i < nL + nM ? "m" : "s");
    const span = cls === "l" ? 4 + Math.floor(rng() * 2) : cls === "m" ? 3 + (rng() < 0.35 ? 1 : 0) : 2 + Math.floor(rng() * 2);
    entries.push({ cls, span, asp: ASPECTS[Math.floor(rng() * ASPECTS.length)] });
  }
  for (let i = entries.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const tmp = entries[i]; entries[i] = entries[j]; entries[j] = tmp; }
  const slots = new Array(count).fill(null);
  const used = new Array(count).fill(false);
  const colMax = (s, span) => { let m = 0; for (let c = s; c < Math.min(12, s + span); c++) m = Math.max(m, colH[c]); return m; };
  const put = (idx, startCol, y) => {
    const e = entries[idx];
    const w = e.span * colW, h = w / e.asp;
    let x = startCol * colW + (rng() - 0.5) * colW * 0.5;
    if (startCol <= 1 && rng() < 0.4) x -= rng() * 0.3 * w;
    if (startCol + e.span >= 11 && rng() < 0.4) x += rng() * 0.3 * w;
    x = Math.max(-0.3 * w, Math.min(x, W - 0.7 * w));
    slots[idx] = { x, y, w, h, asp: e.asp, depth: rng() < 0.5 ? 0.94 : 1.06 };
    for (let c = startCol; c < Math.min(12, startCol + e.span); c++) colH[c] = Math.max(colH[c], y + h);
    used[idx] = true;
  };
  const pack = (idx, c0, c1, minY) => {
    const e = entries[idx];
    const lo = c0 || 0, hi = Math.min(12, c1 === undefined ? 12 : c1);
    let best = lo, bestScore = Infinity;
    for (let s = lo; s <= hi - e.span; s++) { const sc = colMax(s, e.span) + rng() * 70 * density; if (sc < bestScore) { bestScore = sc; best = s; } }
    let y = colMax(best, e.span) + rng() * 44 * density - (rng() < 0.16 ? rng() * 16 : 0);
    if (minY !== undefined && minY !== null) y = Math.max(y, minY);
    put(idx, best, y);
  };
  const freeIdx = exclude => { const cands = []; for (let i = 0; i < count; i++) if (!used[i] && i !== exclude) cands.push(i); return cands.length ? cands[Math.floor(rng() * cands.length)] : -1; };
  if (first && count > 0) {
    const heroIdx = entries.findIndex(e => e.cls === "l");
    const zones = [[(o.cardCols || 0) + (o.cardCols ? 1 : 0), (o.cardCols || 0) + 3], [5, 7], [9, 11]];
    zones.forEach(z => {
      const i = freeIdx(heroIdx); if (i < 0) return;
      const e = entries[i];
      const sc = Math.min(Math.max(z[0], 0), 12 - e.span);
      put(i, Math.max(0, sc), topOff + rng() * 26);
    });
    if (heroIdx >= 0) { const e = entries[heroIdx]; put(heroIdx, Math.min(4 + Math.floor(rng() * 3), 12 - e.span), topOff + vh * 0.05 + rng() * vh * 0.10); }
    const lf = freeIdx(heroIdx); if (lf >= 0) pack(lf, 0, 3, topOff + vh * 0.30 + rng() * vh * 0.10);
    const rf = freeIdx(heroIdx); if (rf >= 0) pack(rf, 9, 12, topOff + vh * 0.28 + rng() * vh * 0.10);
    const bf = freeIdx(heroIdx); if (bf >= 0) pack(bf, 4, 8, topOff + vh * 0.60 + rng() * vh * 0.08);
  }
  for (let i = 0; i < count; i++) if (!used[i]) pack(i);
  let height = topOff + 40;
  for (let c = 0; c < 12; c++) height = Math.max(height, colH[c]);
  return { slots, height: height + 36 };
}

const dedupe = arr => arr.filter((v,i) => arr.findIndex(x => (x.title.toLowerCase().trim() + "|" + x.img) === (v.title.toLowerCase().trim() + "|" + v.img)) === i);
const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function displayTitle(it) {
  const t = (it.title || "").trim();
  if (t && !/^untitled$/i.test(t)) return t;
  const type = (it.medium || "").split(/[,;(]/)[0].trim();
  const parts = [type ? type.charAt(0).toUpperCase() + type.slice(1) : "Painting", it.place || "", it.date || ""].filter(Boolean);
  return parts.length > 1 ? parts.join(", ") : "Work, " + it.museum;
}

async function fetchQuery(q0, page) {
  const modern = false;
  const q = anchorQuery(q0);
  const [a,b,c,d,e,f] = await Promise.all([fetchVA(q, modern, page, 30), fetchCLE(q, modern, page, 40), fetchMet(q, modern, page, 20), fetchAIC(q, modern, page, 24), fetchCommons(q, modern, page, 20), fetchOpenverse(q, modern, page, 20)]);
  return dedupe(interleave([a,e,f,b,c,d])).filter(saGate).slice(0, 72);
}
async function fetchTerms(terms, page) {
  const lists = await Promise.all(terms.map(t => fetchQuery(t, page)));
  return dedupe(interleave(lists)).filter(saGate).slice(0, 72);
}
async function fetchFeatured(page) {
  const modern = false;
  const lists = await Promise.all(FEATQ.map(async (q0, qi) => { const q = anchorQuery(q0);
    const [b, d, a, c, e, f] = await Promise.all([
      fetchVA(q, modern, page, 15),
      fetchCLE(q, modern, page, 24),
      fetchMet(q, modern, page, 8),
      fetchAIC(q, modern, page, 8),
      fetchCommons(q, modern, page, 10),
      fetchOpenverse(q, modern, page, 10)
    ]);
    return interleave([b, e, f, d, a, c]);
  }));
  return dedupe(interleave(lists)).filter(saGate).filter(featFilter).slice(0, 72);
}

export default function Page() {
  const [query, setQuery] = useState("");
  const [view, setView] = useState({ type:"featured" });
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [selShow, setSelShow] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardShow, setBoardShow] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [browseShow, setBrowseShow] = useState(false);
  const [srcOpen, setSrcOpen] = useState(false);
  const [srcShow, setSrcShow] = useState(false);
  const [tryIdx, setTryIdx] = useState(0);
  const [board, setBoard] = useState(() => { try { return JSON.parse(localStorage.getItem("saa-board") || "[]"); } catch { return []; } });
  const [sugg, setSugg] = useState(() => shuffle(PHRASES).slice(0, 2));
  const [suggOut, setSuggOut] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const [typing, setTyping] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [deep, setDeep] = useState(false);
  const [swapN, setSwapN] = useState(0);
  const [intro, setIntro] = useState("boot");
  const [pct, setPct] = useState(0);
  const [wordOut, setWordOut] = useState(false);
  const [justIn, setJustIn] = useState(false);
  const [burst, setBurst] = useState(null);
  const [wordIn, setWordIn] = useState(false);
  const [travel, setTravel] = useState("");
  const [flipGo, setFlipGo] = useState(false);
  const [cursorLabel, setCursorLabel] = useState(null);
  const [layoutSeed, setLayoutSeed] = useState(() => Math.floor(Math.random() * 1000000));
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const cursorRef = useRef(null);
  const bigmarkRef = useRef(null);
  const ftiltRef = useRef(null);
  const pointerRef = useRef({ x: -999, y: -999, inField: false });
  const magRef = useRef(new Map());
  const hotRef = useRef(null);
  const openRef = useRef(false);
  const readyRef = useRef({ settled:false, frac:0 });
  const introRef = useRef("boot");
  const timersRef = useRef([]);
  const prevBoardRef = useRef(null);
  const inputRef = useRef(null);
  const sentinelRef = useRef(null);
  const fieldRef = useRef(null);
  const loadingRef = useRef(false);
  const moreRef = useRef(null);
  const viewRef = useRef(view);
  const sheetRef = useRef(null);
  const dragRef = useRef(null);
  viewRef.current = view;
  introRef.current = intro;
  useEffect(() => { openRef.current = !!(sel || boardOpen || browseOpen); }, [sel, boardOpen, browseOpen]);

  async function fetchView(v, p) {
    if (v.type === "featured") return fetchFeatured(p);
    if (v.type === "terms") return fetchTerms(v.terms, p);
    return fetchQuery(v.q, p);
  }
  async function load(v, p) { setLoading(true); loadingRef.current = true; const r = await fetchView(v, p); setItems(shuffle(r)); setLoading(false); loadingRef.current = false;
    if (!readyRef.current.settled) {
      readyRef.current.settled = true;
      if (!r.length) { readyRef.current.frac = 1; }
      else { const first = r.slice(0, 12); let done = 0; first.forEach(it => { const im = new Image(); const fin = () => { done++; readyRef.current.frac = done / first.length; }; im.onload = fin; im.onerror = fin; im.src = it.img; }); }
    }
  }
  useEffect(() => { load(view, 0); }, []);
  useEffect(() => { const t = setInterval(() => setTryIdx(i => i + 1), 3500); return () => clearInterval(t); }, []);
  useEffect(() => { const h = () => { setScrolled(window.scrollY > 400); setDeep(window.scrollY > window.innerHeight * 3); }; h(); window.addEventListener("scroll", h, { passive:true }); return () => window.removeEventListener("scroll", h); }, []);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    let raf = 0, running = false;
    let driftCur = 0;
    const cur = { tx: -999, ty: -999, x: -999, y: -999, sc: 0.6, op: 0, show: 0 };
    const wake = () => { if (!running && !document.hidden) { running = true; raf = requestAnimationFrame(loop); } };
    const onMove = e => {
      pointerRef.current = { x: e.clientX, y: e.clientY, inField: !!(e.target && e.target.closest && e.target.closest(".field")) };
      if (fine) {
        cur.tx = e.clientX; cur.ty = e.clientY;
        const ae = document.activeElement;
        const holder = (!(ae && ae.tagName === "INPUT") && e.target && e.target.closest) ? e.target.closest("[data-cursor]") : null;
        cur.show = holder ? 1 : 0;
        const v = holder ? holder.getAttribute("data-cursor") : null;
        setCursorLabel(prev => prev === v ? prev : v);
      }
      wake();
    };
    const onWake = () => wake();
    const onVis = () => { if (document.hidden) { running = false; cancelAnimationFrame(raf); } else wake(); };
    function loop() {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      let cursorActive = false;
      if (fine && cursorRef.current) {
        cur.x += (cur.tx - cur.x) * 0.16; cur.y += (cur.ty - cur.y) * 0.16;
        cur.sc += ((cur.show ? 1 : 0.6) - cur.sc) * 0.2; cur.op += (cur.show - cur.op) * 0.2;
        cursorRef.current.style.transform = `translate(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px) translate(-50%, -150%) scale(${cur.sc.toFixed(3)})`;
        cursorRef.current.style.opacity = cur.op.toFixed(3);
        cursorActive = cur.show === 1 || cur.op > 0.02;
      }
      if (document.hidden || introRef.current !== "done" || openRef.current || !fieldRef.current) {
        if (!cursorActive) { running = false; cancelAnimationFrame(raf); }
        return;
      }
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const fr = fieldRef.current.getBoundingClientRect();
      const t = performance.now() / 1000;
      const ptr = pointerRef.current;
      let anyVisible = false, settling = false, anyHot = false;
      fieldRef.current.querySelectorAll(".tile").forEach(el => {
        if (el.classList.contains("introcard")) return;
        const y = parseFloat(el.dataset.py || "0"), h = parseFloat(el.dataset.ph || "0"), x = parseFloat(el.dataset.px || "0"), w = parseFloat(el.dataset.pw || "0");
        const top = fr.top + y, left = fr.left + x;
        let st = magRef.current.get(el);
        if (top + h < -220 || top > vh + 220) { if (el.style.transform) el.style.transform = ""; if (st) { st.x = 0; st.y = 0; st.s = 1; st.p = 0; } return; }
        anyVisible = true;
        if (!st) { st = { x: 0, y: 0, s: 1, p: 0 }; magRef.current.set(el, st); }
        const d = parseFloat(el.dataset.depth || "1");
        const target = (top + h / 2 - vh / 2) * (d - 1) * 0.6;
        if (Math.abs(target - st.p) > 0.05) settling = true;
        st.p += (target - st.p) * 0.075;
        const seed = parseInt(el.dataset.seed || "0", 10);
        const amp = 2 + (seed % 10) / 10, per = 7 + (seed % 30) / 10, ph = (seed * 97 % 628) / 100;
        const bob = Math.sin(t * 6.2832 / per + ph) * amp;
        let mx = 0, my = 0, ms = 1;
        if (fine && ptr.inField) {
          const cx = left + w / 2, cy = top + st.p + h / 2;
          const dx = cx - ptr.x, dy = cy - ptr.y;
          const dist = Math.hypot(dx, dy);
          let tx = 0, ty = 0, ts = 1;
          if (ptr.x >= left && ptr.x <= left + w && ptr.y >= top + st.p && ptr.y <= top + st.p + h) { ts = 1.04; anyHot = true; if (hotRef.current !== el) { if (hotRef.current) hotRef.current.classList.remove("hot"); hotRef.current = el; el.classList.add("hot"); } }
          else if (dist < 200 && dist > 1) { const push = (1 - dist / 200) * 7; tx = dx / dist * push; ty = dy / dist * push; }
          st.x += (tx - st.x) * 0.18; st.y += (ty - st.y) * 0.18; st.s += (ts - st.s) * 0.18;
          mx = st.x; my = st.y; ms = st.s;
        }
        el.style.transform = `translate3d(${mx.toFixed(1)}px, ${(st.p + bob + my).toFixed(1)}px, 0) scale(${ms.toFixed(3)})`;
      });
      if (hotRef.current && (!anyHot || !ptr.inField)) { hotRef.current.classList.remove("hot"); hotRef.current = null; }
      if (bigmarkRef.current) { const dtg = Math.min(sy * 0.05, 54); driftCur += (dtg - driftCur) * 0.075; bigmarkRef.current.style.transform = `translate(-50%, calc(-50% - ${driftCur.toFixed(1)}px))`; }
      if (!anyVisible && !settling && !ptr.inField && !cursorActive) { running = false; cancelAnimationFrame(raf); }
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onWake, { passive: true });
    window.addEventListener("resize", onWake);
    document.addEventListener("visibilitychange", onVis);
    wake();
    return () => { running = false; cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); window.removeEventListener("scroll", onWake); window.removeEventListener("resize", onWake); document.removeEventListener("visibilitychange", onVis); };
  }, [items]);
  useEffect(() => { try { localStorage.setItem("saa-board", JSON.stringify(board)); } catch {} }, [board]);
  useEffect(() => {
    if (prevBoardRef.current === null) { prevBoardRef.current = board.length; return; }
    if (prevBoardRef.current !== board.length) { prevBoardRef.current = board.length; setPulse(true); const t = setTimeout(() => setPulse(false), 950); return () => clearTimeout(t); }
  }, [board]);
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      if (document.activeElement === inputRef.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setSuggOut(true);
      setTimeout(() => { setSugg(shuffle(PHRASES).slice(0, 2)); setSuggOut(false); }, 260);
    }, 12000);
    return () => clearInterval(t);
  }, []);

  const later = (fn, ms) => { const t = setTimeout(fn, ms); timersRef.current.push(t); return t; };
  const finishIntro = played => {
    timersRef.current.forEach(clearTimeout); timersRef.current = [];
    try { sessionStorage.setItem("maa-intro", "1"); } catch {}
    setIntro("done");
    setWordIn(true);
    if (played) { setJustIn(true); setTimeout(() => setJustIn(false), 750); }
  };
  useEffect(() => {
    let play = true;
    try { if (sessionStorage.getItem("maa-intro")) play = false; } catch {}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) play = false;
    if (!play) { setIntro("done"); setWordIn(true); return; }
    setIntro("count");
    const fs = setTimeout(() => { if (introRef.current !== "done") finishIntro(false); }, 6000);
    return () => clearTimeout(fs);
  }, []);
  useEffect(() => {
    if (intro === "done" || intro === "boot") return;
    document.body.style.overflow = "hidden";
    const key = () => finishIntro(false);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [intro]);
  useEffect(() => {
    if (intro !== "count") return;
    const t0 = Date.now();
    const iv = setInterval(() => {
      const el = Date.now() - t0;
      const r = readyRef.current;
      const frac = el > 2600 ? 1 : r.frac;
      let target = r.settled ? Math.round(60 + 40 * frac) : 90;
      if (!(r.settled && frac >= 1 && el >= 900)) target = Math.min(target, 96);
      setPct(p => {
        if (p >= target) return p;
        return Math.min(target, p + Math.floor(2 + Math.random() * 9));
      });
    }, 90);
    return () => clearInterval(iv);
  }, [intro]);
  useEffect(() => {
    if (intro !== "count" || pct < 100) return;
    later(() => setIntro("fade"), 240);
    later(() => setIntro("globe"), 430);
    later(() => setIntro("zoom"), 920);
  }, [pct, intro]);
  useEffect(() => {
    if (intro !== "zoom") return;
    later(() => setWordOut(true), 1020);
    later(() => finishIntro(true), 1470);
  }, [intro]);

  const openSel = it => { setFlipped(false); setSel(it); requestAnimationFrame(() => requestAnimationFrame(() => setSelShow(true))); };
  const closeSel = () => { if (!sel) return; setSelShow(false); setTimeout(() => { setSel(null); setFlipped(false); }, 280); };
  const openBoard = () => { setBoardOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setBoardShow(true))); };
  const closeBoard = () => { if (!boardOpen) return; setBoardShow(false); setTimeout(() => setBoardOpen(false), 280); };
  const openBrowse = () => { setBrowseOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setBrowseShow(true))); };
  const closeBrowse = () => { if (!browseOpen) return; setBrowseShow(false); setTimeout(() => setBrowseOpen(false), 280); };
  const openSrc = () => { setSrcOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setSrcShow(true))); };
  const closeSrc = () => { if (!srcOpen) return; setSrcShow(false); setTimeout(() => setSrcOpen(false), 280); };
  const swapTo = (it, dir = 1) => { setTravel(dir < 0 ? "prev" : "next"); setTimeout(() => { setSel(it); setFlipped(false); setSwapN(n => n + 1); }, 110); setTimeout(() => setTravel(""), 300); };
  const navSel = dir => { if (!sel) return; const i = items.findIndex(x => x.id === sel.id); if (i < 0) return; const n = items[i + dir]; if (n) swapTo(n, dir); };
  const doFlip = () => { setFlipped(f => !f); setFlipGo(true); setTimeout(() => setFlipGo(false), 680); };
  const onTilt = e => {
    if (flipped || !ftiltRef.current) return;
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    const ry = Math.max(-5, Math.min(5, (px - 0.5) * 10));
    const rx = Math.max(-5, Math.min(5, (0.5 - py) * 10));
    ftiltRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    ftiltRef.current.style.setProperty("--specX", (px * 100).toFixed(1) + "%");
    ftiltRef.current.style.setProperty("--specY", (py * 100).toFixed(1) + "%");
    ftiltRef.current.classList.add("tilting");
  };
  const onTiltLeave = () => { if (!ftiltRef.current) return; ftiltRef.current.style.transform = ""; ftiltRef.current.classList.remove("tilting"); };
  useEffect(() => { const h = e => { if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); inputRef.current && inputRef.current.focus(); } if (e.key === "Escape") { closeSel(); closeBoard(); closeBrowse(); closeSrc(); } if (sel && document.activeElement.tagName !== "INPUT") { if (e.key === "ArrowRight") navSel(1); if (e.key === "ArrowLeft") navSel(-1); if (e.key === "f" || e.key === "F") doFlip(); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [sel, boardOpen, browseOpen, srcOpen, items, flipped]);
  const saved = id => board.some(b => b.id === id);
  const toggle = (it, e) => { const was = saved(it.id); setBoard(b => was ? b.filter(x => x.id !== it.id) : [...b, it]); if (!was) { setFlashId(it.id); setTimeout(() => setFlashId(f => f === it.id ? null : f), 950); if (e && e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); setBurst({ x: r.left + r.width / 2, y: r.top + r.height / 2, id: Date.now() }); setTimeout(() => setBurst(null), 540); } } };
  const go = v => { setView(v); viewRef.current = v; setLayoutSeed(Math.floor(Math.random() * 1000000)); setPage(0); load(v, 0); window.scrollTo(0, 0); };
  const search = () => { const q = query.trim(); go(q ? { type:"query", q } : { type:"featured" }); };
  const browseTo = terms => { closeBrowse(); go({ type:"terms", terms }); };
  const more = async () => { if (loadingRef.current) return; const p = page + 1; setPage(p); setLoading(true); loadingRef.current = true; const r = await fetchView(viewRef.current, p); setItems(prev => dedupe([...prev, ...shuffle(r)])); setLoading(false); loadingRef.current = false; };
  moreRef.current = more;
  useEffect(() => {
    const el = sentinelRef.current; if (!el) return;
    const io = new IntersectionObserver(en => { if (en[0].isIntersecting) moreRef.current && moreRef.current(); }, { rootMargin: "900px" });
    io.observe(el);
    return () => io.disconnect();
  }, [items, loading]);

  useEffect(() => {
    const el = fieldRef.current; if (!el) return;
    const upd = () => setDims({ w: el.clientWidth, h: window.innerHeight });
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const density = view.type === "featured" ? 1 : 0.85;
  const placements = useMemo(() => {
    if (!dims.w || items.length === 0) return null;
    const W = dims.w, per = 24, out = [];
    const cardW = Math.min(320, W * 0.9);
    const cardCols = Math.max(2, Math.ceil(cardW / (W / 12)));
    const cardH = W < 760 ? 480 : 445;
    let base = 0;
    for (let b = 0; b * per < items.length; b++) {
      const n = Math.min(per, items.length - b * per);
      const res = placeBatch(n, layoutSeed + b * 1013, W, { first: b === 0, density, vh: dims.h || 900, cardCols, cardH });
      res.slots.forEach((s, i) => { out[b * per + i] = { x: s.x, y: s.y + base, w: s.w, h: s.h, asp: s.asp, depth: s.depth }; });
      base += res.height + Math.round(80 * density);
    }
    return { slots: out, totalH: base, card: { x: 6, y: 116, w: cardW } };
  }, [items, dims, layoutSeed, density]);

  const onHandleStart = e => { dragRef.current = { y: e.touches[0].clientY, dy: 0 }; };
  const onHandleMove = e => { if (!dragRef.current || !sheetRef.current) return; const dy = Math.max(0, e.touches[0].clientY - dragRef.current.y); dragRef.current.dy = dy; sheetRef.current.style.transition = "none"; sheetRef.current.style.transform = `translateY(${dy}px)`; };
  const onHandleEnd = () => { if (!dragRef.current || !sheetRef.current) return; const dy = dragRef.current.dy; sheetRef.current.style.transition = ""; sheetRef.current.style.transform = ""; dragRef.current = null; if (dy > 96) closeSel(); };

  const rwrapCls = "rwrap" + (intro === "fade" || intro === "globe" ? " globe" : intro === "zoom" ? " zoom" : "");
  return (<>
    <div className={"floatui" + (scrolled ? " scrolled" : "") + (justIn ? " just" : "")}>
      <nav className="fpill navpill" aria-label="Archive">
        <span className={"mark" + (pulse ? " pulse" : "")}>{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>
        <button onClick={() => { setQuery(""); go({ type:"featured" }); }}>Explore</button>
        <button onClick={openBrowse}>Browse</button>
        <button onClick={openBoard}>Boards</button>
      </nav>
      <div className="centre">
        <form className="fpill searchpill" onSubmit={e => { e.preventDefault(); search(); }}>
          <span className="chip"><span className="mark small">{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>Mughal Art Archive</span>
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} placeholder={`Try '${PHRASES[tryIdx % PHRASES.length][0]}'`} aria-label="Search the archive"/>
        </form>
        <div className={"suggest" + (suggOut ? " out" : "") + ((typing || query) ? " hide" : "")}>
          {sugg.map(([label, q], i) => <button key={label} className="fpill suggpill" onClick={() => { setQuery(label); go({ type:"query", q }); }}>{items[i * 7] && <img src={items[i * 7].img} alt=""/>}{label}</button>)}
        </div>
      </div>
      <button className={"fpill boardpill" + (pulse ? " pop" : "")} onClick={openBoard}>+ Board <b>{board.length}</b></button>
    </div>

    <div ref={bigmarkRef} className={"bigmark" + (wordIn ? " in" : "") + (intro !== "done" || view.type === "query" || deep ? " hide" : "") + (browseOpen || boardOpen || sel ? " dim" : "")} aria-hidden="true"><span className="bigmark-main">{"Mughal".split("").map((ch, i) => <span className="blw" key={i}><span className="bl" style={{ transitionDelay: (i * 60) + "ms" }}>{ch}</span></span>)}</span><span className="bigmark-sub">Art Archive</span></div>

    {browseOpen && (<div className={"browse" + (browseShow ? " show" : "")} role="dialog" aria-label="Browse categories">
      <div className="browsehead"><strong>Browse</strong><span className="spacer"/><button className="closebtn" onClick={closeBrowse}>Close</button></div>
      {BROWSE.map((gr, gi) => (<div key={gr.g} className="bgroup" style={{"--gi": gi}}>
        <h3>{gr.g}</h3>
        <div className="bpills">{gr.items.map(([label, terms]) => <button key={label} onClick={() => browseTo(terms)}>{label}</button>)}</div>
      </div>))}
    </div>)}

    <div className={rwrapCls}>
    <main className="river">
      {loading && items.length === 0 && <p className="note">Loading works from the Met, the V&A, the Art Institute of Chicago, the Cleveland Museum of Art, Wikimedia Commons and Openverse…</p>}
      {!loading && items.length === 0 && (<div className="empty"><p>Nothing came back for that search. Try one of these:</p>{PHRASES.slice(0,3).map(([label, q]) => <button key={label} onClick={() => { setQuery(label); go({ type:"query", q }); }}>{label}</button>)}</div>)}
      <div className="field" ref={fieldRef} style={placements ? { height: placements.totalH } : undefined}>
        {placements && items.length > 0 && (<div className="tile introcard" style={{ left: placements.card.x, top: placements.card.y, width: placements.card.w }}><strong>Miniature Worlds</strong><p>Small paintings, vast universes, from the courts and monasteries of South Asia.</p><p>Mughal Art Archive is a search engine for open access art. Explore copyright free images from The Met, the V&A, and other sources, spanning every century.</p><p className="srcs">Live sources: The Met · V&A · Art Institute of Chicago · Cleveland Museum of Art · Wikimedia Commons · Openverse</p></div>)}
        {items.map((it, idx) => { const s = placements ? placements.slots[idx] : null; return (<div className="tile" key={it.id} data-depth={s ? s.depth : 1} data-cursor="View" data-seed={idx} data-px={s ? s.x : 0} data-py={s ? s.y : 0} data-pw={s ? s.w : 0} data-ph={s ? s.h : 0} style={s ? { left: s.x, top: s.y, width: s.w, aspectRatio: String(s.asp) } : { display: "none" }}>
          <button className="tbtn" onClick={() => openSel(it)} aria-label={displayTitle(it)}><img src={it.img} alt={displayTitle(it)} loading="lazy" onLoad={e => e.currentTarget.classList.add("ld")} onError={e => e.currentTarget.classList.add("ld")}/></button>
        </div>); })}
      </div>
      {items.length > 0 && <><p className="count">{items.length} works shown{loading ? " · loading more…" : ""}</p><div ref={sentinelRef} className="sentinel"/></>}
    </main>
    </div>

    <button className={"fpill srcbtn" + (justIn ? " just" : "")} onClick={openSrc}>Sources</button>

    {sel && (<div className={"overlay flipover" + (selShow ? " show" : "")} onClick={closeSel}><div className={"fscene" + (flipGo ? " flipping" : "")} onClick={e => e.stopPropagation()}>
      <div className="fwrap" ref={sheetRef}>
        <div className={"ftravel" + (travel ? " travel-" + travel : "") + (flipGo ? " pulsing" : "")}><div className="fshadow"/>
        <div className="ftilt" ref={ftiltRef} onPointerMove={onTilt} onPointerLeave={onTiltLeave}>
        <div className={"fcard" + (flipped ? " flipped" : "")} onClick={e => { if (e.target.closest("button, a")) return; doFlip(); }}>
          <div className="fface ffront" data-cursor="Flip" onTouchStart={onHandleStart} onTouchMove={onHandleMove} onTouchEnd={onHandleEnd}>
            <div className="fimgwrap" key={"f" + swapN}><img className="big" src={sel.full} alt={displayTitle(sel)} onLoad={e => e.currentTarget.classList.add("ld")} onError={e => e.currentTarget.classList.add("ld")}/></div>
            <div className="spec"/>
          </div>
          <div className="fface fback" data-cursor="Back">
            <div className="bcontent" key={"b" + swapN}>
              <div className="bhead"><img className="bthumb" src={sel.img} alt=""/><div className="btitle"><h2 className="serif">{displayTitle(sel)}</h2><p className="sub">{sel.museum} · {sel.licence}</p></div></div>
              <dl className="meta">
                {sel.maker && <div><dt>Maker</dt><dd>{sel.maker}</dd></div>}
                {sel.date && <div><dt>Date</dt><dd>{sel.date}</dd></div>}
                {sel.place && <div><dt>Place</dt><dd>{sel.place}</dd></div>}
                {sel.medium && <div><dt>Medium</dt><dd>{sel.medium}</dd></div>}
                <div><dt>Museum</dt><dd>{sel.museum}</dd></div>
                {sel.acc && <div><dt>Accession number</dt><dd>{sel.acc}</dd></div>}
                <div><dt>Licence</dt><dd>{sel.licence}</dd></div>
                {sel.credit && <div><dt>Credit line</dt><dd>{sel.credit}</dd></div>}
              </dl>
              <p className="srcnote">This work comes from {sel.museum}, fetched live from its open collection and never rehosted here.</p>
              <div className="actions">
                <button onClick={e => toggle(sel, e)}>{saved(sel.id) ? "Saved" : "Save to board"}</button>
                {sel.pd && <a className="ghost" href={sel.full} target="_blank" rel="noreferrer" download>Download</a>}
                <a className="ghost" href={sel.url} target="_blank" rel="noreferrer">View at {sel.museum}</a>
              </div>
              <h2 className="sec">More like this</h2>
              <div className="mlt">{items.filter(x => x.id !== sel.id).slice(0,6).map(it => <button key={it.id} onClick={() => swapTo(it)} aria-label={displayTitle(it)}><img src={it.img} alt="" loading="lazy" onLoad={e => e.currentTarget.classList.add("ld")} onError={e => e.currentTarget.classList.add("ld")}/></button>)}</div>
            </div>
          </div>
        </div>
        </div>
        </div>
        {items.findIndex(x => x.id === sel.id) > 0 && <button className="fnav prev" onClick={() => navSel(-1)} aria-label="Previous work">‹</button>}
        {items.findIndex(x => x.id === sel.id) >= 0 && items.findIndex(x => x.id === sel.id) < items.length - 1 && <button className="fnav next" onClick={() => navSel(1)} aria-label="Next work">›</button>}
        <button className="fclose" onClick={closeSel} aria-label="Close">×</button>
      </div>
      <button className="fhint" onClick={doFlip}>{flipped ? "Flip back to the painting" : "Flip to learn more"}</button>
    </div></div>)}

    {boardOpen && (<><div className={"overlay flat" + (boardShow ? " show" : "")} onClick={closeBoard}/><aside className={"panel" + (boardShow ? " show" : "")}>
      <div className="row1"><strong>Your board</strong><span className="spacer"/><button className="closebtn" onClick={closeBoard}>Close</button></div>
      {board.length === 0 && <p className="sub" style={{marginTop:16}}>Nothing saved yet. Open a work and save it to start a board.</p>}
      {board.map(it => (<div className="item" key={it.id} onClick={() => { closeBoard(); openSel(it); }}><img src={it.img} alt=""/><span className="serif" style={{flex:1}}>{displayTitle(it)}<br/><small style={{color:"#9a9a9a"}}>{it.museum}</small></span><button onClick={e => { e.stopPropagation(); toggle(it); }}>Remove</button></div>))}
      {board.length > 0 && <button className="loadmore" onClick={() => setBoard([])}>Clear all</button>}
    </aside></>)}

    {srcOpen && (<div className={"overlay" + (srcShow ? " show" : "")} onClick={closeSrc}><div className="srcmodal" onClick={e => e.stopPropagation()}>
      <div className="row1"><strong>Sources and licences</strong><span className="spacer"/><button className="closebtn" onClick={closeSrc}>Close</button></div>
      <p>Every image on this page is fetched live from an open collection and is never rehosted here. Sources: The Met, the V&A, the Art Institute of Chicago, the Cleveland Museum of Art, Wikimedia Commons and Openverse. Works from The Met, the Art Institute of Chicago and the Cleveland Museum of Art are CC0 and in the public domain, free for any use without permission. Wikimedia Commons and Openverse works are public domain, CC0 or CC BY, and each work carries its own licence label. Works from the V&A are shown with their museum as the source, and rights vary by object, so check the licence on the source page before reuse. Each work shows its source and licence, and a download is offered only when the work is in the public domain or CC0.</p>
      <p>The archive spans every century, from miniature painting and sculpture to photography taken this year. This project is open source under the MIT licence. Code contributions and new museum adapters are welcome.</p>
    </div></div>)}

    <div ref={cursorRef} className="cursorlabel" aria-hidden="true">{cursorLabel || "View"}</div>
    {burst && (<div className="burst" key={burst.id} style={{ left: burst.x, top: burst.y }}>{Array.from({ length: 6 }).map((_, i) => { const a = i * Math.PI / 3; return <span key={i} style={{ "--dx": (Math.cos(a) * 24).toFixed(1) + "px", "--dy": (Math.sin(a) * 24).toFixed(1) + "px" }} />; })}</div>)}

    {intro === "boot" && <div className="introboot"/>}
    {(intro === "count" || intro === "fade") && (<div className={"introcount" + (intro === "fade" ? " out" : "")} onClick={() => finishIntro(false)}><span>{pct}%</span></div>)}
    {(intro === "fade" || intro === "globe" || intro === "zoom") && (<>
      <div className={"hole" + (intro === "zoom" ? " zoom" : "")}/>
      <div className="skiplayer" onClick={() => finishIntro(false)}/>
      <div className={"wordmark" + (wordOut ? " out" : "")}><span className="mark">{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>Mughal Art Archive</div>
    </>)}
  </>);
}
