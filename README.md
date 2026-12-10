<div dir="rtl">

# مصحف شریف — قرآن با خط عثمان طه

برنامه وب نصب‌شدنی (PWA) برای خواندن قرآن کریم، با صفحه‌بندی دقیق مصحف مدینه (خط عثمان طه)، ترجمه و تلاوت. بعد از اولین باز شدن، بدون اینترنت هم کار می‌کند.

**نسخه آنلاین:** https://mojiry.github.io/quran/

## امکانات
- متن کامل و صفحه‌بندی ۶۰۴ صفحه‌ای مصحف مدینه با فونت عثمان طه
- نمای کتاب با ورق زدن، یا نمای متناسب با صفحه گوشی
- رفتن به هر صفحه، سوره یا جزء؛ نشانه «تا اینجا خواندم»
- برچسب زدن به آیه‌ها و صفحه‌ها (مثل برچسب‌های کنار صفحه در مصحف کاغذی)
- جستجو بدون حساسیت به اعراب، با تبدیل خودکار «ک/ی» فارسی و فهرست موارد مشابه؛ جستجو در ترجمه
- ترجمه فارسی (فولادوند)، انگلیسی (قرائی) و مالایی (بسمیه)، کنار متن یا زیر هر آیه
- تلاوت منشاوی (ترتیل) با نمایش کلمه‌به‌کلمه، و پرهیزگار با نمایش آیه‌به‌آیه؛ تکرار آیه، رفتن خودکار به سوره بعد
- ذخیره صوت هر سوره برای گوش دادن بدون اینترنت
- نشانه سجده‌های واجب
- حالت شب، رابط فارسی و انگلیسی، پشتیبان‌گیری از نشانه‌ها و برچسب‌ها

## نصب روی موبایل
- **Android (Chrome):** نسخه آنلاین را باز کنید، از منوی ⋮ گزینه «Install app» یا «افزودن به صفحه اصلی» را بزنید.
- **iPhone (Safari):** نسخه آنلاین را باز کنید، دکمه اشتراک‌گذاری را بزنید و «Add to Home Screen» را انتخاب کنید.

## ساخت از سورس
به Node.js (نسخه ۱۸ یا بالاتر) نیاز است؛ بسته دیگری لازم نیست.

```
node tools/build-app.js --pages=dist --data=data
```

خروجی در پوشه `dist/` ساخته می‌شود؛ آن را با هر سرور ساده‌ای اجرا کنید (مثلاً `npx serve dist`). با هر push به شاخه `main`، سایت به‌طور خودکار با GitHub Actions ساخته و منتشر می‌شود.

| پوشه | محتوا |
|---|---|
| `src/` | کد برنامه، فونت‌ها، آیکون‌ها و `catalog.json` (فهرست ترجمه‌ها و قاری‌ها) |
| `data/` | متن و صفحه‌بندی قرآن، ترجمه‌ها، زمان‌بندی تلاوت‌ها |
| `tools/build-app.js` | ساخت سایت |

صوت تلاوت‌ها در این مخزن نیست و مستقیماً از سایت‌های QuranicAudio و EveryAyah پخش می‌شود.

## منابع و مجوزها
- **متن قرآن و فونت عثمان طه:** مجمع ملک فهد برای چاپ قرآن کریم (KFGQPC Uthmanic Hafs، نسخه ۱۸)؛ صفحه‌بندی بر اساس داده‌های KFGQPC و quran.com
- **ترجمه‌ها:** [Tanzil.net](https://tanzil.net) — فولادوند (fa.fooladvand)، قرائی (en.qarai)، بسمیه (ms.basmeih؛ دو غلط تایپی در ۲۸:۸۶ و ۹۲:۱۱ با نسخه quran.com اصلاح شده است). طبق شرایط Tanzil، استفاده از ترجمه‌ها فقط غیرتجاری است.
- **تلاوت منشاوی و زمان‌بندی کلمه‌به‌کلمه:** [quran.com](https://quran.com) / [QuranicAudio](https://quranicaudio.com)
- **تلاوت پرهیزگار:** [EveryAyah.com](https://everyayah.com)
- **فونت‌های رابط:** [Vazirmatn](https://github.com/rastikerdar/vazirmatn) و [Lalezar](https://github.com/BornaIz/Lalezar) — مجوز SIL Open Font License 1.1

مجوز کد برنامه در فایل [LICENSE](LICENSE) آمده است و شامل متن قرآن، ترجمه‌ها، فونت‌ها و تلاوت‌ها نمی‌شود؛ هر کدام تابع شرایط منبع خود هستند.

</div>

---

## The Holy Quran — Uthman Taha Mushaf (English summary)

An installable, offline-capable web app (PWA) for reading the Quran with the exact 604-page Madinah Mushaf layout in the Uthman Taha script. Features: page-flip book view or fit-to-screen view, bookmarks and colored tags, diacritics-insensitive search, Persian / English / Malay translations, recitations by al-Minshawi (word-by-word highlighting) and Parhizgar, offline saving of recitations, dark mode, Persian and English interface.

**Online:** https://mojiry.github.io/quran/

**Build:** `node tools/build-app.js --pages=dist --data=data` (Node.js 18+, no dependencies). Pushing to `main` deploys via GitHub Actions.

**Sources:** Quran text and font — King Fahd Glorious Quran Printing Complex (KFGQPC); translations — Tanzil.net (non-commercial use); recitations and timings — quran.com / QuranicAudio, EveryAyah.com (streamed, not included); UI fonts — Vazirmatn, Lalezar (OFL 1.1).
