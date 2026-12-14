/* ============================================================
   js/store.js — الحالة والحفظ المحلي (localStorage)
   نسخة تجريبية: لا خادم ولا مصادقة، كل الحالة في المتصفح.
   ============================================================ */
window.HRStore = (function () {
  'use strict';

  var KEY = 'hr_demo_state_v1';
  var ACTOR = 'مستخدم تجريبي';
  var listeners = [];
  var state = load();
  var online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ym(d) { return String(d || '').slice(0, 7); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var p = JSON.parse(raw); if (p && p.beneficiaries && p.items) return p; }
    } catch (e) { /* نبدأ من البيانات التجريبية */ }
    return window.HRData.seed();
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function notify() { listeners.slice().forEach(function (f) { try { f(); } catch (e) {} }); }
  function subscribe(f) { listeners.push(f); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; }

  function audit(target, action, detail) {
    target.audit = target.audit || [];
    target.audit.unshift({ id: 'AU-' + Date.now(), at: new Date().toISOString(), actor: ACTOR, action: action, detail: detail || '' });
    target.audit = target.audit.slice(0, 60);
  }

  function update(fn, opts) {
    var next = clone(state);
    var res = fn(next);
    if (res && typeof res === 'object') next = res;
    state = next;
    if (opts && opts.audit) audit(state, opts.audit.action, opts.audit.detail);
    if (!online && opts && opts.queue !== false) {
      state.queue = state.queue || [];
      state.queue.push({ id: 'OP-' + Date.now(), at: new Date().toISOString(), type: (opts.audit && opts.audit.action) || 'update', detail: (opts.audit && opts.audit.detail) || '' });
    }
    persist();
    notify();
  }

  function add(col, item, detail) { update(function (s) { s[col] = s[col] || []; s[col].unshift(item); }, { audit: { action: 'create', detail: detail || ('إضافة في ' + col) } }); }
  function patch(col, id, changes, detail) {
    update(function (s) { s[col] = (s[col] || []).map(function (r) { return r.id === id ? Object.assign({}, r, changes) : r; }); },
      { audit: { action: 'update', detail: detail || ('تعديل ' + id) } });
  }
  function remove(col, id, detail) {
    update(function (s) {
      s[col] = (s[col] || []).filter(function (r) { return r.id !== id; });
      if (col === 'beneficiaries') {
        s.deliveries = s.deliveries.filter(function (d) { return d.beneficiaryId !== id; });
        s.complaints = s.complaints.filter(function (c) { return c.beneficiaryId !== id; });
      }
      if (col === 'campaigns') s.distributions = s.distributions.filter(function (d) { return d.campaignId !== id; });
    }, { audit: { action: 'delete', detail: detail || ('حذف ' + id) } });
  }
  function nextId(prefix, col, start) {
    var max = (start || 1000) - 1;
    (state[col] || []).forEach(function (r) { var n = parseInt(String(r.id).replace(/\D+/g, ''), 10); if (!isNaN(n) && n > max) max = n; });
    return prefix + (max + 1);
  }
  function byId(col, id) { return (state[col] || []).filter(function (r) { return r.id === id; })[0] || null; }
  function nameOf(col, id) { var r = byId(col, id); return r ? (r.name || r.title || '—') : '—'; }
  function areaName(id) { return nameOf('areas', id); }

  function norm(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0600-\u06FF\s]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function findDuplicates(candidate, excludeId) {
    var name = norm(candidate.name), phone = String(candidate.phone || '').replace(/\D/g, '');
    var t = name.split(' ').filter(Boolean), out = [];
    (state.beneficiaries || []).forEach(function (b) {
      if (excludeId && b.id === excludeId) return;
      var why = [], bp = String(b.phone || '').replace(/\D/g, '');
      if (phone && bp && phone === bp) why.push('phone');
      if (name && norm(b.name) === name) why.push('name');
      if (!why.length && t.length >= 2) {
        var bt = norm(b.name).split(' ');
        if (t.filter(function (x) { return bt.indexOf(x) !== -1; }).length >= 2) why.push('similar');
      }
      if (why.length) out.push({ record: b, reasons: why });
    });
    return out;
  }
  function deliveryConflict(d) {
    if (!d.beneficiaryId || !d.campaignId || !d.itemId) return null;
    var exact = (state.deliveries || []).filter(function (x) {
      return x.beneficiaryId === d.beneficiaryId && x.campaignId === d.campaignId && x.itemId === d.itemId && x.date === d.date;
    })[0];
    if (exact) return { kind: 'duplicate', record: exact };
    var same = (state.deliveries || []).filter(function (x) {
      return x.beneficiaryId === d.beneficiaryId && x.campaignId === d.campaignId && x.date === d.date;
    })[0];
    if (same) return { kind: 'same_day', record: same };
    return null;
  }
  function stockIssue(itemId, qty) {
    var item = byId('items', itemId);
    if (!item) return { item: null, available: 0 };
    return Number(qty) > Number(item.qty) ? { item: item, available: item.qty } : null;
  }

  function stats() {
    var s = state, month = ym(today());
    var active = s.beneficiaries.filter(function (b) { return b.status === 'active'; });
    var low = s.items.filter(function (i) { return Number(i.qty) <= Number(i.min); });
    var openC = s.complaints.filter(function (c) { return c.status !== 'closed'; });
    var monthD = s.deliveries.filter(function (d) { return ym(d.date) === month; });
    var months = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
      months.push(d.getFullYear() + '-' + pad(d.getMonth() + 1));
    }
    return {
      totalBeneficiaries: s.beneficiaries.length,
      activeBeneficiaries: active.length,
      newThisMonth: s.beneficiaries.filter(function (b) { return ym(b.registeredAt) === month; }).length,
      members: active.reduce(function (n, b) { return n + (Number(b.householdSize) || 0); }, 0),
      areas: s.areas.length,
      items: s.items.length,
      lowStock: low.length,
      lowItems: low,
      stockValue: s.items.reduce(function (n, i) { return n + (Number(i.qty) || 0) * (Number(i.unitCost) || 0); }, 0),
      openComplaints: openC.length,
      urgent: openC.filter(function (c) { return c.priority === 'high' || c.priority === 'urgent'; }).length,
      deliveries: s.deliveries.length,
      monthDeliveries: monthD.length,
      monthUnits: monthD.reduce(function (n, d) { return n + (Number(d.qty) || 0); }, 0),
      activeCampaigns: s.campaigns.filter(function (c) { return c.status === 'active'; }).length,
      campaigns: s.campaigns.length,
      byArea: s.areas.map(function (a) {
        return { id: a.id, label: a.name, code: a.code, value: s.beneficiaries.filter(function (b) { return b.areaId === a.id; }).length };
      }),
      byMonth: months.map(function (m) {
        return { label: m.slice(5) + '/' + m.slice(2, 4), value: s.deliveries.filter(function (x) { return ym(x.date) === m; }).reduce(function (n, x) { return n + (Number(x.qty) || 0); }, 0) };
      })
    };
  }

  function setOnline(v) { if (online === v) return; online = v; if (v) flushQueue(); notify(); }
  function flushQueue() {
    if (!state.queue || !state.queue.length) return 0;
    var n = state.queue.length;
    update(function (s) { s.queue = []; }, { audit: { action: 'sync', detail: 'مزامنة ' + n + ' عملية من الطابور المحلي (محاكاة).' }, queue: false });
    return n;
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('online', function () { setOnline(true); });
    window.addEventListener('offline', function () { setOnline(false); });
  }

  function resetDemo() { state = window.HRData.seed(); persist(); notify(); }
  function setPref(k, v) { update(function (s) { s.prefs = Object.assign({}, s.prefs, { [k]: v }); }, { queue: false }); }

  function download(filename, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 400);
      return true;
    } catch (e) { return false; }
  }
  function exportCsv(filename, header, rows) {
    var esc = function (v) { var t = String(v == null ? '' : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    var csv = '\ufeff' + [header].concat(rows).map(function (r) { return r.map(esc).join(','); }).join('\r\n');
    download(filename, csv, 'text/csv;charset=utf-8');
  }

  return {
    get: function () { return state; }, subscribe: subscribe, update: update, add: add, patch: patch, remove: remove,
    nextId: nextId, byId: byId, nameOf: nameOf, areaName: areaName,
    findDuplicates: findDuplicates, deliveryConflict: deliveryConflict, stockIssue: stockIssue,
    stats: stats, isOnline: function () { return online; }, flushQueue: flushQueue,
    resetDemo: resetDemo, setPref: setPref, exportCsv: exportCsv, download: download, today: today, ym: ym
  };
})();
