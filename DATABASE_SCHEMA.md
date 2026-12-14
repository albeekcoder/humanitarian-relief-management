# بنية البيانات — الحالة الحالية والبنية المقترحة

> القسم (2) **تصميم مقترح غير منفّذ**. النسخة الحالية بلا قاعدة بيانات وبلا API.

## 1) المنفَّذ: كائن حالة في المتصفح

يُحفظ كاملًا في `localStorage` تحت `hr_demo_state_v1`. كل صف له `id` نصي ثابت.

| المجموعة | الحقول |
|----------|--------|
| `org` | name, nameEn, code, phone, email, address, currency |
| `prefs` | lang (ar/en), theme (light/dark), perPage |
| `areas` | id, code, name, nameEn, households, population, coordinator, status, note |
| `beneficiaries` | id, code, name, gender, age, phone, areaId, householdSize, category, status, registeredAt, notes, `members[]`{name,relation,age} |
| `items` | id, sku, name, category, unit, qty, min, warehouse, batch, expiry, unitCost |
| `movements` | id, itemId, type(in/out), qty, date, ref, by, note |
| `campaigns` | id, code, name, type, areaIds[], target, distributed, unit, budget, spent, start, end, status, manager, desc |
| `distributions` | id, code, title, campaignId, areaId, itemId, qty, reached, date, staffId, status |
| `deliveries` | id, receipt, beneficiaryId, campaignId, itemId, qty, date, staffId, note |
| `staff` | id, code, name, role, modules[], status, phone, joined |
| `complaints` | id, ref, subject, body, beneficiaryId, category, priority, status, createdAt, assigneeId, resolution |
| `queue` | id, at, type, detail — طابور محاكاة يُفرَّغ محليًا |
| `audit` | id, at, actor, action, detail — آخر 60 حركة |

**الفئات:** مستفيد `displaced, widow, affected, large_family, disability, youth, young_family`؛ صنف `food, water, shelter, hygiene, health, other`؛ شكوى `registration, delivery, quality, conduct, data, other`؛ أولوية `low, normal, high, urgent`.

**العلاقات منطقية فقط** (بلا قيود في قاعدة بيانات): `beneficiaries.areaId → areas.id`، `deliveries.beneficiaryId → beneficiaries.id`، `movements.itemId → items.id`، `distributions.campaignId → campaigns.id`، إلخ. الحذف ينظّف المراجع في الكود.

## 2) البنية الإنتاجية المقترحة (PostgreSQL)

```sql
organizations(id uuid pk, name, code unique, currency, timezone)
users(id uuid pk, org_id, email citext unique, full_name, password_hash, mfa_secret, status, last_login_at)
roles(id uuid pk, org_id, name, permissions jsonb)          -- {"beneficiaries":["read","write"]}
user_roles(user_id, role_id, pk(user_id, role_id))

areas(id uuid pk, org_id, code, name, name_en, coordinator_id, status, geom)
households(id uuid pk, org_id, area_id → areas, code unique, head_name, phone,
           size_declared, category, status, registered_at, verified_by)
household_members(id uuid pk, household_id → households on delete cascade,
                  full_name, relation, birth_year, gender, disability,
                  national_id_encrypted bytea)

items(id uuid pk, org_id, sku, name, category, unit, min_level, unit_cost)
stock_lots(id uuid pk, item_id → items, warehouse_id, batch, expiry, qty check(qty>=0))
stock_movements(id bigserial pk, item_id, lot_id, type, qty check(qty<>0), ref_type, ref_id, created_by, created_at)

campaigns(id uuid pk, org_id, code, name, type, target_units, budget, spent,
          starts_on, ends_on, status, manager_id, description)
campaign_areas(campaign_id, area_id, pk(campaign_id, area_id))
distributions(id uuid pk, campaign_id, area_id, item_id, planned_qty, reached_qty, scheduled_for, status, officer_id)

deliveries(id uuid pk, receipt_no text unique, household_id → households on delete restrict,
           campaign_id, item_id, qty check(qty>0), delivered_at, delivered_by, note,
           unique (household_id, campaign_id, item_id, (delivered_at::date)))   -- منع التكرار

complaints(id uuid pk, org_id, ref unique, household_id, category, priority, status,
           subject, body, resolution, assignee_id, opened_at, closed_at)
attachments(id uuid pk, org_id, owner_type, owner_id, storage_key, mime, sha256, uploaded_by)

audit_log(id bigserial pk, org_id, actor_id, actor_ip, action, entity, entity_id, before jsonb, after jsonb, at)  -- append-only
sessions(id uuid pk, user_id, token_hash bytea, expires_at, revoked_at, ip)
```

### قواعد مقترحة
1. القيد الفريد `(household, campaign, item, date)` يمنع التكرار حتى مع تزامن موظفين.
2. `qty >= 0` + `SELECT ... FOR UPDATE` عند الصرف يمنع الرصيد السالب.
3. `on delete restrict` للأسر والمناطق بدل الحذف الصامت.
4. تشفير رقم الهوية والمرفقات الطبية على مستوى الحقل.
5. دور قراءة فقط للتقارير والمدقق.

### API مقترح
```
POST /v1/auth/login            GET/POST /v1/households        PATCH /v1/households/{id}
POST /v1/households/{id}/members    POST /v1/deliveries      GET /v1/deliveries?campaign=&from=&to=
GET  /v1/inventory?low=true         POST /v1/stock-movements  GET /v1/campaigns/{id}/report
POST /v1/complaints                 PATCH /v1/complaints/{id}  GET /v1/reports/areas.csv
GET  /v1/audit?actor=&from=&to= (مدقق فقط)
```
كل طلب: مصادقة → تحقق صلاحية → معاملة → سطر تدقيق.

### الهجرة
1. تصدير JSON من الإعدادات (بنية مطابقة أعلاه).
2. سكربت: `areas → areas`، `beneficiaries → households + household_members`، `items → items + stock_lots`، `deliveries → deliveries` مع توليد `receipt_no` لكل مؤسسة.
3. تحقق: مجموع الحركات = رصيد `stock_lots`، وعدد الأسر متطابق.

> لا يحتوي هذا الملف سكربتات جاهزة للتنفيذ، ولا يفترض مزوّدًا سحابيًا.
