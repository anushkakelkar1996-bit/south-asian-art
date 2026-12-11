// Data layer: live museum fetchers, South Asia gate, browse categories.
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
  const scan = 24;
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
function displayTitle(it) {
  const t = (it.title || "").trim();
  if (t && !/^untitled$/i.test(t)) return t;
  const type = (it.medium || "").split(/[,;(]/)[0].trim();
  const parts = [type ? type.charAt(0).toUpperCase() + type.slice(1) : "Painting", it.place || "", it.date || ""].filter(Boolean);
  return parts.length > 1 ? parts.join(", ") : "Work, " + it.museum;
}

const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r([]), ms))]);
async function fetchQuery(q0, page) {
  const modern = false;
  const q = anchorQuery(q0);
  const [a,b,c,d,e,f] = await Promise.all([within(fetchVA(q, modern, page, 30), 6000), within(fetchCLE(q, modern, page, 40), 6000), within(fetchMet(q, modern, page, 20), 5000), within(fetchAIC(q, modern, page, 24), 6000), within(fetchCommons(q, modern, page, 20), 6000), within(fetchOpenverse(q, modern, page, 20), 6000)]);
  return dedupe(interleave([a,e,f,b,c,d])).filter(saGate).slice(0, 72);
}
async function fetchTerms(terms, page) {
  const lists = await Promise.all(terms.map(t => fetchQuery(t, page)));
  return dedupe(interleave(lists)).filter(saGate).slice(0, 72);
}
async function fetchFeatured(page) {
  const modern = false;
  const lists = await Promise.all(FEATQ.map(async (q0, qi) => { const q = anchorQuery(q0);
    // the first screen shouldn't wait on the slowest museum: late sources are skipped
    const [b, d, a, c, e, f] = await Promise.all([
      within(fetchVA(q, modern, page, 15), 4500),
      within(fetchCLE(q, modern, page, 24), 4500),
      within(fetchMet(q, modern, page, 8), 3500),
      within(fetchAIC(q, modern, page, 8), 4500),
      within(fetchCommons(q, modern, page, 10), 4500),
      within(fetchOpenverse(q, modern, page, 10), 4500)
    ]);
    return interleave([b, e, f, d, a, c]);
  }));
  return dedupe(interleave(lists)).filter(saGate).filter(featFilter).slice(0, 72);
}


export { FEATQ, PHRASES, BROWSE, fetchQuery, fetchTerms, fetchFeatured, dedupe, shuffle, displayTitle };

// "More like this": pick the most specific subject, then school, the work belongs to.
const SIMILAR = [
  [["ragamala","ragini","raga "],"Ragamala painting India","Ragamala"],
  [["radha"],"Radha Krishna painting India","Radha and Krishna"],
  [["krishna","gopi"],"Krishna miniature painting India","Krishna"],
  [["ramayana","rama ","sita","hanuman"],"Ramayana miniature painting India","Ramayana"],
  [["mahabharata","arjuna","pandava"],"Mahabharata miniature painting India","Mahabharata"],
  [["shiva","parvati","ganesh","devi","durga"],"Hindu gods miniature painting India","Gods and goddesses"],
  [["tuti","hamza","shahnama","khamsa"],"illustrated manuscript Mughal","Illustrated manuscripts"],
  [["elephant"],"elephant miniature painting India","Elephants"],
  [["horse","equestrian","rider"],"equestrian portrait miniature India","Horses and riders"],
  [["hunt","falcon","tiger","lion"],"hunting scene miniature painting India","The hunt"],
  [["bird","parrot","peacock","crane","falcon"],"bird painting India Mughal","Birds"],
  [["flower","lotus","iris","plant","garden"],"flower painting Mughal","Flowers and gardens"],
  [["calligraph","quran","verse"],"calligraphy India manuscript","Calligraphy"],
  [["jahangir","akbar","shah jahan","aurangzeb","emperor","darbar","durbar"],"Mughal emperor court painting","The Mughal court"],
  [["portrait","prince","princess","lady","noble","maharaja","raja","nawab"],"portrait miniature painting India","Portraits"],
  [["lovers","love"],"lovers miniature painting India","Lovers"],
  [["jain","kalpasutra","jina","tirthankara"],"Jain manuscript painting India","Jain manuscripts"],
  [["buddh","bodhisattva","tara","prajnaparamita"],"Buddhist manuscript painting Nepal","Buddhist manuscripts"],
  [["pahari","kangra","basohli","guler","chamba","mandi"],"Pahari miniature painting","Pahari painting"],
  [["rajasthan","rajput","mewar","bundi","kota","kishangarh","jaipur","bikaner","marwar","jodhpur","udaipur"],"Rajput miniature painting","Rajput painting"],
  [["deccan","golconda","bijapur","hyderabad","ahmadnagar"],"Deccan miniature painting","Deccan painting"],
  [["company","patna","murshidabad","lucknow"],"Company school painting India","Company school"],
  [["mughal"],"Mughal miniature painting","Mughal painting"],
];
function similarQuery(it) {
  const hay = " " + [it.title, it.place, it.medium, it.maker].join(" ").toLowerCase() + " ";
  for (const [keys, q, label] of SIMILAR) if (keys.some(k => hay.includes(k))) return { q, label };
  const words = String(it.title || "").replace(/[^a-z\s]/gi, " ").split(/\s+/).filter(w => w.length > 4).slice(0, 2).join(" ");
  return words ? { q: words + " India painting", label: words } : { q: "Indian miniature painting", label: "Miniatures" };
}
export { similarQuery };
