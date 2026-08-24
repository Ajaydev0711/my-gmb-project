import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Landing() {
  const nav = useNavigate();
  const [plans, setPlans] = useState([]);
  useEffect(() => { api('/plans').then((d) => setPlans(d.plans)).catch(() => {}); }, []);
  return (
    <div className="landing">
      <nav className="lnav">
        <div className="brand"><div className="brand-mark">M4b</div><div className="brand-text"><strong>M4b Local</strong><span>by Made4Brand</span></div></div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          <button className="btn-ghost" onClick={() => nav('/login')}>Log in</button>
          <button className="btn-primary" onClick={() => nav('/register')}>Get started</button>
        </div>
      </nav>
      <div className="lhero">
        <div>
          <h1>Rank higher on Google Maps. Automate your Business Profile.</h1>
          <p>Heat-map rank tracking, AI review replies, auto-posting and competitor insight — for every one of your locations, in one dashboard.</p>
          <div className="cta">
            <button className="btn-primary" onClick={() => nav('/register')}>Start free</button>
            <button className="btn-ghost" onClick={() => nav('/login')}>I have an account</button>
          </div>
        </div>
      </div>
      <div className="plan-grid">
        {plans.map((p) => (
          <div key={p.id} className={'plan' + (p.id === 'pro' ? ' featured' : '')}>
            <h3>{p.name}</h3>
            <div className="price">₹{p.price.toLocaleString()}<small>/mo</small></div>
            <ul>{p.features.map((f, i) => <li key={i}>{f}</li>)}</ul>
            <button className={p.id === 'pro' ? 'btn-primary' : 'btn-ghost'} style={{ width: '100%' }} onClick={() => nav('/register')}>Choose {p.name}</button>
          </div>
        ))}
      </div>
      <div style={{ textAlign: 'center', padding: '30px', color: 'var(--muted)', fontSize: 13 }}>© Made4Brand · M4b Local</div>
    </div>
  );
}
