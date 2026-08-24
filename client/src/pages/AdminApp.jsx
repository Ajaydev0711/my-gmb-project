import React, { useEffect, useState } from 'react';
import { api, getTheme, setTheme } from '../api.js';
import { useAuth } from '../auth.jsx';

const NAV = [['overview', 'Overview'], ['clients', 'Clients'], ['plans', 'Plans']];

export default function AdminApp() {
  const { user, logout } = useAuth();
  const [section, setSection] = useState('overview');
  const [selected, setSelected] = useState(null);
  const [theme, setTh] = useState(getTheme());
  const changeTheme = (t) => { setTheme(t); setTh(t); };

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand"><div className="brand-mark">M4b</div><div className="brand-text"><strong>M4b Admin</strong><span>Made4Brand</span></div></div>
        <nav className="nav">
          <div className="nav-sec">Administration</div>
          {NAV.map(([id, label]) => <button key={id} className={'nav-item' + (section === id && !selected ? ' active' : '')} onClick={() => { setSection(id); setSelected(null); }}><span className="dot" /><span>{label}</span></button>)}
        </nav>
      </aside>
      <main className="main">
        <header className="topbar">
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--text)', fontSize: 16 }}>Admin Console</div>
          <div className="account">
            <div className="user-chip"><div className="av">{(user.name || 'A')[0]}</div><div><div className="nm">{user.name}</div><div className="em">{user.email}</div></div></div>
            <button className="logout" onClick={logout}>Logout</button>
          </div>
          <div className="theme-pick"><label>Theme</label><select className="ui" value={theme} onChange={(e) => changeTheme(e.target.value)}><option value="colorful">Colorful</option><option value="classic">Classic</option><option value="normal">Normal</option><option value="aurora">Aurora</option></select></div>
        </header>
        <div className="view">
          {selected ? <ClientDetail id={selected} onBack={() => setSelected(null)} />
            : section === 'overview' ? <Overview />
            : section === 'clients' ? <Clients onOpen={setSelected} />
            : <Plans />}
        </div>
      </main>
    </div>
  );
}

function Overview() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/admin/overview').then(setD).catch(() => {}); }, []);
  if (!d) return <div className="spinner" />;
  const cards = [['Total clients', d.totalClients, '#5b5bd6'], ['Active', d.active, '#16a34a'], ['Google connected', d.connected, '#0d9488'], ['MRR', '₹' + d.mrr.toLocaleString(), '#a855f7']];
  return (<>
    <div className="view-head"><div><h1>Overview</h1><p className="sub">Your client base at a glance.</p></div></div>
    <div className="admin-grid">{cards.map(([l, v, c]) => <div key={l} className="perf" style={{ '--c': c }}><div className="pf-top"><span className="pf-label">{l}</span></div><div className="pf-val">{v}</div></div>)}</div>
    <div className="panel"><h3>Clients by plan</h3><div className="score-bars" style={{ marginTop: 14 }}>
      {[['Free', d.byPlan.free], ['Pro', d.byPlan.pro], ['Agency', d.byPlan.agency]].map(([n, v]) => <div key={n} className="sbar"><span>{n}</span><div className="track"><div className="fill" style={{ width: (d.totalClients ? (v / d.totalClients) * 100 : 0) + '%', background: 'var(--accent)' }} /></div><span className="pct">{v}</span></div>)}
    </div></div>
  </>);
}

