import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const QUESTIONS = [
{category:"سخت‌افزار",text:"کدام بخش رایانه دستورهای برنامه را اجرا می‌کند؟",options:["CPU","مانیتور","کیبورد","اسپیکر"],correct:0,explanation:"پردازنده مرکزی دستورها را واکشی، رمزگشایی و اجرا می‌کند و هماهنگی محاسبات را بر عهده دارد."},
{category:"سخت‌افزار",text:"کدام قطعه معمولاً داده‌ها را هنگام اجرای برنامه‌ها موقت نگه می‌دارد؟",options:["RAM","SSD","DVD","پاور"],correct:0,explanation:"حافظه اصلیِ فرّار فضای کاری سریع برای داده‌ها و دستورهای موردنیاز برنامه‌های در حال اجرا فراهم می‌کند."},
{category:"مادربرد و حافظه",text:"وظیفه اصلی مادربرد چیست؟",options:["اتصال و ارتباط قطعات","چاپ اسناد","نمایش تصویر","خنک‌کردن اتاق"],correct:0,explanation:"برد اصلی مسیرهای ارتباطی و جایگاه اتصال اجزای سخت‌افزاری را فراهم می‌کند."},
{category:"مادربرد و حافظه",text:"کدام ویژگی RAM را از حافظه ذخیره‌سازی دائمی متمایز می‌کند؟",options:["با قطع برق داده‌اش از بین می‌رود","فقط خواندنی است","داده را همیشه نگه می‌دارد","فقط برای تصویر است"],correct:0,explanation:"حافظه فرّار برای نگهداری موقت داده به انرژی نیاز دارد؛ ذخیره‌سازی دائمی برای حفظ داده به برق پیوسته وابسته نیست."},
{category:"مادربرد و حافظه",text:"SSD نسبت به HDD معمولاً چه مزیتی دارد؟",options:["سرعت دسترسی بیشتر","قطعات مکانیکی بیشتر","نیاز به نوار مغناطیسی","فقط ظرفیت کمتر"],correct:0,explanation:"حافظه حالت جامد از تراشه‌های فلش استفاده می‌کند و تأخیر دسترسی و قطعات متحرک کمتری دارد."},
{category:"مادربرد و حافظه",text:"BIOS یا UEFI در آغاز روشن‌شدن رایانه چه نقشی دارد؟",options:["آغازدهی سخت‌افزار و شروع فرایند بوت","ویرایش عکس","ارسال ایمیل","فشرده‌سازی فایل"],correct:0,explanation:"Firmware مادربرد سخت‌افزارهای پایه را آماده می‌کند و کنترل را به بارگذار سیستم‌عامل می‌سپارد."},
{category:"مادربرد و حافظه",text:"کدام مورد نمونه‌ای از حافظه غیرفرّار است؟",options:["SSD","Register","Cache","RAM"],correct:0,explanation:"حافظه غیرفرّار اطلاعات را بدون برق نیز حفظ می‌کند؛ این ویژگی برای نگهداری بلندمدت داده ضروری است."},
{category:"مادربرد و حافظه",text:"Cache پردازنده برای چه استفاده می‌شود؟",options:["کاهش زمان دسترسی به داده‌های پرتکرار","ذخیره دائمی فایل‌ها","تولید برق","اتصال چاپگر"],correct:0,explanation:"حافظه نهان، داده‌ها و دستورهای پرتکرار را نزدیک هسته پردازنده نگه می‌دارد تا تأخیر دسترسی کاهش یابد."},
{category:"درگاه و تجهیزات",text:"HDMI عمدتاً برای انتقال چه چیزی استفاده می‌شود؟",options:["صدا و تصویر دیجیتال","فقط برق","داده حسگر دما","سیگنال رادیویی Wi-Fi"],correct:0,explanation:"رابط چندرسانه‌ای دیجیتال می‌تواند تصویر و صدای دیجیتال را بین دستگاه‌های سازگار منتقل کند."},
{category:"درگاه و تجهیزات",text:"کدام وسیله ورودی محسوب می‌شود؟",options:["صفحه‌کلید","نمایشگر","بلندگو","پروژکتور"],correct:0,explanation:"دستگاه ورودی داده یا فرمان را به رایانه می‌رساند؛ دستگاه خروجی نتیجه پردازش را ارائه می‌کند."},
{category:"نرم‌افزارهای اداری",text:"در Word، قابلیت Styles بیشتر برای چیست؟",options:["یکپارچه‌سازی قالب‌بندی متن و عنوان‌ها","محاسبه میانگین","ساخت پایگاه داده","ویرایش ویدئو"],correct:0,explanation:"سبک‌ها قالب‌بندی ساختاریافته و یکدست ایجاد می‌کنند و ساخت فهرست مطالب و پیمایش سند را آسان‌تر می‌سازند."},
{category:"نرم‌افزارهای اداری",text:"در Excel، فرمول معمولاً با چه نمادی آغاز می‌شود؟",options:["=","#","@","&"],correct:0,explanation:"صفحه‌گسترده عبارت‌های محاسباتی را از ورودی‌های فرمول تشخیص می‌دهد و سپس نتیجه را محاسبه می‌کند."},
{category:"نرم‌افزارهای اداری",text:"کدام تابع Excel تعداد سلول‌های عددی را می‌شمارد؟",options:["COUNT","SUM","LEFT","TODAY"],correct:0,explanation:"توابع شمارشی می‌توانند تعداد سلول‌ها را بر اساس نوع محتوا یا شرط مشخص محاسبه کنند."},
{category:"نرم‌افزارهای اداری",text:"در PowerPoint، Slide Master چه کاربردی دارد؟",options:["مدیریت قالب مشترک اسلایدها","محاسبه داده‌ها","ساخت ایمیل","فشرده‌سازی فایل"],correct:0,explanation:"قالب مادر امکان اعمال یکپارچه چیدمان، قلم‌ها و عناصر تکرارشونده را در ارائه فراهم می‌کند."},
{category:"نرم‌افزارهای اداری",text:"پسوند رایج فایل اکسل جدید چیست؟",options:[".xlsx",".docx",".pptx",".mp3"],correct:0,explanation:"پسوند فایل نوع و قالب ذخیره‌سازی را مشخص می‌کند و به سیستم‌عامل در انتخاب برنامه مناسب کمک می‌کند."},
{category:"نرم‌افزارهای اداری",text:"در Excel، ارجاع مطلق سلول چگونه مشخص می‌شود؟",options:["با علامت $","با علامت %","با دو نقطه","با علامت !"],correct:0,explanation:"ارجاع مطلق هنگام کپی‌کردن فرمول، بخش مشخصی از آدرس سلول را ثابت نگه می‌دارد."},
{category:"اینترنت و شبکه",text:"DNS چه کاری انجام می‌دهد؟",options:["تبدیل نام دامنه به نشانی IP","افزایش ظرفیت RAM","رمزگذاری فایل Word","ساخت انیمیشن"],correct:0,explanation:"سامانه نام دامنه نام‌های قابل‌خواندن را به اطلاعات نشانی موردنیاز برای ارتباط شبکه‌ای تبدیل می‌کند."},
{category:"اینترنت و شبکه",text:"GitHub عمدتاً چه خدمتی ارائه می‌کند؟",options:["میزبانی مخزن کد و همکاری توسعه","ویرایش تصویر حرفه‌ای","مدیریت برق رایانه","ارائه اینترنت ماهواره‌ای"],correct:0,explanation:"میزبانی مخزن و ابزارهای همکاری، بررسی تغییرات و مدیریت پروژه نرم‌افزاری از کاربردهای اصلی این پلتفرم هستند."},
{category:"اینترنت و شبکه",text:"در شبکه، IP Address برای چه استفاده می‌شود؟",options:["شناسایی رابط در شبکه","تعیین اندازه نمایشگر","فشرده‌سازی صدا","کنترل دمای CPU"],correct:0,explanation:"نشانی شبکه‌ای به شناسایی مبدأ و مقصد بسته‌ها در ارتباطات مبتنی بر IP کمک می‌کند."},
{category:"اینترنت و شبکه",text:"HTTPS چه مزیت مهمی نسبت به HTTP دارد؟",options:["رمزنگاری ارتباط با TLS","افزایش اندازه صفحه","حذف نیاز به مرورگر","ذخیره دائمی رمز عبور"],correct:0,explanation:"TLS محرمانگی و یکپارچگی داده‌های در حال انتقال و احراز هویت سرور را فراهم می‌کند."},
{category:"هوش مصنوعی",text:"یادگیری ماشین زیرمجموعه کدام حوزه است؟",options:["هوش مصنوعی","شبکه برق","طراحی مکانیکی","حسابداری"],correct:0,explanation:"یادگیری ماشین روش‌هایی را بررسی می‌کند که سامانه از داده الگو می‌آموزد و عملکرد خود را بهبود می‌دهد."},
{category:"هوش مصنوعی",text:"در یادگیری نظارت‌شده، داده آموزشی معمولاً چه ویژگی دارد؟",options:["دارای برچسب یا پاسخ هدف است","همیشه بدون داده است","فقط تصویر متحرک است","هیچ نمونه‌ای ندارد"],correct:0,explanation:"در این رویکرد، مدل از نمونه‌هایی همراه با خروجی هدف برای یادگیری رابطه ورودی و خروجی استفاده می‌کند."},
{category:"هوش مصنوعی",text:"پردازش زبان طبیعی بیشتر با چه چیزی سروکار دارد؟",options:["تحلیل و تولید زبان انسانی","کنترل ولتاژ برق","ساخت قطعات مکانیکی","اندازه‌گیری فشار"],correct:0,explanation:"این حوزه روش‌های رایانشی برای فهم، تحلیل و تولید متن یا گفتار انسانی را توسعه می‌دهد."},
{category:"هوش مصنوعی",text:"بینایی ماشین به کدام نوع داده بیشتر می‌پردازد؟",options:["تصویر و ویدئو","فقط متن حقوقی","سیگنال برق شهر","فایل فشرده"],correct:0,explanation:"سامانه‌های بینایی ماشین از داده‌های تصویری برای استخراج ویژگی، تشخیص و درک صحنه استفاده می‌کنند."},
{category:"برنامه‌نویسی و امنیت",text:"متغیر در برنامه‌نویسی چیست؟",options:["نامی برای ارجاع به داده در حافظه","نوعی کابل","قطعه خنک‌کننده","پروتکل شبکه"],correct:0,explanation:"متغیر یک نام در برنامه است که به مقدار یا محل داده‌ای اشاره می‌کند و در محاسبات استفاده می‌شود."},
{category:"برنامه‌نویسی و امنیت",text:"هدف اصلی احراز هویت چیست؟",options:["بررسی هویت ادعاشده کاربر","افزایش وضوح تصویر","فشرده‌سازی داده","حذف نسخه پشتیبان"],correct:0,explanation:"احراز هویت بررسی می‌کند درخواست‌کننده واقعاً همان هویتی است که ادعا می‌کند."},
{category:"برنامه‌نویسی و امنیت",text:"کدام رفتار امنیتی مناسب‌تر است؟",options:["استفاده از رمز یکتای قوی و MFA","استفاده از یک رمز برای همه سایت‌ها","ارسال رمز در گروه عمومی","خاموش‌کردن به‌روزرسانی‌ها"],correct:0,explanation:"رمزهای منحصربه‌فرد و احراز هویت چندمرحله‌ای احتمال دسترسی غیرمجاز را کاهش می‌دهند."},
{category:"فناوری‌های نو",text:"IoT به چه مفهومی اشاره دارد؟",options:["اتصال اشیا و تجهیزات به شبکه","فقط طراحی وب‌سایت","ویرایش متن","نوعی حافظه رایانه"],correct:0,explanation:"اینترنت اشیا اتصال دستگاه‌های فیزیکی دارای حسگر یا عملگر را برای تبادل داده و خدمات ممکن می‌کند."},
{category:"فناوری‌های نو",text:"واقعیت افزوده (AR) چه می‌کند؟",options:["افزودن محتوای دیجیتال به نمای دنیای واقعی","جایگزینی کامل جهان واقعی","فقط فشرده‌سازی ویدئو","افزایش سرعت پردازنده"],correct:0,explanation:"AR عناصر دیجیتال را با محیط واقعی ترکیب می‌کند، درحالی‌که زمینه فیزیکی همچنان قابل مشاهده است."},
{category:"فناوری‌های نو",text:"واقعیت مجازی (VR) معمولاً چه تجربه‌ای ایجاد می‌کند؟",options:["محیط شبیه‌سازی‌شده فراگیر","فقط نمایش متن دوبعدی","اتصال چاپگر","ذخیره فایل ابری"],correct:0,explanation:"VR کاربر را در محیط دیجیتال شبیه‌سازی‌شده قرار می‌دهد و معمولاً از نمایشگر هدست و ردیابی حرکت بهره می‌برد."},
{category:"فناوری‌های نو",text:"دوقلوی دیجیتال چیست؟",options:["مدل دیجیتال متصل به داده‌های نمونه واقعی","نسخه کاغذی نقشه","فقط یک تصویر سه‌بعدی ثابت","نوعی کابل شبکه"],correct:0,explanation:"دوقلوی دیجیتال با داده‌های سامانه واقعی به‌روزرسانی می‌شود تا وضعیت، رفتار یا سناریوهای آن تحلیل شوند."},
{category:"رباتیک و بازی‌سازی",text:"حسگر در ربات چه وظیفه‌ای دارد؟",options:["دریافت اطلاعات از محیط","تولید محتوای صوتی به‌تنهایی","نمایش جدول","ذخیره دائمی برنامه"],correct:0,explanation:"حسگر کمیت‌های محیطی یا وضعیت ربات را اندازه‌گیری می‌کند و داده را برای کنترل و تصمیم‌گیری فراهم می‌سازد."},
{category:"رباتیک و بازی‌سازی",text:"موتور یا عملگر در ربات چه نقشی دارد؟",options:["ایجاد حرکت یا اثر فیزیکی","تشخیص نام دامنه","ذخیره تصویر","فشرده‌سازی داده"],correct:0,explanation:"عملگر فرمان کنترلی را به حرکت، نیرو یا اثر فیزیکی قابل‌اندازه‌گیری تبدیل می‌کند."},
{category:"رباتیک و بازی‌سازی",text:"در بازی‌سازی، موتور بازی (Game Engine) چه کمکی می‌کند؟",options:["فراهم‌کردن ابزارهای ساخت و اجرای بازی","افزایش ظرفیت اینترنت","ساخت قطعات سخت‌افزاری","مدیریت حساب بانکی"],correct:0,explanation:"موتور بازی مجموعه‌ای از ابزارها و زیرسامانه‌ها برای رندر، فیزیک، صدا، ورودی و منطق بازی فراهم می‌کند."}
];

