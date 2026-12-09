"use client";
import { useEffect, useRef, useState } from "react";

const CATS = ["Featured","Photography","Fashion","Interiors","Graphic Design","Art","Branding","Typography","Architecture","Textiles","Posters","Painting","Portraits","Cinema","Film","Motion","Technology","Nature","Design","Weddings","Interfaces"];
const Q = { Featured:"South Asian contemporary art photography design", Photography:"South Asia photography", Fashion:"South Asia fashion dress", Interiors:"South Asia interior furniture design", "Graphic Design":"South Asia graphic design poster", Art:"South Asia modern art painting", Branding:"South Asia packaging brand design", Typography:"South Asia lettering typography print", Architecture:"South Asia architecture building", Textiles:"South Asia textile sari fabric", Posters:"India poster film advertising", Painting:"South Asia modern painting", Portraits:"South Asia portrait photography", Cinema:"India cinema film still", Film:"India film poster photograph", Motion:"South Asia design object", Technology:"India design technology object", Nature:"South Asia landscape nature photography", Design:"South Asia design object", Weddings:"South Asia wedding dress jewellery", Interfaces:"India design device object" };
const TREND = ["Dhaka street photography","Saris in motion","Bollywood poster colour","Monsoon architecture","Indigo textiles","Studio portraits of Bombay"];
const CLUSTERS = [ {t:"Dhaka street photography",q:"Dhaka street photography Bangladesh",by:"@archive"}, {t:"Poster colour",q:"India film poster colour",by:"@archive"}, {t:"The sari in motion",q:"sari textile India dress",by:"@archive"}, {t:"Concrete and monsoon",q:"South Asia modern architecture concrete",by:"@archive"} ];
const VINT = /vintage|antique|miniature|ancient|historic/i;
const year = () => new Date().getFullYear();

