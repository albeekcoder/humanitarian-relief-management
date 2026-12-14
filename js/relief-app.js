'use strict';
/* ============================================================
   js/relief-app.js — النواة: المكوّنات المشتركة، التخطيط، الرسوم، لوحة التحكم
   React 18 UMD + htm من CDN · راوتر hash · بلا أدوات بناء
   ============================================================ */
var React = window.React, html = window.htm.bind(React.createElement);
var useState = React.useState, useEffect = React.useEffect, useMemo = React.useMemo;
var LANG = 'ar';
var L = function (a, b) { return LANG === 'en' && b ? b : a; };

var LB = {
  bstatus: { active: ['نشط', 'Active', 'ok'], pending: ['قيد التحقق', 'Pending', 'warn'], suspended: ['موقوف', 'Suspended', 'bad'] },
  astatus: { active: ['نشطة', 'Active', 'ok'], review: ['قيد المراجعة', 'Under review', 'warn'], inactive: ['غير نشطة', 'Inactive', ''] },
  cstatus: { planned: ['مخططة', 'Planned', 'info'], active: ['نشطة', 'Active', 'ok'], completed: ['مكتملة', 'Completed', ''], paused: ['متوقفة', 'Paused', 'warn'] },
  dstatus: { scheduled: ['مجدولة', 'Scheduled', 'info'], in_progress: ['جارية', 'In progress', 'warn'], completed: ['مكتملة', 'Completed', 'ok'], cancelled: ['ملغاة', 'Cancelled', 'bad'] },
  tstatus: { open: ['مفتوحة', 'Open', 'bad'], in_progress: ['قيد المعالجة', 'In progress', 'warn'], closed: ['مغلقة', 'Closed', 'ok'] },
  prio: { low: ['منخفضة', 'Low', ''], normal: ['عادية', 'Normal', 'info'], high: ['عالية', 'High', 'warn'], urgent: ['عاجلة', 'Urgent', 'bad'] },
  cat: { displaced: ['نازح', 'Displaced'], widow: ['أرملة', 'Widow'], affected: ['متضرر', 'Affected'], large_family: ['أسرة كبيرة', 'Large family'], disability: ['ذوو إعاقة', 'Disability'], youth: ['شاب/شابة', 'Youth'], young_family: ['أسرة شابة', 'Young family'] },
  icat: { food: ['غذاء', 'Food'], water: ['مياه', 'Water'], shelter: ['إيواء', 'Shelter'], hygiene: ['نظافة', 'Hygiene'], health: ['صحة', 'Health'], other: ['أخرى', 'Other'] },
  ccat: { registration: ['تسجيل', 'Registration'], delivery: ['تسليم', 'Delivery'], quality: ['جودة', 'Quality'], conduct: ['سلوك', 'Conduct'], data: ['بيانات', 'Data'], other: ['أخرى', 'Other'] },
  gender: { m: ['ذكر', 'Male'], f: ['أنثى', 'Female'] },
  sstatus: { active: ['على رأس العمل', 'Active', 'ok'], inactive: ['موقوف', 'Inactive', ''] },
  mod: { dashboard: ['لوحة التحكم', 'Dashboard'], beneficiaries: ['المستفيدون', 'Beneficiaries'], areas: ['المناطق', 'Areas'], distributions: ['المساعدات', 'Distributions'], inventory: ['المخزون', 'Inventory'], campaigns: ['الحملات', 'Campaigns'], deliveries: ['التسليم', 'Deliveries'], staff: ['الموظفون', 'Staff'], complaints: ['الشكاوى', 'Complaints'], reports: ['التقارير', 'Reports'], settings: ['الإعدادات', 'Settings'] }
};
function lbl(g, c) { var e = (LB[g] || {})[c]; return e ? (LANG === 'en' ? e[1] : e[0]) : (c || '—'); }
function kind(g, c) { var e = (LB[g] || {})[c]; return (e && e[2]) || ''; }
function TT(pair) { return LANG === 'en' ? pair[1] : pair[0]; }

