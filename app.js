// Učiteľský plánovač – cloud-ready PWA
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cfg=window.APP_CONFIG||{};
const ready=!!(window.supabase&&cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.includes("DOPLN"));
const sb=ready?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
let user=null,entries=[],activeFilter='all',currentKind='Písomka';
const icons={'Písomka':'📝','Úloha':'📚','Prebrať učivo':'💡','Projekt':'🎨'};
const colors={'Písomka':['#fff0ed','#e47c68'],'Úloha':['#eaf6ff','#5598c8'],'Prebrať učivo':['#f1edff','#8a73ca'],'Projekt':['#fff4e5','#d79a45']};
const today=new Date(),iso=d=>{let x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
$('#todayLine').textContent=today.toLocaleDateString('sk-SK',{weekday:'long',day:'numeric',month:'long'});
$('#date').value=iso(today);
for(let g=5;g<=9;g++)for(let c of ['A','B','C'])$('#schoolClass').add(new Option(`${g}${c}`,`${g}${c}`));
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function notifyStatus(t){let n=$('#cloudStatus');if(n)n.textContent=t}
async function loadEntries(){
 if(sb&&user){
  const {data,error}=await sb.from('planner_entries').select('*').order('event_date');
  if(error){notifyStatus('Cloud sa nepodarilo načítať: '+error.message);return}
  entries=(data||[]).map(x=>({id:x.id,kind:x.kind,title:x.title,schoolClass:x.school_class,subject:x.subject,date:x.event_date,note:x.note||''}));
 }else{
  entries=JSON.parse(localStorage.getItem('ucitelsky-planovac-v1')||'[]');
 }
 render();
}
async function persistEntry(e){
 if(sb&&user){
  const {error}=await sb.from('planner_entries').insert({user_id:user.id,kind:e.kind,title:e.title,school_class:e.schoolClass,subject:e.subject,event_date:e.date,note:e.note});
  if(error)throw error;
 }else{
  entries.push(e);localStorage.setItem('ucitelsky-planovac-v1',JSON.stringify(entries));
 }
}
async function deleteEntry(id){
 if(sb&&user){const {error}=await sb.from('planner_entries').delete().eq('id',id);if(error)alert(error.message)}
 else{entries=entries.filter(e=>e.id!==id);localStorage.setItem('ucitelsky-planovac-v1',JSON.stringify(entries))}
 await loadEntries();
}
function render(){
 let list=entries.filter(e=>activeFilter==='all'||e.kind===activeFilter).sort((a,b)=>a.date.localeCompare(b.date));
 $('#totalCount').textContent=`${entries.length} ${entries.length===1?'položka':'položiek'}`;
 $('#heroCount').textContent=entries.length?`Máš naplánovaných ${entries.length} ${entries.length===1?'úlohu':'udalostí'}.`:'Plánuj s ľahkosťou.';
 $('#empty').classList.toggle('hidden',list.length>0);
 $('#entries').innerHTML=list.map(e=>{let c=colors[e.kind];return `<article class="entry"><div class="entry-mark" style="background:${c[0]};color:${c[1]}">${icons[e.kind]}</div><div class="entry-main"><b>${esc(e.title)}</b><small>${esc(e.schoolClass)} · ${esc(e.subject)} · ${esc(e.kind)}${e.note?' · '+esc(e.note):''}</small></div><div class="entry-date">${new Date(e.date+'T12:00:00').toLocaleDateString('sk-SK',{day:'numeric',month:'short'})}</div><button class="delete" data-delete="${esc(e.id)}" aria-label="Odstrániť">×</button></article>`}).join('');
 $$('[data-delete]').forEach(b=>b.onclick=()=>deleteEntry(b.dataset.delete));
}
function show(tab){$$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));['plan','add','settings'].forEach(x=>$('#'+x+'View').classList.toggle('hidden',x!==tab));}
$$('.tab').forEach(b=>b.onclick=()=>show(b.dataset.tab));$('#emptyAdd').onclick=()=>show('add');
$$('.kind').forEach(b=>b.onclick=()=>{$$('.kind').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');currentKind=b.dataset.kind;$('#kind').value=currentKind});
$$('.filter').forEach(b=>b.onclick=()=>{activeFilter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));render()});
$('#entryForm').onsubmit=async e=>{
 e.preventDefault();let item={id:crypto.randomUUID(),kind:currentKind,title:$('#title').value.trim(),schoolClass:$('#schoolClass').value,subject:$('#subject').value,date:$('#date').value,note:$('#note').value.trim()};
 try{await persistEntry(item);await loadEntries();e.target.reset();$('#date').value=iso(today);$('#kind').value='Písomka';currentKind='Písomka';$$('.kind').forEach(x=>x.classList.toggle('selected',x.dataset.kind==='Písomka'));show('plan')}
 catch(err){alert('Uloženie sa nepodarilo: '+err.message)}
};
async function setupPush(){
 if(!sb||!user){alert('Najprv nastav Supabase a prihlás sa.');return}
 if(!('serviceWorker'in navigator)||!('PushManager'in window)){alert('Toto zariadenie alebo prehliadač nepodporuje webové push upozornenia.');return}
 if(!cfg.vapidPublicKey||cfg.vapidPublicKey.includes('DOPLN')){alert('Najprv treba doplniť VAPID verejný kľúč do config.js.');return}
 const perm=await Notification.requestPermission();if(perm!=='granted'){alert('Povoľ upozornenia v nastaveniach prehliadača.');return}
 const reg=await navigator.serviceWorker.ready;
 const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(cfg.vapidPublicKey)});
 const {error}=await sb.from('push_subscriptions').upsert({user_id:user.id,subscription:sub.toJSON(),endpoint:sub.endpoint},{onConflict:'endpoint'});
 if(error){alert('Uloženie upozornení zlyhalo: '+error.message);return}
 alert('Upozornenia sú povolené. Ranný súhrn bude odosielaný o 7:00 po dokončení serverového nastavenia.');
}
function urlBase64ToUint8Array(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...b].map(c=>c.charCodeAt(0)))}
$('#notifyBtn').onclick=setupPush;
async function authUI(){
 if(!sb){notifyStatus('Ukážkový režim – cloud ešte nie je nakonfigurovaný.');return}
 const {data}=await sb.auth.getSession();user=data.session?.user||null;
 if(!user){
  const email=prompt('Prihlásenie – zadaj svoj e-mail:');if(!email){notifyStatus('Nie si prihlásený.');return}
  const password=prompt('Zadaj heslo (aspoň 8 znakov), alebo vytvor nové:');if(!password)return;
  let result=await sb.auth.signInWithPassword({email,password});
  if(result.error)result=await sb.auth.signUp({email,password});
  if(result.error){alert(result.error.message);return}
  user=result.data.user;
  if(!result.data.session){alert('Skontroluj e-mail a potvrď registráciu, potom stránku obnov.');notifyStatus('Čaká sa na potvrdenie e-mailu.');return}
 }
 notifyStatus('Synchronizácia zapnutá · '+user.email);
 await loadEntries();
}
if(sb){authUI();sb.auth.onAuthStateChange(async(_event,session)=>{user=session?.user||null;if(user){notifyStatus('Synchronizácia zapnutá · '+user.email);await loadEntries()}})}
else{loadEntries()}
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
