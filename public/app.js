'use strict';
/* Rabbit Hub — vanilla JS SPA. Arabic RTL default, EN toggle, English digits. */
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');

const I18N = {
  ar: {
    tagline: 'تسجيل حركة الأجهزة والبطاريات', mainWarehouse: 'المخزن الرئيسي',
    login: 'تسجيل دخول', username: 'اسم المستخدم', password: 'كلمة المرور (6 أرقام)',
    shift: 'الشفت', morning: 'صباحي', evening: 'مسائي', night: 'ليلي',
    setupTitle: 'إعداد أول مدير', setupHint: 'أول مرة: اعمل حساب المدير بتاعك، وبعدها ضيف زمايلك من شاشة المستخدمين.',
    realName: 'الاسم الحقيقي', createAccount: 'إنشاء الحساب والدخول',
    hello: 'أهلاً بيك', manager: 'مدير', employee: 'موظف', active: 'نشط',
    shiftOpen: 'شفت', endShift: 'إنهاء شفت', logout: 'تسجيل خروج',
    logoutQ: 'هل تريد تسجيل الخروج؟', endShiftQ: 'تنهي الشفت وتخرج؟',
    receipts: 'الاستلامات', receiptsD: 'بطاريات وأجهزة جاية من المناطق',
    deliveries: 'التسليمات', deliveriesD: 'بطاريات وأجهزة طالعة للمناطق',
    maintenance: 'المستلم من فريق الصيانة', maintenanceD: 'أجهزة وبطاريات من الصيانة',
    inventory: 'جرد البطاريات', inventoryD: 'مشحون وغير مشحون بالأنواع',
    handover: 'تسليم الشفت', handoverD: 'تسليم الجرد للشفت اللي بعدك',
    shiftStart: 'استلام بداية الشفت', shiftStartD: 'اللي استلمته أول الشفت',
    receiptLog: 'سجل الاستلامات', deliveryLog: 'سجل التسليمات',
    maintFrom: 'استلمت من الصيانة', batteryCode: 'كود البطارية', faultReason: 'سبب العطل', batteryPhoto: 'صورة البطارية بكودها', takePhoto: 'صوّر البطارية', codeRead: 'اتقرأ الكود من الصورة، راجعه قبل الحفظ', codeNotRead: 'ما قدرتش أقرأ الكود من الصورة، اكتبه بإيدك', maintTo: 'سلّمت للصيانة',
    maintSent: 'تم التسليم لفريق الصيانة',
    saveShiftStart: 'حفظ بداية الشفت', newShiftStart: 'استلام بداية شفت جديد',
    shiftStartLog: 'سجل استلام بداية الشفت',
    editShiftStart: 'تعديل استلام بداية الشفت', shiftStartUpdated: 'اتعدل استلام بداية الشفت ✓',
    shiftStartDeleted: 'اتحذف استلام بداية الشفت ✓',
    confirmDeleteShiftStart: 'تحذف استلام بداية الشفت ده من السجل؟',
    reconciliation: 'مطابقة الجرد', openingBatteries: 'بطاريات بداية الشفت', batteriesByType: 'البطاريات بالأنواع', legacyBatteriesHint: 'السجل ده قديم بإجمالي بس من غير أنواع، صنّف البطاريات بالأنواع وانت بتعدل',
    reconReceipts: 'الاستلامات', reconDeliveries: 'التسليمات',
    reconMaintIn: 'رجع من الصيانة', reconMaintOut: 'طلع للصيانة',
    expectedStock: 'المفروض موجود', actualStock: 'الجرد الفعلي',
    matched: 'مطابق', shortage: 'عجز', surplus: 'زيادة',
    noShiftStartYet: 'سجّل استلام بداية الشفت الأول عشان المطابقة تتحسب',
    noInventoryForRecon: 'مفيش جرد للشفت ده النهاردة، اعمل جرد البطاريات الأول', inventoryUsed: 'الجرد المستخدم',
    reconByType: 'المطابقة بالأنواع', reconOpening: 'بداية الشفت', currentInventory: 'الجرد الحالي', reconResult: 'النتيجة', notCountedYet: 'لسه ما عملتش جرد', reconBatteriesOnly: 'المطابقة للبطاريات بس، الأجهزة مش داخلة في الحساب', reconTypesUnknown: 'أنواع بطاريات بداية الشفت مش معروفة (سجل قديم بالإجمالي بس)، فالمطابقة بالإجمالي بس',
    log: 'سجل الشفت', logD: 'كل الحركات في خط زمني',
    reports: 'التقارير', reportsD: 'تقارير وإحصائيات بالفترة',
    dashboard: 'الأرقام الحالية', dashboardD: 'ملخص شغل النهاردة',
    balances: 'متابعة البطاريات', balancesD: 'الموجود الآن والحركة وكشف بالوقت والمسؤول', balancesGrand: 'إجمالي البطاريات كلها', balancesOpening: 'رصيد البداية', balancesSetOpening: 'تثبيت رصيد البداية', balancesNoOpening: 'لسه ما اتثبتش رصيد بداية. المدير يدخل رصيد كل مخزن مرة واحدة، وبعدها كل استلام وتسليم هيحرك الرصيد بين المخازن.', balancesNote: 'التسليم بينقص الرئيسي ويزود الفرع، والاستلام العكس. الإجمالي ما بيتغيرش إلا من الصيانة.', expected: 'المفروض', actualCount: 'الجرد الفعلي', result: 'النتيجة', shortage: 'عجز', surplus: 'زيادة', matched: 'مطابق', saveCount: 'حفظ الجرد الفعلي', noCountYet: 'لسه ما اتسجلش جرد فعلي', warehouse: 'المخزن', savedOk: 'اتحفظ',
    users: 'المستخدمين', activeUsers: 'المسجلين دخول دلوقتي', activeUsersHint: 'اللي مسجلين دخول ونشطين على الأبلكيشن دلوقتي، بوقت الدخول وآخر نشاط.', loginTime: 'وقت الدخول', lastActivity: 'آخر نشاط', refresh: 'تحديث', noActiveUsers: 'مفيش حد مسجل دخول دلوقتي', movementsToday: 'حركات النهاردة', tapForMovements: 'دوس عليه تشوف حركاته', noMovementsToday: 'ما نفذش حركات النهاردة لسه', location: 'لوكيشن المخزن', back: 'رجوع', home: 'الرئيسية',
    changePassword: 'تغيير كلمة المرور', currentPassword: 'كلمة المرور الحالية (6 أرقام)',
    newPassword6: 'كلمة المرور الجديدة (6 أرقام)', confirmPassword: 'تأكيد كلمة المرور الجديدة',
    changePasswordBtn: 'تغيير كلمة المرور', passwordChanged: 'كلمة المرور اتغيرت ✓',
    changePasswordHint: 'تقدر تغير كلمة المرور بتاعتك بنفسك، وادخل بيها من المرة الجاية.',
    wrongCurrentPassword: 'كلمة المرور الحالية غلط',
    passwordMismatch: 'كلمة المرور الجديدة وتأكيدها مش زي بعض',
    samePassword: 'كلمة المرور الجديدة هي نفس الحالية، اختار واحدة مختلفة',
    shiftFilter: 'الشفت', allShifts: 'الكل', shiftReceipt: 'استلامات الشفت', shiftDelivery: 'تسليمات الشفت', shiftMaint: 'صيانة الشفت', shiftOps: 'عدد العمليات', todayReceipt: 'استلامات اليوم', todayDelivery: 'تسليمات اليوم', todayMaint: 'صيانة اليوم', todayOps: 'عدد العمليات', battUnit: 'بطارية', devUnit: 'جهاز',
    area: 'المنطقة', batteries: 'البطاريات', devices: 'الأجهزة', notes: 'ملاحظات (اختياري)',
    areaBatteriesOnly: 'بطاريات المنطقة دي', onlyWord: 'بس', removeWord: 'شيل',
    save: 'حفظ', saved: 'اتحفظت ✓', total: 'الإجمالي', newMovement: 'تسجيل حركة جديدة', newHandover: 'تسليم شفت جديد',
    notifyWhatsapp: 'تبليغ واتساب', notifyGroup: 'تبليغ على جروب المخزن', notifyNoCopy: 'تبليغ من غير نسخ', notifyShareHint: 'اختار واتساب وبعدين الجروب، الرسالة هتبقى جاهزة للإرسال', copyMsg: 'نسخ الرسالة', copied: 'اتنسخت ✓',
    pasteInGroup: 'الرسالة اتنسخت، الزقها في الجروب وابعت',
    whatsappGroups: 'روابط جروبات الواتساب',
    warehouseLocations: 'مواقع المخازن', yes: 'أيوه', no: 'لأ', openLocation: 'افتح اللوكيشن', directions: 'اتجاهات', shareLocation: 'مشاركة', locationCopied: 'اللوكيشن اتنسخ ✓',
    whatsappGroupsHint: 'حط لينك جروب كل منطقة، ولما حد يدوس تبليغ الرسالة هتتنسخ ويفتح جروب المخزن على طول عشان يلزقها ويبعت. لينك الجروب من واتساب: افتح الجروب، دوس على اسمه، دعوة عبر رابط، نسخ الرابط.',
    whatsappSelfTestHint: 'للتجربة على نفسك الأول: حط wa.me/رقمك (بكود الدولة من غير +) بدل لينك الجروب، والرسالة هتوصلك انت.',
    groupLinkPlaceholder: 'https://chat.whatsapp.com/… أو wa.me/2010…',
    saveGroupLinks: 'حفظ الروابط', groupLinksSaved: 'روابط الجروبات اتحفظت ✓',
    invalidWhatsappLink: 'في لينك مش صح، لازم يكون لينك جروب واتساب أو wa.me/رقم',
    duplicateWarn: 'الحركة دي اتسجلت قبل كده النهاردة في نفس الشفت بواسطة',
    duplicateQ: 'تسجلها تاني؟', yesSave: 'أيوه سجل', cancel: 'إلغاء',
    charged: 'مشحون', uncharged: 'غير مشحون', saveInventory: 'تسجيل الجرد',
    latestInventory: 'آخر جرد', inventoryLog: 'سجل الجرد', noData: 'مفيش بيانات لسه',
    responsible: 'المسؤول', giver: 'المسلِّم', receiver: 'المستلم', chooseName: 'اختر الاسم',
    manualEntry: 'إدخال يدوي', fromInventory: 'من آخر جرد بطاريات',
    noInventoryYet: 'مفيش جرد سابق، ادخل الأرقام يدوي',
    maintDevices: 'أجهزة صيانة', distDevices: 'أجهزة توزيع',
    handoverSave: 'إرسال التسليم للمستلم', handoverLog: 'سجل التسليم والتسلم',
    accept: 'قبول', accepted: 'تم التسليم ✓', reject: 'رفض', rejected: 'مرفوض',
    pendingAccept: 'بانتظار قبول المستلم',
    handoverPendingMsg: 'اتسجل التسليم وبانتظار قبول المستلم — التسليم ما يتمش إلا لما المستلم يدوس قبول',
    pendingForYou: 'في تسليم شفت بانتظار قبولك',
    rejectNoteQ: 'سبب الرفض (اختياري)',
    receiverRequired: 'لازم تختار المستلم',
    receiverSameAsGiver: 'المستلم ما ينفعش يكون انت',
    notReceiver: 'المستلم بس هو اللي يقدر يقبل أو يرفض',
    handoverNotPending: 'التسليم ده اتحسم خلاص',
    reportType: 'نوع التقرير', movement: 'الحركة', period: 'الفترة', item: 'الصنف',
    movementArea: 'منطقة الحركة', allAreas: 'الكل', warehouseWord: 'مخزن',
    itemBatteries: 'بطاريات', itemDevices: 'أجهزة',
    typeBoth: 'أجهزة + بطاريات', typeBatteries: 'بطاريات فقط', typeDevices: 'أجهزة فقط',
    typeMaintenance: 'المستلم من فريق الصيانة', typeInventory: 'جرد البطاريات',
    moveBoth: 'استلامات وتسليمات', moveReceipt: 'استلامات فقط', moveDelivery: 'تسليمات فقط',
    presetShift: 'الشفت الحالي', presetToday: 'النهاردة', presetYesterday: 'امبارح', presetWeek: 'آخر 7 أيام', presetCustom: 'فترة مخصصة',
    fromDate: 'من تاريخ', fromTime: 'من ساعة', toDate: 'إلى تاريخ', toTime: 'إلى ساعة',
    showReport: 'عرض التقرير', analytics: 'إحصائيات وبيانات تحليلية',
    netMovement: 'صافي الحركة', busiestArea: 'أكتر منطقة حركة',
    share: 'مشاركة', download: 'تحميل', printPdf: 'طباعة / PDF', copy: 'نسخ',
    reportTitle: 'تقرير حركة', inventoryReportTitle: 'تقرير جرد البطاريات',
    type: 'النوع', state: 'الحالة', count: 'العدد', grandTotal: 'الإجمالي العام',
    byArea: 'حسب المنطقة', receipt: 'استلام', delivery: 'تسليم', operations: 'عمليات',
    addUser: 'إضافة مستخدم', role: 'الصلاحية', edit: 'تعديل', del: 'مسح',
    editMovement: 'تعديل الحركة', movementUpdated: 'اتعدلت الحركة ✓',
    notOwner: 'تقدر تعدل أو تحذف الحركات اللي سجلتها بس', edited: 'اتعدلت',
    saving: 'بيحفظ…', deleteMovement: 'حذف', movementDeleted: 'اتحذفت الحركة ✓',
    confirmDeleteMovement: 'تحذف الحركة دي من السجل؟',
    editInventory: 'تعديل الجرد', inventoryUpdated: 'اتعدل الجرد ✓', inventoryDeleted: 'اتحذف الجرد ✓',
    confirmDeleteInventory: 'تحذف سجل الجرد ده؟',
    editHandover: 'تعديل تسليم الشفت', handoverUpdated: 'اتعدل التسليم ✓', handoverDeleted: 'اتحذف التسليم ✓',
    confirmDeleteHandover: 'تحذف تسليم الشفت ده من السجل؟',
    handoverResetPending: 'اتعدل التسليم ورجع بانتظار قبول المستلم من جديد',
    notOwnerRecord: 'تقدر تعدل أو تحذف اللي سجلته انت بس',
    idempotencyConflict: 'دي اتحفظت خلاص، لو عايز تسجل واحدة جديدة دوس حفظ تاني',
    newPassword: 'كلمة مرور جديدة (اختياري)', saveChanges: 'حفظ التعديلات',
    usersHint: 'الاسم الحقيقي هو اللي يظهر كمسؤول واللي فتح الشفت. تقدر تضيف مستخدمين من غير حد.',
    locationHint: 'الموظفين يدخلوا من محيط المخزن بس، والمدير يدخل من أي مكان.',
    radius: 'المحيط بالمتر', setCurrentLocation: 'تحديد موقعي الحالي كموقع المخزن',
    manualCoords: 'أو اكتب إحداثيات المخزن يدويًا',
    manualCoordsHint: 'من خرائط جوجل: دوس مطولاً على مكان المخزن، هتظهر الإحداثيات، انسخها والصقها هنا.',
    pasteCoords: 'الصق الإحداثيات أو رابط المكان', saveLocation: 'حفظ موقع المخزن بالإحداثيات دي',
    clearLocation: 'إلغاء تحديد الموقع', locationSaved: 'لوكيشن المخزن اتحفظ ✓',
    locationNotSet: 'مش متحدد: الموظفين يقدروا يدخلوا من أي مكان لحد ما تحدده وانت في المخزن',
    locationSet: 'مقفل: الموظفين يدخلوا من محيط', meters: 'متر',
    locating: 'بحدد موقعك…', locationDenied: 'المتصفح منع تحديد الموقع هنا، اكتب إحداثيات المخزن يدويًا تحت.',
    wrongCredentials: 'اسم المستخدم أو كلمة المرور غلط',
    noShiftOpen: 'مفيش شفت مفتوح دلوقتي، الدخول في معاد شفتك بس',
    shiftNotOpen: 'الشفت ده مش مفتوح دلوقتي',
    locationRequired: 'لازم تسمح بتحديد الموقع عشان تدخل، انت لازم تكون في المخزن',
    outsideWarehouse: 'انت بره محيط المخزن، الدخول من المخزن بس',
    emptyCounts: 'دخل عدد واحد على الأقل', invalidFields: 'راجع البيانات: كلمة المرور 6 أرقام',
    usernameTaken: 'اسم المستخدم ده موجود قبل كده', serverError: 'حصلت مشكلة، جرب تاني',
    received: 'تم استلام', delivered: 'تم تسليم', maintReceived: 'تم الاستلام من فريق الصيانة', maintShort: 'من الصيانة', maintRow: 'المستلم من الصيانة',
    handoverMsg: 'تسليم شفت', confirmDelete: 'تمسح المستخدم ده؟',
    gettingLocation: 'بحدد موقعك عشان الدخول…',
  },
  en: {
    tagline: 'Device & battery movement log', mainWarehouse: 'Main Warehouse',
    login: 'Sign in', username: 'Username', password: 'Password (6 digits)',
    shift: 'Shift', morning: 'Morning', evening: 'Evening', night: 'Night',
    setupTitle: 'Create the first manager', setupHint: 'First run: create your manager account, then add your team from Users.',
    realName: 'Real name', createAccount: 'Create account & sign in',
    hello: 'Hello', manager: 'Manager', employee: 'Employee', active: 'Active',
    shiftOpen: 'Shift', endShift: 'End shift', logout: 'Log out',
    logoutQ: 'Log out?', endShiftQ: 'End the shift and log out?',
    receipts: 'Receipts', receiptsD: 'Batteries & devices from areas',
    deliveries: 'Deliveries', deliveriesD: 'Batteries & devices to areas',
    maintenance: 'From maintenance team', maintenanceD: 'Devices & batteries from maintenance',
    inventory: 'Battery inventory', inventoryD: 'Charged & uncharged by type',
    handover: 'Shift handover', handoverD: 'Hand inventory to next shift',
    shiftStart: 'Shift-start receipt', shiftStartD: 'What you received at shift start',
    receiptLog: 'Receipts log', deliveryLog: 'Deliveries log',
    maintFrom: 'Received from maintenance', batteryCode: 'Battery code', faultReason: 'Fault reason', batteryPhoto: 'Battery photo with its code', takePhoto: 'Photograph battery', codeRead: 'Code read from photo, review before saving', codeNotRead: 'Could not read the code from the photo, type it manually', maintTo: 'Sent to maintenance',
    maintSent: 'Sent to maintenance team',
    saveShiftStart: 'Save shift start', newShiftStart: 'New shift-start receipt',
    shiftStartLog: 'Shift-start log',
    editShiftStart: 'Edit shift-start receipt', shiftStartUpdated: 'Shift-start receipt updated ✓',
    shiftStartDeleted: 'Shift-start receipt deleted ✓',
    confirmDeleteShiftStart: 'Delete this shift-start receipt from the log?',
    reconciliation: 'Inventory reconciliation', openingBatteries: 'Shift-start batteries', batteriesByType: 'Batteries by type', legacyBatteriesHint: 'This older record has a total only, no types; classify the batteries by type when editing',
    reconReceipts: 'Receipts', reconDeliveries: 'Deliveries',
    reconMaintIn: 'Back from maintenance', reconMaintOut: 'Sent to maintenance',
    expectedStock: 'Expected in stock', actualStock: 'Actual inventory',
    matched: 'Matched', shortage: 'Shortage', surplus: 'Surplus',
    noShiftStartYet: 'Record the shift-start receipt first so reconciliation can be calculated',
    noInventoryForRecon: 'No inventory for this shift today — do the battery inventory first', inventoryUsed: 'Inventory used',
    reconByType: 'Reconciliation by type', reconOpening: 'Shift start', currentInventory: 'Current inventory', reconResult: 'Result', notCountedYet: 'Not counted yet', reconBatteriesOnly: 'Reconciliation is for batteries only; devices are not included', reconTypesUnknown: 'Shift-start battery types are unknown (older total-only record), so reconciliation is by total only',
    log: 'Shift log', logD: 'All movements on a timeline',
    reports: 'Reports', reportsD: 'Reports & analytics by period',
    dashboard: 'Current numbers', dashboardD: "Today's work summary",
    balances: 'Battery follow-up', balancesD: 'Current stock, movement and timed log', balancesGrand: 'All batteries total', balancesOpening: 'Opening balance', balancesSetOpening: 'Set opening balance', balancesNoOpening: 'No opening balance yet. A manager enters each warehouse balance once; later receipts/deliveries move it between warehouses.', balancesNote: 'Delivery lowers main and raises the branch; receipt does the opposite. The total only changes through maintenance.', expected: 'Expected', actualCount: 'Actual count', result: 'Result', shortage: 'Shortage', surplus: 'Surplus', matched: 'Matched', saveCount: 'Save actual count', noCountYet: 'No actual count saved yet', warehouse: 'Warehouse', savedOk: 'Saved',
    users: 'Users', activeUsers: 'Signed in now', activeUsersHint: 'Who is signed in and active on the app right now, with login time and last activity.', loginTime: 'Login time', lastActivity: 'Last activity', refresh: 'Refresh', noActiveUsers: 'Nobody is signed in right now', movementsToday: 'Movements today', tapForMovements: 'Tap to see their movements', noMovementsToday: 'No movements executed today yet', location: 'Warehouse location', back: 'Back', home: 'Home',
    changePassword: 'Change password', currentPassword: 'Current password (6 digits)',
    newPassword6: 'New password (6 digits)', confirmPassword: 'Confirm new password',
    changePasswordBtn: 'Change password', passwordChanged: 'Password changed ✓',
    changePasswordHint: 'You can change your own password; use the new one next time you sign in.',
    wrongCurrentPassword: 'Current password is wrong',
    passwordMismatch: 'New password and confirmation do not match',
    samePassword: 'New password is the same as the current one; choose a different one',
    shiftFilter: 'Shift', allShifts: 'All', shiftReceipt: 'Shift receipts', shiftDelivery: 'Shift deliveries', shiftMaint: 'Shift maintenance', shiftOps: 'Operations count', todayReceipt: 'Receipts today', todayDelivery: 'Deliveries today', todayMaint: 'Maintenance today', todayOps: 'Operations count', battUnit: 'batteries', devUnit: 'devices',
    area: 'Area', batteries: 'Batteries', devices: 'Devices', notes: 'Notes (optional)',
    areaBatteriesOnly: 'Battery types for this area', onlyWord: 'only', removeWord: 'remove',
    save: 'Save', saved: 'Saved ✓', total: 'Total', newMovement: 'Record a new movement', newHandover: 'New handover',
    notifyWhatsapp: 'Notify on WhatsApp', notifyGroup: 'Notify warehouse group', notifyNoCopy: 'Notify without copying', notifyShareHint: 'Pick WhatsApp, then the group — the message will be ready to send', copyMsg: 'Copy message', copied: 'Copied ✓',
    pasteInGroup: 'Message copied — paste it in the group and send',
    whatsappGroups: 'WhatsApp group links', warehouseLocations: 'Warehouse locations', yes: 'Yes', no: 'No', openLocation: 'Open location', directions: 'Directions', shareLocation: 'Share', locationCopied: 'Location copied ✓',
    whatsappGroupsHint: 'Paste each area group link. On Notify, the message is copied and that warehouse group opens so it can be pasted and sent. Get the link in WhatsApp: open the group, tap its name, Invite via link, Copy link.',
    whatsappSelfTestHint: 'To test on yourself first: put wa.me/your-number (country code, no +) instead of a group link and the message comes to you.',
    groupLinkPlaceholder: 'https://chat.whatsapp.com/… or wa.me/2010…',
    saveGroupLinks: 'Save links', groupLinksSaved: 'Group links saved ✓',
    invalidWhatsappLink: 'One link is not valid; use a WhatsApp group link or wa.me/number',
    duplicateWarn: 'This movement was already recorded today in this shift by',
    duplicateQ: 'Record it again?', yesSave: 'Yes, record', cancel: 'Cancel',
    charged: 'Charged', uncharged: 'Uncharged', saveInventory: 'Save inventory',
    latestInventory: 'Latest inventory', inventoryLog: 'Inventory log', noData: 'No data yet',
    responsible: 'Responsible', giver: 'Handed by', receiver: 'Received by', chooseName: 'Choose name',
    manualEntry: 'Manual entry', fromInventory: 'From latest inventory',
    noInventoryYet: 'No previous inventory, enter numbers manually',
    maintDevices: 'Maintenance devices', distDevices: 'Distribution devices',
    handoverSave: 'Send handover to receiver', handoverLog: 'Handover log',
    accept: 'Accept', accepted: 'Handover complete ✓', reject: 'Reject', rejected: 'Rejected',
    pendingAccept: 'Waiting for receiver to accept',
    handoverPendingMsg: 'Handover recorded and waiting for the receiver — it is not complete until the receiver presses Accept',
    pendingForYou: 'A shift handover is waiting for your acceptance',
    rejectNoteQ: 'Rejection reason (optional)',
    receiverRequired: 'Choose the receiver',
    receiverSameAsGiver: 'The receiver cannot be you',
    notReceiver: 'Only the receiver can accept or reject',
    handoverNotPending: 'This handover was already decided',
    reportType: 'Report type', movement: 'Movement', period: 'Period', item: 'Item',
    movementArea: 'Movement area', allAreas: 'All', warehouseWord: 'Warehouse',
    itemBatteries: 'Batteries', itemDevices: 'Devices',
    typeBoth: 'Devices + batteries', typeBatteries: 'Batteries only', typeDevices: 'Devices only',
    typeMaintenance: 'From maintenance team', typeInventory: 'Battery inventory',
    moveBoth: 'Receipts & deliveries', moveReceipt: 'Receipts only', moveDelivery: 'Deliveries only',
    presetShift: 'Current shift', presetToday: 'Today', presetYesterday: 'Yesterday', presetWeek: 'Last 7 days', presetCustom: 'Custom period',
    fromDate: 'From date', fromTime: 'From time', toDate: 'To date', toTime: 'To time',
    showReport: 'Show report', analytics: 'Statistics & analytics',
    netMovement: 'Net movement', busiestArea: 'Busiest area',
    share: 'Share', download: 'Download', printPdf: 'Print / PDF', copy: 'Copy',
    reportTitle: 'Movement report', inventoryReportTitle: 'Battery inventory report',
    type: 'Type', state: 'State', count: 'Count', grandTotal: 'Grand total',
    byArea: 'By area', receipt: 'Receipt', delivery: 'Delivery', operations: 'Operations',
    addUser: 'Add user', role: 'Role', edit: 'Edit', del: 'Delete',
    editMovement: 'Edit movement', movementUpdated: 'Movement updated ✓',
    notOwner: 'You can only edit or delete movements you recorded', edited: 'Edited',
    saving: 'Saving…', deleteMovement: 'Delete', movementDeleted: 'Movement deleted ✓',
    confirmDeleteMovement: 'Delete this movement from the log?',
    editInventory: 'Edit inventory', inventoryUpdated: 'Inventory updated ✓', inventoryDeleted: 'Inventory deleted ✓',
    confirmDeleteInventory: 'Delete this inventory record?',
    editHandover: 'Edit shift handover', handoverUpdated: 'Handover updated ✓', handoverDeleted: 'Handover deleted ✓',
    confirmDeleteHandover: 'Delete this handover from the log?',
    handoverResetPending: 'Handover edited and back to waiting for the receiver to accept again',
    notOwnerRecord: 'You can only edit or delete records you created',
    idempotencyConflict: 'That was already saved; tap Save again to record a new one',
    newPassword: 'New password (optional)', saveChanges: 'Save changes',
    usersHint: 'The real name shows as responsible / who opened the shift. Unlimited users.',
    locationHint: 'Employees sign in only near the warehouse; the manager from anywhere.',
    radius: 'Radius (meters)', setCurrentLocation: 'Set my current location as warehouse',
    manualCoords: 'Or enter warehouse coordinates manually',
    manualCoordsHint: 'In Google Maps: long-press the warehouse spot, copy the coordinates, paste here.',
    pasteCoords: 'Paste coordinates or place link', saveLocation: 'Save warehouse location',
    clearLocation: 'Clear location', locationSaved: 'Warehouse location saved ✓',
    locationNotSet: 'Not set: employees can sign in from anywhere until you set it at the warehouse',
    locationSet: 'Locked: employees sign in within', meters: 'm',
    locating: 'Locating you…', locationDenied: 'Browser blocked location here; enter coordinates manually below.',
    wrongCredentials: 'Wrong username or password',
    noShiftOpen: 'No shift is open now; sign in at your shift time',
    shiftNotOpen: 'That shift is not open now',
    locationRequired: 'Allow location to sign in; you must be at the warehouse',
    outsideWarehouse: 'You are outside the warehouse radius',
    emptyCounts: 'Enter at least one count', invalidFields: 'Check fields: password is 6 digits',
    usernameTaken: 'That username already exists', serverError: 'Something went wrong, try again',
    received: 'Received', delivered: 'Delivered', maintReceived: 'Received from maintenance team', maintShort: 'From maintenance', maintRow: 'Received from maintenance',
    handoverMsg: 'Shift handover', confirmDelete: 'Delete this user?',
    gettingLocation: 'Getting your location to sign in…',
  },
};

