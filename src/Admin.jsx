import { useState } from 'react';
import { Activity, Users, ShieldCheck, Database, LogOut, Search, Plus, Pencil, UserX, UserCheck, LayoutDashboard, BriefcaseBusiness, ShoppingBag, ClipboardList, FileText, Settings, X, Download, CheckCircle2 } from 'lucide-react';

const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const getAccounts = () => read('dashboard_accounts', []);
const getShared = (kind) => {
  const shared = localStorage.getItem('dashboard_shared_' + kind);
  if (shared) return read('dashboard_shared_' + kind, []);
  return getAccounts().flatMap(account => read('dashboard_' + account.id + '_' + kind, []));
};
const money = (amount, currency = 'RWF') => new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
  return { salt: Array.from(salt, v => v.toString(16).padStart(2, '0')).join(''), hash: Array.from(new Uint8Array(bits), v => v.toString(16).padStart(2, '0')).join('') };
}
const styles = {
  shell: { minHeight: '100vh', background: '#f5f6fa', color: '#202232', fontFamily: 'inherit' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '18px 5%', background: '#23212c', color: 'white' },
  main: { maxWidth: 1320, margin: 'auto', padding: '30px 5%' },
  card: { background: 'white', padding: 20, borderRadius: 14, border: '1px solid #ecebf2', minWidth: 0 },
  button: { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 13px', border: '1px solid #dedee8', borderRadius: 8, background: 'white', cursor: 'pointer', color: '#38384d' },
  primary: { background: '#7568d8', color: 'white', borderColor: '#7568d8' },
  field: { width: '100%', minWidth: 0, boxSizing: 'border-box', padding: '10px 11px', border: '1px solid #dedee8', borderRadius: 8, background: 'white', color: '#29293d' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', whiteSpace: 'nowrap' },
  cell: { padding: '12px 10px', borderBottom: '1px solid #eeeef3', fontSize: 13 },
  muted: { color: '#85859a', fontSize: 12 }
};
function Panel({ title, description, action, children }) {
  return <section style={{ ...styles.card, marginTop: 18 }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}><div><h2 style={{ margin: 0, fontSize: 17 }}>{title}</h2>{description && <p style={{ ...styles.muted, margin: '5px 0 0' }}>{description}</p>}</div>{action}</div>{children}</section>;
}
export default function AdminPanel({ session, onLogout }) {
  const [accounts, setAccounts] = useState(getAccounts);
  const [customers, setCustomers] = useState(() => getShared('customers'));
  const [sales, setSales] = useState(() => getShared('sales'));
  const [tasks, setTasks] = useState(() => read('dashboard_admin_tasks', []));
  const [settings, setSettings] = useState(() => read('dashboard_system_settings', { businessName: 'Dashboard Business', currency: 'RWF', allowRegistration: true, maintenanceMode: false }));
  const [page, setPage] = useState('Overview');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [taskForm, setTaskForm] = useState({ title: '', due: '', priority: 'Medium', assignedTo: '' });
  const refresh = () => setAccounts(getAccounts());
  const notify = message => { setToast(message); window.setTimeout(() => setToast(''), 2800); };
  const activeStaff = accounts.filter(a => a.role === 'user' && a.status !== 'inactive');
  const activeCustomers = customers.filter(c => c.status !== 'Archived');
  const paid = sales.filter(s => s.status === 'Paid').reduce((sum, s) => sum + Number(s.amount || 0), 0);
  const pending = sales.filter(s => s.status === 'Pending').reduce((sum, s) => sum + Number(s.amount || 0), 0);
  const nav = [['Overview', LayoutDashboard], ['Customers', Users], ['Sales', ShoppingBag], ['Tasks', ClipboardList], ['Staff', BriefcaseBusiness], ['User accounts', ShieldCheck], ['Reports', FileText], ['System settings', Settings]];
  const visibleAccounts = accounts.filter(a => a.role !== 'customer' && (a.name + ' ' + a.email).toLowerCase().includes(query.toLowerCase()));
  const visibleCustomers = customers.filter(c => (c.name + ' ' + c.email).toLowerCase().includes(query.toLowerCase()));
  const visibleSales = sales.filter(s => (s.customer + ' ' + s.description + ' ' + s.status).toLowerCase().includes(query.toLowerCase()));
  const persistCustomers = next => { setCustomers(next); write('dashboard_shared_customers', next); };
  const persistSales = next => { setSales(next); write('dashboard_shared_sales', next); };
  const persistTasks = next => { setTasks(next); write('dashboard_admin_tasks', next); };
  const updateAccount = (id, patch) => {
    const next = getAccounts().map(a => a.id === id ? { ...a, ...patch } : a);
    write('dashboard_accounts', next); setAccounts(next);
  };
  const createAccount = async e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name') || '').trim();
    const email = String(form.get('email') || '').trim().toLowerCase();
    const password = String(form.get('password') || '');
    const role = String(form.get('role') || 'user');
    if (name.length < 2 || password.length < 8) return notify('Enter a name and a password of at least 8 characters.');
    if (getAccounts().some(a => a.email === email)) return notify('An account with this email already exists.');
    const credentials = await hashPassword(password);
    const account = { id: crypto.randomUUID(), name, email, role: role === 'admin' ? 'admin' : 'user', status: 'active', permissions: { customers: true, sales: true, reports: true }, ...credentials, createdAt: new Date().toISOString() };
    const next = [account, ...getAccounts()];
    write('dashboard_accounts', next); setAccounts(next); setShowCreate(false); notify('Account created successfully.');
  };
  const deactivate = account => {
    if (account.id === session.id) return notify('You cannot deactivate your own account.');
    if (!confirm('Deactivate ' + account.name + '? They will no longer be able to sign in.')) return;
    updateAccount(account.id, { status: 'inactive' }); notify('Account deactivated.');
  };
  const activate = account => { updateAccount(account.id, { status: 'active' }); notify('Account reactivated.'); };
  const editAccount = account => {
    const name = prompt('Staff name', account.name || '');
    if (name === null) return;
    const email = prompt('Email address', account.email || '');
    if (email === null) return;
    if (name.trim().length < 2 || !email.includes('@')) return notify('Enter a valid name and email.');
    const duplicate = getAccounts().some(a => a.id !== account.id && a.email === email.trim().toLowerCase());
    if (duplicate) return notify('That email address is already in use.');
    updateAccount(account.id, { name: name.trim(), email: email.trim().toLowerCase() }); notify('Account details updated.');
  };
  const changePermission = (account, permission) => {
    const permissions = { customers: true, sales: true, reports: true, ...(account.permissions || {}) };
    updateAccount(account.id, { permissions: { ...permissions, [permission]: !permissions[permission] } });
  };
  const addCustomer = e => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const item = { id: crypto.randomUUID(), name: String(f.get('name')).trim(), email: String(f.get('email')).trim(), phone: String(f.get('phone') || ''), joined: new Date().toISOString().slice(0, 10), status: 'Active' };
    persistCustomers([item, ...customers]); e.currentTarget.reset(); notify('Customer added.');
  };
  const editCustomer = customer => {
    const name = prompt('Customer name', customer.name); if (name === null) return;
    const email = prompt('Email address', customer.email); if (email === null) return;
    const phone = prompt('Phone number', customer.phone || ''); if (phone === null) return;
    if (!name.trim() || !email.includes('@')) return notify('Enter a valid customer name and email.');
    persistCustomers(customers.map(c => c.id === customer.id ? { ...c, name: name.trim(), email: email.trim(), phone: phone.trim() } : c)); notify('Customer updated.');
  };
  const addTask = e => {
    e.preventDefault(); if (!taskForm.title.trim() || !taskForm.assignedTo) return notify('Choose a staff member and enter a task.');
    const staff = accounts.find(a => a.id === taskForm.assignedTo);
    const task = { id: crypto.randomUUID(), title: taskForm.title.trim(), due: taskForm.due, priority: taskForm.priority, done: false, assignedTo: staff.id, assignedName: staff.name, createdAt: new Date().toISOString() };
    persistTasks([task, ...tasks]); setTaskForm({ title: '', due: '', priority: 'Medium', assignedTo: '' }); notify('Task assigned to ' + staff.name + '.');
  };
  const exportCSV = (rows, filename) => {
    if (!rows.length) return notify('There is no data to export.');
    const keys = Object.keys(rows[0]); const csv = [keys.join(','), ...rows.map(row => keys.map(key => '"' + String(row[key] ?? '').replaceAll('"', '""') + '"').join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = filename; a.click(); URL.revokeObjectURL(a.href);
  };
  const saveSettings = e => { e.preventDefault(); write('dashboard_system_settings', settings); notify('System settings saved.'); };
  return <div style={styles.shell}>
    <header style={styles.header}><div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Activity/><div><b>Dashboard Administration</b><small style={{ display: 'block', opacity: .65 }}>FULL SYSTEM ACCESS</small></div></div><div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ fontSize: 12 }}>{session.name || session.email}</span><button style={{ ...styles.button, background: 'transparent', color: 'white', borderColor: '#ffffff55' }} onClick={onLogout}><LogOut size={16}/> Sign out</button></div></header>
    <main style={styles.main}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 14, flexWrap: 'wrap' }}><div><p style={{ ...styles.muted, letterSpacing: 1.2, textTransform: 'uppercase' }}>Administration / {page}</p><h1 style={{ margin: '5px 0', fontSize: 28 }}>{page === 'Overview' ? 'Business overview' : page}</h1><p style={styles.muted}>Manage business information, staff access and system operations. Customer accounts are created through the public customer registration page.</p></div><button style={{ ...styles.button, ...styles.primary }} onClick={() => setShowCreate(true)}><Plus size={16}/> Create staff account</button></div>
      <nav style={{ display: 'flex', gap: 7, flexWrap: 'wrap', margin: '22px 0' }}>{nav.map(([label, Icon]) => <button key={label} onClick={() => { setPage(label); setQuery(''); }} style={{ ...styles.button, ...(page === label ? styles.primary : {}) }}><Icon size={15}/>{label}</button>)}</nav>
      {page === 'Overview' && <><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>{[[Users,'Customers',customers.length],[ShoppingBag,'Sales records',sales.length],[BriefcaseBusiness,'Active staff',activeStaff.length],[WalletIcon,'Collected revenue',money(paid,settings.currency)],[Database,'Pending revenue',money(pending,settings.currency)]].map(([Icon,label,value]) => <div key={label} style={styles.card}><Icon size={19} color="#7568d8"/><small style={{ display: 'block', ...styles.muted, marginTop: 12 }}>{label}</small><strong style={{ display: 'block', fontSize: 23, marginTop: 5 }}>{value}</strong></div>)}</div><Panel title="Business information" description="Consolidated records available in this browser"><p>{accounts.length} registered accounts · {customers.length} customers · {sales.length} sales · {tasks.length} assigned tasks</p><p style={styles.muted}>The current application stores data in this browser. It cannot aggregate records from other devices.</p></Panel></>}
      {page === 'Customers' && <Panel title="Customer directory" description="Add, edit, view and archive customer records" action={<button style={styles.button} onClick={() => exportCSV(customers,'dashboard-customers.csv')}><Download size={15}/> Export CSV</button>}><form onSubmit={addCustomer} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 9, marginBottom: 18 }}><input style={styles.field} name="name" placeholder="Customer name" required/><input style={styles.field} name="email" type="email" placeholder="Email" required/><input style={styles.field} name="phone" placeholder="Phone"/><button style={{ ...styles.button, ...styles.primary }}><Plus size={15}/> Add customer</button></form><input style={{ ...styles.field, marginBottom: 12 }} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search customers"/><div style={{ overflowX: 'auto' }}><table style={styles.table}><thead><tr>{['Customer','Email','Phone','Status','Actions'].map(x=><th key={x} style={styles.cell}>{x}</th>)}</tr></thead><tbody>{visibleCustomers.map(c=><tr key={c.id}><td style={styles.cell}>{c.name}</td><td style={styles.cell}>{c.email}</td><td style={styles.cell}>{c.phone}</td><td style={styles.cell}>{c.status}</td><td style={styles.cell}><button style={styles.button} onClick={()=>editCustomer(c)}><Pencil size={14}/></button> <button style={styles.button} onClick={()=>persistCustomers(customers.map(x=>x.id===c.id?{...x,status:x.status==='Archived'?'Active':'Archived'}:x))}>{c.status==='Archived'?'Restore':'Archive'}</button></td></tr>)}</tbody></table></div></Panel>}
      {page === 'Sales' && <Panel title="All sales" description="View all recorded transactions and payment statuses" action={<button style={styles.button} onClick={()=>exportCSV(sales,'dashboard-sales.csv')}><Download size={15}/> Export CSV</button>}><input style={styles.field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search sales"/><div style={{ overflowX: 'auto', marginTop: 12 }}><table style={styles.table}><thead><tr>{['Customer','Description','Date','Amount','Status'].map(x=><th key={x} style={styles.cell}>{x}</th>)}</tr></thead><tbody>{visibleSales.map(s=><tr key={s.id}><td style={styles.cell}>{s.customer}</td><td style={styles.cell}>{s.description}</td><td style={styles.cell}>{s.date}</td><td style={styles.cell}>{money(s.amount,settings.currency)}</td><td style={styles.cell}>{s.status}</td></tr>)}</tbody></table></div></Panel>}
      {page === 'Tasks' && <Panel title="Task management" description="Create tasks and assign them to active staff"><form onSubmit={addTask} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 9 }}><input style={styles.field} value={taskForm.title} onChange={e=>setTaskForm(p=>({...p,title:e.target.value}))} placeholder="Task title" required/><input style={styles.field} type="date" value={taskForm.due} onChange={e=>setTaskForm(p=>({...p,due:e.target.value}))} required/><select style={styles.field} value={taskForm.priority} onChange={e=>setTaskForm(p=>({...p,priority:e.target.value}))}><option>Low</option><option>Medium</option><option>High</option></select><select style={styles.field} value={taskForm.assignedTo} onChange={e=>setTaskForm(p=>({...p,assignedTo:e.target.value}))} required><option value="">Assign staff member</option>{activeStaff.map(a=><option key={a.id} value={a.id}>{a.name} ({a.email})</option>)}</select><button style={{ ...styles.button, ...styles.primary }}><Plus size={15}/> Assign task</button></form><div style={{ overflowX: 'auto', marginTop: 15 }}><table style={styles.table}><thead><tr>{['Task','Assigned to','Due','Priority','Status','Action'].map(x=><th key={x} style={styles.cell}>{x}</th>)}</tr></thead><tbody>{tasks.map(t=><tr key={t.id}><td style={styles.cell}>{t.title}</td><td style={styles.cell}>{t.assignedName}</td><td style={styles.cell}>{t.due}</td><td style={styles.cell}>{t.priority}</td><td style={styles.cell}>{t.done?'Completed':'Open'}</td><td style={styles.cell}><button style={styles.button} onClick={()=>persistTasks(tasks.filter(x=>x.id!==t.id))}>Delete</button></td></tr>)}</tbody></table></div></Panel>}
      {page === 'Staff' && <Panel title="Staff directory" description="Add, edit, view and deactivate staff members" action={<button style={{ ...styles.button, ...styles.primary }} onClick={() => setShowCreate(true)}><Plus size={15}/> Add staff</button>}><input style={{ ...styles.field, marginBottom: 12 }} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search staff"/><div style={{ overflowX: 'auto' }}><table style={styles.table}><thead><tr>{['Name','Email','Status','Permissions','Actions'].map(x=><th key={x} style={styles.cell}>{x}</th>)}</tr></thead><tbody>{visibleAccounts.filter(a=>a.role==='user').map(a=><tr key={a.id}><td style={styles.cell}>{a.name}</td><td style={styles.cell}>{a.email}</td><td style={styles.cell}>{a.status==='inactive'?'Deactivated':'Active'}</td><td style={styles.cell}>{['customers','sales','reports'].map(p=><label key={p} style={{ display: 'inline-flex', gap: 3, alignItems: 'center', marginRight: 8, fontSize: 11 }}><input type="checkbox" checked={(a.permissions||{customers:true,sales:true,reports:true})[p]!==false} onChange={()=>changePermission(a,p)}/>{p}</label>)}</td><td style={styles.cell}><button style={styles.button} onClick={()=>editAccount(a)}><Pencil size={14}/></button> {a.status==='inactive'?<button style={styles.button} onClick={()=>activate(a)}><UserCheck size={14}/></button>:<button style={styles.button} onClick={()=>deactivate(a)}><UserX size={14}/></button>}</td></tr>)}</tbody></table></div></Panel>}
      {page === 'User accounts' && <Panel title="User accounts" description="Create and manage all account roles and access"><input style={{ ...styles.field, marginBottom: 12 }} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search accounts"/><div style={{ overflowX: 'auto' }}><table style={styles.table}><thead><tr>{['Name','Email','Role','Status','Created','Actions'].map(x=><th key={x} style={styles.cell}>{x}</th>)}</tr></thead><tbody>{visibleAccounts.map(a=><tr key={a.id}><td style={styles.cell}>{a.name}</td><td style={styles.cell}>{a.email}</td><td style={styles.cell}><select style={{ ...styles.field, width: 110 }} value={a.role||'user'} disabled={a.id===session.id} onChange={e=>updateAccount(a.id,{role:e.target.value})}><option value="user">Normal user</option><option value="admin">Admin</option></select></td><td style={styles.cell}>{a.status==='inactive'?'Deactivated':'Active'}</td><td style={styles.cell}>{a.createdAt?new Date(a.createdAt).toLocaleDateString():'—'}</td><td style={styles.cell}><button style={styles.button} onClick={()=>editAccount(a)}><Pencil size={14}/></button> {a.status==='inactive'?<button style={styles.button} onClick={()=>activate(a)}>Activate</button>:<button style={styles.button} disabled={a.id===session.id} onClick={()=>deactivate(a)}>Deactivate</button>}</td></tr>)}</tbody></table></div></Panel>}
      {page === 'Reports' && <Panel title="Business reports" description="Consolidated figures across the available workspace data" action={<button style={styles.button} onClick={()=>exportCSV(sales,'dashboard-report.csv')}><Download size={15}/> Export sales report</button>}><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}><div style={styles.card}><small style={styles.muted}>Total sales</small><h2>{money(paid+pending,settings.currency)}</h2></div><div style={styles.card}><small style={styles.muted}>Collected</small><h2>{money(paid,settings.currency)}</h2></div><div style={styles.card}><small style={styles.muted}>Outstanding</small><h2>{money(pending,settings.currency)}</h2></div><div style={styles.card}><small style={styles.muted}>Customers</small><h2>{customers.length}</h2></div></div></Panel>}
      {page === 'System settings' && <Panel title="System settings" description="Administrative configuration for this browser-based prototype"><form onSubmit={saveSettings} style={{ display: 'grid', gap: 14, maxWidth: 620 }}><label>Business name<input style={styles.field} value={settings.businessName} onChange={e=>setSettings(p=>({...p,businessName:e.target.value}))}/></label><label>Default currency<select style={styles.field} value={settings.currency} onChange={e=>setSettings(p=>({...p,currency:e.target.value}))}>{['RWF','USD','NGN','KES','GBP'].map(c=><option key={c}>{c}</option>)}</select></label><label><input type="checkbox" checked={settings.allowRegistration} onChange={e=>setSettings(p=>({...p,allowRegistration:e.target.checked}))}/> Allow new account registration</label><label><input type="checkbox" checked={settings.maintenanceMode} onChange={e=>setSettings(p=>({...p,maintenanceMode:e.target.checked}))}/> Maintenance mode (display-only setting)</label><button style={{ ...styles.button, ...styles.primary, justifySelf: 'start' }}>Save system settings</button></form></Panel>}
      <p style={{ ...styles.muted, marginTop: 20 }}>Prototype limitation: account and business records are stored in this browser only. This is not server-side access control and does not synchronize between devices.</p>
    </main>
    {showCreate && <div style={{ position: 'fixed', inset: 0, zIndex: 20, background: '#15152688', display: 'grid', placeItems: 'center', padding: 16 }}><form onSubmit={createAccount} style={{ ...styles.card, width: 'min(440px,100%)', display: 'grid', gap: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0 }}>Create staff or administrator account</h2><button type="button" style={styles.button} onClick={() => setShowCreate(false)}><X size={16}/></button></div><input style={styles.field} name="name" placeholder="Full name" required/><input style={styles.field} name="email" type="email" placeholder="Email address" required/><input style={styles.field} name="password" type="password" minLength="8" placeholder="Temporary password (8+ characters)" required/><select style={styles.field} name="role"><option value="user">Normal user / staff</option><option value="admin">Administrator</option></select><div style={{ display: 'flex', justifyContent: 'end', gap: 8 }}><button type="button" style={styles.button} onClick={() => setShowCreate(false)}>Cancel</button><button style={{ ...styles.button, ...styles.primary }}>Create account</button></div></form></div>}
    {toast && <div style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 30, background: '#23212c', color: 'white', padding: '12px 16px', borderRadius: 9, display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}
function WalletIcon(props) { return <Database {...props}/>; }
