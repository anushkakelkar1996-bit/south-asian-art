"use client";
import { useEffect, useRef, useState } from "react";

const CATS = ["Featured","Photography","Fashion","Interiors","Graphic Design","Art","Branding","Typography","Architecture","Textiles","Posters","Painting","Portraits","Cinema","Film","Motion","Technology","Nature","Design","Weddings","Interfaces"];
const Q = { Featured:"South Asian contemporary art photography design", Photography:"South Asia photography", Fashion:"South Asia fashion dress", Interiors:"South Asia interior furniture design", "Graphic Design":"South Asia graphic design poster", Art:"South Asia modern art painting", Branding:"South Asia packaging brand design", Typography:"South Asia lettering typography print", Architecture:"South Asia architecture building", Textiles:"South Asia textile sari fabric", Posters:"India poster film advertising", Painting:"South Asia modern painting", Portraits:"South Asia portrait photography", Cinema:"India cinema film still", Film:"India film poster photograph", Motion:"South Asia design object", Technology:"India design technology object", Nature:"South Asia landscape nature photography", Design:"South Asia design object", Weddings:"South Asia wedding dress jewellery", Interfaces:"India design device object" };
const FEATQ = ["India miniature painting","India sculpture","India photograph","India poster","sari textile","India painting","Dhaka photograph","Pakistan art","India architecture","India manuscript","Bombay portrait","Sri Lanka art"];
const TREND = ["Dhaka street photography","Saris in motion","Bollywood poster colour","Monsoon architecture","Indigo textiles","Studio portraits of Bombay"];
const CLUSTERS = [ {t:"Dhaka street photography",q:"Dhaka street photography Bangladesh",by:"@archive"}, {t:"Poster colour",q:"India film poster colour",by:"@archive"}, {t:"The sari in motion",q:"sari textile India dress",by:"@archive"}, {t:"Concrete and monsoon",q:"South Asia modern architecture concrete",by:"@archive"} ];
async function fetchMet(q, modern, page, cap) {
  const scan = 60;
  const s = await fetch(`https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&limit=${scan}&offset=${page * scan}&q=${encodeURIComponent(q)}`).then(r => r.json()).catch(() => null);
  const ids = (s && s.objectIDs || []);
  const objs = await Promise.all(ids.map(id => fetch(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`).then(r => r.json()).catch(() => null)));
  return objs.filter(o => o && o.isPublicDomain && o.primaryImage).slice(0, cap).map(o => ({ id:"met"+o.objectID, title:o.title||"Untitled", maker:o.artistDisplayName||"", date:o.objectDate||"", place:o.country||o.culture||"", medium:o.medium||"", credit:o.creditLine||"", acc:o.accessionNumber||"", img:o.primaryImageSmall||o.primaryImage, full:o.primaryImage, museum:"The Met", licence:"CC0, public domain", pd:true, url:o.objectURL }));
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
    return { id:"wm" + p.pageid, title, maker:stripTags(((ii.extmetadata || {}).Artist || {}).value), date:stripTags(((ii.extmetadata || {}).DateTimeOriginal || {}).value).slice(0, 10), place:"", medium:"Photograph or scan", credit:"", acc:"", img:ii.thumburl || ii.url, full:ii.url, museum:"Wikimedia Commons", licence:lic, pd, url:ii.descriptionurl };
  }).filter(Boolean);
}
async function fetchOpenverse(q, modern, page, size) {
  const s = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=by,cc0,pdm&page_size=${size}&page=${page + 1}`).then(r => r.ok ? r.json() : null).catch(() => null);
  return ((s && s.results) || []).filter(r => r.url && (!r.width || r.width >= 800)).map(r => {
    const lic = r.license === "cc0" ? "CC0" : r.license === "pdm" ? "Public domain" : `CC BY ${r.license_version || ""}`.trim();
    return { id:"ov" + r.id, title:r.title || "Untitled", maker:r.creator || "", date:"", place:"", medium:"Photograph", credit:"", acc:"", img:r.thumbnail || r.url, full:r.url, museum:"Openverse", licence:lic, pd:r.license === "cc0" || r.license === "pdm", url:r.foreign_landing_url || r.url };
  });
}
function interleave(lists) {
  const out = []; let i = 0, added = true;
  while (added) { added = false; for (const l of lists) { if (i < l.length) { out.push(l[i]); added = true; } } i++; }
  return out;
}
const dedupe = arr => arr.filter((v,i) => arr.findIndex(x => (x.title.toLowerCase().trim() + "|" + x.img) === (v.title.toLowerCase().trim() + "|" + v.img)) === i);
const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

async function fetchQuery(q, page) {
  const modern = false;
  const [a,b,c,d,e,f] = await Promise.all([fetchVA(q, modern, page, 30), fetchCLE(q, modern, page, 40), fetchMet(q, modern, page, 20), fetchAIC(q, modern, page, 24), fetchCommons(q, modern, page, 20), fetchOpenverse(q, modern, page, 20)]);
  return dedupe(interleave([a,e,f,b,c,d])).slice(0, 72);
}
async function fetchFeatured(page) {
  const modern = false;
  const lists = await Promise.all(FEATQ.map(async (q, qi) => {
    const [b, d, a, c, e, f] = await Promise.all([
      fetchVA(q, modern, page, 15),
      fetchCLE(q, modern, page, 24),
      qi < 3 ? fetchMet(q, modern, page, 8) : Promise.resolve([]),
      fetchAIC(q, modern, page, 8),
      fetchCommons(q, modern, page, 10),
      fetchOpenverse(q, modern, page, 10)
    ]);
    return interleave([b, e, f, d, a, c]);
  }));
  return dedupe(interleave(lists)).slice(0, 72);
}

export default function Page() {
  const [cat, setCat] = useState("Featured");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [selShow, setSelShow] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardShow, setBoardShow] = useState(false);
  const [booted, setBooted] = useState(false);
  const [board, setBoard] = useState(() => { try { return JSON.parse(localStorage.getItem("saa-board") || "[]"); } catch { return []; } });
  const [sugg] = useState(() => shuffle(TREND).slice(0, 2));
  const inputRef = useRef(null);
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);
  const moreRef = useRef(null);
  const marqueeRef = useRef(null);
  const sheetRef = useRef(null);
  const dragRef = useRef(null);
  const currentQ = () => query.trim() || Q[cat] || Q.Featured;

  async function load(c, q, p) { setLoading(true); loadingRef.current = true; const qq = q.trim(); const r = (!qq && c === "Featured") ? await fetchFeatured(p) : await fetchQuery(qq || Q[c] || Q.Featured, p); setItems(shuffle(r)); setLoading(false); loadingRef.current = false; }
  useEffect(() => { load(cat, query, 0); setPage(0); }, [cat]);
  useEffect(() => { const t = setTimeout(() => setBooted(true), 900); return () => clearTimeout(t); }, []);
  useEffect(() => { try { localStorage.setItem("saa-board", JSON.stringify(board)); } catch {} }, [board]);
  useEffect(() => { const h = e => { if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); inputRef.current && inputRef.current.focus(); } if (e.key === "Escape") { closeSel(); closeBoard(); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [sel, boardOpen]);
  useEffect(() => {
    const el = marqueeRef.current; if (!el) return;
    const io = new IntersectionObserver(en => { el.classList.toggle("paused", !en[0].isIntersecting); }, { threshold: 0.02 });
    io.observe(el);
    const vis = () => el.classList.toggle("paused", document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [items]);

  const openSel = it => { setSel(it); requestAnimationFrame(() => requestAnimationFrame(() => setSelShow(true))); };
  const closeSel = () => { if (!sel) return; setSelShow(false); setTimeout(() => setSel(null), 280); };
  const openBoard = () => { setBoardOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setBoardShow(true))); };
  const closeBoard = () => { if (!boardOpen) return; setBoardShow(false); setTimeout(() => setBoardOpen(false), 280); };
  const saved = id => board.some(b => b.id === id);
  const toggle = it => setBoard(b => saved(it.id) ? b.filter(x => x.id !== it.id) : [...b, it]);
  const search = () => { setPage(0); load(cat, query, 0); };
  const more = async () => { if (loadingRef.current) return; const p = page + 1; setPage(p); setLoading(true); loadingRef.current = true; const qq = query.trim(); const r = (!qq && cat === "Featured") ? await fetchFeatured(p) : await fetchQuery(currentQ(), p); setItems(prev => dedupe([...prev, ...shuffle(r)])); setLoading(false); loadingRef.current = false; };
  moreRef.current = more;
  useEffect(() => {
    const el = sentinelRef.current; if (!el) return;
    const io = new IntersectionObserver(en => { if (en[0].isIntersecting) moreRef.current && moreRef.current(); }, { rootMargin: "900px" });
    io.observe(el);
    return () => io.disconnect();
  }, [items, loading]);
  const row = items.slice(0, 10); const row2 = [...row].reverse();
  const dup = a => [...a, ...a];
  const boot = booted ? "" : " boot";

  const onHandleStart = e => { dragRef.current = { y: e.touches[0].clientY, dy: 0 }; };
  const onHandleMove = e => { if (!dragRef.current || !sheetRef.current) return; const dy = Math.max(0, e.touches[0].clientY - dragRef.current.y); dragRef.current.dy = dy; sheetRef.current.style.transition = "none"; sheetRef.current.style.transform = `translateY(${dy}px)`; };
  const onHandleEnd = () => { if (!dragRef.current || !sheetRef.current) return; const dy = dragRef.current.dy; sheetRef.current.style.transition = ""; sheetRef.current.style.transform = ""; dragRef.current = null; if (dy > 96) closeSel(); };

  return (<>
    <header className={"top" + boot}>
      <div className="row1">
        <span className="mark">{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>
        <span className="word">South Asian Archive</span><span className="spacer"/>
        <button className="boardbtn" onClick={openBoard}>+ Board <b>{board.length}</b></button>
      </div>
      <div className="searchbar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#141414" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && search()} placeholder="Try 'Dhaka street photography'" aria-label="Search the archive"/>
        <button className="searchbtn" onClick={search}>Search</button>
      </div>
      <div className="suggest">{sugg.map(t => <button key={t} onClick={() => { setQuery(t); load(cat, t, 0); }}>Try ‘{t}’</button>)}</div>
      <nav className="pills">{CATS.map(c => <button key={c} className={"pill" + (c === cat && !query.trim() ? " on" : "")} onClick={() => { setQuery(""); setCat(c); }}>{c}</button>)}</nav>
    </header>
    <main>
      {row.length > 0 && (<div className={"marquee" + boot} ref={marqueeRef}>
        <div className="track">{dup(row).map((it,i) => (<button className="tile" key={it.id+i} onClick={() => openSel(it)}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy"/></span><span className="cap"><span>{it.title}</span><span>{it.museum}</span></span></button>))}</div>
        <div className="track rev">{dup(row2).map((it,i) => (<button className="tile" key={it.id+i} onClick={() => openSel(it)}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy"/></span><span className="cap"><span>{it.title}</span><span>{it.museum}</span></span></button>))}</div>
      </div>)}
      <h1 className="headline">Open access art from South Asia, free to use and reuse.</h1>
      <p className="sub">Art from every century. The interface is the modern part.</p>

      <div className={"secanim d3" + boot}>
      <h2 className="sec">Selected by the Archive</h2>
      <div className="clusters">{CLUSTERS.map((c,i) => { const imgs = items.slice(i*3, i*3+3); return (<button className="cluster" key={c.t} onClick={() => { setQuery(c.q); load(cat, c.q, 0); }}><span className="tri">{imgs.map(it => <img key={it.id} src={it.img} alt="" loading="lazy"/>)}</span><h3>{c.t}</h3><p>{c.by} · {imgs.length * 9 + 12} elements</p></button>); })}</div>

      <h2 className="sec">Trending searches</h2>
      <div className="trend">{TREND.map((t,i) => (<button key={t} onClick={() => { setQuery(t); load(cat, t, 0); }}>{items[i] && <img src={items[i].img} alt=""/>}‘{t}’</button>))}</div>
      </div>

      <div className={"secanim d4" + boot}>
      <h2 className="sec">Explore elements</h2>
      {loading && items.length === 0 && <p className="count">Loading works from the Met, the V&A, the Art Institute of Chicago, the Cleveland Museum of Art, Wikimedia Commons and Openverse…</p>}
      {!loading && items.length === 0 && (<div className="empty"><p>Nothing came back for that search. Try one of these:</p>{TREND.slice(0,3).map(t => <button key={t} onClick={() => { setQuery(t); load(cat, t, 0); }}>{t}</button>)}</div>)}
      <div className="grid">
        {items.length > 0 && (<div className="introcard"><strong>South Asian Archive is a search engine for open access art.</strong><p>Explore copyright free images from The Met, the V&A, and other sources.</p><p className="srcs">Live sources: The Met · V&A · Art Institute of Chicago · Cleveland Museum of Art · Wikimedia Commons · Openverse</p></div>)}
        {items.map(it => (<div className="card" key={it.id}>
          <button className="imgbtn" onClick={() => openSel(it)} aria-label={it.title}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy"/></span></button>
          <span className="ctl">
            <button onClick={() => toggle(it)}>{saved(it.id) ? "Saved" : "Save"}</button>
            <button onClick={() => openSel(it)}>Open</button>
            {it.pd && <a href={it.full} target="_blank" rel="noreferrer" download>Download</a>}
          </span>
        </div>))}
      </div>
      {items.length > 0 && <><p className="count">{items.length} works shown{loading ? " · loading more…" : ""}</p><div ref={sentinelRef} className="sentinel"/></>}
      </div>

      <footer>
        <h2>Sources and licences</h2>
        <p>Every image on this page is fetched live from an open collection and is never rehosted here. Sources: The Met, the V&A, the Art Institute of Chicago, the Cleveland Museum of Art, Wikimedia Commons and Openverse. Works from The Met, the Art Institute of Chicago and the Cleveland Museum of Art are CC0 and in the public domain, free for any use without permission. Wikimedia Commons and Openverse works are public domain, CC0 or CC BY, and each work carries its own licence label. Works from the V&A are shown with their museum as the source, and rights vary by object, so check the licence on the source page before reuse. Each work shows its source and licence, and a download is offered only when the work is in the public domain or CC0.</p>
        <p>The archive spans all centuries, from miniature painting and sculpture to contemporary photography. The interface is the modern part. This project is open source under the MIT licence. Code contributions and new museum adapters are welcome.</p>
      </footer>
    </main>

    {sel && (<div className={"overlay" + (selShow ? " show" : "")} onClick={closeSel}><div className="sheet" ref={sheetRef} onClick={e => e.stopPropagation()}>
      <div className="handle" onTouchStart={onHandleStart} onTouchMove={onHandleMove} onTouchEnd={onHandleEnd}><span/></div>
      <img className="big" src={sel.full} alt={sel.title}/>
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
      <div className="trend">{items.filter(x => x.id !== sel.id).slice(0,5).map(it => <button key={it.id} onClick={() => openSel(it)}><img src={it.img} alt=""/>{it.title.slice(0,28)}</button>)}</div>
    </div></div>)}

    {boardOpen && (<><div className={"overlay flat" + (boardShow ? " show" : "")} onClick={closeBoard}/><aside className={"panel" + (boardShow ? " show" : "")}>
      <div className="row1"><strong>Your board</strong><span className="spacer"/><button className="closebtn" onClick={closeBoard}>Close</button></div>
      {board.length === 0 && <p className="sub" style={{marginTop:16}}>Nothing saved yet. Open a work and save it to start a board.</p>}
      {board.map(it => (<div className="item" key={it.id}><img src={it.img} alt=""/><span style={{flex:1}}>{it.title}<br/><small style={{color:"#9a9a9a"}}>{it.museum}</small></span><button onClick={() => toggle(it)}>Remove</button></div>))}
      {board.length > 0 && <button className="loadmore" onClick={() => setBoard([])}>Clear all</button>}
    </aside></>)}
  </>);
}
