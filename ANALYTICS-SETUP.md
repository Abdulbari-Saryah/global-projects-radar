# 📊 دليل تفعيل تتبع الزوار ومعرفة من فتح الموقع واستفاد منه (`ANALYTICS-SETUP.md`)

تم تجهيز الموقع مسبقاً بكود تتبع ثنائي مدمج داخل الملف [js/analytics.js](js/analytics.js) والإعدادات في [js/config.js](js/config.js) دون التأثير على سرعة التحميل ودون إزعاج الزائر بأي نوافذ.

---

## 1️⃣ الخيار الأول الموصى به: **Umami Cloud (مجاني 100%)**

يعرض لك في لوحة تحكم خاصة لا يراها إلا أنت:
- عدد الزيارات والزوار الفريدين ومدة التصفح.
- الدول والمدن والأجهزة (كمبيوتر / جوال).
- **الأحداث المخصصة (`Events`) التي برمجناها لك داخل الموقع:**
  - `lang_switch`: أي لغة اختاروها (`ar` / `zh` / `en`).
  - `source_click`: **أي مشروع تحديداً ضغطوا على رابطه الرسمي** (يظهر `ref` و`country` و`track` و`lang`).
  - `filter_apply` & `sort_change` & `search_used`: أي الدول والقطاعات بحثوا عنها.
  - `export_csv` & `share_link` & `copy_ref`: هل قاموا بتصدير Excel أو نسخ رقم المرجع.
  - `visit_campaign`: معرفة أي فرع أو قسم فتح الرابط عبر معامل `?ref=...` (انظر النقطة 3).

### خطوات التفعيل (دقيقتان فقط):
1. أنشئ حساباً مجانياً على [cloud.umami.is](https://cloud.umami.is).
2. اختر **Add Website** وأدخل اسم الموقع والرابط:
   `abdulbari-saryah.github.io`
3. انسخ **Website ID** (رمز مثل `a1b2c3d4-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
4. افتح ملف `js/config.js` وضع المعرّف داخل `umamiWebsiteId`:
   ```js
   umamiWebsiteId: "ضع-المعرف-هنا",
   ```
5. ارفع التعديل على GitHub (`git add js/config.js && git commit -m "Enable analytics" && git push`).

---

## 2️⃣ للزيارات من داخل البر الصيني (بدون VPN): **Baidu Tongji (`百度统计`) أو `51.la`**

بما أن بعض الزملاء داخل الصين قد يفتحون الموقع بدون VPN، قد تحجب الشبكة الصينية خوادم `cloud.umami.is`. لحل ذلك وضعنا خانة جاهزة في `js/config.js`:
- أنشئ حساباً مجانياً على **51.la** أو **tongji.baidu.com** وخذ رمز المعرّف (`id` و`ck` لـ 51.la، أو رمز `hm.js?XXXX` لـ Baidu).
- الصق المعرّف في `js/config.js` داخل:
  - `baiduSiteId: "..."`
  - أو `la51Id: "..."` و`la51Ck: "..."`

---

## 3️⃣ سر ذكي: كيف تعرف أي فريق أو شخص فتح الرابط؟

استخدم روابط مخصصة بمعامل `?lang=` و`?ref=` عند الإرسال عبر WeChat أو البريد:

- **للمقر الرئيسي بالصينية:**
  `https://abdulbari-saryah.github.io/global-projects-radar/?lang=zh&ref=hq-team`
- **لفريق الخليج والسعودية بالعربية:**
  `https://abdulbari-saryah.github.io/global-projects-radar/?lang=ar&ref=mena-team`
- **لفريق المشتريات الدولي بالإنجليزية:**
  `https://abdulbari-saryah.github.io/global-projects-radar/?lang=en&ref=intl-bd`

سيظهر لك داخل تبويب **Events -> `visit_campaign`** في لوحة Umami بالضبط أي رابط تم فتحه وكم مرة!

---

## 4️⃣ التحديث الأسبوعي السريع

عند تجهيز ملف CSV الأسبوعي الجديد، نفّذ أمراً واحداً فقط في المجلد:

```bash
python scripts/update_weekly.py --csv "path/to/new-weekly.csv" --push
```

يقوم السكريبت تلقائياً بـ:
- مطابقة المشاريع الموجودة والحفاظ على ترجماتها العربية والصينية والإنجليزية.
- إضافة المشاريع الجديدة وإبراز عددها في `meta.json`.
- تحديث تاريخ `last_updated` ورفع التغييرات إلى GitHub Pages خلال ~30 ثانية.
