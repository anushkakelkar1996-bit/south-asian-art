"use client";
import { useEffect, useRef, useState } from "react";

const FEATQ = ["Indian miniature painting","Mughal miniature painting","Rajput miniature painting","Pahari miniature painting","Ragamala painting India","illustrated manuscript India","Jain manuscript painting India","Deccan miniature painting","Company school painting India","Buddhist manuscript painting Nepal"];
const WIDEQ = ["India sculpture","India photograph","sari textile India","India architecture","Dhaka photograph","Sri Lanka art","India poster","Bombay portrait"];
const PHRASES = ["Dhaka street photography","Saris in motion India","Bollywood poster colour","Monsoon architecture India","Indigo textiles India","Studio portraits of Bombay","Peacocks in miniature India","Elephants at court India","Delhi bazaar at night","Letters in gold leaf India"];
const BROWSE = [
  { g:"Start here", items:[
    ["Miniature Worlds",["Indian miniature painting","Mughal miniature painting","Rajput miniature painting","Ragamala painting India"]],
    ["The wide archive",["India sculpture","India photograph","sari textile India","India architecture","Dhaka photograph","Sri Lanka art"]]
  ]},
  { g:"Motifs", items:[
    ["Hands and gestures",["mudra hand gesture India","hands miniature painting India"]],
    ["Eyes",["eye India painting","eyes goddess India art"]],
    ["Serpents",["serpent naga India","snake India art"]],
    ["Lotus and flowers",["lotus India art","flower painting India"]],
    ["Peacocks",["peacock India","peacock miniature painting India","peacock textile India"]],
    ["Wheels and suns",["sun wheel India art","chakra India sculpture"]],
    ["Knots and patterns",["geometric pattern India textile","knot pattern India"]]
  ]},
  { g:"Creatures", items:[
    ["Elephants",["elephant India painting","elephant sculpture India"]],
    ["Tigers and lions",["tiger India painting","lion India sculpture"]],
    ["Horses",["horse India painting","horse sculpture India"]],
    ["Birds",["bird India painting","birds miniature India"]],
    ["Fish",["fish India art","fish painting India"]],
    ["Mythical creatures",["mythical creature India","demon god India painting"]]
  ]},
  { g:"Materials", items:[
    ["Gold",["gold India jewellery","gold India art"]],
    ["Ivory and bone",["ivory India carving","bone India"]],
    ["Indigo",["indigo textile India","indigo dye India"]],
    ["Marble and stone",["marble India sculpture","stone carving India"]],
    ["Bronze",["bronze India sculpture","bronze deity India"]],
    ["Silk",["silk textile India","silk sari India"]],
    ["Paper",["paper manuscript India","paper painting India"]]
  ]},
  { g:"Colours and moods", items:[
    ["Deep blue",["blue India painting","blue pottery India"]],
    ["Red and gold",["red gold India textile","red miniature painting India"]],
    ["Night",["night India painting","night scene India photograph"]],
    ["Gardens",["garden India miniature painting","garden India art"]],
    ["Monsoon",["monsoon India painting","rain India photograph"]],
    ["Celebrations",["festival celebration India","wedding celebration India"]]
  ]},
  { g:"Forms", items:[
    ["Miniature worlds",["miniature painting India","miniature world India"]],
    ["Maps and diagrams",["map India","diagram India manuscript"]],
    ["Letters and scripts",["calligraphy India manuscript","script letters India"]],
    ["Jewellery",["jewellery India","gold jewelry India"]],
    ["Masks",["mask India","mask South Asia"]],
    ["Photographs of streets",["street photograph India","street scene India photograph"]]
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
const dedupe = arr => arr.filter((v,i) => arr.findIndex(x => (x.title.toLowerCase().trim() + "|" + x.img) === (v.title.toLowerCase().trim() + "|" + v.img)) === i);
const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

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
  const prevBoardRef = useRef(null);
  const inputRef = useRef(null);
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);
  const moreRef = useRef(null);
  const viewRef = useRef(view);
  const sheetRef = useRef(null);
  const dragRef = useRef(null);
  viewRef.current = view;

  async function fetchView(v, p) {
    if (v.type === "featured") return fetchFeatured(p);
    if (v.type === "terms") return fetchTerms(v.terms, p);
    return fetchQuery(v.q, p);
  }
  async function load(v, p) { setLoading(true); loadingRef.current = true; const r = await fetchView(v, p); setItems(shuffle(r)); setLoading(false); loadingRef.current = false; }
  useEffect(() => { load(view, 0); }, []);
  useEffect(() => { const t = setInterval(() => setTryIdx(i => i + 1), 3500); return () => clearInterval(t); }, []);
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

  const openSel = it => { setSel(it); requestAnimationFrame(() => requestAnimationFrame(() => setSelShow(true))); };
  const closeSel = () => { if (!sel) return; setSelShow(false); setTimeout(() => setSel(null), 280); };
  const openBoard = () => { setBoardOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setBoardShow(true))); };
  const closeBoard = () => { if (!boardOpen) return; setBoardShow(false); setTimeout(() => setBoardOpen(false), 280); };
  const openBrowse = () => { setBrowseOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setBrowseShow(true))); };
  const closeBrowse = () => { if (!browseOpen) return; setBrowseShow(false); setTimeout(() => setBrowseOpen(false), 280); };
  const openSrc = () => { setSrcOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setSrcShow(true))); };
  const closeSrc = () => { if (!srcOpen) return; setSrcShow(false); setTimeout(() => setSrcOpen(false), 280); };
  useEffect(() => { const h = e => { if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); inputRef.current && inputRef.current.focus(); } if (e.key === "Escape") { closeSel(); closeBoard(); closeBrowse(); closeSrc(); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [sel, boardOpen, browseOpen, srcOpen]);
  const saved = id => board.some(b => b.id === id);
  const toggle = it => setBoard(b => saved(it.id) ? b.filter(x => x.id !== it.id) : [...b, it]);
  const go = v => { setView(v); viewRef.current = v; setPage(0); load(v, 0); window.scrollTo(0, 0); };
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

  const onHandleStart = e => { dragRef.current = { y: e.touches[0].clientY, dy: 0 }; };
  const onHandleMove = e => { if (!dragRef.current || !sheetRef.current) return; const dy = Math.max(0, e.touches[0].clientY - dragRef.current.y); dragRef.current.dy = dy; sheetRef.current.style.transition = "none"; sheetRef.current.style.transform = `translateY(${dy}px)`; };
  const onHandleEnd = () => { if (!dragRef.current || !sheetRef.current) return; const dy = dragRef.current.dy; sheetRef.current.style.transition = ""; sheetRef.current.style.transform = ""; dragRef.current = null; if (dy > 96) closeSel(); };

  return (<>
    <div className="floatui">
      <nav className="fpill navpill" aria-label="Archive">
        <span className={"mark" + (pulse ? " pulse" : "")}>{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>
        <button onClick={() => { setQuery(""); go({ type:"featured" }); }}>Explore</button>
        <button onClick={openBrowse}>Browse</button>
        <button onClick={openBoard}>Boards</button>
      </nav>
      <div className="centre">
        <form className="fpill searchpill" onSubmit={e => { e.preventDefault(); search(); }}>
          <span className="chip"><span className="mark small">{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>South Asian Archive</span>
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder={`Try '${PHRASES[tryIdx % PHRASES.length]}'`} aria-label="Search the archive"/>
        </form>
        <div className={"suggest" + (suggOut ? " out" : "")}>
          {sugg.map((t,i) => <button key={t} className="fpill suggpill" onClick={() => { setQuery(t); go({ type:"query", q:t }); }}>{items[i * 7] && <img src={items[i * 7].img} alt=""/>}{t}</button>)}
        </div>
      </div>
      <button className="fpill boardpill" onClick={openBoard}>+ Board <b>{board.length}</b></button>
    </div>

    {browseOpen && (<div className={"browse" + (browseShow ? " show" : "")} role="dialog" aria-label="Browse categories">
      <div className="browsehead"><strong>Browse</strong><span className="spacer"/><button className="closebtn" onClick={closeBrowse}>Close</button></div>
      {BROWSE.map(gr => (<div key={gr.g} className="bgroup">
        <h3>{gr.g}</h3>
        <div className="bpills">{gr.items.map(([label, terms]) => <button key={label} onClick={() => browseTo(terms)}>{label}</button>)}</div>
      </div>))}
    </div>)}

    <main className="river">
      {loading && items.length === 0 && <p className="note">Loading works from the Met, the V&A, the Art Institute of Chicago, the Cleveland Museum of Art, Wikimedia Commons and Openverse…</p>}
      {!loading && items.length === 0 && (<div className="empty"><p>Nothing came back for that search. Try one of these:</p>{PHRASES.slice(0,3).map(t => <button key={t} onClick={() => { setQuery(t); go({ type:"query", q:t }); }}>{t}</button>)}</div>)}
      <div className="grid">
        {items.length > 0 && (<div className="introcard"><strong>Miniature Worlds</strong><p>Small paintings, vast universes, from the courts and monasteries of South Asia.</p><p>South Asian Archive is a search engine for open access art. Explore copyright free images from The Met, the V&A, and other sources, spanning every century.</p><p className="srcs">Live sources: The Met · V&A · Art Institute of Chicago · Cleveland Museum of Art · Wikimedia Commons · Openverse</p></div>)}
        {items.map(it => (<div className="card" key={it.id}>
          <button className="imgbtn" onClick={() => openSel(it)} aria-label={it.title}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy" onLoad={e => e.currentTarget.classList.add("ld")} onError={e => e.currentTarget.classList.add("ld")}/></span></button>
          <span className="ctl">
            <button onClick={() => toggle(it)}>{saved(it.id) ? "Saved" : "Save"}</button>
            <button onClick={() => openSel(it)}>Open</button>
            {it.pd && <a href={it.full} target="_blank" rel="noreferrer" download>Download</a>}
          </span>
        </div>))}
      </div>
      {items.length > 0 && <><p className="count">{items.length} works shown{loading ? " · loading more…" : ""}</p><div ref={sentinelRef} className="sentinel"/></>}
    </main>

    <button className="fpill srcbtn" onClick={openSrc}>Sources</button>

    {sel && (<div className={"overlay" + (selShow ? " show" : "")} onClick={closeSel}><div className="sheet" ref={sheetRef} onClick={e => e.stopPropagation()}>
      <div className="handle" onTouchStart={onHandleStart} onTouchMove={onHandleMove} onTouchEnd={onHandleEnd}><span/></div>
      <img key={sel.id} className="big" src={sel.full} alt={sel.title} onLoad={e => e.currentTarget.classList.add("ld")} onError={e => e.currentTarget.classList.add("ld")}/>
      <h2>{sel.title}</h2><p className="sub">{sel.museum} · {sel.licence}</p>
      <dl className="meta">
        {sel.maker && <div><dt>Maker</dt><dd>{sel.maker}</dd></div>}
        {sel.date && <div><dt>Date</dt><dd>{sel.date}</dd></div>}
        {sel.place && <div><dt>Place</dt><dd>{sel.place}</dd></div>}
        {sel.medium && <div><dt>Medium</dt><dd>{sel.medium}</dd></div>}
        {sel.credit && <div><dt>Credit line</dt><dd>{sel.credit}</dd></div>}
        {sel.acc && <div><dt>Accession number</dt><dd>{sel.acc}</dd></div>}
      </dl>
      <div className="actions">
        <button onClick={() => toggle(sel)}>{saved(sel.id) ? "Saved to board" : "Save to board"}</button>
        <a className="ghost" href={sel.url} target="_blank" rel="noreferrer">View at {sel.museum}</a>
        {sel.pd && <a className="ghost" href={sel.full} target="_blank" rel="noreferrer" download>Download original</a>}
      </div>
      <h2 className="sec">More like this</h2>
      <div className="trend">{items.filter(x => x.id !== sel.id).slice(0,5).map(it => <button key={it.id} onClick={() => openSel(it)}><img src={it.img} alt="" onLoad={e => e.currentTarget.classList.add("ld")} onError={e => e.currentTarget.classList.add("ld")}/>{it.title.slice(0,28)}</button>)}</div>
    </div></div>)}

    {boardOpen && (<><div className={"overlay flat" + (boardShow ? " show" : "")} onClick={closeBoard}/><aside className={"panel" + (boardShow ? " show" : "")}>
      <div className="row1"><strong>Your board</strong><span className="spacer"/><button className="closebtn" onClick={closeBoard}>Close</button></div>
      {board.length === 0 && <p className="sub" style={{marginTop:16}}>Nothing saved yet. Open a work and save it to start a board.</p>}
      {board.map(it => (<div className="item" key={it.id}><img src={it.img} alt=""/><span style={{flex:1}}>{it.title}<br/><small style={{color:"#9a9a9a"}}>{it.museum}</small></span><button onClick={() => toggle(it)}>Remove</button></div>))}
      {board.length > 0 && <button className="loadmore" onClick={() => setBoard([])}>Clear all</button>}
    </aside></>)}

    {srcOpen && (<div className={"overlay" + (srcShow ? " show" : "")} onClick={closeSrc}><div className="sheet srcsheet" onClick={e => e.stopPropagation()}>
      <div className="row1"><strong>Sources and licences</strong><span className="spacer"/><button className="closebtn" onClick={closeSrc}>Close</button></div>
      <p>Every image on this page is fetched live from an open collection and is never rehosted here. Sources: The Met, the V&A, the Art Institute of Chicago, the Cleveland Museum of Art, Wikimedia Commons and Openverse. Works from The Met, the Art Institute of Chicago and the Cleveland Museum of Art are CC0 and in the public domain, free for any use without permission. Wikimedia Commons and Openverse works are public domain, CC0 or CC BY, and each work carries its own licence label. Works from the V&A are shown with their museum as the source, and rights vary by object, so check the licence on the source page before reuse. Each work shows its source and licence, and a download is offered only when the work is in the public domain or CC0.</p>
      <p>The archive spans every century, from miniature painting and sculpture to photography taken this year. This project is open source under the MIT licence. Code contributions and new museum adapters are welcome.</p>
    </div></div>)}
  </>);
}
