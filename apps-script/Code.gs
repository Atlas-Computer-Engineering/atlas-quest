/** Atlas Quest - Safe unified Apps Script backend
 * Instructor/Developer: استاد علی فرشباف خلیلی
 * Atlas FBG | Existing rows are never cleared or rewritten.
 */
const SPREADSHEET_ID_PROPERTY = 'SPREADSHEET_ID';
const EXAM_DURATION_MINUTES = 20;
const TOTAL_QUESTIONS = 34;
const ATTEMPT_HEADERS = ['attempt_id','student_name','github_username','started_at','expires_at','submitted_at','score','total_questions','status','question_order_json','answer_key_json','answers_json'];
const RESPONSE_HEADERS = ['response_id','attempt_id','question_id','selected_option','is_correct','answered_at'];

function getDb(){
  var id = PropertiesService.getScriptProperties().getProperty(SPREADSHEET_ID_PROPERTY);
  if (!id) throw new Error('خاصیت SPREADSHEET_ID در Script Properties تنظیم نشده است.');
  return SpreadsheetApp.openById(id);
}
function doGet(){ return HtmlService.createHtmlOutputFromFile('Index').setTitle('Atlas Quest | مأموریت اطلس').addMetaTag('viewport','width=device-width, initial-scale=1'); }
function testAtlasConnection(){ var db=getDb(); Logger.log('Connected: '+db.getName()); return db.getName(); }
function ensureSheet_(name, headers){
  var db=getDb(), sh=db.getSheetByName(name);
  if(!sh) sh=db.insertSheet(name);
  if(sh.getLastRow()===0){ sh.getRange(1,1,1,headers.length).setValues([headers]); return sh; }
  var existing=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),headers.length)).getDisplayValues()[0];
  // Add missing expected headers only in empty columns; never overwrite existing labels/data.
  headers.forEach(function(h,i){ if(!existing[i]) sh.getRange(1,i+1).setValue(h); });
  return sh;
}
function initializeAtlasQuest(){
  ensureSheet_('Attempts',ATTEMPT_HEADERS);
  ensureSheet_('Responses',RESPONSE_HEADERS);
  // The remaining existing sheets are intentionally left untouched.
  var db=getDb();
  ['Students','Leaderboard','Questions','Settings'].forEach(function(n){ if(!db.getSheetByName(n)) db.insertSheet(n); });
  return {ok:true,message:'ساختار پایه بررسی شد؛ هیچ ردیف موجودی پاک یا بازنویسی نشد.'};
}
function shuffle_(a){ var x=a.slice(); for(var i=x.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=x[i];x[i]=x[j];x[j]=t;} return x; }
function cleanName_(s){ return String(s||'').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,100); }
function cleanGithub_(s){ s=String(s||'').trim().replace(/^@/,''); if(s && !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(s)) throw new Error('نام کاربری GitHub معتبر نیست.'); return s; }
function findAttempt_(sh,id){ var n=sh.getLastRow(); if(n<2) return null; var vals=sh.getRange(2,1,n-1,12).getValues(); for(var i=0;i<vals.length;i++) if(String(vals[i][0])===String(id)) return {row:i+2,data:vals[i]}; return null; }
function parseDate_(v){ var d=(v instanceof Date)?v:new Date(v); return isNaN(d.getTime())?null:d; }
function assertActive_(rec){ if(!rec) throw new Error('تلاش پیدا نشد.'); var d=rec.data; if(String(d[8])!=='in_progress') throw new Error('این تلاش دیگر فعال نیست.'); var expiry=parseDate_(d[4]); if(!expiry) throw new Error('زمان انقضای تلاش معتبر نیست.'); if(Date.now()>expiry.getTime()) throw new Error('مهلت ۲۰ دقیقه‌ای آزمون پایان یافته است.'); }
function startQuiz(fullName,githubUsername){
  fullName=cleanName_(fullName); if(!fullName) throw new Error('نام و نام خانوادگی الزامی است.'); githubUsername=cleanGithub_(githubUsername);
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  try{
    var sh=ensureSheet_('Attempts',ATTEMPT_HEADERS); var qs=getMasterQuestions();
    if(qs.length!==TOTAL_QUESTIONS) throw new Error('تعداد سؤالات بانک معتبر نیست.');
    var ordered=shuffle_(qs), client=[], key={};
    ordered.forEach(function(q,i){ var idx=shuffle_([0,1,2,3]); var opts=idx.map(function(k){return q.options[k];}); client.push({num:i+1,id:q.id,category:q.category,text:q.text,options:opts}); key[String(q.id)]={correctIndex:idx.indexOf(q.correct),explanation:q.explanation}; });
    var now=new Date(), exp=new Date(now.getTime()+EXAM_DURATION_MINUTES*60000), id=Utilities.getUuid();
    sh.appendRow([id,fullName,githubUsername,now.toISOString(),exp.toISOString(),'','',TOTAL_QUESTIONS,'in_progress',JSON.stringify(client),JSON.stringify(key),'{}']);
    return {success:true,attempt_id:id,questions:client,remaining_seconds:EXAM_DURATION_MINUTES*60,expires_at:exp.toISOString(),total_questions:TOTAL_QUESTIONS};
  } finally { lock.releaseLock(); }
}
function saveQuizProgress(attemptId,answers){
  var lock=LockService.getScriptLock(); lock.waitLock(15000);
  try{
    var sh=ensureSheet_('Attempts',ATTEMPT_HEADERS), rec=findAttempt_(sh,attemptId); assertActive_(rec);
    var qs=JSON.parse(rec.data[9]), clean={};
    qs.forEach(function(q){ var v=answers && answers[q.id]; if(v!==undefined && v!==null){v=Number(v); if(Number.isInteger(v)&&v>=0&&v<4) clean[q.id]=v;} });
    sh.getRange(rec.row,12).setValue(JSON.stringify(clean));
    upsertResponses_(attemptId,clean,qs);
    var key=JSON.parse(rec.data[10]), feedback={};
    qs.forEach(function(q){
      if(clean[q.id]===undefined) return;
      var item=key[String(q.id)], ok=Number(clean[q.id])===Number(item.correctIndex);
      feedback[String(q.id)]={isCorrect:ok,correctChoice:Number(item.correctIndex),explanation:item.explanation,xp:ok?100:0};
    });
    return {success:true,saved_count:Object.keys(clean).length,feedback:feedback};
  } finally { lock.releaseLock(); }
}
function upsertResponses_(attemptId,answers,questions){
  var sh=ensureSheet_('Responses',RESPONSE_HEADERS), last=sh.getLastRow(), rows=last>1?sh.getRange(2,1,last-1,6).getValues():[], map={};
  rows.forEach(function(r,i){if(String(r[1])===String(attemptId)) map[String(r[2])]=i+2;});
  var now=new Date().toISOString();
  questions.forEach(function(q){ if(answers[q.id]===undefined) return; var row=[Utilities.getUuid(),attemptId,'Q'+String(q.id).padStart(2,'0'),answers[q.id],'',now]; if(map[String(row[2])]) sh.getRange(map[String(row[2])],1,1,6).setValues([row]); else sh.appendRow(row); });
}
function resumeQuiz(attemptId){
  var sh=ensureSheet_('Attempts',ATTEMPT_HEADERS), rec=findAttempt_(sh,attemptId); if(!rec) throw new Error('تلاش بازیابی نشد.');
  if(String(rec.data[8])==='completed') return {completed:true,result:buildResult_(rec.data)};
  assertActive_(rec); var expiry=parseDate_(rec.data[4]);
  return {success:true,attempt_id:attemptId,questions:JSON.parse(rec.data[9]),answers:JSON.parse(rec.data[11]||'{}'),remaining_seconds:Math.max(0,Math.ceil((expiry.getTime()-Date.now())/1000))};
}
function submitQuiz(attemptId,answers){
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  try{
    var sh=ensureSheet_('Attempts',ATTEMPT_HEADERS), rec=findAttempt_(sh,attemptId); if(!rec) throw new Error('تلاش پیدا نشد.');
    if(String(rec.data[8])==='completed') return buildResult_(rec.data);
    var expiry=parseDate_(rec.data[4]); if(!expiry) throw new Error('زمان انقضا نامعتبر است.');
    var now=new Date(); if(now.getTime()>expiry.getTime()) { answers=JSON.parse(rec.data[11]||'{}'); }
    else { var merged=JSON.parse(rec.data[11]||'{}'); Object.keys(answers||{}).forEach(function(k){merged[k]=answers[k];}); answers=merged; }
    var questions=JSON.parse(rec.data[9]), key=JSON.parse(rec.data[10]), clean={}, correct=0, review=[];
    questions.forEach(function(q){ var v=answers && answers[q.id]; if(v!==undefined && v!==null){v=Number(v);if(!Number.isInteger(v)||v<0||v>3)v=null;} else v=null; if(v!==null)clean[q.id]=v; var ok=v!==null && v===Number(key[q.id].correctIndex); if(ok)correct++; review.push({num:q.num,category:q.category,text:q.text,options:q.options,userChoice:v,correctChoice:Number(key[q.id].correctIndex),isCorrect:ok,explanation:key[q.id].explanation}); });
    var start=parseDate_(rec.data[3])||now, duration=Math.max(0,Math.min(EXAM_DURATION_MINUTES*60,Math.floor((now-start)/1000)));
    var xp=correct*100, speedBonus=(correct>=20&&duration<900)?Math.round(((900-duration)/900)*200):0; xp+=speedBonus;
    sh.getRange(rec.row,6,1,4).setValues([[now.toISOString(),correct,TOTAL_QUESTIONS,'completed']]);
    sh.getRange(rec.row,12).setValue(JSON.stringify(clean)); upsertResponses_(attemptId,clean,questions);
    return {success:true,score:correct,total:TOTAL_QUESTIONS,percentage:Math.round(correct/TOTAL_QUESTIONS*100),duration_seconds:duration,xp_earned:xp,badges:makeBadges_(correct,speedBonus),review:review};
  } finally { lock.releaseLock(); }
}
function makeBadges_(score,speed){var b=[];if(score===TOTAL_QUESTIONS)b.push({title:'آرشیتکت افسانه‌ای',icon:'👑',desc:'پاسخ صحیح به تمام پرسش‌ها'});if(score>=28)b.push({title:'نخبه کارگاه',icon:'💎',desc:'تسلط بالا بر مباحث'});if(speed>50)b.push({title:'شوالیه شتاب',icon:'⚡',desc:'پایان سریع و دقیق'});if(!b.length&&score>=17)b.push({title:'کاوشگر سیستم',icon:'🛡️',desc:'کسب حد نصاب قبولی'});return b;}
function buildResult_(d){var qs=JSON.parse(d[9]),key=JSON.parse(d[10]),ans=JSON.parse(d[11]||'{}'),score=Number(d[6])||0,review=qs.map(function(q){var v=ans[q.id]===undefined?null:Number(ans[q.id]),ok=v!==null&&v===Number(key[q.id].correctIndex);return {num:q.num,category:q.category,text:q.text,options:q.options,userChoice:v,correctChoice:Number(key[q.id].correctIndex),isCorrect:ok,explanation:key[q.id].explanation};});return {success:true,score:score,total:TOTAL_QUESTIONS,percentage:Math.round(score/TOTAL_QUESTIONS*100),duration_seconds:Math.max(0,Math.floor((parseDate_(d[5])-parseDate_(d[3]))/1000)),xp_earned:score*100,badges:makeBadges_(score,0),review:review};}
function getLeaderboard(){
  var sh=ensureSheet_('Attempts',ATTEMPT_HEADERS),n=sh.getLastRow();if(n<2)return [];
  var data=sh.getRange(2,1,n-1,12).getValues(),by={};
  data.forEach(function(r){if(String(r[8])!=='completed'||r[6]===''||!r[1]||!parseDate_(r[3])||!parseDate_(r[4]))return;try{var qv=JSON.parse(r[9]),kv=JSON.parse(r[10]);if(!Array.isArray(qv)||qv.length!==TOTAL_QUESTIONS||!kv||typeof kv!=='object')return;}catch(e){return;}var name=String(r[1]).trim(),gh=String(r[2]||'').trim(),key=gh?'gh:'+gh.toLowerCase():'name:'+name.toLowerCase();if(!by[key])by[key]={student_name:name,github_username:gh,best_score:0,attempts_count:0,last_attempt:''};var x=by[key];x.attempts_count++;x.best_score=Math.max(x.best_score,Number(r[6])||0);var dt=parseDate_(r[5]);if(dt&&(!x._last||dt>x._last)){x._last=dt;x.last_attempt=dt.toISOString();}});
  return Object.keys(by).map(function(k){return by[k];}).sort(function(a,b){return b.best_score-a.best_score||b.attempts_count-a.attempts_count;}).map(function(x,i){delete x._last;x.rank=i+1;return x;});
}
function getAttemptStatus(attemptId){var sh=ensureSheet_('Attempts',ATTEMPT_HEADERS),r=findAttempt_(sh,attemptId);if(!r)return {found:false};return {found:true,status:String(r.data[8]),expires_at:String(r.data[4]||'')};}

