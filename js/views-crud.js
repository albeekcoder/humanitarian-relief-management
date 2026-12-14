'use strict';
/* js/views-crud.js — محرك CRUD عام + إعدادات الوحدات + ملف المستفيد + تفاصيل الحملة */

/* ================= محرك CRUD عام ================= */
function CrudForm(p) {
  var cfg = p.cfg, state = useStore(), rec = p.record || null;
  var f = useForm(rec ? Object.assign({}, rec) : cfg.make());
  var es = useState({}), errs = es[0], setErrs = es[1];
  var ds = useState(null), dups = ds[0], setDups = ds[1];

  function opts(fd) {
    if (fd.options) return fd.options;
    if (fd.from) return state[fd.from].map(function (r) { return { value: r.id, label: r.name || r.title }; });
    return [];
  }
  function toggle(k, val) {
    var l = (f.v[k] || []).slice(), i = l.indexOf(val);
    if (i === -1) l.push(val); else l.splice(i, 1);
    f.set(k, l);
  }
  function save(force) {
    var e = {};
    cfg.fields.forEach(function (fd) {
      if (fd.req && !String(f.v[fd.k] === undefined ? '' : f.v[fd.k]).trim()) e[fd.k] = L('حقل مطلوب', 'Required');
    });
    if (cfg.validate) Object.assign(e, cfg.validate(f.v) || {});
    setErrs(e);
    if (Object.keys(e).length) return;
    if (cfg.dup && !force) {
      var m = cfg.dup(f.v, rec ? rec.id : null);
      if (m.length) { setDups(m); return; }
    }
    var v = Object.assign({}, f.v);
    if (cfg.cast) v = cfg.cast(v);
    if (rec) {
      HRStore.patch(cfg.col, rec.id, v, cfg.audit + ' ' + (rec.code || rec.name || rec.id));
      toast(L('تم تحديث السجل', 'Record updated'));
    } else {
      v = Object.assign(v, cfg.ident(v));
      HRStore.add(cfg.col, v, cfg.audit + ' ' + (v.code || v.name));
      toast(L('تمت الإضافة', 'Record added'));
    }
    p.onSaved();
  }
  function control(fd) {
    var val = f.v[fd.k];
    if (fd.type === 'select') {
      return html`<select value=${val || ''} onChange=${function (e) { f.set(fd.k, e.target.value); }}>
        ${opts(fd).map(function (o) { return html`<option key=${o.value} value=${o.value}>${o.label}</option>`; })}</select>`;
    }
    if (fd.type === 'checks') {
      return html`<div class="checks">${opts(fd).map(function (o) {
        return html`<label class="check" key=${o.value}><input type="checkbox" checked=${(val || []).indexOf(o.value) !== -1}
          onChange=${function () { toggle(fd.k, o.value); }} />${o.label}</label>`;
      })}</div>`;
    }
    if (fd.type === 'textarea') return html`<textarea value=${val || ''} onChange=${function (e) { f.set(fd.k, e.target.value); }}></textarea>`;
    return html`<input type=${fd.type || 'text'} value=${val === undefined || val === null ? '' : val} min=${fd.min}
      onChange=${function (e) { f.set(fd.k, e.target.value); }} />`;
  }
  var normal = cfg.fields.filter(function (fd) { return !fd.full; });
  var full = cfg.fields.filter(function (fd) { return fd.full; });

  return html`<${Modal} wide=${!cfg.narrow} title=${rec ? cfg.editTitle : cfg.newTitle} onClose=${p.onClose}
    footer=${html`<${React.Fragment}><${Btn} onClick=${p.onClose}>${L('إلغاء', 'Cancel')}</${Btn}>
      <${Btn} kind="btn-primary" icon="check" onClick=${function () { save(false); }}>${L('حفظ', 'Save')}</${Btn}><//>`}>
    <div class="form-grid">${normal.map(function (fd) {
      return html`<${Field} key=${fd.k} label=${TT(fd.t)} req=${fd.req} err=${errs[fd.k]} hint=${fd.hint ? TT(fd.hint) : null}>${control(fd)}</${Field}>`;
    })}</div>
    ${full.map(function (fd) {
      return html`<${Field} key=${fd.k} label=${TT(fd.t)} req=${fd.req} err=${errs[fd.k]} hint=${fd.hint ? TT(fd.hint) : null}>${control(fd)}</${Field}>`;
    })}
    ${dups ? html`<${Modal} title=${L('تسجيل محتمل مكرر', 'Possible duplicate')} onClose=${function () { setDups(null); }}
      footer=${html`<${React.Fragment}><${Btn} onClick=${function () { setDups(null); }}>${L('رجوع للتعديل', 'Back')}</${Btn}>
        <${Btn} kind="btn-danger" onClick=${function () { setDups(null); save(true); }}>${L('حفظ على أي حال', 'Save anyway')}</${Btn}><//>`}>
      <div class="notice warn"><${Ico} name="alert" size=${16} /><span>${L('سجلات قريبة بنفس الاسم أو الهاتف. راجعها قبل المتابعة.', 'Existing records match this name or phone.')}</span></div>
      <div class="table-wrap" style=${{ marginTop: 12 }}><table><thead><tr><th>${L('الكود', 'Code')}</th><th>${L('الاسم', 'Name')}</th><th>${L('المنطقة', 'Area')}</th><th>${L('الهاتف', 'Phone')}</th><th>${L('سبب التشابه', 'Match')}</th></tr></thead>
        <tbody>${dups.map(function (m, i) {
          var why = m.reasons.indexOf('phone') !== -1 ? L('نفس الهاتف', 'Same phone') : m.reasons.indexOf('name') !== -1 ? L('نفس الاسم', 'Same name') : L('اسم متشابه', 'Similar name');
          return html`<tr key=${i}><td class="mono">${m.record.code}</td><td>${m.record.name}</td><td>${HRStore.areaName(m.record.areaId)}</td><td class="mono small">${m.record.phone}</td><td><${Badge} kind="warn">${why}</${Badge}></td></tr>`;
        })}</tbody></table></div></${Modal}>` : null}
  </${Modal}>`;
}

function Crud(p) {
  var cfg = p.cfg, state = useStore();
  var qs = useState(''), q = qs[0], setQ = qs[1];
  var fs = useState({}), filters = fs[0], setFilters = fs[1];
  var pg = useState(1), page = pg[0], setPage = pg[1];
  var ed = useState(null), editing = ed[0], setEditing = ed[1];

  useEffect(function () { setPage(1); }, [q, filters]);

  var rows = useMemo(function () {
    var t = q.trim().toLowerCase();
    var out = (state[cfg.col] || []).filter(function (r) {
      for (var i = 0; i < (cfg.filters || []).length; i++) {
        var fd = cfg.filters[i];
        if (filters[fd.k] && filters[fd.k] !== 'all' && r[fd.field || fd.k] !== filters[fd.k]) return false;
      }
      if (!t) return true;
      return cfg.search.map(function (k) { return String(r[k] === undefined ? '' : r[k]); }).join(' ').toLowerCase().indexOf(t) !== -1;
    });
    if (cfg.sort) out.sort(cfg.sort);
    return out;
  }, [state[cfg.col], q, filters]);

  var per = state.prefs.perPage || 10, pages = Math.max(1, Math.ceil(rows.length / per)), cur = Math.min(page, pages);
  var slice = rows.slice((cur - 1) * per, cur * per);

  function del(r) {
    if (cfg.delBlock && cfg.delBlock(r)) { toast(cfg.delBlock(r), 'bad'); return; }
    if (!confirm((cfg.delText || L('حذف هذا السجل؟', 'Delete this record?')) + '\n' + (r.name || r.code || ''))) return;
    HRStore.remove(cfg.col, r.id, cfg.audit + ' ' + (r.code || r.name));
    toast(L('تم الحذف', 'Deleted'), 'warn');
  }

  return html`<div>
    <${Head} title=${TT(cfg.title)} sub=${TT(cfg.sub)}
      actions=${html`<${React.Fragment}>
        ${cfg.csv ? html`<${Btn} icon="download" onClick=${function () {
          var c = cfg.csv(rows);
          HRStore.exportCsv(cfg.col + '.csv', c[0], c[1]);
          toast(L('تم تصدير ' + rows.length + ' سجلًا', 'Exported ' + rows.length + ' rows'));
        }}>CSV</${Btn}>` : null}
        <${Btn} kind="btn-primary" icon="plus" onClick=${function () { setEditing({}); }}>${TT(cfg.newLabel)}</${Btn}><//>`} />
    <div class="toolbar">
      <input class="grow" type="search" value=${q} placeholder=${TT(cfg.searchLabel)} onChange=${function (e) { setQ(e.target.value); }} />
      ${(cfg.filters || []).map(function (fd) {
        return html`<select key=${fd.k} value=${filters[fd.k] || 'all'} style=${{ width: 'auto' }} onChange=${function (e) {
          var n = Object.assign({}, filters); n[fd.k] = e.target.value; setFilters(n);
        }}><option value="all">${TT(fd.all)}</option>${fd.options.map(function (o) { return html`<option key=${o.value} value=${o.value}>${o.label}</option>`; })}</select>`;
      })}
    </div>
    <div class="table-wrap"><table>
      <thead><tr>${cfg.cols.map(function (c) { return html`<th key=${c.k} class=${c.cls}>${TT(c.t)}</th>`; })}<th></th></tr></thead>
      <tbody>${slice.map(function (r) {
        return html`<tr key=${r.id}>${cfg.cols.map(function (c) {
          return html`<td key=${c.k} class=${c.cls}>${c.render ? c.render(r) : r[c.k]}</td>`;
        })}
          <td class="actions"><div class="row-actions">
            ${cfg.link ? html`<a class="btn btn-sm" href=${'#' + cfg.link + r.id}>${TT(cfg.linkLabel || ['ملف', 'File'])}</a>` : null}
            <${Btn} small=${true} kind="btn-ghost btn-icon" icon="edit" onClick=${function () { setEditing({ record: r }); }} />
            <${Btn} small=${true} kind="btn-ghost btn-icon" icon="trash" onClick=${function () { del(r); }} />
          </div></td></tr>`;
      })}</tbody>
    </table>
    ${!rows.length ? html`<${Empty} title=${L('لا نتائج مطابقة', 'No matching records')} text=${L('جرّب تعديل البحث أو الفلاتر.', 'Try changing the search or filters.')} />` : null}
    </div>
    <div class="pager"><span>${L('عرض', 'Showing')} ${rows.length ? (cur - 1) * per + 1 : 0}–${Math.min(cur * per, rows.length)} ${L('من', 'of')} ${fmt(rows.length)}</span>
      <${Btn} small=${true} disabled=${cur <= 1} onClick=${function () { setPage(cur - 1); }}>${L('السابق', 'Prev')}</${Btn}>
      <span>${cur} / ${pages}</span>
      <${Btn} small=${true} disabled=${cur >= pages} onClick=${function () { setPage(cur + 1); }}>${L('التالي', 'Next')}</${Btn}></div>
    ${editing ? html`<${CrudForm} cfg=${cfg} record=${editing.record} onClose=${function () { setEditing(null); }} onSaved=${function () { setEditing(null); }} />` : null}
  </div>`;
}

function numId(prefix, col, padTo) {
  var n = (HRStore.get()[col] || []).length + 1, id = prefix + String(n).padStart(padTo || 2, '0');
  while (HRStore.byId(col, id)) { n++; id = prefix + String(n).padStart(padTo || 2, '0'); }
  return id;
}
function seqId(prefix, col, start) { return HRStore.nextId(prefix, col, start); }

/* ================= المستفيدون ================= */
var BEN = {
  col: 'beneficiaries', title: ['المستفيدون', 'Beneficiaries'],
  sub: ['سجل الأسر والأفراد — بحث وفلترة وإضافة وتعديل وكشف تكرار', 'Households and individuals — search, filter, add, edit, duplicate detection'],
  newLabel: ['مستفيد جديد', 'New beneficiary'], newTitle: L('تسجيل مستفيد جديد', 'Register beneficiary'),
  editTitle: L('تعديل بيانات المستفيد', 'Edit beneficiary'), search: ['name', 'code', 'phone'], searchLabel: ['ابحث بالاسم أو الكود أو الهاتف…', 'Search name, code or phone…'],
  audit: 'مستفيد',
  filters: [
    { k: 'areaId', all: ['كل المناطق', 'All areas'], options: [] },
    { k: 'status', all: ['كل الحالات', 'All statuses'], options: [] },
    { k: 'category', all: ['كل الفئات', 'All categories'], options: [] }
  ],
  cols: [
    { k: 'code', t: ['الكود', 'Code'], cls: 'mono' },
    { k: 'name', t: ['الاسم', 'Name'], render: function (r) {
      return html`<div><a href=${'#/beneficiaries/' + r.id}><strong>${r.name}</strong></a>
        <div class="small muted">${lbl('gender', r.gender)} · ${r.age} ${L('سنة', 'yrs')} · ${r.phone}</div></div>`;
    } },
    { k: 'areaId', t: ['المنطقة', 'Area'], render: function (r) { return HRStore.areaName(r.areaId); } },
    { k: 'householdSize', t: ['الأفراد', 'Household'], cls: 'num' },
    { k: 'category', t: ['الفئة', 'Category'], cls: 'small', render: function (r) { return lbl('cat', r.category); } },
    { k: 'status', t: ['الحالة', 'Status'], render: function (r) { return html`<${Badge} kind=${kind('bstatus', r.status)} dot=${true}>${lbl('bstatus', r.status)}</${Badge}>`; } },
    { k: 'registeredAt', t: ['التسجيل', 'Registered'], cls: 'small muted', render: function (r) { return dt(r.registeredAt); } }
  ],
  fields: [
    { k: 'name', t: ['الاسم الكامل', 'Full name'], req: true },
    { k: 'gender', t: ['الجنس', 'Gender'], type: 'select', options: [{ value: 'm', label: L('ذكر', 'Male') }, { value: 'f', label: L('أنثى', 'Female') }] },
    { k: 'age', t: ['العمر', 'Age'], type: 'number', min: 0 },
    { k: 'phone', t: ['الهاتف', 'Phone'], hint: ['أرقام تجريبية فقط', 'Demo numbers only'] },
    { k: 'areaId', t: ['المنطقة', 'Area'], type: 'select', from: 'areas' },
    { k: 'householdSize', t: ['عدد أفراد الأسرة', 'Household size'], type: 'number', req: true, min: 1 },
    { k: 'category', t: ['الفئة', 'Category'], type: 'select', options: [] },
    { k: 'status', t: ['الحالة', 'Status'], type: 'select', options: [] },
    { k: 'registeredAt', t: ['تاريخ التسجيل', 'Registered'], type: 'date' },
    { k: 'notes', t: ['ملاحظات', 'Notes'], type: 'textarea', full: true, hint: ['لا تُدخل بيانات هوية حقيقية.', 'No real identity data.'] }
  ],
  make: function () {
    return { name: '', gender: 'm', age: '', phone: '', areaId: (HRStore.get().areas[0] || {}).id, householdSize: 2, category: 'displaced', status: 'active', registeredAt: HRStore.today(), notes: '', members: [] };
  },
  validate: function (v) {
    var e = {};
    if (v.age !== '' && (Number(v.age) < 0 || Number(v.age) > 120)) e.age = L('عمر غير منطقي', 'Invalid age');
    if (!(Number(v.householdSize) >= 1)) e.householdSize = L('1 على الأقل', 'At least 1');
    return e;
  },
  cast: function (v) { return Object.assign({}, v, { age: Number(v.age) || 0, householdSize: Number(v.householdSize) || 1 }); },
  dup: function (v, id) { return HRStore.findDuplicates(v, id); },
  ident: function () { var id = seqId('B-', 'beneficiaries', 1001); return { id: id, code: 'BEN-' + String(id).replace(/\D+/g, '') }; },
  csv: function (rows) {
    return [['Code', 'Name', 'Gender', 'Age', 'Phone', 'Area', 'Household', 'Category', 'Status', 'Registered'],
      rows.map(function (b) { return [b.code, b.name, lbl('gender', b.gender), b.age, b.phone, HRStore.areaName(b.areaId), b.householdSize, lbl('cat', b.category), lbl('bstatus', b.status), b.registeredAt]; })];
  },
  link: '/beneficiaries/'
};

/* ================= المناطق ================= */
var AREA = {
  col: 'areas', title: ['المناطق', 'Areas'], sub: ['التغطية الجغرافية وأعداد محسوبة من السجلات', 'Coverage with counts computed from records'],
  newLabel: ['منطقة جديدة', 'New area'], newTitle: L('إضافة منطقة', 'Add area'), editTitle: L('تعديل منطقة', 'Edit area'),
  search: ['name', 'nameEn', 'code'], searchLabel: ['ابحث بالمنطقة…', 'Search areas…'], audit: 'منطقة',
  filters: [{ k: 'status', all: ['كل الحالات', 'All statuses'], options: [] }],
  cols: [
    { k: 'name', t: ['المنطقة', 'Area'], render: function (r) {
      return html`<div><strong>${r.name}</strong><div class="small muted">${r.nameEn} · ${r.code}</div></div>`;
    } },
    { k: 'coordinator', t: ['المنسق', 'Coordinator'], cls: 'small' },
    { k: 'ben', t: ['مستفيدون', 'Beneficiaries'], cls: 'num', render: function (r) { return fmt(HRStore.get().beneficiaries.filter(function (b) { return b.areaId === r.id; }).length); } },
    { k: 'households', t: ['أسر تقديرية', 'Est. households'], cls: 'num', render: function (r) { return fmt(r.households); } },
    { k: 'status', t: ['الحالة', 'Status'], render: function (r) { return html`<${Badge} kind=${kind('astatus', r.status)}>${lbl('astatus', r.status)}</${Badge}>`; } }
  ],
  fields: [
    { k: 'name', t: ['اسم المنطقة', 'Area name'], req: true },
    { k: 'nameEn', t: ['الاسم بالإنجليزية', 'English name'] },
    { k: 'code', t: ['الرمز', 'Code'] },
    { k: 'coordinator', t: ['المنسق', 'Coordinator'] },
    { k: 'households', t: ['أسر تقديرية', 'Est. households'], type: 'number', min: 0 },
    { k: 'population', t: ['سكان تقديريون', 'Est. population'], type: 'number', min: 0 },
    { k: 'status', t: ['الحالة', 'Status'], type: 'select', options: [] },
    { k: 'note', t: ['ملاحظات', 'Notes'], type: 'textarea', full: true }
  ],
  make: function () { return { name: '', nameEn: '', code: '', households: 0, population: 0, coordinator: '', status: 'active', note: '' }; },
  cast: function (v) { return Object.assign({}, v, { households: Number(v.households) || 0, population: Number(v.population) || 0 }); },
  ident: function () { return { id: numId('AR-', 'areas', 2) }; },
  delBlock: function (r) { return HRStore.get().beneficiaries.some(function (b) { return b.areaId === r.id; }) ? L('لا يمكن حذف منطقة فيها مستفيدون مسجلون', 'Cannot delete an area with beneficiaries') : null; },
  delText: L('حذف هذه المنطقة؟', 'Delete this area?')
};

/* ================= المساعدات ================= */
var DIST = {
  col: 'distributions', title: ['المساعدات والتوزيعات', 'Distributions'],
  sub: ['خطة التوزيع لكل منطقة وحملة مع نسبة الإنجاز', 'Planned distributions per area and campaign with completion'],
  newLabel: ['توزيع جديد', 'New distribution'], newTitle: L('توزيع جديد', 'New distribution'), editTitle: L('تعديل توزيع', 'Edit distribution'),
  search: ['title', 'code'], searchLabel: ['ابحث في التوزيعات…', 'Search distributions…'], audit: 'توزيع',
  filters: [{ k: 'status', all: ['كل الحالات', 'All statuses'], options: [] }, { k: 'areaId', all: ['كل المناطق', 'All areas'], options: [] }],
  cols: [
    { k: 'code', t: ['الكود', 'Code'], cls: 'mono' },
    { k: 'title', t: ['التوزيع', 'Distribution'], render: function (r) { return html`<div><strong>${r.title}</strong><div class="small muted">${HRStore.nameOf('campaigns', r.campaignId)}</div></div>`; } },
    { k: 'areaId', t: ['المنطقة', 'Area'], render: function (r) { return HRStore.areaName(r.areaId); } },
    { k: 'itemId', t: ['الصنف', 'Item'], cls: 'small', render: function (r) { return HRStore.nameOf('items', r.itemId); } },
    { k: 'qty', t: ['المخطط', 'Planned'], cls: 'num', render: function (r) { return fmt(r.qty); } },
    { k: 'prog', t: ['الإنجاز', 'Progress'], render: function (r) {
      return html`<div class="progress-line"><${Prog} value=${r.reached} max=${r.qty} tone=${pct(r.reached, r.qty) >= 100 ? 'green' : ''} /><span class="small muted">${pct(r.reached, r.qty)}%</span></div>`;
    } },
    { k: 'date', t: ['التاريخ', 'Date'], cls: 'small', render: function (r) { return dt(r.date); } },
    { k: 'status', t: ['الحالة', 'Status'], render: function (r) { return html`<${Badge} kind=${kind('dstatus', r.status)} dot=${true}>${lbl('dstatus', r.status)}</${Badge}>`; } }
  ],
  fields: [
    { k: 'title', t: ['عنوان التوزيع', 'Title'], req: true, full: true },
    { k: 'campaignId', t: ['الحملة', 'Campaign'], type: 'select', from: 'campaigns' },
    { k: 'areaId', t: ['المنطقة', 'Area'], type: 'select', from: 'areas' },
    { k: 'itemId', t: ['الصنف', 'Item'], type: 'select', from: 'items' },
    { k: 'qty', t: ['الكمية المخططة', 'Planned qty'], type: 'number', min: 0 },
    { k: 'reached', t: ['الواصلون فعليًا', 'Reached'], type: 'number', min: 0 },
    { k: 'date', t: ['التاريخ', 'Date'], type: 'date' },
    { k: 'staffId', t: ['المسؤول', 'Officer'], type: 'select', from: 'staff' },
    { k: 'status', t: ['الحالة', 'Status'], type: 'select', options: [] }
  ],
  make: function () {
    var s = HRStore.get();
    return { title: '', campaignId: (s.campaigns[0] || {}).id, areaId: (s.areas[0] || {}).id, itemId: (s.items[0] || {}).id, qty: 100, reached: 0, date: HRStore.today(), staffId: (s.staff[0] || {}).id, status: 'scheduled' };
  },
  cast: function (v) { return Object.assign({}, v, { qty: Number(v.qty) || 0, reached: Number(v.reached) || 0 }); },
  ident: function () { var id = numId('DS-', 'distributions', 2); return { id: id, code: 'DST-' + id.replace(/\D+/g, '') }; },
  sort: function (a, b) { return String(b.date).localeCompare(String(a.date)); }
};

/* ================= الأصناف ================= */
var ITEM = {
  col: 'items', title: ['المخزون', 'Inventory'], sub: ['أرصدة الأصناف وحركات الإدخال والصرف وتنبيهات الحد الأدنى', 'Stock balances, movements and minimum alerts'],
  newLabel: ['صنف جديد', 'New item'], newTitle: L('إضافة صنف', 'Add item'), editTitle: L('تعديل صنف', 'Edit item'),
  search: ['name', 'sku', 'warehouse'], searchLabel: ['ابحث بالصنف أو الرمز…', 'Search item or SKU…'], audit: 'صنف',
  filters: [{ k: 'category', all: ['كل الفئات', 'All categories'], options: [] }],
  cols: [
    { k: 'sku', t: ['الرمز', 'SKU'], cls: 'mono small' },
    { k: 'name', t: ['الصنف', 'Item'], render: function (r) { return html`<div><strong>${r.name}</strong><div class="small muted">${r.warehouse}</div></div>`; } },
    { k: 'category', t: ['الفئة', 'Category'], cls: 'small', render: function (r) { return lbl('icat', r.category); } },
    { k: 'qty', t: ['المتوفر', 'On hand'], cls: 'num', render: function (r) { return html`<strong>${fmt(r.qty)}</strong> <span class="small muted">${r.unit}</span>`; } },
    { k: 'min', t: ['الأدنى', 'Min'], cls: 'num muted' },
    { k: 'expiry', t: ['الانتهاء', 'Expiry'], cls: 'small muted', render: function (r) { return r.expiry ? dt(r.expiry) : '—'; } },
    { k: 'st', t: ['الحالة', 'Status'], render: function (r) { var low = Number(r.qty) <= Number(r.min); return html`<${Badge} kind=${low ? 'warn' : 'ok'} dot=${true}>${low ? L('منخفض', 'Low') : L('كافٍ', 'OK')}</${Badge}>`; } }
  ],
  fields: [
    { k: 'name', t: ['اسم الصنف', 'Item name'], req: true, full: true },
    { k: 'sku', t: ['رمز الصنف', 'SKU'] },
    { k: 'category', t: ['الفئة', 'Category'], type: 'select', options: [] },
    { k: 'unit', t: ['وحدة القياس', 'Unit'] },
    { k: 'qty', t: ['الكمية الحالية', 'Quantity'], type: 'number', min: 0 },
    { k: 'min', t: ['الحد الأدنى', 'Minimum'], type: 'number', min: 0 },
    { k: 'unitCost', t: ['تكلفة الوحدة', 'Unit cost'], type: 'number', min: 0 },
    { k: 'warehouse', t: ['المستودع', 'Warehouse'] },
    { k: 'batch', t: ['رقم الدفعة', 'Batch'] },
    { k: 'expiry', t: ['تاريخ الانتهاء', 'Expiry'], type: 'date' }
  ],
  make: function () { return { name: '', sku: '', category: 'food', unit: 'كيس', qty: 0, min: 0, unitCost: 0, warehouse: 'WH-1 المستودع الرئيسي', batch: '', expiry: '' }; },
  cast: function (v) { return Object.assign({}, v, { qty: Number(v.qty) || 0, min: Number(v.min) || 0, unitCost: Number(v.unitCost) || 0 }); },
  ident: function (v) { var id = seqId('IT-', 'items', 1); return { id: id, sku: v.sku || 'SKU-' + id.replace(/\D+/g, '') }; }
};

/* ================= الحملات ================= */
var CAMP = {
  col: 'campaigns', title: ['الحملات', 'Campaigns'], sub: ['كل حملة بمستهدفها ونسبة الإنجاز والميزانية', 'Each campaign with target, progress and budget'],
  newLabel: ['حملة جديدة', 'New campaign'], newTitle: L('إنشاء حملة', 'Create campaign'), editTitle: L('تعديل حملة', 'Edit campaign'),
  search: ['name', 'code', 'desc'], searchLabel: ['ابحث في الحملات…', 'Search campaigns…'], audit: 'حملة',
  filters: [{ k: 'status', all: ['كل الحالات', 'All statuses'], options: [] }],
  cols: [
    { k: 'name', t: ['الحملة', 'Campaign'], render: function (r) { return html`<div><a href=${'#/campaigns/' + r.id}><strong>${r.name}</strong></a><div class="small muted">${r.code} · ${dt(r.start)} → ${dt(r.end)}</div></div>`; } },
    { k: 'status', t: ['الحالة', 'Status'], render: function (r) { return html`<${Badge} kind=${kind('cstatus', r.status)} dot=${true}>${lbl('cstatus', r.status)}</${Badge}>`; } },
    { k: 'target', t: ['التوزيع', 'Distribution'], render: function (r) {
      return html`<div class="progress-line"><${Prog} value=${r.distributed} max=${r.target} tone="green" /><span class="small muted">${pct(r.distributed, r.target)}%</span></div>
        <div class="small muted">${fmt(r.distributed)} / ${fmt(r.target)} ${r.unit}</div>`;
    } },
    { k: 'budget', t: ['الميزانية', 'Budget'], render: function (r) {
      return html`<div class="progress-line"><${Prog} value=${r.spent} max=${r.budget} tone=${pct(r.spent, r.budget) > 90 ? 'warn' : ''} /><span class="small muted">${pct(r.spent, r.budget)}%</span></div>
        <div class="small muted">${money(r.spent)} / ${money(r.budget)}</div>`;
    } },
    { k: 'manager', t: ['المسؤول', 'Manager'], cls: 'small', render: function (r) { return HRStore.nameOf('staff', r.manager); } }
  ],
  fields: [
    { k: 'name', t: ['اسم الحملة', 'Campaign name'], req: true, full: true },
    { k: 'type', t: ['النوع', 'Type'], type: 'select', options: [{ value: 'food', label: L('غذاء', 'Food') }, { value: 'winter', label: L('شتاء', 'Winter') }, { value: 'water', label: L('مياه', 'Water') }, { value: 'health', label: L('صحة', 'Health') }, { value: 'clothing', label: L('كسوة', 'Clothing') }, { value: 'education', label: L('تعليم', 'Education') }] },
    { k: 'status', t: ['الحالة', 'Status'], type: 'select', options: [] },
    { k: 'target', t: ['المستهدف', 'Target'], type: 'number', min: 0 },
    { k: 'distributed', t: ['الموزع', 'Distributed'], type: 'number', min: 0 },
    { k: 'unit', t: ['وحدة القياس', 'Unit'] },
    { k: 'budget', t: ['الميزانية', 'Budget'], type: 'number', min: 0 },
    { k: 'spent', t: ['المصروف', 'Spent'], type: 'number', min: 0 },
    { k: 'manager', t: ['المسؤول', 'Manager'], type: 'select', from: 'staff' },
    { k: 'start', t: ['البداية', 'Start'], type: 'date' },
    { k: 'end', t: ['النهاية', 'End'], type: 'date' },
    { k: 'areaIds', t: ['المناطق المستهدفة', 'Target areas'], type: 'checks', from: 'areas', full: true },
    { k: 'desc', t: ['الوصف', 'Description'], type: 'textarea', full: true }
  ],
  make: function () { return { name: '', type: 'food', areaIds: [], target: 1000, distributed: 0, unit: 'سلة', budget: 0, spent: 0, start: HRStore.today(), end: '', status: 'planned', manager: (HRStore.get().staff[0] || {}).id, desc: '' }; },
  cast: function (v) { return Object.assign({}, v, { target: Number(v.target) || 0, distributed: Number(v.distributed) || 0, budget: Number(v.budget) || 0, spent: Number(v.spent) || 0 }); },
  ident: function () { var id = numId('C-', 'campaigns', 2); return { id: id, code: 'CMP-' + id.replace(/\D+/g, '') }; },
  link: '/campaigns/', linkLabel: ['تفاصيل', 'Details']
};

/* ================= الموظفون ================= */
var STAFF = {
  col: 'staff', title: ['الموظفون والصلاحيات', 'Staff and permissions'], sub: ['فريق الميدان والمستودعات مع صلاحيات كل وحدة', 'Field and warehouse team with per-module permissions'],
  newLabel: ['موظف جديد', 'New staff'], newTitle: L('إضافة موظف', 'Add staff'), editTitle: L('تعديل موظف', 'Edit staff'),
  search: ['name', 'role', 'code'], searchLabel: ['ابحث بالاسم أو الدور…', 'Search name or role…'], audit: 'موظف',
  filters: [{ k: 'status', all: ['كل الحالات', 'All statuses'], options: [] }],
  cols: [
    { k: 'name', t: ['الموظف', 'Staff'], render: function (r) {
      return html`<div class="row" style=${{ gap: 8 }}><div class="avatar">${ini(r.name)}</div><div class="stack" style=${{ gap: 0 }}><strong>${r.name}</strong><span class="small muted mono">${r.code}</span></div></div>`;
    } },
    { k: 'role', t: ['الدور', 'Role'], cls: 'small' },
    { k: 'mods', t: ['الصلاحيات', 'Permissions'], render: function (r) {
      return html`<div class="pill-list">${(r.modules || []).slice(0, 4).map(function (m) { return html`<${Badge} key=${m} kind="info">${lbl('mod', m)}</${Badge}>`; })}
        ${(r.modules || []).length > 4 ? html`<${Badge}>+${r.modules.length - 4}</${Badge}>` : null}</div>`;
    } },
    { k: 'status', t: ['الحالة', 'Status'], render: function (r) { return html`<${Badge} kind=${kind('sstatus', r.status)} dot=${true}>${lbl('sstatus', r.status)}</${Badge}>`; } },
    { k: 'phone', t: ['الهاتف', 'Phone'], cls: 'small mono' }
  ],
  fields: [
    { k: 'name', t: ['الاسم', 'Name'], req: true },
    { k: 'role', t: ['الدور الوظيفي', 'Role'] },
    { k: 'phone', t: ['الهاتف', 'Phone'] },
    { k: 'joined', t: ['تاريخ الانضمام', 'Joined'], type: 'date' },
    { k: 'status', t: ['الحالة', 'Status'], type: 'select', options: [{ value: 'active', label: lbl('sstatus', 'active') }, { value: 'inactive', label: lbl('sstatus', 'inactive') }] },
    { k: 'modules', t: ['الصلاحيات على الوحدات', 'Module permissions'], type: 'checks', options: [], full: true, hint: ['عرض توضيحي: لا تُفرض على الخادم في هذه النسخة.', 'Illustrative only — not enforced server-side in this demo.'] }
  ],
  make: function () { return { name: '', role: '', phone: '', joined: HRStore.today(), status: 'active', modules: ['dashboard'] }; },
  validate: function (v) { return (v.modules || []).length ? {} : { modules: L('اختر صلاحية واحدة على الأقل', 'Select at least one') }; },
  ident: function () { var id = numId('ST-', 'staff', 2); return { id: id, code: 'EMP-' + id.replace(/\D+/g, '') }; },
  delBlock: function (r) {
    var admins = HRStore.get().staff.filter(function (s) { return s.status === 'active' && (s.modules || []).indexOf('settings') !== -1; });
    return ((r.modules || []).indexOf('settings') !== -1 && admins.length <= 1) ? L('لا يمكن حذف آخر مدير نظام نشط', 'Cannot delete the last active admin') : null;
  }
};

/* ================= الشكاوى ================= */
var COMP = {
  col: 'complaints', title: ['الشكاوى', 'Complaints'], sub: ['متابعة شكاوى المستفيدين من التسجيل إلى الإغلاق', 'Follow complaints from intake to closure'],
  newLabel: ['شكوى جديدة', 'New complaint'], newTitle: L('تسجيل شكوى', 'New complaint'), editTitle: L('متابعة شكوى', 'Update complaint'),
  search: ['subject', 'ref', 'body'], searchLabel: ['ابحث في الشكاوى…', 'Search complaints…'], audit: 'شكوى',
  filters: [{ k: 'status', all: ['كل الحالات', 'All statuses'], options: [] }, { k: 'priority', all: ['كل الأولويات', 'All priorities'], options: [] }],
  cols: [
    { k: 'ref', t: ['المرجع', 'Ref'], cls: 'mono small' },
    { k: 'subject', t: ['الموضوع', 'Subject'], render: function (r) { return html`<strong>${r.subject}</strong>`; } },
    { k: 'beneficiaryId', t: ['المستفيد', 'Beneficiary'], cls: 'small', render: function (r) { return html`<a href=${'#/beneficiaries/' + r.beneficiaryId}>${HRStore.nameOf('beneficiaries', r.beneficiaryId)}</a>`; } },
    { k: 'category', t: ['التصنيف', 'Category'], cls: 'small', render: function (r) { return lbl('ccat', r.category); } },
    { k: 'priority', t: ['الأولوية', 'Priority'], render: function (r) { return html`<${Badge} kind=${kind('prio', r.priority)}>${lbl('prio', r.priority)}</${Badge}>`; } },
    { k: 'status', t: ['الحالة', 'Status'], render: function (r) { return html`<${Badge} kind=${kind('tstatus', r.status)} dot=${true}>${lbl('tstatus', r.status)}</${Badge}>`; } },
    { k: 'createdAt', t: ['التاريخ', 'Date'], cls: 'small muted', render: function (r) { return dt(r.createdAt); } },
    { k: 'assigneeId', t: ['المسؤول', 'Assignee'], cls: 'small', render: function (r) { return HRStore.nameOf('staff', r.assigneeId); } }
  ],
  fields: [
    { k: 'subject', t: ['عنوان الشكوى', 'Subject'], req: true, full: true },
    { k: 'body', t: ['التفاصيل', 'Details'], type: 'textarea', req: true, full: true },
    { k: 'beneficiaryId', t: ['المستفيد المرتبط', 'Beneficiary'], type: 'select', from: 'beneficiaries' },
    { k: 'category', t: ['التصنيف', 'Category'], type: 'select', options: [] },
    { k: 'priority', t: ['الأولوية', 'Priority'], type: 'select', options: [] },
    { k: 'status', t: ['الحالة', 'Status'], type: 'select', options: [] },
    { k: 'assigneeId', t: ['المسؤول', 'Assignee'], type: 'select', from: 'staff' },
    { k: 'createdAt', t: ['تاريخ التسجيل', 'Created'], type: 'date' },
    { k: 'resolution', t: ['ملخص المعالجة', 'Resolution'], type: 'textarea', full: true }
  ],
  make: function () {
    var s = HRStore.get();
    return { subject: '', body: '', beneficiaryId: (s.beneficiaries[0] || {}).id, category: 'delivery', priority: 'normal', status: 'open', assigneeId: (s.staff[4] || s.staff[0] || {}).id, createdAt: HRStore.today(), resolution: '' };
  },
  ident: function () {
    var n = 9001 + HRStore.get().complaints.length;
    while (HRStore.get().complaints.some(function (c) { return c.ref === 'CMP-' + n; })) n++;
    return { id: 'T-' + n, ref: 'CMP-' + n };
  }
};

function withOptions(cfg) {
  var s = HRStore.get();
  var mapName = { areaStatus: 'astatus', beneficiaryStatus: 'bstatus', categories: 'cat', itemCategories: 'icat', campaignStatus: 'cstatus', distributionStatus: 'dstatus', complaintStatus: 'tstatus', complaintPriority: 'prio', complaintCategories: 'ccat' };
  var byLookup = function (cat) { return HRData.catalog[cat].map(function (c) { return { value: c, label: lbl(mapName[cat], c) }; }); };
  cfg.filters.forEach(function (f) {
    if (f.k === 'areaId') f.options = s.areas.map(function (a) { return { value: a.id, label: a.name }; });
  });
  var map = { beneficiaries: byLookup('beneficiaryStatus'), areas: byLookup('areaStatus'), distributions: byLookup('distributionStatus'), items: byLookup('itemCategories'), campaigns: byLookup('campaignStatus'), staff: [{ value: 'active', label: lbl('sstatus', 'active') }, { value: 'inactive', label: lbl('sstatus', 'inactive') }], complaints: byLookup('complaintStatus') };
  cfg.filters.forEach(function (f) { if (f.k === 'status') f.options = map[cfg.col]; });
  cfg.fields.forEach(function (fd) {
    if (fd.options && !fd.options.length) {
      if (fd.k === 'category') fd.options = cfg.col === 'items' ? byLookup('itemCategories') : cfg.col === 'complaints' ? byLookup('complaintCategories') : byLookup('categories');
      else if (fd.k === 'status') fd.options = map[cfg.col];
      else if (fd.k === 'priority') fd.options = byLookup('complaintPriority');
      else if (fd.k === 'modules') fd.options = HRData.catalog.modules.map(function (m) { return { value: m, label: lbl('mod', m) }; });
    }
  });
  return cfg;
}

/* ================= ملف المستفيد ================= */
function Profile(p) {
  var state = useStore();
  var b = state.beneficiaries.filter(function (x) { return x.id === p.id; })[0] || null;
  var ed = useState(false), editing = ed[0], setEditing = ed[1];
  var mm = useState(false), addM = mm[0], setAddM = mm[1];
  var dm = useState(false), deliver = dm[0], setDeliver = dm[1];
  var mf = useForm({ name: '', relation: '', age: '' });

  if (!b) return html`<div><${Head} title=${L('ملف مستفيد', 'Beneficiary file')} /><div class="card">
    <${Empty} title=${L('لم يتم العثور على المستفيد', 'Beneficiary not found')} text=${L('الرابط قديم أو السجل محذوف.', 'The link may be old or the record deleted.')}
      action=${html`<a class="btn btn-primary" href="#/beneficiaries">${L('عودة للمستفيدين', 'Back to beneficiaries')}</a>`} /></div></div>`;

  var members = b.members || [];
  var dels = state.deliveries.filter(function (d) { return d.beneficiaryId === b.id; });
  var comps = state.complaints.filter(function (c) { return c.beneficiaryId === b.id; });
  var gap = Number(b.householdSize) - members.length;
  var last = dels.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); })[0];

  return html`<div>
    <div class="row between wrap" style=${{ marginBottom: 10 }}><a class="btn btn-ghost btn-sm" href="#/beneficiaries">${L('→ عودة للمستفيدين', '← Back')}</a>
      <${Badge} kind=${kind('bstatus', b.status)} dot=${true}>${lbl('bstatus', b.status)}</${Badge}></div>
    <div class="card">
      <div class="row wrap" style=${{ gap: 14 }}><div class="avatar lg">${ini(b.name)}</div>
        <div class="stack" style=${{ flex: '1 1 220px' }}><h1 style=${{ margin: 0 }}>${b.name}</h1>
          <span class="small muted mono">${b.code} · ${L('مسجل في', 'Registered')} ${dt(b.registeredAt)}</span></div>
        <div class="row"><${Btn} kind="btn-green" icon="receipt" onClick=${function () { setDeliver(true); }}>${L('تسجيل استلام', 'Record delivery')}</${Btn}>
          <${Btn} icon="edit" onClick=${function () { setEditing(true); }}>${L('تعديل', 'Edit')}</${Btn}></div></div>
      <div class="divider"></div>
      <dl class="kv">
        <div><dt>${L('المنطقة', 'Area')}</dt><dd>${HRStore.areaName(b.areaId)}</dd></div>
        <div><dt>${L('الهاتف', 'Phone')}</dt><dd class="mono">${b.phone || '—'}</dd></div>
        <div><dt>${L('الجنس', 'Gender')}</dt><dd>${lbl('gender', b.gender)}</dd></div>
        <div><dt>${L('العمر', 'Age')}</dt><dd>${b.age} ${L('سنة', 'yrs')}</dd></div>
        <div><dt>${L('عدد الأفراد', 'Household size')}</dt><dd>${fmt(b.householdSize)}</dd></div>
        <div><dt>${L('الفئة', 'Category')}</dt><dd>${lbl('cat', b.category)}</dd></div>
        <div><dt>${L('الاستلامات', 'Deliveries')}</dt><dd>${fmt(dels.length)}</dd></div>
        <div><dt>${L('الشكاوى', 'Complaints')}</dt><dd>${fmt(comps.length)}</dd></div>
      </dl>
      ${b.notes ? html`<p style=${{ marginTop: 10 }}><span class="small muted">${L('ملاحظات:', 'Notes:')}</span> ${b.notes}</p>` : null}
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('أفراد الأسرة', 'Household members')}</h2>
        <span class=${'badge ' + (gap > 0 ? 'warn' : 'ok')}>${members.length} / ${fmt(b.householdSize)}</span>
        <${Btn} small=${true} icon="plus" onClick=${function () { setAddM(true); }}>${L('إضافة', 'Add')}</${Btn}></div>
        ${members.length ? html`<div class="table-wrap" style=${{ border: 0 }}><table><thead><tr><th>${L('الاسم', 'Name')}</th><th>${L('القرابة', 'Relation')}</th><th class="num">${L('العمر', 'Age')}</th><th></th></tr></thead>
          <tbody>${members.map(function (m, i) {
            return html`<tr key=${i}><td>${m.name}</td><td class="small">${m.relation}</td><td class="num">${m.age}</td>
              <td class="actions"><${Btn} small=${true} kind="btn-ghost btn-icon" icon="trash" onClick=${function () {
                HRStore.patch('beneficiaries', b.id, { members: members.filter(function (_, j) { return j !== i; }) }, 'حذف فرد من ' + b.code);
                toast(L('تم حذف الفرد', 'Member removed'), 'warn');
              }} /></td></tr>`;
          })}</tbody></table></div>` : html`<${Empty} title=${L('لا يوجد أفراد مسجلون', 'No members recorded')} />`}
        ${gap > 0 ? html`<p class="small muted" style=${{ marginTop: 8 }}>${L('الفارق عن الحجم المعلن: ' + gap, gap + ' fewer than declared')}</p>` : null}</div>
      <div class="card"><div class="card-head"><h2>${L('ملخص', 'Summary')}</h2></div>
        <div class="stack" style=${{ gap: 10 }}>
          <div class="row between"><span>${L('حملات شاركت فيها', 'Campaigns covered')}</span><strong>${new Set(dels.map(function (d) { return d.campaignId; })).size}</strong></div>
          <div class="row between"><span>${L('آخر استلام', 'Last delivery')}</span><strong>${last ? dt(last.date) : '—'}</strong></div>
          <div class="row between"><span>${L('شكاوى مفتوحة', 'Open complaints')}</span><strong>${comps.filter(function (c) { return c.status !== 'closed'; }).length}</strong></div>
        </div>
        ${Number(b.householdSize) >= 7 ? html`<div class="notice" style=${{ marginTop: 12 }}><${Ico} name="info" size=${16} /><span>${L('أسرة كبيرة: قد تستحق حصتين حسب سياسة الحملة.', 'Large household: may qualify for two rations.')}</span></div>` : null}</div>
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('سجل الاستلام', 'Delivery history')}</h2></div>
        ${dels.length ? html`<div class="table-wrap" style=${{ border: 0 }}><table><thead><tr><th>${L('الإيصال', 'Receipt')}</th><th>${L('الحملة', 'Campaign')}</th><th>${L('الصنف', 'Item')}</th><th class="num">${L('الكمية', 'Qty')}</th><th>${L('التاريخ', 'Date')}</th></tr></thead>
          <tbody>${dels.map(function (d) { return html`<tr key=${d.id}><td class="mono">${d.receipt}</td><td class="small">${HRStore.nameOf('campaigns', d.campaignId)}</td><td class="small">${HRStore.nameOf('items', d.itemId)}</td><td class="num">${fmt(d.qty)}</td><td class="small muted">${dt(d.date)}</td></tr>`; })}</tbody></table></div>`
          : html`<${Empty} title=${L('لا استلامات مسجلة', 'No deliveries yet')} />`}</div>
      <div class="card"><div class="card-head"><h2>${L('الشكاوى', 'Complaints')}</h2></div>
        ${comps.length ? html`<div class="stack" style=${{ gap: 8 }}>${comps.map(function (c) {
          return html`<div key=${c.id} class="row between" style=${{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
            <div class="stack" style=${{ gap: 0 }}><strong class="small">${c.subject}</strong><span class="small muted mono">${c.ref} · ${dt(c.createdAt)}</span></div>
            <${Badge} kind=${kind('tstatus', c.status)}>${lbl('tstatus', c.status)}</${Badge}></div>`;
        })}</div>` : html`<${Empty} title=${L('لا شكاوى', 'No complaints')} />`}</div>
    </div>
    ${editing ? html`<${CrudForm} cfg=${withOptions(BEN)} record=${b} onClose=${function () { setEditing(false); }} onSaved=${function () { setEditing(false); }} />` : null}
    ${deliver ? html`<${DeliveryForm} preset=${b.id} onClose=${function () { setDeliver(false); }} />` : null}
    ${addM ? html`<${Modal} title=${L('إضافة فرد للأسرة', 'Add household member')} onClose=${function () { setAddM(false); }}
      footer=${html`<${React.Fragment}><${Btn} onClick=${function () { setAddM(false); }}>${L('إلغاء', 'Cancel')}</${Btn}>
        <${Btn} kind="btn-primary" disabled=${!mf.v.name.trim()} onClick=${function () {
          HRStore.patch('beneficiaries', b.id, { members: members.concat([{ name: mf.v.name.trim(), relation: mf.v.relation.trim() || '—', age: Number(mf.v.age) || 0 }]) }, 'إضافة فرد في ' + b.code);
          toast(L('تمت الإضافة', 'Member added')); setAddM(false);
        }}>${L('إضافة', 'Add')}</${Btn}><//>`}>
      <${Field} label=${L('الاسم', 'Name')} req=${true}><input type="text" value=${mf.v.name} onChange=${function (e) { mf.set('name', e.target.value); }} /></${Field}>
      <div class="form-grid"><${Field} label=${L('صلة القرابة', 'Relation')}><input type="text" value=${mf.v.relation} onChange=${function (e) { mf.set('relation', e.target.value); }} /></${Field}>
        <${Field} label=${L('العمر', 'Age')}><input type="number" value=${mf.v.age} onChange=${function (e) { mf.set('age', e.target.value); }} /></${Field}></div>
    </${Modal}>` : null}
  </div>`;
}

/* ================= تفاصيل حملة ================= */
function CampaignDetail(p) {
  var state = useStore();
  var c = state.campaigns.filter(function (x) { return x.id === p.id; })[0] || null;
  if (!c) return html`<div><${Head} title=${L('تفاصيل حملة', 'Campaign details')} /><div class="card">
    <${Empty} title=${L('لم يتم العثور على الحملة', 'Campaign not found')} action=${html`<a class="btn btn-primary" href="#/campaigns">${L('عودة للحملات', 'Back')}</a>`} /></div></div>`;
  var dists = state.distributions.filter(function (d) { return d.campaignId === c.id; });
  var dels = state.deliveries.filter(function (d) { return d.campaignId === c.id; });
  var reached = new Set(dels.map(function (d) { return d.beneficiaryId; })).size;
  var units = dels.reduce(function (n, d) { return n + Number(d.qty); }, 0);
  return html`<div>
    <div class="row between wrap" style=${{ marginBottom: 10 }}><a class="btn btn-ghost btn-sm" href="#/campaigns">${L('→ عودة للحملات', '← Back')}</a>
      <${Badge} kind=${kind('cstatus', c.status)} dot=${true}>${lbl('cstatus', c.status)}</${Badge}></div>
    <div class="card">
      <div class="row wrap" style=${{ gap: 14 }}><div class="avatar lg">${c.code.replace('CMP-', '')}</div>
        <div class="stack" style=${{ flex: '1 1 240px' }}><h1 style=${{ margin: 0 }}>${c.name}</h1>
          <span class="small muted">${c.code} · ${dt(c.start)} → ${dt(c.end)} · ${HRStore.nameOf('staff', c.manager)}</span></div></div>
      <p style=${{ marginTop: 12 }}>${c.desc}</p>
      <div class="stats" style=${{ marginTop: 12 }}>
        <${Stat} label=${L('المستهدف', 'Target')} value=${fmt(c.target)} meta=${c.unit} />
        <${Stat} tone="green" label=${L('الموزع', 'Distributed')} value=${fmt(c.distributed)} meta=${pct(c.distributed, c.target) + '% ' + L('من المستهدف', 'of target')} />
        <${Stat} label=${L('مستفيدون وصلتهم', 'Reached')} value=${fmt(reached)} meta=${L(fmt(dels.length) + ' استلامًا', fmt(dels.length) + ' deliveries')} />
        <${Stat} tone=${pct(c.spent, c.budget) > 90 ? 'amber' : ''} label=${L('الميزانية', 'Budget')} value=${money(c.spent)} meta=${L('من ' + money(c.budget), 'of ' + money(c.budget))} />
      </div>
      <div class="grid cols-2" style=${{ marginTop: 16 }}>
        <div><div class="row between small"><span>${L('تقدّم التوزيع', 'Distribution')}</span><span>${pct(c.distributed, c.target)}%</span></div><${Prog} value=${c.distributed} max=${c.target} tone="green" /></div>
        <div><div class="row between small"><span>${L('استهلاك الميزانية', 'Budget use')}</span><span>${pct(c.spent, c.budget)}%</span></div><${Prog} value=${c.spent} max=${c.budget} tone=${pct(c.spent, c.budget) > 90 ? 'warn' : ''} /></div>
      </div>
      <div class="divider"></div>
      <div class="row wrap small" style=${{ gap: 8 }}><strong>${L('المناطق:', 'Areas:')}</strong>
        ${c.areaIds.map(function (id) { return html`<${Badge} key=${id} kind="info">${HRStore.areaName(id)}</${Badge}>`; })}</div>
    </div>
    <div class="grid cols-2" style=${{ marginTop: 16 }}>
      <div class="card"><div class="card-head"><h2>${L('توزيعات مرتبطة', 'Related distributions')}</h2></div>
        ${dists.length ? html`<div class="table-wrap" style=${{ border: 0 }}><table><thead><tr><th>${L('الكود', 'Code')}</th><th>${L('المنطقة', 'Area')}</th><th>${L('التاريخ', 'Date')}</th><th>${L('الحالة', 'Status')}</th></tr></thead>
          <tbody>${dists.map(function (d) { return html`<tr key=${d.id}><td class="mono small">${d.code}</td><td class="small">${HRStore.areaName(d.areaId)}</td><td class="small">${dt(d.date)}</td><td><${Badge} kind=${kind('dstatus', d.status)}>${lbl('dstatus', d.status)}</${Badge}></td></tr>`; })}</tbody></table></div>`
          : html`<${Empty} title=${L('لا توزيعات مرتبطة', 'No linked distributions')} />`}</div>
      <div class="card"><div class="card-head"><h2>${L('آخر الاستلامات', 'Latest deliveries')}</h2><span class="small muted">${L('إجمالي ' + fmt(units) + ' ' + c.unit, fmt(units) + ' ' + c.unit)}</span></div>
        ${dels.length ? html`<div class="table-wrap" style=${{ border: 0 }}><table><thead><tr><th>${L('الإيصال', 'Receipt')}</th><th>${L('المستفيد', 'Beneficiary')}</th><th class="num">${L('الكمية', 'Qty')}</th><th>${L('التاريخ', 'Date')}</th></tr></thead>
          <tbody>${dels.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 8).map(function (d) {
            return html`<tr key=${d.id}><td class="mono small">${d.receipt}</td><td class="small"><a href=${'#/beneficiaries/' + d.beneficiaryId}>${HRStore.nameOf('beneficiaries', d.beneficiaryId)}</a></td><td class="num">${fmt(d.qty)}</td><td class="small muted">${dt(d.date)}</td></tr>`;
          })}</tbody></table></div>` : html`<${Empty} title=${L('لا استلامات بعد', 'No deliveries yet')} />`}</div>
    </div>
  </div>`;
}
