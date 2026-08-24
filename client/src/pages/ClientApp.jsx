import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import Chart from 'chart.js/auto';
import { api, getToken, getTheme, setTheme } from '../api.js';
import { useAuth } from '../auth.jsx';

const rankColor = (r) => (!r || r >= 21 ? '#dc2626' : r <= 3 ? '#16a34a' : r <= 7 ? '#84cc16' : r <= 10 ? '#f59e0b' : r <= 15 ? '#f97316' : '#dc2626');
const rankLabel = (r) => (!r || r >= 21 ? '20+' : String(r));
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();

const NAV = [
  ['Overview', [['dashboard', 'Dashboard'], ['locations', 'Locations']]],
  ['Automation', [['reviews', 'Reviews'], ['posts', 'Posts'], ['qr', 'Magic QR'], ['studio', 'AI Studio']]],
  ['Local SEO', [['heatmap', 'Heat Map'], ['rank', 'Rank Tracking'], ['competitors', 'Competitors']]],
  ['Account', [['billing', 'Plan & Billing']]],
];

export default function ClientApp() {
  const { user, logout } = useAuth();
  const [locations, setLocations] = useState([]);
  const [current, setCurrent] = useState(null);
  const [section, setSection] = useState('dashboard');
  const [theme, setTh] = useState(getTheme());
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 2400); };
  const loadLocations = async () => { const d = await api('/locations'); setLocations(d.locations); setCurrent((c) => d.locations.find((l) => l.id === c?.id) || d.locations[0] || null); return d.locations; };
  useEffect(() => { loadLocations(); }, []);
  useEffect(() => { if (new URLSearchParams(location.hash.split('?')[1] || '').get('connected')) notify('Google connected! Syncing profiles…'); }, []);

  const changeTheme = (t) => { setTheme(t); setTh(t); };
  const connect = () => { window.location.href = '/api/auth/google?token=' + getToken(); };

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand"><div className="brand-mark">M4b</div><div className="brand-text"><strong>M4b Local</strong><span>by Made4Brand</span></div></div>
        <nav className="nav">
          {NAV.map(([grp, items]) => (
            <React.Fragment key={grp}>
              <div className="nav-sec">{grp}</div>
              {items.map(([id, label]) => (
                <button key={id} className={'nav-item' + (section === id ? ' active' : '')} onClick={() => setSection(id)}><span className="dot" /><span>{label}</span></button>
              ))}
            </React.Fragment>
          ))}
        </nav>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="loc-picker"><label>Location</label>
            <select className="ui" value={current?.id || ''} onChange={(e) => setCurrent(locations.find((l) => l.id === e.target.value))}>
              {locations.length ? locations.map((l) => <option key={l.id} value={l.id}>{l.business}</option>) : <option>No profiles yet</option>}
            </select>
          </div>
          <div className="account">
            {user.gbpConnected ? <span className="badge active">Google connected</span> : <button className="btn-connect" onClick={connect}>Connect Google Business Profile</button>}
            <div className="user-chip"><div className="av">{(user.name || '?')[0]}</div><div><div className="nm">{user.name}</div><div className="em">{user.email}</div></div></div>
            <button className="logout" onClick={logout}>Logout</button>
          </div>
          <div className="theme-pick"><label>Theme</label>
            <select className="ui" value={theme} onChange={(e) => changeTheme(e.target.value)}>
              <option value="colorful">Colorful</option><option value="classic">Classic</option><option value="normal">Normal</option><option value="aurora">Aurora</option>
            </select>
          </div>
        </header>

        {!current && section !== 'locations' && section !== 'billing'
          ? <EmptyState onConnect={connect} onAdd={() => setSection('locations')} />
          : <Section id={section} loc={current} plan={user.plan} notify={notify} reloadLocations={loadLocations} setCurrent={setCurrent} connect={connect} />}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function EmptyState({ onConnect, onAdd }) {
  return (
    <div className="view"><div className="panel" style={{ textAlign: 'center', padding: 50 }}>
      <h1 style={{ fontFamily: 'var(--font-display)', color: 'var(--text)', marginBottom: 8 }}>Welcome to M4b Local</h1>
      <p className="sub" style={{ marginBottom: 20 }}>Connect your Google Business Profile to import your locations, or add one manually.</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <button className="btn-primary" onClick={onConnect}>Connect Google Business Profile</button>
        <button className="btn-ghost" onClick={onAdd}>Add manually</button>
      </div>
    </div></div>
  );
}

