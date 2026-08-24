import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState(''); const [name, setName] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async () => { setErr(''); setBusy(true); try { await register(email, name, password); nav('/app'); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <div className="auth-wrap"><div className="auth-card">
      <div className="brand"><div className="brand-mark">M4b</div><div className="brand-text"><strong>M4b Local</strong><span>by Made4Brand</span></div></div>
      <h1>Create your account</h1><p className="sub">Start managing your Business Profile</p>
      {err && <div className="auth-err">{err}</div>}
      <div className="field"><label>Business / your name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ravi Kirana Store" /></div>
      <div className="field"><label>Email</label><input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.com" /></div>
      <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="6+ characters" /></div>
      <button className="btn-primary auth-btn" disabled={busy} onClick={submit}>{busy ? 'Creating…' : 'Create account'}</button>
      <div className="auth-alt">Already have an account? <Link to="/login">Log in</Link></div>
    </div></div>
  );
}
