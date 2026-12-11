"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BROWSE, fetchQuery, fetchTerms, fetchFeatured, dedupe, shuffle, displayTitle, similarQuery } from "../lib/archive";
import { Sphere } from "../lib/sphere";

const SOURCES = [
  ["The Metropolitan Museum of Art", "https://www.metmuseum.org/art/collection"],
  ["Victoria and Albert Museum", "https://collections.vam.ac.uk/"],
  ["Art Institute of Chicago", "https://www.artic.edu/collection"],
  ["Cleveland Museum of Art", "https://www.clevelandart.org/art/collection/search"],
  ["Wikimedia Commons", "https://commons.wikimedia.org/"],
  ["Openverse", "https://openverse.org/"],
];

const Star = ({ size = 18 }) => (
  <svg className="star" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 1.5l2.6 4.2 4.8-1.1-1.1 4.8 4.2 2.6-4.2 2.6 1.1 4.8-4.8-1.1L12 22.5l-2.6-4.2-4.8 1.1 1.1-4.8L1.5 12l4.2-2.6-1.1-4.8 4.8 1.1z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
    <circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.7"/>
  </svg>
);

const PORTFOLIO = ""; // set to the portfolio URL to link the credit
const Credit = () => (PORTFOLIO ? <a className="credit" href={PORTFOLIO} target="_blank" rel="noreferrer">Coded by Anushka Kelkar ↗</a> : <span className="credit">Coded by Anushka Kelkar</span>);
const TRY = ["Elephants at court", "Ragamala", "Radha and Krishna", "Peacocks", "Jahangir", "Kangra", "Gold leaf", "Hunting scenes"];
const sub = it => [it.museum, it.date].filter(Boolean).join(" · ");
const place = it => it.place || it.maker || "—";

function useClock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(new Date()));
    f(); const id = setInterval(f, 15000); return () => clearInterval(id);
  }, []);
  return t;
}

