(() => {
  const cfg = window.ATLAS_CONFIG || {};
  const $ = id => document.getElementById(id);
  const sections = ["home","quiz","result"];
  const show = id => sections.forEach(x => $(x).classList.toggle("hidden",x!==id));
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
  const sb = configured ? window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY) : null;
  let user=null, attempt=null, questions=[], answers=[], index=0, deadline=0, tick=null;
  const say = s => $("status").textContent=s;
  const escapeHtml = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const call = async (action,body={}) => {
    const {data:{session}} = await sb.auth.getSession();
    const bearer=session?.access_token || cfg.SUPABASE_ANON_KEY;
    const r=await fetch(`${cfg.SUPABASE_URL}/functions/v1/quiz`,{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${bearer}`,"apikey":cfg.SUPABASE_ANON_KEY},body:JSON.stringify({action,...body})});
    const j=await r.json(); if(!r.ok||!j.ok) throw new Error(j.error||"خطا در ارتباط با سرور"); return j;
  };
  async function refreshUser(){
    if(!sb)return;
    const {data:{session}}=await sb.auth.getSession(); user=session?.user||null;
    $("loginBtn").textContent=user?"شروع آزمون":"ورود با GitHub و شروع";
    $("logoutBtn").classList.toggle("hidden",!user);
    $("identity").textContent=user?`وارد شده‌اید: @${user.user_metadata.user_name||user.user_metadata.preferred_username||user.email||"GitHub user"}`:"";
  }
  async function login(){if(!sb){say("ابتدا تنظیمات Supabase را در config.js وارد کنید.");return;} const redirect=location.origin+location.pathname; const {error}=await sb.auth.signInWithOAuth({provider:"github",options:{redirectTo:redirect,scopes:"read:user user:email"}});if(error)say(error.message);}
  async function start(){
    try{say("در حال آماده‌سازی آزمون...");const j=await call("start");attempt=j.attempt_id;questions=j.questions;answers=Array(questions.length).fill(null);index=0;deadline=Date.now()+j.remaining_seconds*1000;show("quiz");renderQuestion();runTimer();}
    catch(e){say(e.message);}
  }
  function renderQuestion(){
    const q=questions[index];$("progress").textContent=`سؤال ${index+1} از ${questions.length}`;$("progressBar").style.width=`${(index+1)/questions.length*100}%`;$("category").textContent=q.category;$("questionText").textContent=q.text;
    $("options").innerHTML=q.options.map((o,i)=>`<button type="button" class="option ${answers[index]===i?"selected":""}" data-i="${i}"><b>${["A","B","C","D"][i]}</b><span>${escapeHtml(o)}</span></button>`).join("");
    $("options").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{answers[index]=Number(b.dataset.i);renderQuestion();}));
    $("nextBtn").disabled=answers[index]===null;$("nextBtn").textContent=index===questions.length-1?"ثبت و پایان آزمون":"سؤال بعدی";
  }
  function runTimer(){clearInterval(tick);tick=setInterval(()=>{let s=Math.max(0,Math.ceil((deadline-Date.now())/1000));$("timer").textContent=`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;if(!s){clearInterval(tick);submit(true);}},250);}
  async function submit(timeout=false){
    clearInterval(tick);$("nextBtn").disabled=true;
    try{const j=await call("submit",{attempt_id:attempt,answers:answers.map(x=>x===null?-1:x),timed_out:timeout});$("score").textContent=`${j.score} / ${j.total}`;$("resultText").textContent=`${j.percentage}% · مدت آزمون: ${Math.floor(j.duration_seconds/60)} دقیقه`; $("feedback").innerHTML=j.feedback.map(f=>`<article><strong>${escapeHtml(f.topic)}</strong><p>${escapeHtml(f.explanation)}</p></article>`).join("");show("result");await loadBoard();}
    catch(e){$("nextBtn").disabled=false;say(e.message);}
  }
  async function loadBoard(){
    if(!sb){$("leaderboard").innerHTML='<tr><td colspan="6">پس از تنظیم Supabase، جدول امتیازات فعال می‌شود.</td></tr>';return;}
    try{const j=await call("leaderboard");$("leaderboard").innerHTML=j.rows.length?j.rows.map((r,i)=>`<tr><td class="rank">${i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1}</td><td>${escapeHtml(r.display_name)}</td><td><a href="https://github.com/${encodeURIComponent(r.github_username)}" target="_blank" rel="noopener">@${escapeHtml(r.github_username)}</a></td><td><strong>${r.best_score}/34</strong></td><td>${r.attempt_count}</td><td>${new Date(r.last_started_at).toLocaleString("fa-IR")}</td></tr>`).join(""):'<tr><td colspan="6">هنوز رکوردی ثبت نشده است.</td></tr>';}
    catch(e){$("leaderboard").innerHTML=`<tr><td colspan="6">${escapeHtml(e.message)}</td></tr>`;}
  }
  $("loginBtn").addEventListener("click",async()=>{if(user)await start();else await login();});
  $("logoutBtn").addEventListener("click",async()=>{await sb.auth.signOut();await refreshUser();say("از حساب خارج شدید.");});
  $("nextBtn").addEventListener("click",()=>{if(index<questions.length-1){index++;renderQuestion();}else submit(false);});
  $("againBtn").addEventListener("click",()=>user?start():show("home"));
  $("refreshBtn").addEventListener("click",loadBoard);
  if(sb){sb.auth.onAuthStateChange(()=>refreshUser());refreshUser().then(loadBoard);}else{say("برای فعال‌سازی، config.js را با تنظیمات پروژه Supabase تکمیل کنید.");loadBoard();}
})();