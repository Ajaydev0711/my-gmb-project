import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async () => { setErr(''); setBusy(true); try { const u = await login(email, password); nav(u.role === 'admin' ? '/admin' : '/app'); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <div className="auth-wrap"><div className="auth-card">
      <div className="brand"><div className="brand-mark">M4b</div><div className="brand-text"><strong>M4b Local</strong><span>by Made4Brand</span></div></div>
      <h1>Welcome back</h1><p className="sub">Log in to your dashboard</p>
      {err && <div className="auth-err">{err}</div>}
      <div className="field"><label>Email</label><input value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="you@business.com" /></div>
      <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="••••••••" /></div>
      <button className="btn-primary auth-btn" disabled={busy} onClick={submit}>{busy ? 'Signing in…' : 'Log in'}</button>
      <div className="auth-alt">No account? <Link to="/register">Create one</Link></div>
    </div></div>
  );
}
