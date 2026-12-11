<p align="center"><img src="src/icons/icon-512.png" alt="مصحف" width="140"></p>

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

# The Holy Quran — Uthman Taha Mushaf

An installable web app (PWA) for reading the Holy Quran, with the exact page layout of the Madinah Mushaf (Uthman Taha script), translations and recitations. After it is opened once, it also works without internet.

**Online:** https://mojiry.github.io/quran/

## Features
- Complete text and the 604-page layout of the Madinah Mushaf in the Uthman Taha font
- Book view with page flipping, or a view that fits the phone screen
- Go to any page, surah or juz; a "read up to here" bookmark
- Tag ayahs and pages (like the page flags on a paper mushaf)
- Search that ignores diacritics, with automatic handling of the Persian letters «ک/ی» and a list of similar matches; search in translations
- Persian (Fooladvand), English (Qarai) and Malay (Basmeih) translations, beside the text or under each ayah
- Recitation by al-Minshawi (Murattal) with word-by-word highlighting, and by Parhizgar with ayah-by-ayah highlighting; repeat ayah, continue to the next surah automatically
- Save the audio of any surah to listen without internet
- Marks for the obligatory prostrations (sajda)
- Night mode, Persian and English interface, backup of bookmarks and tags

## Install on a phone
- **Android (Chrome):** open the online version and choose "Install app" or "Add to Home screen" from the ⋮ menu.
- **iPhone (Safari):** open the online version, tap the Share button and choose "Add to Home Screen".

## Build from source
Requires Node.js (version 18 or later); no other packages are needed.

```
node tools/build-app.js --pages=dist --data=data
```

The output is written to the `dist/` folder; serve it with any simple web server (for example `npx serve dist`). On every push to the `main` branch, GitHub Actions builds and publishes the site automatically.

| Folder | Contents |
|---|---|
| `src/` | App code, fonts, icons and `catalog.json` (list of translations and reciters) |
| `data/` | Quran text and page layout, translations, recitation timings |
| `tools/build-app.js` | Builds the site |

The recitation audio is not in this repository; it is streamed directly from QuranicAudio and EveryAyah.

## Sources and licenses
- **Quran text and Uthman Taha font:** King Fahd Glorious Quran Printing Complex (KFGQPC Uthmanic Hafs, version 18); page layout based on KFGQPC and quran.com data
- **Translations:** [Tanzil.net](https://tanzil.net) — Fooladvand (fa.fooladvand), Qarai (en.qarai), Basmeih (ms.basmeih; two typos at 28:86 and 92:11 corrected from the quran.com version). Under Tanzil's terms, the translations are for non-commercial use only.
- **Al-Minshawi recitation and word-by-word timings:** [quran.com](https://quran.com) / [QuranicAudio](https://quranicaudio.com)
- **Parhizgar recitation:** [EveryAyah.com](https://everyayah.com)
- **Interface fonts:** [Vazirmatn](https://github.com/rastikerdar/vazirmatn) and [Lalezar](https://github.com/BornaIz/Lalezar) — SIL Open Font License 1.1

The license of the app code is in [LICENSE](LICENSE); it does not cover the Quran text, translations, fonts or recitations, each of which follows the terms of its own source.
