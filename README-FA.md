# راه‌اندازی (Cloudflare Pages + D1)
1. `npx wrangler login`
2. `npx wrangler d1 create asreno-event` ← database_id را در wrangler.toml بگذارید
3. `npx wrangler d1 execute asreno-event --remote --file=schema.sql`
4. `npx wrangler pages deploy`
5. `npx wrangler pages secret put ADMIN_PASSWORD` (کاربر اصلی: admin با همین رمز)
## صفحه‌ها
- `/` ثبت‌نام · `/admin.html` پنل · `/play.html` بازی (شرکت‌کننده‌ها) · `/screen.html` نمایش روی پروژکتور
## نقش‌ها
مدیر کل: همه‌چیز · ثبت‌نام و ورود: لیست و ثبت ورود · مدیر کوییز: فقط کوییز