function Section({ id, loc, plan, notify, reloadLocations, setCurrent, connect }) {
  const P = { dashboard: Dashboard, locations: Locations, reviews: Reviews, posts: Posts, qr: MagicQR, studio: AIStudio, heatmap: HeatMap, rank: RankTracking, competitors: Competitors, billing: Billing }[id];
  return <div className="view"><P loc={loc} plan={plan} notify={notify} reloadLocations={reloadLocations} setCurrent={setCurrent} connect={connect} /></div>;
}

function useFetch(path, deps) {
  const [data, setData] = useState(null);
  useEffect(() => { let ok = true; if (!path) return; api(path).then((d) => ok && setData(d)).catch(() => ok && setData({ error: true })); return () => { ok = false; }; }, deps); // eslint-disable-line
  return data;
}

/* ---------- Dashboard ---------- */
function Dashboard({ loc }) {
  const d = useFetch(loc ? `/locations/${loc.id}/dashboard` : null, [loc?.id]);
  if (!d) return <div className="spinner" />;
  const p = d.performance;
  const cards = [['Map Impressions', p.impressions, '📍', '#5b5bd6'], ['Call Clicks', p.calls, '📞', '#0d9488'], ['Website Clicks', p.website, '🌐', '#d97706'], ['Directions', (p.directions || 0).toLocaleString(), '🧭', '#dc2626'], ['Reviews', p.reviews, '💬', '#7c3aed'], ['Avg Rating', p.rating + ' ★', '⭐', '#d9a441']];
  const medals = ['🥇', '🥈', '🥉'];
  return (<>
    <div className="biz-head">
      <div className="biz-g"><svg width="28" height="28" viewBox="0 0 48 48"><path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z" /><path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z" /><path fill="#FBBC05" d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z" /><path fill="#EA4335" d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z" /></svg></div>
      <div className="biz-info"><h2>{loc.business}</h2><p>· {loc.address}</p></div>
    </div>
    <div className="sec-head"><h2>Performance <span className="muted">Last 6 Months</span></h2></div>
    <div className="perf-grid">{cards.map(([l, v, i, c]) => <div key={l} className="perf" style={{ '--c': c }}><div className="pf-top"><span className="pf-label">{l}</span><span className="pf-ico">{i}</span></div><div className="pf-val">{v}</div></div>)}</div>
    <div className="sec-head"><h2>Recommended Actions</h2></div>
    <div className="panel" style={{ padding: '8px 24px' }}>{d.recommendations.map((r, i) => <div key={i} className="action-row"><span className="ico">{r.icon}</span><span className="a-txt"><strong>{r.title}</strong><span>{r.sub}</span></span><span className="chev">›</span></div>)}</div>
    <div className="two-col" style={{ marginTop: 26 }}>
      <div className="panel"><h3>Keyword Breakdown</h3><p className="psub">Top impressions · 6 months</p>{d.keywords.map((k, i) => <div key={i} className="rank-row">{i < 3 ? <span className="medal">{medals[i]}</span> : <span className="kw-num">{i + 1}</span>}<span className="kw-name">{k[0]}</span><span className="kw-val">{k[1]}</span></div>)}</div>
      <div className="panel"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><div><h3>Local Growth Score</h3><p className="psub">AI health across six factors</p></div><b style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--accent)' }}>{d.growth.score}</b></div><div className="score-bars" style={{ marginTop: 6 }}>{d.growth.factors.map(([n, v]) => <div key={n} className="sbar"><span>{n}</span><div className="track"><div className="fill" style={{ width: v + '%', background: v >= 80 ? '#16a34a' : v >= 65 ? accent() : '#f59e0b' }} /></div><span className="pct">{v}%</span></div>)}</div></div>
    </div>
  </>);
}