function getMasterQuestions() {
  return [
    { id: 1, category: "سخت‌افزار (Hardware)", text: "کدام قطعه به عنوان مغز کامپیوتر شناخته می‌شود و پردازش اصلی محاسبات را بر عهده دارد؟", options: ["CPU (پردازنده مرکزی)", "RAM (حافظه موقت)", "Power Supply (منبع تغذیه)", "GPU (کارت گرافیک)"], correct: 0, explanation: "پردازنده (Central Processing Unit) تفسیر و اجرای دستورالعمل‌ها را در معماری فون نویمان بر عهده دارد." },
    { id: 2, category: "سخت‌افزار (Hardware)", text: "تفاوت بنیادین حافظه RAM با حافظه‌های جانبی (SSD/HDD) در چیست؟", options: ["فرار بودن داده‌ها (Volatile) با قطع برق", "سرعت دسترسی پایین‌تر", "ظرفیت بسیار بالاتر برای ذخیره‌سازی ابری", "پردازشگر بودن به جای ذخیره‌ساز"], correct: 0, explanation: "حافظه RAM فرار (Volatile) است؛ با قطع تغذیه الکتریکی اطلاعات جدول‌های آن تخلیه می‌شود." },
    { id: 3, category: "مادربرد و خنک‌کننده", text: "وظیفه خمیر سیلیکون (Thermal Paste) میان هیت‌سینک و پردازنده چیست؟", options: ["پر کردن خلل و فرج میکروسکوپی و انتقال حداکثری حرارت", "عایق کردن پردازنده در برابر امواج مغناطیسی", "چسباندن دائمی پردازنده به سوکت", "تولید سرما از طریق واکنش شیمیایی"], correct: 0, explanation: "خمیر حرارتی منافذ میکروسکوپی هوا را که عایق ضعیف حرارت است پر کرده و هدایت گرمایی را تسریع می‌کند." },
    { id: 4, category: "مادربرد و BIOS", text: "تراشه مادربرد در بدو روشن شدن سیستم کدام فرآیند خودکار را برای وارسی سلامت سخت‌افزار اجرا می‌کند؟", options: ["POST (Power-On Self-Test)", "BIOS Flashing", "Overclocking Mode", "Dynamic Rendering"], correct: 0, explanation: "فرآیند POST بررسی می‌کند که آیا رم، پردازنده و کارت گرافیک سالم و آماده فعالیت هستند یا خیر." },
    { id: 5, category: "درگاه‌ها و ارتباطات", text: "درگاه HDMI قادر به ارسال همزمان کدام نوع سیگنال‌ها در ساختار کابل است؟", options: ["سیگنال‌های صوت و تصویر دیجیتال غیرفشرده", "تنها سیگنال ویدیویی آنالوگ", "داده‌های متنی شبکه و فرکانس رادیویی", "جریان برق متناوب پرتوان"], correct: 0, explanation: "کابل High-Definition Multimedia Interface صدا و تصویر دیجیتال را به طور همزمان بدون افت فشرده‌سازی انتقال می‌دهد." },
    { id: 6, category: "درگاه‌ها و ارتباطات", text: "مزیت کانکتور برگشت‌پذیر USB Type-C علاوه بر راحتی اتصال چیست؟", options: ["پشتیبانی از فناوری Power Delivery (توان بالا) و پهنای باند زیاد", "عدم نیاز به سیم محافظ و نویزگیر", "سازگاری مستقیم با کابل‌های موازی قدیمی", "تولید صدای آنالوگ استریو"], correct: 0, explanation: "درگاه Type-C تا ۱۰۰ وات توان شارژ (USB-PD) و خروجی نمایش تصویر همزمان را مهیا می‌کند." },
    { id: 7, category: "نرم‌افزارهای کاربردی (Office)", text: "شروع فرمول‌نویسی در نرم‌افزار مایکروسافت اکسل همواره نیازمند کدام نماد است؟", options: ["علامت مساوی (=)", "علامت درصد (%)", "علامت پوند (#)", "علامت سوال (؟)"], correct: 0, explanation: "موتور محاسباتی اکسل کاراکتر مساوی (=) را نشانگر ورود فرمول یا تابع تلقی می‌کند." },
    { id: 8, category: "نرم‌افزارهای کاربردی (Office)", text: "ابزار نقاش قالب‌بندی (Format Painter) در مجموعه آفیس چه عملکردی دارد؟", options: ["کپی کردن خصوصیات بصری یک بخش و اعمال به بخش دیگر", "ترسیم اشکال وکتور و هندسی", "چک کردن گرامر و غلط‌های املایی", "تبدیل فایل به فرمت اجرایی"], correct: 0, explanation: "این ابزار فرمت قلم، رنگ و سایز را از متن مبدأ کپی کرده و به متن مقصد تزریق می‌نماید." },
    { id: 9, category: "شبکه و وب (Networking)", text: "پروتکل DNS در شبکه جهانی چه مأموریتی را به پایان می‌رساند؟", options: ["ترجمه نام دامنه (Domain Name) به آدرس عددی IP", "تأمین امنیت فیزیکی زیرساخت", "تخصیص رمز عبور به کاربر", "اندازه‌گیری پینگ شبکه داخلی"], correct: 0, explanation: "سرویس Domain Name System آدرس‌های متنی (مانند google.com) را به IPهای عددی قابل مسیریابی تبدیل می‌کند." },
    { id: 10, category: "امنیت داده‌ها (Cybersecurity)", text: "حرف «S» در انتهای پروتکل HTTPS نمایانگر کدام سازوکار امنیتی است؟", options: ["رمزنگاری با لایه امنیتی SSL/TLS (Secure)", "سرعت دوبرابر تبادل پاکت‌ها (Speed)", "اشتراک داده روی فضای ابری (Share)", "سیستم اختصاصی مایکروسافت (System)"], correct: 0, explanation: "این پروتکل ترافیک اینترنت را با گواهی SSL/TLS رمزنگاری کرده و مانع شنود یا دستکاری داده‌ها (MITM) می‌شود." },
    { id: 11, category: "هوش مصنوعی (AI)", text: "زیربنای اصلی مدل‌های زبانی بزرگ مدرن (LLM) کدام معماری شبکه عصبی است؟", options: ["Transformer (ترنسفورمر با مکانیزم توجه)", "Perceptron تک‌لایه", "درخت تصمیم‌گیری خطی", "شبکه‌های عصبی هاپفیلد"], correct: 0, explanation: "معماری ترنسفورمر به لطف مکانیزم Attention توانست مدل‌های زبانی مولد پیشرفته را ممکن سازد." },
    { id: 12, category: "هوش مصنوعی (AI)", text: "در مدل‌های یادگیری بانظارت (Supervised Learning)، دیتاست به چه صورتی آماده می‌شود؟", options: ["دارای جفت‌های ورودی همراه با برچسب هدف (Labeled)", "داده‌های خام و کاملاً دسته‌بندی‌نشده", "فایل‌های متنی بدون هیچ خروجی معین", "داده‌های متقارن تصادفی"], correct: 0, explanation: "در روش نظارت‌شده، مدل بر اساس داده‌های دارای پاسخ قطعی (Labels) رابطه وزن‌ها را پیدا می‌کند." },
    { id: 13, category: "امنیت داده‌ها (Cybersecurity)", text: "روش نفوذ «فیشینگ» (Phishing) معمولاً از چه طریقی اطلاعات کاربر را سرقت می‌کند؟", options: ["جعل صفحات ورود و ارسال پیوندهای فریبنده به کاربر", "نفوذ با بدافزار از طریق پورت USB", "افزایش ولتاژ مادربورد و سوختن سیستم", "شنود امواج رادیویی مانیتور"], correct: 0, explanation: "فیشینگ از تکنیک‌های مهندسی اجتماعی است که با جعل قالب سایت‌های رسمی، رمز ورود قربانی را می‌رباید." },
    { id: 14, category: "کنترل نسخه (Version Control)", text: "در گیت، دستور `git commit` چه اقدامی در مخزن محلی ثبت می‌کند؟", options: ["ذخیره دائم تغییرات مرحله‌بندی‌شده همراه با شناسه هش و پیام", "ارسال بی‌درنگ کدها به گیت‌هاب عمومی", "بازگرداندن پروژه به حالت روز اول", "دانلود تغییرات همکاران از اینترنت"], correct: 0, explanation: "دستور commit یک نسخه اسنپ‌شات از کدهای مرحله‌بندی شده (Staged) در گیت لوکال ایجاد می‌کند." },
    { id: 15, category: "فناوری‌های توزیع‌شده", text: "بلاک‌چین (Blockchain) بنیادین‌ترین ویژگی خود را چگونه تأمین می‌کند؟", options: ["توزیع غیرمتمرکز پایگاه داده و رمزنگاری رمزهای زنجیره‌ای", "نگهداری تمامی داده‌ها در سرور مرکزی یک بانک", "حذف پروتکل‌های رمزنگاری برای سرعت بیشتر", "استفاده از فایل متنی ساده روی هارددیسک"], correct: 0, explanation: "بلاک‌چین بر پایه دفتر کل توزیع‌شده (DLT) و اجماع همتا‌به‌همتا (P2P) بدون واسطه متمرکز فعالیت می‌کند." },
    { id: 16, category: "رباتیک و شبیه‌سازی", text: "وظیفه موتور فیزیک در شبیه‌سازها و بازی‌ها چیست؟", options: ["محاسبه جاذبه، برخورد، شتاب و حرکت‌های واقع‌گرایانه اشیاء", "طراحی هوش مصنوعی مکالمه با کاربر", "بهینه‌سازی کدهای پایگاه داده", "تنظیم صدای استریو در بلندگو"], correct: 0, explanation: "موتورهای فیزیک قوانین دنیای واقعی نظیر اصطکاک و برخورد (Collisions) را بر هندسه اشیا اعمال می‌کنند." },
    { id: 17, category: "سخت‌افزار (Hardware)", text: "منبع تغذیه (Power Supply) کامپیوتر چه فرآیند تبدیل ولتاژی را انجام می‌دهد؟", options: ["تبدیل برق متناوب شهری (AC) به ولتاژهای مستقیم ثابت (DC)", "تبدیل برق باتری به ولتاژ متناوب بالا", "افزایش جریان ورودی به مگاوات", "تثبیت امواج رادیویی کیس"], correct: 0, explanation: "پاور برق متناوب شهر را به ولتاژهای پایدار مستقیم ۳.۳+، ۵+ و ۱۲+ ولت تبدیل می‌نماید." },
    { id: 18, category: "سخت‌افزار (Hardware)", text: "چرا سرعت درایوهای NVMe SSD به مراتب بالاتر از درایوهای HDD سنتی است؟", options: ["استفاده از سلول‌های حافظه فلش بدون تأخیر مکانیکی هد و دیسک", "داشتن موتورهای چرخشی با دور بر دقیقه بالاتر", "بهره‌گیری از سیم‌کشی‌های مسی ضخیم‌تر", "حذف لایه‌های امنیتی هارد"], correct: 0, explanation: "حافظه‌های NVMe فاقد هرگونه قطعه متحرک مکانیکی بوده و مستقیماً روی خطوط پرسرعت گذرگاه PCIe قرار دارند." },
    { id: 19, category: "شبکه و کابل‌کشی", text: "استاندارد کانکتور ۸ پین کابل‌های زوج‌سیم شبکه (Cat6/Cat7) با چه نامی خوانده می‌شود؟", options: ["RJ-45", "RJ-11", "BNC", "RS-232"], correct: 0, explanation: "سوکت استاندارد RJ-45 برای اتصال کابل‌های شبکه کامپیوتری اترنت کاربرد دارد." },
    { id: 20, category: "نرم‌افزارهای کاربردی (Office)", text: "کدام کلید ترکیبی در اکثر نرم‌افزارها برای لغو آخرین اقدام (Undo) به کار می‌رود؟", options: ["Ctrl + Z", "Ctrl + Y", "Ctrl + X", "Ctrl + S"], correct: 0, explanation: "کلید میانبر پیش‌فرض برای بازگرداندن سیستم به حالت پیش از ویرایش در تمام سیستم‌عامل‌ها Ctrl+Z است." },
    { id: 21, category: "شبکه (Networking)", text: "شناسه فیزیکی یکتای ثبت‌شده روی چیپ کارت شبکه دستگاه چه نامیده می‌شود؟", options: ["MAC Address", "IP Address", "Subnet Mask", "Default Gateway"], correct: 0, explanation: "آدرس کنترل دسترسی به رسانه (MAC) یک کد سخت‌افزاری یکتای ۴۸ بیتی است." },
    { id: 22, category: "هوش مصنوعی (AI)", text: "پدیده توهم (Hallucination) در چت‌بات‌های هوش مصنوعی به چه وضعیتی گفته می‌شود؟", options: ["بیان مطالب نادرست یا ساختگی با لحنی کاملاً مطمئن و رسمی", "خاموش شدن نابهنگام سرور پردازشی", "پاک شدن پایگاه داده توسط مدل", "تکرار بی‌رویه یک کلمه"], correct: 0, explanation: "توهم ناشی از پیش‌بینی محتمل‌ترین کلمه بعدی بدون درک حقیقی حقیقت یا منبع معتبر است." },
    { id: 23, category: "امنیت داده‌ها (Cybersecurity)", text: "چرا احراز هویت دو مرحله‌ای (2FA) ریسک هک شدن رمز را به شدت کاهش می‌دهد؟", options: ["نیازمندی همزمان به اطلاعات محرمانه (رمز) و یک شیء ملموس (گوشی یا توکن)", "تولید خودکار کدهای ۱۰۰ رقمی", "قطع کردن اینترنت دستگاه نفوذگر", "رمزگذاری فیزیکی بر روی کیبورد"], correct: 0, explanation: "حتی در صورت فاش شدن رمز عبور، نفوذگر بدون دسترسی به فاکتور دوم قادر به ورود نخواهد بود." },
    { id: 24, category: "اینترنت اشیاء (IoT)", text: "مفهوم «اینترنت اشیاء» دقیقاً چه بستری را تعریف می‌کند؟", options: ["ارتباط حسگرها و وسایل فیزیکی محیط با شبکه اینترنت جهت ارسال داده و فرمان", "فروش اینترنتی تجهیزات الکترونیکی", "استفاده از هوش مصنوعی برای تولید تراشه‌های سیلیکونی", "ساخت کامپیوترهای ضدآب"], correct: 0, explanation: "اینترنت اشیاء به تجهیزات و وسایل فیزیکی توانایی گردآوری، اشتراک و پردازش داده‌ها در بستر شبکه را می‌دهد." },
    { id: 25, category: "رباتیک و مکاترونیک", text: "حسگر آلتراسونیک با چه مکانیزمی فاصله تا مانع پیش‌رو را محاسبه می‌کند؟", options: ["ارسال پالس‌های صوتی با بسامد بالا و سنجش مدت زمان بازتاب (Echo)", "سنجش طیف مادون قرمز محیط", "محاسبه جریان مغناطیسی فلزات", "عکس‌برداری و پردازش تصویر"], correct: 0, explanation: "با فرمول سرعت صوت و زمان رفت و برگشت پالس، فاصله تا جسم با دقت میلی‌متری محاسبه می‌شود." },
    { id: 26, category: "سخت‌افزار (Architecture)", text: "برتری پردازنده‌های ۶۴ بیتی بر سامانه‌های سنتی ۳۲ بیتی در چه پارامتری نمایان است؟", options: ["فضای آدرس‌دهی حافظه RAM فراتر از ۴ گیگابایت", "کاهش حرارت مصرفی پردازنده به صفر", "بی‌نیازی از خنک‌کننده فعال", "امکان اجرای نرم‌افزار بدون رم"], correct: 0, explanation: "سیستم‌های ۳۲ بیتی حداکثر ۲ به توان ۳۲ بایت (۴ گیگابایت) حافظه را آدرس‌دهی می‌کنند؛ اما معماری ۶۴ بیتی ترابایت‌ها رم را پوشش می‌دهد." },
    { id: 27, category: "مادربرد و اسلات‌ها", text: "اسلات PCIe x16 بر روی مادربردها غالباً میزبان کدام کارت توسعه است؟", options: ["کارت‌های گرافیک قدرتمند (GPU)", "کارت مودم دیال‌آپ", "کارت صدای تک‌کاناله قدیمی", "باتری پشتیبان ساعت مادربورد"], correct: 0, explanation: "اسلات ۱۶ مسیره PCIe بالاترین پهنای باند را برای پردازشگرهای سنگین گرافیکی فراهم می‌سازد." },
    { id: 28, category: "ارتباطات بی‌سیم", text: "فناوری بلوتوث (Bluetooth) در کدام محدوده فرکانسی و با چه بردی تبادل داده می‌کند؟", options: ["باند فرکانسی ۲.۴ گیگاهرتز و برد کوتاه (معمولاً زیر ۱۰ متر)", "امواج رادیویی موج بلند بالای ۵۰ کیلومتر", "امواج مایکروویو نظامی", "فرکانس‌های نوری غیرقابل رویت"], correct: 0, explanation: "بلوتوث در باند آزاد ISM با توان کم برای ارتباط امن تجهیزات جانبی با دستگاه اصلی طراحی شده است." },
    { id: 29, category: "نرم‌افزارهای کاربردی (Office)", text: "در اکسل، جهت جمع زدن مقادیر یک ستون پیوسته از کدام تابع استاندارد استفاده می‌شود؟", options: ["SUM", "AVERAGE", "COUNT", "TOTAL"], correct: 0, explanation: "تابع ریاضی پیش‌فرض برای تجمیع حسابی ارقام در اکسل تابع SUM است." },
    { id: 30, category: "امنیت شبکه", text: "فایروال (دیواره آتش) نرم‌افزاری بر چه اساسی جریان ترافیک را کنترل یا مسدود می‌کند؟", options: ["بررسی بسته‌ها و تطبیق پورت و آدرس با قوانین امنیتی (Rules)", "اندازه‌گیری حجم هارددیسک سیستم", "خنک نگه‌داشتن پردازنده حین دانلود", "اسکن کردن متن ایمیل‌های محلی"], correct: 0, explanation: "فایروال پورت‌ها و پاکت‌های ورودی/خروجی مشکوک را بر پایه جدول قوانین از پیش تعیین شده متوقف می‌سازد." },
    { id: 31, category: "هوش مصنوعی و برنامه‌نویسی", text: "چرا زبان Python به عنوان زبان برگزیده در جامعه یادگیری عمیق شناخته شده است؟", options: ["سینتکس شفاف و اکوسیستم غنی کتابخانه‌های علمی (PyTorch، NumPy و...)", "اجرای بدون نیاز به پردازنده و رم", "ترجمه مستقیم به زبان ماشین باینری بدون مفسر", "انحصاری بودن آن برای شرکت مایکروسافت"], correct: 0, explanation: "اکوسیستم بی‌رقیب، سادگی توسعه و ابزارهای بهینه‌سازی‌شده با ++C پایتون را زبان شماره یک علم داده کرده است." },
    { id: 32, category: "نرم‌افزار آزاد و متن‌باز", text: "پروژه‌های Open-Source چه آزادی عمل بارزی را در اختیار جامعه قرار می‌دهند؟", options: ["مشاهده، وارسی، بهبود و توزیع مجدد کدهای منبع توسط همگان", "استفاده رایگان تنها برای مقاصد تجاری دولتی", "ممنوعیت اعمال هرگونه تغییر توسط برنامه‌نویسان", "الزام به خرید لایسنس ماهانه"], correct: 0, explanation: "کدهای متن‌باز زیر نظر مجوزهایی نظیر MIT و GPL به همه اجازه مطالعه و ارتقای آزاد ساختار نرم‌افزار را می‌دهند." },
    { id: 33, category: "رایانش ابری (Cloud)", text: "مزیت استراتژیک زیرساخت‌های Cloud برای سازمان‌ها چیست؟", options: ["دسترسی انعطاف‌پذیر به توان پردازشی و دیتابیس بدون خرید سرور فیزیکی محلی", "استقلال کامل از جریان برق و شبکه وب", "سرعت بخشیدن به چرخش فن‌های کامپیوتر خانگی", "تولید سخت‌افزار بدون هزینه"], correct: 0, explanation: "رایانش ابری هزینه هنگفت نگهداری اتاق سرور را حذف کرده و مدل پرداخت به میزان مصرف را جایگزین می‌کند." },
    { id: 34, category: "سیستم‌های نهفته (Embedded)", text: "مزیت پلتفرم آردوینو در کارگاه‌های مهندسی چیست؟", options: ["تعامل مستقیم و ساده با حسگرها و عملگرهای دنیای فیزیکی با پین‌های I/O", "قابلیت نصب مستقیم ویندوز ۱۱ روی برد", "استفاده به عنوان مانیتور کامپیوتر", "تغذیه مستقیم برق شهری به چیپ"], correct: 0, explanation: "بردهای توسعه آردوینو پلی ساده میان دنیای کدنویسی نرم‌افزاری و قطعات واقعی الکترونیک هستند." }
  ];
}