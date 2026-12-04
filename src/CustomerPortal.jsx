import { useMemo, useState } from 'react';
import { Activity, LayoutDashboard, ShoppingBag, UserRound, CircleHelp, LogOut, Search, CreditCard, Clock3, CheckCircle2, Package, ArrowUpRight, Mail, Phone, Save } from 'lucide-react';

const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
const money = (amount, currency) => new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);
const nav = [['Overview', LayoutDashboard], ['My purchases', ShoppingBag], ['My profile', UserRound], ['Help & support', CircleHelp]];

export default function CustomerPortal({ session, onLogout }) {
  const [page, setPage] = useState('Overview');
  const [name, setName] = useState(session.name || '');
  const [email, setEmail] = useState(session.email || '');
  const [phone, setPhone] = useState(() => read('dashboard_shared_customers', []).find(c => c.id === session.id || c.email?.toLowerCase() === session.email?.toLowerCase())?.phone || '');
  const [notice, setNotice] = useState('');
  const currency = read('dashboard_system_settings', {}).currency || 'RWF';
  const purchases = useMemo(() => read('dashboard_shared_sales', []).filter(s => String(s.customer || '').trim().toLowerCase() === String(session.name || '').trim().toLowerCase()).sort((a,b) => String(b.date).localeCompare(String(a.date))), [session.name]);
  const paid = purchases.filter(p => p.status === 'Paid').reduce((sum,p) => sum + Number(p.amount || 0), 0);
  const pending = purchases.filter(p => p.status === 'Pending').reduce((sum,p) => sum + Number(p.amount || 0), 0);
  const saveProfile = e => {
    e.preventDefault();
    const cleanName = name.trim(), cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2 || !cleanEmail.includes('@')) { setNotice('Enter a valid name and email address.'); return; }
    const accounts = read('dashboard_accounts', []);
    if (accounts.some(a => a.id !== session.id && a.email?.toLowerCase() === cleanEmail)) { setNotice('That email address is already in use.'); return; }
    localStorage.setItem('dashboard_accounts', JSON.stringify(accounts.map(a => a.id === session.id ? { ...a, name: cleanName, email: cleanEmail } : a)));
    const customers = read('dashboard_shared_customers', []);
    localStorage.setItem('dashboard_shared_customers', JSON.stringify(customers.map(c => c.id === session.id || c.email?.toLowerCase() === session.email?.toLowerCase() ? { ...c, name: cleanName, email: cleanEmail, phone: phone.trim() } : c)));
    const sales = read('dashboard_shared_sales', []);
    localStorage.setItem('dashboard_shared_sales', JSON.stringify(sales.map(s => String(s.customer || '').trim().toLowerCase() === String(session.name || '').trim().toLowerCase() ? { ...s, customer: cleanName } : s)));
    localStorage.setItem('dashboard_session', JSON.stringify({ ...session, name: cleanName, email: cleanEmail }));
    setNotice('Your profile has been updated. Sign in again next time using your updated email.');
  };
  const title = page === 'Overview' ? 'Your account overview' : page;
  return <div className="customer-shell">
    <aside className="customer-sidebar">
      <div className="customer-brand"><span className="customer-brand-mark"><Activity size={19}/></span><span><b>dashboard</b><small>CUSTOMER PORTAL</small></span></div>
      <div className="customer-nav-label">YOUR ACCOUNT</div>
      <nav>{nav.map(([label, Icon]) => <button key={label} className={page === label ? 'active' : ''} onClick={() => setPage(label)}><Icon size={17}/>{label}</button>)}</nav>
      <div className="customer-sidebar-bottom"><div className="customer-mini-profile"><span>{(session.name || 'C').slice(0,1).toUpperCase()}</span><div><b>{session.name}</b><small>Customer account</small></div></div><button className="customer-logout" onClick={onLogout}><LogOut size={16}/> Sign out</button></div>
    </aside>
    <main className="customer-main">
      <header className="customer-topbar"><div><span>Customer portal</span><b>/ {title}</b></div><div className="customer-top-user"><span>{(session.name || 'C').slice(0,1).toUpperCase()}</span>{session.name}</div></header>
      <div className="customer-content">
        <div className="customer-heading"><div><span className="customer-eyebrow">YOUR PERSONAL SPACE</span><h1>{title}</h1><p>View your purchases, payment updates and account information.</p></div>{page === 'My purchases' && <div className="customer-search-icon"><Search size={17}/></div>}</div>
        {page === 'Overview' && <>
          <section className="customer-welcome"><div><span>WELCOME BACK</span><h2>Hello, {session.name?.split(' ')[0] || 'there'}.</h2><p>Here’s a quick look at your activity with the business.</p><button onClick={() => setPage('My purchases')}>View my purchases <ArrowUpRight size={15}/></button></div><div className="customer-welcome-art"><ShoppingBag size={62}/></div></section>
          <section className="customer-metrics">
            <article><span><Package size={17}/></span><small>Total purchases</small><strong>{purchases.length}</strong><em>Recorded transactions</em></article>
            <article><span><CheckCircle2 size={17}/></span><small>Paid</small><strong>{money(paid,currency)}</strong><em>{purchases.filter(p=>p.status==='Paid').length} completed payments</em></article>
            <article><span><Clock3 size={17}/></span><small>Outstanding</small><strong>{money(pending,currency)}</strong><em>{purchases.filter(p=>p.status==='Pending').length} pending payments</em></article>
          </section>
          <section className="customer-panel"><div className="customer-panel-head"><div><h2>Recent purchases</h2><p>Your latest recorded transactions.</p></div><button onClick={() => setPage('My purchases')}>View all <ArrowUpRight size={14}/></button></div><PurchaseTable purchases={purchases.slice(0,5)} currency={currency}/></section>
          <section className="customer-bottom-grid"><div className="customer-panel customer-shortcut"><span><UserRound size={19}/></span><div><h3>Keep your details up to date</h3><p>Review your name, email address and phone number.</p><button onClick={() => setPage('My profile')}>Manage profile <ArrowUpRight size={14}/></button></div></div><div className="customer-panel customer-shortcut"><span><CircleHelp size={19}/></span><div><h3>Need assistance?</h3><p>Find guidance on purchases and payment updates.</p><button onClick={() => setPage('Help & support')}>Visit help centre <ArrowUpRight size={14}/></button></div></div></section>
        </>}
        {page === 'My purchases' && <section className="customer-panel"><div className="customer-panel-head"><div><h2>Purchase history</h2><p>All purchases recorded against your customer account.</p></div><span className="customer-count">{purchases.length} records</span></div><PurchaseTable purchases={purchases} currency={currency}/></section>}
        {page === 'My profile' && <section className="customer-panel customer-profile-panel"><div className="customer-profile-intro"><span><UserRound size={22}/></span><div><h2>Personal information</h2><p>Keep your contact details accurate so the business can reach you.</p></div></div><form onSubmit={saveProfile} className="customer-profile-form"><label>Full name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2}/></label><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Phone number<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+250 7xx xxx xxx"/></label><label>Account type<input value="Customer" readOnly/></label>{notice && <p className="customer-notice">{notice}</p>}<button className="customer-primary" type="submit"><Save size={16}/> Save changes</button></form></section>}
        {page === 'Help & support' && <section className="customer-help-grid"><article className="customer-panel"><span><ShoppingBag size={21}/></span><h2>Purchases</h2><p>Your purchase history shows transactions recorded using your customer account name. If a transaction is missing, contact the business and confirm the name used when the sale was recorded.</p></article><article className="customer-panel"><span><CreditCard size={21}/></span><h2>Payment status</h2><p>Paid means the business has marked the transaction as paid. Pending means payment is still outstanding. Contact the business directly to confirm payment details.</p></article><article className="customer-panel"><span><Mail size={21}/></span><h2>Account details</h2><p>You can update your contact information from My profile. For payment corrections or purchase questions, speak with the business administrator.</p></article></section>}
        <footer className="customer-footer">Your customer account · Information available in this browser</footer>
      </div>
    </main>
  </div>;
}
function PurchaseTable({ purchases, currency }) {
  if (!purchases.length) return <div className="customer-empty"><ShoppingBag size={24}/><b>No purchases yet</b><span>Your purchase history will appear here when the business records a sale against your account.</span></div>;
  return <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Purchase</th><th>Date</th><th>Amount</th><th>Payment status</th></tr></thead><tbody>{purchases.map(p=><tr key={p.id}><td><b>{p.description || 'Purchase'}</b><small>Reference #{String(p.id).slice(-8)}</small></td><td>{p.date || '—'}</td><td><strong>{money(p.amount,currency)}</strong></td><td><span className={'customer-status '+(p.status === 'Paid' ? 'paid' : 'pending')}>{p.status || 'Pending'}</span></td></tr>)}</tbody></table></div>;
}