const AREAS = ['وسط البلد', 'المعادي / زهراء', 'مصر الجديدة', 'المقطم', 'حلوان', 'الرحاب'];
// Report «منطقة الحركة» filter: the four warehouses, named «مخزن كذا» (Ahmed, 2026-12-15).
const REPORT_AREAS = ['وسط البلد', 'المعادي / زهراء', 'مصر الجديدة', 'المقطم'];
const AREA_EN = { 'وسط البلد': 'Downtown', 'المعادي / زهراء': 'Maadi / Zahraa', 'مصر الجديدة': 'Masr El Gedida', 'المقطم': 'Mokattam', 'حلوان': 'Helwan', 'الرحاب': 'Al Rehab' };
const warehouseLabel = (a) => state.lang === 'en' ? `${AREA_EN[a] || a} ${t('warehouseWord')}` : `${t('warehouseWord')} ${a}`;
const BATT = ['N', 'S', 'Y', 'C'];
const DEV = ['n', 's', 'y', 'c'];
// Battery types each area deals in (Ahmed, 2026-12-15) — استلام وتسليم.
// Unlisted areas (حلوان، الرحاب) and maintenance: all types. Devices free.
const AREA_BATTERIES = {
  'مصر الجديدة': ['S', 'Y'],
  'المعادي / زهراء': ['C', 'N'],
  'وسط البلد': ['N'],
  'المقطم': ['N'],
};
const allowedBatteries = (area) => AREA_BATTERIES[area] || BATT;
const state = {
  lang: localStorage.getItem('rh_lang') || 'ar',
  token: localStorage.getItem('rh_token') || null,
  user: null, shift: null, shiftFilter: null, screen: 'splash', clockTimer: null,
};
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.ar[k] || k;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enDigits = (s) => String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
const countsText = (o, keys) => keys.filter((k) => Number(o?.[k]) > 0).map((k) => `${o[k]}${k}`).join(' + ');

// Refresh keeps the current screen (Ahmed, 2026-12-17): persist section
// screens only (never transient edit forms — restoring a section screen
// re-renders it fresh), restore after session auto-restore, clear on logout.
const RESTORABLE_SCREENS = ['home', 'receipt', 'delivery', 'maintenance', 'inventory',
  'shift-start', 'handover', 'log', 'reports', 'dashboard', 'balances', 'users', 'active-users',
  'change-password', 'location', 'whatsapp-groups', 'warehouse-locations'];
const MANAGER_SCREENS = ['users', 'active-users', 'location', 'whatsapp-groups'];
function persistScreen(screen) {
  if (RESTORABLE_SCREENS.includes(screen)) {
    try { localStorage.setItem('rh_screen', screen); } catch { /* ignore */ }
  }
}
function savedScreen() {
  let screen = null;
  try { screen = localStorage.getItem('rh_screen'); } catch { /* ignore */ }
  if (!RESTORABLE_SCREENS.includes(screen)) return 'home';
  if (MANAGER_SCREENS.includes(screen) && state.user?.role !== 'manager') return 'home';
  return screen;
}

function fmtDateTime(iso) {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
  return { date, time };
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._h);
  el._h = setTimeout(() => el.classList.remove('show'), 2600);
}

// One idempotency key per form render. After a successful save the form is
// one-shot: the key is KEPT (replays dedupe server-side) and the save button
// stays disabled. A deliberate next entry starts from a fresh form render
// (تسجيل حركة جديدة), which mints a new key. Rotating the key on the same
// filled form made any extra tap create a second, identical movement.
const newIdemKey = () => (crypto.randomUUID ? crypto.randomUUID()
  : `k${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`);
// Disable a save button while its request is in flight; returns a restore fn.
function lockSaveBtn(btn) {
  if (!btn) return () => {};
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = t('saving');
  return () => { btn.disabled = false; btn.textContent = label; };
}

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    method: opts.method || 'GET', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(state.token ? { Authorization: 'Bearer ' + state.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* ignore */ }
  if (res.status === 401 && state.user) { logoutLocal(); showSplash(); }
  return { status: res.status, data };
}
function errText(data) {
  if (data?.error === 'battery_type_not_allowed') {
    const allowed = (data.allowed || []).join(state.lang === 'ar' ? ' و ' : ', ');
    const bad = (data.disallowed || []).join(state.lang === 'ar' ? ' و ' : ', ');
    return state.lang === 'ar'
      ? `منطقة ${data.area} بطارياتها ${allowed} ${t('onlyWord')}، ${t('removeWord')} ${bad}`
      : `${data.area} batteries are ${allowed} ${t('onlyWord')}; ${t('removeWord')} ${bad}`;
  }
  const map = {
    wrong_credentials: 'wrongCredentials', no_shift_open: 'noShiftOpen', shift_not_open: 'shiftNotOpen',
    location_required: 'locationRequired', outside_warehouse: 'outsideWarehouse',
    empty_counts: 'emptyCounts', invalid_fields: 'invalidFields', username_taken: 'usernameTaken',
    wrong_current_password: 'wrongCurrentPassword', password_mismatch: 'passwordMismatch',
    same_password: 'samePassword', not_owner: 'notOwnerRecord', idempotency_conflict: 'idempotencyConflict',
    receiver_required: 'receiverRequired', receiver_same_as_giver: 'receiverSameAsGiver',
    not_receiver: 'notReceiver', handover_not_pending: 'handoverNotPending',
    invalid_whatsapp_link: 'invalidWhatsappLink',
  };
  return t(map[data?.error] || 'serverError');
}
function logoutLocal() {
  state.token = null; state.user = null; state.shift = null; state.shiftFilter = null;
  localStorage.removeItem('rh_token');
  localStorage.removeItem('rh_screen');
}
function setLang(lang) {
  state.lang = lang;
  localStorage.setItem('rh_lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
const langBtn = () => `<button class="lang-toggle" onclick="toggleLang()">${state.lang === 'ar' ? 'EN' : 'عربي'}</button>`;
window.toggleLang = () => { setLang(state.lang === 'ar' ? 'en' : 'ar'); render(); };

const ICONS = {
  receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m6 10 6 6 6-6"/><path d="M4 21h16"/></svg>',
  delivery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="m6 8 6-6 6 6"/><path d="M4 21h16"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7z"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/><path d="M9 12h6M9 16h4"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h13"/><path d="m13 3 4 4-4 4"/><path d="M20 17H7"/><path d="m11 13-4 4 4 4"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1.4" fill="currentColor"/><circle cx="4" cy="12" r="1.4" fill="currentColor"/><circle cx="4" cy="18" r="1.4" fill="currentColor"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  sunrise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4"/><path d="m6.5 6.5 2 2M17.5 6.5l-2 2"/><path d="M5 17a7 7 0 0 1 14 0"/><path d="M2 21h20"/></svg>',
  gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M2 20h20"/></svg>',
};

const footer = () => `
  <footer class="credit">
    <div><img src="/icon-192.png" alt=""> <span class="en">Created by Ahmed Abou Hussein</span></div>
    <div>جميع الحقوق محفوظة ل Rabbit Mobility © 2026</div>
  </footer>`;

// ---------------- splash / setup / login ----------------
function showSplash() {
  state.screen = 'splash';
  app.innerHTML = `
    <div class="splash">
      ${langBtn()}
      <div class="brand">RABBIT MOBILITY</div>
      <img src="/icon-512.png" alt="Rabbit Mobility">
      <h1>Rabbit Mobility</h1>
      <p>${t('tagline')}</p>
      <button class="pill" onclick="enterApp()">${t('mainWarehouse')}</button>
    </div>`;
}
window.enterApp = async (fromBoot = false) => {
  // Restore session from rh_token and/or HttpOnly cookie (refresh-safe).
  try {
    const { status, data } = await api('/me');
    if (status === 200) { state.user = data.user; state.shift = data.shift; return render(savedScreen()); }
    if (status === 401) logoutLocal();
    else if (state.token) return showSplash(); // transient error: keep session, retry by tapping
  } catch { if (state.token) return showSplash(); }
  if (fromBoot) return showSplash(); // no session: keep splash, tap to log in
  const { data } = await api('/health');
  if (data.needsSetup) return showSetup();
  showLogin(data.openShifts || []);
};

function pwField(id, label) {
  return `<div class="field"><label>${label}</label>
    <div class="pw-wrap"><input id="${id}" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" dir="ltr" style="text-align:left">
    <button type="button" onclick="togglePw('${id}',this)" aria-label="show">👁</button></div></div>`;
}
window.togglePw = (id, btn) => {
  const el = document.getElementById(id);
  el.type = el.type === 'password' ? 'text' : 'password';
  btn.textContent = el.type === 'password' ? '👁' : '🙈';
};

function showSetup() {
  state.screen = 'setup';
  app.innerHTML = `<div class="splash">${langBtn()}
    <div class="brand">RABBIT MOBILITY</div>
    <img src="/icon-512.png" alt="" style="width:96px;height:96px">
    <div class="login-card">
      <h2>${t('setupTitle')}</h2>
      <p class="muted">${t('setupHint')}</p>
      <div id="form-err"></div>
      <div class="field"><label>${t('realName')}</label><input id="su-name" autocomplete="name"></div>
      <div class="field"><label>${t('username')}</label><input id="su-username" dir="ltr" style="text-align:left" autocomplete="username"></div>
      ${pwField('su-pin', t('password'))}
      <button class="btn" onclick="doSetup()">${t('createAccount')}</button>
    </div></div>`;
}
window.doSetup = async () => {
  const body = { name: $('#su-name').value.trim(), username: $('#su-username').value.trim(), pin: enDigits($('#su-pin').value.trim()) };
  const { status, data } = await api('/setup', { method: 'POST', body });
  if (status !== 201) { $('#form-err').innerHTML = `<div class="err">${errText(data)}</div>`; return; }
  state.token = data.token; state.user = data.user; state.shift = data.shift;
  localStorage.setItem('rh_token', data.token);
  showHome();
};

function guessShift(open) {
  if (open && open.length) return open[0];
  const h = new Date().getHours();
  return h >= 16 ? 'evening' : h >= 8 ? 'morning' : 'night';
}
function showLogin(openShifts) {
  state.screen = 'login';
  const sel = guessShift(openShifts);
  // Only shifts open now can be picked at login, so nobody starts a
  // session stamped with a closed shift by accident (Ahmed, 2026-12-19).
  const shiftOpts = openShifts && openShifts.length ? openShifts : ['morning', 'evening', 'night'];
  app.innerHTML = `<div class="splash">${langBtn()}
    <div class="brand">RABBIT MOBILITY</div>
    <img src="/icon-512.png" alt="" style="width:96px;height:96px">
    <div class="login-card">
      <h2>${t('login')}</h2>
      <div id="form-err"></div>
      <div class="field"><label>${t('username')}</label><input id="li-username" dir="ltr" style="text-align:left" autocomplete="username"></div>
      ${pwField('li-pin', t('password'))}
      <div class="field"><label>${t('shift')}</label>
        <div class="select-box"><select id="li-shift">
          ${shiftOpts.map((s) => `<option value="${s}" ${s === sel ? 'selected' : ''}>${t(s)}</option>`).join('')}
        </select></div></div>
      <button class="btn" id="li-btn" onclick="doLogin()">${t('login')}</button>
    </div></div>`;
}
function getCoords() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 60000 }
    );
  });
}
window.doLogin = async () => {
  const btn = $('#li-btn');
  btn.disabled = true;
  const body = {
    username: $('#li-username').value.trim(),
    pin: enDigits($('#li-pin').value.trim()),
    shift: $('#li-shift').value,
  };
  // Employees may need to be at the warehouse; send coords when available.
  const coords = await getCoords();
  if (coords) body.coords = coords;
  const { status, data } = await api('/login', { method: 'POST', body });
  btn.disabled = false;
  if (status !== 200) {
    const extra = data.error === 'outside_warehouse' && data.distance ? ` (${fmtNum(data.distance)} ${t('meters')})` : '';
    $('#form-err').innerHTML = `<div class="err">${errText(data)}${extra}</div>`;
    return;
  }
  state.token = data.token; state.user = data.user; state.shift = data.shift;
  localStorage.setItem('rh_token', data.token);
  showHome();
};

