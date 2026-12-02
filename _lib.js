export const J=(o,s=200)=>Response.json(o,{status:s});
const H=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export const hash=(u,p,e)=>H(u+':'+p+':'+e.ADMIN_PASSWORD);
export async function who(r,e){
let h='';try{h=decodeURIComponent(r.headers.get('x-auth')||'')}catch{}
const i=h.indexOf(':'),u=h.slice(0,i).toLowerCase(),p=h.slice(i+1);
if(i<1||!p||!e.ADMIN_PASSWORD)return null;
if(u==='admin')return p===e.ADMIN_PASSWORD?{u,role:'owner'}:null;
const a=await e.DB.prepare('SELECT role FROM admins WHERE user=? AND h=?').bind(u,await hash(u,p,e)).first();
return a?{u,role:a.role}:null}
