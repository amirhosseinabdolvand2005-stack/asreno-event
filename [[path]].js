import {J,who,hash} from '../_lib.js';
const N=s=>String(s||'').replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).trim();
const valid=s=>{if(!/^\d{10}$/.test(s)||/^(\d)\1{9}$/.test(s))return 0;let t=0;for(let i=0;i<9;i++)t+=s[i]*(10-i);t%=11;return t<2?+s[9]==t:+s[9]==11-t};
export async function onRequest({request:r,env:e}){
const u=new URL(r.url),p=u.pathname.replace(/^\/api\//,'').replace(/\/$/,''),m=r.method,now=Date.now();
const b=m==='POST'?await r.json().catch(()=>({})):{};
const q=(s,...a)=>e.DB.prepare(s).bind(...a);
const bad=(x,c=400)=>J({error:x},c);
const KEY=new Request(u.origin+'/__st');
if(p==='register'&&m==='POST'){
const n=N(b.name).slice(0,80),ph=N(b.phone),t=N(b.telegram).replace(/^@/,''),id=N(b.national_id);
if(n.length<3)return bad('نام و نام خانوادگی را کامل وارد کنید');
if(!/^09\d{9}$/.test(ph))return bad('شماره موبایل معتبر نیست');
if(!/^[A-Za-z0-9_]{4,32}$/.test(t))return bad('آیدی تلگرام معتبر نیست');
if(!valid(id))return bad('کد ملی معتبر نیست');
const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',code=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>A[x%31]).join('');
try{await q('INSERT INTO reg(code,name,phone,telegram,national_id,city,job) VALUES(?,?,?,?,?,?,?)',code,n,ph,t,id,N(b.city).slice(0,60),N(b.job).slice(0,80)).run()}
catch(x){return bad(/UNIQUE/.test(x.message)?'این کد ملی قبلاً ثبت‌نام شده است؛ با پشتیبانی تماس بگیرید':'ثبت‌نام انجام نشد، دوباره تلاش کنید')}
return J({code})}
if(p==='ticket'){const x=await q('SELECT name,code FROM reg WHERE code=?',(u.searchParams.get('c')||'').toUpperCase()).first();return x?J(x):bad('بلیت پیدا نشد',404)}
if(p==='quiz/state'){
const c=await caches.default.match(KEY);if(c)return c;
const s=await q('SELECT * FROM st').first(),o={status:s.status,t:s.t,now};
if(s.qid){const x=await q('SELECT * FROM qs WHERE id=?',s.qid).first();
if(x){o.q={id:x.id,text:x.text,o:[x.a,x.b,x.c,x.d],secs:x.secs};
if(s.status!=='open'||now>s.t+x.secs*1000){o.correct=x.correct;o.counts=(await q('SELECT choice,COUNT(*) n FROM ans WHERE qid=? GROUP BY choice',x.id).all()).results}}}
if(s.status==='closed'||s.status==='board')o.top=(await q('SELECT r.name,SUM(a.pts) s FROM ans a JOIN reg r ON r.code=a.code GROUP BY a.code ORDER BY s DESC LIMIT 10').all()).results;
const res=new Response(JSON.stringify(o),{headers:{'content-type':'application/json','cache-control':'public,max-age=1'}});
await caches.default.put(KEY,res.clone());return res}
if(p==='quiz/me'){
const c=N(u.searchParams.get('code')).toUpperCase(),x=await q('SELECT name FROM reg WHERE code=?',c).first();
if(!x)return bad('کد ورود معتبر نیست',404);
const t=(await q('SELECT COALESCE(SUM(pts),0) s FROM ans WHERE code=?',c).first()).s;
const last=await q('SELECT pts FROM ans WHERE code=? AND qid=?',c,+u.searchParams.get('qid')||0).first();
const k=(await q('SELECT COUNT(*) n FROM (SELECT SUM(pts) s FROM ans GROUP BY code HAVING s>?)',t).first()).n+1;
return J({name:x.name,total:t,rank:k,last})}
if(p==='quiz/answer'&&m==='POST'){
const c=N(b.code).toUpperCase(),s=await q('SELECT * FROM st').first();
if(s.status!=='open'||!s.qid)return bad('زمان پاسخ تمام شده است');
const x=await q('SELECT * FROM qs WHERE id=?',s.qid).first(),el=now-s.t;
if(el>x.secs*1000+1500)return bad('زمان پاسخ تمام شده است');
if(!await q('SELECT 1 FROM reg WHERE code=?',c).first())return bad('کد معتبر نیست');
const ch=+b.c,pts=ch===x.correct?Math.round(500+500*Math.max(0,1-el/(x.secs*1000))):0;
try{await q('INSERT INTO ans VALUES(?,?,?,?)',c,x.id,ch,pts).run()}catch{return bad('قبلاً پاسخ داده‌اید')}
return J({ok:1})}
const a=await who(r,e);if(!a)return bad('unauthorized',401);
const can=(...x)=>a.role==='owner'||x.includes(a.role);
if(p==='me')return J(a);
if(p==='list'&&can('staff')){const s='%'+(u.searchParams.get('q')||'')+'%';
return J((await q('SELECT * FROM reg WHERE name LIKE ?1 OR phone LIKE ?1 OR telegram LIKE ?1 OR code LIKE ?1 OR national_id LIKE ?1 ORDER BY id DESC LIMIT 3000',s).all()).results)}
if(p==='checkin'&&can('staff')){const c=N(b.code).toUpperCase();
const x=await q("UPDATE reg SET checked_in=datetime('now','+210 minutes') WHERE code=? AND checked_in IS NULL",c).run();
return J({ok:x.meta.changes>0,p:await q('SELECT name FROM reg WHERE code=?',c).first()})}
if(p.startsWith('quiz/')&&can('quiz')){const k=p.slice(5);
if(k==='list')return J((await q('SELECT * FROM qs ORDER BY id').all()).results);
if(k==='add'){const o=[b.a,b.b,b.c,b.d].map(x=>String(x||'').trim());if(!b.text||o.some(x=>!x))return bad('همه فیلدها لازم است');
await q('INSERT INTO qs(text,a,b,c,d,correct,secs) VALUES(?,?,?,?,?,?,?)',String(b.text),...o,Math.min(3,Math.max(0,+b.correct||0)),Math.min(120,Math.max(5,+b.secs||20))).run()}
else if(k==='del')await q('DELETE FROM qs WHERE id=?',+b.id).run();
else if(k==='start')await q("UPDATE st SET qid=?,status='open',t=?",+b.id,now).run();
else if(k==='close')await q("UPDATE st SET status='closed'").run();
else if(k==='board')await q("UPDATE st SET status='board'").run();
else if(k==='reset'){await q('DELETE FROM ans').run();await q("UPDATE st SET qid=NULL,status='idle'").run()}
await caches.default.delete(KEY);return J({ok:1})}
if(p.startsWith('admins')&&a.role==='owner'){
if(p==='admins')return J((await q('SELECT user,role FROM admins').all()).results);
if(p==='admins/add'){const us=String(b.user||'').trim().toLowerCase();
if(!/^[a-z0-9_]{3,20}$/.test(us)||us==='admin'||String(b.pass||'').length<6||!['staff','quiz','owner'].includes(b.role))return bad('اطلاعات نامعتبر است (نام لاتین، رمز حداقل ۶ حرف)');
await q('INSERT OR REPLACE INTO admins VALUES(?,?,?)',us,await hash(us,b.pass,e),b.role).run();return J({ok:1})}
if(p==='admins/del'){await q('DELETE FROM admins WHERE user=?',String(b.user)).run();return J({ok:1})}}
return bad('forbidden',403)}