// ---------------- app shell ----------------
const SECTIONS = [
  { key: 'receipt', title: 'receipts', desc: 'receiptsD', color: '#009650', icon: 'receipt' },
  { key: 'delivery', title: 'deliveries', desc: 'deliveriesD', color: '#7c4dff', icon: 'delivery' },
  { key: 'maintenance', title: 'maintenance', desc: 'maintenanceD', color: '#0097a7', icon: 'wrench' },
  { key: 'inventory', title: 'inventory', desc: 'inventoryD', color: '#f28c00', icon: 'clipboard' },
  { key: 'shift-start', title: 'shiftStart', desc: 'shiftStartD', color: '#ef6c00', icon: 'sunrise' },
  { key: 'handover', title: 'handover', desc: 'handoverD', color: '#00897b', icon: 'swap' },
  { key: 'log', title: 'log', desc: 'logD', color: '#43a047', icon: 'list' },
  { key: 'reports', title: 'reports', desc: 'reportsD', color: '#1e88e5', icon: 'chart' },
  { key: 'dashboard', title: 'dashboard', desc: 'dashboardD', color: '#6d4c41', icon: 'gauge' },
  { key: 'balances', title: 'balances', desc: 'balancesD', color: '#00838f', icon: 'gauge' },
];

function clockSvg() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  const s = now.getSeconds(), m = now.getMinutes(), h = now.getHours() % 12;
  const ang = (v) => (v * Math.PI) / 180;
  const hand = (deg, len, w, color) => {
    const x = 26 + len * Math.sin(ang(deg)), y = 26 - len * Math.cos(ang(deg));
    return `<line x1="26" y1="26" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  return `<svg class="clock-face" viewBox="0 0 52 52">
    <circle cx="26" cy="26" r="24" fill="#fff"/>
    ${[0, 90, 180, 270].map((a) => `<circle cx="${26 + 19 * Math.sin(ang(a))}" cy="${26 - 19 * Math.cos(ang(a))}" r="2" fill="#006941"/>`).join('')}
    ${hand(h * 30 + m / 2, 12, 3.4, '#22302a')}${hand(m * 6, 17, 2.4, '#009650')}${hand(s * 6, 19, 1.2, '#f5b800')}
    <circle cx="26" cy="26" r="2.6" fill="#006941"/></svg>`;
}
function digitalClock() {
  return new Date().toLocaleTimeString('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
}
function cairoDateLine() {
  const d = new Date();
  const day = d.toLocaleDateString(state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return enDigits(day);
}

function shell(content, { greet = false } = {}) {
  persistScreen(state.screen);
  const isManager = state.user.role === 'manager';
  app.innerHTML = `
    <header class="top">
      <div class="top-row">
        <button class="icon-btn" onclick="openDrawer()" aria-label="menu">☰</button>
        <div class="top-title"><b>Rabbit Hub</b><span>${t('mainWarehouse')}</span></div>
        <button class="icon-btn" onclick="confirmLogout()" aria-label="logout"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg></button>
      </div>
      ${greet ? `<div class="greet">
        <div class="who"><b>${t('hello')}، ${esc(state.user.name)}</b>
          <div>${cairoDateLine()} · ${t(state.user.role)}</div></div>
        <div class="clock-digital" id="clock-digital">${digitalClock()}</div>
        <span id="clock-face">${clockSvg()}</span>
      </div>` : ''}
    </header>
    <div class="drawer-back" id="drawer-back" onclick="closeDrawer()"></div>
    <nav class="drawer" id="drawer">
      <h3>Rabbit Hub</h3>
      <div class="muted">${esc(state.user.name)} · ${t(state.user.role)} · ${t('shift')} ${t(state.shift)}</div>
      <div style="margin-top:14px">
        <button class="item" onclick="go('home')"><span class="dot" style="background:#006941"></span>${t('home')}</button>
        ${SECTIONS.map((s) => `<button class="item" onclick="go('${s.key}')"><span class="dot" style="background:${s.color}"></span>${t(s.title)}</button>`).join('')}
        ${isManager ? `
          <button class="item" onclick="go('active-users')"><span class="dot" style="background:#2e9e5b"></span>${t('activeUsers')}</button>
          <button class="item" onclick="go('users')"><span class="dot" style="background:#455a64"></span>${t('users')}</button>
          <button class="item" onclick="go('whatsapp-groups')"><span class="dot" style="background:#25d366"></span>${t('whatsappGroups')}</button>
          <button class="item" onclick="go('location')"><span class="dot" style="background:#c62828"></span>${t('location')}</button>` : ''}
        <button class="item" onclick="go('warehouse-locations')"><span class="dot" style="background:#e53935"></span>${t('warehouseLocations')}</button>
        <button class="item" onclick="go('change-password')"><span class="dot" style="background:#00897b"></span>${t('changePassword')}</button>
        <button class="item" onclick="toggleLang()"><span class="dot" style="background:#f5b800"></span>${state.lang === 'ar' ? 'English' : 'العربية'}</button>
        <button class="item" onclick="confirmLogout()"><span class="dot" style="background:#d64545"></span>${t('logout')}</button>
      </div>
    </nav>
    <main class="wrap">${content}</main>
    ${footer()}`;
  clearInterval(state.clockTimer);
  if (greet) {
    state.clockTimer = setInterval(() => {
      const d = $('#clock-digital'), f = $('#clock-face');
      if (d) d.textContent = digitalClock();
      if (f) f.innerHTML = clockSvg();
    }, 1000);
  }
}
window.openDrawer = () => { $('#drawer').classList.add('open'); $('#drawer-back').classList.add('open'); };
window.closeDrawer = () => { $('#drawer')?.classList.remove('open'); $('#drawer-back')?.classList.remove('open'); };

// In-app confirmation dialog (no browser popup with site name).
function askConfirm(msg) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'confirm-back';
    wrap.innerHTML = `<div class="confirm-box" role="dialog" aria-modal="true">
      <div class="confirm-msg">${esc(msg)}</div>
      <div class="confirm-actions">
        <button class="small-btn confirm-yes">${t('yes')}</button>
        <button class="small-btn confirm-no">${t('no')}</button>
      </div></div>`;
    document.body.appendChild(wrap);
    const done = (v) => { wrap.remove(); resolve(v); };
    wrap.querySelector('.confirm-yes').onclick = () => done(true);
    wrap.querySelector('.confirm-no').onclick = () => done(false);
    wrap.onclick = (e) => { if (e.target === wrap) done(false); };
  });
}
window.confirmLogout = async () => {
  if (!(await askConfirm(t('logoutQ')))) return;
  await api('/logout', { method: 'POST' });
  logoutLocal(); showSplash();
};
window.confirmEndShift = async () => {
  if (!(await askConfirm(t('endShiftQ')))) return;
  await api('/end-shift', { method: 'POST' });
  logoutLocal(); showSplash();
};
window.go = (screen) => { closeDrawer(); render(screen); };

function backRow(title, target = 'home') {
  return `<div class="back-row"><h2>${title}</h2><button class="back-btn" onclick="go('${target}')">${t('back')} ${state.lang === 'ar' ? '→' : '←'}</button></div>`;
}

// Shift selector: الكل / صباحي / مسائي / ليلي — default current shift
// (Ahmed, 2026-12-15). VIEW ONLY (2026-12-19): it filters numbers/logs
// and is never sent with a record; the server stamps the actual open
// shift by Cairo time.
function currentShiftFilter() {
  if (!state.shiftFilter) state.shiftFilter = state.shift || 'all';
  return state.shiftFilter;
}
function shiftFilterRow(screen) {
  const cur = currentShiftFilter();
  const opts = [['all', t('allShifts')], ['morning', t('morning')], ['evening', t('evening')], ['night', t('night')]];
  return `<div class="card" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
    <b>${t('shiftFilter')}:</b>
    ${opts.map(([v, label]) => `<button class="small-btn" style="${cur === v ? 'background:#009650;color:#fff;border-color:#009650' : ''}" onclick="setShiftFilter('${v}','${screen}')">${label}</button>`).join('')}
  </div>`;
}
window.setShiftFilter = (v, screen) => { state.shiftFilter = v; render(screen); };
function statLabel(kind) {
  const f = currentShiftFilter();
  if (f === 'all') return t({ receipt: 'todayReceipt', delivery: 'todayDelivery', maint: 'todayMaint', ops: 'todayOps' }[kind]);
  return `${t({ receipt: 'shiftReceipt', delivery: 'shiftDelivery', maint: 'shiftMaint', ops: 'shiftOps' }[kind])} ${t(f)}`;
}
async function showHome() {
  state.screen = 'home';
  shell('<div class="card muted">…</div>', { greet: true });
  const [{ data }, hoRes] = await Promise.all([api('/dashboard?shift=' + currentShiftFilter()), api('/handovers')]);
  const d = data.ok ? data : { receipts: 0, deliveries: 0, maintenance: 0, operations: 0 };
  const pendingForMe = (hoRes.data.handovers || []).filter((h) => handoverStatusOf(h) === 'pending' && isHandoverReceiver(h));
  shell(`
    ${pendingForMe.length ? `<button class="card" style="width:100%;text-align:start;border:2px solid #f0b429;cursor:pointer" onclick="go('handover')">
      <b>⏳ ${t('pendingForYou')} (${fmtNum(pendingForMe.length)})</b>
      <div class="muted">${pendingForMe.map((h) => esc(h.giverName)).join(' · ')}</div>
    </button>` : ''}
    <div class="card shift-card">
      <div class="st">
        <span class="status-on">● ${t('active')}</span>
        <div><b>${t('shiftOpen')} ${t(state.shift)}</b></div>
        <div class="muted">${cairoDateLine()}</div>
      </div>
      <button class="small-btn" onclick="confirmEndShift()">🕐 ${t('endShift')}</button>
    </div>
    ${shiftFilterRow('home')}
    <div class="card mini-stats">
      <div><b>${fmtNum(d.receipts)}</b><span>${statLabel('receipt')}</span><small>${fmtNum(d.receiptsBatteries || 0)} ${t('battUnit')} + ${fmtNum(d.receiptsDevices || 0)} ${t('devUnit')}</small></div>
      <div><b>${fmtNum(d.deliveries)}</b><span>${statLabel('delivery')}</span><small>${fmtNum(d.deliveriesBatteries || 0)} ${t('battUnit')} + ${fmtNum(d.deliveriesDevices || 0)} ${t('devUnit')}</small></div>
      <div><b>${fmtNum(d.operations)}</b><span>${statLabel('ops')}</span><small>${statLabel('maint')}: ${fmtNum(d.maintenance)}</small></div>
    </div>
    <div class="grid">
      ${SECTIONS.map((s) => `
        <button class="tile" onclick="go('${s.key}')">
          <span class="sq" style="background:linear-gradient(145deg,${s.color},${s.color}bb)">${ICONS[s.icon]}</span>
          <b>${t(s.title)}</b><span>${t(s.desc)}</span>
        </button>`).join('')}
    </div>`, { greet: true });
}

// ---------------- steppers ----------------
function stepperRows(prefix, keys, values = {}) {
  return keys.map((k) => `
    <div class="stepper" data-stepper="${prefix}-${k}">
      <span class="letter">${k}</span>
      <span class="sp"></span>
      <button type="button" onclick="step('${prefix}-${k}',-1)">−</button>
      <input id="${prefix}-${k}" type="text" inputmode="numeric" value="${Number(values[k]) || 0}"
        oninput="this.value=window.enDigits(this.value).replace(/[^0-9]/g,'');updateTotals()">
      <button type="button" class="plus" onclick="step('${prefix}-${k}',1)">+</button>
    </div>`).join('');
}
window.enDigits = enDigits;
window.step = (id, delta) => {
  const el = document.getElementById(id);
  el.value = Math.max(0, (parseInt(enDigits(el.value), 10) || 0) + delta);
  updateTotals();
};
function readCounts(prefix, keys) {
  const out = {};
  for (const k of keys) out[k] = Math.max(0, parseInt(enDigits(document.getElementById(`${prefix}-${k}`)?.value || '0'), 10) || 0);
  return out;
}
window.updateTotals = () => {
  document.querySelectorAll('[data-total-for]').forEach((el) => {
    const [prefix, keys] = el.dataset.totalFor.split(':');
    el.textContent = fmtNum(sum(readCounts(prefix, keys.split(','))));
  });
  const grand = $('#grand-total');
  if (grand && grand.dataset.parts) {
    let total = 0;
    for (const part of grand.dataset.parts.split(';')) {
      const [prefix, keys] = part.split(':');
      total += sum(readCounts(prefix, keys.split(',')));
    }
    grand.textContent = fmtNum(total);
  }
};

// ---------------- movements ----------------
function movementMessage(type, batteries, devices, direction) {
  const head = type === 'receipt' ? t('received') : type === 'delivery' ? t('delivered')
    : direction === 'to' ? t('maintSent') : t('maintReceived');
  const lines = [head];
  const b = countsText(batteries, BATT), d = countsText(devices, DEV);
  if (b) lines.push(`${t('batteries')}: ${b}`);
  if (d) lines.push(`${t('devices')}: ${d}`);
  return lines.join('\n');
}
async function shareText(text) {
  if (navigator.share) { try { await navigator.share({ text }); return true; } catch { return false; } }
  return false;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove(); toast(t('copied')); return true;
  }
}
window.copyText = copyText;

let movementIdemKey = newIdemKey();
let savingMovement = false;
let movementSaved = false; // one-shot: true once this form saved successfully
let maintDirection = 'from';
async function showMovement(type, existing = null) {
  state.screen = type;
  movementIdemKey = newIdemKey();
  savingMovement = false;
  movementSaved = false;
  const sec = SECTIONS.find((s) => s.key === type);
  const editId = existing?.id || '';
  maintDirection = existing?.direction === 'to' ? 'to' : 'from';
  batteryPhotoData = existing?.batteryPhoto || '';
  // Embedded log (Ahmed, 2026-12-17): receipts/deliveries log inside its
  // own screen, same scope as سجل الشفت (shift filter, default current).
  let embeddedLog = '';
  if (!existing && (type === 'receipt' || type === 'delivery')) {
    const { data } = await api('/log?shift=' + currentShiftFilter());
    const items = (data.items || []).filter((i) => i.kind === type);
    window._logItems = items;
    embeddedLog = `<div class="card"><h3>${t(type === 'receipt' ? 'receiptLog' : 'deliveryLog')}</h3>
      ${items.length ? `<div class="timeline">${items.map(timelineItemHtml).join('')}</div>`
        : `<div class="muted">${t('noData')}</div>`}</div>`;
  }
  shell(`
    ${backRow(existing ? t('editMovement') + ' — ' + t(sec.title) : t(sec.title), existing ? 'log' : 'home')}
    <div class="card">
      <div id="form-err"></div>
      ${type === 'maintenance' ? `<div class="seg">
        <button id="mv-dir-from" class="${maintDirection === 'from' ? 'on' : ''}" onclick="setMaintDirection('from')">${t('maintFrom')}</button>
        <button id="mv-dir-to" class="${maintDirection === 'to' ? 'on' : ''}" onclick="setMaintDirection('to')">${t('maintTo')}</button>
      </div>` : ''}
      ${type !== 'maintenance' ? `<div class="field"><label>${t('area')}</label>
        <div class="select-box"><select id="mv-area" onchange="applyAreaBatteries()">${AREAS.map((a) => `<option${existing?.area === a ? ' selected' : ''}>${a}</option>`).join('')}</select></div></div>` : ''}
      <h3>${t('batteries')}</h3>
      <div id="mv-batt-hint" class="muted"></div>
      ${stepperRows('mv-b', BATT, existing?.batteries)}
      <h3 style="margin-top:16px">${t('devices')}</h3>
      ${stepperRows('mv-d', DEV, existing?.devices)}
      <div class="total-bar"><span>${t('total')}</span><b id="grand-total" data-parts="mv-b:${BATT.join(',')};mv-d:${DEV.join(',')}">0</b></div>
      ${type === 'maintenance' ? `<div class="field"><label>${t('batteryCode')}</label><input id="mv-battery-code" value="${esc(existing?.batteryCode || '')}" placeholder="NKLDGD9608"></div>
      <div class="field"><label>${t('faultReason')}</label><input id="mv-fault" value="${esc(existing?.faultReason || '')}"></div>
      <div class="field"><label>${t('batteryPhoto')}</label>
        <input type="file" id="mv-photo" accept="image/*" capture="environment" onchange="previewBatteryPhoto(this)">
        <div id="mv-photo-preview">${existing?.batteryPhoto ? `<img src="${existing.batteryPhoto}" style="max-width:100%;border-radius:12px;margin-top:8px">` : ''}</div></div>` : ''}
      <div class="field"><label>${t('notes')}</label><input id="mv-notes" value="${esc(existing?.notes || '')}"></div>
      <button class="btn" id="mv-save" onclick="saveMovement('${type}',false,'${editId}')">${existing ? t('saveChanges') : t('save')}</button>
      <div id="mv-done"></div>
    </div>
    ${embeddedLog}`);
  applyAreaBatteries();
  updateTotals();
}
// Show only the battery types the selected area deals in; hide + zero the
// rest so a disallowed type can never be saved. Maintenance (no area) and
// unrestricted areas (حلوان، الرحاب) show all types. Devices untouched.
window.applyAreaBatteries = () => {
  const area = $('#mv-area')?.value;
  const allowed = area && state.user?.role !== 'manager' ? allowedBatteries(area) : BATT;
  for (const k of BATT) {
    const row = document.querySelector(`[data-stepper="mv-b-${k}"]`);
    const input = document.getElementById(`mv-b-${k}`);
    if (!row || !input) continue;
    const ok = allowed.includes(k);
    row.style.display = ok ? '' : 'none';
    if (!ok) input.value = 0;
  }
  const hint = $('#mv-batt-hint');
  if (hint) {
    hint.textContent = area && AREA_BATTERIES[area] && state.user?.role !== 'manager'
      ? `${t('areaBatteriesOnly')}: ${allowed.join(' + ')} ${t('onlyWord')}`
      : '';
  }
  updateTotals();
};
let batteryPhotoData = '';
window.previewBatteryPhoto = async (input) => {
  const file = input.files?.[0]; if (!file) return;
  // Auto-read the battery code from the photo (QR/barcode) and fill the
  // code field for Ahmed to review before saving (2026-12-22).
  try {
    if ('BarcodeDetector' in window) {
      const detector = new BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'upc_a'] });
      const bitmap = await createImageBitmap(file);
      const codes = await detector.detect(bitmap);
      const value = codes?.[0]?.rawValue?.trim();
      if (value) {
        const field = $('#mv-battery-code');
        if (field) field.value = value;
        toast(t('codeRead'));
      } else toast(t('codeNotRead'));
    } else toast(t('codeNotRead'));
  } catch { toast(t('codeNotRead')); }
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    batteryPhotoData = c.toDataURL('image/jpeg', 0.72);
    $('#mv-photo-preview').innerHTML = `<img src="${batteryPhotoData}" style="max-width:100%;border-radius:12px;margin-top:8px">`;
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
};
window.showMovement = showMovement;
window.setMaintDirection = (dir) => {
  maintDirection = dir;
  $('#mv-dir-from')?.classList.toggle('on', dir === 'from');
  $('#mv-dir-to')?.classList.toggle('on', dir === 'to');
};
window.editMovement = (id) => {
  const item = (window._logItems || []).find((i) => i.id === id);
  if (item) showMovement(item.kind, item);
};
window.saveMovement = async (type, force, editId = '') => {
  // One tap = one movement: ignore taps while saving AND after this form
  // already saved (double-tap landing after the response, ghost taps, or
  // pressing save again because the success note was below the fold).
  if (savingMovement || movementSaved) return;
  savingMovement = true;
  const unlock = lockSaveBtn($('#mv-save'));
  const unlockForce = lockSaveBtn($('#mv-force-save'));
  try {
    const body = {
      type, force, idempotencyKey: movementIdemKey,
      direction: type === 'maintenance' ? maintDirection : undefined,
      area: $('#mv-area')?.value,
      batteries: readCounts('mv-b', BATT),
      devices: readCounts('mv-d', DEV),
      notes: $('#mv-notes').value.trim(),
      batteryCode: $('#mv-battery-code')?.value.trim() || '',
      faultReason: $('#mv-fault')?.value.trim() || '',
      batteryPhoto: batteryPhotoData || '',
    };
    const { status, data } = editId
      ? await api('/movements/' + editId, { method: 'PUT', body })
      : await api('/movements', { method: 'POST', body });
    if (status === 409 && data.error === 'duplicate') {
      $('#form-err').innerHTML = `<div class="err">${t('duplicateWarn')} ${esc(data.duplicateOf.by)} (${fmtDateTime(data.duplicateOf.at).time}). ${t('duplicateQ')}
        <div class="btn-row"><button class="btn" id="mv-force-save" onclick="saveMovement('${type}',true,'${editId}')">${t('yesSave')}</button>
        <button class="btn secondary" onclick="document.getElementById('form-err').innerHTML=''">${t('cancel')}</button></div></div>`;
      $('#form-err').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (status !== (editId ? 200 : 201)) {
      if (data.error === 'idempotency_conflict') movementIdemKey = newIdemKey();
      $('#form-err').innerHTML = `<div class="err">${errText(data)}</div>`;
      return;
    }
    movementSaved = true; // one-shot form; key kept so any replay dedupes
    $('#form-err').innerHTML = '';
    const saveBtn = $('#mv-save');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '✓ ' + t('saved'); saveBtn.style.background = '#1b8a3c'; }
    const msg = movementMessage(type, body.batteries, body.devices, body.direction);
    const mvId = data.movement.id;
    // Area WhatsApp group (Ahmed, 2026-12-15): if the manager saved a link
    // for this area, notify copies the message and opens that group.
    window._lastGroupLink = data.whatsappGroup || null;
    $('#mv-done').innerHTML = `
      <div class="ok">${editId ? t('movementUpdated') : t('saved')}</div>
      <button class="btn whatsapp" onclick="notifyWhatsapp('${mvId}', this)">✓ ${window._lastGroupLink ? t('notifyGroup') : t('notifyWhatsapp')}</button>
      <button class="btn whatsapp" onclick="notifyShare('${mvId}', this)">✓ ${t('notifyNoCopy')}</button>
      <div class="muted" style="margin-top:6px">${t('notifyShareHint')}</div>
      <button class="btn secondary" onclick="copyText(window._lastMsg)">${t('copyMsg')}</button>
      ${editId ? `<button class="btn secondary" onclick="go('log')">${t('log')}</button>`
        : `<button class="btn secondary" onclick="showMovement('${type}')">${t('newMovement')}</button>`}`;
    window._lastMsg = msg;
    $('#mv-done').scrollIntoView({ behavior: 'smooth' });
  } finally {
    savingMovement = false;
    if (!movementSaved) { unlock(); unlockForce(); }
  }
};
window.notifyWhatsapp = (id, btn) => {
  api(`/movements/${id}/notified`, { method: 'POST' });
  const link = window._lastGroupLink;
  btn.textContent = '✓ ' + (link ? t('notifyGroup') : t('notifyWhatsapp'));
  if (link && link.startsWith('https://wa.me/')) {
    // Self-test / direct number: message arrives prefilled.
    copyText(window._lastMsg);
    window.open(link + '?text=' + encodeURIComponent(window._lastMsg), '_blank');
  } else if (link) {
    // Group invite link cannot carry a prefilled message: copy, open the
    // group, user pastes and sends. Copy starts in the same tap so the
    // popup is not blocked.
    copyText(window._lastMsg);
    toast(t('pasteInGroup'));
    window.open(link, '_blank');
  } else {
    window.open('https://wa.me/?text=' + encodeURIComponent(window._lastMsg), '_blank');
  }
};

// Ahmed, 2026-12-19: second notify option. The share sheet lets him pick
// WhatsApp then the group with the message ready, so nothing is copied and
// the keyboard clipboard list does not fill up. Both options stay.
window.notifyShare = async (id, btn) => {
  if (id) api(`/movements/${id}/notified`, { method: 'POST' });
  if (btn) btn.textContent = '✓ ' + t('notifyNoCopy');
  if (!navigator.share) { copyText(window._lastMsg); toast(t('pasteInGroup')); return; }
  try { await navigator.share({ text: window._lastMsg }); }
  catch (e) {
    if (e && e.name === 'AbortError') return; // he closed the share sheet
    copyText(window._lastMsg); toast(t('pasteInGroup'));
  }
};

// ---------------- inventory ----------------
let inventoryIdemKey = newIdemKey();
let savingInventory = false;
let inventorySaved = false; // one-shot, same as movements
const canEditRecord = (ownerId) => ownerId === state.user.id || state.user.role === 'manager';
async function showInventory(existing = null) {
  state.screen = 'inventory';
  inventoryIdemKey = newIdemKey();
  savingInventory = false;
  inventorySaved = false;
  shell(`${backRow(existing ? t('editInventory') : t('inventory'))}<div class="card muted">…</div>`);
  const { data } = await api('/inventory');
  window._inventoryItems = data.inventory || [];
  const latest = data.latest;
  const editId = existing?.id || '';
  shell(`
    ${backRow(existing ? t('editInventory') : t('inventory'))}
    <div class="card">
      <div id="form-err"></div>
      <h3>${t('charged')}</h3>
      ${stepperRows('inv-c', BATT, existing ? existing.charged : latest?.charged)}
      <h3 style="margin-top:16px">${t('uncharged')}</h3>
      ${stepperRows('inv-u', BATT, existing ? existing.uncharged : latest?.uncharged)}
      <div class="total-bar"><span>${t('total')}</span><b id="grand-total" data-parts="inv-c:${BATT.join(',')};inv-u:${BATT.join(',')}">${fmtNum(existing ? existing.total : (latest?.total || 0))}</b></div>
      <button class="btn" id="inv-save" onclick="saveInventory('${editId}')">${existing ? t('saveChanges') : t('saveInventory')}</button>
      <div id="inv-done"></div>
    </div>
    <div class="card">
      <h3>${t('inventoryLog')}</h3>
      ${data.inventory?.length ? data.inventory.map((i) => {
        const w = fmtDateTime(i.createdAt);
        return `<div class="user-row"><div class="info"><b>${fmtNum(i.total)}</b>
          <span>${t('charged')} ${fmtNum(sum(i.charged))} · ${t('uncharged')} ${fmtNum(sum(i.uncharged))} — ${esc(i.byName)}${i.editedAt ? ' · ' + t('edited') : ''}</span>
          <span class="muted" dir="ltr">${w.date} ${w.time}</span></div>
          ${canEditRecord(i.byId) ? `<div style="display:flex;gap:8px">
            <button class="small-btn" onclick="editInventory('${i.id}')">✎ ${t('edit')}</button>
            <button class="small-btn danger" onclick="deleteInventory('${i.id}', this)">🗑 ${t('deleteMovement')}</button>
          </div>` : ''}</div>`;
      }).join('') : `<div class="muted">${t('noData')}</div>`}
    </div>`);
  updateTotals();
}
window.showInventory = showInventory;
window.editInventory = (id) => {
  const item = (window._inventoryItems || []).find((i) => i.id === id) ||
    (window._logItems || []).find((i) => i.id === id);
  if (item) showInventory(item);
};
window.deleteInventory = async (id, btn) => {
  if (!(await askConfirm(t('confirmDeleteInventory')))) return;
  if (btn) btn.disabled = true;
  const { status, data } = await api('/inventory/' + id, { method: 'DELETE' });
  if (status !== 200) {
    if (btn) btn.disabled = false;
    toast(errText(data));
    return;
  }
  toast(t('inventoryDeleted'));
  if (state.screen === 'log') showLog(); else showInventory();
};
window.saveInventory = async (editId = '') => {
  if (savingInventory || inventorySaved) return;
  savingInventory = true;
  const unlock = lockSaveBtn($('#inv-save'));
  let savedOk = false;
  try {
    const body = { charged: readCounts('inv-c', BATT), uncharged: readCounts('inv-u', BATT), idempotencyKey: inventoryIdemKey };
    const { status, data } = editId
      ? await api('/inventory/' + editId, { method: 'PUT', body })
      : await api('/inventory', { method: 'POST', body });
    if (status !== (editId ? 200 : 201)) {
      if (data.error === 'idempotency_conflict') inventoryIdemKey = newIdemKey();
      $('#form-err').innerHTML = `<div class="err">${errText(data)}</div>`;
      return;
    }
    savedOk = true; // key kept; screen reloads with a fresh form/key
    inventorySaved = true;
    const btn = $('#inv-save');
    btn.style.background = '#1b8a3c';
    btn.textContent = '✓ ' + t('saved');
    btn.disabled = true; // stays locked until the screen reloads
    toast(editId ? t('inventoryUpdated') : t('saved'));
    setTimeout(() => showInventory(), 900);
  } finally {
    if (!savedOk) unlock();
    savingInventory = false;
  }
};

// ---------------- handover ----------------
// Lifecycle: pending (بانتظار قبول المستلم) -> accepted | rejected.
// Not complete until the receiving employee presses قبول.
const handoverStatusOf = (h) => h.status || (h.accepted ? 'accepted' : 'pending');
const isHandoverReceiver = (h) => h.receiverId ? h.receiverId === state.user.id : h.receiverName === state.user.name;
function handoverStatusChip(h) {
  const st = handoverStatusOf(h);
  if (st === 'accepted') {
    const w = h.acceptedAt ? fmtDateTime(h.acceptedAt) : null;
    return `<span class="chip">${t('accepted')}</span><span>${esc(h.acceptedBy || h.receiverName || '')}${w ? ' — ' + w.date + ' ' + w.time : ''}</span>`;
  }
  if (st === 'rejected') {
    const w = h.rejectedAt ? fmtDateTime(h.rejectedAt) : null;
    return `<span class="chip rejected">${t('rejected')}</span><span>${esc(h.rejectedBy || h.receiverName || '')}${w ? ' — ' + w.date + ' ' + w.time : ''}${h.rejectNote ? ' · ' + esc(h.rejectNote) : ''}</span>`;
  }
  return `<span class="chip pending">⏳ ${t('pendingAccept')}</span>`;
}
const handoverCountsLine = (h) =>
  `${t('batteries')} ${fmtNum(h.batteryTotal)} · ${t('maintDevices')} ${fmtNum(h.maintDevices)} · ${t('distDevices')} ${fmtNum(h.distDevices)}`;
let handoverSource = 'manual';
let handoverIdemKey = newIdemKey();
let savingHandover = false;
let handoverSaved = false; // one-shot, same as movements
async function showHandover(existing = null) {
  state.screen = 'handover';
  handoverSource = existing?.source || 'manual';
  handoverIdemKey = newIdemKey();
  savingHandover = false;
  handoverSaved = false;
  shell(`${backRow(existing ? t('editHandover') : t('handover'))}<div class="card muted">…</div>`);
  const [usersRes, invRes, hoRes] = await Promise.all([api('/users'), api('/inventory'), api('/handovers')]);
  const users = usersRes.data.users || [];
  const latest = invRes.data.latest;
  window._latestInventory = latest;
  const handovers = hoRes.data.handovers || [];
  window._handoverItems = handovers;
  const editId = existing?.id || '';
  const giverId = existing?.giverId || state.user.id;
  const pendingForMe = handovers.filter((h) => handoverStatusOf(h) === 'pending' && isHandoverReceiver(h));
  shell(`
    ${backRow(existing ? t('editHandover') : t('handover'))}
    <div id="ho-announce"></div>
    ${pendingForMe.length ? `<div class="card" style="border:2px solid #f0b429">
      <h3>⏳ ${t('pendingForYou')}</h3>
      ${pendingForMe.map((h) => {
        const w = fmtDateTime(h.createdAt);
        return `<div class="user-row"><div class="info">
          <b>${esc(h.giverName)} ← ${esc(h.receiverName || '—')}</b>
          <span>${handoverCountsLine(h)} — ${w.date} ${w.time}</span>
          ${handoverStatusChip(h)}</div>
          <div style="display:flex;gap:8px">
            <button class="small-btn" onclick="acceptHandover('${h.id}', this)">✓ ${t('accept')}</button>
            <button class="small-btn danger" onclick="rejectHandover('${h.id}', this)">✕ ${t('reject')}</button>
          </div></div>`;
      }).join('')}
    </div>` : ''}
    <div class="card">
      <div id="form-err"></div>
      <div class="seg">
        <button id="ho-src-manual" class="${handoverSource === 'manual' ? 'on' : ''}" onclick="setHandoverSource('manual')">${t('manualEntry')}</button>
        <button id="ho-src-inv" class="${handoverSource === 'inventory' ? 'on' : ''}" onclick="setHandoverSource('inventory')">${t('fromInventory')}</button>
      </div>
      <div class="field"><label>${t('giver')}</label><input value="${esc(existing?.giverName || state.user.name)}" disabled></div>
      <div class="field"><label>${t('receiver')}</label>
        <div class="select-box"><select id="ho-receiver">
          <option value="">${t('chooseName')}</option>
          ${users.filter((u) => u.id !== giverId).map((u) => `<option value="${u.id}"${existing?.receiverId === u.id ? ' selected' : ''}>${esc(u.name)}</option>`).join('')}
        </select></div></div>
      <h3>${t('batteries')} — ${t('charged')}</h3>
      ${stepperRows('ho-c', BATT, existing?.charged)}
      <h3 style="margin-top:16px">${t('batteries')} — ${t('uncharged')}</h3>
      ${stepperRows('ho-u', BATT, existing?.uncharged)}
      <div class="total-bar"><span>${t('total')} ${t('batteries')}</span><b id="grand-total" data-parts="ho-c:${BATT.join(',')};ho-u:${BATT.join(',')}">${fmtNum(existing?.batteryTotal || 0)}</b></div>
      <div class="dt-row">
        <div class="field"><label>${t('maintDevices')}</label><input id="ho-maint" type="text" inputmode="numeric" value="${fmtNum(existing?.maintDevices || 0)}" dir="ltr" style="text-align:center"></div>
        <div class="field"><label>${t('distDevices')}</label><input id="ho-dist" type="text" inputmode="numeric" value="${fmtNum(existing?.distDevices || 0)}" dir="ltr" style="text-align:center"></div>
      </div>
      <div class="field"><label>${t('notes')}</label><input id="ho-notes" value="${esc(existing?.notes || '')}"></div>
      <button class="btn" id="ho-save" onclick="saveHandover('${editId}')">${existing ? t('saveChanges') : t('handoverSave')}</button>
      <div id="ho-done"></div>
    </div>
    <div class="card">
      <h3>${t('handoverLog')}</h3>
      ${handovers.length ? handovers.map((h) => {
        const w = fmtDateTime(h.createdAt);
        const mine = handoverStatusOf(h) === 'pending' && isHandoverReceiver(h);
        return `<div class="user-row"><div class="info">
          <b>${esc(h.giverName)} ← ${esc(h.receiverName || '—')}</b>
          <span>${handoverCountsLine(h)} — ${w.date} ${w.time}${h.editedAt ? ' · ' + t('edited') : ''}</span>
          ${handoverStatusChip(h)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${mine ? `
            <button class="small-btn" onclick="acceptHandover('${h.id}', this)">✓ ${t('accept')}</button>
            <button class="small-btn danger" onclick="rejectHandover('${h.id}', this)">✕ ${t('reject')}</button>` : ''}
          ${canEditRecord(h.giverId) ? `
            <button class="small-btn" onclick="editHandover('${h.id}')">✎ ${t('edit')}</button>
            <button class="small-btn danger" onclick="deleteHandover('${h.id}', this)">🗑 ${t('deleteMovement')}</button>` : ''}
          </div>
        </div>`;
      }).join('') : `<div class="muted">${t('noData')}</div>`}
    </div>`);
  if (window._hoAnnounceMsg) {
    window._lastMsg = window._hoAnnounceMsg;
    window._hoAnnounceMsg = null;
    $('#ho-announce').innerHTML = `
      <div class="card"><div class="ok">${t('accepted')}</div>
      <button class="btn whatsapp" onclick="window.open('https://wa.me/?text='+encodeURIComponent(window._lastMsg),'_blank')">✓ ${t('notifyWhatsapp')}</button>
      <button class="btn whatsapp" onclick="notifyShare('', this)">✓ ${t('notifyNoCopy')}</button>
      <div class="muted" style="margin-top:6px">${t('notifyShareHint')}</div>
      <button class="btn secondary" onclick="copyText(window._lastMsg)">${t('copyMsg')}</button></div>`;
  }
}
window.setHandoverSource = (src) => {
  handoverSource = src;
  $('#ho-src-manual').classList.toggle('on', src === 'manual');
  $('#ho-src-inv').classList.toggle('on', src === 'inventory');
  if (src === 'inventory') {
    const latest = window._latestInventory;
    if (!latest) { toast(t('noInventoryYet')); return; }
    for (const k of BATT) {
      document.getElementById(`ho-c-${k}`).value = latest.charged[k] || 0;
      document.getElementById(`ho-u-${k}`).value = latest.uncharged[k] || 0;
    }
    updateTotals();
  }
};
window.saveHandover = async (editId = '') => {
  if (savingHandover || handoverSaved) return;
  savingHandover = true;
  const unlock = lockSaveBtn($('#ho-save'));
  try {
    const body = {
      charged: readCounts('ho-c', BATT),
      uncharged: readCounts('ho-u', BATT),
      maintDevices: parseInt(enDigits($('#ho-maint').value), 10) || 0,
      distDevices: parseInt(enDigits($('#ho-dist').value), 10) || 0,
      receiverId: $('#ho-receiver').value,
      source: handoverSource,
      notes: $('#ho-notes')?.value.trim() || '',
      idempotencyKey: handoverIdemKey,
    };
    if (!body.receiverId) {
      $('#form-err').innerHTML = `<div class="err">${t('receiverRequired')}</div>`;
      return;
    }
    const { status, data } = editId
      ? await api('/handovers/' + editId, { method: 'PUT', body })
      : await api('/handovers', { method: 'POST', body });
    if (status !== (editId ? 200 : 201)) {
      if (data.error === 'idempotency_conflict') handoverIdemKey = newIdemKey();
      $('#form-err').innerHTML = `<div class="err">${errText(data)}</div>`;
      return;
    }
    handoverSaved = true; // one-shot form; key kept so any replay dedupes
    const hoBtn = $('#ho-save');
    if (hoBtn) { hoBtn.disabled = true; hoBtn.textContent = '✓ ' + t('saved'); hoBtn.style.background = '#1b8a3c'; }
    const h = data.handover;
    // Not complete yet: WhatsApp announce happens after the receiver accepts.
    $('#ho-done').innerHTML = `
      <div class="ok">${editId
        ? (data.resetToPending ? '⏳ ' + t('handoverResetPending') : t('handoverUpdated'))
        : '⏳ ' + t('handoverPendingMsg')} (${esc(h.receiverName || '')})</div>
      <button class="btn secondary" onclick="showHandover()">${editId ? t('handoverLog') : t('newHandover')}</button>`;
    $('#ho-done').scrollIntoView({ behavior: 'smooth' });
  } finally {
    savingHandover = false;
    if (!handoverSaved) unlock();
  }
};
window.showHandover = showHandover;
window.editHandover = (id) => {
  const item = (window._handoverItems || []).find((h) => h.id === id) ||
    (window._logItems || []).find((i) => i.id === id);
  if (item) showHandover(item);
};
window.deleteHandover = async (id, btn) => {
  if (!(await askConfirm(t('confirmDeleteHandover')))) return;
  if (btn) btn.disabled = true;
  const { status, data } = await api('/handovers/' + id, { method: 'DELETE' });
  if (status !== 200) {
    if (btn) btn.disabled = false;
    toast(errText(data));
    return;
  }
  toast(t('handoverDeleted'));
  if (state.screen === 'log') showLog(); else showHandover();
};
window.acceptHandover = async (id, btn) => {
  if (btn) btn.disabled = true;
  const { status, data } = await api(`/handovers/${id}/accept`, { method: 'POST' });
  if (status !== 200) { toast(errText(data)); showHandover(); return; }
  const h = data.handover;
  // Announce on WhatsApp only now that the handover is accepted/complete.
  window._hoAnnounceMsg = [t('handoverMsg') + ' — ' + t('accepted'),
    `${t('giver')}: ${h.giverName}`,
    `${t('receiver')}: ${h.acceptedBy || h.receiverName}`,
    `${t('batteries')} ${t('charged')}: ${countsText(h.charged, BATT) || 0}`,
    `${t('batteries')} ${t('uncharged')}: ${countsText(h.uncharged, BATT) || 0}`,
    `${t('total')} ${t('batteries')}: ${h.batteryTotal}`,
    `${t('maintDevices')}: ${h.maintDevices}`,
    `${t('distDevices')}: ${h.distDevices}`].join('\n');
  toast(t('accepted'));
  showHandover();
};
window.rejectHandover = async (id, btn) => {
  const note = prompt(t('rejectNoteQ'));
  if (note === null) return; // cancelled
  if (btn) btn.disabled = true;
  const { status, data } = await api(`/handovers/${id}/reject`, { method: 'POST', body: { note } });
  if (status !== 200) { toast(errText(data)); }
  else toast(t('rejected'));
  if (state.screen === 'log') showLog(); else showHandover();
};

// ---------------- timeline log ----------------
const KIND_STYLE = {
  receipt: { color: '#009650', label: () => t('receipt') },
  delivery: { color: '#7c4dff', label: () => t('delivery') },
  maintenance: { color: '#0097a7', label: (i) => i && i.direction === 'to' ? t('maintTo') : t('maintFrom') },
  inventory: { color: '#f28c00', label: () => t('inventory') },
  handover: { color: '#00897b', label: () => t('handover') },
  'shift-start': { color: '#ef6c00', label: () => t('shiftStart') },
};

// Shift-start batteries: by type N/S/Y/C; legacy records = total only.
function shiftStartBattText(r) {
  if (r && r.batteries && typeof r.batteries === 'object' && sum(r.batteries) > 0) {
    return `${countsText(r.batteries, BATT)} (${t('total')} ${fmtNum(sum(r.batteries))})`;
  }
  const total = r ? (r.batteryTotal != null ? r.batteryTotal : (typeof r.batteries === 'number' ? r.batteries : 0)) : 0;
  return fmtNum(total);
}
function timelineItemHtml(i) {
      const st = KIND_STYLE[i.kind] || KIND_STYLE.receipt;
      const w = fmtDateTime(i.at);
      let detail = '';
      if (i.kind === 'inventory') {
        detail = `${t('total')} ${fmtNum(i.total)} · ${t('charged')} ${fmtNum(sum(i.charged))} · ${t('uncharged')} ${fmtNum(sum(i.uncharged))}`;
      } else if (i.kind === 'handover') {
        detail = `${t('batteries')} ${fmtNum(i.batteryTotal)} · ${t('maintDevices')} ${fmtNum(i.maintDevices)} · ${t('distDevices')} ${fmtNum(i.distDevices)}${i.receiverName ? ' ← ' + esc(i.receiverName) : ''}`;
      } else if (i.kind === 'shift-start') {
        detail = `${t('batteries')}: ${shiftStartBattText(i)} · ${t('maintDevices')} ${fmtNum(i.maintDevices)} · ${t('distDevices')} ${fmtNum(i.distDevices)}`;
      } else {
        const b = countsText(i.batteries, BATT), d = countsText(i.devices, DEV);
        detail = [b && `${t('batteries')}: ${b}`, d && `${t('devices')}: ${d}`].filter(Boolean).join(' · ');
      }
      return `<div class="tl-item">
        <span class="tl-dot" style="background:${st.color}"></span>
        <div class="tl-card">
          <span class="kind" style="background:${st.color}22;color:${st.color}">${st.label(i)}</span>
          ${i.area && i.kind !== 'maintenance' ? `<b class="area">${esc(i.area)}</b>` : ''}
          <div class="detail">${detail}</div>
          ${i.kind === 'handover' ? `<div style="margin-top:6px">${handoverStatusChip(i)}</div>` : ''}
          ${i.batteryCode ? `<div class="muted">${t('batteryCode')}: <b dir="ltr">${esc(i.batteryCode)}</b></div>` : ''}
          ${i.faultReason ? `<div class="muted">${t('faultReason')}: ${esc(i.faultReason)}</div>` : ''}
          ${i.batteryPhoto ? `<img src="${i.batteryPhoto}" style="max-width:100%;border-radius:12px;margin-top:8px">` : ''}
          ${i.notes ? `<div class="muted">${esc(i.notes)}</div>` : ''}
          <div class="meta"><span>${t('responsible')}: ${esc(i.byName)}${i.editedAt ? ' · ' + t('edited') : ''}</span>
          <span class="when">${w.date} · ${w.time}</span></div>
          ${i.kind === 'handover' && handoverStatusOf(i) === 'pending' && isHandoverReceiver(i)
            ? `<div style="margin-top:8px;display:flex;gap:8px">
                <button class="small-btn" onclick="acceptHandover('${i.id}', this)">✓ ${t('accept')}</button>
                <button class="small-btn danger" onclick="rejectHandover('${i.id}', this)">✕ ${t('reject')}</button>
              </div>` : ''}
          ${['receipt', 'delivery', 'maintenance'].includes(i.kind) && canEditRecord(i.byId)
            ? `<div style="margin-top:8px;display:flex;gap:8px">
                <button class="small-btn" onclick="editMovement('${i.id}')">✎ ${t('edit')}</button>
                <button class="small-btn danger" onclick="deleteMovement('${i.id}', this)">🗑 ${t('deleteMovement')}</button>
              </div>` : ''}
          ${i.kind === 'inventory' && canEditRecord(i.byId)
            ? `<div style="margin-top:8px;display:flex;gap:8px">
                <button class="small-btn" onclick="editInventory('${i.id}')">✎ ${t('edit')}</button>
                <button class="small-btn danger" onclick="deleteInventory('${i.id}', this)">🗑 ${t('deleteMovement')}</button>
              </div>` : ''}
          ${i.kind === 'handover' && canEditRecord(i.giverId)
            ? `<div style="margin-top:8px;display:flex;gap:8px">
                <button class="small-btn" onclick="editHandover('${i.id}')">✎ ${t('edit')}</button>
                <button class="small-btn danger" onclick="deleteHandover('${i.id}', this)">🗑 ${t('deleteMovement')}</button>
              </div>` : ''}
          ${i.kind === 'shift-start' && canEditRecord(i.byId)
            ? `<div style="margin-top:8px;display:flex;gap:8px">
                <button class="small-btn" onclick="editShiftStart('${i.id}')">✎ ${t('edit')}</button>
                <button class="small-btn danger" onclick="deleteShiftStart('${i.id}', this)">🗑 ${t('deleteMovement')}</button>
              </div>` : ''}
        </div></div>`;
}
async function showLog() {
  state.screen = 'log';
  shell(`${backRow(t('log'))}<div class="card muted">…</div>`);
  const { data } = await api('/log?shift=' + currentShiftFilter());
  const items = data.items || [];
  window._logItems = items;
  shell(`
    ${backRow(t('log'))}
    ${shiftFilterRow('log')}
    ${items.length ? `<div class="timeline">${items.map(timelineItemHtml).join('')}</div>` : `<div class="card muted">${t('noData')}</div>`}`);
}

window.deleteMovement = async (id, btn) => {
  if (!(await askConfirm(t('confirmDeleteMovement')))) return;
  if (btn) btn.disabled = true;
  const { status, data } = await api('/movements/' + id, { method: 'DELETE' });
  if (status !== 200) {
    if (btn) btn.disabled = false;
    toast(errText(data));
    return;
  }
  toast(t('movementDeleted'));
  if (state.screen === 'receipt' || state.screen === 'delivery') showMovement(state.screen);
  else showLog();
};


// ---------------- shift start + reconciliation ----------------
let shiftStartIdemKey = newIdemKey();
let savingShiftStart = false;
let shiftStartSaved = false; // one-shot, same as movements
function reconciliationHtml(r) {
  if (!r || !r.ok) return '';
  // Simple table (Ahmed approved design v2, 2026-12-17): no long equation.
  // النوع | بداية الشفت | المفروض موجود | الجرد الحالي | النتيجة
  const pill = (status, diff) => status === 'matched'
    ? `<span class="recon-pill matched">${t('matched')}</span>`
    : status === 'shortage'
      ? `<span class="recon-pill shortage">${t('shortage')} <b dir="ltr">${fmtNum(Math.abs(diff))}</b></span>`
      : status === 'surplus'
        ? `<span class="recon-pill surplus">${t('surplus')} <b dir="ltr">${fmtNum(Math.abs(diff))}</b></span>`
        : `<span class="recon-pill pending">${t('notCountedYet')}</span>`;
  const tr = (label, opening, expected, actual, status, diff, total = false) => `
    <tr class="${total ? 'recon-total' : ''}">
      <td class="recon-type">${label}</td>
      <td class="num">${fmtNum(opening)}</td>
      <td class="num">${fmtNum(expected)}</td>
      <td class="num">${actual === null || actual === undefined ? '—' : fmtNum(actual)}</td>
      <td class="recon-result">${pill(status, diff)}</td>
    </tr>`;
  let body = '';
  if (r.status === 'no_shift_start') {
    body = `<div class="muted">${t('noShiftStartYet')}</div>`;
  } else {
    const typeRows = r.byType
      ? BATT.map((k) => { const x = r.byType[k]; return x ? tr(k, x.opening, x.expected, x.actual, x.status, x.diff) : ''; }).join('')
      : '';
    body = `
    <div class="recon-wrap"><table class="recon-table">
      <thead><tr>
        <th>${t('type')}</th><th class="num">${t('reconOpening')}</th>
        <th class="num">${t('expectedStock')}</th><th class="num">${t('currentInventory')}</th>
        <th class="recon-result">${t('reconResult')}</th>
      </tr></thead>
      <tbody>
        ${typeRows}
        ${tr(t('total'), r.openingBatteries, r.expected, r.actual, r.status, r.diff, true)}
      </tbody>
    </table></div>
    ${r.typesUnknown ? `<div class="muted">${t('reconTypesUnknown')}</div>` : ''}
    ${r.status === 'no_inventory' ? `<div class="muted">${t('noInventoryForRecon')}</div>` : ''}`;
  }
  return `<div class="card">
    <h3>${t('reconciliation')} — ${r.shift === 'all' ? t('allShifts') : t(r.shift)}</h3>
    <div class="muted">${t('reconBatteriesOnly')}</div>
    ${body}
    ${r.latestInventory ? `<div class="muted">${t('inventoryUsed')}: ${t(r.latestInventory.shift || r.shift)} · <span dir="ltr">${fmtDateTime(r.latestInventory.at).date} ${fmtDateTime(r.latestInventory.at).time}</span>${r.latestInventory.byName ? ' · ' + esc(r.latestInventory.byName) : ''}</div>` : ''}
  </div>`;
}
async function showShiftStart(existing = null) {
  state.screen = 'shift-start';
  shiftStartIdemKey = newIdemKey();
  savingShiftStart = false;
  shiftStartSaved = false;
  shell(`${backRow(existing ? t('editShiftStart') : t('shiftStart'))}<div class="card muted">…</div>`);
  const [listRes, reconRes] = await Promise.all([
    api('/shift-starts'), api('/reconciliation?shift=' + currentShiftFilter()),
  ]);
  const records = listRes.data.shiftStarts || [];
  window._shiftStartItems = records;
  const editId = existing?.id || '';
  const numField = (id, label, val) => `<div class="field"><label>${label}</label>
    <input id="${id}" type="text" inputmode="numeric" value="${fmtNum(val || 0)}" dir="ltr" style="text-align:center"
      oninput="this.value=window.enDigits(this.value).replace(/[^0-9]/g,'')"></div>`;
  shell(`
    ${backRow(existing ? t('editShiftStart') : t('shiftStart'))}
    ${shiftFilterRow('shift-start')}
    <div class="card">
      <div id="form-err"></div>
      <div class="field"><label>${t('batteriesByType')} — ${t('total')} <b data-total-for="ss-batt:N,S,Y,C">${fmtNum(sum(existing?.batteries && typeof existing.batteries === 'object' ? existing.batteries : {}))}</b></label>
      ${existing && existing.batteriesLegacy != null && !(existing.batteries && sum(existing.batteries) > 0) ? `<div class="muted">${t('legacyBatteriesHint')} (${fmtNum(existing.batteriesLegacy)})</div>` : ''}
      ${stepperRows('ss-batt', BATT, existing?.batteries && typeof existing.batteries === 'object' ? existing.batteries : {})}</div>
      <div class="dt-row">
        ${numField('ss-maint', t('maintDevices'), existing?.maintDevices)}
        ${numField('ss-dist', t('distDevices'), existing?.distDevices)}
      </div>
      <div class="field"><label>${t('notes')}</label><input id="ss-notes" value="${esc(existing?.notes || '')}"></div>
      <button class="btn" id="ss-save" onclick="saveShiftStart('${editId}')">${existing ? t('saveChanges') : t('saveShiftStart')}</button>
      <div id="ss-done"></div>
    </div>
    ${reconciliationHtml(reconRes.data)}
    <div class="card">
      <h3>${t('shiftStartLog')}</h3>
      ${records.length ? records.map((r) => {
        const w = fmtDateTime(r.createdAt);
        return `<div class="user-row"><div class="info">
          <b>${t('batteries')}: ${shiftStartBattText(r)} · ${t('maintDevices')} ${fmtNum(r.maintDevices)} · ${t('distDevices')} ${fmtNum(r.distDevices)}</b>
          <span>${esc(r.byName)} · ${t(r.shift || 'morning')}${r.editedAt ? ' · ' + t('edited') : ''}</span>
          <span class="muted" dir="ltr">${w.date} ${w.time}</span></div>
          ${canEditRecord(r.byId) ? `<div style="display:flex;gap:8px">
            <button class="small-btn" onclick="editShiftStart('${r.id}')">✎ ${t('edit')}</button>
            <button class="small-btn danger" onclick="deleteShiftStart('${r.id}', this)">🗑 ${t('deleteMovement')}</button>
          </div>` : ''}</div>`;
      }).join('') : `<div class="muted">${t('noData')}</div>`}
    </div>`);
}
window.showShiftStart = showShiftStart;
window.editShiftStart = (id) => {
  const item = (window._shiftStartItems || []).find((r) => r.id === id) ||
    (window._logItems || []).find((i) => i.id === id);
  if (item) showShiftStart(item);
};
window.deleteShiftStart = async (id, btn) => {
  if (!(await askConfirm(t('confirmDeleteShiftStart')))) return;
  if (btn) btn.disabled = true;
  const { status, data } = await api('/shift-starts/' + id, { method: 'DELETE' });
  if (status !== 200) { if (btn) btn.disabled = false; toast(errText(data)); return; }
  toast(t('shiftStartDeleted'));
  if (state.screen === 'log') showLog(); else showShiftStart();
};
window.saveShiftStart = async (editId = '') => {
  if (savingShiftStart || shiftStartSaved) return;
  savingShiftStart = true;
  const unlock = lockSaveBtn($('#ss-save'));
  try {
    const body = {
      batteries: readCounts('ss-batt', BATT),
      maintDevices: parseInt(enDigits($('#ss-maint').value), 10) || 0,
      distDevices: parseInt(enDigits($('#ss-dist').value), 10) || 0,
      notes: $('#ss-notes').value.trim(),
      idempotencyKey: shiftStartIdemKey,
    };
    const { status, data } = editId
      ? await api('/shift-starts/' + editId, { method: 'PUT', body })
      : await api('/shift-starts', { method: 'POST', body });
    if (status !== (editId ? 200 : 201)) {
      if (data.error === 'idempotency_conflict') shiftStartIdemKey = newIdemKey();
      $('#form-err').innerHTML = `<div class="err">${errText(data)}</div>`;
      return;
    }
    shiftStartSaved = true; // one-shot form; key kept so any replay dedupes
    const btn = $('#ss-save');
    if (btn) { btn.disabled = true; btn.textContent = '✓ ' + t('saved'); btn.style.background = '#1b8a3c'; }
    $('#ss-done').innerHTML = `
      <div class="ok">${editId ? t('shiftStartUpdated') : t('saved')}</div>
      <button class="btn secondary" onclick="showShiftStart()">${editId ? t('shiftStartLog') : t('newShiftStart')}</button>`;
    $('#ss-done').scrollIntoView({ behavior: 'smooth' });
  } finally {
    savingShiftStart = false;
    if (!shiftStartSaved) unlock();
  }
};

// ---------------- dashboard ----------------
async function showDashboard() {
  state.screen = 'dashboard';
  shell(`${backRow(t('dashboard'))}<div class="card muted">…</div>`);
  const { data: d } = await api('/dashboard?shift=' + currentShiftFilter());
  if (!d.ok) { shell(`${backRow(t('dashboard'))}<div class="card err">${t('serverError')}</div>`); return; }
  const card = (val, label, color, sub = '') => `
    <div class="dash-card"><div class="ring" style="background:${color}22;color:${color}">${fmtNum(val)}</div>
    <b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const maxArea = Math.max(1, ...(d.byArea || []).map((a) => a.total));
  shell(`
    ${backRow(t('dashboard'))}
    ${shiftFilterRow('dashboard')}
    <div class="dash-grid">
      ${card(d.receipts, statLabel('receipt'), '#009650', `${fmtNum(d.receiptsBatteries || 0)} ${t('battUnit')} + ${fmtNum(d.receiptsDevices || 0)} ${t('devUnit')}`)}
      ${card(d.deliveries, statLabel('delivery'), '#7c4dff', `${fmtNum(d.deliveriesBatteries || 0)} ${t('battUnit')} + ${fmtNum(d.deliveriesDevices || 0)} ${t('devUnit')}`)}
      ${card(d.maintenance, statLabel('maint'), '#c62828')}
      ${card(d.operations, statLabel('ops'), '#1e88e5')}
      ${card(d.latestInventory?.total ?? 0, t('inventory'), '#f28c00',
        d.latestInventory ? `${t('charged')} ${fmtNum(d.latestInventory.charged)} · ${t('uncharged')} ${fmtNum(d.latestInventory.uncharged)}` : t('noData'))}
      ${card(d.net, t('netMovement'), '#006941')}
    </div>
    <div class="card"><h3>${t('busiestArea')}</h3>
      ${d.byArea?.length ? d.byArea.map((a) => `
        <div class="bar-row"><span class="lbl">${esc(REPORT_AREAS.includes(a.area) ? warehouseLabel(a.area) : a.area)}</span>
        <span class="bar-track"><span class="bar-fill" style="display:block;width:${Math.round((a.total / maxArea) * 100)}%"></span></span>
        <span class="val">${fmtNum(a.total)}</span></div>`).join('') : `<div class="muted">${t('noData')}</div>`}
    </div>`);
}

