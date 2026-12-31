/* Silbenbau: Spielstand zwischen Geräten abgleichen (Familien-Code, kein Login).
   Regel: Haben beide Geräte etwas Neues, werden die Stände zusammengeführt (__sbMerge im Spiel), nichts wird überschrieben. Offline wird lokal weitergespielt und später hochgeladen. */
(()=>{
const KEY='silbenbau.v1', META='silbenbau.sync', BASE='silbenbau.base', SENT='silbenbau.sent';
// BASE = letzter gemeinsamer Stand. SENT = zuletzt losgeschickter Stand mit Kennung: jeder Stand trägt in hist die letzten Kennungen.
// So erkennt das Gerät eigene Stände wieder, auch wenn die Antwort des Servers im Funkloch verloren ging.
if(location.protocol!=='https:'&&location.hostname!=='localhost')return;
const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let m=rd(META)||{};
const fromHash=(location.hash.match(/familie=([A-Za-z0-9-]{12,})/)||[])[1];
if(fromHash){m={code:fromHash.toUpperCase(),dirty:false,remote:null,adopt:true};wr(META,m);history.replaceState(null,'',location.pathname)}
if(!m.code){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(12));
  m={code:[...r].map(x=>a[x%a.length]).join('').replace(/(.{4})(?=.)/g,'$1-'),dirty:true,remote:null};wr(META,m)}
const rpc=(fn,body)=>fetch('api/state',fn==='get_state'?{headers:{'X-Familie':body.p_code},cache:'no-store'}:{method:'PUT',headers:{'X-Familie':body.p_code,'X-Basis':body.p_base||'','Content-Type':'application/json'},body:JSON.stringify(body.p_data)}).then(r=>{if(r.status===404)return [];if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>Array.isArray(j)?j:(fn==='get_state'?[j]:j.updated_at));
let busy=false,again=false,timer=null;
const apply=d=>{wr(KEY,d);window.__sbApply?window.__sbApply(d):location.reload()};
async function sync(){
  if(busy){again=true;return} if(!navigator.onLine||!rd(KEY))return; busy=true;
  try{
    const row=(await rpc('get_state',{p_code:m.code}))[0];
    let hist=[],data;if(row){({hist=[],...data}=row.data)}
    if(row&&row.updated_at!==m.remote){
      const sent=rd(SENT),b=sent&&hist.includes(sent.id)?sent.d:rd(BASE),l=rd(KEY); // erst jetzt lesen: während des Ladens kann er weitergespielt haben
      if(m.adopt||!m.dirty){if(JSON.stringify(data)!==JSON.stringify(l))apply(data);m.dirty=false}
      else apply(window.__sbMerge?window.__sbMerge(b,l,data):l);
      wr(BASE,data);wr(SENT,null);m.remote=row.updated_at; // SENT gilt nur, solange die Antwort fehlt
    }
    m.adopt=false;wr(META,m);
    if(m.dirty||!row){
      const d=rd(KEY),t=JSON.stringify(d),id=Math.random().toString(36).slice(2,10);wr(SENT,{id,d});
      const ts=await rpc('put_state',{p_code:m.code,p_data:{...d,hist:[...hist,id].slice(-12)},p_base:row?m.remote:''});
      wr(BASE,d);wr(SENT,null);m.remote=ts;m.dirty=JSON.stringify(rd(KEY))!==t;wr(META,m);if(m.dirty)again=true;
    }
  }catch(e){if(e.message==='409')again=true} // anderes Gerät war schneller: gleich noch mal, dann mit Zusammenführen
  busy=false;if(again){again=false;clearTimeout(timer);timer=setTimeout(sync,1500)}
}
window.__sbSync={
  code:()=>m.code,
  saved(){m.dirty=true;wr(META,m);clearTimeout(timer);timer=setTimeout(sync,1500)},
  link(code){code=String(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(.{4})(?=.)/g,'$1-');if(code.length<14)return false;
    m={code,dirty:false,remote:null,adopt:true};wr(META,m);sync();return true},
};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'||m.dirty)sync()});
addEventListener('online',sync);
sync();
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