function fmt(n) { if (n === '' || n === null || n === undefined) return '—'; var x = Number(n); return isNaN(x) ? String(n) : x.toLocaleString('en-US'); }
function money(n) { return fmt(Math.round(Number(n) || 0)) + ' ₪'; }
function dt(d) {
  if (!d) return '—';
  var x = new Date(String(d).length === 10 ? d + 'T00:00:00' : d);
  if (isNaN(x.getTime())) return String(d);
  try { return x.toLocaleDateString(LANG === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch (e) { return String(d).slice(0, 10); }
}
function ini(n) { var p = String(n || '').trim().split(/\s+/).filter(function (w) { return !/^(م\.|أ\.|د\.)$/.test(w); }); return p.length ? (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).trim() : '؟'; }
function pct(a, b) { b = Number(b) || 0; return b > 0 ? Math.min(100, Math.round((Number(a) || 0) / b * 100)) : 0; }
function cls() { return Array.prototype.slice.call(arguments).filter(Boolean).join(' '); }
function useForm(init) { var s = useState(init), v = s[0], setV = s[1]; return { v: v, set: function (k, x) { var n = Object.assign({}, v); n[k] = x; setV(n); } }; }

/* ---------- أيقونات ---------- */
function svg(i) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + i + '</svg>'; }
var IC = {
  dashboard: svg('<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>'),
  users: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5.4 6-5.4s6 2.2 6 5.4"/><path d="M16 5.3a3 3 0 0 1 0 5.5"/><path d="M18 19.8c0-2.1-.7-3.8-2-4.9"/>'),
  map: svg('<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>'),
  box: svg('<path d="M3 8l9-5 9 5v8l-9 5-9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>'),
  broadcast: svg('<path d="M12 8v8"/><path d="M8.5 6.5a6 6 0 0 0 0 11"/><path d="M15.5 6.5a6 6 0 0 1 0 11"/><circle cx="12" cy="12" r="1.7"/>'),
  receipt: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9.5 12h6"/><path d="M9.5 16h6"/>'),
  shield: svg('<path d="M12 3l7 3v6c0 4.2-3 7.6-7 9-4-1.4-7-4.8-7-9V6l7-3z"/><path d="M9 12l2.2 2.2L15.5 10"/>'),
  alert: svg('<path d="M12 4l9 16H3L12 4z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".7" fill="currentColor" stroke="none"/>'),
  chart: svg('<path d="M4 20V11"/><path d="M10 20V5"/><path d="M16 20v-6"/><path d="M21 20H3"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M18.4 5.6l-1.9 1.9M7.5 16.5l-1.9 1.9"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/>'),
  moon: svg('<path d="M20 14.5A8.2 8.2 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  search: svg('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>'),
  check: svg('<path d="M5 12.5l4.2 4.2L19 6.8"/>'),
  trash: svg('<path d="M4 7h16"/><path d="M7 7l1 13h8l1-13"/><path d="M9.5 7V4.5h5V7"/>'),
  edit: svg('<path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".8" fill="currentColor" stroke="none"/>'),
  wifiOff: svg('<path d="M3 3l18 18"/><path d="M8.6 12.6a6 6 0 0 1 3-1.5"/><path d="M5 9.2A12 12 0 0 1 9.6 7"/><path d="M14.4 7.2a12 12 0 0 1 4.6 2"/><circle cx="12" cy="18" r=".9" fill="currentColor" stroke="none"/>'),
  print: svg('<rect x="6" y="9" width="12" height="8" rx="1.5"/><path d="M8 9V5h8v4"/><path d="M8 17h8v3H8z"/>'),
  download: svg('<path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/>')
};
function Ico(p) { return html`<span class="ico" style=${{ width: (p.size || 18) + 'px', height: (p.size || 18) + 'px' }} dangerouslySetInnerHTML=${{ __html: IC[p.name] || '' }}></span>`; }

/* ---------- إشعارات ---------- */
var pushToast = function () {};
function toast(m, k) { pushToast(String(m), k || 'ok'); }
function Toasts() {
  var s = useState([]), items = s[0], setItems = s[1];
  useEffect(function () {
    pushToast = function (m, k) {
      var id = Math.random();
      setItems(function (p) { return p.concat([{ id: id, m: m, k: k }]); });
      setTimeout(function () { setItems(function (p) { return p.filter(function (x) { return x.id !== id; }); }); }, 3400);
    };
    return function () { pushToast = function () {}; };
  }, []);
  return html`<div class="toasts" aria-live="polite">${items.map(function (t) { return html`<div key=${t.id} class=${'toast ' + (t.k === 'ok' ? '' : t.k)}>${t.m}</div>`; })}</div>`;
}

/* ---------- مكوّنات مشتركة ---------- */
function Modal(p) {
  useEffect(function () {
    function onKey(e) { if (e.key === 'Escape') p.onClose(); }
    document.addEventListener('keydown', onKey);
    var prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return function () { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);
  return html`<div class="overlay" role="dialog" aria-modal="true" onClick=${p.onClose}>
    <div class=${'modal' + (p.wide ? ' wide' : '')} onClick=${function (e) { e.stopPropagation(); }}>
      <div class="modal-head"><h2>${p.title}</h2><button type="button" class="btn btn-ghost btn-icon close" aria-label=${L('إغلاق', 'Close')} onClick=${p.onClose}><${Ico} name="close" /></button></div>
      <div class="modal-body">${p.children}</div>
      ${p.footer ? html`<div class="modal-foot">${p.footer}</div>` : null}
    </div></div>`;
}
function Field(p) {
  return html`<div class="field"><label>${p.label}${p.req ? html`<span class="muted"> *</span>` : null}</label>${p.children}
    ${p.hint ? html`<span class="hint">${p.hint}</span>` : null}${p.err ? html`<span class="err">${p.err}</span>` : null}</div>`;
}
function Badge(p) { return html`<span class=${cls('badge', p.kind)}>${p.dot ? html`<i class="dot"></i>` : null}${p.children}</span>`; }
function Prog(p) { return html`<div class=${cls('progress', p.tone)}><span style=${{ width: pct(p.value, p.max) + '%' }}></span></div>`; }
function Head(p) {
  return html`<div class="page-head"><div><h1>${p.title}</h1>${p.sub ? html`<p class="sub">${p.sub}</p>` : null}</div>
    ${p.actions ? html`<div class="page-head-actions">${p.actions}</div>` : null}</div>`;
}
function Stat(p) { return html`<div class=${cls('stat', p.tone)}><span class="spark"></span><div class="label">${p.label}</div><div class="value">${p.value}</div><div class="meta">${p.meta || ''}</div></div>`; }
function Empty(p) { return html`<div class="empty"><strong>${p.title || L('لا توجد بيانات', 'No data')}</strong><span>${p.text || ''}</span>${p.action || null}</div>`; }
function Btn(p) { return html`<button type="button" class=${cls('btn', p.kind)} disabled=${p.disabled} title=${p.title} onClick=${p.onClick}>${p.icon ? html`<${Ico} name=${p.icon} size=${p.small ? 14 : 16} />` : null}${p.children}</button>`; }

/* ---------- الحالة ---------- */
function useStore() {
  var s = useState(0), bump = s[1];
  useEffect(function () { return HRStore.subscribe(function () { bump(function (n) { return n + 1; }); }); }, []);
  return HRStore.get();
}
function parseHash() { var p = (location.hash || '#/').replace(/^#/, '').split('/').filter(Boolean); return { parts: p }; }
function useRoute() {
  var s = useState(parseHash()), r = s[0], setR = s[1];
  useEffect(function () {
    function h() { setR(parseHash()); window.scrollTo(0, 0); }
    window.addEventListener('hashchange', h);
    return function () { window.removeEventListener('hashchange', h); };
  }, []);
  return r;
}

/* ---------- التخطيط ---------- */
var NAV = [
  ['dashboard', '/', 'dashboard', 'main'], ['beneficiaries', '/beneficiaries', 'users', 'main'], ['areas', '/areas', 'map', 'main'],
  ['distributions', '/distributions', 'box', 'main'], ['inventory', '/inventory', 'box', 'main'], ['campaigns', '/campaigns', 'broadcast', 'main'],
  ['deliveries', '/deliveries', 'receipt', 'ops'], ['staff', '/staff', 'shield', 'ops'], ['complaints', '/complaints', 'alert', 'ops'],
  ['reports', '/reports', 'chart', 'ins'], ['settings', '/settings', 'settings', 'ins']
];
function Sidebar(p) {
  var st = HRStore.stats();
  function group(g) {
    return NAV.filter(function (n) { return n[3] === g; }).map(function (n) {
      var b = n[0] === 'complaints' ? st.openComplaints : (n[0] === 'inventory' ? st.lowStock : 0);
      return html`<a key=${n[0]} class=${'nav-link' + (p.active === n[0] ? ' active' : '')} href=${'#' + n[1]} onClick=${p.close}>
        <${Ico} name=${n[2]} size=${17} /><span>${lbl('mod', n[0])}</span>${b ? html`<span class="nav-badge">${b}</span>` : null}</a>`;
    });
  }
  return html`<aside class=${'sidebar' + (p.open ? ' open' : '')}>
    <div class="brand"><div class="brand-mark">HRM</div><div class="brand-text">
      <strong>${L('إدارة المساعدات', 'Humanitarian Relief')}</strong><span>${L('DEMO · نسخة تجريبية', 'DEMO · demo build')}</span></div></div>
    <div class="nav-group-label">${L('الرئيسية', 'Workspace')}</div>${group('main')}
    <div class="nav-group-label">${L('العمليات', 'Operations')}</div>${group('ops')}
    <div class="nav-group-label">${L('المتابعة', 'Insights')}</div>${group('ins')}
    <div class="sidebar-foot"><div><i class="dot"></i>${L('بيانات تجريبية', 'Demo dataset')}</div><div class="mono small">${p.state.org.code}</div></div>
  </aside>`;
}
function Topbar(p) {
  var on = HRStore.isOnline(), st = p.state;
  return html`<header class="topbar">
    <button type="button" class="btn btn-ghost btn-icon menu-btn" aria-label=${L('القائمة', 'Menu')} onClick=${p.openNav}><${Ico} name="menu" /></button>
    <span class="topbar-title">${p.title}</span>
    <div class="topbar-actions">
      <${Badge} kind=${on ? 'ok' : 'warn'} dot=${true}>${on ? L('متصل', 'Online') : L('غير متصل', 'Offline')}</${Badge}>
      ${(st.queue || []).length ? html`<${Badge} kind="info">${L('طابور', 'Queue')} ${st.queue.length}</${Badge}>` : null}
      <button type="button" class="btn btn-ghost btn-icon" aria-label=${L('المظهر', 'Theme')} onClick=${function () { HRStore.setPref('theme', st.prefs.theme === 'dark' ? 'light' : 'dark'); }}>
        <${Ico} name=${st.prefs.theme === 'dark' ? 'sun' : 'moon'} /></button>
      <button type="button" class="btn btn-sm" onClick=${function () { HRStore.setPref('lang', st.prefs.lang === 'ar' ? 'en' : 'ar'); }}>${st.prefs.lang === 'ar' ? 'EN' : 'عربي'}</button>
    </div></header>`;
}
function App() {
  var state = useStore();
  LANG = state.prefs.lang || 'ar';
  var route = useRoute(), nv = useState(false), navOpen = nv[0], setNav = nv[1], on = HRStore.isOnline();
  useEffect(function () { document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr'; }, [LANG]);
  useEffect(function () { document.documentElement.setAttribute('data-theme', state.prefs.theme || 'light'); }, [state.prefs.theme]);
  var k = route.parts[0] || 'dashboard', title = lbl('mod', k);
  if (k === 'beneficiaries' && route.parts[1]) title = L('ملف مستفيد', 'Beneficiary file');
  if (k === 'campaigns' && route.parts[1]) title = L('تفاصيل حملة', 'Campaign details');
  return html`<div class="app">
    <${Sidebar} state=${state} active=${k} open=${navOpen} close=${function () { setNav(false); }} />
    ${navOpen ? html`<div class="scrim" onClick=${function () { setNav(false); }}></div>` : null}
    <div class="main">
      <${Topbar} state=${state} title=${title} openNav=${function () { setNav(true); }} />
      <div class="demo-banner" role="note"><${Ico} name="alert" size=${16} />
        <span>${L('نسخة تجريبية: كل البيانات هنا وهمية لأغراض العرض فقط وليست سجلات إغاثة حقيقية. لا تُستخدم لإدارة مستفيدين فعليين.', 'Demo build: all data here is fictional and for presentation only. It is not a real relief record system.')}</span></div>
      ${!on ? html`<div class="offline-banner"><span class="row"><${Ico} name="wifiOff" size=${16} />${L('غير متصل: التعديلات تُحفظ في طابور محلي وتُزامن عند عودة الاتصال (محاكاة).', 'Offline: changes are queued locally and synced when the connection returns (simulated).')}</span></div>` : null}
      <main class="page">${renderRoute(route)}</main>
      <footer class="page small muted" style=${{ paddingTop: 0 }}>${L('نظام إدارة المساعدات الإنسانية — Demo Mode · البيانات محفوظة في متصفحك فقط (localStorage).', 'Humanitarian Relief Management — Demo Mode · Data stored in your browser only.')}</footer>
    </div><${Toasts} /></div>`;
}

/* ---------- رسوم ---------- */
function Bars(p) {
  var d = p.data || [], W = 340, H = 185, b = 30, t = 18, x0 = 8;
  var max = Math.max.apply(null, d.map(function (x) { return x.value; }).concat([1]));
  var n = Math.max(1, d.length), gap = 10, bw = (W - x0 * 2 - gap * (n - 1)) / n, ph = H - t - b;
  return html`<div class="chart"><svg viewBox=${'0 0 ' + W + ' ' + H} role="img" aria-label=${p.aria || L('رسم بالأعمدة', 'Bar chart')}>
    <line class="axis" x1=${x0} y1=${H - b} x2=${W - x0} y2=${H - b}></line>
    ${d.map(function (x, i) {
      var h = Math.max(2, (Number(x.value) || 0) / max * ph), bx = x0 + i * (bw + gap), y = H - b - h;
      return html`<g key=${i}><rect x=${bx} y=${y} width=${bw} height=${h} rx="4" fill=${p.color || 'var(--brand)'} opacity=".9"></rect>
        <text class="val" x=${bx + bw / 2} y=${y - 5} text-anchor="middle">${fmt(x.value)}</text>
        <text class="lbl" x=${bx + bw / 2} y=${H - b + 14} text-anchor="middle">${x.code || String(x.label).split(' ')[0]}</text></g>`;
    })}</svg></div>`;
}
function Line(p) {
  var d = p.data || [], W = 340, H = 185, b = 30, t = 18, x0 = 16;
  var max = Math.max.apply(null, d.map(function (x) { return x.value; }).concat([1]));
  var n = Math.max(1, d.length), pw = W - x0 * 2, ph = H - t - b, step = n > 1 ? pw / (n - 1) : 0;
  var pts = d.map(function (x, i) { return { x: x0 + step * i, y: H - b - (Number(x.value) || 0) / max * ph, v: x.value, l: x.label }; });
  var line = pts.map(function (q) { return q.x.toFixed(1) + ',' + q.y.toFixed(1); }).join(' ');
  return html`<div class="chart"><svg viewBox=${'0 0 ' + W + ' ' + H} role="img" aria-label=${p.aria || L('رسم خطي', 'Line chart')}>
    <line class="axis" x1=${x0} y1=${H - b} x2=${W - x0} y2=${H - b}></line>
    <line class="axis" x1=${x0} y1=${H - b - ph / 2} x2=${W - x0} y2=${H - b - ph / 2} stroke-dasharray="3 4"></line>
    <polygon points=${x0 + ',' + (H - b) + ' ' + line + ' ' + (x0 + step * (n - 1)) + ',' + (H - b)} fill="var(--green)" opacity=".12"></polygon>
    <polyline points=${line} fill="none" stroke="var(--green)" stroke-width="2.2" stroke-linejoin="round"></polyline>
    ${pts.map(function (q, i) { return html`<g key=${i}><circle cx=${q.x} cy=${q.y} r="3.2" fill="var(--surface)" stroke="var(--green)" stroke-width="2"></circle>
      <text class="val" x=${q.x} y=${q.y - 8} text-anchor="middle">${fmt(q.v)}</text>
      <text class="lbl" x=${q.x} y=${H - b + 14} text-anchor="middle">${q.l}</text></g>`; })}</svg></div>`;
}

/* ---------- لوحة التحكم ---------- */
function Dashboard() {
  var state = useStore(), s = HRStore.stats();
  var recent = state.deliveries.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 5);
  var open = state.complaints.filter(function (c) { return c.status !== 'closed'; }).slice(0, 4);
  var active = state.campaigns.filter(function (c) { return c.status === 'active'; });
  return html`<div>
    <${Head} title=${L('لوحة التحكم', 'Dashboard')} sub=${L('نظرة عامة محسوبة من البيانات التجريبية الحالية', 'Overview computed from the current demo data')}
      actions=${html`<a class="btn btn-primary" href="#/deliveries"><${Ico} name="plus" size=${16} />${L('تسجيل استلام', 'Record delivery')}</a>`} />
    <div class="stats">
      <${Stat} label=${L('مستفيدون نشطون', 'Active beneficiaries')} value=${fmt(s.activeBeneficiaries)} meta=${L('الإجمالي ' + s.totalBeneficiaries + ' · جديد هذا الشهر ' + s.newThisMonth, 'Total ' + s.totalBeneficiaries + ' · new ' + s.newThisMonth)} />
      <${Stat} tone="green" label=${L('أفراد الأسر المغطاة', 'Covered members')} value=${fmt(s.members)} meta=${L('من ' + s.areas + ' مناطق', 'Across ' + s.areas + ' areas')} />
      <${Stat} label=${L('استلامات هذا الشهر', 'Deliveries this month')} value=${fmt(s.monthDeliveries)} meta=${L(s.monthUnits + ' وحدة مصروفة', s.monthUnits + ' units issued')} />
      <${Stat} tone=${s.lowStock ? 'amber' : 'green'} label=${L('أصناف تحت الحد الأدنى', 'Items below minimum')} value=${fmt(s.lowStock)} meta=${L('من أصل ' + s.items + ' صنفًا', 'Out of ' + s.items + ' items')} />
      <${Stat} tone=${s.urgent ? 'red' : 'green'} label=${L('شكاوى مفتوحة', 'Open complaints')} value=${fmt(s.openComplaints)} meta=${L('منها ' + s.urgent + ' عاجلة', s.urgent + ' urgent')} />
      <${Stat} tone="green" label=${L('حملات نشطة', 'Active campaigns')} value=${fmt(s.activeCampaigns)} meta=${L('من أصل ' + s.campaigns + ' حملة', 'Out of ' + s.campaigns + ' campaigns')} />
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('المستفيدون حسب المنطقة', 'Beneficiaries by area')}</h2><a class="link" href="#/areas">${L('المناطق', 'Areas')}</a></div><${Bars} data=${s.byArea} /></div>
      <div class="card"><div class="card-head"><h2>${L('الوحدات الموزعة — آخر 6 أشهر', 'Units distributed — 6 months')}</h2><a class="link" href="#/reports">${L('التقارير', 'Reports')}</a></div>
        <${Line} data=${s.byMonth} /><div class="legend"><span><i style=${{ background: 'var(--green)' }}></i>${L('وحدات مسجلة في سجل التسليم', 'Units recorded in deliveries')}</span></div></div>
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('آخر الاستلامات', 'Recent deliveries')}</h2><a class="link" href="#/deliveries">${L('الكل', 'All')}</a></div>
        <div class="table-wrap" style=${{ border: 0 }}><table><thead><tr><th>${L('الإيصال', 'Receipt')}</th><th>${L('المستفيد', 'Beneficiary')}</th><th>${L('الصنف', 'Item')}</th><th class="num">${L('الكمية', 'Qty')}</th><th>${L('التاريخ', 'Date')}</th></tr></thead>
          <tbody>${recent.map(function (x) { return html`<tr key=${x.id}><td class="mono">${x.receipt}</td><td><a href=${'#/beneficiaries/' + x.beneficiaryId}>${HRStore.nameOf('beneficiaries', x.beneficiaryId)}</a></td><td class="small">${HRStore.nameOf('items', x.itemId)}</td><td class="num">${fmt(x.qty)}</td><td class="small muted">${dt(x.date)}</td></tr>`; })}</tbody></table></div></div>
      <div class="card"><div class="card-head"><h2>${L('تنبيهات المخزون', 'Stock alerts')}</h2><a class="link" href="#/inventory">${L('المخزون', 'Inventory')}</a></div>
        ${s.lowItems.length ? html`<div class="table-wrap" style=${{ border: 0 }}><table><thead><tr><th>${L('الصنف', 'Item')}</th><th class="num">${L('المتوفر', 'On hand')}</th><th class="num">${L('الأدنى', 'Min')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
          <tbody>${s.lowItems.map(function (i) { return html`<tr key=${i.id}><td>${i.name}</td><td class="num">${fmt(i.qty)} ${i.unit}</td><td class="num muted">${fmt(i.min)}</td><td><${Badge} kind="warn" dot=${true}>${L('منخفض', 'Low')}</${Badge}></td></tr>`; })}</tbody></table></div>`
          : html`<div class="notice"><${Ico} name="check" size=${16} /><span>${L('كل الأصناف أعلى من الحد الأدنى.', 'All items are above their minimum.')}</span></div>`}</div>
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('شكاوى تحتاج متابعة', 'Complaints needing follow-up')}</h2><a class="link" href="#/complaints">${L('الكل', 'All')}</a></div>
        ${open.length ? html`<div class="stack">${open.map(function (c) { return html`<div key=${c.id} class="row between" style=${{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
          <div class="stack" style=${{ gap: 2 }}><strong>${c.subject}</strong><span class="small muted">${c.ref} · ${HRStore.nameOf('beneficiaries', c.beneficiaryId)}</span></div>
          <${Badge} kind=${kind('prio', c.priority)}>${lbl('prio', c.priority)}</${Badge}></div>`; })}</div>`
          : html`<div class="notice"><${Ico} name="check" size=${16} /><span>${L('لا شكاوى مفتوحة.', 'No open complaints.')}</span></div>`}</div>
      <div class="card"><div class="card-head"><h2>${L('تقدّم الحملات النشطة', 'Active campaign progress')}</h2><a class="link" href="#/campaigns">${L('الحملات', 'Campaigns')}</a></div>
        ${active.length ? html`<div class="stack" style=${{ gap: 14 }}>${active.map(function (c) { return html`<div key=${c.id}>
          <div class="row between" style=${{ marginBottom: 4 }}><a href=${'#/campaigns/' + c.id}><strong>${c.name}</strong></a><span class="small muted">${fmt(c.distributed)} / ${fmt(c.target)} ${c.unit}</span></div>
          <${Prog} value=${c.distributed} max=${c.target} tone="green" /></div>`; })}</div>` : html`<${Empty} />`}</div>
    </div>
  </div>`;
}
