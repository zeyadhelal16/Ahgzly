# احجزلي — نظام حجز مواعيد الأطباء

نظام كامل لحجز مواعيد الأطباء، مبني بواجهة عربية (RTL) مستوحاة من تصميم Vezeeta.

## المتطلبات
- Node.js (الإصدار 16 أو أحدث)

## التشغيل

```bash
npm install
node server.js
```

بعدها افتح المتصفح على:
```
http://localhost:3000
```

## إعادة تعيين البيانات التجريبية
لو حبيت ترجع البيانات (الأطباء/المواعيد/الحجوزات) لحالتها الأولية:
```bash
node seed.js
```

## بيانات الدخول التجريبية للأطباء
| اسم المستخدم | كلمة المرور |
|---|---|
| dr_ahmed | 1234 |
| dr_sara | 1234 |
| dr_khaled | 1234 |
| dr_mona | 1234 |
| dr_youssef | 1234 |

## هيكل المشروع
```
doctor-booking/
├── server.js          # خادم Express وكل الـ API
├── db.js              # طبقة قراءة/كتابة ملفات JSON
├── seed.js            # سكربت لتوليد بيانات تجريبية
├── data/
│   ├── doctors.json   # بيانات الأطباء
│   ├── slots.json     # المواعيد المتاحة/المحجوزة
│   └── bookings.json  # الحجوزات
└── public/
    ├── index.html            # الصفحة الرئيسية + البحث عن طبيب
    ├── doctor-profile.html   # صفحة الطبيب وحجز موعد
    ├── doctor-login.html     # تسجيل دخول الطبيب
    ├── doctor-dashboard.html # لوحة تحكم الطبيب
    ├── my-bookings.html      # عرض/إلغاء حجوزات المريض
    ├── css/style.css
    └── js/*.js
```

## أهم مسارات الـ API

| Method | Route | الوصف |
|---|---|---|
| GET | `/api/doctors?q=&specialty=&city=` | البحث عن الأطباء |
| GET | `/api/meta` | قوائم التخصصات والمدن |
| GET | `/api/doctors/:id` | بيانات طبيب واحد |
| POST | `/api/doctor/login` | تسجيل دخول الطبيب |
| GET | `/api/doctors/:id/slots?date=` | مواعيد الطبيب |
| POST | `/api/doctors/:id/slots` | إضافة موعد جديد |
| DELETE | `/api/doctors/:id/slots/:slotId` | إلغاء موعد (ويلغي الحجز المرتبط به تلقائيًا) |
| GET | `/api/doctors/:id/stats` | إحصائيات الحجوزات |
| GET | `/api/doctors/:id/bookings` | كل حجوزات الطبيب |
| POST | `/api/bookings` | حجز موعد |
| GET | `/api/bookings?phone=` | البحث عن حجوزات مريض برقم الهاتف |
| DELETE | `/api/bookings/:id` | إلغاء حجز |

## ملاحظة أمنية
كلمات مرور الأطباء مخزنة كنص عادي في `doctors.json` لأغراض العرض التوضيحي فقط.
في بيئة حقيقية يجب تشفير كلمات المرور (مثل bcrypt) واستخدام نظام جلسات/توكنات حقيقي.
