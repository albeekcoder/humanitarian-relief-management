/* بيانات تجريبية (Demo) — أسماء وأرقام وهمية بالكامل، لا تمثل سجلات إغاثة حقيقية. */
window.HRData = (function () {
  'use strict';

  var areas = [
    { id: 'AR-01', code: 'NZ', name: 'غزة الشمالية', nameEn: 'North Gaza', households: 1840, population: 11200, coordinator: 'م. هاني أبو صفية', status: 'active', note: 'نقطتا توزيع: جباليا النزلة وبيت لاهيا.' },
    { id: 'AR-02', code: 'GZ', name: 'غزة', nameEn: 'Gaza City', households: 2210, population: 13400, coordinator: 'أ. رشا العكلوك', status: 'active', note: 'أربع نقاط توزيع موزعة على الأحياء.' },
    { id: 'AR-03', code: 'DB', name: 'دير البلح', nameEn: 'Deir al-Balah', households: 1490, population: 8300, coordinator: 'أ. محمود أبو عيطة', status: 'active', note: 'المركز الإقليمي للمخازن الفرعية.' },
    { id: 'AR-04', code: 'KH', name: 'خان يونس', nameEn: 'Khan Younis', households: 1970, population: 11500, coordinator: 'م. سلمى الفرا', status: 'active', note: 'نقطتان، إحداهما للحالات ذات الأولوية.' },
    { id: 'AR-05', code: 'RF', name: 'رفح', nameEn: 'Rafah', households: 1660, population: 9800, coordinator: 'أ. ياسر البردويل', status: 'active', note: 'ضغط عالٍ على نقطة التوزيع الرئيسية.' },
    { id: 'AR-06', code: 'MG', name: 'المغازي', nameEn: 'Al-Maghazi', households: 980, population: 5600, coordinator: 'أ. إيمان أبو ناموس', status: 'review', note: 'مراجعة بيانات الأسر جارية.' }
  ];

  var staff = [
    { id: 'ST-01', code: 'EMP-01', name: 'م. سامي عبد الله', role: 'مدير النظام', modules: ['dashboard', 'beneficiaries', 'areas', 'distributions', 'inventory', 'campaigns', 'deliveries', 'staff', 'complaints', 'reports', 'settings'], status: 'active', phone: '0590 000 201', joined: '2025-03-02' },
    { id: 'ST-02', code: 'EMP-02', name: 'نسرين أبو شقرة', role: 'منسق ميداني', modules: ['dashboard', 'beneficiaries', 'distributions', 'deliveries', 'complaints'], status: 'active', phone: '0590 000 202', joined: '2025-05-18' },
    { id: 'ST-03', code: 'EMP-03', name: 'علاء الدين حمدان', role: 'أمين مستودع', modules: ['dashboard', 'inventory', 'deliveries'], status: 'active', phone: '0590 000 203', joined: '2025-06-30' },
    { id: 'ST-04', code: 'EMP-04', name: 'منى الأسطل', role: 'موظف تسجيل', modules: ['dashboard', 'beneficiaries', 'areas'], status: 'active', phone: '0590 000 204', joined: '2025-09-11' },
    { id: 'ST-05', code: 'EMP-05', name: 'أحمد كلاب', role: 'مسؤول شكاوى', modules: ['dashboard', 'complaints', 'beneficiaries'], status: 'active', phone: '0590 000 205', joined: '2026-01-07' },
    { id: 'ST-06', code: 'EMP-06', name: 'ريم الزرقة', role: 'مدقق داخلي', modules: ['dashboard', 'reports'], status: 'inactive', phone: '0590 000 206', joined: '2025-11-23' }
  ];

  var people = [
    ['أحمد محمود السيد', 'm', 42, 'AR-01', 7, 'displaced', 'active', '2026-10-04', 'أسرة نازحة من بيت حانون.'],
    ['فاطمة عبد الرحمن النجار', 'f', 35, 'AR-02', 6, 'widow', 'active', '2026-09-19', ''],
    ['محمد سليم أبو ندى', 'm', 58, 'AR-03', 5, 'affected', 'active', '2026-08-27', 'تضرر جزئي في المسكن.'],
    ['هدى إبراهيم الشريف', 'f', 29, 'AR-04', 4, 'young_family', 'active', '2026-11-02', ''],
    ['يوسف كمال الدلو', 'm', 47, 'AR-05', 8, 'large_family', 'active', '2026-07-14', 'أسرة كبيرة — حصتان غذائيتان.'],
    ['سلمى ناصر أبو عيدة', 'f', 61, 'AR-01', 3, 'disability', 'pending', '2026-12-06', 'بانتظار تقييم ميداني.'],
    ['خليل عمران البطش', 'm', 33, 'AR-02', 5, 'displaced', 'active', '2026-10-21', ''],
    ['مريم حسن الغول', 'f', 24, 'AR-06', 4, 'widow', 'active', '2026-11-16', ''],
    ['عبد الله زياد المصري', 'm', 51, 'AR-03', 6, 'affected', 'suspended', '2026-06-08', 'موقوف بانتظار مراجعة السكن.'],
    ['نور عادل الشوا', 'f', 38, 'AR-04', 7, 'large_family', 'active', '2026-09-03', ''],
    ['رامي فؤاد الحلبي', 'm', 19, 'AR-05', 2, 'youth', 'active', '2026-12-01', ''],
    ['آمنة صابر أبو العوف', 'f', 45, 'AR-06', 5, 'widow', 'active', '2026-08-12', ''],
    ['سعيد ماهر القنوع', 'm', 66, 'AR-01', 4, 'disability', 'active', '2026-07-30', 'يحتاج توصيلًا منزليًا.'],
    ['ليلى جمال الأغا', 'f', 31, 'AR-02', 6, 'displaced', 'active', '2026-10-09', ''],
    ['طارق نبيل البنا', 'm', 40, 'AR-03', 5, 'affected', 'pending', '2026-12-11', 'بانتظار التحقق من العنوان.'],
    ['سهام رشاد أبو سلطان', 'f', 52, 'AR-04', 3, 'widow', 'active', '2026-05-22', ''],
    ['أنس وليد القدرة', 'm', 27, 'AR-05', 4, 'youth', 'active', '2026-11-27', ''],
    ['لمى سامي الحداد', 'f', 36, 'AR-06', 6, 'large_family', 'active', '2026-09-25', ''],
    ['حسن علي أبو حصيرة', 'm', 62, 'AR-01', 8, 'large_family', 'active', '2026-06-19', ''],
    ['رنا محمود الزعانين', 'f', 22, 'AR-02', 3, 'youth', 'active', '2026-12-08', ''],
    ['إبراهيم خالد الشرفا', 'm', 49, 'AR-03', 6, 'displaced', 'active', '2026-10-30', ''],
    ['دعاء أحمد أبو مرزوق', 'f', 30, 'AR-04', 5, 'widow', 'pending', '2026-12-12', ''],
    ['زياد فتحي الشوبكي', 'm', 44, 'AR-05', 7, 'displaced', 'active', '2026-08-05', ''],
    ['هالة نبيل مقداد', 'f', 34, 'AR-04', 4, 'affected', 'active', '2026-11-19', '']
  ];

  var members = {
    'B-1001': [['هدى السيد', 'زوجة', 38], ['محمود السيد', 'ابن', 14], ['سارة السيد', 'ابنة', 9]],
    'B-1002': [['ريم النجار', 'ابنة', 12], ['أنس النجار', 'ابن', 7]],
    'B-1003': [['نجاح أبو ندى', 'زوجة', 55]],
    'B-1005': [['آمنة الدلو', 'زوجة', 44], ['كريم الدلو', 'ابن', 16], ['لينا الدلو', 'ابنة', 11]]
  };

  var beneficiaries = people.map(function (p, i) {
    var n = 1001 + i;
    var id = 'B-' + n;
    return {
      id: id, code: 'BEN-' + n, name: p[0], gender: p[1], age: p[2], phone: '0590 000 ' + (101 + i),
      areaId: p[3], householdSize: p[4], category: p[5], status: p[6], registeredAt: p[7], notes: p[8],
      members: (members[id] || []).map(function (m) { return { name: m[0], relation: m[1], age: m[2] }; })
    };
  });

  var items = [
    { id: 'IT-01', sku: 'FOOD-FLOUR-25', name: 'طحين قمح — كيس 25 كغ', category: 'food', unit: 'كيس', qty: 180, min: 60, warehouse: 'WH-1 المستودع الرئيسي', batch: 'FL-2612', expiry: '2027-06-30', unitCost: 38 },
    { id: 'IT-02', sku: 'FOOD-RICE-10', name: 'أرز أبيض — كيس 10 كغ', category: 'food', unit: 'كيس', qty: 240, min: 80, warehouse: 'WH-1 المستودع الرئيسي', batch: 'RC-2609', expiry: '2027-09-30', unitCost: 42 },
    { id: 'IT-03', sku: 'FOOD-OIL-5', name: 'زيت طهي — عبوة 5 لتر', category: 'food', unit: 'عبوة', qty: 95, min: 100, warehouse: 'WH-1 المستودع الرئيسي', batch: 'OL-2610', expiry: '2027-03-31', unitCost: 33 },
    { id: 'IT-04', sku: 'FOOD-SUGAR-5', name: 'سكر — كيس 5 كغ', category: 'food', unit: 'كيس', qty: 300, min: 100, warehouse: 'WH-1 المستودع الرئيسي', batch: 'SG-2607', expiry: '2027-12-31', unitCost: 21 },
    { id: 'IT-05', sku: 'FOOD-LENTIL-2', name: 'عدس — كيس 2 كغ', category: 'food', unit: 'كيس', qty: 150, min: 60, warehouse: 'WH-2 المستودع الفرعي', batch: 'LN-2608', expiry: '2027-08-31', unitCost: 12 },
    { id: 'IT-06', sku: 'FOOD-BEANS-400', name: 'معلبات فول — علبة 400غ', category: 'food', unit: 'علبة', qty: 420, min: 150, warehouse: 'WH-2 المستودع الفرعي', batch: 'BN-2611', expiry: '2028-01-31', unitCost: 4 },
    { id: 'IT-07', sku: 'WATER-1.5-C12', name: 'مياه شرب — كرتون 12×1.5 ل', category: 'water', unit: 'كرتون', qty: 60, min: 120, warehouse: 'WH-1 المستودع الرئيسي', batch: 'WT-2612', expiry: '2027-12-31', unitCost: 14 },
    { id: 'IT-08', sku: 'HYG-DIAPER-M', name: 'حفاضات أطفال — مقاس M', category: 'hygiene', unit: 'عبوة', qty: 75, min: 100, warehouse: 'WH-2 المستودع الفرعي', batch: 'DP-2610', expiry: '2028-10-31', unitCost: 27 },
    { id: 'IT-09', sku: 'SHEL-BLANKET', name: 'بطانية شتوية', category: 'shelter', unit: 'قطعة', qty: 130, min: 50, warehouse: 'WH-1 المستودع الرئيسي', batch: 'BK-2611', expiry: '', unitCost: 45 },
    { id: 'IT-10', sku: 'SHEL-MATTRESS', name: 'مرتبة إسفنجية', category: 'shelter', unit: 'قطعة', qty: 45, min: 40, warehouse: 'WH-3 مستودع دير البلح', batch: 'MT-2609', expiry: '', unitCost: 90 },
    { id: 'IT-11', sku: 'HYG-KIT-FAM', name: 'حقيبة نظافة أسرية', category: 'hygiene', unit: 'حقيبة', qty: 210, min: 80, warehouse: 'WH-2 المستودع الفرعي', batch: 'HK-2612', expiry: '2027-12-31', unitCost: 36 },
    { id: 'IT-12', sku: 'HLT-BASIC-BOX', name: 'صندوق أدوية أساسية', category: 'health', unit: 'صندوق', qty: 38, min: 25, warehouse: 'WH-3 مستودع دير البلح', batch: 'MD-2611', expiry: '2027-04-30', unitCost: 120 }
  ];

  var movements = [
    { id: 'MV-2001', itemId: 'IT-01', type: 'in', qty: 200, date: '2026-12-02', ref: 'PO-5512', by: 'ST-03', note: 'توريد من المورد المحلي' },
    { id: 'MV-2002', itemId: 'IT-07', type: 'out', qty: 140, date: '2026-12-04', ref: 'DS-04', by: 'ST-03', note: 'تحضير توزيع رفح' },
    { id: 'MV-2003', itemId: 'IT-09', type: 'out', qty: 300, date: '2026-12-06', ref: 'DS-02', by: 'ST-02', note: 'توزيع بطاطين الشمال' },
    { id: 'MV-2004', itemId: 'IT-03', type: 'out', qty: 65, date: '2026-12-07', ref: 'C-02', by: 'ST-02', note: 'سلال غذائية شهرية' },
    { id: 'MV-2005', itemId: 'IT-11', type: 'out', qty: 180, date: '2026-12-08', ref: 'DS-03', by: 'ST-02', note: 'حقائب نظافة خان يونس' },
    { id: 'MV-2006', itemId: 'IT-08', type: 'out', qty: 60, date: '2026-12-09', ref: 'DS-03', by: 'ST-03', note: 'ضمن حقائب النظافة' },
    { id: 'MV-2007', itemId: 'IT-12', type: 'out', qty: 22, date: '2026-12-09', ref: 'DS-05', by: 'ST-03', note: 'دعم صحي دير البلح' },
    { id: 'MV-2008', itemId: 'IT-02', type: 'in', qty: 120, date: '2026-12-10', ref: 'PO-5531', by: 'ST-03', note: 'توريد أرز' },
    { id: 'MV-2009', itemId: 'IT-06', type: 'in', qty: 200, date: '2026-12-11', ref: 'PO-5538', by: 'ST-03', note: 'معلبات' },
    { id: 'MV-2010', itemId: 'IT-10', type: 'out', qty: 15, date: '2026-12-12', ref: 'DS-02', by: 'ST-02', note: 'مراتب مع توزيع البطاطين' }
  ];

  var campaigns = [
    { id: 'C-01', code: 'CMP-01', name: 'حملة الشتاء 2026', type: 'winter', areaIds: ['AR-01', 'AR-02', 'AR-03', 'AR-04'], target: 2500, distributed: 1620, unit: 'حزمة', budget: 240000, spent: 185400, start: '2026-11-15', end: '2027-02-28', status: 'active', manager: 'ST-02', desc: 'حزم شتوية تشمل بطانيات ومراتب وملابس دافئة للأسر الأكثر احتياجًا.' },
    { id: 'C-02', code: 'CMP-02', name: 'السلة الغذائية الشهرية', type: 'food', areaIds: ['AR-01', 'AR-02', 'AR-03', 'AR-04', 'AR-05', 'AR-06'], target: 3000, distributed: 2410, unit: 'سلة', budget: 260000, spent: 208900, start: '2026-09-01', end: '2027-08-31', status: 'active', manager: 'ST-02', desc: 'سلة غذائية أساسية تُصرف شهريًا لكل أسرة مسجلة ومستحقة.' },
    { id: 'C-03', code: 'CMP-03', name: 'كسوة العيد', type: 'clothing', areaIds: ['AR-02', 'AR-04'], target: 1200, distributed: 1200, unit: 'طقم', budget: 96000, spent: 94100, start: '2026-08-20', end: '2026-10-05', status: 'completed', manager: 'ST-05', desc: 'أطقم ملابس للأطفال في الأسر المسجلة قبل العيد.' },
    { id: 'C-04', code: 'CMP-04', name: 'مياه نظيفة', type: 'water', areaIds: ['AR-03', 'AR-05'], target: 800, distributed: 640, unit: 'كرتون', budget: 42000, spent: 31600, start: '2026-11-01', end: '2027-03-31', status: 'active', manager: 'ST-03', desc: 'توزيع مياه شرب على نقاط محددة أسبوعيًا.' },
    { id: 'C-05', code: 'CMP-05', name: 'دعم صحي عاجل', type: 'health', areaIds: ['AR-03', 'AR-04'], target: 500, distributed: 210, unit: 'حزمة', budget: 78000, spent: 28400, start: '2026-10-10', end: '2027-01-31', status: 'active', manager: 'ST-05', desc: 'صناديق أدوية أساسية ومستلزمات إسعاف أولي للعيادات الميدانية.' },
    { id: 'C-06', code: 'CMP-06', name: 'عودة إلى التعلم', type: 'education', areaIds: ['AR-01', 'AR-06'], target: 600, distributed: 0, unit: 'حزمة', budget: 65000, spent: 0, start: '2027-01-10', end: '2027-04-30', status: 'planned', manager: 'ST-04', desc: 'حقائب مدرسية وقرطاسية للأطفال المتأثرين — لم تبدأ بعد.' }
  ];

  var distributions = [
    { id: 'DS-01', code: 'DST-01', title: 'سلال غذائية — غزة', campaignId: 'C-02', areaId: 'AR-02', itemId: 'IT-02', qty: 350, date: '2026-12-15', staffId: 'ST-02', status: 'scheduled', reached: 0 },
    { id: 'DS-02', code: 'DST-02', title: 'بطاطين ومراتب — الشمال', campaignId: 'C-01', areaId: 'AR-01', itemId: 'IT-09', qty: 300, date: '2026-12-12', staffId: 'ST-02', status: 'completed', reached: 298 },
    { id: 'DS-03', code: 'DST-03', title: 'حقائب نظافة — خان يونس', campaignId: 'C-01', areaId: 'AR-04', itemId: 'IT-11', qty: 180, date: '2026-12-10', staffId: 'ST-02', status: 'completed', reached: 176 },
    { id: 'DS-04', code: 'DST-04', title: 'مياه شرب — رفح', campaignId: 'C-04', areaId: 'AR-05', itemId: 'IT-07', qty: 240, date: '2026-12-16', staffId: 'ST-03', status: 'scheduled', reached: 0 },
    { id: 'DS-05', code: 'DST-05', title: 'أدوية أساسية — دير البلح', campaignId: 'C-05', areaId: 'AR-03', itemId: 'IT-12', qty: 60, date: '2026-12-08', staffId: 'ST-03', status: 'completed', reached: 58 },
    { id: 'DS-06', code: 'DST-06', title: 'سلال غذائية — المغازي', campaignId: 'C-02', areaId: 'AR-06', itemId: 'IT-01', qty: 420, date: '2026-12-05', staffId: 'ST-02', status: 'completed', reached: 415 },
    { id: 'DS-07', code: 'DST-07', title: 'كسوة شتوية — غزة', campaignId: 'C-01', areaId: 'AR-02', itemId: 'IT-09', qty: 260, date: '2026-11-28', staffId: 'ST-02', status: 'completed', reached: 254 },
    { id: 'DS-08', code: 'DST-08', title: 'سلال غذائية — خان يونس', campaignId: 'C-02', areaId: 'AR-04', itemId: 'IT-01', qty: 380, date: '2026-12-18', staffId: 'ST-02', status: 'scheduled', reached: 0 },
    { id: 'DS-09', code: 'DST-09', title: 'مياه شرب — دير البلح', campaignId: 'C-04', areaId: 'AR-03', itemId: 'IT-07', qty: 160, date: '2026-11-21', staffId: 'ST-03', status: 'completed', reached: 158 }
  ];

  var deliveries = [
    ['RCP-1041', 'B-1001', 'C-01', 'IT-09', 2, '2026-12-12', 'ST-02', ''],
    ['RCP-1042', 'B-1002', 'C-02', 'IT-02', 1, '2026-12-11', 'ST-02', ''],
    ['RCP-1043', 'B-1003', 'C-05', 'IT-12', 1, '2026-12-08', 'ST-03', 'عيادة ميدانية'],
    ['RCP-1044', 'B-1005', 'C-02', 'IT-01', 2, '2026-12-05', 'ST-02', 'أسرة كبيرة — حصتان'],
    ['RCP-1045', 'B-1010', 'C-01', 'IT-11', 1, '2026-12-10', 'ST-02', ''],
    ['RCP-1046', 'B-1012', 'C-02', 'IT-01', 1, '2026-12-05', 'ST-02', ''],
    ['RCP-1047', 'B-1013', 'C-01', 'IT-09', 1, '2026-12-12', 'ST-02', 'توصيل منزلي'],
    ['RCP-1048', 'B-1014', 'C-02', 'IT-02', 1, '2026-12-11', 'ST-02', ''],
    ['RCP-1049', 'B-1016', 'C-04', 'IT-07', 2, '2026-12-09', 'ST-03', ''],
    ['RCP-1050', 'B-1018', 'C-02', 'IT-04', 1, '2026-12-05', 'ST-02', ''],
    ['RCP-1051', 'B-1019', 'C-01', 'IT-09', 3, '2026-12-12', 'ST-02', 'أسرة من 8 أفراد'],
    ['RCP-1052', 'B-1021', 'C-02', 'IT-06', 4, '2026-12-05', 'ST-02', ''],
    ['RCP-1053', 'B-1023', 'C-04', 'IT-07', 2, '2026-12-09', 'ST-03', ''],
    ['RCP-1054', 'B-1024', 'C-01', 'IT-10', 1, '2026-12-12', 'ST-02', ''],
    ['RCP-1055', 'B-1004', 'C-02', 'IT-01', 1, '2026-08-14', 'ST-02', ''],
    ['RCP-1056', 'B-1006', 'C-03', 'IT-09', 1, '2026-08-22', 'ST-02', ''],
    ['RCP-1057', 'B-1008', 'C-02', 'IT-04', 1, '2026-08-27', 'ST-02', ''],
    ['RCP-1058', 'B-1009', 'C-02', 'IT-02', 1, '2026-09-03', 'ST-02', ''],
    ['RCP-1059', 'B-1011', 'C-03', 'IT-09', 1, '2026-09-12', 'ST-02', ''],
    ['RCP-1060', 'B-1015', 'C-02', 'IT-01', 1, '2026-09-21', 'ST-02', ''],
    ['RCP-1061', 'B-1017', 'C-02', 'IT-05', 2, '2026-10-02', 'ST-02', ''],
    ['RCP-1062', 'B-1020', 'C-02', 'IT-06', 3, '2026-10-11', 'ST-02', ''],
    ['RCP-1063', 'B-1022', 'C-05', 'IT-12', 1, '2026-10-19', 'ST-03', ''],
    ['RCP-1064', 'B-1016', 'C-01', 'IT-09', 2, '2026-11-06', 'ST-02', ''],
    ['RCP-1065', 'B-1018', 'C-02', 'IT-01', 1, '2026-11-15', 'ST-02', ''],
    ['RCP-1066', 'B-1023', 'C-04', 'IT-07', 2, '2026-11-24', 'ST-03', ''],
    ['RCP-1067', 'B-1002', 'C-01', 'IT-10', 1, '2026-11-29', 'ST-02', '']
  ].map(function (d, i) {
    return { id: 'DL-' + (1001 + i), receipt: d[0], beneficiaryId: d[1], campaignId: d[2], itemId: d[3], qty: d[4], date: d[5], staffId: d[6], note: d[7] };
  });

  var complaints = [
    { id: 'T-1001', ref: 'CMP-9001', subject: 'تسجيل مكرر باسمين مختلفين', body: 'يبدو أن الأسرة مسجلة مرتين في منطقة غزة بأسماء متقاربة. نرجو التحقق وتوحيد الملف.', beneficiaryId: 'B-1007', category: 'registration', priority: 'high', status: 'open', createdAt: '2026-12-13', assigneeId: 'ST-05', resolution: '' },
    { id: 'T-1002', ref: 'CMP-9002', subject: 'تأخر استلام السلة الغذائية', body: 'الأسرة مسجلة منذ أكتوبر ولم تستلم السلة الشهرية الماضية رغم وجودها في الكشف.', beneficiaryId: 'B-1014', category: 'delivery', priority: 'normal', status: 'in_progress', createdAt: '2026-12-11', assigneeId: 'ST-02', resolution: '' },
    { id: 'T-1003', ref: 'CMP-9003', subject: 'جودة طحين غير مقبولة', body: 'كيس الطحين المستلم فيه رطوبة. أُعيد الكيس وتم تسجيل الملاحظة على المورد.', beneficiaryId: 'B-1003', category: 'quality', priority: 'normal', status: 'closed', createdAt: '2026-12-06', assigneeId: 'ST-03', resolution: 'تم استبدال الكيس وتسجيل ملاحظة على دفعة المورد FL-2612.' },
    { id: 'T-1004', ref: 'CMP-9004', subject: 'سوء معاملة في نقطة توزيع', body: 'شكوى من تعامل غير لائق من أحد المتطوعين في نقطة خان يونس. تحتاج متابعة إدارية.', beneficiaryId: 'B-1010', category: 'conduct', priority: 'urgent', status: 'open', createdAt: '2026-12-12', assigneeId: 'ST-01', resolution: '' },
    { id: 'T-1005', ref: 'CMP-9005', subject: 'بيانات خاطئة في كشف التوزيع', body: 'رقم الهاتف المسجل غير صحيح، ما أدى إلى عدم إبلاغ الأسرة بموعد التوزيع.', beneficiaryId: 'B-1020', category: 'data', priority: 'normal', status: 'in_progress', createdAt: '2026-12-10', assigneeId: 'ST-04', resolution: '' },
    { id: 'T-1006', ref: 'CMP-9006', subject: 'لم تستلم البطانية رغم التسجيل', body: 'تم تسجيل الأسرة في حملة الشتاء لكنها لم تستلم البطانية حتى الآن.', beneficiaryId: 'B-1017', category: 'delivery', priority: 'high', status: 'open', createdAt: '2026-12-13', assigneeId: 'ST-02', resolution: '' }
  ];

  function seed() {
    return {
      schema: 1, demo: true,
      org: { name: 'مؤسسة العون الإنساني', nameEn: 'Humanitarian Relief Demo Org', code: 'HRM-DEMO', phone: '+970 000 000 000', email: 'demo@example.org', address: 'غزة، فلسطين — عنوان تجريبي', currency: '₪' },
      prefs: { lang: 'ar', theme: 'light', perPage: 10 },
      queue: [],
      audit: [
        { id: 'AU-1', at: '2026-12-14T09:04:00', actor: 'مستخدم تجريبي', action: 'create', detail: 'تهيئة النسخة التجريبية بالبيانات الافتراضية.' },
        { id: 'AU-2', at: '2026-12-13T16:22:00', actor: 'نسرين أبو شقرة', action: 'create', detail: 'تسجيل استلام RCP-1054 للمستفيد B-1024.' },
        { id: 'AU-3', at: '2026-12-12T11:40:00', actor: 'علاء الدين حمدان', action: 'update', detail: 'صرف 300 بطانية لتوزيع الشمال DST-02.' }
      ],
      areas: areas, staff: staff, beneficiaries: beneficiaries, items: items, movements: movements,
      campaigns: campaigns, distributions: distributions, deliveries: deliveries, complaints: complaints
    };
  }

  return {
    seed: seed,
    catalog: {
      beneficiaryStatus: ['active', 'pending', 'suspended'],
      categories: ['displaced', 'widow', 'affected', 'large_family', 'disability', 'youth', 'young_family'],
      itemCategories: ['food', 'water', 'shelter', 'hygiene', 'health', 'other'],
      campaignStatus: ['planned', 'active', 'completed', 'paused'],
      distributionStatus: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      complaintStatus: ['open', 'in_progress', 'closed'],
      complaintPriority: ['low', 'normal', 'high', 'urgent'],
      complaintCategories: ['registration', 'delivery', 'quality', 'conduct', 'data', 'other'],
      areaStatus: ['active', 'review', 'inactive'],
      modules: ['dashboard', 'beneficiaries', 'areas', 'distributions', 'inventory', 'campaigns', 'deliveries', 'staff', 'complaints', 'reports', 'settings']
    }
  };
})();