/* ---------- Locations ---------- */
function Locations({ loc, plan, notify, reloadLocations, setCurrent, connect }) {
  const [locs, setLocs] = useState([]);
  const [ranks, setRanks] = useState({});
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ name: '', category: '', address: '', keyword: '', lat: '', lng: '' });
  const load = async () => { const d = await api('/locations'); setLocs(d.locations); d.locations.forEach(async (l) => { const r = await api(`/locations/${l.id}/rank`); setRanks((x) => ({ ...x, [l.id]: r.current })); }); };
  useEffect(() => { load(); }, []);
  const save = async () => { if (!f.name || !f.lat || !f.lng || !f.keyword) return notify('Name, coords and keyword required'); try { await api('/locations', { method: 'POST', body: JSON.stringify({ ...f, lat: +f.lat, lng: +f.lng }) }); setShow(false); setF({ name: '', category: '', address: '', keyword: '', lat: '', lng: '' }); await load(); await reloadLocations(); notify('Location added'); } catch (e) { notify(e.message); } };
  const edit = async (l) => { const kw = prompt('Target keyword for ' + l.business + ':', l.keyword); if (!kw) return; await api(`/locations/${l.id}/update`, { method: 'POST', body: JSON.stringify({ keyword: kw }) }); await load(); await reloadLocations(); notify('Keyword updated'); };
  const sync = async () => { try { const r = await api('/sync', { method: 'POST' }); notify(`${r.count} profiles imported`); await load(); await reloadLocations(); } catch (e) { notify(e.message); } };
  return (<>
    <div className="view-head"><div><h1>Locations</h1><p className="sub">Your Google Business Profiles.</p></div><div style={{ display: 'flex', gap: 10 }}><button className="btn-ghost" onClick={sync}>⟳ Sync from Google</button><button className="btn-primary" onClick={() => setShow(!show)}>＋ Add location</button></div></div>
    <div className="panel"><table className="table"><thead><tr><th>Business</th><th>Category</th><th>Area</th><th>Keyword</th><th>Map rank</th><th></th></tr></thead><tbody>
      {locs.length ? locs.map((l) => <tr key={l.id}><td><strong>{l.business}</strong></td><td>{l.category || '—'}</td><td>{(l.address || '').split(',').slice(-2).join(',').trim()}</td><td className="mono">{l.keyword}</td><td>{ranks[l.id] != null ? <span className="rank-badge" style={{ background: rankColor(ranks[l.id]) }}>{rankLabel(ranks[l.id])}</span> : '…'}</td><td><button className="logout" onClick={() => edit(l)}>Edit keyword</button></td></tr>)
        : <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>No profiles yet. <a style={{ color: 'var(--accent)', cursor: 'pointer' }} onClick={connect}>Connect Google</a> or add manually.</td></tr>}
    </tbody></table></div>
    {show && <div className="panel" style={{ marginTop: 16 }}><h3>New location</h3><p className="psub">Set a target keyword — the heat map & rank tracking use it.</p>
      <div className="form-grid">
        {[['name', 'Business name'], ['category', 'Category'], ['address', 'Area / city'], ['keyword', 'Target keyword'], ['lat', 'Latitude'], ['lng', 'Longitude']].map(([k, lbl]) => <label key={k}>{lbl}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      </div><button className="btn-primary" onClick={save}>Save location</button></div>}
  </>);
}

/* ---------- Reviews ---------- */
function Reviews({ loc, notify }) {
  const d = useFetch(loc ? `/locations/${loc.id}/reviews` : null, [loc?.id]);
  if (!d) return <div className="spinner" />;
  const publish = async (id) => { const r = await api('/reviews/reply', { method: 'POST', body: JSON.stringify({ locationId: loc.id, reviewId: id }) }); notify(r.mode === 'live' ? 'Reply published' : 'Connect GBP to publish live'); };
  return (<>
    <div className="view-head"><div><h1>Reviews</h1><p className="sub">AI drafts a reply for every review.</p></div></div>
    <div className="panel">{d.reviews.map((v, i) => <div key={i} className="review-card"><div className="avatar">{(v.name || '?')[0]}</div><div className="rv-body"><div className="rv-top"><span className="rv-name">{v.name}</span><span className="stars">{'★'.repeat(v.rating)}{'☆'.repeat(5 - v.rating)}</span><span className={'sentiment ' + v.sent}>{v.sent === 'pos' ? 'Positive' : v.sent === 'neg' ? 'Negative' : 'Neutral'}</span><span className="rv-time">{v.time}</span></div><div className="rv-text">{v.text}</div><div className="rv-reply"><div className="lab">✦ AI-drafted reply</div>{v.reply}</div><div className="rv-actions"><button className="btn-primary btn-sm" onClick={() => publish(v.id)}>Approve & publish</button><button className="btn-ghost btn-sm">Edit</button></div></div></div>)}</div>
  </>);
}

/* ---------- Posts ---------- */
function Posts({ loc }) {
  const d = useFetch(loc ? `/locations/${loc.id}/posts` : null, [loc?.id]);
  if (!d) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Posts</h1><p className="sub">Scheduled and published GBP posts.</p></div></div>
    <div className="post-grid">{d.posts.map((p, i) => <div key={i} className="post-card"><div className="post-thumb">{loc.business.split(' ')[0]}</div><div className="post-body"><div className="post-type">{p.type}</div><div className="post-txt">{p.text}</div><div className="post-meta">🗓 {p.when}<span className={'post-status ' + (p.status === 'Scheduled' ? 'st-sched' : 'st-pub')}>{p.status}</span></div></div></div>)}</div>
  </>);
}

