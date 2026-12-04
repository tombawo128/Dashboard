import { useState } from 'react';
import { Activity, CheckCircle2, Sparkles, ShoppingBag } from 'lucide-react';

async function derive(password, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/.{1,2}/g).map(v => parseInt(v, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
  return {
    salt: Array.from(salt, v => v.toString(16).padStart(2, '0')).join(''),
    hash: Array.from(new Uint8Array(bits), v => v.toString(16).padStart(2, '0')).join('')
  };
}
function accounts() {
  try { return JSON.parse(localStorage.getItem('dashboard_accounts') || '[]'); }
  catch { return []; }
}
export default function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const normalized = email.trim().toLowerCase();
      const list = accounts().filter(a => a.email !== 'demo@dashboard.local');
      if (mode === 'register') {
        const systemSettings = (() => { try { return JSON.parse(localStorage.getItem('dashboard_system_settings') || '{}'); } catch { return {}; } })();
        if (systemSettings.allowRegistration === false) throw new Error('Customer registration is currently closed. Please contact the business.');
        if (name.trim().length < 2) throw new Error('Enter your full name.');
        if (password.length < 8) throw new Error('Use a password with at least 8 characters.');
        if (password !== confirm) throw new Error('Your passwords do not match.');
        if (list.some(a => a.email === normalized)) throw new Error('An account with this email already exists.');
        const result = await derive(password);
        const account = { id: crypto.randomUUID(), name: name.trim(), email: normalized, role: 'customer', status: 'active', ...result, createdAt: new Date().toISOString() };
        localStorage.setItem('dashboard_accounts', JSON.stringify([account, ...list]));
        const customers = (() => { try { return JSON.parse(localStorage.getItem('dashboard_shared_customers') || '[]'); } catch { return []; } })();
        if (!customers.some(customer => customer.email?.toLowerCase() === normalized)) localStorage.setItem('dashboard_shared_customers', JSON.stringify([{ id: account.id, name: account.name, email: account.email, phone: '', joined: new Date().toISOString().slice(0, 10), status: 'Active' }, ...customers]));
        onLogin({ id: account.id, name: account.name, email: account.email, role: account.role || 'customer', permissions: account.permissions || { customers: true, sales: true, reports: true } });
      } else {
        const account = list.find(a => a.email === normalized);
        if (!account) throw new Error('No account found. Create an account first.');
        if (account.status === 'inactive') throw new Error('This account has been deactivated. Contact an administrator.');
        const systemSettings = (() => { try { return JSON.parse(localStorage.getItem('dashboard_system_settings') || '{}'); } catch { return {}; } })();
        if (systemSettings.maintenanceMode && account.role !== 'admin') throw new Error('The system is under maintenance. Please try again later.');
        const result = await derive(password, account.salt);
        if (result.hash !== account.hash) throw new Error('Incorrect email or password.');
        onLogin({ id: account.id, name: account.name, email: account.email, role: account.role || 'user', permissions: account.permissions || { customers: true, sales: true, reports: true } });
      }
    } catch (err) { setError(err.message || 'Unable to continue. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="auth-shell">
    <aside className="auth-aside">
      <div className="auth-brand"><div className="brand-mark"><Activity size={21}/></div><div><strong>dashboard</strong><small>CUSTOMER ACCOUNT</small></div></div>
      <div className="auth-pitch"><span className="banner-kicker"><Sparkles size={14}/> YOUR BUSINESS, IN FOCUS</span><h1>Make space for<br/>better business.</h1><p>Stay connected to your purchases, payment updates and account details.</p>
        <div className="auth-feature"><CheckCircle2 size={17}/> View your purchases in one place</div>
        <div className="auth-feature"><CheckCircle2 size={17}/> Track payment status and history</div>
        <div className="auth-feature"><CheckCircle2 size={17}/> Manage your personal customer profile</div>
      </div><span className="auth-aside-foot">Your business relationship, made simpler.</span>
    </aside>
    <main className="auth-main"><form className="auth-card" onSubmit={submit}>
      <div className="auth-mobile-brand"><div className="brand-mark"><Activity size={20}/></div><b>dashboard</b></div>
      <span className="auth-overline">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
      <h2>{mode === 'login' ? 'Welcome back' : 'Create a customer account'}</h2>
      <p className="auth-subtitle">{mode === 'login' ? 'Sign in to view your purchases and manage your customer profile.' : 'Create a customer account to view your purchases and payment updates.'}</p>
      {mode === 'register' && <label>Full name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" required/></label>}
      <label>Email address<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required/></label>
      <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} required minLength={8}/></label>
      {mode === 'register' && <label>Confirm password<input type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Re-enter your password" required minLength={8}/></label>}
      {error && <div className="auth-error">{error}</div>}
      <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      <div className="auth-switch">{mode === 'login' ? "Don't have an account?" : 'Already have an account?'}<button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create customer account' : 'Sign in'}</button></div>
    </form><span className="auth-legal">Customer portal access is currently stored in this browser only.</span></main>
  </div>;
}