// ---------------- reports ----------------
function localInputValue(date) {
  const p = (n) => String(n).padStart(2, '0');
  return { date: `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`, time: `${p(date.getHours())}:${p(date.getMinutes())}` };
}
function showReports() {
  state.screen = 'reports';
  const now = new Date();
  const start = new Date(now); start.setHours(8, 0, 0, 0);
  const f = localInputValue(start), to = localInputValue(now);
  shell(`
    ${backRow(t('reports'))}
    <div class="card">
      <div class="field"><label>${t('reportType')}</label>
        <div class="select-box"><select id="rp-type" onchange="applyReportType()">
          <option value="both">${t('typeBoth')}</option>
          <option value="batteries">${t('typeBatteries')}</option>
          <option value="devices">${t('typeDevices')}</option>
          <option value="maintenance">${t('typeMaintenance')}</option>
          <option value="inventory">${t('typeInventory')}</option>
        </select></div></div>
      <div class="field"><label id="rp-movement-label">${t('movement')}</label>
        <div class="select-box"><select id="rp-movement">
          <option value="both">${t('moveBoth')}</option>
          <option value="receipt">${t('moveReceipt')}</option>
          <option value="delivery">${t('moveDelivery')}</option>
        </select></div></div>
      <div class="field" id="rp-area-field"><label>${t('movementArea')}</label>
        <div class="select-box"><select id="rp-area">
          <option value="">${t('allAreas')}</option>
          ${REPORT_AREAS.map((a) => `<option value="${a}">${warehouseLabel(a)}</option>`).join('')}
        </select></div></div>
      <div class="field"><label>${t('period')}</label>
        <div class="select-box"><select id="rp-preset" onchange="applyPreset()">
          <option value="shift">${t('presetShift')}</option>
          <option value="today">${t('presetToday')}</option>
          <option value="yesterday">${t('presetYesterday')}</option>
          <option value="week">${t('presetWeek')}</option>
          <option value="custom">${t('presetCustom')}</option>
        </select></div></div>
      <div class="dt-row">
        <div class="field"><label>${t('fromDate')}</label><input type="date" id="rp-from-date" value="${f.date}" lang="en-GB"></div>
        <div class="field"><label>${t('fromTime')}</label><input type="time" id="rp-from-time" value="${f.time}" lang="en-GB"></div>
        <div class="field"><label>${t('toDate')}</label><input type="date" id="rp-to-date" value="${to.date}" lang="en-GB"></div>
        <div class="field"><label>${t('toTime')}</label><input type="time" id="rp-to-time" value="${to.time}" lang="en-GB"></div>
      </div>
      <button class="btn" onclick="runReport()">${t('showReport')}</button>
    </div>
    <div id="rp-out"></div>`);
}
// Maintenance report: the second filter becomes الصنف — بطاريات / أجهزة only.
window.applyReportType = () => {
  const type = $('#rp-type').value;
  const sel = $('#rp-movement');
  // منطقة الحركة applies to receipt/delivery movements; maintenance and
  // inventory have no warehouse area, so hide the filter for them.
  const areaField = $('#rp-area-field');
  if (areaField) areaField.style.display = (type === 'maintenance' || type === 'inventory') ? 'none' : '';
  if (type === 'maintenance') {
    $('#rp-movement-label').textContent = t('item');
    sel.innerHTML = `
          <option value="both">${t('typeBoth')}</option>
          <option value="batteries">${t('itemBatteries')}</option>
          <option value="devices">${t('itemDevices')}</option>`;
  } else {
    $('#rp-movement-label').textContent = t('movement');
    sel.innerHTML = `
          <option value="both">${t('moveBoth')}</option>
          <option value="receipt">${t('moveReceipt')}</option>
          <option value="delivery">${t('moveDelivery')}</option>`;
  }
};
window.applyPreset = () => {
  const preset = $('#rp-preset').value;
  const now = new Date();
  let from = new Date(now);
  if (preset === 'shift') { from.setHours(state.shift === 'evening' ? 16 : state.shift === 'night' ? 0 : 8, 0, 0, 0); if (from > now) from.setDate(from.getDate() - 1); }
  if (preset === 'today') from.setHours(0, 0, 0, 0);
  if (preset === 'yesterday') { from.setDate(from.getDate() - 1); from.setHours(0, 0, 0, 0); }
  if (preset === 'week') { from.setDate(from.getDate() - 7); from.setHours(0, 0, 0, 0); }
  if (preset === 'custom') return;
  const to = preset === 'yesterday' ? new Date(from.getTime() + 86399e3) : now;
  const f = localInputValue(from), tt = localInputValue(to);
  $('#rp-from-date').value = f.date; $('#rp-from-time').value = f.time;
  $('#rp-to-date').value = tt.date; $('#rp-to-time').value = tt.time;
};

