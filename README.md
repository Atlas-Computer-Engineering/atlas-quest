# Atlas Quest — Computer Engineering Challenge

سامانه آزمون آنلاین بازی‌محور با GitHub Login، GitHub Pages و Supabase.

## چه چیزی آماده است؟
- صفحه فارسی و رابط واکنش‌گرا
- ورود با GitHub OAuth
- ۳۴ سؤال در ۹ حوزه
- تصادفی‌سازی ترتیب سؤال‌ها و گزینه‌ها در سرور
- محدودیت ۲۰ دقیقه‌ای با زمان شروع ثبت‌شده در سرور
- ثبت همه تلاش‌ها و نمایش بهترین نمره/تعداد تلاش در جدول عمومی
- تصحیح پاسخ‌ها در Edge Function؛ کلید پاسخ به مرورگر فرستاده نمی‌شود
- توضیح مفهومی سؤال‌های غلط بدون افشای گزینه صحیح

## راه‌اندازی یک‌باره (نیازمند مالکیت حساب GitHub و Supabase)
این بسته را نمی‌توان صرفاً با کپی فایل‌ها در GitHub Pages به‌صورت امن فعال کرد؛ باید OAuth و پایگاه داده یک‌بار پیکربندی شوند.

### 1) ساخت Supabase
1. در https://supabase.com یک پروژه بسازید.
2. از Project Settings → API کپی کنید: Project URL و anon/public key.
3. در `config.js` مقدارهای `SUPABASE_URL` و `SUPABASE_ANON_KEY` را وارد کنید. فقط anon key مجاز است؛ service_role را هرگز در فایل‌های سایت قرار ندهید.
4. در SQL Editor محتوای `supabase/schema.sql` را اجرا کنید.

### 2) فعال‌کردن GitHub Login
1. در GitHub Settings → Developer settings → OAuth Apps → New OAuth App یک OAuth App بسازید.
2. Homepage URL را برابر دامنه GitHub Pages خود بگذارید، مثلاً `https://USERNAME.github.io/REPOSITORY/`.
3. Authorization callback URL را از Supabase → Authentication → Providers → GitHub بردارید (معمولاً `https://PROJECT_REF.supabase.co/auth/v1/callback`) و در OAuth App ثبت کنید.
4. Client ID و Client Secret برنامه GitHub را در Supabase → Authentication → Providers → GitHub وارد و Provider را فعال کنید.
5. در Supabase → Authentication → URL Configuration، Site URL و Redirect URLs را روی آدرس دقیق GitHub Pages تنظیم کنید.

### 3) انتشار Edge Function
با Supabase CLI:
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy quiz
```
یا از محیط توسعه‌ای که Supabase CLI دارد، پوشه `supabase/functions/quiz` را deploy کنید.
تابع از `SUPABASE_URL` و `SUPABASE_SERVICE_ROLE_KEY` داخلی Supabase استفاده می‌کند؛ این کلید را در frontend قرار ندهید.

### 4) انتشار در GitHub Pages
1. فایل‌های `index.html`, `style.css`, `app.js`, `config.js` و پوشه `supabase` را در ریشه مخزن قرار دهید.
2. در Settings → Pages، Deploy from a branch را انتخاب کنید؛ branch اصلی و `/ (root)`.
3. آدرس سایت را باز کنید و ورود GitHub را آزمایش کنید.

## نکات امنیتی و محدودیت‌ها
- حساب GitHub شناسه ورود است، اما عضویت در کلاس را اثبات نمی‌کند. برای محدودکردن آزمون به کلاس، بعداً کد دعوت/فهرست مجاز باید سمت سرور افزوده شود.
- جدول عمومی فقط نام نمایشی، GitHub username، بهترین نمره، تعداد تلاش و آخرین زمان شروع را نشان می‌دهد.
- برای نسخه عملیاتی مهم، محدودسازی نرخ درخواست و آزمون بار/امنیت توصیه می‌شود. این پیاده‌سازی نمونه قابل‌راه‌اندازی است، نه ممیزی امنیتی مستقل.
- زمان انقضای attempt در دیتابیس ذخیره می‌شود و ارسال پس از مهلت با یک بازه کوتاه ۶۰ ثانیه‌ای برای تأخیر شبکه رد می‌شود.
- نام و username از metadata حساب GitHub خوانده می‌شوند. کاربر ممکن است نام نمایشی GitHub خود را تغییر دهد.
- ایمیل دانشجو در جدول عمومی نمایش داده نمی‌شود و در این بسته ایمیل اجباری نیست.

## مالکیت
طراحی و توسعه مخصوص دانشجویان مهندسی کامپیوتر توسط استاد علی فرشباف خلیلی  
اثری از شرکت و شتاب‌دهنده فرا بُعد گستران اطلس