/* ---------- Magic QR ---------- */
function MagicQR({ loc }) {
  const d = useFetch(loc ? `/locations/${loc.id}/qr` : null, [loc?.id]);
  if (!d) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Magic QR</h1><p className="sub">Send happy customers to your Google review form.</p></div></div>
    <div className="qr-wrap"><div className="qr-box"><div className="qr-frame"><img src={d.dataUrl} alt="QR" /></div><div className="qr-cap">Scan to review {loc.business}</div></div>
      <div className="panel"><h3>Review request link</h3><p className="psub">Share by WhatsApp, SMS or email.</p><div className="link-box"><input className="ui" readOnly value={d.link} /><button className="btn-ghost" onClick={() => navigator.clipboard.writeText(d.link)}>Copy</button></div>
        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line)', display: 'flex', gap: 28 }}>{[['sent', d.stats.sent], ['collected', d.stats.collected], ['conversion', d.stats.conversion + '%']].map(([l, v]) => <div key={l}><span className="m-value" style={{ fontSize: 24 }}>{v}</span><div className="m-hint">{l}</div></div>)}</div></div>
    </div>
  </>);
}

/* ---------- AI Studio ---------- */
function AIStudio({ loc, notify }) {
  const [type, setType] = useState('post'); const [provider, setProvider] = useState('gemini'); const [tone, setTone] = useState(''); const [extra, setExtra] = useState(''); const [out, setOut] = useState(null); const [busy, setBusy] = useState(false);
  const gen = async () => { setBusy(true); try { const r = await api('/content', { method: 'POST', body: JSON.stringify({ provider, type, locationId: loc?.id, tone, extra }) }); setOut(r); } catch (e) { notify(e.message); } finally { setBusy(false); } };
  return (<>
    <div className="view-head"><div><h1>AI Studio</h1><p className="sub">Generate posts, offers, products & review replies.</p></div></div>
    <div className="studio">
      <div className="panel studio-form">
        <label>Content type<select value={type} onChange={(e) => setType(e.target.value)}><option value="post">Update post</option><option value="offer">Offer post</option><option value="event">Event post</option><option value="product">Product / service</option><option value="review_reply">Review reply</option></select></label>
        <label>AI provider<div className="seg">{['openai', 'gemini'].map((p) => <button key={p} className={provider === p ? 'active' : ''} onClick={() => setProvider(p)}>{p === 'openai' ? 'OpenAI' : 'Gemini'}</button>)}</div></label>
        <label>Tone<input value={tone} onChange={(e) => setTone(e.target.value)} placeholder="confident, warm" /></label>
        <label>Extra context<textarea rows="3" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="e.g. Diwali sale 20% off" /></label>
        <button className="btn-primary" disabled={busy} onClick={gen}>{busy ? 'Generating…' : 'Generate content'}</button>
      </div>
      <div className="panel studio-out"><div className="out-head"><span>Output</span><span className="out-meta">{out ? out.provider + ' · ' + out.mode : ''}</span></div>
        <div className={'out-body' + (out ? '' : ' empty')}>{out ? out.text : 'Fill the form and generate.'}</div>
        <div className="out-actions"><button className="btn-ghost" onClick={() => out && navigator.clipboard.writeText(out.text)}>Copy</button><button className="btn-ghost" onClick={async () => { if (!out) return; await api('/posts', { method: 'POST', body: JSON.stringify({ locationId: loc?.id, type, text: out.text }) }); notify('Saved to posts'); }}>Schedule post</button></div>
      </div>
    </div>
  </>);
}