let lastReportText = '';
window.runReport = async () => {
  const from = new Date(`${$('#rp-from-date').value}T${$('#rp-from-time').value || '00:00'}`);
  const to = new Date(`${$('#rp-to-date').value}T${$('#rp-to-time').value || '23:59'}`);
  const type = $('#rp-type').value, movement = $('#rp-movement').value;
  const area = (type === 'maintenance' || type === 'inventory') ? '' : ($('#rp-area')?.value || '');
  const qs = new URLSearchParams({ from: from.toISOString(), to: to.toISOString(), type, movement });
  if (area) qs.set('area', area);
  $('#rp-out').innerHTML = '<div class="card muted">…</div>';
  const { data } = await api('/report?' + qs);
  if (!data.ok) { $('#rp-out').innerHTML = `<div class="card err">${t('serverError')}</div>`; return; }
  const period = `${fmtDateTime(data.from).date} ${fmtDateTime(data.from).time} → ${fmtDateTime(data.to).date} ${fmtDateTime(data.to).time}`;

  if (type === 'inventory') {
    const inv = data.latest;
    if (!inv) { $('#rp-out').innerHTML = `<div class="card muted">${t('noData')}</div>`; return; }
    const w = fmtDateTime(inv.createdAt);
    lastReportText = [
      t('inventoryReportTitle'), `${w.date} ${w.time} · ${t('responsible')}: ${inv.byName}`,
      `${t('charged')}: ${countsText(inv.charged, BATT)} (${sum(inv.charged)})`,
      `${t('uncharged')}: ${countsText(inv.uncharged, BATT)} (${sum(inv.uncharged)})`,
      `${t('grandTotal')}: ${inv.total}`,
    ].join('\n');
    $('#rp-out').innerHTML = `
      <div class="report-sheet">
        <div class="report-head"><h3>${t('inventoryReportTitle')}</h3><div>${w.date} · ${w.time}</div></div>
        <div class="report-body">
          <div class="muted">${t('responsible')}: ${esc(inv.byName)}</div>
          <table><tr><th>${t('state')}</th>${BATT.map((k) => `<th class="num">${k}</th>`).join('')}<th class="num">${t('total')}</th></tr>
          <tr><td>${t('charged')}</td>${BATT.map((k) => `<td class="num">${fmtNum(inv.charged[k])}</td>`).join('')}<td class="num">${fmtNum(sum(inv.charged))}</td></tr>
          <tr><td>${t('uncharged')}</td>${BATT.map((k) => `<td class="num">${fmtNum(inv.uncharged[k])}</td>`).join('')}<td class="num">${fmtNum(sum(inv.uncharged))}</td></tr></table>
          <div class="type-boxes">${BATT.map((k) => `<div class="type-box"><b>${fmtNum((inv.charged[k] || 0) + (inv.uncharged[k] || 0))}</b><span>${k}</span></div>`).join('')}</div>
          <div class="total-bar"><span>${t('grandTotal')}</span><b>${fmtNum(inv.total)}</b></div>
        </div>
        <div class="report-foot">Created by Ahmed Abou Hussein · جميع الحقوق محفوظة ل Rabbit Mobility © 2026</div>
      </div>
      ${reportActions()}`;
    return;
  }

  const s = data.summary;
  const isMaint = type === 'maintenance';
  const isDevices = type === 'devices';
  const isBatteries = type === 'batteries';
  const showMaint = !isMaint && s.maintenanceTotal > 0;
  const showB = isMaint ? movement !== 'devices' : type !== 'devices';
  const showD = isMaint ? movement !== 'batteries' : type !== 'batteries';
  const detailRows = data.rows.map((m) => {
    const w = fmtDateTime(m.createdAt);
    const parts = [];
    if (showB && countsText(m.batteries, BATT)) parts.push(countsText(m.batteries, BATT));
    if (showD && countsText(m.devices, DEV)) parts.push(countsText(m.devices, DEV));
    return `<tr><td>${m.type === 'receipt' ? t('receipt') : m.type === 'delivery' ? t('delivery') : t('maintenance')}</td>
      <td>${esc(m.area)}</td><td class="num">${parts.join(' · ') || '—'}</td>
      <td class="num">${w.date}<br>${w.time}</td><td>${esc(m.byName)}</td></tr>`;
  }).join('');
  const areaTotal = (a) => a.receipt + a.delivery + (a.maintenance || 0);
  const maxArea = Math.max(1, ...data.analytics.byArea.map(areaTotal));
  const areaLabel = area ? warehouseLabel(area) : '';
  const reportHeading = isMaint ? t('typeMaintenance') : (areaLabel ? `${t('reportTitle')} — ${areaLabel}` : t('reportTitle'));
  lastReportText = isMaint ? [
    `${reportHeading} — ${movement === 'devices' ? t('itemDevices') : movement === 'batteries' ? t('itemBatteries') : t('typeBoth')} — ${period}`,
    `${t('total')}: ${s.maintenanceTotal} (${showB ? countsText(s.maintenanceBatteries, BATT) : ''} ${showD ? countsText(s.maintenanceDevices, DEV) : ''})`.trim(),
    `${t('operations')}: ${s.operations}`,
  ].join('\n') : [
    `${reportHeading} — ${period}`,
    `${t('todayReceipt')}: ${s.receiptTotal} (${countsText(s.receiptBatteries, BATT)} ${countsText(s.receiptDevices, DEV)})`.trim(),
    `${t('todayDelivery')}: ${s.deliveryTotal} (${countsText(s.deliveryBatteries, BATT)} ${countsText(s.deliveryDevices, DEV)})`.trim(),
    ...(showMaint ? [`${t('maintRow')}: ${s.maintenanceTotal} (${showB ? countsText(s.maintenanceBatteries, BATT) : ''} ${showD ? countsText(s.maintenanceDevices, DEV) : ''})`.trim()] : []),
    `${t('operations')}: ${s.operations} · ${t('netMovement')}: ${s.net}`,
  ].join('\n');
  $('#rp-out').innerHTML = `
    <div class="report-sheet">
      <div class="report-head"><h3>${reportHeading}</h3><div>${period}</div></div>
      <div class="report-body">
        <div class="sum-boxes">
          ${isMaint ? `
          <div class="sum-box" style="background:#e0f2f1;color:#00695c"><b>${fmtNum(s.maintenanceTotal)}</b><span>${movement === 'devices' ? t('itemDevices') : movement === 'batteries' ? t('itemBatteries') : t('typeBoth')}</span></div>
          <div class="sum-box" style="background:#e3f2fd;color:#1565c0"><b>${fmtNum(s.operations)}</b><span>${t('operations')}</span></div>` : `
          <div class="sum-box" style="background:#e2f5e8;color:#006941"><b>${fmtNum(s.receiptTotal)}</b><span>${t('receipt')}</span></div>
          <div class="sum-box" style="background:#efe9ff;color:#5e35b1"><b>${fmtNum(s.deliveryTotal)}</b><span>${t('delivery')}</span></div>
          ${showMaint ? `<div class="sum-box" style="background:#e0f2f1;color:#00695c"><b>${fmtNum(s.maintenanceTotal)}</b><span>${t('maintShort')}</span></div>` : ''}
          <div class="sum-box" style="background:#e3f2fd;color:#1565c0"><b>${fmtNum(s.operations)}</b><span>${t('operations')}</span></div>`}
        </div>
        ${showB ? `<table><tr><th>${t('batteries')}</th>${BATT.map((k) => `<th class="num">${k}</th>`).join('')}</tr>
          ${isMaint ? `<tr><td>${t('maintenance')}</td>${BATT.map((k) => `<td class="num">${fmtNum(s.maintenanceBatteries[k])}</td>`).join('')}</tr>` : `
          <tr><td>${t('receipt')}</td>${BATT.map((k) => `<td class="num">${fmtNum(s.receiptBatteries[k])}</td>`).join('')}</tr>
          <tr><td>${t('delivery')}</td>${BATT.map((k) => `<td class="num">${fmtNum(s.deliveryBatteries[k])}</td>`).join('')}</tr>
          ${showMaint ? `<tr><td>${t('maintRow')}</td>${BATT.map((k) => `<td class="num">${fmtNum(s.maintenanceBatteries[k])}</td>`).join('')}</tr>` : ''}`}</table>` : ''}
        ${showD ? `<table><tr><th>${t('devices')}</th>${DEV.map((k) => `<th class="num">${k}</th>`).join('')}</tr>
          ${isMaint ? `<tr><td>${t('maintenance')}</td>${DEV.map((k) => `<td class="num">${fmtNum(s.maintenanceDevices[k])}</td>`).join('')}</tr>` : `
          <tr><td>${t('receipt')}</td>${DEV.map((k) => `<td class="num">${fmtNum(s.receiptDevices[k])}</td>`).join('')}</tr>
          <tr><td>${t('delivery')}</td>${DEV.map((k) => `<td class="num">${fmtNum(s.deliveryDevices[k])}</td>`).join('')}</tr>
          ${showMaint ? `<tr><td>${t('maintRow')}</td>${DEV.map((k) => `<td class="num">${fmtNum(s.maintenanceDevices[k])}</td>`).join('')}</tr>` : ''}`}</table>` : ''}
        <h3>${t('analytics')}</h3>
        ${isMaint ? '' : `<div class="muted">${t('netMovement')}: <b dir="ltr">${fmtNum(s.net)}</b></div>`}
        ${data.analytics.byArea.map((a) => `
          <div class="bar-row"><span class="lbl">${esc(REPORT_AREAS.includes(a.area) ? warehouseLabel(a.area) : a.area)}</span>
          <span class="bar-track"><span class="bar-fill" style="display:block;width:${Math.round((areaTotal(a) / maxArea) * 100)}%"></span></span>
          <span class="val">${fmtNum(areaTotal(a))}</span></div>`).join('')}
        <table><tr><th>${t('movement')}</th><th>${t('area')}</th><th class="num">${t('count')}</th><th class="num">${t('period')}</th><th>${t('responsible')}</th></tr>
        ${detailRows || `<tr><td colspan="5" class="muted">${t('noData')}</td></tr>`}</table>
      </div>
      <div class="report-foot">Created by Ahmed Abou Hussein · جميع الحقوق محفوظة ل Rabbit Mobility © 2026</div>
    </div>
    ${reportActions()}`;
};
function reportActions() {
  return `<div class="actions no-print">
    <button class="btn" onclick="shareReport()">${t('share')}</button>
    <button class="btn secondary" onclick="downloadReport()">${t('download')}</button>
    <button class="btn secondary" onclick="downloadReportPdf()">${t('printPdf')}</button>
    <button class="btn secondary" onclick="copyText(lastReportText)">${t('copy')}</button>
  </div>`;
}
// Ahmed, 2026-12-19: reports must share/download as an IMAGE, not text.
// NOTE: SVG foreignObject taints the canvas in Chrome (incl. Android), so
// canvas.toBlob() throws SecurityError — that was the «حصلت مشكلة» toast.
// So the report is drawn MANUALLY on a canvas from the .report-sheet DOM:
// no SVG, no external resources, nothing to taint the canvas.
function reportCanvas() {
  const sheet = document.querySelector('.report-sheet');
  if (!sheet) throw new Error('no report');
  const rtl = document.documentElement.dir !== 'ltr';
  const W = 900, PAD = 40, CW = W - PAD * 2;
  const FONT = 'Tahoma, "Segoe UI", Arial, sans-serif';
  const mctx = document.createElement('canvas').getContext('2d');
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const wrap = (text, font, maxW) => {
    mctx.font = font;
    const lines = [];
    for (const seg of String(text || '').split('\n')) {
      const words = clean(seg).split(' ').filter(Boolean);
      if (!words.length) { lines.push(''); continue; }
      let line = '';
      for (const word of words) {
        const trial = line ? line + ' ' + word : word;
        if (mctx.measureText(trial).width <= maxW || !line) line = trial;
        else { lines.push(line); line = word; }
      }
      if (line) lines.push(line);
    }
    return lines.length ? lines : [''];
  };
  const rr = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };
  // Draw wrapped lines; align: 'start' (rtl=right), 'center', 'end'.
  const drawLines = (ctx, lines, x, y, w, font, color, lh, align, forceDir) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'top';
    ctx.direction = forceDir || (rtl ? 'rtl' : 'ltr');
    lines.forEach((line, i) => {
      let tx = x, ta = 'left';
      if (align === 'center') { tx = x + w / 2; ta = 'center'; }
      else if ((align === 'start') === rtl) { tx = x + w; ta = 'right'; }
      ctx.textAlign = ta;
      ctx.fillText(line, tx, y + i * lh);
    });
  };
  const blocks = []; // {h, draw(ctx,y)}
  const head = sheet.querySelector('.report-head');
  if (head) {
    const title = clean(head.querySelector('h3')?.textContent);
    const sub = clean(head.querySelector('div')?.textContent);
    const tLines = wrap(title, `800 40px ${FONT}`, CW);
    const sLines = sub ? wrap(sub, `400 26px ${FONT}`, CW) : [];
    const h = 34 + tLines.length * 50 + (sLines.length ? 6 + sLines.length * 34 : 0) + 30;
    blocks.push({ h, draw(ctx, y) {
      const g = ctx.createLinearGradient(0, y, W, y + h);
      g.addColorStop(0, '#004d30'); g.addColorStop(0.7, '#009650'); g.addColorStop(1, '#8fd14f');
      ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
      drawLines(ctx, tLines, PAD, y + 32, CW, `800 40px ${FONT}`, '#ffffff', 50, 'start');
      if (sLines.length) drawLines(ctx, sLines, PAD, y + 38 + tLines.length * 50, CW, `400 26px ${FONT}`, 'rgba(255,255,255,.92)', 34, 'end', 'ltr');
    } });
  }
  const body = sheet.querySelector('.report-body') || sheet;
  for (const el of body.children) {
    if (el.classList.contains('sum-boxes') || el.classList.contains('type-boxes')) {
      const boxes = [...el.children].map((b) => ({
        big: clean(b.querySelector('b')?.textContent), small: clean(b.querySelector('span')?.textContent),
        bg: b.style.background || '#eef5ef', fg: b.style.color || '#006941',
      }));
      if (!boxes.length) continue;
      const gap = 16, bw = (CW - gap * (boxes.length - 1)) / boxes.length, h = 118;
      blocks.push({ h: h + 22, draw(ctx, y) {
        boxes.forEach((b, i) => {
          const idx = rtl ? boxes.length - 1 - i : i;
          const x = PAD + idx * (bw + gap);
          ctx.fillStyle = b.bg; rr(ctx, x, y, bw, h, 22); ctx.fill();
          drawLines(ctx, [b.big], x + 6, y + 18, bw - 12, `800 44px ${FONT}`, b.fg, 52, 'center');
          drawLines(ctx, wrap(b.small, `700 24px ${FONT}`, bw - 16), x + 8, y + 76, bw - 16, `700 24px ${FONT}`, b.fg, 30, 'center');
        });
      } });
    } else if (el.tagName === 'TABLE') {
      const rows = [...el.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => ({
        text: c.innerHTML.split(/<br\s*\/?>/i).map((p) => clean(p.replace(/<[^>]*>/g, ''))).join('\n'),
        head: c.tagName === 'TH', num: c.classList.contains('num'),
      })));
      if (!rows.length) continue;
      const cols = Math.max(...rows.map((r) => r.length));
      const weights = Array.from({ length: cols }, (_, i) => {
        const maxLen = Math.max(3, ...rows.map((r) => clean((r[i] || {}).text).length));
        return Math.min(2.3, Math.max(0.85, Math.sqrt(maxLen) / 2.2));
      });
      const wSum = weights.reduce((a, b) => a + b, 0);
      const colW = weights.map((wgt) => (CW * wgt) / wSum);
      const laid = rows.map((r) => {
        const cells = r.map((c, i) => wrap(c.text, `${c.head ? 700 : c.num ? 700 : 400} 26px ${FONT}`, colW[i] - 20));
        return { r, cells, h: Math.max(...cells.map((l) => l.length)) * 34 + 22 };
      });
      const h = laid.reduce((a, r) => a + r.h, 0);
      blocks.push({ h: h + 22, draw(ctx, y) {
        let cy = y;
        laid.forEach(({ r, cells, h: rh }, ri) => {
          if (r[0] && r[0].head) { ctx.fillStyle = '#006941'; ctx.fillRect(PAD, cy, CW, rh); }
          else if (ri % 2 === 0) { ctx.fillStyle = '#f4faf5'; ctx.fillRect(PAD, cy, CW, rh); }
          let x = rtl ? PAD + CW : PAD;
          cells.forEach((lines, i) => {
            const cx = rtl ? x - colW[i] : x;
            drawLines(ctx, lines, cx + 10, cy + 11, colW[i] - 20,
              `${r[i].head ? 700 : r[i].num ? 700 : 400} 26px ${FONT}`,
              r[i].head ? '#ffffff' : '#22302a', 34, r[i].num ? 'center' : 'start', r[i].num ? 'ltr' : undefined);
            x += rtl ? -colW[i] : colW[i];
          });
          ctx.strokeStyle = '#e3ece5'; ctx.beginPath(); ctx.moveTo(PAD, cy + rh); ctx.lineTo(PAD + CW, cy + rh); ctx.stroke();
          cy += rh;
        });
      } });
    } else if (el.classList.contains('bar-row')) {
      const label = clean(el.querySelector('.lbl')?.textContent);
      const val = clean(el.querySelector('.val')?.textContent);
      const pct = Math.min(100, Math.max(0, parseFloat(el.querySelector('.bar-fill')?.style.width) || 0));
      const h = 52;
      blocks.push({ h, draw(ctx, y) {
        const labelW = 250, valW = 80, trackW = CW - labelW - valW - 24;
        const labelX = rtl ? PAD + CW - labelW : PAD;
        const valX = rtl ? PAD : PAD + CW - valW;
        const trackX = rtl ? PAD + valW + 12 : PAD + labelW + 12;
        drawLines(ctx, wrap(label, `600 25px ${FONT}`, labelW), labelX, y + 6, labelW, `600 25px ${FONT}`, '#22302a', 32, 'start');
        ctx.fillStyle = '#e7f2e9'; rr(ctx, trackX, y + 8, trackW, 26, 13); ctx.fill();
        const fw = Math.max(0, (trackW * pct) / 100);
        if (fw > 4) { ctx.fillStyle = '#009650'; rr(ctx, rtl ? trackX + trackW - fw : trackX, y + 8, fw, 26, 13); ctx.fill(); }
        drawLines(ctx, [val], valX, y + 6, valW, `800 26px ${FONT}`, '#006941', 32, 'center');
      } });
    } else if (el.classList.contains('total-bar')) {
      const label = clean(el.querySelector('span')?.textContent);
      const val = clean(el.querySelector('b')?.textContent);
      const h = 76;
      blocks.push({ h: h + 20, draw(ctx, y) {
        ctx.fillStyle = '#006941'; rr(ctx, PAD, y, CW, h, 20); ctx.fill();
        drawLines(ctx, [label], PAD + 24, y + 20, CW - 200, `800 30px ${FONT}`, '#ffffff', 38, 'start');
        drawLines(ctx, [val], PAD + 24, y + 18, CW - 48, `800 34px ${FONT}`, '#ffffff', 40, 'end');
      } });
    } else if (el.tagName === 'H3') {
      const lines = wrap(el.textContent, `800 32px ${FONT}`, CW);
      blocks.push({ h: lines.length * 42 + 14, draw(ctx, y) {
        drawLines(ctx, lines, PAD, y + 6, CW, `800 32px ${FONT}`, '#006941', 42, 'start');
      } });
    } else {
      const text = clean(el.textContent);
      if (!text) continue;
      const lines = wrap(text, `400 26px ${FONT}`, CW);
      blocks.push({ h: lines.length * 36 + 14, draw(ctx, y) {
        drawLines(ctx, lines, PAD, y + 4, CW, `400 26px ${FONT}`, '#44586b', 36, 'start');
      } });
    }
  }
  const foot = sheet.querySelector('.report-foot');
  if (foot) {
    const lines = wrap(foot.textContent, `400 23px ${FONT}`, CW);
    blocks.push({ h: lines.length * 32 + 44, draw(ctx, y) {
      ctx.strokeStyle = '#e3ece5'; ctx.beginPath(); ctx.moveTo(PAD, y + 8); ctx.lineTo(PAD + CW, y + 8); ctx.stroke();
      drawLines(ctx, lines, PAD, y + 24, CW, `400 23px ${FONT}`, '#6b7a70', 32, 'center');
    } });
  }
  const H = blocks.reduce((a, b) => a + b.h, 0) + 16;
  const scale = Math.min(1, 14000 / H);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  let y = 0;
  for (const b of blocks) { b.draw(ctx, y); y += b.h; }
  return canvas;
}
const canvasBlob = (canvas, type, q) => new Promise((res, rej) => {
  try { canvas.toBlob((b) => (b && b.size ? res(b) : rej(new Error('empty image'))), type, q); }
  catch (e) { rej(e); }
});
const reportPng = () => canvasBlob(reportCanvas(), 'image/png');
function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const reportName = (ext) => `rabbit-hub-report-${new Date().toISOString().slice(0, 10)}.${ext}`;
window.shareReport = async () => {
  let blob;
  try { blob = await reportPng(); }
  catch { // last resort: never leave him with only an error toast
    saveBlob(new Blob([lastReportText], { type: 'text/plain;charset=utf-8' }), reportName('txt'));
    toast(t('download')); return;
  }
  const file = new File([blob], reportName('png'), { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; /* fall through to download */ }
  }
  saveBlob(blob, reportName('png')); toast(t('download'));
};
window.downloadReport = async () => {
  try { saveBlob(await reportPng(), reportName('png')); }
  catch {
    saveBlob(new Blob([lastReportText], { type: 'text/plain;charset=utf-8' }), reportName('txt'));
    toast(t('download'));
  }
};
window.downloadReportPdf = async () => {
  try {
    const canvas = reportCanvas();
    const jpg = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer());
    const pw = 595, ph = Math.round(pw * canvas.height / canvas.width);
    const enc = new TextEncoder(); const parts = []; let len = 0;
    const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const offsets = [];
    push('%PDF-1.4\n');
    const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); if (typeof body === 'function') body(); else push(body); push('\nendobj\n'); };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`);
    obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push('\nendstream'); });
    const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im1 Do Q`;
    obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const xref = len;
    push('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) push(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    saveBlob(new Blob(parts, { type: 'application/pdf' }), reportName('pdf'));
  } catch { try { saveBlob(await reportPng(), reportName('png')); toast(t('download')); } catch { toast(t('serverError')); } }
};