function Clients({ onOpen }) {
  const [clients, setClients] = useState(null);
  const reload = () => api('/admin/clients').then((d) => setClients(d.clients)).catch(() => setClients([]));
  useEffect(() => { reload(); }, []);
  const setPlan = async (id, plan) => { await api(`/admin/clients/${id}/plan`, { method: 'POST', body: JSON.stringify({ plan }) }); reload(); };
  const toggle = async (c) => { await api(`/admin/clients/${c.id}/status`, { method: 'POST', body: JSON.stringify({ status: c.status === 'active' ? 'suspended' : 'active' }) }); reload(); };
  if (!clients) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Clients</h1><p className="sub">{clients.length} registered. Click a row to see their businesses.</p></div></div>
    <div className="panel"><table className="table"><thead><tr><th>Client</th><th>Email</th><th>Locations</th><th>GBP</th><th>Plan</th><th>Status</th><th></th></tr></thead><tbody>
      {clients.map((c) => <tr key={c.id} className="row-click"><td onClick={() => onOpen(c.id)}><strong>{c.name}</strong></td><td onClick={() => onOpen(c.id)}>{c.email}</td><td onClick={() => onOpen(c.id)} className="mono">{c.locationCount}</td><td onClick={() => onOpen(c.id)}>{c.gbpConnected ? <span className="badge active">Connected</span> : <span className="badge free">—</span>}</td>
        <td><select className="mini" value={c.plan} onChange={(e) => setPlan(c.id, e.target.value)}><option value="free">Free</option><option value="pro">Pro</option><option value="agency">Agency</option></select></td>
        <td><span className={'badge ' + c.status}>{c.status}</span></td>
        <td><button className="logout" onClick={() => toggle(c)}>{c.status === 'active' ? 'Suspend' : 'Activate'}</button></td></tr>)}
      {!clients.length && <tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--muted)', padding: 26 }}>No clients registered yet.</td></tr>}
    </tbody></table></div>
  </>);
}

function ClientDetail({ id, onBack }) {
  const [d, setD] = useState(null);
  useEffect(() => { api('/admin/clients/' + id).then(setD).catch(() => {}); }, [id]);
  if (!d) return <div className="spinner" />;
  const c = d.client;
  return (<>
    <div className="view-head"><div><a className="link" onClick={onBack} style={{ cursor: 'pointer' }}>← Back to clients</a><h1 style={{ marginTop: 6 }}>{c.name}</h1><p className="sub">{c.email} · <span className={'badge ' + c.plan}>{c.plan}</span> · <span className={'badge ' + c.status}>{c.status}</span></p></div></div>
    <div className="admin-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
      <div className="perf" style={{ '--c': '#5b5bd6' }}><div className="pf-label">Locations</div><div className="pf-val">{d.locations.length}</div></div>
      <div className="perf" style={{ '--c': '#0d9488' }}><div className="pf-label">Google connected</div><div className="pf-val">{c.gbpConnected ? 'Yes' : 'No'}</div></div>
      <div className="perf" style={{ '--c': '#a855f7' }}><div className="pf-label">Plan value</div><div className="pf-val">{d.plan?.name}</div></div>
    </div>
    <div className="panel"><h3>Their businesses</h3><p className="psub">Locations this client manages in M4b Local.</p>
      <table className="table"><thead><tr><th>Business</th><th>Category</th><th>Area</th><th>Keyword</th></tr></thead><tbody>
        {d.locations.length ? d.locations.map((l) => <tr key={l.id}><td><strong>{l.business}</strong></td><td>{l.category || '—'}</td><td>{(l.address || '').split(',').slice(-2).join(',').trim() || '—'}</td><td className="mono">{l.keyword}</td></tr>)
          : <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>No businesses yet — client hasn't connected or added any.</td></tr>}
      </tbody></table></div>
  </>);
}

function Plans() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/plans').then(setD).catch(() => {}); }, []);
  if (!d) return <div className="spinner" />;
  return (<>
    <div className="view-head"><div><h1>Plans</h1><p className="sub">The plans clients can be assigned.</p></div></div>
    <div className="plan-grid" style={{ margin: 0, maxWidth: '100%', padding: 0 }}>
      {d.plans.map((p) => <div key={p.id} className={'plan' + (p.id === 'pro' ? ' featured' : '')}><h3>{p.name}</h3><div className="price">₹{p.price.toLocaleString()}<small>/mo</small></div><ul>{p.features.map((f, i) => <li key={i}>{f}</li>)}</ul><div className="psub">Max locations: <strong>{p.maxLocations}</strong></div></div>)}
    </div>
  </>);
}
