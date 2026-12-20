/* Silbenbau: Spielstand zwischen Geräten abgleichen (Familien-Code, kein Login).
   Regel: der zuletzt gespeicherte Stand gewinnt. Offline wird lokal weitergespielt und später hochgeladen. */
(()=>{
const KEY='silbenbau.v1', META='silbenbau.sync';
if(location.protocol!=='https:'&&location.hostname!=='localhost')return;
const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let m=rd(META)||{};
const fromHash=(location.hash.match(/familie=([A-Za-z0-9-]{12,})/)||[])[1];
if(fromHash){m={code:fromHash.toUpperCase(),dirty:false,remote:null,adopt:true};wr(META,m);history.replaceState(null,'',location.pathname)}
if(!m.code){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(12));
  m={code:[...r].map(x=>a[x%a.length]).join('').replace(/(.{4})(?=.)/g,'$1-'),dirty:true,remote:null};wr(META,m)}
const rpc=(fn,body)=>fetch('api/state',fn==='get_state'?{headers:{'X-Familie':body.p_code},cache:'no-store'}:{method:'PUT',headers:{'X-Familie':body.p_code,'Content-Type':'application/json'},body:JSON.stringify(body.p_data)}).then(r=>{if(r.status===404)return [];if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>Array.isArray(j)?j:(fn==='get_state'?[j]:j.updated_at));
let busy=false,timer=null,started=false;
async function push(){
  if(busy||!navigator.onLine)return; const d=rd(KEY); if(!d)return; busy=true;
  try{const ts=await rpc('put_state',{p_code:m.code,p_data:d});m.dirty=false;m.remote=ts;wr(META,m)}catch(e){}
  busy=false;
}
async function pull(){
  if(!navigator.onLine)return;
  try{
    const rows=await rpc('get_state',{p_code:m.code}); const row=rows&&rows[0];
    if(!row){m.adopt=false;wr(META,m);return push()}
    const newer=row.updated_at!==m.remote;
    if(newer&&(!m.dirty||m.adopt)){
      const same=JSON.stringify(row.data)===localStorage.getItem(KEY);
      wr(KEY,row.data);m.remote=row.updated_at;m.dirty=false;m.adopt=false;wr(META,m);
      if(!same&&!started)location.reload();          // Startbildschirm: sofort neu laden
      else if(!same)pending=true;                       // mitten im Spiel: beim nächsten Wechsel
    }else if(m.dirty)push();
  }catch(e){}
}
let pending=false;
window.__sbSync={
  code:()=>m.code,
  saved(){m.dirty=true;wr(META,m);clearTimeout(timer);timer=setTimeout(push,1500)},
  link(code){code=String(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(.{4})(?=.)/g,'$1-');if(code.length<14)return false;
    m={code,dirty:false,remote:null,adopt:true};wr(META,m);started=false;pull();return true},
};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#go'))started=true},true);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){if(m.dirty)push()}
  else{if(pending){pending=false;location.reload()}else pull()}
});
addEventListener('online',()=>m.dirty?push():pull());
pull();
/* Kleines Feld im Eltern-Bereich: Code anzeigen und anderes Gerät verbinden */
const box=()=>{const c=document.getElementById('pcard');if(!c||c.querySelector('#sbSync'))return;
  const d=document.createElement('div');d.id='sbSync';d.style.cssText='margin-top:14px;padding:12px;border-radius:14px;background:rgba(0,0,0,.05);font-size:17px';
  const link=location.origin+location.pathname+'#familie='+m.code;
  d.innerHTML='<b>Geräte verbinden</b><div style="margin:6px 0">Familien-Code: <b style="font-size:22px;letter-spacing:1px">'+m.code+'</b></div>'
   +'<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="sbIn" placeholder="Code vom anderen Gerät" autocapitalize="characters" style="font:inherit;padding:8px 10px;border-radius:10px;border:2px solid #ccc;flex:1;min-width:180px">'
   +'<button class="soft" id="sbGo">Verbinden</button><button class="soft" id="sbCopy">Link kopieren</button></div><div id="sbMsg" style="margin-top:6px;opacity:.7"></div>';
  c.appendChild(d);
  d.querySelector('#sbGo').onclick=()=>{d.querySelector('#sbMsg').textContent=__sbSync.link(d.querySelector('#sbIn').value)?'Verbunden. Spielstand wird geholt …':'Code unvollständig.'};
  d.querySelector('#sbCopy').onclick=()=>{navigator.clipboard?.writeText(link).then(()=>d.querySelector('#sbMsg').textContent='Link kopiert. Auf dem anderen Gerät öffnen.')};
};
new MutationObserver(box).observe(document.documentElement,{subtree:true,childList:true});
})();