// ---------------- active users (manager) ----------------
async function showActiveUsers() {
  state.screen = 'active-users';
  shell(`${backRow(t('activeUsers'))}<div class="card muted">…</div>`);
  const { data } = await api('/active-users');
  const active = data.active || [];
  shell(`
    ${backRow(t('activeUsers'))}
    <div class="card"><div class="muted">${t('activeUsersHint')}</div>
      <button class="small-btn" style="margin-top:10px" onclick="showActiveUsers()">↻ ${t('refresh')}</button></div>
    <div class="card">
      ${active.length ? active.map((u) => `<div class="user-row" style="cursor:pointer" onclick="toggleActiveMovements('${u.id}')">
        <div class="info"><b>● ${esc(u.name)}</b>
          <span>${esc(u.username)} · ${t('shift')} ${t(u.shift)}</span>
          <span>${t('loginTime')}: ${fmtDateTime(u.loginAt).date} ${fmtDateTime(u.loginAt).time}</span>
          <span>${t('lastActivity')}: ${fmtDateTime(u.lastSeenAt).date} ${fmtDateTime(u.lastSeenAt).time}</span>
          <span><b>${t('movementsToday')}: ${fmtNum(u.movementsCount || 0)}</b> · ${t('tapForMovements')} ▾</span>
          <div id="amv-${u.id}" style="display:none;margin-top:8px">
            ${(u.movementsToday || []).length ? u.movementsToday.map((m) => `<div class="muted" style="padding:4px 0;border-top:1px solid #eee">
              ${m.type === 'receipt' ? '⬇ ' + t('receipt') : m.type === 'delivery' ? '⬆ ' + t('delivery') : '🛠 ' + t('maintenance')}
              ${m.area ? ' · ' + esc(m.area) : ''}
              · ${esc(countsText(m.batteries, BATT) || '—')} ${t('itemBatteries')}
              · ${esc(countsText(m.devices, DEV) || '—')} ${t('itemDevices')}
              · ${fmtDateTime(m.createdAt).time}${m.edited ? ' · ' + t('edited') : ''}
            </div>`).join('') : `<div class="muted">${t('noMovementsToday')}</div>`}
          </div>
        </div>
        <span class="chip ${u.role === 'manager' ? '' : 'emp'}">${t(u.role)}</span>
      </div>`).join('') : `<div class="muted">${t('noActiveUsers')}</div>`}
    </div>`);
}
window.showActiveUsers = showActiveUsers;
window.toggleActiveMovements = (id) => {
  const el = document.getElementById('amv-' + id);
  if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
};