/* ---------- Heat Map ---------- */
function HeatMap({ loc }) {
  const mapRef = useRef(null); const map = useRef(null); const tile = useRef(null); const layer = useRef(null);
  const [size, setSize] = useState(7); const [spacing, setSpacing] = useState(1); const [m, setM] = useState({}); const [busy, setBusy] = useState(false);
  const tileUrl = () => (getComputedStyle(document.documentElement).getPropertyValue('--map').trim() === 'dark' ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png');
  const scan = async () => {
    if (!loc) return; setBusy(true);
    try {
      const r = await api(`/locations/${loc.id}/heatmap?size=${size}&spacing=${spacing}`); setM(r.metrics);
      if (!map.current) { map.current = L.map(mapRef.current, { zoomControl: true, attributionControl: false }); tile.current = L.tileLayer(tileUrl(), { maxZoom: 19 }).addTo(map.current); }
      if (layer.current) layer.current.remove(); layer.current = L.layerGroup().addTo(map.current);
      const lats = r.cells.map((c) => c.lat), lngs = r.cells.map((c) => c.lng);
      map.current.fitBounds([[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]], { padding: [40, 40] });
      r.cells.forEach((c) => { const col = rankColor(c.rank), sz = c.rank <= 3 ? 34 : 30; L.marker([c.lat, c.lng], { icon: L.divIcon({ className: '', html: `<div class="grid-pin" style="width:${sz}px;height:${sz}px;background:${col}">${rankLabel(c.rank)}</div>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }) }).addTo(layer.current); });
      L.circleMarker([r.location.lat, r.location.lng], { radius: 6, color: accent(), weight: 2, fillColor: '#fff', fillOpacity: 1 }).addTo(layer.current);
      setTimeout(() => map.current.invalidateSize(), 100);
    } finally { setBusy(false); }
  };
  useEffect(() => { scan(); /* eslint-disable-next-line */ }, [loc?.id]);
  return (<>
    <div className="view-head"><div><h1>Geo-grid heat map</h1><p className="sub">Where you rank across your service area.</p></div>
      <div className="controls"><label>Grid<select value={size} onChange={(e) => setSize(+e.target.value)}>{[5, 7, 9, 13].map((s) => <option key={s} value={s}>{s} × {s}</option>)}</select></label><label>Spacing<select value={spacing} onChange={(e) => setSpacing(+e.target.value)}>{[0.5, 1, 2].map((s) => <option key={s} value={s}>{s} km</option>)}</select></label><button className="btn-primary" disabled={busy} onClick={scan}>{busy ? 'Scanning…' : 'Run scan'}</button></div></div>
    <div className="metrics">{[['Avg map rank', m.arp ?? '—'], ['Share of local voice', (m.solv ?? 0) + '%'], ['Coverage', (m.coverage ?? 0) + '%'], ['Grid points', m.points ?? '—']].map(([l, v]) => <div key={l} className="metric"><span className="m-label">{l}</span><span className="m-value">{v}</span></div>)}</div>
    <div className="map-wrap"><div ref={mapRef} id="map" /><div className="legend"><span className="leg-title">Rank</span><span className="chip r1">1–3</span><span className="chip r2">4–7</span><span className="chip r3">8–10</span><span className="chip r4">11–15</span><span className="chip r5">16+</span></div></div>
  </>);
}

/* ---------- Rank Tracking ---------- */
function RankTracking({ loc }) {
  const cvRef = useRef(null); const chart = useRef(null);
  const d = useFetch(loc ? `/locations/${loc.id}/rank` : null, [loc?.id]);
  useEffect(() => {
    if (!d || !cvRef.current) return; const ac = accent();
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(cvRef.current, { type: 'line', data: { labels: d.series.map((p) => p.date.slice(5)), datasets: [{ data: d.series.map((p) => p.rank), borderColor: ac, backgroundColor: ac + '22', fill: true, tension: 0.35, pointRadius: 3, pointBackgroundColor: ac, borderWidth: 2 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { reverse: true, min: 1, suggestedMax: 20, ticks: { stepSize: 3, color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,.15)' }, title: { display: true, text: 'Rank (lower = better)', color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } } } });
    return () => chart.current && chart.current.destroy();
  }, [d]);
  if (!d) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Rank tracking</h1><p className="sub">Centre-point position over time.</p></div></div>
    <div className="metrics"><div className="metric"><span className="m-label">Current rank</span><span className="m-value">{rankLabel(d.current)}</span></div><div className="metric"><span className="m-label">Keyword</span><span className="m-value mono">{loc.keyword}</span></div></div>
    <div className="panel"><canvas ref={cvRef} height="110" /></div>
  </>);
}

/* ---------- Competitors ---------- */
function Competitors({ loc }) {
  const d = useFetch(loc ? `/locations/${loc.id}/competitors` : null, [loc?.id]);
  if (!d) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Competitor alignment</h1><p className="sub">Businesses winning the local pack near you.</p></div></div>
    <div className="panel"><table className="table"><thead><tr><th>#</th><th>Business</th><th>Avg rank</th><th>Appearances</th><th>Rating</th><th>Reviews</th></tr></thead><tbody>
      {d.competitors.map((c, i) => <tr key={i}><td className="mono">{i + 1}</td><td><strong>{c.name}</strong></td><td><span className="rank-badge" style={{ background: rankColor(Math.round(c.avgRank)) }}>{c.avgRank}</span></td><td className="mono">{c.appearances}</td><td>{c.rating ? c.rating + ' ★' : '—'}</td><td className="mono">{c.reviews ?? '—'}</td></tr>)}
    </tbody></table></div>
  </>);
}

/* ---------- Billing ---------- */
function Billing({ plan }) {
  const d = useFetch('/plans', []);
  const me = useFetch('/auth/me', []);
  if (!d || !me) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Plan & Billing</h1><p className="sub">Your current plan is <strong style={{ color: 'var(--accent)' }}>{me.plan?.name}</strong>. Contact your account manager to upgrade.</p></div></div>
    <div className="plan-grid" style={{ margin: 0, maxWidth: '100%', padding: 0 }}>
      {d.plans.map((p) => <div key={p.id} className={'plan' + (p.id === plan ? ' featured' : '')}><h3>{p.name}{p.id === plan && <span className="badge active" style={{ marginLeft: 8 }}>Current</span>}</h3><div className="price">₹{p.price.toLocaleString()}<small>/mo</small></div><ul>{p.features.map((f, i) => <li key={i}>{f}</li>)}</ul></div>)}
    </div>
  </>);
}