const cors = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
const json = (body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const shuffle = <T,>(a:T[]) => { const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b; };

Deno.serve(async req=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if(req.method!=="POST") return json({ok:false,error:"Method not allowed"},405);
  const url=Deno.env.get("SUPABASE_URL")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin=createClient(url,service);
  let body:any; try{body=await req.json();}catch{return json({ok:false,error:"درخواست نامعتبر است."},400);}
  if(body.action==="leaderboard"){
    const {data,error}=await admin.from("atlas_attempts").select("user_id,display_name,github_username,score,started_at").not("submitted_at","is",null);
    if(error)return json({ok:false,error:"دریافت جدول امتیازات ناموفق بود."},500);
    const map=new Map<string,any>();
    for(const r of data||[]){const x=map.get(r.user_id)||{display_name:r.display_name,github_username:r.github_username,best_score:-1,attempt_count:0,last_started_at:r.started_at};x.attempt_count++;x.best_score=Math.max(x.best_score,r.score??0);if(r.started_at>x.last_started_at)x.last_started_at=r.started_at;map.set(r.user_id,x);}
    const rows=[...map.values()].sort((x,y)=>y.best_score-x.best_score||x.display_name.localeCompare(y.display_name)).slice(0,100);
    return json({ok:true,rows});
  }
  const auth=req.headers.get("Authorization")||"";
  const token=auth.replace(/^Bearer\\s+/i,"");
  const {data:{user},error:ue}=await admin.auth.getUser(token);
  if(ue||!user) return json({ok:false,error:"ابتدا با حساب GitHub وارد شوید."},401);
  const provider=user.app_metadata?.provider;
  if(provider!=="github") return json({ok:false,error:"ورود فقط با GitHub مجاز است."},403);
  const meta=user.user_metadata||{};
  const username=String(meta.user_name||meta.preferred_username||"").slice(0,39);
  const display=String(meta.full_name||meta.name||username||"GitHub student").slice(0,80);
  if(!username) return json({ok:false,error:"شناسه GitHub دریافت نشد."},400);
  if(body.action==="start"){
    const qids=shuffle(QUESTIONS.map((_,i)=>i));
    const key:number[]=[];
    const safe=qids.map(id=>{const q=QUESTIONS[id];const order=shuffle([0,1,2,3]);key.push(order.indexOf(q.correct));return {category:q.category,text:q.text,options:order.map(i=>q.options[i])};});
    const started=new Date(), expires=new Date(started.getTime()+20*60*1000);
    const {data,error}=await admin.from("atlas_attempts").insert({user_id:user.id,github_username:username,display_name:display,started_at:started.toISOString(),expires_at:expires.toISOString(),question_ids:qids,answer_key:key}).select("id").single();
    if(error)return json({ok:false,error:"ثبت شروع آزمون انجام نشد."},500);
    return json({ok:true,attempt_id:data.id,questions:safe,remaining_seconds:1200});
  }
  if(body.action==="submit"){
    if(typeof body.attempt_id!=="string"||!Array.isArray(body.answers)||body.answers.length!==QUESTIONS.length)return json({ok:false,error:"پاسخ‌های ارسالی معتبر نیستند."},400);
    const {data:a,error}=await admin.from("atlas_attempts").select("*").eq("id",body.attempt_id).eq("user_id",user.id).single();
    if(error||!a)return json({ok:false,error:"تلاش پیدا نشد."},404);
    if(a.submitted_at)return json({ok:false,error:"این تلاش قبلاً ثبت شده است."},409);
    const now=Date.now(), started=new Date(a.started_at).getTime(), expires=new Date(a.expires_at).getTime();
    if(now<started-30000)return json({ok:false,error:"زمان شروع نامعتبر است."},400);
    if(now>expires+60000)return json({ok:false,error:"مهلت این تلاش به پایان رسیده است."},410);
    const answers=body.answers.map((x:number)=>Number.isInteger(x)&&x>=0&&x<4?x:-1);
    const score=answers.reduce((n,x,i)=>n+(x===a.answer_key[i]?1:0),0);
    const duration=Math.min(1200,Math.max(0,Math.floor((now-started)/1000)));
    const {error:up}=await admin.from("atlas_attempts").update({submitted_at:new Date().toISOString(),answers,score,duration_seconds:duration}).eq("id",a.id).is("submitted_at",null);
    if(up)return json({ok:false,error:"ذخیره نتیجه ناموفق بود."},500);
    const feedback=(a.question_ids as number[]).map((qid:number,i:number)=>({i,correct:answers[i]===a.answer_key[i],topic:QUESTIONS[qid].category,explanation:QUESTIONS[qid].explanation})).filter(x=>!x.correct);
    return json({ok:true,score,total:QUESTIONS.length,percentage:Math.round(score/QUESTIONS.length*100),duration_seconds:duration,feedback});
  }
  return json({ok:false,error:"عملیات ناشناخته است."},400);
});
