'use strict';
/* js/views-ops.js — المخزون، التسليم والإيصال، التقارير، الإعدادات، التوجيه والتشغيل */

/* ================= المخزون ================= */
function MoveForm(p) {
  var state = useStore();
  var f = useForm({ itemId: p.itemId || (state.items[0] || {}).id, type: 'in', qty: 1, ref: '', note: '' });
  var item = HRStore.byId('items', f.v.itemId);
  function save() {
    var q = Number(f.v.qty);
    if (!q || q <= 0) { toast(L('الكمية يجب أن تكون أكبر من صفر', 'Quantity must be > 0'), 'bad'); return; }
    if (f.v.type === 'out' && item && q > Number(item.qty)) { toast(L('الكمية أكبر من المتوفر (' + item.qty + ')', 'Exceeds stock (' + item.qty + ')'), 'bad'); return; }
    HRStore.update(function (s) {
      var delta = f.v.type === 'in' ? q : -q;
      s.items = s.items.map(function (i) { return i.id === f.v.itemId ? Object.assign({}, i, { qty: Number(i.qty) + delta }) : i; });
      s.movements.unshift({ id: 'MV-' + Date.now(), itemId: f.v.itemId, type: f.v.type, qty: q, date: HRStore.today(), ref: f.v.ref || 'ADJ', by: (state.staff[2] || {}).id, note: f.v.note });
      s.audit.unshift({ id: 'AU-' + Date.now(), at: new Date().toISOString(), actor: 'مستخدم تجريبي', action: 'update', detail: (f.v.type === 'in' ? 'إدخال ' : 'صرف ') + q + ' — ' + (item ? item.name : '') });
    }, { audit: null });
    toast(f.v.type === 'in' ? L('تم تسجيل الإدخال', 'Stock in recorded') : L('تم تسجيل الصرف', 'Stock out recorded'));
    p.onSaved();
  }
  return html`<${Modal} title=${L('حركة مخزون', 'Stock movement')} onClose=${p.onClose}
    footer=${html`<${React.Fragment}><${Btn} onClick=${p.onClose}>${L('إلغاء', 'Cancel')}</${Btn}><${Btn} kind="btn-primary" onClick=${save}>${L('تسجيل', 'Record')}</${Btn}><//>`}>
    <${Field} label=${L('الصنف', 'Item')}><select value=${f.v.itemId} onChange=${function (e) { f.set('itemId', e.target.value); }}>
      ${state.items.map(function (i) { return html`<option key=${i.id} value=${i.id}>${i.name} — ${fmt(i.qty)} ${i.unit}</option>`; })}</select></${Field}>
    <div class="form-grid">
      <${Field} label=${L('النوع', 'Type')}><select value=${f.v.type} onChange=${function (e) { f.set('type', e.target.value); }}>
        <option value="in">${L('إدخال', 'Stock in')}</option><option value="out">${L('صرف', 'Stock out')}</option></select></${Field}>
      <${Field} label=${L('الكمية', 'Quantity')}><input type="number" min="1" value=${f.v.qty} onChange=${function (e) { f.set('qty', e.target.value); }} /></${Field}>
      <${Field} label=${L('المرجع', 'Reference')}><input type="text" value=${f.v.ref} onChange=${function (e) { f.set('ref', e.target.value); }} /></${Field}>
    </div>
    <${Field} label=${L('ملاحظة', 'Note')}><input type="text" value=${f.v.note} onChange=${function (e) { f.set('note', e.target.value); }} /></${Field}>
    ${item ? html`<div class="notice"><${Ico} name="info" size=${16} /><span>${L('المتوفر: ' + fmt(item.qty) + ' ' + item.unit + ' · الحد الأدنى ' + fmt(item.min), 'On hand: ' + fmt(item.qty) + ' ' + item.unit + ' · min ' + fmt(item.min))}</span></div>` : null}
  </${Modal}>`;
}

function Inventory() {
  var state = useStore();
  var tb = useState('items'), tab = tb[0], setTab = tb[1];
  var qs = useState(''), q = qs[0], setQ = qs[1];
  var lo = useState(false), lowOnly = lo[0], setLow = lo[1];
  var im = useState(null), itemModal = im[0], setItemModal = im[1];
  var mm = useState(null), moveModal = mm[0], setMoveModal = mm[1];

  var items = state.items.filter(function (i) {
    if (lowOnly && Number(i.qty) > Number(i.min)) return false;
    var t = q.trim().toLowerCase();
    return !t || [i.name, i.sku, i.warehouse].join(' ').toLowerCase().indexOf(t) !== -1;
  });
  var moves = state.movements.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  var value = state.items.reduce(function (n, i) { return n + Number(i.qty) * Number(i.unitCost); }, 0);
  var low = state.items.filter(function (i) { return Number(i.qty) <= Number(i.min); }).length;

  return html`<div>
    <${Head} title=${L('المخزون', 'Inventory')} sub=${L('أرصدة الأصناف وحركات الإدخال والصرف وتنبيهات الحد الأدنى', 'Stock balances, movements and minimum alerts')}
      actions=${html`<${React.Fragment}><${Btn} icon="box" onClick=${function () { setMoveModal({}); }}>${L('حركة مخزون', 'Stock movement')}</${Btn}>
        <${Btn} kind="btn-primary" icon="plus" onClick=${function () { setItemModal({}); }}>${L('صنف جديد', 'New item')}</${Btn}><//>`} />
    <div class="stats" style=${{ marginBottom: 16 }}>
      <${Stat} label=${L('أصناف مسجلة', 'Items')} value=${fmt(state.items.length)} meta=${L('في 3 مستودعات', 'Across 3 warehouses')} />
      <${Stat} tone=${low ? 'amber' : 'green'} label=${L('تحت الحد الأدنى', 'Below minimum')} value=${fmt(low)} meta=${L('تحتاج تعبئة', 'Need replenishment')} />
      <${Stat} tone="green" label=${L('قيمة المخزون', 'Stock value')} value=${money(value)} meta=${L('بسعر الوحدة', 'At unit cost')} />
      <${Stat} label=${L('حركات مسجلة', 'Movements')} value=${fmt(state.movements.length)} meta=${L('إدخال وصرف', 'In and out')} />
    </div>
    <div class="toolbar">
      <div class="row" style=${{ gap: 4 }}>
        <${Btn} small=${true} kind=${tab === 'items' ? 'btn-primary' : ''} onClick=${function () { setTab('items'); }}>${L('الأصناف', 'Items')}</${Btn}>
        <${Btn} small=${true} kind=${tab === 'moves' ? 'btn-primary' : ''} onClick=${function () { setTab('moves'); }}>${L('الحركات', 'Movements')}</${Btn}>
      </div>
      ${tab === 'items' ? html`<${React.Fragment}>
        <input class="grow" type="search" value=${q} placeholder=${L('ابحث بالصنف أو الرمز…', 'Search item or SKU…')} onChange=${function (e) { setQ(e.target.value); }} />
        <label class="check"><input type="checkbox" checked=${lowOnly} onChange=${function (e) { setLow(e.target.checked); }} />${L('المنخفضة فقط', 'Low only')}</label>
      <//>` : null}
    </div>
    ${tab === 'items' ? html`<div class="table-wrap"><table>
      <thead><tr><th>${L('الرمز', 'SKU')}</th><th>${L('الصنف', 'Item')}</th><th>${L('الفئة', 'Category')}</th><th class="num">${L('المتوفر', 'On hand')}</th><th class="num">${L('الأدنى', 'Min')}</th><th>${L('المستودع', 'Warehouse')}</th><th>${L('الانتهاء', 'Expiry')}</th><th>${L('الحالة', 'Status')}</th><th></th></tr></thead>
      <tbody>${items.map(function (i) {
        var isLow = Number(i.qty) <= Number(i.min);
        return html`<tr key=${i.id}><td class="mono small">${i.sku}</td>
          <td><strong>${i.name}</strong><div class="small muted">${L('دفعة', 'Batch')} ${i.batch || '—'} · ${money(i.unitCost)}/${i.unit}</div></td>
          <td class="small">${lbl('icat', i.category)}</td>
          <td class="num"><strong>${fmt(i.qty)}</strong> <span class="small muted">${i.unit}</span></td>
          <td class="num muted">${fmt(i.min)}</td><td class="small">${i.warehouse}</td>
          <td class="small muted">${i.expiry ? dt(i.expiry) : '—'}</td>
          <td><${Badge} kind=${isLow ? 'warn' : 'ok'} dot=${true}>${isLow ? L('منخفض', 'Low') : L('كافٍ', 'OK')}</${Badge}></td>
          <td class="actions"><div class="row-actions"><${Btn} small=${true} onClick=${function () { setMoveModal({ itemId: i.id }); }}>${L('حركة', 'Move')}</${Btn}>
            <${Btn} small=${true} kind="btn-ghost btn-icon" icon="edit" onClick=${function () { setItemModal({ record: i }); }} />
            <${Btn} small=${true} kind="btn-ghost btn-icon" icon="trash" onClick=${function () {
              if (!confirm(L('حذف ' + i.name + '؟', 'Delete ' + i.name + '?'))) return;
              HRStore.remove('items', i.id, 'حذف الصنف ' + i.name); toast(L('تم الحذف', 'Deleted'), 'warn');
            }} /></div></td></tr>`;
      })}</tbody></table>
      ${!items.length ? html`<${Empty} title=${L('لا أصناف مطابقة', 'No matching items')} />` : null}</div>`
      : html`<div class="table-wrap"><table>
        <thead><tr><th>${L('التاريخ', 'Date')}</th><th>${L('الصنف', 'Item')}</th><th>${L('النوع', 'Type')}</th><th class="num">${L('الكمية', 'Qty')}</th><th>${L('المرجع', 'Ref')}</th><th>${L('بواسطة', 'By')}</th><th>${L('ملاحظة', 'Note')}</th></tr></thead>
        <tbody>${moves.map(function (m) {
          return html`<tr key=${m.id}><td class="small">${dt(m.date)}</td><td class="small">${HRStore.nameOf('items', m.itemId)}</td>
            <td><${Badge} kind=${m.type === 'in' ? 'ok' : 'info'}>${m.type === 'in' ? L('إدخال', 'In') : L('صرف', 'Out')}</${Badge}></td>
            <td class="num">${m.type === 'in' ? '+' : '−'}${fmt(m.qty)}</td><td class="mono small">${m.ref}</td>
            <td class="small">${HRStore.nameOf('staff', m.by)}</td><td class="small muted">${m.note}</td></tr>`;
        })}</tbody></table>
        ${!moves.length ? html`<${Empty} title=${L('لا حركات مسجلة', 'No movements')} />` : null}</div>`}
    ${itemModal ? html`<${CrudForm} cfg=${withOptions(ITEM)} record=${itemModal.record} onClose=${function () { setItemModal(null); }} onSaved=${function () { setItemModal(null); }} />` : null}
    ${moveModal ? html`<${MoveForm} itemId=${moveModal.itemId} onClose=${function () { setMoveModal(null); }} onSaved=${function () { setMoveModal(null); }} />` : null}
  </div>`;
}

/* ================= التسليم ================= */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function receiptHtml(d) {
  var st = HRStore.get(), b = HRStore.byId('beneficiaries', d.beneficiaryId) || {}, c = HRStore.byId('campaigns', d.campaignId) || {}, it = HRStore.byId('items', d.itemId) || {};
  var row = function (k, v) { return '<tr><td style="padding:6px 0;color:#5c7183;width:34%">' + k + '</td><td style="font-weight:600">' + v + '</td></tr>'; };
  return '<div style="font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#14232f">' +
    '<div style="display:flex;justify-content:space-between;border-bottom:2px solid #0b5394;padding-bottom:10px;margin-bottom:14px">' +
    '<div><div style="font-weight:700;font-size:15px">' + esc(st.org.name) + '</div><div style="font-size:11px;color:#5c7183">' + esc(st.org.address) + '</div></div>' +
    '<div style="text-align:left"><div style="font-size:11px;color:#5c7183">إيصال استلام مساعدة</div><div style="font-family:monospace;font-weight:700;font-size:16px">' + esc(d.receipt) + '</div></div></div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:12px">' +
    row('المستفيد', esc(b.name || '—')) + row('كود المستفيد', esc(b.code || '—')) + row('المنطقة', esc(HRStore.areaName(b.areaId))) +
    row('الحملة', esc(c.name || '—')) + row('الصنف', esc(it.name || '—')) + row('الكمية', '<strong>' + esc(d.qty) + ' ' + esc(it.unit || '') + '</strong>') +
    row('التاريخ', esc(d.date)) + row('المسؤول', esc(HRStore.nameOf('staff', d.staffId))) + (d.note ? row('ملاحظة', esc(d.note)) : '') +
    '</table><div style="display:flex;gap:30px;margin-top:34px;font-size:11px;color:#5c7183">' +
    '<div style="flex:1;border-top:1px solid #aab;padding-top:6px">توقيع المستفيد</div><div style="flex:1;border-top:1px solid #aab;padding-top:6px">توقيع الموظف</div></div>' +
    '<div style="margin-top:22px;border:1px dashed #c66;background:#fdf1dd;color:#a85a06;padding:8px;font-size:10px;border-radius:6px">نسخة تجريبية (Demo) — بيانات وهمية، وليست إيصال إغاثة حقيقيًا.</div></div>';
}
function printReceipt(d) {
  var body = receiptHtml(d), w = null;
  try { w = window.open('', '_blank', 'width=460,height=680'); } catch (e) { w = null; }
  if (!w) {
    HRStore.download('receipt-' + d.receipt + '.html', '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + esc(d.receipt) + '</title></head><body>' + body + '</body></html>', 'text/html;charset=utf-8');
    toast(L('تم تنزيل الإيصال بدل الطباعة', 'Receipt downloaded instead'), 'warn');
    return;
  }
  w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + esc(d.receipt) + '</title><style>@page{margin:14mm}body{margin:0;padding:16px}</style></head><body>' + body + '</body></html>');
  w.document.close(); w.focus();
  setTimeout(function () { try { w.print(); } catch (e) {} }, 350);
}
function ReceiptModal(p) {
  return html`<${Modal} title=${L('إيصال — ' + p.delivery.receipt, 'Receipt — ' + p.delivery.receipt)} onClose=${p.onClose}
    footer=${html`<${React.Fragment}><${Btn} onClick=${p.onClose}>${L('إغلاق', 'Close')}</${Btn}>
      <${Btn} kind="btn-primary" icon="print" onClick=${function () { printReceipt(p.delivery); }}>${L('طباعة', 'Print')}</${Btn}><//>`}>
    <div class="receipt" dangerouslySetInnerHTML=${{ __html: receiptHtml(p.delivery) }}></div></${Modal}>`;
}

function DeliveryForm(p) {
  var state = useStore();
  var f = useForm({
    beneficiaryId: p.preset || (state.beneficiaries[0] || {}).id, campaignId: (state.campaigns[0] || {}).id,
    itemId: (state.items[0] || {}).id, qty: 1, date: HRStore.today(), staffId: (state.staff[0] || {}).id, note: ''
  });
  var es = useState(''), err = es[0], setErr = es[1];
  var os = useState(false), allow = os[0], setAllow = os[1];
  var rs = useState(null), created = rs[0], setCreated = rs[1];
  var item = HRStore.byId('items', f.v.itemId), ben = HRStore.byId('beneficiaries', f.v.beneficiaryId);

  function submit() {
    var q = Number(f.v.qty);
    if (!f.v.beneficiaryId || !f.v.campaignId || !f.v.itemId) { setErr(L('اختر المستفيد والحملة والصنف', 'Choose beneficiary, campaign and item')); return; }
    if (!q || q <= 0) { setErr(L('الكمية يجب أن تكون أكبر من صفر', 'Quantity must be > 0')); return; }
    if (ben && ben.status === 'suspended') { setErr(L('المستفيد موقوف — لا يمكن التسليم له.', 'Beneficiary is suspended.')); return; }
    if (ben && ben.status === 'pending') { setErr(L('المستفيد قيد التحقق — أكمل التحقق أولًا.', 'Beneficiary is pending verification.')); return; }
    var con = HRStore.deliveryConflict(f.v);
    if (con && con.kind === 'duplicate') { setErr(L('تكرار مسجّل: نفس المستفيد استلم نفس الصنف من نفس الحملة اليوم (الإيصال ' + con.record.receipt + ').', 'Duplicate: same beneficiary, item and campaign today (' + con.record.receipt + ').')); return; }
    if (con && con.kind === 'same_day' && !allow) { setErr(L('استلم من نفس الحملة اليوم (الإيصال ' + con.record.receipt + '). أشّر «حصة إضافية» إن كانت مستحقة.', 'Already received from this campaign today (' + con.record.receipt + '). Tick extra ration if justified.')); return; }
    var stock = HRStore.stockIssue(f.v.itemId, q);
    if (stock) { setErr(L('الكمية أكبر من المتوفر (' + fmt(stock.available) + ').', 'Exceeds stock on hand (' + fmt(stock.available) + ').')); return; }

    var next = 1000;
    state.deliveries.forEach(function (d) { var n = parseInt(String(d.receipt).replace(/\D+/g, ''), 10); if (!isNaN(n) && n > next) next = n; });
    var rec = { id: 'DL-' + Date.now(), receipt: 'RCP-' + (next + 1), beneficiaryId: f.v.beneficiaryId, campaignId: f.v.campaignId, itemId: f.v.itemId, qty: q, date: f.v.date, staffId: f.v.staffId, note: f.v.note || '' };
    HRStore.update(function (s) {
      s.deliveries.unshift(rec);
      s.items = s.items.map(function (i) { return i.id === f.v.itemId ? Object.assign({}, i, { qty: Number(i.qty) - q }) : i; });
      s.movements.unshift({ id: 'MV-' + Date.now(), itemId: f.v.itemId, type: 'out', qty: q, date: f.v.date, ref: rec.receipt, by: f.v.staffId, note: 'تسليم لمستفيد' });
      s.campaigns = s.campaigns.map(function (c) { return c.id === f.v.campaignId ? Object.assign({}, c, { distributed: Number(c.distributed) + q }) : c; });
      s.audit.unshift({ id: 'AU-' + Date.now(), at: new Date().toISOString(), actor: 'مستخدم تجريبي', action: 'create', detail: 'استلام ' + rec.receipt + ' — ' + (ben ? ben.code : '') + ' — ' + q + ' ' + (item ? item.unit : '') });
    }, { audit: null });
    toast(L('تم تسجيل ' + rec.receipt, rec.receipt + ' recorded'));
    setCreated(rec);
  }
  if (created) return html`<${ReceiptModal} delivery=${created} onClose=${p.onClose} />`;

  return html`<${Modal} wide=${true} title=${L('تسجيل استلام مساعدة', 'Record a delivery')} onClose=${p.onClose}
    footer=${html`<${React.Fragment}><${Btn} onClick=${p.onClose}>${L('إلغاء', 'Cancel')}</${Btn}>
      <${Btn} kind="btn-green" icon="check" onClick=${submit}>${L('تسجيل الاستلام', 'Record')}</${Btn}><//>`}>
    ${err ? html`<div class="notice bad" style=${{ marginBottom: 12 }}><${Ico} name="alert" size=${16} /><span>${err}</span></div>` : null}
    <div class="form-grid">
      <${Field} label=${L('المستفيد', 'Beneficiary')} req=${true}><select value=${f.v.beneficiaryId} onChange=${function (e) { f.set('beneficiaryId', e.target.value); }}>
        ${state.beneficiaries.map(function (b) { return html`<option key=${b.id} value=${b.id}>${b.name} — ${b.code}</option>`; })}</select></${Field}>
      <${Field} label=${L('الحملة', 'Campaign')} req=${true}><select value=${f.v.campaignId} onChange=${function (e) { f.set('campaignId', e.target.value); }}>
        ${state.campaigns.map(function (c) { return html`<option key=${c.id} value=${c.id}>${c.name}</option>`; })}</select></${Field}>
      <${Field} label=${L('الصنف', 'Item')} req=${true}><select value=${f.v.itemId} onChange=${function (e) { f.set('itemId', e.target.value); }}>
        ${state.items.map(function (i) { return html`<option key=${i.id} value=${i.id}>${i.name} — ${fmt(i.qty)} ${i.unit}</option>`; })}</select></${Field}>
      <${Field} label=${L('الكمية', 'Quantity')} req=${true}><input type="number" min="1" value=${f.v.qty} onChange=${function (e) { f.set('qty', e.target.value); }} /></${Field}>
      <${Field} label=${L('التاريخ', 'Date')}><input type="date" value=${f.v.date} onChange=${function (e) { f.set('date', e.target.value); }} /></${Field}>
      <${Field} label=${L('المسلّم', 'Issued by')}><select value=${f.v.staffId} onChange=${function (e) { f.set('staffId', e.target.value); }}>
        ${state.staff.map(function (s) { return html`<option key=${s.id} value=${s.id}>${s.name}</option>`; })}</select></${Field}>
    </div>
    <label class="check" style=${{ marginBottom: 10 }}><input type="checkbox" checked=${allow} onChange=${function (e) { setAllow(e.target.checked); }} />
      ${L('سماح بحصة إضافية في نفس اليوم (استثناء موثّق)', 'Allow an extra ration the same day (documented)')}</label>
    <${Field} label=${L('ملاحظة', 'Note')}><input type="text" value=${f.v.note} onChange=${function (e) { f.set('note', e.target.value); }} /></${Field}>
    <div class="notice"><${Ico} name="info" size=${16} /><span>${L('سيُخصم من المخزون تلقائيًا، ويُمنع التكرار لنفس المستفيد/الصنف/الحملة في نفس اليوم.', 'Stock is deducted automatically; duplicates for the same beneficiary/item/campaign/day are blocked.')}</span></div>
  </${Modal}>`;
}

function Deliveries() {
  var state = useStore();
  var qs = useState(''), q = qs[0], setQ = qs[1];
  var fc = useState('all'), fCamp = fc[0], setFCamp = fc[1];
  var fm = useState(false), formOpen = fm[0], setForm = fm[1];
  var rv = useState(null), viewing = rv[0], setViewing = rv[1];
  var rows = state.deliveries.filter(function (d) {
    if (fCamp !== 'all' && d.campaignId !== fCamp) return false;
    var t = q.trim().toLowerCase();
    return !t || [d.receipt, HRStore.nameOf('beneficiaries', d.beneficiaryId), HRStore.nameOf('campaigns', d.campaignId), HRStore.nameOf('items', d.itemId)].join(' ').toLowerCase().indexOf(t) !== -1;
  }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || String(b.receipt).localeCompare(String(a.receipt)); });
  var month = state.deliveries.filter(function (d) { return HRStore.ym(d.date) === HRStore.ym(HRStore.today()); });

  function del(d) {
    if (!confirm(L('حذف ' + d.receipt + ' وإرجاع الكمية للمخزون؟', 'Delete ' + d.receipt + ' and restore stock?'))) return;
    HRStore.update(function (s) {
      s.deliveries = s.deliveries.filter(function (x) { return x.id !== d.id; });
      s.items = s.items.map(function (i) { return i.id === d.itemId ? Object.assign({}, i, { qty: Number(i.qty) + Number(d.qty) }) : i; });
      s.campaigns = s.campaigns.map(function (c) { return c.id === d.campaignId ? Object.assign({}, c, { distributed: Math.max(0, Number(c.distributed) - Number(d.qty)) }) : c; });
      s.audit.unshift({ id: 'AU-' + Date.now(), at: new Date().toISOString(), actor: 'مستخدم تجريبي', action: 'delete', detail: 'حذف الاستلام ' + d.receipt + ' وإرجاع ' + d.qty });
    }, { audit: null });
    toast(L('تم الحذف وإرجاع الكمية', 'Deleted and stock restored'), 'warn');
  }
  return html`<div>
    <${Head} title=${L('التسليم', 'Deliveries')} sub=${L('تسجيل استلام المستفيدين مع إيصال ومنع تكرار وخصم المخزون', 'Record deliveries with receipts, duplicate blocking and stock deduction')}
      actions=${html`<${React.Fragment}><${Btn} icon="download" onClick=${function () {
        HRStore.exportCsv('deliveries.csv', ['Receipt', 'Date', 'Beneficiary', 'Code', 'Area', 'Campaign', 'Item', 'Qty', 'Staff'],
          rows.map(function (d) { var b = HRStore.byId('beneficiaries', d.beneficiaryId) || {}; return [d.receipt, d.date, b.name, b.code, HRStore.areaName(b.areaId), HRStore.nameOf('campaigns', d.campaignId), HRStore.nameOf('items', d.itemId), d.qty, HRStore.nameOf('staff', d.staffId)]; }));
        toast(L('تم التصدير', 'Exported'));
      }}>CSV</${Btn}><${Btn} kind="btn-primary" icon="plus" onClick=${function () { setForm(true); }}>${L('تسجيل استلام', 'Record delivery')}</${Btn}><//>`} />
    <div class="stats" style=${{ marginBottom: 16 }}>
      <${Stat} label=${L('إجمالي الاستلامات', 'Total deliveries')} value=${fmt(state.deliveries.length)} meta=${L('كل الحملات', 'All campaigns')} />
      <${Stat} tone="green" label=${L('هذا الشهر', 'This month')} value=${fmt(month.length)} meta=${HRStore.today().slice(0, 7)} />
      <${Stat} label=${L('وحدات هذا الشهر', 'Units this month')} value=${fmt(month.reduce(function (n, d) { return n + Number(d.qty); }, 0))} meta=${L('من المخزون', 'From stock')} />
    </div>
    <div class="toolbar">
      <input class="grow" type="search" value=${q} placeholder=${L('ابحث بالإيصال أو المستفيد…', 'Search receipt or beneficiary…')} onChange=${function (e) { setQ(e.target.value); }} />
      <select value=${fCamp} onChange=${function (e) { setFCamp(e.target.value); }} style=${{ width: 'auto' }}><option value="all">${L('كل الحملات', 'All campaigns')}</option>
        ${state.campaigns.map(function (c) { return html`<option key=${c.id} value=${c.id}>${c.name}</option>`; })}</select>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>${L('الإيصال', 'Receipt')}</th><th>${L('المستفيد', 'Beneficiary')}</th><th>${L('الحملة', 'Campaign')}</th><th>${L('الصنف', 'Item')}</th><th class="num">${L('الكمية', 'Qty')}</th><th>${L('التاريخ', 'Date')}</th><th>${L('المسلّم', 'Issued by')}</th><th></th></tr></thead>
      <tbody>${rows.map(function (d) {
        var b = HRStore.byId('beneficiaries', d.beneficiaryId) || {};
        return html`<tr key=${d.id}><td class="mono">${d.receipt}</td>
          <td><a href=${'#/beneficiaries/' + d.beneficiaryId}><strong>${b.name || '—'}</strong></a><div class="small muted">${HRStore.areaName(b.areaId)}</div></td>
          <td class="small">${HRStore.nameOf('campaigns', d.campaignId)}</td><td class="small">${HRStore.nameOf('items', d.itemId)}</td>
          <td class="num">${fmt(d.qty)}</td><td class="small muted">${dt(d.date)}</td><td class="small">${HRStore.nameOf('staff', d.staffId)}</td>
          <td class="actions"><div class="row-actions"><${Btn} small=${true} onClick=${function () { setViewing(d); }}>${L('إيصال', 'Receipt')}</${Btn}>
            <${Btn} small=${true} kind="btn-ghost btn-icon" icon="trash" onClick=${function () { del(d); }} /></div></td></tr>`;
      })}</tbody></table>
      ${!rows.length ? html`<${Empty} title=${L('لا استلامات مطابقة', 'No matching deliveries')} action=${html`<${Btn} kind="btn-primary" onClick=${function () { setForm(true); }}>${L('تسجيل استلام', 'Record delivery')}</${Btn}>`} />` : null}
    </div>
    ${formOpen ? html`<${DeliveryForm} onClose=${function () { setForm(false); }} />` : null}
    ${viewing ? html`<${ReceiptModal} delivery=${viewing} onClose=${function () { setViewing(null); }} />` : null}
  </div>`;
}

/* ================= التقارير ================= */
function Reports() {
  var state = useStore(), s = HRStore.stats();
  var areas = state.areas.map(function (a) {
    var bs = state.beneficiaries.filter(function (b) { return b.areaId === a.id; });
    var ds = state.deliveries.filter(function (d) { var b = HRStore.byId('beneficiaries', d.beneficiaryId); return b && b.areaId === a.id; });
    return { id: a.id, name: a.name, ben: bs.length, mem: bs.reduce(function (n, b) { return n + Number(b.householdSize); }, 0), del: ds.length, units: ds.reduce(function (n, d) { return n + Number(d.qty); }, 0) };
  });
  var byCat = HRData.catalog.complaintCategories.map(function (c) { return { label: lbl('ccat', c), value: state.complaints.filter(function (x) { return x.category === c; }).length }; }).filter(function (x) { return x.value; });
  return html`<div>
    <div class="print-only" style=${{ marginBottom: 12 }}><h2 style=${{ margin: 0 }}>${state.org.name}</h2><p class="small">${L('تقرير عام — نسخة تجريبية', 'General report — demo build')} · ${dt(HRStore.today())}</p></div>
    <${Head} title=${L('التقارير', 'Reports')} sub=${L('تجميعات محسوبة من البيانات الحالية، قابلة للتصدير والطباعة', 'Aggregates computed from current data')}
      actions=${html`<${React.Fragment}><${Btn} icon="print" onClick=${function () { window.print(); }}>${L('طباعة', 'Print')}</${Btn}>
        <${Btn} icon="download" onClick=${function () { HRStore.download('hrm-demo-report.json', JSON.stringify({ at: new Date().toISOString(), stats: s, areas: areas, campaigns: state.campaigns }, null, 2), 'application/json'); toast(L('تم التصدير', 'Exported')); }}>JSON</${Btn}><//>`} />
    <div class="stats" style=${{ marginBottom: 16 }}>
      <${Stat} label=${L('مستفيدون', 'Beneficiaries')} value=${fmt(s.totalBeneficiaries)} meta=${L('نشط ' + s.activeBeneficiaries, 'Active ' + s.activeBeneficiaries)} />
      <${Stat} tone="green" label=${L('أفراد مغطون', 'Members covered')} value=${fmt(s.members)} meta=${L('من سجلات الأسر', 'From household records')} />
      <${Stat} label=${L('استلامات', 'Deliveries')} value=${fmt(s.deliveries)} meta=${L(s.monthUnits + ' وحدة هذا الشهر', s.monthUnits + ' units this month')} />
      <${Stat} tone="amber" label=${L('قيمة المخزون', 'Stock value')} value=${money(s.stockValue)} meta=${L(s.lowStock + ' أصناف منخفضة', s.lowStock + ' low items')} />
    </div>
    <div class="card" style=${{ marginBottom: 16 }}>
      <div class="card-head"><h2>${L('التغطية حسب المنطقة', 'Coverage by area')}</h2><${Btn} small=${true} kind="no-print" icon="download" onClick=${function () {
        HRStore.exportCsv('areas-report.csv', ['Area', 'Beneficiaries', 'Members', 'Deliveries', 'Units'], areas.map(function (r) { return [r.name, r.ben, r.mem, r.del, r.units]; }));
        toast(L('تم التصدير', 'Exported'));
      }}>CSV</${Btn}></div>
      <div class="table-wrap" style=${{ border: 0 }}><table>
        <thead><tr><th>${L('المنطقة', 'Area')}</th><th class="num">${L('مستفيدون', 'Beneficiaries')}</th><th class="num">${L('أفراد', 'Members')}</th><th class="num">${L('استلامات', 'Deliveries')}</th><th class="num">${L('وحدات', 'Units')}</th><th>${L('الحصة', 'Share')}</th></tr></thead>
        <tbody>${areas.map(function (r) {
          return html`<tr key=${r.id}><td><strong>${r.name}</strong></td><td class="num">${fmt(r.ben)}</td><td class="num">${fmt(r.mem)}</td><td class="num">${fmt(r.del)}</td><td class="num">${fmt(r.units)}</td>
            <td><div class="progress-line"><${Prog} value=${r.del} max=${s.deliveries} /><span class="small muted">${pct(r.del, s.deliveries)}%</span></div></td></tr>`;
        })}</tbody></table></div>
    </div>
    <div class="grid cols-2">
      <div class="card"><div class="card-head"><h2>${L('أداء الحملات', 'Campaign performance')}</h2><${Btn} small=${true} kind="no-print" icon="download" onClick=${function () {
        HRStore.exportCsv('campaigns-report.csv', ['Campaign', 'Status', 'Target', 'Distributed', 'Progress %', 'Budget', 'Spent'],
          state.campaigns.map(function (c) { return [c.name, lbl('cstatus', c.status), c.target, c.distributed, pct(c.distributed, c.target), c.budget, c.spent]; }));
        toast(L('تم التصدير', 'Exported'));
      }}>CSV</${Btn}></div>
        <div class="table-wrap" style=${{ border: 0 }}><table>
          <thead><tr><th>${L('الحملة', 'Campaign')}</th><th class="num">${L('مستهدف', 'Target')}</th><th class="num">${L('موزع', 'Distributed')}</th><th>${L('الإنجاز', 'Progress')}</th><th class="num">${L('المصروف', 'Spent')}</th></tr></thead>
          <tbody>${state.campaigns.map(function (c) {
            return html`<tr key=${c.id}><td><a href=${'#/campaigns/' + c.id}>${c.name}</a><div class="small muted">${lbl('cstatus', c.status)}</div></td>
              <td class="num">${fmt(c.target)}</td><td class="num">${fmt(c.distributed)}</td>
              <td><div class="progress-line"><${Prog} value=${c.distributed} max=${c.target} tone="green" /><span class="small muted">${pct(c.distributed, c.target)}%</span></div></td>
              <td class="num small">${money(c.spent)}</td></tr>`;
          })}</tbody></table></div></div>
      <div class="card"><div class="card-head"><h2>${L('الشكاوى حسب التصنيف', 'Complaints by category')}</h2></div>
        ${byCat.length ? html`<${Bars} data=${byCat} color="var(--amber)" />` : html`<${Empty} title=${L('لا شكاوى مسجلة', 'No complaints')} />`}
        <div class="divider"></div>
        <div class="stack" style=${{ gap: 6 }}>${HRData.catalog.complaintStatus.map(function (st) {
          return html`<div class="row between" key=${st}><span>${lbl('tstatus', st)}</span><strong>${fmt(state.complaints.filter(function (c) { return c.status === st; }).length)}</strong></div>`;
        })}</div></div>
    </div>
    <div class="card" style=${{ marginTop: 16 }}><div class="card-head"><h2>${L('قيمة المخزون', 'Inventory valuation')}</h2><${Btn} small=${true} kind="no-print" icon="download" onClick=${function () {
      HRStore.exportCsv('inventory-report.csv', ['SKU', 'Item', 'Category', 'Qty', 'Unit', 'Min', 'Unit cost', 'Value'],
        state.items.map(function (i) { return [i.sku, i.name, lbl('icat', i.category), i.qty, i.unit, i.min, i.unitCost, Number(i.qty) * Number(i.unitCost)]; }));
      toast(L('تم التصدير', 'Exported'));
    }}>CSV</${Btn}></div>
      <div class="table-wrap" style=${{ border: 0 }}><table>
        <thead><tr><th>${L('الصنف', 'Item')}</th><th class="num">${L('المتوفر', 'On hand')}</th><th class="num">${L('الأدنى', 'Min')}</th><th class="num">${L('تكلفة الوحدة', 'Unit cost')}</th><th class="num">${L('القيمة', 'Value')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
        <tbody>${state.items.map(function (i) {
          var low = Number(i.qty) <= Number(i.min);
          return html`<tr key=${i.id}><td>${i.name}</td><td class="num">${fmt(i.qty)} <span class="small muted">${i.unit}</span></td><td class="num muted">${fmt(i.min)}</td>
            <td class="num small">${money(i.unitCost)}</td><td class="num">${money(Number(i.qty) * Number(i.unitCost))}</td>
            <td><${Badge} kind=${low ? 'warn' : 'ok'}>${low ? L('منخفض', 'Low') : L('كافٍ', 'OK')}</${Badge}></td></tr>`;
        })}</tbody>
        <tfoot><tr><td colspan="4" class="strong">${L('الإجمالي', 'Total')}</td><td class="num strong">${money(s.stockValue)}</td><td></td></tr></tfoot>
      </table></div></div>
    <p class="small muted" style=${{ marginTop: 14 }}>${L('كل الأرقام محسوبة لحظيًا من البيانات التجريبية، ولا تمثل سجلات إغاثة حقيقية.', 'All figures are computed live from demo data and do not represent real relief records.')}</p>
  </div>`;
}

/* ================= الإعدادات ================= */
function Settings() {
  var state = useStore();
  var of = useState({ name: state.org.name, phone: state.org.phone, email: state.org.email, address: state.org.address });
  var org = of[0], setOrg = of[1];
  function setO(k, v) { var n = Object.assign({}, org); n[k] = v; setOrg(n); }
  return html`<div>
    <${Head} title=${L('الإعدادات', 'Settings')} sub=${L('بيانات المؤسسة والمظهر والبيانات المحلية وسجل التدقيق', 'Organisation, appearance, local data and audit log')} />
    <div class="grid cols-2">
      <div class="card"><div class="card-head"><h2>${L('بيانات المؤسسة', 'Organisation')}</h2></div>
        <${Field} label=${L('اسم المؤسسة', 'Name')}><input type="text" value=${org.name} onChange=${function (e) { setO('name', e.target.value); }} /></${Field}>
        <div class="form-grid"><${Field} label=${L('الهاتف', 'Phone')}><input type="text" value=${org.phone} onChange=${function (e) { setO('phone', e.target.value); }} /></${Field}>
          <${Field} label=${L('البريد', 'Email')}><input type="text" value=${org.email} onChange=${function (e) { setO('email', e.target.value); }} /></${Field}></div>
        <${Field} label=${L('العنوان', 'Address')}><input type="text" value=${org.address} onChange=${function (e) { setO('address', e.target.value); }} /></${Field}>
        <${Btn} kind="btn-primary" onClick=${function () {
          HRStore.update(function (s) { s.org = Object.assign({}, s.org, org); }, { audit: { action: 'update', detail: 'تحديث بيانات المؤسسة' } });
          toast(L('تم الحفظ', 'Saved'));
        }}>${L('حفظ', 'Save')}</${Btn}></div>
      <div class="card"><div class="card-head"><h2>${L('المظهر واللغة', 'Appearance')}</h2></div>
        <div class="form-grid">
          <${Field} label=${L('المظهر', 'Theme')}><select value=${state.prefs.theme} onChange=${function (e) { HRStore.setPref('theme', e.target.value); }}>
            <option value="light">${L('فاتح', 'Light')}</option><option value="dark">${L('داكن', 'Dark')}</option></select></${Field}>
          <${Field} label=${L('اللغة', 'Language')}><select value=${state.prefs.lang} onChange=${function (e) { HRStore.setPref('lang', e.target.value); }}>
            <option value="ar">${L('العربية (RTL)', 'Arabic (RTL)')}</option><option value="en">English (LTR)</option></select></${Field}>
          <${Field} label=${L('صفوف الصفحة', 'Rows per page')}><select value=${String(state.prefs.perPage)} onChange=${function (e) { HRStore.setPref('perPage', Number(e.target.value)); }}>
            <option value="10">10</option><option value="20">20</option><option value="50">50</option></select></${Field}>
        </div>
        <div class="notice"><${Ico} name="info" size=${16} /><span>${L('المظهر واللغة يُحفظان في هذا المتصفح فقط.', 'Theme and language are saved in this browser only.')}</span></div></div>
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('البيانات المحلية', 'Local data')}</h2></div>
        <div class="stack" style=${{ gap: 8, marginBottom: 12 }}>
          <div class="row between"><span class="small muted">${L('مفتاح التخزين', 'Storage key')}</span><span class="mono small">hr_demo_state_v1</span></div>
          <div class="row between"><span class="small muted">${L('المحتوى', 'Content')}</span><span class="small">${L(fmt(state.beneficiaries.length) + ' مستفيد · ' + fmt(state.deliveries.length) + ' استلام', fmt(state.beneficiaries.length) + ' beneficiaries · ' + fmt(state.deliveries.length) + ' deliveries')}</span></div>
          <div class="row between"><span class="small muted">${L('طابور العمليات', 'Queue')}</span><span class="small">${fmt((state.queue || []).length)}</span></div>
        </div>
        <div class="row wrap" style=${{ gap: 8 }}>
          <${Btn} icon="download" onClick=${function () { HRStore.download('hrm-demo-backup.json', JSON.stringify(state, null, 2), 'application/json'); toast(L('تم التصدير', 'Exported')); }}>${L('تصدير JSON', 'Export JSON')}</${Btn}>
          ${(state.queue || []).length ? html`<${Btn} onClick=${function () { var n = HRStore.flushQueue(); toast(L('تمت مزامنة ' + n + ' عملية (محاكاة)', 'Synced ' + n + ' (simulated)')); }}>${L('تفريغ الطابور', 'Flush queue')}</${Btn}>` : null}
          <${Btn} kind="btn-danger" onClick=${function () {
            if (!confirm(L('إعادة تعيين كل البيانات إلى النسخة الأصلية؟ ستفقد تعديلاتك.', 'Reset all data to the original seed? Your changes will be lost.'))) return;
            HRStore.resetDemo(); location.hash = '#/'; toast(L('تمت إعادة التعيين', 'Demo reset'), 'warn');
          }}>${L('إعادة تعيين', 'Reset')}</${Btn}>
        </div>
        <div class="notice warn" style=${{ marginTop: 12 }}><${Ico} name="alert" size=${16} /><span>${L('بلا خادم: كل البيانات في localStorage ويمكن مسحها من إعدادات المتصفح.', 'No server: all data lives in localStorage and can be cleared from browser settings.')}</span></div></div>
      <div class="card"><div class="card-head"><h2>${L('حول هذه النسخة', 'About')}</h2></div>
        <dl class="kv">
          <div><dt>${L('الإصدار', 'Version')}</dt><dd>1.0.0-demo</dd></div>
          <div><dt>${L('الوضع', 'Mode')}</dt><dd>${L('تجريبي بالكامل', 'Demo only')}</dd></div>
          <div><dt>${L('الواجهة', 'Stack')}</dt><dd>React 18 UMD + htm</dd></div>
          <div><dt>${L('التخزين', 'Storage')}</dt><dd>localStorage</dd></div>
          <div><dt>${L('الاتصال', 'Connection')}</dt><dd>${HRStore.isOnline() ? L('متصل', 'Online') : L('غير متصل', 'Offline')}</dd></div>
          <div><dt>${L('حملات', 'Campaigns')}</dt><dd>${fmt(state.campaigns.length)}</dd></div>
        </dl>
        <div class="divider"></div>
        <p class="small muted">${L('عرض واجهات ووظائف فقط: لا مصادقة، ولا خادم، ولا سجلات حقيقية. راجع README و SECURITY و DATABASE_SCHEMA للفرق عن البنية الإنتاجية المقترحة.', 'UI and flows only: no auth, no server, no real records. See README, SECURITY and DATABASE_SCHEMA.')}</p></div>
    </div>
    <div class="card" style=${{ marginTop: 16 }}><div class="card-head"><h2>${L('سجل التدقيق (محلي)', 'Audit log (local)')}</h2><span class="small muted">${L('آخر 15 حركة', 'Last 15 actions')}</span></div>
      <div class="table-wrap" style=${{ border: 0 }}><table>
        <thead><tr><th>${L('الوقت', 'Time')}</th><th>${L('المستخدم', 'Actor')}</th><th>${L('الإجراء', 'Action')}</th><th>${L('التفاصيل', 'Details')}</th></tr></thead>
        <tbody>${state.audit.slice(0, 15).map(function (a) {
          return html`<tr key=${a.id}><td class="small mono">${String(a.at).replace('T', ' ').slice(0, 16)}</td><td class="small">${a.actor}</td>
            <td><${Badge} kind=${a.action === 'delete' ? 'bad' : a.action === 'create' ? 'ok' : 'info'}>${a.action}</${Badge}></td><td class="small">${a.detail}</td></tr>`;
        })}</tbody></table></div></div>
  </div>`;
}

function NotFound() {
  return html`<div class="card" style=${{ marginTop: 30 }}><div class="empty">
    <div class="avatar lg" style=${{ margin: '0 auto 12px' }}>404</div>
    <strong style=${{ fontSize: '1.1rem' }}>${L('الصفحة غير موجودة', 'Page not found')}</strong>
    <span>${L('الرابط الذي فتحته غير معروف في هذه النسخة التجريبية.', 'This link does not exist in the demo build.')}</span>
    <a class="btn btn-primary" href="#/">${L('لوحة التحكم', 'Go to dashboard')}</a></div></div>`;
}

/* ================= التوجيه والتشغيل ================= */
function renderRoute(route) {
  var p = route.parts;
  if (!p.length) return html`<${Dashboard} />`;
  switch (p[0]) {
    case 'beneficiaries': return p[1] ? html`<${Profile} id=${p[1]} />` : html`<${Crud} cfg=${withOptions(BEN)} />`;
    case 'areas': return html`<${Crud} cfg=${withOptions(AREA)} />`;
    case 'distributions': return html`<${Crud} cfg=${withOptions(DIST)} />`;
    case 'inventory': return html`<${Inventory} />`;
    case 'campaigns': return p[1] ? html`<${CampaignDetail} id=${p[1]} />` : html`<${Crud} cfg=${withOptions(CAMP)} />`;
    case 'deliveries': return html`<${Deliveries} />`;
    case 'staff': return html`<${Crud} cfg=${withOptions(STAFF)} />`;
    case 'complaints': return html`<${Crud} cfg=${withOptions(COMP)} />`;
    case 'reports': return html`<${Reports} />`;
    case 'settings': return html`<${Settings} />`;
    default: return html`<${NotFound} />`;
  }
}

function boot() {
  if (!window.React || !window.ReactDOM || !window.htm) return;
  var root = document.getElementById('root');
  if (!root) return;
  root.setAttribute('data-mounted', '1');
  ReactDOM.createRoot(root).render(html`<${App} />`);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