export default function Page() {
  const [mode, setModeRaw] = useState("gallery");
  const [overlay, setOverlay] = useState(null);
  const [view, setView] = useState({ type: "featured" });
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [booted, setBooted] = useState(false);
  const [pct, setPct] = useState(0);
  const [glOk, setGlOk] = useState(true);
  const [lb, setLb] = useState(null);
  const [hoverItem, setHoverItem] = useState(null);
  const [board, setBoard] = useState([]);
  const [query, setQuery] = useState("");
  const [trail, setTrail] = useState([]);
  const clock = useClock();

  const canvasRef = useRef(null);
  const galleryRef = useRef(null);
  const sphereRef = useRef(null);
  const labelRef = useRef(null);
  const loadingRef = useRef(false);
  const viewRef = useRef(view);
  const bootRef = useRef(false);
  viewRef.current = view;

  // ---------- routing ----------
  const setMode = useCallback(m => {
    setModeRaw(m); setOverlay(null);
    try { history.replaceState(null, "", m === "gallery" ? location.pathname : "#" + m); } catch {}
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const h = (location.hash || "").slice(1);
    if (h === "index" || h === "info") setModeRaw(h);
    try { setBoard(JSON.parse(localStorage.getItem("saa-board") || "[]")); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem("saa-board", JSON.stringify(board)); } catch {} }, [board]);

  // ---------- data ----------
  async function fetchView(v, p) {
    if (v.type === "featured") return fetchFeatured(p);
    if (v.type === "terms") return fetchTerms(v.terms, p);
    return fetchQuery(v.q, p);
  }
  async function load(v) {
    setLoading(true); loadingRef.current = true;
    const r = await fetchView(v, 0);
    if (viewRef.current !== v) return;
    setItems(v.seed ? dedupe([v.seed, ...shuffle(r)]) : shuffle(r)); setPage(0);
    setLoading(false); loadingRef.current = false;
  }
  const more = async () => {
    if (loadingRef.current) return;
    const p = page + 1; setPage(p); setLoading(true); loadingRef.current = true;
    const r = await fetchView(viewRef.current, p);
    setItems(prev => dedupe([...prev, ...shuffle(r)]));
    setLoading(false); loadingRef.current = false;
  };
  const go = v => { setView(v); viewRef.current = v; setItems([]); load(v); };
  useEffect(() => { load(view); }, []);

  // ---------- sphere ----------
  useEffect(() => {
    if (!canvasRef.current) return;
    let s;
    try {
      s = new Sphere(canvasRef.current, {
        fallback: "#e9e0cf", rim: "#fdf8ef",
        onOpen: (item, rect) => openLb(itemsRef.current, itemsRef.current.findIndex(x => x.id === item.id), rect),
        onHover: it => setHoverItem(it),
        onLayout: ({ R }) => galleryRef.current && galleryRef.current.style.setProperty("--R", R + "px"),
      });
    } catch (e) { console.error(e); }
    if (!s || !s.ok) { setGlOk(false); setBooted(true); bootRef.current = true; return; }
    sphereRef.current = s;
    return () => { s.destroy(); sphereRef.current = null; };
  }, []);
  const itemsRef = useRef(items); itemsRef.current = items;

  // feed items to the sphere; first time, hold the loader until the visible face has textures
  const seenView = useRef(null);
  useEffect(() => {
    const s = sphereRef.current;
    if (!s || !items.length) return;
    const fresh = seenView.current !== view;
    seenView.current = view;
    s.setItems(items, { introAnim: false, focusId: fresh && view.seed ? view.seed.id : null });
    if (!bootRef.current) {
      const vis = s.visibleItems(); vis.forEach(it => s.texFor(it));
      const ids = vis.map(it => it.id), t0 = performance.now();
      const iv = setInterval(() => {
        const f = s.readyFraction(ids);
        setPct(p => Math.max(p, Math.round(55 + 45 * f)));
        if (f > 0.85 || performance.now() - t0 > 4500) {
          clearInterval(iv); setPct(100);
          setTimeout(() => { bootRef.current = true; setBooted(true); s.playIntro(); }, 260);
        }
      }, 90);
      return () => clearInterval(iv);
    } else if (fresh) s.playIntro();
  }, [items, view]);

  // fake-but-honest progress while the museum APIs answer
  useEffect(() => {
    if (booted) return;
    const iv = setInterval(() => setPct(p => (loadingRef.current ? Math.min(54, p + 1 + Math.floor(Math.random() * 4)) : p)), 120);
    const fs = setTimeout(() => { if (!bootRef.current) { bootRef.current = true; setBooted(true); setPct(100); } }, 14000);
    return () => { clearInterval(iv); clearTimeout(fs); };
  }, [booted]);
  useEffect(() => { if (booted && !glOk && mode === "gallery") setMode("index"); }, [booted, glOk]);

  useEffect(() => {
    const s = sphereRef.current; if (!s) return;
    const off = mode !== "gallery" || (lb && lb.phase === "open") || !!overlay;
    s.setPaused(off);
  }, [mode, lb, overlay]);
  const prevMode = useRef(mode);
  useEffect(() => { if (prevMode.current !== "gallery" && mode === "gallery" && sphereRef.current && booted) sphereRef.current.playIntro(); prevMode.current = mode; }, [mode]);

  // hover label follows the cursor
  useEffect(() => {
    if (mode !== "gallery") return;
    let x = -200, y = -200, tx = x, ty = y, raf;
    const mv = e => { tx = e.clientX; ty = e.clientY; };
    const loop = () => { x += (tx - x) * 0.22; y += (ty - y) * 0.22; if (labelRef.current) labelRef.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; raf = requestAnimationFrame(loop); };
    window.addEventListener("pointermove", mv, { passive: true }); raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, [mode]);

  // ---------- lightbox ----------
  const openLb = (list, i, rect) => {
    if (i < 0 || !list.length) return;
    const s = sphereRef.current, t = s && s.tex.get(list[i].id);
    setHoverItem(null);
    setLb({ list, i, start: i, rect, asp: t && t.asp, phase: "enter", details: false, dir: 0 });
  };
  const closeLb = () => setLb(l => (l ? { ...l, phase: "leave", details: false } : l));
  const saved = id => board.some(b => b.id === id);
  const toggleSave = it => setBoard(b => (b.some(x => x.id === it.id) ? b.filter(x => x.id !== it.id) : [...b, it]));

  useEffect(() => {
    const h = e => {
      if (e.target && e.target.tagName === "INPUT") { if (e.key === "Escape") setOverlay(null); return; }
      if (e.key === "Escape") { if (lb && lb.details) setLb(l => ({ ...l, details: false })); else if (lb) closeLb(); else setOverlay(null); }
      if (e.key === "/" && !lb) { e.preventDefault(); setOverlay("search"); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [lb]);

  const searchSubmit = (label, q) => {
    const text = (label || query).trim();
    setQuery(text);
    setTrail([]);
    go(text ? { type: "query", q: q || text, label: text } : { type: "featured" });
    setMode("gallery");
  };
  const browseTo = (label, terms) => { setTrail([]); go({ type: "terms", terms, label }); setMode("gallery"); };
  const viewLabel = view.type === "featured" ? null : view.label || view.q;
  const drift = it => {
    const { q, label } = similarQuery(it);
    setTrail(t => [...t, { item: it, view }]);
    go({ type: "query", q, label, seed: it });
    setMode("gallery");
  };
  const backTo = j => { const e = trail[j]; setTrail(t => t.slice(0, j)); go(e.view); setMode("gallery"); };
  const home = () => { setTrail([]); setQuery(""); go({ type: "featured" }); };

  const nav = [["gallery", "Gallery"], ["index", "Index"], ["search", "Search"], ["board", `Board (${board.length})`], ["info", "Info"]];
  const navClick = k => { if (k === "gallery" || k === "index" || k === "info") { setLb(null); setMode(k); } else { setLb(null); setOverlay(o => (o === k ? null : k)); } };
  const isActive = k => (overlay ? overlay === k : mode === k);

  return (<>
    <header className="top">
      <button className="brand" onClick={() => { setLb(null); setMode("gallery"); }}>Mughal Art Archive</button>
      <nav className="nav" aria-label="Main">
        {nav.map(([k, l]) => <button key={k} className={isActive(k) ? "on" : ""} onClick={() => navClick(k)}>{l}</button>)}
      </nav>
      <button className="menubtn" onClick={() => setOverlay(o => (o === "menu" ? null : "menu"))}>{overlay === "menu" ? "Close" : "Menu"}</button>
      <span className="clock">Agra {clock}</span>
    </header>

    {/* Gallery */}
    <section ref={galleryRef} className={"gallery" + (mode === "gallery" ? " on" : "") + (booted ? " booted" : "") + (lb && lb.phase !== "leave" ? " away" : "")} aria-label="Gallery">
      <div className="glow" aria-hidden="true"/>
      <canvas ref={canvasRef} className="sphere" aria-label="Drag to look around the archive; click a painting to open it"/>
      <div className="lens" aria-hidden="true"/>
      <div className="halo" aria-hidden="true"/>
      <div className="logo" aria-hidden="true"><Star size={22}/><span>Mughal Art Archive</span></div>
      <div className="caption">
        {viewLabel ? (<>
          <p>{loading ? <>Gathering {viewLabel}…</> : <>{viewLabel} · {items.length} works</>}</p>
          <p><button onClick={home}>Back to all</button> · <button onClick={() => setMode("index")}>View as list</button></p>
        </>) : (<>
          <p>Miniature paintings from the courts of South Asia, drawn live from open museum collections.</p>
          <p>Drag to look around and click a frame to open it.</p>
        </>)}
        {!loading && !items.length && booted && <p>Nothing came back for that. <button onClick={() => setOverlay("search")}>Try another search</button></p>}
      </div>
      <div className="gcredit"><Credit/></div>
      {trail.length > 0 && (<div className="trail" aria-label="Your path">
        {trail.map((e, j) => <button key={e.item.id + j} style={{ "--j": j }} onClick={() => backTo(j)} title={"Back to " + (e.view.label || "all works")}><img src={e.item.img} alt=""/></button>)}
        <span className="trailtxt">Path</span>
      </div>)}
      <div ref={labelRef} className={"hoverlabel" + (hoverItem && !lb ? " show" : "")} aria-hidden="true">
        {hoverItem && <><b>{displayTitle(hoverItem)}</b><span>{sub(hoverItem)}</span></>}
      </div>
    </section>

    {/* Loader */}
    <div className={"loader" + (booted ? " done" : "")} aria-hidden={booted}>
      <div className="lcount">{String(pct).padStart(2, "0")}</div>
      <div className="lnote">Opening the archive</div>
    </div>

    {mode === "index" && <IndexView items={items} loading={loading} viewLabel={viewLabel} onOpen={openLb} onMore={more} onReset={() => { setQuery(""); go({ type: "featured" }); }}/>}
    {mode === "info" && <AboutView/>}

    {overlay === "search" && <SearchOverlay query={query} setQuery={setQuery} onSubmit={searchSubmit} onPick={browseTo}/>}
    {overlay === "board" && <BoardOverlay board={board} onOpen={openLb} onRemove={toggleSave}/>}
    {overlay === "menu" && (<div className="sheet menu"><nav>{nav.map(([k, l]) => <button key={k} onClick={() => navClick(k)}>{l}</button>)}</nav><div className="mcredit"><Credit/></div></div>)}

    {lb && <Lightbox lb={lb} setLb={setLb} saved={saved} toggleSave={toggleSave} onGone={() => setLb(null)} onSimilar={it => { setLb(l => ({ ...l, phase: "leave", start: -1 })); setTimeout(() => drift(it), 200); }}/>}
  </>);
}

// ---------------- Lightbox ----------------
function frameFor(asp, vw0, vh, side = 0) {
  const mobile = vw0 < 720;
  const vw = mobile ? vw0 : vw0 - side;
  const top = 56, bottom = mobile ? 150 : 132;
  const availH = vh - top - bottom;
  let h = Math.min(availH, vh * 0.72), w = h * asp;
  const maxW = mobile ? vw * 0.88 : vw * 0.5;
  if (w > maxW) { w = maxW; h = w / asp; }
  return { left: (vw - w) / 2, top: top + (availH - h) / 2, width: w, height: h };
}

function Lightbox({ lb, setLb, saved, toggleSave, onGone, onSimilar }) {
  const { list, i, rect, phase, details } = lb;
  const it = list[i];
  const [asp, setAsp] = useState(() => (lb.asp ? { [it.id]: lb.asp } : {}));
  const [vp, setVp] = useState({ w: 1200, h: 800 });
  const [stage, setStage] = useState(rect ? "from" : "fade");
  const swipe = useRef(null);
  const a = asp[it.id] || 0.78;

  useEffect(() => { const f = () => setVp({ w: window.innerWidth, h: window.innerHeight }); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  useEffect(() => { requestAnimationFrame(() => requestAnimationFrame(() => { setStage("open"); setLb(l => (l && l.phase === "enter" ? { ...l, phase: "open" } : l)); })); }, []);
  // learn aspect ratios of the current and neighbouring works
  useEffect(() => {
    [i - 1, i, i + 1].forEach(j => {
      const x = list[j]; if (!x || asp[x.id]) return;
      const im = new Image(); im.onload = () => setAsp(m => ({ ...m, [x.id]: im.naturalWidth / im.naturalHeight })); im.src = x.img;
    });
  }, [i]);
  useEffect(() => {
    if (phase !== "leave") return;
    const back = rect && i === lb.start;
    setStage(back ? "from" : "fadeout");
    const t = setTimeout(onGone, back ? 560 : 320);
    return () => clearTimeout(t);
  }, [phase]);

  const navTo = d => { const j = i + d; if (j < 0 || j >= list.length) return; setLb(l => ({ ...l, i: j, dir: d })); };
  useEffect(() => {
    const h = e => {
      if (e.target && e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight") navTo(1);
      if (e.key === "ArrowLeft") navTo(-1);
      if (e.key === "d" || e.key === "D") setLb(l => ({ ...l, details: !l.details }));
      if (e.key === "s" || e.key === "S") toggleSave(it);
      if (e.key === "e" || e.key === "E") onSimilar(it);
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [i, it]);

  const fr = frameFor(a, vp.w, vp.h, details ? Math.min(420, vp.w) : 0);
  const origin = stage === "from" && rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height, borderRadius: Math.max(6, rect.width * 0.05) } : null;
  const frameStyle = origin || { ...fr, borderRadius: 2 };
  const prev = list[i - 1], next = list[i + 1];
  const nh = fr.height * 0.42;
  const close = () => setLb(l => ({ ...l, phase: "leave", details: false }));

  return (
    <div className={"lb " + stage + (phase === "leave" ? " leaving" : "") + (details ? " dopen" : "")} role="dialog" aria-label={displayTitle(it)}>
      <div className="lbbg" onClick={close}/>
      {prev && <button className="nb nbl" style={{ top: fr.top + fr.height / 2 - nh / 2, height: nh }} onClick={() => navTo(-1)} aria-label="Previous work"><img src={prev.img} alt=""/></button>}
      {next && <button className="nb nbr" style={{ top: fr.top + fr.height / 2 - nh / 2, height: nh }} onClick={() => navTo(1)} aria-label="Next work"><img src={next.img} alt=""/></button>}
      <div className={"frame" + (stage === "open" ? " settled" : "")} style={frameStyle}
        onPointerDown={e => { swipe.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={e => { const s = swipe.current; swipe.current = null; if (!s) return; const dx = e.clientX - s.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) navTo(dx < 0 ? 1 : -1); }}>
        <div className={"fimg" + (lb.dir > 0 ? " in-r" : lb.dir < 0 ? " in-l" : "")} key={it.id}>
          <img className="lo" src={it.img} alt=""/>
          <img className="hi" src={it.full} alt={displayTitle(it)} onLoad={e => e.currentTarget.classList.add("ld")}/>
        </div>
      </div>
      <div className="lbtext" key={"t" + it.id} style={{ top: fr.top + fr.height + 18 }}>
        <h2>{displayTitle(it)}</h2>
        <p className="sub">{sub(it)}</p>
      </div>
      <div className="lbctl">
        <button onClick={() => navTo(-1)} disabled={!prev}>Previous</button>
        <button onClick={() => setLb(l => ({ ...l, details: !l.details }))}>{details ? "Hide details" : "Details"}</button>
        <button onClick={() => onSimilar(it)}>Similar</button>
        <button onClick={() => toggleSave(it)}>{saved(it.id) ? "Saved" : "Save"}</button>
        <button onClick={close}>Close</button>
        <button onClick={() => navTo(1)} disabled={!next}>Next</button>
      </div>
      <aside className={"details" + (details ? " show" : "")} aria-hidden={!details}>
        <div className="dhead"><span>Details</span><button onClick={() => setLb(l => ({ ...l, details: false }))}>Close</button></div>
        <h3>{displayTitle(it)}</h3>
        <dl>
          {it.maker && <><dt>Maker</dt><dd>{it.maker}</dd></>}
          {it.date && <><dt>Date</dt><dd>{it.date}</dd></>}
          {it.place && <><dt>Place</dt><dd>{it.place}</dd></>}
          {it.medium && <><dt>Medium</dt><dd>{it.medium}</dd></>}
          <dt>Museum</dt><dd>{it.museum}</dd>
          {it.acc && <><dt>Accession</dt><dd>{it.acc}</dd></>}
          <dt>Licence</dt><dd>{it.licence}</dd>
          {it.credit && <><dt>Credit</dt><dd>{it.credit}</dd></>}
        </dl>
        <p className="dnote">Fetched live from {it.museum}'s open collection and never rehosted here.</p>
        <div className="dact">
          <a href={it.url} target="_blank" rel="noreferrer">View at {it.museum} ↗</a>
          {it.pd && <a href={it.full} target="_blank" rel="noreferrer" download>Download ↓</a>}
        </div>
        <h4>Nearby</h4>
        <div className="dmore">{list.map((x, j) => ({ x, j })).filter(o => o.j !== i).slice(Math.max(0, i - 3), Math.max(0, i - 3) + 6).map(({ x, j }) => <button key={x.id} onClick={() => setLb(l => ({ ...l, i: j, dir: j > i ? 1 : -1 }))} aria-label={displayTitle(x)}><img src={x.img} alt="" loading="lazy"/></button>)}</div>
      </aside>
    </div>
  );
}

// ---------------- Index ----------------
function IndexView({ items, loading, viewLabel, onOpen, onMore, onReset }) {
  const [hot, setHot] = useState(null);
  const pv = useRef(null), pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  useEffect(() => {
    let raf;
    const mv = e => { pos.current.tx = e.clientX; pos.current.ty = e.clientY; };
    const loop = () => { const p = pos.current; p.x += (p.tx - p.x) * 0.2; p.y += (p.ty - p.y) * 0.2; if (pv.current) pv.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`; raf = requestAnimationFrame(loop); };
    window.addEventListener("pointermove", mv, { passive: true }); raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, []);
  const open = (j, e) => {
    const img = pv.current && pv.current.querySelector("img");
    const r = img && hot === items[j] ? img.getBoundingClientRect() : e.currentTarget.getBoundingClientRect();
    onOpen(items, j, r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null);
  };
  return (
    <main className="page index">
      <h1 className="huge">Index</h1>
      {viewLabel && <p className="filter">Showing “{viewLabel}” · <button onClick={onReset}>Show miniature worlds</button></p>}
      <div className="table" onPointerLeave={() => setHot(null)}>
        <div className="row head"><span>No.</span><span>Title</span><span className="c-place">School / Place</span><span className="c-mus">Museum</span><span className="c-date">Date</span></div>
        {items.map((it, j) => (
          <button className="row" key={it.id} onPointerEnter={() => setHot(it)} onFocus={() => setHot(it)} onClick={e => open(j, e)}>
            <span className="n">{String(j + 1).padStart(3, "0")}</span>
            <span className="t">{displayTitle(it)}</span>
            <span className="c-place">{place(it)}</span>
            <span className="c-mus">{it.museum}</span>
            <span className="c-date">{it.date || "—"}</span>
          </button>
        ))}
      </div>
      <div className="more">
        {loading ? <span>Loading works…</span> : items.length ? <button onClick={onMore}>Load more works</button> : <span>No works yet.</span>}
      </div>
      <div ref={pv} className={"preview" + (hot ? " show" : "")} aria-hidden="true">{hot && <img key={hot.id} src={hot.img} alt=""/>}</div>
      <Footer/>
    </main>
  );
}

function AboutView() {
  return (
    <main className="page about">
      <h1 className="huge">Info</h1>
      <div className="cols">
        <p className="lede">A quiet room for miniature painting from the Mughal world and South Asia. Every work is free to view, and most are free to use.</p>
        <div className="aside">
          <h4>Sources</h4>
          <ul>{SOURCES.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noreferrer">{n}</a></li>)}</ul>
          <h4>How it works</h4>
          <p>Every image is fetched live from each museum's open API and shown under that museum's licence. Nothing is rehosted. Works marked public domain or CC0 can be downloaded freely.</p>
          <h4>Keys</h4>
          <p>/ search · ← → move · E more like this · D details · S save · Esc close</p>
        </div>
      </div>
      <Footer/>
    </main>
  );
}

function Footer() {
  return (
    <footer className="foot">
      <div><b>Mughal Art Archive</b><span>Open access art from South Asia</span><span>Code MIT · images per museum licence</span></div>
      <div><b>Sources</b><span>The Met · V&A · Art Institute of Chicago</span><span>Cleveland Museum of Art · Wikimedia Commons · Openverse</span></div>
      <div className="fright"><Credit/></div>
    </footer>
  );
}

// ---------------- Overlays ----------------
function SearchOverlay({ query, setQuery, onSubmit, onPick }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => { ref.current && ref.current.focus(); const t = setInterval(() => setN(x => x + 1), 2600); return () => clearInterval(t); }, []);
  return (
    <div className="sheet search">
      <form onSubmit={e => { e.preventDefault(); onSubmit(); }}>
        <input ref={ref} value={query} onChange={e => setQuery(e.target.value)} placeholder={TRY[n % TRY.length]} aria-label="Search the archive"/>
      </form>
      <p className="hint">Enter to search · or wander below</p>
      <div className="bgrid">
        {BROWSE.map((g, gi) => (
          <div className="bcol" key={g.g} style={{ "--d": gi }}>
            <h4>{g.g}</h4>
            <ul>{g.items.map(([l, terms]) => <li key={l}><button onClick={() => onPick(l, terms)}>{l}</button></li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function BoardOverlay({ board, onOpen, onRemove }) {
  return (
    <div className="sheet boardsheet">
      <h1 className="huge">Board</h1>
      {!board.length && <p className="empty">Nothing saved yet. Open a work and press Save.</p>}
      <div className="bwall">
        {board.map((it, j) => (
          <figure key={it.id}>
            <button className="bimg" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); onOpen(board, j, { left: r.left, top: r.top, width: r.width, height: r.height }); }}><img src={it.img} alt={displayTitle(it)} loading="lazy"/></button>
            <figcaption><span>{displayTitle(it)}</span><button onClick={() => onRemove(it)}>Remove</button></figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