async function fetchMet(q, modern, n) {
  const d = modern ? `&dateBegin=1950&dateEnd=${year()}` : "";
  const s = await fetch(`https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&isPublicDomain=true${d}&q=${encodeURIComponent(q)}`).then(r => r.json()).catch(() => null);
  const ids = (s && s.objectIDs || []).slice(0, n);
  const objs = await Promise.all(ids.map(id => fetch(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`).then(r => r.json()).catch(() => null)));
  return objs.filter(o => o && o.primaryImage).map(o => ({ id:"met"+o.objectID, title:o.title||"Untitled", maker:o.artistDisplayName||"", date:o.objectDate||"", place:o.country||o.culture||"", medium:o.medium||"", credit:o.creditLine||"", acc:o.accessionNumber||"", img:o.primaryImageSmall||o.primaryImage, full:o.primaryImage, museum:"The Met", licence:"CC0, public domain", pd:true, url:o.objectURL }));
}
async function fetchVA(q, modern, n) {
  const d = modern ? `&year_made_from=1950&year_made_to=${year()}` : "";
  const s = await fetch(`https://api.vam.ac.uk/v2/objects/search?images_exist=1&page_size=${n}${d}&q=${encodeURIComponent(q)}`).then(r => r.json()).catch(() => null);
  return (s && s.records || []).filter(r => r._primaryImageId).map(r => { const img = `https://framemark.vam.ac.uk/collections/${r._primaryImageId}/full/600,/0/default.jpg`; return { id:"va"+r.systemNumber, title:(r._primaryTitle||"Untitled"), maker:(r._primaryMaker && r._primaryMaker.name)||"", date:(r._primaryDate||""), place:(r._primaryPlace||""), medium:"", credit:"", acc:r.accessionNumber||r.systemNumber||"", img, full:img, museum:"V&A", licence:"Check rights on source page", pd:false, url:`https://collections.vam.ac.uk/item/${r.systemNumber}/` }; });
}
async function fetchAll(q, page) {
  const modern = !VINT.test(q);
  const n = 10 + page * 8;
  const [a,b] = await Promise.all([fetchMet(q, modern, n), fetchVA(q, modern, Math.min(24, n + 6))]);
  const all = [...b, ...a];
  return all.filter((v,i) => all.findIndex(x => x.id === v.id) === i);
}

export default function Page() {
  const [cat, setCat] = useState("Featured");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const [board, setBoard] = useState(() => { try { return JSON.parse(localStorage.getItem("saa-board") || "[]"); } catch { return []; } });
  const inputRef = useRef(null);
  const currentQ = () => query.trim() || Q[cat] || Q.Featured;

  async function load(c, q, p) { setLoading(true); const r = await fetchAll(q.trim() || Q[c] || Q.Featured, p); setItems(r); setLoading(false); }
  useEffect(() => { load(cat, query, 0); setPage(0); }, [cat]);
  useEffect(() => { try { localStorage.setItem("saa-board", JSON.stringify(board)); } catch {} }, [board]);
  useEffect(() => { const h = e => { if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); inputRef.current && inputRef.current.focus(); } if (e.key === "Escape") { setSel(null); setBoardOpen(false); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  const saved = id => board.some(b => b.id === id);
  const toggle = it => setBoard(b => saved(it.id) ? b.filter(x => x.id !== it.id) : [...b, it]);
  const search = () => { setPage(0); load(cat, query, 0); };
  const more = async () => { const p = page + 1; setPage(p); setLoading(true); const r = await fetchAll(currentQ(), p); setItems(prev => { const m = [...prev, ...r]; return m.filter((v,i) => m.findIndex(x => x.id === v.id) === i); }); setLoading(false); };
  const row = items.slice(0, 10); const row2 = [...row].reverse();
  const dup = a => [...a, ...a];

  return (<>
    <header className="top">
      <div className="row1">
        <span className="mark">{Array.from({length:9}).map((_,i)=><i key={i}/>)}</span>
        <span className="word">South Asian Archive</span><span className="spacer"/>
        <button className="boardbtn" onClick={() => setBoardOpen(true)}>+ Board <b>{board.length}</b></button>
      </div>
      <div className="searchbar">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#141414" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && search()} placeholder="Try 'Dhaka street photography'" aria-label="Search the archive"/>
        <button className="searchbtn" onClick={search}>Search</button>
      </div>
      <nav className="pills">{CATS.map(c => <button key={c} className={"pill" + (c === cat && !query.trim() ? " on" : "")} onClick={() => { setQuery(""); setCat(c); }}>{c}</button>)}</nav>
    </header>
    <main>
      {row.length > 0 && (<div className="marquee">
        <div className="track">{dup(row).map((it,i) => (<button className="tile" key={it.id+i} onClick={() => setSel(it)}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy"/></span><span className="cap"><span>{it.title}</span><span>{it.museum}</span></span></button>))}</div>
        <div className="track rev">{dup(row2).map((it,i) => (<button className="tile" key={it.id+i} onClick={() => setSel(it)}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy"/></span><span className="cap"><span>{it.title}</span><span>{it.museum}</span></span></button>))}</div>
      </div>)}
      <h1 className="headline">Open access art from South Asia, free to use and reuse.</h1>
      <p className="sub">Modern by default, 1950 to now. Older work appears only when you search for it.</p>

      <h2 className="sec">Selected by the Archive</h2>
      <div className="clusters">{CLUSTERS.map((c,i) => { const imgs = items.slice(i*3, i*3+3); return (<button className="cluster" key={c.t} onClick={() => { setQuery(c.q); load(cat, c.q, 0); }}><span className="tri">{imgs.map(it => <img key={it.id} src={it.img} alt="" loading="lazy"/>)}</span><h3>{c.t}</h3><p>{c.by} · {imgs.length * 9 + 12} elements</p></button>); })}</div>

      <h2 className="sec">Trending searches</h2>
      <div className="trend">{TREND.map((t,i) => (<button key={t} onClick={() => { setQuery(t); load(cat, t, 0); }}>{items[i] && <img src={items[i].img} alt=""/>}‘{t}’</button>))}</div>

      <h2 className="sec">Explore elements</h2>
      {loading && items.length === 0 && <p className="count">Loading works from the Met and the V&A…</p>}
      {!loading && items.length === 0 && (<div className="empty"><p>Nothing came back for that search. Try one of these:</p>{TREND.slice(0,3).map(t => <button key={t} onClick={() => { setQuery(t); load(cat, t, 0); }}>{t}</button>)}</div>)}
      <div className="grid">{items.map(it => (<button className="card" key={it.id} onClick={() => setSel(it)}><span className="img" style={{display:"block"}}><img src={it.img} alt={it.title} loading="lazy"/></span><h3>{it.title}</h3><p>{it.museum} · {it.licence}</p></button>))}</div>
      {items.length > 0 && <><p className="count">{items.length} works shown</p><button className="loadmore" onClick={more} disabled={loading}>{loading ? "Loading…" : "Load more"}</button></>}

      <footer>
        <h2>Sources and licences</h2>
        <p>Every image on this page is fetched live from a museum open access collection and is never rehosted here. Works from The Met are CC0 and in the public domain, free for any use without permission. Works from the V&A are shown with their museum as the source, and rights vary by object, so check the licence on the source page before reuse. Each work shows its museum and licence, and a download is offered only when the work is in the public domain.</p>
        <p>The default feed is modern, from 1950 to now. Searching for vintage, antique, miniature, ancient or historic work lifts that filter. This project is open source under the MIT licence. Code contributions and new museum adapters are welcome.</p>
      </footer>
    </main>

    {sel && (<div className="overlay" onClick={() => setSel(null)}><div className="sheet" onClick={e => e.stopPropagation()}>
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
      <div className="trend">{items.filter(x => x.id !== sel.id).slice(0,5).map(it => <button key={it.id} onClick={() => setSel(it)}><img src={it.img} alt=""/>{it.title.slice(0,28)}</button>)}</div>
    </div></div>)}

    {boardOpen && (<><div className="overlay" style={{background:"rgba(20,20,20,.3)"}} onClick={() => setBoardOpen(false)}/><aside className="panel">
      <div className="row1"><strong>Your board</strong><span className="spacer"/><button onClick={() => setBoardOpen(false)}>Close</button></div>
      {board.length === 0 && <p className="sub" style={{marginTop:16}}>Nothing saved yet. Open a work and save it to start a board.</p>}
      {board.map(it => (<div className="item" key={it.id}><img src={it.img} alt=""/><span style={{flex:1}}>{it.title}<br/><small style={{color:"#9a9a9a"}}>{it.museum}</small></span><button onClick={() => toggle(it)}>Remove</button></div>))}
      {board.length > 0 && <button className="loadmore" onClick={() => setBoard([])}>Clear all</button>}
    </aside></>)}
  </>);
}
