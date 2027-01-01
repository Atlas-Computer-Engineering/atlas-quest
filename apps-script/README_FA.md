# Atlas Quest — Google Apps Script

این پوشه، نسخه منبع معماری فعال Atlas Quest بر پایه Google Apps Script و Google Sheets است. فایل‌های قدیمی Supabase در ریشه و پوشه `supabase/` صرفاً برای حفظ تاریخچه توسعه نگهداری شده‌اند.

## فایل‌های پروژه
- `Code.gs`: منطق سمت سرور، بانک ۳۴ سؤال، زمان ۲۰ دقیقه، ذخیره و بازیابی پاسخ‌ها، تصحیح و جدول رتبه‌بندی.
- `Index.html`: رابط فارسی راست‌به‌چپ با Pixel Art، Retro Gaming UI، تزئینات ایرانی، ساعت آنالوگ و شمارش معکوس، XP، مراحل و نشان‌ها.
- `appsscript.json`: تنظیمات V8، منطقه زمانی و حداقل scope صریح برای Google Sheets.

## پیکربندی محرمانه
شناسه Google Sheets داخل کد قرار نگرفته است. در Apps Script → Project Settings → Script Properties یک property بسازید:

- Property: `SPREADSHEET_ID`
- Value: شناسه فایل Google Sheets مربوط به Atlas Quest

این مقدار را در GitHub commit نکنید. همچنین `.clasp.json` و فایل اعتبارنامه `~/.clasprc.json` نباید وارد مخزن شوند.

## همگام‌سازی محلی با clasp
1. Node.js را نصب کنید.
2. در ترمینال اجرا کنید: `npm install -g @google/clasp`
3. با `clasp login` وارد حساب گوگل مالک پروژه شوید.
4. از این پوشه یک کپی از `.clasp.json.example` با نام `.clasp.json` بسازید و Script ID واقعی پروژه را در آن قرار دهید.
5. پیش از هر Push، از Apps Script یک نسخه پشتیبان یا نسخه آزمایشی داشته باشید.
6. برای ارسال کدهای این پوشه به پروژه Apps Script اجرا کنید: `clasp push`.

`clasp push` فقط فایل‌های منبع پروژه را همگام می‌کند؛ به‌خودی‌خود نسخه Deploy شده را منتشر یا به‌روزرسانی نمی‌کند. برای انتشار، باید جداگانه در Apps Script یک deployment را مدیریت کنید.

## نکته مهم درباره نسخه فعال فعلی
این کد برای نگهداری در GitHub آماده شده است، اما تا زمانی که property بالا تنظیم و `clasp push` انجام نشده باشد، نسخه فعال Google Apps Script تغییر نمی‌کند. پس از Push، ابتدا از `/dev` یا Test deployment آزمایش کنید و فقط پس از تأیید، deployment عمومی را به‌روزرسانی کنید.

## محدودیت‌ها و امنیت
- نام و GitHub username به‌تنهایی احراز هویت دانشجو نیستند.
- جدول رتبه‌بندی عمومی است و فقط نام، GitHub username، بهترین نمره و تعداد تلاش‌ها را نشان می‌دهد.
- پاسخ صحیح در زمان آزمون در داده ارسالی به مرورگر قرار نمی‌گیرد؛ بازخورد پس از ثبت پاسخ از سرور می‌آید.
- دسترسی `ANYONE` برای Web App به معنی عمومی‌بودن endpoint است؛ کد باید فقط عملیات آزمون را ارائه کند. شناسه Sheet به‌تنهایی مجوز دسترسی به Sheet نمی‌دهد.
- سهمیه و هم‌زمانی Apps Script برای کلاس حدود ۵۰ نفر باید در تست واقعی بررسی شود.
- `appsscript.json` scope مربوط به Google Sheets را صریح کرده است؛ پس از تغییر manifest ممکن است Google مجوز جدید بخواهد.