// ---------------- users (manager) ----------------
let editingUser = null;
async function showUsers() {
  state.screen = 'users';
  editingUser = null;
  shell(`${backRow(t('users'))}<div class="card muted">…</div>`);
  const { data } = await api('/users');
  const users = data.users || [];
  window._users = users;
  shell(`
    ${backRow(t('users'))}
    <div class="card"><div class="muted">${t('usersHint')}</div></div>
    <div class="card">
      <h3 id="user-form-title">${t('addUser')}</h3>
      <div id="form-err"></div>
      <div class="field"><label>${t('realName')}</label><input id="u-name"></div>
      <div class="field" id="u-username-wrap"><label>${t('username')}</label><input id="u-username" dir="ltr" style="text-align:left"></div>
      <div class="field"><label id="u-pin-label">${t('password')}</label>
        <input id="u-pin" type="password" inputmode="numeric" maxlength="6" dir="ltr" style="text-align:left"></div>
      <div class="field"><label>${t('role')}</label>
        <div class="select-box"><select id="u-role">
          <option value="employee">${t('employee')}</option>
          <option value="manager">${t('manager')}</option>
        </select></div></div>
      <button class="btn" onclick="saveUser()">${t('save')}</button>
    </div>
    <div class="card">
      ${users.map((u) => `<div class="user-row">
        <div class="info"><b>${esc(u.name)}</b><span>${esc(u.username)}</span></div>
        <span class="chip ${u.role === 'manager' ? '' : 'emp'}">${t(u.role)}</span>
        <button class="small-btn" onclick="editUser('${u.id}')">${t('edit')}</button>
        ${u.id !== state.user.id ? `<button class="small-btn danger" onclick="deleteUser('${u.id}')">${t('del')}</button>` : ''}
      </div>`).join('')}
    </div>`);
}
window.editUser = (id) => {
  const u = window._users.find((x) => x.id === id);
  if (!u) return;
  editingUser = u;
  $('#user-form-title').textContent = t('edit') + ' — ' + u.name;
  $('#u-name').value = u.name;
  $('#u-username-wrap').style.display = 'none';
  $('#u-pin-label').textContent = t('newPassword');
  $('#u-pin').value = '';
  $('#u-role').value = u.role;
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
window.saveUser = async () => {
  const pin = enDigits($('#u-pin').value.trim());
  let res;
  if (editingUser) {
    res = await api('/users/' + editingUser.id, { method: 'PUT', body: { name: $('#u-name').value.trim(), role: $('#u-role').value, pin: pin || undefined } });
  } else {
    res = await api('/users', { method: 'POST', body: { name: $('#u-name').value.trim(), username: $('#u-username').value.trim(), pin, role: $('#u-role').value } });
  }
  if (res.status >= 300) { $('#form-err').innerHTML = `<div class="err">${errText(res.data)}</div>`; return; }
  toast(t('saved'));
  showUsers();
};
window.deleteUser = async (id) => {
  if (!(await askConfirm(t('confirmDelete')))) return;
  const { status, data } = await api('/users/' + id, { method: 'DELETE' });
  if (status !== 200) { toast(errText(data)); return; }
  showUsers();
};

// ---------------- warehouse location (manager) ----------------
async function showLocation() {
  state.screen = 'location';
  shell(`${backRow(t('location'))}<div class="card muted">…</div>`);
  const { data } = await api('/settings/location');
  const loc = data.location, radius = data.radius || 200;
  shell(`
    ${backRow(t('location'))}
    <div class="card">
      <h3>📍 ${t('location')}</h3>
      <div class="muted">${loc
        ? `${t('locationSet')} ${fmtNum(radius)} ${t('meters')} · <span dir="ltr">${loc.lat}, ${loc.lng}</span>`
        : t('locationNotSet')}</div>
      <div class="muted">${t('locationHint')}</div>
      <div id="loc-msg"></div>
      <div class="field"><label>${t('radius')}</label>
        <input id="loc-radius" type="text" inputmode="numeric" value="${radius}" dir="ltr" style="text-align:center"></div>
      <button class="btn" onclick="setLocationFromGps()">📍 ${t('setCurrentLocation')}</button>
      <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
      <h3>${t('manualCoords')}</h3>
      <div class="muted">${t('manualCoordsHint')}</div>
      <div class="field"><label>${t('pasteCoords')}</label>
        <input id="loc-paste" dir="ltr" style="text-align:left" placeholder="30.044420, 31.235712"></div>
      <div class="dt-row">
        <div class="field"><label>Lat</label><input id="loc-lat" dir="ltr" style="text-align:left" value="${loc?.lat ?? ''}"></div>
        <div class="field"><label>Lng</label><input id="loc-lng" dir="ltr" style="text-align:left" value="${loc?.lng ?? ''}"></div>
      </div>
      <button class="btn secondary" onclick="saveLocationManual()">${t('saveLocation')}</button>
      ${loc ? `<button class="btn secondary" style="color:var(--red)" onclick="clearLocation()">${t('clearLocation')}</button>` : ''}
    </div>`);
  $('#loc-paste').addEventListener('input', (e) => {
    const m = enDigits(e.target.value).match(/(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/);
    if (m) { $('#loc-lat').value = m[1]; $('#loc-lng').value = m[2]; }
  });
}
async function postLocation(body) {
  const { status, data } = await api('/settings/location', { method: 'POST', body });
  if (status !== 200) { $('#loc-msg').innerHTML = `<div class="err">${errText(data)}</div>`; return false; }
  toast(t('locationSaved'));
  showLocation();
  return true;
}
window.setLocationFromGps = async () => {
  $('#loc-msg').innerHTML = `<div class="ok">${t('locating')}</div>`;
  const coords = await getCoords();
  if (!coords) { $('#loc-msg').innerHTML = `<div class="err">${t('locationDenied')}</div>`; return; }
  postLocation({ lat: coords.lat, lng: coords.lng, radius: parseInt(enDigits($('#loc-radius').value), 10) || 200 });
};
window.saveLocationManual = () => {
  postLocation({
    lat: parseFloat(enDigits($('#loc-lat').value)),
    lng: parseFloat(enDigits($('#loc-lng').value)),
    radius: parseInt(enDigits($('#loc-radius').value), 10) || 200,
  });
};
window.clearLocation = () => postLocation({ clear: true });

// ---------------- WhatsApp group links (manager) ----------------
async function showWhatsappGroups() {
  state.screen = 'whatsapp-groups';
  shell(`${backRow(t('whatsappGroups'))}<div class="card muted">…</div>`);
  const { data } = await api('/settings/whatsapp-groups');
  const links = data.whatsappGroups || {};
  shell(`
    ${backRow(t('whatsappGroups'))}
    <div class="card">
      <div class="muted">${t('whatsappGroupsHint')}</div>
      <div class="muted" style="margin-top:8px">${t('whatsappSelfTestHint')}</div>
      <div id="form-err"></div>
      ${AREAS.map((a, i) => `<div class="field"><label>${esc(a)}</label>
        <input id="wg-${i}" dir="ltr" style="text-align:left" placeholder="${t('groupLinkPlaceholder')}"
          value="${esc(links[a] || '')}"></div>`).join('')}
      <button class="btn" id="wg-save" onclick="saveWhatsappGroups()">${t('saveGroupLinks')}</button>
      <div id="wg-done"></div>
    </div>`);
}
window.saveWhatsappGroups = async () => {
  const whatsappGroups = {};
  AREAS.forEach((a, i) => { whatsappGroups[a] = enDigits(document.getElementById('wg-' + i).value.trim()); });
  const btn = $('#wg-save');
  btn.disabled = true;
  const { status, data } = await api('/settings/whatsapp-groups', { method: 'POST', body: { whatsappGroups } });
  btn.disabled = false;
  if (status !== 200) {
    $('#form-err').innerHTML = `<div class="err">${errText(data)}${data.area ? ' — ' + esc(data.area) : ''}</div>`;
    return;
  }
  $('#form-err').innerHTML = '';
  $('#wg-done').innerHTML = `<div class="ok">${t('groupLinksSaved')}</div>`;
  toast(t('groupLinksSaved'));
};

// ---------------- change own password (any role) ----------------
function showChangePassword() {
  state.screen = 'change-password';
  shell(`
    ${backRow(t('changePassword'))}
    <div class="card">
      <div class="muted">${t('changePasswordHint')}</div>
      <div id="form-err"></div>
      ${pwField('cp-current', t('currentPassword'))}
      ${pwField('cp-new', t('newPassword6'))}
      ${pwField('cp-confirm', t('confirmPassword'))}
      <button class="btn" id="cp-btn" onclick="doChangePassword()">${t('changePasswordBtn')}</button>
      <div id="cp-done"></div>
    </div>`);
}
window.doChangePassword = async () => {
  const currentPin = enDigits($('#cp-current').value.trim());
  const newPin = enDigits($('#cp-new').value.trim());
  const confirmPin = enDigits($('#cp-confirm').value.trim());
  const showErr = (msg) => { $('#form-err').innerHTML = `<div class="err">${msg}</div>`; };
  if (!/^\d{6}$/.test(currentPin) || !/^\d{6}$/.test(newPin) || !/^\d{6}$/.test(confirmPin)) {
    return showErr(t('invalidFields'));
  }
  if (newPin !== confirmPin) return showErr(t('passwordMismatch'));
  if (newPin === currentPin) return showErr(t('samePassword'));
  const btn = $('#cp-btn');
  btn.disabled = true;
  const { status, data } = await api('/change-password', {
    method: 'POST', body: { currentPin, newPin, confirmPin },
  });
  btn.disabled = false;
  if (status !== 200) return showErr(errText(data));
  $('#form-err').innerHTML = '';
  $('#cp-current').value = ''; $('#cp-new').value = ''; $('#cp-confirm').value = '';
  $('#cp-done').innerHTML = `<div class="ok">${t('passwordChanged')}</div>`;
  toast(t('passwordChanged'));
};

// ---------------- router / boot ----------------

// Warehouse locations (Ahmed, 2026-12-15/16): main + four area warehouses.
const WAREHOUSE_LOCATIONS = [
  { name: 'المخزن الرئيسي', en: 'Main Warehouse', url: 'https://maps.google.com/?q=30.037441,31.354441', dest: '30.037441,31.354441' },
  { name: 'مخزن وسط البلد', en: 'Downtown Warehouse', url: 'https://maps.google.com/?q=30.054332,31.212895', dest: '30.054332,31.212895' },
  { name: 'مخزن المعادي / زهراء', en: 'Maadi / Zahraa Warehouse', url: 'https://maps.app.goo.gl/kvKejCZ4QyKB1SHp6?g_st=aw', dest: '29.9623001,31.3022413' },
  { name: 'مخزن مصر الجديدة', en: 'Masr El Gedida Warehouse', url: 'https://maps.google.com/?q=30.093859,31.310318', dest: '30.093859,31.310318' },
  { name: 'مخزن المقطم', en: 'Mokattam Warehouse', url: 'https://maps.google.com/?q=30.003353,31.287485', dest: '30.003353,31.287485' },
];
function showWarehouseLocations() {
  state.screen = 'warehouse-locations';
  shell(`
    ${backRow(t('warehouseLocations'))}
    ${WAREHOUSE_LOCATIONS.map((w, i) => `
    <div class="card">
      <b>📍 ${state.lang === 'en' ? w.en : w.name}</b>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <a class="small-btn" style="text-decoration:none" href="${w.url}" target="_blank" rel="noopener">${t('openLocation')}</a>
        <a class="small-btn" style="text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(w.dest)}" target="_blank" rel="noopener">${t('directions')}</a>
        <button class="small-btn" onclick="copyWarehouseLocation(${i})">${t('copy')}</button>
        <button class="small-btn" onclick="shareWarehouseLocation(${i})">${t('shareLocation')}</button>
      </div>
    </div>`).join('')}`);
}
window.copyWarehouseLocation = async (i) => {
  const w = WAREHOUSE_LOCATIONS[i];
  try { await navigator.clipboard.writeText(`${w.name}\n${w.url}`); toast(t('locationCopied')); }
  catch { prompt(t('copy'), w.url); }
};
window.shareWarehouseLocation = async (i) => {
  const w = WAREHOUSE_LOCATIONS[i];
  const text = `${w.name}\n${w.url}`;
  if (navigator.share) { try { await navigator.share({ title: w.name, text, url: w.url }); return; } catch {} }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
};

// Battery follow-up (Ahmed 2026-12-24): same two tables as the official
// shift link, English place/type names, linked to Rabbit Hub movements,
// plus our movement log with time and responsible person.
const FOLLOWUP_PLACES = [
  ['المخزن الرئيسي', 'Main'], ['الصيانة', 'Maintenance'], ['المعادي / زهراء', 'Maadi'], ['وسط البلد', 'Downtown'],
  ['مصر الجديدة', 'Masr El Gedida'], ['حلوان', 'Helwan'], ['المقطم', 'Mokattam'], ['الرحاب', 'Rehab'],
];
const FOLLOWUP_TYPES = [['Y', 'Yimi'], ['S', 'Kuickwheel Super S'], ['C', 'Kuickwheel C'], ['N', 'Navy']];
async function showBalances() {
  state.screen = 'balances';
  shell(`${backRow(t('balances'))}<div class="card muted">…</div>`);
  const { data } = await api('/battery-balances');
  if (!data.ok) { shell(`${backRow(t('balances'))}<div class="card err">${t('serverError')}</div>`); return; }
  const isManager = state.user.role === 'manager';
  const head = FOLLOWUP_TYPES.map(([, label]) => `<th class="num">${label}</th>`).join('');
  const stockRows = FOLLOWUP_PLACES.map(([w, label]) => `<tr><td dir="ltr" style="text-align:left"><b>${label}</b></td>${FOLLOWUP_TYPES.map(([k]) => `<td class="num">${fmtNum(data.balances[w][k])}</td>`).join('')}<td class="num"><b>${fmtNum(data.totals[w])}</b></td></tr>`).join('');
  const moveRows = FOLLOWUP_PLACES.map(([w, label]) => `<tr><td dir="ltr" style="text-align:left"><b>${label}</b></td>${FOLLOWUP_TYPES.map(([k]) => { const v = data.movementTotals?.[w]?.[k] || { in: 0, out: 0 }; return `<td class="num">${fmtNum(v.in)} / ${fmtNum(v.out)}</td>`; }).join('')}</tr>`).join('');
  const openingInfo = data.opening ? `<div class="muted">لقطة الرصيد: ${fmtDateTime(data.opening.at).date} ${fmtDateTime(data.opening.at).time}${data.opening.byName ? ' · ' + esc(data.opening.byName) : ''}</div>` : '';
  const logItems = data.movementLog || [];
  window._logItems = logItems;
  const form = isManager ? `<div class="card"><h3>تحديث لقطة الرصيد</h3>
    <div class="muted">للمدير فقط. الحفظ بيثبت الأرقام الحالية كلقطة جديدة، والحركات اللي بعدها تحدث الجدولين.</div>
    ${FOLLOWUP_PLACES.map(([w, label], i) => `<div class="field"><label dir="ltr" style="text-align:left">${label}</label>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${FOLLOWUP_TYPES.map(([k, tl]) => `<label>${tl}<input type="number" min="0" inputmode="numeric" id="bal-${i}-${k}" value="${data.balances[w][k]}"></label>`).join('')}</div></div>`).join('')}
    <button class="btn" onclick="saveBalancesOpening()">تثبيت اللقطة</button>
    <div class="field" style="margin-top:14px"><label>لقطة متابعة رسمية (لصق)</label>
    <textarea id="official-snapshot" dir="ltr" rows="4" placeholder='{"balances":{"Main":{"Yimi":0,"Kuickwheel Super S":0,"Kuickwheel C":0,"Navy":0}},"movement":{"Main":{"Yimi":[0,0]}}}'></textarea></div>
    <button class="btn secondary" onclick="saveOfficialSnapshot()">تثبيت اللقطة الرسمية</button></div>` : '';
  window.__balancesWarehouses = FOLLOWUP_PLACES.map(([w]) => w);
  window.__movementTotals = data.movementTotals || {};
  shell(`${backRow(t('balances'))}
    <div class="card"><h3>🔋 البطاريات - الموجود الآن</h3>${openingInfo}
      <div style="overflow-x:auto"><table dir="ltr"><tr><th style="text-align:left">Place</th>${head}<th class="num">Total</th></tr>${stockRows}
      <tr><td style="text-align:left"><b>Total</b></td>${FOLLOWUP_TYPES.map(([k]) => `<td class="num"><b>${fmtNum(data.byType[k])}</b></td>`).join('')}<td class="num"><b>${fmtNum(data.grandTotal)}</b></td></tr></table></div>
    </div>
    <div class="card"><h3>الحركة من البداية (داخل / خارج)</h3>
      <div style="overflow-x:auto"><table dir="ltr"><tr><th style="text-align:left">Place</th>${head}</tr>${moveRows}</table></div>
      <div class="muted">المنطقة: داخل = اتسلم لها، خارج = اتستلم منها. المخزن الرئيسي العكس.</div>
    </div>
    <div class="card"><h3>كشف الحركة — بالوقت والمسؤول</h3>
      ${logItems.length ? `<div class="timeline">${logItems.map(timelineItemHtml).join('')}</div>` : '<div class="muted">لسه مفيش حركات متسجلة بعد لقطة الرصيد.</div>'}
    </div>
    ${form}`);
}
window.saveBalancesOpening = async () => {
  const balances = {};
  (window.__balancesWarehouses || []).forEach((w, i) => { balances[w] = {}; BATT.forEach((k) => { balances[w][k] = Number(document.getElementById(`bal-${i}-${k}`)?.value) || 0; }); });
  const { data } = await api('/battery-balances/opening', { method: 'POST', body: { balances, movementBaseline: window.__movementTotals || {} } });
  if (data.ok) { toast(t('savedOk')); showBalances(); } else toast(t('serverError'));
};

// Official متابعة snapshot paste (manager): balances + movement in/out by
// English place/type names, so both tables match the official link exactly
// at transfer time; Rabbit Hub movements after it apply on top.
window.saveOfficialSnapshot = async () => {
  let parsed;
  try { parsed = JSON.parse(document.getElementById('official-snapshot')?.value || ''); }
  catch { toast('النص مش مظبوط'); return; }
  const balances = {}; const movementBaseline = {};
  for (const [w, label] of FOLLOWUP_PLACES) {
    balances[w] = {}; movementBaseline[w] = {};
    for (const [k, tl] of FOLLOWUP_TYPES) {
      balances[w][k] = Number(parsed.balances?.[label]?.[tl]) || 0;
      const mv = parsed.movement?.[label]?.[tl] || [0, 0];
      movementBaseline[w][k] = { in: Number(mv[0]) || 0, out: Number(mv[1]) || 0 };
    }
  }
  const { data } = await api('/battery-balances/opening', { method: 'POST', body: { balances, movementBaseline } });
  if (data.ok) { toast(t('savedOk')); showBalances(); } else toast(t('serverError'));
};

function render(screen = state.screen) {
  if (!state.user) {
    if (screen === 'setup') return showSetup();
    if (screen === 'login') return showLogin([]);
    return showSplash();
  }
  switch (screen) {
    case 'receipt': case 'delivery': case 'maintenance': return showMovement(screen);
    case 'inventory': return showInventory();
    case 'handover': return showHandover();
    case 'shift-start': return showShiftStart();
    case 'log': return showLog();
    case 'reports': return showReports();
    case 'dashboard': return showDashboard();
    case 'balances': return showBalances();
    case 'users': return showUsers();
    case 'active-users': return showActiveUsers();
    case 'change-password': return showChangePassword();
    case 'location': return showLocation();
    case 'whatsapp-groups': return showWhatsappGroups();
    case 'warehouse-locations': return showWarehouseLocations();
    default: return showHome();
  }
}
setLang(state.lang);
// Refresh must not log out: restore the shift session automatically.
(async () => { await window.enterApp(true); })();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => reg.update()).catch(() => {});
}
