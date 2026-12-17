{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const TODAY=()=>ymd(new Date());
const DAY=864e5,MAX=999,STIL=21,LANG=7;
const age=t=>t?Math.max(0,Math.floor((Date.now()-t)/DAY)):0;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const S={items:[],projects:[],goals:[],meta:[],notes:[],ptab:{},ready:false,err:'',got:{},sel:null,search:null,menu:false,busy:{},sugg:{},sgOff:{},stream:{},half:{},halfProp:{},sent:{}};
const drafts={},SRK={n:-1,q:null};
let db=null,AI=null;
const KIND={taak:'Taak',uitgezet:'Uitgezet',idee:'Idee of later',bouwsteen:'Bouwsteen',routine:'Routine',inbox:'Inbox'};
const KSEL={taak:'Taak',delegated:'Gedelegeerd',waiting:'Wacht op',idee:'Idee of later',bouwsteen:'Bouwsteen',routine:'Routine',inbox:'Inbox'};
const WAIT={delegated:'Gedelegeerd',waiting:'Wacht op input'};
const LVL={1:'1 voorbereiden',2:'2 intern uitvoeren',3:'3 extern, per actie akkoord'};
const HOR={jaar:'Jaardoelen',kwartaal:'Kwartaaldoelen',week:'Weekfocus'};
const TYPE={klant:'Klant',eigen:'Eigen',rol:'Rol',prive:'Privé'};
const ACT={totaak:'Naar taken',toidee:'Naar ideeën',dsSkip:'Niet',nxt:'@next',today:'Vandaag',untoday:'Eraf',prio:'Prio',avond:'Avondprio',weg:'Weg',back:'Ontvangen',morgen:'Morgen',volgweek:'Volgende week',later:'Later'};
const proj=id=>S.projects.find(p=>p.id===id);
/* gearchiveerd: het project zelf of een bovenliggend project staat op klaar */
function pArch(id){let p=proj(id),n=0;while(p&&n++<9){if(p.status==='klaar')return true;p=p.parent?proj(p.parent):null}return false}
const pArchRoot=id=>{let p=proj(id),r=null,n=0;while(p&&n++<9){if(p.status==='klaar')r=p;p=p.parent?proj(p.parent):null}return r};
const item=id=>S.items.find(x=>x.id===id);
const isLate=i=>{const T=TODAY();return (!!i.plan&&i.plan<T&&i.day!==T)||(!i.plan&&!!i.day&&i.day<T)||(!!i.due&&i.due<T)};
/* Op vandaag zetten = de datum wordt vandaag. Knop en datum zijn zo één ding: Eraf schuift de datum naar morgen. */
const onDay=i=>TODAY();
const appUrl=u=>{if(!u)return u;const desk=!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);return desk&&/^https:\/\/claude\.ai\/((chat|project)\/[A-Za-z0-9-]+|code\/(session_[A-Za-z0-9_-]+|project\/[A-Za-z0-9_-]+(\?thread=[A-Za-z0-9_-]+)?)|new\?q=[^\s]*)$/.test(u)?'claude://'+u.slice(8):u};
const isOpen=i=>i.status!=='klaar'&&i.status!=='weg';
const open=()=>S.items.filter(i=>isOpen(i)&&(!i.parent||i.plan||i.day||i.due||!item(i.parent)||!isOpen(item(i.parent))));
const kidsOf=i=>S.items.filter(x=>x.parent===i.id&&x.status!=='weg').sort((a,b)=>((a.ord??1e9)-(b.ord??1e9))||((a.createdAt||0)-(b.createdAt||0)));
function subTree(i,d){const ks=kidsOf(i);if(!ks.length)return '';const T0=TODAY();
  return `<ul class="stree">${ks.map(k=>{const dn=!isOpen(k),kk=kidsOf(k),kd=kk.filter(x=>!isOpen(x)).length;
    return `<li class="${dn?'dn':''}"><div class="srow" data-open="${esc(k.id)}"><button class="cb p${k.pri&&k.pri<4?k.pri:4} ${dn?'on':''}" data-a="${dn?'reopen':'done'}" data-id="${esc(k.id)}" aria-label="${dn?'Heropenen':'Afronden'}: ${esc(k.title)}"></button><span class="st">${esc(k.title)}</span><span class="sm">${k.plan||k.day?`<span class="${(k.plan&&k.plan<T0&&k.day!==T0)?'late':'td'}">${esc(k.day===T0||k.plan===T0?'vandaag':fmtD(k.plan))}${k.time?' '+esc(k.time):''}</span>`:''}${k.due?`<span>deadline ${esc(fmtD(k.due))}</span>`:''}${k.next?'<span class="lbp">@next</span>':''}${k.kind==='uitgezet'&&!dn?`<span>${esc(WAIT[k.wait]||'Uitgezet')}${k.person?' · '+esc(k.person):''}</span>`:''}${kk.length?`<span>⑂ ${kd}/${kk.length}</span>`:''}</span></div>${d<4?subTree(k,d+1):''}</li>`}).join('')}</ul>`}
const doneOf=pid=>{const ids=new Set([pid]);let n=-1;while(n!==ids.size){n=ids.size;S.projects.forEach(c=>{if(c.parent&&ids.has(c.parent))ids.add(c.id)})}return S.items.filter(i=>i.status==='klaar'&&!i.parent&&!i.kr&&ids.has(i.project)).sort((a,b)=>(b.doneAt||b.updatedAt||0)-(a.doneAt||a.updatedAt||0))};
const doneBlock=pid=>{const D=doneOf(pid);if(!D.length)return '';const N=S.doneAll===pid?D:D.slice(0,25);return `<details class="sec-d" data-keep="done-${esc(pid)}" ${dop('done-'+pid,false)}><summary class="sec"><h2>Afgerond</h2><span class="mut">${D.length}</span></summary><ul class="stree krl">${N.map(k=>`<li class="dn"><div class="srow" data-open="${esc(k.id)}"><button class="cb p4 on" data-a="reopen" data-id="${esc(k.id)}" aria-label="Heropenen: ${esc(k.title)}"></button><span class="st">${esc(k.title)}</span>${k.doneAt?`<span class="mut" style="margin-left:auto;font-size:13px;white-space:nowrap">${esc(new Date(k.doneAt).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:new Date(k.doneAt).getFullYear()!==new Date().getFullYear()?'numeric':undefined}))}</span>`:''}</div></li>`).join('')}</ul>${D.length>N.length?`<button class="addrow" data-a="doneShow" data-id="${esc(pid)}">Toon alle ${D.length}</button>`:''}</details>`};
const krList=ks=>`<ul class="stree krl">${ks.map(k=>{const dn=!isOpen(k);return `<li class="${dn?'dn':''}"><div class="srow" data-open="${esc(k.id)}"><button class="cb p4 ${dn?'on':''}" data-a="${dn?'reopen':'done'}" data-id="${esc(k.id)}" aria-label="${dn?'Heropenen':'Afronden'}: ${esc(k.title)}"></button><span class="st">${esc(k.title)}</span></div></li>`}).join('')}</ul>`;
async function addSubs(i,titles){const n=kidsOf(i).length,now=Date.now();for(const [k,t] of titles.entries()){const tt=String(t||'').trim();if(!tt)continue;await save('items',{id:uid(),title:tt.slice(0,200),kind:'taak',status:'open',parent:i.id,project:i.project||null,pri:4,source:'handmatig',ord:n+k,createdAt:now+k},false,true)}render()}
let MIGR=false;async function migrateSubs(){if(MIGR||!db)return;const todo=S.items.filter(i=>isOpen(i)&&(i.sub||[]).length>(i.subN||0));if(!todo.length)return;MIGR=true;
  try{for(const i of todo){const sb=i.sub||[];for(let k=i.subN||0;k<sb.length;k++){const id=i.id+'-s'+k;if(item(id))continue;const x=sb[k]||{};await save('items',{id,title:String(x.t||'').slice(0,200)||'Subtaak',kind:'taak',status:x.done?'klaar':'open',doneAt:x.done?Date.now():null,parent:i.id,project:i.project||null,pri:4,ord:k,source:'subtaak',createdAt:(i.createdAt||Date.now())+k},false,true)}
    const cur=item(i.id);if(cur)await save('items',{...cur,subN:sb.length},true,true)}}finally{MIGR=false;render()}}
const inbox=()=>open().filter(i=>i.kind==='inbox').sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
const isTodayI=i=>i.day===TODAY()||i.plan===TODAY();
const todayList=()=>open().filter(i=>(i.kind==='taak'||i.kind==='uitgezet')&&isTodayI(i));
const EIGEN=['eigen','prive'],MAXE=999;
const pEigen=id=>isEigen({project:id});
const krOf=gid=>S.items.filter(i=>i.kr&&i.goal===gid&&i.status!=='weg').sort((a,b)=>(a.ord||0)-(b.ord||0));
const focusProj=()=>new Set(S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar'&&g.project).map(g=>g.project));
const inFocus=i=>{const f=focusProj();if(!f.size)return false;const p=proj(i.project);return !!p&&(f.has(p.id)||(!!p.parent&&f.has(p.parent)))};
const isEigen=i=>{const p=proj(i.project);if(!p)return false;return EIGEN.includes(p.type)||!!(p.parent&&EIGEN.includes((proj(p.parent)||{}).type))};
const werkToday=()=>todayList().filter(i=>!isEigen(i)),eigenToday=()=>todayList().filter(isEigen);
const avondItem=()=>eigenToday().find(i=>i.avond===TODAY());
const prioItem=()=>todayList().find(i=>i.prio===TODAY());
const vrijeDagen=()=>{const s=S.meta.find(m=>m.id==='settings');return Array.isArray(s&&s.vrijeDagen)?s.vrijeDagen:[0,6]};
const vakantie=()=>{const s=S.meta.find(m=>m.id==='settings');const v=s&&s.vakantie;return v&&v.van&&v.tot?v:null};
const inVak=d=>{const v=vakantie();return !!(v&&d>=v.van&&d<=v.tot)};
const isVrij=()=>vrijeDagen().includes(new Date().getDay())||inVak(TODAY());
const AVL=()=>isVrij()?'Dagprio':'Avondprio';
const uit=()=>S.items.filter(i=>isOpen(i)&&i.kind==='uitgezet');
const parOf=i=>i&&i.parent?item(i.parent):null;
const subOf=(i,cls)=>{const pa=parOf(i);return pa?`<span class="subof${cls?' '+cls:''}" data-a="openit" data-id="${esc(pa.id)}" title="Open hoofdtaak: ${esc(pa.title)}">↳ subtaak van ${esc(pa.title)}</span>`:''};
const review=()=>S.items.filter(i=>(i.claudeOut&&i.reviewed===false)||i.agent==='fout').sort((a,b)=>(b.claudeAt||0)-(a.claudeAt||0));
const agentBusy=()=>S.items.filter(i=>i.agent==='wacht'||i.agent==='bezig');
const goalOf=i=>i.goal||(proj(i.project)||{}).goal||null;
const safeUrl=u=>/^https:\/\//.test(u||'')?u:'';
const projUrl=p=>p?(safeUrl(p.url)||(p.parent&&safeUrl((proj(p.parent)||{}).url))||''):'';
const CHATRE=/https:\/\/claude\.ai\/(?:(?:chat\/|share\/|code\/session_)[A-Za-z0-9_-]+|code\/project\/[A-Za-z0-9_-]+(?:\?thread=[A-Za-z0-9_-]+)?)/;
const chatUrl=i=>{if(safeUrl(i.chat))return i.chat;const m=((i.link||'')+' '+(i.note||'')).match(CHATRE);return m?m[0]:''};
const isShare=u=>/\/share\//.test(u||'');const isSess=u=>/\/code\/session_/.test(u||'');
const URLRE=/https:\/\/\S+/g;
// Beschrijving tonen met klikbare links (http en https); klik ernaast om te bewerken.
const linkText=t=>{const s=String(t||''),re=/https?:\/\/[^\s<>"]+/g;let h='',k=0,m;while((m=re.exec(s))){let u=m[0];const tr=(u.match(/[.,;:!?)\]]+$/)||[''])[0];if(tr&&!(tr.startsWith(')')&&u.includes('(')))u=u.slice(0,u.length-tr.length);h+=esc(s.slice(k,m.index))+`<a href="${esc(appUrl(u))}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/,'').slice(0,60))}${u.replace(/^https?:\/\/(www\.)?/,'').length>60?'…':''}</a>`;k=m.index+u.length;re.lastIndex=k}return h+esc(s.slice(k))};
const openSubs=i=>kidsOf(i).filter(isOpen).map(k=>({t:k.title,id:k.id,done:false}));
const vervolgTitle=t=>'Vervolg: '+String(t||'').replace(/^Vervolg:\s*/i,'');
const dagstart=()=>S.meta.find(m=>m.id==='dagstart-'+TODAY());
const weekly=()=>S.meta.filter(m=>String(m.id).startsWith('weekly-')&&!m.applied&&age(m.createdAt)<7).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0];
const people=()=>[...new Set(S.items.map(i=>i.person).filter(Boolean))].sort();
const clean=o=>JSON.parse(JSON.stringify(o));
const say=t=>{const m=$('#msg');m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>{m.textContent=''},5000)};
/*LIB*/
async function save(col,o,keep,quiet){
  if(!db){say('Nog geen verbinding met de database.');return false}
  if(!keep||!o.updatedAt)o.updatedAt=Date.now();
  const L=S[col],k=L.findIndex(x=>x.id===o.id);k<0?L.push(o):L.splice(k,1,o);if(!quiet)render();
  try{await db.collection(col).doc(o.id).set(clean(o));return true}catch(e){say('Opslaan mislukt: '+(e&&e.message||'onbekend'));return false}
}
async function patch(col,id,p,keep){const o=S[col].find(x=>x.id===id);if(!o)return false;const r=await save(col,{...o,...p},keep);
  if(col==='items'&&'project' in p&&(p.project||null)!==(o.project||null))for(const k of kidsOf(o))if(isOpen(k)&&(!k.project||k.project===o.project))await patch('items',k.id,{project:p.project||null});return r}
// Subtaak zonder eigen project hoort bij het project van de hoofdtaak (of een hoger niveau).
const projUp=i=>{let x=i,n=0;while(x&&x.parent&&n++<10){x=item(x.parent);if(x&&x.project)return x.project}return null};
let SPM=false;async function migrateSubProj(){if(SPM||!db)return;const L=S.items.filter(i=>isOpen(i)&&i.parent&&!i.project&&projUp(i));if(!L.length)return;SPM=true;
  try{for(const i of L){const c=item(i.id);if(c&&!c.project)await save('items',{...c,project:projUp(c)},false,true)}}finally{SPM=false;render()}}
/* Een taak die met Zet op vandaag op een dag stond zonder datum (`day` zonder `plan`) viel de dag erna overal buiten. Zulke taken krijgen die dag als datum: vandaag blijft vandaag, een eerdere dag komt onder Over tijd. */
let DPM=false;async function migrateDayPlan(){if(DPM||!db)return;const T=TODAY(),L=S.items.filter(i=>isOpen(i)&&i.kind!=='routine'&&i.day&&i.day<=T&&!i.plan);if(!L.length)return;DPM=true;
  try{for(const i of L){const c=item(i.id);if(c&&c.day&&c.day<=T&&!c.plan)await save('items',{...c,plan:c.day},false,true)}}finally{DPM=false;render()}}
let undoBuf=null;
const DOP=(()=>{try{return JSON.parse(localStorage.getItem('mos-dop')||'{}')}catch(e){return {}}})();const dop=(k,def)=>(k in DOP?DOP[k]:def)?'open':'';
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.chatgo');if(!a)return;setTimeout(()=>{const f=document.querySelector('.chatfix');if(f){f.focus();f.placeholder='Plak hier de link van de chat die nu opent'}},300)});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.keep){DOP[d.dataset.keep]=d.open;try{localStorage.setItem('mos-dop',JSON.stringify(DOP))}catch(x){}}},true);
const DICT={open:false,text:'',part:'',items:null,busy:false,off:new Set()};
function dictDraw(){let e=document.getElementById('dictbox');if(!e){e=document.createElement('div');e.id='dictbox';const f=$('#capf');(f&&f.parentNode?f.parentNode:document.body).appendChild(e)}
  if(!DICT.open){e.hidden=true;return}e.hidden=false;
  if(!DICT.items){e.innerHTML=`<p class="dk">${DICT.busy?'✦ Claude maakt taken van wat je zei…':'Ik luister. Vertel gewoon wat er moet gebeuren, Claude maakt er daarna taken van.'}</p><p class="dt">${esc((DICT.text+' '+(DICT.part||'')).trim())||'…'}</p><div class="ctl"><button class="ghost" data-dict="cancel">Annuleer</button></div>`;return}
  e.innerHTML=`<p class="dk">${DICT.items.length?'Voorstel uit je dictaat':'Claude vond geen taken in wat je zei.'}</p>${DICT.items.map((x,k)=>{const r=parseQuick(x),c=qaChips(r),on=!DICT.off.has(k);return `<label class="dr"><input type="checkbox" data-dict="tog" data-k="${k}" ${on?'checked':''}><span><b>${esc(r.title||x)}</b>${c.length?`<span class="mut"> · ${esc(c.join(' · '))}</span>`:''}</span></label>`}).join('')}
  <div class="ctl">${DICT.items.length?`<button class="pri" data-dict="add">Toevoegen (${DICT.items.length-DICT.off.size})</button>`:''}<button data-dict="text">Gebruik de tekst zelf</button><button class="ghost" data-dict="cancel">Annuleer</button></div>`}
async function dictRun(){if(!DICT.open)return;const t=DICT.text.trim();if(!t){DICT.open=false;dictDraw();return}DICT.busy=true;dictDraw();
  const pj=S.projects.filter(x=>!pArch(x.id)).map(x=>'#'+norm(x.name)+' = '+pname(x)).join('\n');
  try{const r=await AI(RULES()+`\nDe gebruiker heeft dit ingesproken:\n"""\n${t}\n"""\nMaak er losse taken van. Eén taak per regel, in deze vorm: titel die begint met een werkwoord, dan alleen wat de gebruiker noemde: een dag (vandaag, morgen, maandag, 12 dec), een tijd (10:00), een project als #code uit de lijst, p1 tot p4, @next, of @Naam als iemand anders het doet of de gebruiker op iemand wacht. Verzin niets dat de gebruiker niet zei. Geen opsommingstekens, geen uitleg, alleen de regels.\nProjecten:\n${pj}\nVandaag is ${TODAY()}.`);
    DICT.items=r.text.split('\n').map(x=>x.replace(/^[-*•\d.)\s]+/,'').trim()).filter(Boolean).slice(0,15)}catch(e){DICT.items=[];DICT.text+=' '}
  DICT.busy=false;DICT.off=new Set();dictDraw()}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dict]');if(!b)return;const k=b.dataset.dict;
  if(k==='tog'){const n=+b.dataset.k;DICT.off.has(n)?DICT.off.delete(n):DICT.off.add(n);dictDraw();return}
  e.preventDefault();
  if(k==='cancel'){if(DICT.d)DICT.d.stop().catch(()=>{});DICT.open=false;DICT.items=null;dictDraw();return}
  if(k==='text'){const i=$('#capin');i.value=(i.value?i.value+' ':'')+DICT.text.trim();DICT.open=false;DICT.items=null;dictDraw();i.focus();i.dispatchEvent(new Event('input',{bubbles:true}));return}
  if(k==='add'){const v=curView(),now=Date.now();let n=0;for(const [j,x] of (DICT.items||[]).entries()){if(DICT.off.has(j))continue;const r=parseQuick(x);const it={id:uid(),title:(r.title||x).slice(0,200),kind:r.wait?'uitgezet':'taak',status:'open',source:'dictaat',project:r.project||(v.startsWith('p-')?v.slice(2):null),pri:r.pri||4,createdAt:now+j};
      ['plan','time','dur','due','repeat','person','wait'].forEach(f=>{if(r[f])it[f]=r[f]});if(r.next)it.next=true;if(r.plan===TODAY())it.day=TODAY();await save('items',it,false,true);n++}
    DICT.open=false;DICT.items=null;dictDraw();render();toast(n+(n===1?' taak':' taken')+' toegevoegd uit je dictaat.')}});
const MS=new Set();
function startEdit(id){const i=item(id);if(!i)return;S.edit=id;drafts['tedit-'+id]=editText(i);render();setTimeout(()=>{const el=document.getElementById('tedit-'+id);if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}},20)}
function editText(i){return i.title}
function editParse(i,v){const old=String(i.title||'');let a=0;while(a<old.length&&a<v.length&&old[a]===v[a])a++;let z=0;while(z<old.length-a&&z<v.length-a&&old[old.length-1-z]===v[v.length-1-z])z++;
  const ins=v.slice(a,v.length-z),r=parseQuick(ins.trim()?ins:'');const hits=r.hits;r.title=(v.slice(0,a)+' '+(r.title||'')+' '+v.slice(v.length-z)).replace(/\s+/g,' ').trim();return {r,a,hits}}
function hlRanges(v,hits,from){const R=[];for(const h of hits||[]){if(!h)continue;const re=new RegExp('(^|\\s)('+h.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=\\s|$)','gi');re.lastIndex=from||0;let m;while((m=re.exec(v))){const s0=m.index+m[1].length,e0=s0+m[2].length;if(s0>=(from||0)&&!R.some(([a,b])=>s0<b&&e0>a)){R.push([s0,e0]);break}if(re.lastIndex===m.index)re.lastIndex++}}return R.sort((a,b)=>a[0]-b[0])}
function hlDraw(inp){const w=inp&&inp.parentNode;if(!w||!w.classList||!w.classList.contains('hlw'))return;let b=w.querySelector('.hlb');
  if(!b){b=document.createElement('div');b.className='hlb';b.setAttribute('aria-hidden','true');b.innerHTML='<span></span>';w.insertBefore(b,inp)}
  const cs=getComputedStyle(inp);['fontFamily','fontSize','fontWeight','letterSpacing','paddingLeft','paddingRight','borderLeftWidth','borderRightWidth','borderTopWidth','borderBottomWidth','textIndent'].forEach(k=>b.style[k]=cs[k]);b.style.display='flex';b.style.alignItems='center';
  const v=inp.value;let hits=[],from=0;
  if(inp.id==='capin'){const v0=v.split('\n')[0];if(v0.trim())hits=parseQuick(v0.replace(URLRE,' ')).hits}
  else if(inp.classList.contains('tedit')){const i=item(inp.dataset.id);if(i){const e=editParse(i,v);hits=e.hits;from=Math.max(0,e.a-1)}}
  const R=hlRanges(v,hits,from);let h='',k=0;for(const [a0,e0] of R){h+=esc(v.slice(k,a0))+'<mark>'+esc(v.slice(a0,e0))+'</mark>';k=e0}h+=esc(v.slice(k));
  const sp=b.firstChild;sp.style.flex='none';sp.innerHTML=h+' ';b.scrollLeft=inp.scrollLeft}
['input','scroll','keyup','click','focus','select'].forEach(ev=>document.addEventListener(ev,e=>{const t=e.target;if(t&&(t.id==='capin'||(t.classList&&t.classList.contains('tedit'))))hlDraw(t)},true));
async function saveEdit(id,val){const i=item(id);S.edit=null;forget('tedit-'+id);if(!i||!String(val||'').trim()){render();return}
  const r=editParse(i,String(val)).r;const p={title:r.title||i.title};
  ['plan','time','dur','due','pri','repeat','project'].forEach(k=>{if(r[k]!=null)p[k]=r[k]});if(r.next)p.next=true;
  if(r.plan&&r.plan===TODAY()&&(i.kind==='taak'||i.kind==='uitgezet'))p.day=TODAY();else if(r.plan&&i.day&&i.day!==r.plan)p.day=null;
  if(r.wait||r.person){p.kind='uitgezet';p.wait=r.wait||'delegated';if(r.person)p.person=r.person}
  await patch('items',id,p);const c=qaChips(r);toast(c.length?'Bijgewerkt: '+c.join(' · '):'Titel bijgewerkt.')}
function bulkBar(){if(!MS.size)return '';const n=MS.size;
  return `<div id="bulk" role="toolbar" aria-label="Bewerk ${n} taken"><b>${n} geselecteerd</b><span class="bsep"></span>
  <button data-a="bulkDate" data-k="0">Vandaag</button><button data-a="bulkDate" data-k="1">Morgen</button><button data-a="bulkDate" data-k="7">Vlg. week</button><button data-a="bulkPick" id="bulkpick">Datum…</button><span class="bsep"></span>
  ${[1,2,3,4].map(p=>`<button class="bp p${p}" data-a="bulkPri" data-k="${p}" title="Prioriteit ${p}">P${p}</button>`).join('')}<span class="bsep"></span>
  <select id="bulkproj" aria-label="Verplaats naar project"><option value="">Project…</option>${Object.entries(projMap()).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select>
  <button data-a="bulkNext">@next</button><button data-a="bulkDone" class="pri">Afronden</button><button data-a="bulkClear" aria-label="Selectie opheffen">✕</button></div>`}
/* Afvinken met open subtaken: een pop-up met de keuzes (16 dec, de gebruiker vond de balk bovenin onduidelijk). */
function doneAsk(i,os,ds){doneAskClose();const bg=document.createElement('div');bg.id='dask';bg.className='daskbg';
  const opt=(a,t,d,pri)=>`<button class="daskopt ${pri?'pri':''}" data-a="${a}" data-id="${esc(i.id)}"><b>${t}</b><span>${d}</span></button>`;
  bg.innerHTML=`<div class="dask" role="dialog" aria-modal="true" aria-labelledby="dask-t"><h2 id="dask-t">${esc(i.title)} afvinken?</h2><p class="mut">Er ${os.length===1?'staat nog 1 subtaak':'staan nog '+os.length+' subtaken'} open:</p><ul class="dasks">${os.slice(0,6).map(k=>`<li>${esc(k.t)}</li>`).join('')}${os.length>6?`<li class="mut">en nog ${os.length-6}</li>`:''}</ul>
  <div class="daskl">${opt('doneAll','Alles is af','Vink de taak en alle subtaken af.',true)}${ds?opt('splitRest','Rest naar een nieuwe taak',`Wat al is afgevinkt blijft bij deze taak, die gaat op afgerond. De ${os.length===1?'open subtaak gaat':os.length+' open subtaken gaan'} naar een nieuwe taak: ${esc(vervolgTitle(i.title))}.`):''}${opt('halfOpen','Half af, met Claude','Vertel in een paar woorden wat er af is. Claude vinkt dat deel af en maakt een vervolgtaak voor de rest.')}${opt('doneAskClose','Niet afvinken','Laat de taak openstaan.')}</div></div>`;
  bg.addEventListener('click',e=>{if(e.target===bg)doneAskClose()});document.body.appendChild(bg);const f=bg.querySelector('.daskopt');if(f)f.focus()}
function doneAskClose(){const e=document.getElementById('dask');if(e)e.remove()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('dask')){e.preventDefault();e.stopImmediatePropagation();doneAskClose()}},true);
function sayChoice(t,btns){const m=$('#msg');m.textContent=t+' ';for(const [lab,a,id] of btns){const b=document.createElement('button');b.textContent=lab;b.dataset.a=a;b.dataset.id=id;m.appendChild(b)}clearTimeout(say.t);say.t=setTimeout(()=>{m.textContent=''},15000)}
function toast(t,undo){let e=document.getElementById('toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');document.body.appendChild(e)}
  e.innerHTML='';const s=document.createElement('span');s.textContent=t;e.appendChild(s);
  if(undo){const b=document.createElement('button');b.textContent='Ongedaan maken';b.className='tu';b.dataset.a='undo';e.appendChild(b)}
  const x=document.createElement('button');x.className='tx';x.setAttribute('aria-label','Sluiten');x.textContent='✕';x.onclick=()=>{e.classList.remove('show');undoBuf=null};e.appendChild(x);
  e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>{e.classList.remove('show');undoBuf=null},7000)}
function sayUndo(t,prev,bumped,col){undoBuf={col:col||'items',prev:Array.isArray(prev)?prev:[prev],bumped:bumped?(Array.isArray(prev)?prev.length:1):0};toast(t,true)}
const ICON={agenda:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M9 9v12M15 9v12"/>',daily:'<path d="M12 3v2M5.6 6.6l1.4 1.4M3 13h2M19 13h2M16.9 8l1.5-1.4"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M3 20h18"/>',afgerond:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',wal:'<path d="M3 18c3 0 3-2 6-2s3 2 6 2 3-2 6-2"/><path d="M6 14l2-8h8l2 8"/>',resources:'<path d="M4 4h5v16H4zM10 4h5v16h-5z"/><path d="M16 5l4-1 3 15-4 1z"/>',notities:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',review:'<path d="M4 4h16v16H4z"/><path d="M8 9l2 2 4-4M8 15h8"/>',nu:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',komende:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7z"/>',beoordelen:'<path d="M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 8.7l5.4-.8z"/>',mensen:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',doelen:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'};
ICON.kwartaal=ICON.review||ICON.doelen;ICON.jaar=ICON.doelen||ICON.review;
const NAV=[['inbox','Inbox'],['nu','Vandaag'],['daily','Daily'],['komende','Komende'],['afgerond','Afgerond'],['notities','Notities'],['beoordelen','Beoordelen'],['mensen','Mensen'],['doelen','Doelen'],['review','Weekly review']];
const curView=()=>{const h=location.hash.slice(1);if(h.startsWith('p-')&&proj(h.slice(2)))return h;if(h==='los')return 'inbox';if(h.startsWith('n-'))return h;return NAV.some(n=>n[0]===h)||['instellingen','resources','archief','afgerond','agenda','wal','f-next','f-waiting','f-delegated','kwartaal','jaar'].includes(h)?h:'nu'};
const wal=()=>open().filter(i=>i.kind==='taak'&&!i.kr&&!i.plan&&!i.due&&!i.day&&!i.next&&!i.repeat&&!i.wait&&!i.prio&&!i.avond&&!(i.agent==='wacht'||i.agent==='bezig'));
const FOLD=(()=>{try{return new Set(JSON.parse(localStorage.getItem('mos-fold')||'[]'))}catch(e){return new Set()}})();
const losse=()=>open().filter(i=>!i.kr&&['taak','uitgezet','bouwsteen','idee'].includes(i.kind)&&!(proj(i.project)&&!pArch(i.project)));
// Projecten in dezelfde volgorde als de zijbalk: Projecten, Areas werk, Areas eigen en privé, met sub-areas eronder.
function projTree(){const live=S.projects.filter(p=>!pArch(p.id)),kids=id=>live.filter(c=>c.parent===id).sort((a,b)=>a.name.localeCompare(b.name));
  const flat=(L,d,out)=>{for(const p of L){out.push({p,d});flat(kids(p.id),d+1,out)}return out};
  const prj=live.filter(p=>p.para==='project'&&!(p.parent&&live.some(x=>x.id===p.parent))).sort((a,b)=>(pEigen(a.id)-pEigen(b.id))||a.name.localeCompare(b.name));
  const ar=live.filter(p=>p.para!=='project'&&!p.parent).sort((a,b)=>a.name.localeCompare(b.name));
  return [['Projecten',flat(prj,0,[])],['Areas · werk',flat(ar.filter(p=>!pEigen(p.id)),0,[])],['Areas · eigen en privé',flat(ar.filter(p=>pEigen(p.id)),0,[])]]}
const PP={id:null,q:'',el:null};
function ppDraw(){let e=document.getElementById('ppop');if(!e){e=document.createElement('div');e.id='ppop';e.setAttribute('role','dialog');e.setAttribute('aria-label','Kies project');document.body.appendChild(e)}
  const i=item(PP.id);if(!i||!PP.el){e.hidden=true;return}const q=norm(PP.q||''),cur=i.project||'';
  const row=(id,lab,dot,d)=>`<button type="button" class="ppi ${id===cur?'on':''}" data-pp="${esc(id)}" style="padding-left:${10+d*16}px"><span class="dot ${esc(dot)}"></span><span class="ppn">${esc(lab)}</span>${id===cur?'<span class="ppc">✓</span>':''}</button>`;
  let h='';if(!q)h+=row('','Geen project (inbox)','',0);
  for(const [t,L] of projTree()){const M=L.filter(o=>!q||norm(o.p.name).includes(q)||norm(pname(o.p)).includes(q));if(!M.length)continue;h+=`<p class="kick ppk">${t}</p>`+M.map(o=>row(o.p.id,o.p.name,o.p.type||'',q?0:o.d)).join('')}
  e.innerHTML=`<input id="ppq" placeholder="Zoek project" aria-label="Zoek project" value="${esc(PP.q)}" autocomplete="off"><div class="ppl">${h||'<p class="mut" style="padding:8px 10px;margin:0">Niets gevonden.</p>'}</div>`;
  e.hidden=false;const r=PP.el.getBoundingClientRect(),w=300;e.style.width=w+'px';e.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';
  const below=innerHeight-r.bottom-12,mh=Math.max(220,Math.min(460,below>260?below:r.top-12));e.style.maxHeight=mh+'px';e.style.top=(below>260?r.bottom+4:Math.max(8,r.top-mh-4))+'px'}
function ppOpen(id,el){PP.id=id;PP.el=el;PP.q='';ppDraw();const q=document.getElementById('ppq');if(q)q.focus();const on=document.querySelector('#ppop .ppi.on');if(on)on.scrollIntoView({block:'center'})}
function ppClose(){PP.id=null;PP.el=null;const e=document.getElementById('ppop');if(e)e.hidden=true}
function ppPick(pid){const id=PP.id;ppClose();if(id)setField({dataset:{id,fld:'project'},value:pid||'',type:'',id:''})}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='ppq'){PP.q=e.target.value;const c=e.target.selectionStart;ppDraw();const q=document.getElementById('ppq');q.focus();try{q.setSelectionRange(c,c)}catch(x){}}});
document.addEventListener('keydown',e=>{if(!PP.id)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();ppClose();return}
  if(e.target&&e.target.id==='ppq'&&e.key==='Enter'){e.preventDefault();const b=document.querySelector('#ppop .ppi');if(b)ppPick(b.dataset.pp)}},true);
document.addEventListener('mousedown',e=>{if(!PP.id)return;const b=e.target.closest&&e.target.closest('#ppop .ppi');if(b){e.preventDefault();ppPick(b.dataset.pp);return}if(!(e.target.closest&&e.target.closest('#ppop,[data-a="projPop"]')))ppClose()},true);
function sidebar(){
  const v=curView(),lateN=open().filter(i=>vis(i)&&isLate(i)).length;
  const cnt={daily:(()=>{const ds=dagstart();return ds&&!ds.applied?'nieuw':''})(),notities:noteInbox().length?noteInbox().length+' in te delen':'',nu:werkToday().length||'',komende:lateN?lateN+' te laat':'',inbox:(inbox().length+losse().length)||'',beoordelen:review().length||'',review:(weekly()&&curReview().status!=='klaar')?'vandaag':'',mensen:uit().length||'',doelen:jrActive()!=null?'jaarreview':kwActive()?'kwartaalreview':'',wal:wal().length||''};
  const hot={doelen:jrActive()!=null||!!kwActive(),review:!!weekly(),komende:lateN>0,inbox:inbox().length+losse().length>0,beoordelen:review().length>0};
  const live=S.projects.filter(p=>!pArch(p.id));
  const kids=id=>live.filter(c=>c.parent===id).sort((a,b)=>a.name.localeCompare(b.name));
  const own=p=>open().filter(i=>(i.project===p.id||(i.also||[]).includes(p.id))&&['taak','uitgezet','bouwsteen'].includes(i.kind)).length;
  const pcount=p=>own(p)+kids(p.id).reduce((n,c)=>n+pcount(c),0);
  const plink=(p,sub)=>{const ks=kids(p.id),f=FOLD.has(p.id);return `<div class="prow ${sub?'sub':''}"><a href="#p-${esc(p.id)}" ${v==='p-'+p.id?'aria-current="page"':''}><span class="dot ${esc(p.type)}"></span><span class="pn">${esc(p.name)}</span><span class="n">${pcount(p)||''}</span></a>${ks.length?`<button class="fold ${f?'':'open'}" data-a="fold" data-id="${esc(p.id)}" aria-label="${f?'Uitklappen':'Inklappen'}: ${esc(p.name)}" aria-expanded="${!f}"></button>`:''}<button class="padd" data-a="addIn" data-id="${esc(p.id)}" aria-label="Taak toevoegen in ${esc(p.name)}">+</button></div>${ks.length&&!f?ks.map(c=>plink(c,true)).join(''):''}`};
  const prj=live.filter(p=>p.para==='project').sort((a,b)=>(pEigen(a.id)-pEigen(b.id))||a.name.localeCompare(b.name));
  const ar=live.filter(p=>p.para!=='project'&&!p.parent).sort((a,b)=>a.name.localeCompare(b.name));
  const arW=ar.filter(p=>!pEigen(p.id)),arE=ar.filter(p=>pEigen(p.id));
  const rc=S.notes.filter(n=>n.status!=='weg'&&notePara(n)==='resource').length,ac=S.notes.filter(n=>n.status!=='weg'&&notePara(n)==='archief').length+archProjs().length;
  const z=S.ready?streaks():null;
  return `<div class="brand"><b>Command Center</b></div>${z?`<div class="streak" title="Afgeronde taken: ${z.ds} ${z.ds===1?'dag':'dagen'} en ${z.w} weken op rij je doel gehaald"><span class="${z.today>=z.b.dailyGoal?'ok':''}"><b>${z.today}</b>/${z.b.dailyGoal} vandaag</span><span class="${z.week>=z.b.weeklyGoal?'ok':''}"><b>${z.week}</b>/${z.b.weeklyGoal} week</span><span>🔥 ${z.ds} ${z.ds===1?'dag':'dagen'}</span></div>`:''}
  <nav class="nav"><a href="#" data-a="capOpen" class="navadd"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>Taak toevoegen<span class="kbd" title="Taak toevoegen: Q">Q</span></a><a href="#" data-a="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Zoeken<span class="kbd" title="Zoeken: Ctrl+K">${/Mac/.test(navigator.platform)?'⌘K':'Ctrl K'}</span></a>${[...NAV,].map(([k,l])=>`${k==='notities'?'<div class="navgap"></div>':''}<a href="#${k}" ${v===k||k==='doelen'&&(v==='kwartaal'||v==='jaar')?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${l}<span class="n ${hot[k]?'hot':''}">${esc(cnt[k])}</span></a>`).join('')}</nav>
  <div class="nav grp"><p class="kick">Filters</p>${[['f-next','@next',FL.next().length],['wal','Tussen wal en schip',wal().length]].map(([k,l,n])=>`<a href="#${k}" ${v===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${k==='wal'?ICON.wal:'<path d="M4 7h10l6 5-6 5H4z"/>'}</svg>${l}<span class="n">${n||''}</span></a>`).join('')}</div>
  <div class="nav grp"><p class="kick">Projecten</p>${prj.map(p=>plink(p)).join('')||'<p class="empty">Geen</p>'}</div>
  <div class="nav grp"><p class="kick">Areas · werk</p>${arW.map(p=>plink(p)).join('')}</div>
  <div class="nav grp"><p class="kick">Areas · eigen en privé</p>${arE.map(p=>plink(p)).join('')}</div>
  <div class="nav grp"><p class="kick">Resources en archief</p><a href="#resources" ${v==='resources'?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON.resources}</svg>Resources<span class="n">${rc||''}</span></a><a href="#archief" ${v==='archief'?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4"/></svg>Archief<span class="n">${ac||''}</span></a></div>
  <div class="nav grp"><a href="#" data-a="newproj" class="sub" style="padding-left:10px">+ Project of area</a><a href="#instellingen" class="sub" style="padding-left:10px" ${v==='instellingen'?'aria-current="page"':''}>Instellingen</a></div>
  `;
}
const durL=m=>{m=+m;if(!m)return '';return m<60?m+' min':(m%60?(Math.floor(m/60)+'u'+(m%60)):(m/60+' uur'))};
const WDN=['zo','ma','di','wo','do','vr','za'];
const dShort=v=>{const d=pd(v);return WDN[d.getDay()]+' '+d.getDate()+' '+d.toLocaleDateString('nl-NL',{month:'short'})};
const DIC={cal:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',sofa:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/>',nw:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M9 15h6M13 13l2 2-2 2"/>',none:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'};
const DCO={today:['cal','#058527'],morgen:['sun','#C77700'],weekend:['sofa','#246FE0'],volgweek:['nw','#692EC2'],later:['none','#808080']};
const dico=k=>DCO[k]?`<svg class="dic" viewBox="0 0 24 24" fill="none" stroke="${DCO[k][1]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DIC[DCO[k][0]]}</svg>`:'';
function actBtn(a){if(a==='today')return dico('today')+ACT[a];
  if(a==='morgen'||a==='volgweek'){const v=reschedDay(a==='morgen'?1:'week');return dico(a)+(a==='volgweek'?'<span class="lg">Volgende week</span><span class="sm">Vlg. week</span>':ACT[a])+`<span class="rd">${esc(dShort(v))}</span>`}
  if(a==='later')return dico('later')+ACT[a]+'<span class="rd">geen datum</span>';if(a==='avond')return AVL();return ACT[a]}
const actTip=a=>a==='morgen'||a==='volgweek'?'Verschuift naar '+dShort(reschedDay(a==='morgen'?1:'week')):a==='later'?'Haalt de datum eraf':'';
function dLabel(d,none){if(!d)return none||'';const T=TODAY(),n=Math.round((pd(d)-pd(T))/DAY);if(n===0)return 'Vandaag';if(n===1)return 'Morgen';if(n===-1)return 'Gisteren';const dt=pd(d);
  if(n>1&&n<7)return WDN[dt.getDay()]+' '+dt.getDate()+' '+dt.toLocaleDateString('nl-NL',{month:'short'});return dt.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'short',year:dt.getFullYear()!==new Date().getFullYear()?'numeric':undefined})}
const DP={id:null,k:'',m:null,a:null};
function dpDraw(anchor){const i=item(DP.id);let e=document.getElementById('dpop');if(!e){e=document.createElement('div');e.id='dpop';document.body.appendChild(e)}if(!i){e.hidden=true;return}
  if(anchor)DP.a=anchor;const cur=DP.k==='plan'?(i.day===TODAY()?TODAY():i.plan):i.due,T=pd(TODAY());const add=n=>{const d=new Date(T);d.setDate(d.getDate()+n);return ymd(d)};
  const sat=add((6-T.getDay()+7)%7||7),mon=add((8-T.getDay())%7||7);
  const m=DP.m||(cur?pd(cur):new Date(T));m.setDate(1);DP.m=m;const first=(m.getDay()+6)%7,dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  const NC={};open().forEach(x=>{if(x.kind!=='taak'&&x.kind!=='uitgezet')return;const k=isTodayI(x)?TODAY():x.plan;if(k&&k>=TODAY())NC[k]=(NC[k]||0)+1});let cells='';for(let k=0;k<first;k++)cells+='<span></span>';for(let d=1;d<=dim;d++){const v=ymd(new Date(m.getFullYear(),m.getMonth(),d)),nc=NC[v]||0;cells+=`<button class="${v===cur?'on':''} ${v===TODAY()?'td':''} ${v<TODAY()?'past':''}" data-dp="set" data-v="${v}"${nc?` title="${nc} ${nc===1?'taak':'taken'}"`:''}>${d}${nc?`<b class="dpn">${nc}</b>`:''}</button>`}
  const q=[['Vandaag',TODAY(),'today'],['Morgen',add(1),'morgen'],['Dit weekend',sat,'weekend'],['Volgende week',reschedDay('week'),'volgweek']];
  e.innerHTML=`<div class="dpq">${q.map(([l,v,ic])=>`<button data-dp="set" data-v="${v}" class="${v===cur?'on':''}"><span>${dico(ic)}${l}</span><span class="mut">${WDN[pd(v).getDay()]} ${pd(v).getDate()} ${pd(v).toLocaleDateString('nl-NL',{month:'short'})}</span></button>`).join('')}<button data-dp="set" data-v=""><span>${dico('later')}${DP.k==='plan'?'Geen datum':'Geen deadline'}</span></button></div>
  <div class="dpc"><div class="dph"><b>${m.toLocaleDateString('nl-NL',{month:'long',year:'numeric'})}</b><span><button data-dp="mon" data-v="-1" aria-label="Vorige maand">‹</button><button data-dp="mon" data-v="1" aria-label="Volgende maand">›</button></span></div><div class="dpg">${['ma','di','wo','do','vr','za','zo'].map(x=>`<i>${x}</i>`).join('')}${cells}</div></div>
  ${DP.k==='plan'?`<div class="dpt"><label>Tijd<select data-dp="time"><option value="">Geen tijd</option>${Array.from({length:68},(_,k)=>{const h=6+Math.floor(k/4),mm=(k%4)*15;const v=pad(h)+':'+pad(mm);return `<option ${i.time===v?'selected':''}>${v}</option>`}).join('')}</select></label><label>Duur<select data-dp="dur">${[['','Geen'],[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'1 uur'],[90,'1,5 uur'],[120,'2 uur'],[180,'3 uur'],[240,'4 uur']].map(([v,l])=>`<option value="${v}" ${String(i.dur||'')===String(v)?'selected':''}>${l}</option>`).join('')}</select></label>${DP.multi?'':`<label class="dprep">Herhaling<input data-fld="repeat" data-id="${esc(i.id)}" value="${esc(i.repeat||'')}" placeholder="bijv. elke week, elke di" aria-label="Herhaling"></label>`}</div>`:''}`;
  e.hidden=false;const an=DP.a&&DP.a.isConnected?DP.a:document.querySelector(`[data-a=dpOpen][data-k="${DP.k}"][data-id="${CSS.escape(DP.id)}"]`);
  if(an){const r=an.getBoundingClientRect(),w=e.offsetWidth,h=e.offsetHeight;e.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';e.style.top=(r.bottom+6+h>innerHeight-8?Math.max(8,r.top-h-6):r.bottom+6)+'px'}}
function dpClose(){DP.id=null;DP.m=null;DP.a=null;DP.multi=null;const e=document.getElementById('dpop');if(e)e.hidden=true}
document.addEventListener('click',e=>{const t=e.target.closest('[data-dp]');const pop=document.getElementById('dpop');
  if(!t||t.tagName==='SELECT'){if(!t&&pop&&!pop.hidden&&!e.target.closest('#dpop')&&!e.target.closest('[data-a=dpOpen]'))dpClose();return}
  const i=item(DP.id);if(!i)return;const a=t.dataset.dp;
  if(a==='mon'){DP.m.setMonth(DP.m.getMonth()+ +t.dataset.v);dpDraw();return}
  if(a==='set'){const v=t.dataset.v||null;const ids=DP.multi||[i.id];ids.forEach(id=>{const i=item(id);if(!i)return;if(DP.k==='plan'){const p={plan:v};if(i.day&&v!==TODAY())p.day=null;if(v===TODAY()&&(i.kind==='taak'||i.kind==='uitgezet'))p.day=TODAY();if(!v)Object.assign(p,{time:null,day:null});patch('items',i.id,p)}else patch('items',i.id,{due:v})});if(DP.multi){toast(ids.length+' taken '+(v?'op '+dLabel(v).toLowerCase():'zonder datum')+'.');MS.clear();render()}dpClose()}});
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('#dpop [data-dp]');if(!t)return;const i=item(DP.id);if(!i)return;
  if(t.dataset.dp==='time')patch('items',i.id,{time:t.value||null,plan:i.plan||(i.day||TODAY())});if(t.dataset.dp==='dur')patch('items',i.id,{dur:t.value?+t.value:null});setTimeout(()=>dpDraw(),0)});

const shortRep=r=>{let t=String(r).replace(/maandag/gi,'ma').replace(/dinsdag/gi,'di').replace(/woensdag/gi,'wo').replace(/donderdag/gi,'do').replace(/vrijdag/gi,'vr').replace(/zaterdag/gi,'za').replace(/zondag/gi,'zo');t=t.replace(/\bdi, wo, do, vr\b/i,'di t/m vr').replace(/\bma, di, wo, do, vr\b/i,'werkdagen').replace(/^elke /i,'').replace(/^every /i,'');t=t.replace(/\bmonday\b/gi,'ma').replace(/\btuesday\b/gi,'di').replace(/\bwednesday\b/gi,'wo').replace(/\bthursday\b/gi,'do').replace(/\bfriday\b/gi,'vr').replace(/\bsaturday\b/gi,'za').replace(/\bsunday\b/gi,'zo').replace(/\b(\d+)(?:st|nd|rd|th)\b/gi,'$1e').replace(/\bworkday\b/gi,'werkdag').replace(/\bweekday\b/gi,'werkdag').replace(/\bat\b/gi,'om').replace(/\bom (\d):(\d\d)\b/g,'om 0$1:$2');if(/^\d+e?(\s|$)/.test(t)&&!/^\d+\s*(dag|dagen|week|weken|maand|maanden|day|days|weeks?|months?)\b/i.test(t))t='de '+t.replace(/^(\d+)e?/,'$1e');return t};
const vis=i=>isOpen(i)&&!['inbox','idee','routine'].includes(i.kind);
/* Taken voor een review linken in één klik naar de reviewpagina. */
const revOf=i=>{const t=String((i&&i.title)||'');return /kwarta[a]?l\s*-?review|quarterly review/i.test(t)?['kwartaal','Kwartaalreview']:/jaar\s*-?review|jaarlijkse review|yearly review/i.test(t)?['jaar','Jaarreview']:/weekly\s*-?review|weekreview/i.test(t)?['review','Weekly review']:null};
function row(i,acts,opt){
  opt=opt||{};if(typeof acts==='function')acts=acts(i);const p=proj(i.project),dd=daysTo(i.due),T0=TODAY(),sub=kidsOf(i).map(k=>({t:k.title,done:!isOpen(k)})),sd=sub.filter(s=>s.done).length;
  const m=[];
  if(!opt.noPar&&parOf(i))m.push(subOf(i));
  if(i.plan&&!(opt.tcol&&(isTodayI(i)||i.kind==='routine'))){const late=i.plan<T0&&i.day!==T0;m.push(`<span class="${late?'late':i.plan===T0?'td':''}">${late?'te laat · ':''}${esc(i.plan===T0||i.day===T0?'vandaag':fmtD(i.plan))}${i.time?' '+esc(i.time):''}</span>`)}
  if(i.dur)m.push(`<span>${esc(durL(i.dur))}</span>`);
  if(i.due)m.push(`<span class="${dd!==null&&dd<=1?'late':''}">deadline ${esc(fmtD(i.due))}</span>`);
  if(i.repeat)m.push(`<span>↻ ${esc(shortRep(i.repeat))}</span>`);
  if(i.kind==='uitgezet')m.push(`<span class="${age(i.createdAt)>LANG?'late':''}">${esc(WAIT[i.wait]||'Uitgezet')}${i.person?' · '+esc(i.person):''} · ${age(i.createdAt)} d</span>`);
  else if(i.person)m.push(`<span>bij ${esc(i.person)}</span>`);
  if(sub.length){const nx=sub.find(s=>!s.done);m.push(`<span>${sd}/${sub.length}${nx&&sd?' · volgende: '+esc(nx.t):''}</span>`)}
  if(i.sentAt&&isOpen(i))m.push(`<span class="ai">in Claude Project</span>`);
  {const rv=isOpen(i)&&revOf(i);if(rv)m.push(`<a class="chatlink" href="#${rv[0]}" data-a="revGo" data-k="${rv[0]}">${esc(rv[1])} →</a>`)}
  const cu=chatUrl(i);if(cu)m.push(`<a class="chatlink" href="${esc(appUrl(cu))}" target="_blank" rel="noopener">Chat ↗</a>`);
  if(i.next&&!opt.noNext)m.push('<span class="lbp">@next</span>');
  if(i.agent==='wacht'||i.agent==='bezig')m.push('<span class="ai">Claude werkt eraan</span>');
  else if(i.claudeOut&&i.reviewed===false)m.push('<span class="ai">Claude: te beoordelen</span>');
  if(i.kind==='bouwsteen')m.push('<span>bouwsteen</span>');
  if(p&&!opt.noProj)m.push(`<a class="mproj" href="#p-${esc(p.id)}" title="Naar ${esc(pname(p))}"><span class="pn">${esc(p.name)}</span><span class="dot ${esc(p.type||'')}"></span></a>`);
  return `<li class="tr ${opt&&opt.prop?'prop':''} ${S.sel===i.id?'sel':''} ${MS.has(i.id)?'msel':''}${i.prio===T0||i.avond===T0?' isprio':''}${i.kind==='routine'?' isrout':''}" data-open="${esc(i.id)}"${opt.drag&&i.kind!=='routine'?' draggable="true"':''}>${opt.tcol?`<span class="tcol">${i.time?esc(i.time):''}</span>`:''}<button class="cb p${i.pri&&i.pri<4?i.pri:4}" data-a="done" data-id="${esc(i.id)}" aria-label="Afronden: ${esc(i.title)}"></button><div class="tm">${S.edit===i.id?`<span class="hlw"><input class="tedit" id="tedit-${esc(i.id)}" data-id="${esc(i.id)}" value="${esc(drafts['tedit-'+i.id]??i.title)}" aria-label="Taak bewerken" autocomplete="off"></span><div class="tchips" id="tchips-${esc(i.id)}">Enter bewaart, Esc annuleert. Typ ook morgen 10:00, #project, p1, @next.</div>`:''}<div class="tt" ${S.edit===i.id?'hidden':''}>${i.prio===T0?'<span class="pr" style="color:var(--acc);margin-right:6px">prio</span>':i.avond===T0?`<span class="pr" style="color:#7A6FB0;margin-right:6px">${AVL().toLowerCase()}</span>`:''}${esc(i.title)}</div>${m.length?`<div class="meta">${m.join('')}</div>`:''}</div>${acts.length?`<div class="ra">${acts.map(a=>`<button data-a="${a}" data-id="${esc(i.id)}"${actTip(a)?` title="${esc(actTip(a))}"`:''}>${actBtn(a)}</button>`).join('')}</div>`:''}</li>`;
}
const list=(arr,acts,empty,opt)=>arr.length?`<ul class="list">${arr.map(i=>row(i,acts,opt)).join('')}</ul>`:(empty?`<p class="empty">${esc(empty)}</p>`:'');
function chatCard(scope,title,hint,opt){
  const doc=S.meta.find(m=>m.id==='chat-'+scope),msgs=(doc&&doc.msgs)||[],busy=S.busy['chat-'+scope];
  if(!AI)return `<div class="box chat"><h3>${esc(title)}</h3><p class="mut" style="margin:0">Claude is in deze weergave niet beschikbaar. Open het command center ingelogd op claude.ai.</p></div>`;
  if(opt&&opt.compact&&!msgs.length&&!busy)return `<div class="box chat acc chatc"><h3>${esc(title)}</h3><form data-f="chat" data-scope="${esc(scope)}" class="chat1"><textarea id="chat-${esc(scope)}" rows="1" aria-label="Bericht aan Claude" placeholder="Vraag of plak iets"></textarea><button class="pri">Stuur</button></form></div>`;
  return `<div class="box chat acc"><div class="pnl-h" style="margin:0"><h3 style="margin:0">${esc(title)}</h3>${msgs.length?`<button class="ghost" data-a="chatclear" data-scope="${esc(scope)}" style="min-height:30px;font-size:13px">Wis gesprek</button>`:''}</div>
  <div class="msgs">${msgs.slice(-12).map(x=>x.role==='user'?`<div class="bub u">${esc(x.content)}</div>`:`<div class="bub a md">${mdOut(x.content)}</div>`).join('')}${busy?`<div class="bub a md" id="stream-${esc(scope)}">${mdOut(S.stream[scope]||'Claude denkt na…')}</div>`:''}</div>
  ${msgs.length?'':`<p class="mut" style="margin:0 0 8px;font-size:14px">${esc(hint)}</p>`}
  <form data-f="chat" data-scope="${esc(scope)}"><textarea id="chat-${esc(scope)}" aria-label="Bericht aan Claude" placeholder="Plak een gespreksnotitie of overdracht, of vraag iets"></textarea><div class="ctl" style="margin-top:8px"><button class="pri" ${busy?'disabled':''}>${busy?'Bezig…':'Stuur'}</button>${busy?`<button type="button" data-a="stop" data-scope="${esc(scope)}">Stop</button>`:''}</div></form></div>`;
}
function dsProps(){const ds=dagstart();if(!ds||ds.applied)return {w:[],e:[],p:null};const sk=ds.skip||[],T0=TODAY();
  const ok=i=>i&&isOpen(i)&&!isTodayI(i)&&i.kind!=='routine'&&!sk.includes(i.id);
  const w=[...(ds.vandaag||[]),...(ds.elevation?[ds.elevation.id]:[])].filter((x,k,a)=>a.indexOf(x)===k).map(item).filter(i=>ok(i)&&!isEigen(i));
  const e=[...(ds.avondprio?[ds.avondprio.id]:[]),...(ds.avond||[])].filter((x,k,a)=>a.indexOf(x)===k).map(item).filter(i=>ok(i)&&isEigen(i));
  const pp=ds.prio&&item(ds.prio.id);return {w,e,p:pp&&isOpen(pp)&&!sk.includes(pp.id)&&!prioItem()?pp:null,why:ds.prio&&ds.prio.why}}
function dsBlock(arr,acts,label){if(!arr.length)return '';return `<div class="dsprop"><div class="pnl-h" style="margin:0 0 2px"><span class="kick" style="margin:0">✦ ${esc(label)}</span><button class="sm" data-a="dsApply">Alles overnemen</button></div>${list(arr,acts,'',{prop:true})}</div>`}
const hm=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const fmtMin=m=>m<60?m+' min':Math.floor(m/60)+'u'+(m%60?String(m%60).padStart(2,'0'):'');
function agendaInner(){const ds=dagstart();if(!ds)return '';
  const d=new Date(),now=d.getHours()*60+d.getMinutes();
  const A=(ds.agenda||[]).map(a=>({...a,s:hm(a.time),e:hm(a.end),nw:a.title==='Na werktijd'})).filter(a=>a.s!=null).sort((a,b)=>a.s-b.s);
  A.forEach((a,k)=>{const nx=A.slice(k+1).find(b=>!b.nw&&b.s>a.s);a.eEff=a.e!=null&&a.e>a.s?a.e:Math.min(a.s+60,nx?nx.s:a.s+60)});
  const cur=A.filter(a=>!a.nw&&a.s<=now&&now<a.eEff),fut=A.filter(a=>a.s>now),nxt=fut.find(a=>!a.nw),done=A.filter(a=>!a.nw&&a.eEff<=now).length;
  const dur=a=>a.e!=null&&a.e>a.s?fmtMin(a.e-a.s):'';
  const sub=a=>`${a.note?`<span class="mut">${esc(a.note)}</span><br>`:''}${(a.items||[]).length?`<span class="mut">Plan: ${a.items.map(id=>(item(id)||{}).title).filter(Boolean).map(esc).join(', ')}</span>`:''}`;
  const hdr=`<div class="pnl-h" style="margin:0 0 6px"><h3 style="margin:0">Agenda</h3><span class="mut" style="font-size:13px">${ds.agendaAt||ds.createdAt?'bijgewerkt '+esc(new Date(ds.agendaAt||ds.createdAt).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})):''}</span></div>`;
  const big=(a,lbl,line)=>`<div class="agnow"><p class="kick" style="margin:0 0 2px">${lbl}</p><p style="margin:0"><b>${esc(a.title)}</b></p><p class="agt">${line}</p>${sub(a)}</div>`;
  let h=hdr;
  cur.forEach(a=>{h+=big(a,'Nu bezig',a.e!=null&&a.e>a.s?`nog ${fmtMin(a.e-now)} · tot ${esc(a.end)}`:`begon om ${esc(a.time)}`)});
  if(nxt)h+=big(nxt,'Volgende',`${esc(nxt.time)} · over ${fmtMin(nxt.s-now)}${dur(nxt)?' · duurt '+dur(nxt):''}`);
  else if(!cur.length)h+=`<p class="agnone">${fut.length?'Geen afspraken meer onder werktijd.':'Geen afspraken meer vandaag.'}</p>`;
  const rest=fut.filter(a=>a!==nxt);
  if(rest.length)h+=`<ul class="ag agl">${rest.map(a=>`<li><span class="tm2">${esc(a.time)}</span><span>${esc(a.title)}${dur(a)?` <span class="mut">· ${dur(a)}</span>`:''}${!a.nw&&(a.note||(a.items||[]).length)?'<br>'+sub(a):''}</span></li>`).join('')}</ul>`;
  if(done)h+=`<p class="mut" style="margin:8px 0 0;font-size:13px">${done} ${done===1?'afspraak':'afspraken'} geweest</p>`;
  return h}
const agendaCard=()=>dagstart()?`<div class="box agbox" id="agbox">${agendaInner()}</div>`:'';
setInterval(()=>{const el=document.getElementById('agbox');if(el)el.innerHTML=agendaInner()},30000);
function dsCard(){
  const ds=dagstart();if(!ds)return '';const p=prioItem();
  const ids=[...(ds.vandaag||[]),...(ds.elevation?[ds.elevation.id]:[])].filter((x,k,a)=>a.indexOf(x)===k);
  const dsv=ids.map(item).filter(i=>i&&isOpen(i)&&!isTodayI(i)),dsp=ds.prio&&item(ds.prio.id),ev=ds.elevation&&item(ds.elevation.id);
  const av=[...(ds.avondprio?[ds.avondprio.id]:[]),...(ds.avond||[])].filter((x,k,a)=>a.indexOf(x)===k).map(item).filter(i=>i&&isOpen(i)),avp=ds.avondprio&&item(ds.avondprio.id);
  if(!(ev&&isOpen(ev))&&!(ds.signalen||[]).length)return '';
  return `<details class="box acc" data-keep="dagstart" ${dop('dagstart',!ds.applied)}><summary><span class="kick">Signalen uit de dagstart${ds.createdAt?' · '+esc((x=>new Date(x).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}))(ds.createdAt)):''}${ds.applied?' · overgenomen':''}</span></summary>
  ${ev&&isOpen(ev)?`<p style="margin:8px 0 0"><b>Elevation hour:</b> ${esc(ev.title)}${ds.elevation.why?`<br><span class="mut">${esc(ds.elevation.why)}</span>`:''}</p>`:''}
  ${(ds.signalen||[]).length?`<ul class="sig">${ds.signalen.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
  </details>`;
}
const DQ_AM=[['dankbaar','Waar ben ik dankbaar voor?'],['onething','Wat is mijn One Thing voor vandaag?'],['drie','Wat zijn de drie overige belangrijke taken voor vandaag?'],['elevation','Wat is mijn intentie voor het elevation hour? Welke bottleneck pak ik aan en welke output wil ik aan het eind hebben?']];
const DQ_PM=[['morgen','Wat zijn mijn 3 prioriteiten voor morgen?'],['bijdrage','Hoe hebben mijn acties bijgedragen aan mijn lange termijn doelen?'],['hoogte','Wat zijn de hoogtepunten van mijn dag?'],['geleerd','Wat heb ik vandaag geleerd?'],['minst','Wat is het minst belangrijke ding dat ik vandaag gedaan heb?'],['beter','Wat kan ik morgen beter doen? Observe, orient, decide, act.']];
const habits=()=>S.meta.find(m=>m.id==='habits')||{id:'habits',list:[]};
const dagId=d=>'dag-'+(d||TODAY());
const dagDoc=d=>S.meta.find(m=>m.id===dagId(d))||{id:dagId(d),date:d||TODAY(),answers:{},habits:{}};
async function dagSave(p,day){const d=dagDoc(day);await save('meta',{...d,...p,createdAt:d.createdAt||Date.now()},false,true);render()}
function dqSave(k,v){const d=dagDoc();forget('dq-'+k);dagSave({answers:{...(d.answers||{}),[k]:v}})}
function dqVoorstel(){const ds=dagstart();if(!ds)return {};const v={...(ds.vragen||{})};
  const pr=ds.prio&&item(ds.prio.id);if(!v.onething&&pr)v.onething=pr.title+(ds.prio.why?'. '+ds.prio.why:'');
  if(!v.drie){const t=(ds.vandaag||[]).filter(id=>!ds.prio||id!==ds.prio.id).map(item).filter(Boolean).slice(0,3).map((i,k)=>(k+1)+'. '+i.title);if(t.length)v.drie=t.join('\n')}
  const ev=ds.elevation&&item(ds.elevation.id);if(!v.elevation&&ev)v.elevation=ev.title+(ds.elevation.why?'. '+ds.elevation.why:'');return v}
function habRun(hid){const on=d=>!!(dagDoc(d).habits||{})[hid];const day=k=>{const d=new Date();d.setDate(d.getDate()-k);return ymd(d)};
  let cur=0,k=on(day(0))?0:1;while(k<400&&on(day(k))){cur++;k++}
  let best=0,run=0;for(let j=365;j>=0;j--){if(on(day(j))){run++;best=Math.max(best,run)}else run=0}
  let n30=0;for(let j=0;j<30;j++)if(on(day(j)))n30++;return {cur,best,n30}}
function habGrid(hid,n){let h='';for(let k=n-1;k>=0;k--){const d=new Date();d.setDate(d.getDate()-k);const v=ymd(d);h+=`<i class="${(dagDoc(v).habits||{})[hid]?'on':''} ${k===0?'td':''}" title="${esc(fmtD(v))}"></i>`}return h}
function habDots(hid){let h='';for(let k=6;k>=1;k--){const d=new Date();d.setDate(d.getDate()-k);const v=ymd(d);h+=`<i class="${(dagDoc(v).habits||{})[hid]?'on':''}" data-a="habDot" data-id="${esc(hid)}" data-d="${v}" title="${esc(d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'short'}))}: klik om af te vinken of terug te zetten"></i>`}return h}
function habStreak(hid){let n=0;for(let k=1;k<=7;k++){const d=new Date();d.setDate(d.getDate()-k);if((dagDoc(ymd(d)).habits||{})[hid])n++}return n}
const dagNoteId=d=>'dag-'+(d||TODAY());
function dagTemplate(){const d=dagDoc(),a=d.answers||{},vs=dqVoorstel();const v=k=>(a[k]||vs[k]||'').trim();
  const sec=([k,l])=>'### '+l+(v(k)?'\n\n'+v(k):'');
  return '## Daily start\n\n'+DQ_AM.map(sec).join('\n\n')+'\n\n## Daily review\n\n'+DQ_PM.map(sec).join('\n\n')}
async function dagOpen(){const id=dagNoteId();if(!note(id)){const now=Date.now(),body=dagTemplate();
    await save('notes',{id,title:'Daily '+new Date().toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}),para:'dagboek',project:null,tags:['daily'],assets:[],snippet:plainOf(body).slice(0,300),source:'daily',status:'open',createdAt:now,updatedAt:now,bodyAt:now});
    if(db)await db.collection('notebody').doc(id).set({id,body,updatedAt:now})}
  peekNote(id)}
function dagCard(){const hd=S.habDay||TODAY(),d=dagDoc(hd),H=habits().list||[],uur=new Date().getHours(),dn=note(dagNoteId());
  const wk=S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar'),kw=S.goals.filter(g=>g.horizon==='kwartaal'&&g.status!=='klaar');
  const done=H.filter(h=>(d.habits||{})[h.id]).length,pm=uur>=15;
  return `<div class="box dag"><div class="pnl-h" style="margin:0 0 6px"><h3 style="margin:0">${pm?'Daily review':'Daily start'}</h3>${H.length?`<span class="mut" style="font-size:13px">habits ${S.habDay?'gisteren ':''}${done}/${H.length}</span>`:''}</div>
  ${kw.length||wk.length?`<div class="dagdoel">${kw.map(g=>`<p style="margin:0 0 4px"><span class="mut">Kwartaal</span> ${esc(g.title)}${num(g.kpiTarget)!=null?` <span class="mut">(${esc(g.kpiNow??0)} van ${esc(g.kpiTarget)})</span>`:''}</p>`).join('')}${wk.length?`<p style="margin:0"><span class="mut">Week</span> ${wk.map(g=>esc(g.title)).join(' · ')}</p>`:''}</div>`:''}
  ${S.habDay?`<p class="habyd">Je vinkt nu habits van gisteren af (${esc(new Date(hd+'T12:00').toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}).</p>`:''}<div class="hab">${H.map(h=>{const on=!!(d.habits||{})[h.id];return `<span class="habw"><button type="button" class="habi ${on?'on':''}" data-a="habit" data-id="${esc(h.id)}" aria-pressed="${on}"><span class="hk"></span>${esc(h.title)}</button><span class="hdots" title="Afgelopen 6 dagen">${habDots(h.id)}</span>${(r=>r.cur>=2?`<span class="hstr" title="Dagen op rij">🔥 ${r.cur}</span>`:'')(habRun(h.id))}${S.habEdit?`<button type="button" class="ghost hdel" data-a="habDel" data-id="${esc(h.id)}" aria-label="Verwijder ${esc(h.title)}">×</button>`:''}</span>`}).join('')}
  ${S.habEdit?`<form class="add" data-f="habit"><input id="hab-new" placeholder="Habit" aria-label="Nieuwe habit"><button>Toevoegen</button></form>`:''}</div>
  <div class="ctl" style="margin-top:4px"><button class="${dn?'':'pri'}" data-a="dagOpen">${dn?'Open je daily':pm?'Start je daily review':'Start je daily'}</button><button type="button" class="ghost" data-a="habEdit">${S.habEdit?'Klaar':H.length?'Habits aanpassen':'+ Habit'}</button>${H.length&&!S.habEdit?`<button type="button" class="ghost" data-a="habYday">${S.habDay?'Terug naar vandaag':'Gisteren bijwerken'}</button>`:''}</div>
  ${dn&&dn.snippet?`<p class="mut" style="margin:8px 0 0;font-size:13px">${esc(dn.snippet.slice(0,140))}…</p>`:''}</div>`}
function dagStrip(){const hd=S.habDay||TODAY(),d=dagDoc(hd),H=habits().list||[],dn=note(dagNoteId()),done=H.filter(h=>(d.habits||{})[h.id]).length;
  return `<div class="dstrip"><div class="dsl"><b>Dag afsluiten</b><span class="mut">${H.length?(S.habDay?'habits gisteren ':'habits ')+done+'/'+H.length:'nog geen habits'}</span></div>
  <div class="dsh">${H.map(h=>{const on=!!(d.habits||{})[h.id];return `<button type="button" class="habi sm ${on?'on':''}" data-a="habit" data-id="${esc(h.id)}" aria-pressed="${on}"><span class="hk"></span>${esc(h.title)}</button>`}).join('')}</div>
  <div class="dsa"><button class="sm ${dn?'':'pri'}" data-a="dagOpen">${dn?'Open daily review':'Schrijf daily review'}</button>${H.length?`<button type="button" class="sm ghost" data-a="habYday" title="${S.habDay?'Terug naar de habits van vandaag':'Habits van gisteren alsnog afvinken'}">${S.habDay?'Vandaag':'Gisteren'}</button>`:''}</div></div>`}
const YAY={prio:[['🎉','Prio gedaan. Lekker bezig!'],['🙌','Die staat. De rest van vandaag is bonus.'],['☕','Prio afgetikt. Koffie verdiend.'],['💪','Belangrijkste klus van vandaag: geregeld.'],['🚀','Zo, die is van tafel. Door naar het leuke werk.'],['🏆','Missie van vandaag geslaagd.'],['✨','Prio klaar. Alles hierna is winst.']],
  vrij:[['🌞','Dagprio gedaan. De rest van de dag is van jou.'],['🚲','Eigen ding geleverd. Tijd voor buiten.'],['⭐','Weer een stap verder met je eigen ding.'],['😎','Dagprio klaar. Vrije dag goed besteed.'],['🔥','Ook op je vrije dag geleverd. Sterk.']],
  avond:[['🌙','Avondprio gedaan. Nu lekker achterover.'],['🍷','Eigen werk gedaan. Die heb je verdiend.'],['🛋️','Avondprio staat. Bank is vrij.'],['⭐','Weer een stap verder met je eigen ding.'],['🌆','Avond goed besteed. Top!'],['🔥','Ook na werktijd geleverd. Sterk.'],['😎','Avondprio klaar. Rest van de avond is van jou.']]};
function yayBox(i,k){const T0=TODAY(),L=k==='avond'&&isVrij()?YAY.vrij:YAY[k],y=L[([...T0].reduce((a,c)=>a+c.charCodeAt(0),0)+(k==='avond'?3:0))%L.length],fresh=i.doneAt&&Date.now()-i.doneAt<8000;
  return `<div class="prio prio-ok${k==='avond'?' avp':''}">${fresh?`<div class="confetti" aria-hidden="true">${Array.from({length:18},(_,n)=>`<i style="--x:${(n*37%100)-50}px;--r:${n*47%360}deg;--d:${(n%6)*60}ms;--c:${['var(--acc)','#E8C547','#D9654B','#4B8FD9','#7A6FB0'][n%5]}"></i>`).join('')}</div>`:''}<span class="yay-e${fresh?' pop':''}" aria-hidden="true">${y[0]}</span><div><p class="kick" style="margin:0 0 4px">${k==='avond'?AVL():'Prio van vandaag'}</p><h2 style="margin:0 0 4px">${esc(y[1])}</h2><p class="mut" style="margin:0"><s>${esc(i.title)}</s>${parOf(i)?' · subtaak van '+esc(parOf(i).title):''}${i.doneAt?' · afgevinkt om '+esc(new Date(i.doneAt).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})):''}</p></div></div>`}
/* Vandaag: één lijst op tijd, Over tijd met Herplannen, tijdlijn rechts */
const BLOK0=/niet beschikbaar|geen afspraken|deep ?focus|focus ?blok|focustijd|werkblok/i;
const isBlok=t=>{t=String(t||'').trim();if(BLOK0.test(t))return true;const x=setting().blokken;return Array.isArray(x)&&x.some(w=>w&&t.toLowerCase().includes(String(w).toLowerCase()))};
const tomorrow=()=>{const d=new Date();d.setDate(d.getDate()+1);return ymd(d)};
const dsOf=d=>S.meta.find(m=>m.id==='dagstart-'+d);
const agendaRaw=d=>{const ds=dsOf(d);if(ds&&Array.isArray(ds.agenda))return ds.agenda;const y=dsOf(TODAY());if(d===tomorrow()&&y&&Array.isArray(y.agendaMorgen))return y.agendaMorgen;const w=S.meta.find(m=>m.id==='agenda-week'),x=w&&w.days&&w.days[d];return Array.isArray(x)?x:null};
const agendaOf=d=>(agendaRaw(d)||[]).filter(a=>a&&a.title!=='Na werktijd'&&!isBlok(a.title)&&hm(a.time)!=null);
function routOn(i,d){const T=TODAY();if(!i.plan)return d===T;if(i.plan===d)return true;if(i.plan>d||!i.repeat)return false;
  if(d===T)return nextDate(i.repeat,null,true)===T;return i.plan<=T&&nextDate(i.repeat,T)===d}
const dayItems=d=>open().filter(i=>(i.kind==='taak'||i.kind==='uitgezet')&&(d===TODAY()?isTodayI(i):(i.plan===d||i.day===d)));
const routinesOn=d=>open().filter(i=>i.kind==='routine'&&routOn(i,d));
const overTijd=()=>open().filter(i=>vis(i)&&!i.kr&&isLate(i)&&!isTodayI(i)).sort((a,b)=>((a.plan||a.due||'')<(b.plan||b.due||'')?1:-1)||sorter(a,b));
const tMin=i=>hm(i.time);
const byTime=(a,b)=>(tMin(a)??9999)-(tMin(b)??9999)||sorter(a,b);
const hhmm=m=>pad(Math.floor(m/60))+':'+pad(m%60);
function dayLoad(items,top){const now=new Date(),nm=now.getHours()*60+now.getMinutes(),end=top?22*60:17*60;
  const free0=Math.max(0,end-Math.max(nm,top?nm:8*60));
  const meet=agendaOf(TODAY()).reduce((n,a)=>{const s=hm(a.time),e=hm(a.end)??s+30;const s2=Math.max(s,nm),e2=Math.min(e,end);return n+Math.max(0,e2-s2)},0);
  const plan=items.reduce((n,i)=>n+(+i.dur||0),0),zonder=items.filter(i=>!i.dur).length;
  return {plan,free:Math.max(0,free0-meet),zonder,end}}
function dsLine(){const ds=dagstart(),DP=dsProps();if(!ds)return '';const n=DP.w.length+DP.e.length,sg=(ds.signalen||[]).length;
  if(ds.applied&&!sg)return '';
  const bits=[n?n+(n===1?' taak':' taken'):''].filter(Boolean);
  const head=`<span class="kick">✦ Dagstart${ds.createdAt?' '+esc(new Date(ds.createdAt).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})):''}</span><span class="dsl-t">${bits.length&&!ds.applied?'Voorstel: '+esc(bits.join(' en ')):ds.applied?'Overgenomen':'Geen voorstel'}${sg?` · <a href="#daily">${sg} ${sg===1?'signaal':'signalen'}</a>`:''}</span>`;
  if(ds.applied||!n)return `<div class="dsline">${head}</div>`;
  return `<details class="dsline" data-keep="dsline" ${dop('dsline',false)}><summary>${head}<button class="sm pri" data-a="dsApply">Alles overnemen</button></summary>
  ${false?`<div class="dsrow"><span class="kick">Prio</span><b>${esc(DP.p.title)}</b>${DP.why?`<span class="mut">${esc(DP.why)}</span>`:''}<span class="ctl"><button class="sm" data-a="prio" data-id="${esc(DP.p.id)}">Maak prio</button><button class="sm ghost" data-a="dsSkip" data-id="${esc(DP.p.id)}">Niet</button></span></div>`:''}
  ${DP.w.length?list(DP.w,['today','dsSkip'],'',{prop:true}):''}${DP.e.length?`<p class="kick" style="margin:8px 0 0">${isVrij()?'Vrije dag':'Na werktijd'}</p>${list(DP.e,['today','dsSkip'],'',{prop:true})}`:''}</details>`}
function lateBlock(L,key,openDef){if(!L.length)return '';const all=S.lateAll===key,V=all?L:L.slice(0,5);
  return `<details class="sec-d late-d" data-keep="${key}" ${dop(key,openDef)}><summary class="sec"><h2>Over tijd</h2><span class="mut">${L.length}</span><button class="sm ghost herpl" data-a="herplan" data-k="${key}">Herplannen</button></summary>${list(V,['today','morgen','volgweek'],'',{drag:true})}${L.length>5?`<button class="ghost sm lmore" data-a="lateAll" data-k="${key}">${all?'Minder tonen':'Nog '+(L.length-5)+' tonen'}</button>`:''}</details>`}
const NARROW=()=>matchMedia('(max-width:700px)').matches;
const NUV=(()=>{const d=NARROW()?'lijst':'tijdlijn';try{return localStorage.getItem('mos-nuview')||d}catch(e){return d}})();
function vNu(){
  const T0=TODAY(),eve=new Date().getHours()>=17,vrij=isVrij(),top=eve||vrij;
  const all=dayItems(T0),R=routinesOn(T0),p=prioItem(),av=avondItem(),timed=i=>tMin(i)!=null;
  const pin=(arr,x)=>arr.filter(i=>i!==x),DP=dsProps();
  const lateAll=overTijd(),lateW=lateAll.filter(i=>!isEigen(i)),lateE=lateAll.filter(isEigen);
  const pdone=!p&&S.items.find(i=>i.prio===T0&&i.status==='klaar'),avdone=!av&&S.items.find(i=>i.avond===T0&&i.status==='klaar'&&isEigen(i));
  const prioCard=p?`<div class="prio"><p class="kick" style="color:var(--acc)">Prio van vandaag${p.time?' · '+esc(p.time):''}</p><h2><span class="mk">${esc(p.title)}</span></h2>${subOf(p,'blk')}${subTree(p,0)}<div class="ctl"><button data-a="openit" data-id="${esc(p.id)}">Open</button><button data-a="done" data-id="${esc(p.id)}">Prio klaar</button></div></div>`
    :pdone?yayBox(pdone,'prio'):DP.p?`<div class="prio0 dsprio"><p class="kick" style="margin:0 0 4px">✦ Voorstel prio van de dagstart</p><p style="margin:0"><b>${esc(DP.p.title)}</b>${subOf(DP.p,'blk')}${DP.why?`<br><span class="mut">${esc(DP.why)}</span>`:''}</p><div class="ctl" style="margin-top:8px"><button class="pri sm" data-a="prio" data-id="${esc(DP.p.id)}">Maak prio</button><button class="sm ghost" data-a="dsSkip" data-id="${esc(DP.p.id)}">Niet</button></div></div>`
    :`<p class="prio0"><b>Nog geen prio.</b> <span class="mut">Geef één taak hieronder Prio.</span></p>`;
  const avCard=av?`<div class="prio avp"><p class="kick">${AVL()}${av.time?' · '+esc(av.time):''}</p><h2><span class="mk">${esc(av.title)}</span></h2>${subOf(av,'blk')}${subTree(av,0)}<div class="ctl"><button data-a="openit" data-id="${esc(av.id)}">Open</button><button data-a="done" data-id="${esc(av.id)}">${AVL()} klaar</button></div></div>`:avdone?yayBox(avdone,'avond'):'';
  const ehd=inVak(T0)?'Vakantie':vrij?'Vrije dag':'Na werktijd';
  const dl={drag:true,tcol:true};
  let left='',cnt=0;
  if(!top){
    const laat=i=>timed(i)&&(tMin(i)??0)>=17*60,dagI=all.filter(i=>(!isEigen(i)||timed(i))&&!laat(i));
    const main=pin([...dagI,...R.filter(i=>!laat(i))].sort(byTime),p),eU=pin([...all.filter(laat),...R.filter(laat)].sort(byTime).concat(all.filter(i=>isEigen(i)&&!timed(i)).sort(sorter)),av);
    cnt=all.length;
    const ld=dayLoad(dagI,false);
    left=`${prioCard}${dsLine()}${lateBlock(lateAll,'late',true)}
    <div class="sec"><h2>Vandaag</h2><span class="mut">${loadTxt(ld,main.filter(i=>i.kind!=='routine').length)}</span></div>
    ${list(main,i=>i.kind==='routine'?[]:isEigen(i)?['avond','untoday']:['prio','untoday'],'Nog niets op vandaag. Sleep een taak uit Over tijd of zet er een op vandaag.',dl)}
    <div class="sec"><h2>${ehd}</h2><span class="mut">${eU.length||''}</span></div>${avCard}${list(eU,i=>i.kind==='routine'?[]:isEigen(i)?['avond','untoday']:['prio','untoday'],av?'':'Niets gepland voor na werktijd.',dl)}`;
  }else{
    const Re=vrij?R:R.filter(i=>(tMin(i)??0)>=17*60),Rw=R.filter(i=>!Re.includes(i)),laat=i=>!vrij&&timed(i)&&(tMin(i)??0)>=17*60,eAll=pin([...all.filter(i=>isEigen(i)||laat(i)),...Re].sort(byTime),av),w=pin([...all.filter(i=>!isEigen(i)&&!laat(i)),...Rw].sort(byTime),p);
    cnt=eAll.length;
    const ld=dayLoad(all.filter(i=>isEigen(i)||laat(i)),true);
    left=`${eve?dagStrip():''}${avCard}${dsLine()}${lateBlock(lateE,'latee',true)}
    <div class="sec"><h2>${ehd}</h2><span class="mut">${loadTxt(ld,eAll.filter(i=>i.kind!=='routine').length)}</span></div>
    ${list(eAll,i=>i.kind==='routine'?[]:isEigen(i)?['avond','untoday']:['prio','untoday'],av?'':vrij?'Niets gepland voor je vrije dag.':'Niets gepland voor na werktijd.',dl)}
    <div class="sec evwerk"><h2>Werk</h2><span class="mut">${vrij?'voor je volgende werkdag':'wat er nog openstaat'}${w.length?' · '+w.length:''}</span></div>${prioCard}
    ${lateBlock(lateW,'latew',false)}${list(w,i=>i.kind==='routine'?[]:['prio','untoday'],'',dl)}`;
  }
  const nv=S.nuView||NUV,seg=`<span class="vhr"><span class="mut">${esc(new Date().toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}</span><span class="seg" role="group" aria-label="Weergave"><button class="sm ${nv==='lijst'?'on':''}" data-a="nuView" data-k="lijst">Lijst</button><button class="sm ${nv!=='lijst'?'on':''}" data-a="nuView" data-k="tijdlijn">Tijdlijn</button></span></span>`;
  if(nv!=='lijst'){const ld=dayLoad(top?all.filter(isEigen):all.filter(i=>!isEigen(i)||timed(i)),top),n=all.filter(i=>i.kind!=='routine').length;
    return `<div class="vh"><h1>Vandaag</h1>${seg}</div><div class="nutl">${top?(eve?dagStrip():'')+avCard:prioCard}${dsLine()}</div>
    <div class="agbar"><span class="mut nuload">${loadTxt(ld,n)}</span><span class="topsp"></span>${agPlanBtn([T0])}</div>${agBody([T0])}`}
  return `<div class="vh"><h1>Vandaag</h1>${seg}</div>
  <div class="grid nu nulist"><div class="nul">${left}</div>
  <aside>${chatCard('alles','Vraag Claude','Bijvoorbeeld: wat moet ik vandaag eerst doen?',{compact:true})}</aside></div>`;
}
function loadTxt(ld,n){const parts=[n+(n===1?' taak':' taken')];if(ld.plan)parts.push(fmtMin(ld.plan)+' gepland');
  if(ld.plan>ld.free&&ld.plan>0)parts.push(`<span class="vol">te vol: ${fmtMin(ld.plan)} in ${fmtMin(ld.free)} vrije tijd tot ${hhmm(ld.end)}</span>`);
  else if(ld.free)parts.push(fmtMin(ld.free)+' vrij tot '+hhmm(ld.end));
  if(ld.zonder)parts.push(ld.zonder+' zonder duur');return parts.join(' · ')}
/* Tijdlijn */
const TLH0=6,TLH1=23,TLPX=1.5;
function tlEvents(d){const ev=[];
  if(agendaRaw(d))agendaOf(d).forEach(a=>{const s=hm(a.time),e=hm(a.end);ev.push({k:'ag',s,e:e!=null&&e>s?e:s+30,t:a.title})});
  [...dayItems(d),...routinesOn(d)].filter(i=>tMin(i)!=null).forEach(i=>{const s=tMin(i);ev.push({k:i.kind==='routine'?'rout':'task',s,e:s+(+i.dur||30),t:i.title,i})});
  ev.sort((a,b)=>a.s-b.s||b.e-a.e);
  let grp=[],gEnd=-1;const flush=()=>{const n=Math.max(...grp.map(x=>x.lane))+1;grp.forEach(x=>x.n=n);grp=[]};
  for(const x of ev){if(x.s>=gEnd&&grp.length)flush();const used=grp.filter(y=>y.e>x.s).map(y=>y.lane);let l=0;while(used.includes(l))l++;x.lane=l;grp.push(x);gEnd=Math.max(gEnd,x.e)}
  if(grp.length)flush();return ev}
function tlCard(){const T0=TODAY(),mo=tomorrow(),d=S.tlDay===mo?mo:T0,H=(TLH1-TLH0)*60*TLPX;
  const y=m=>Math.max(0,(m-TLH0*60)*TLPX);
  let h='';for(let k=TLH0;k<=TLH1;k++)h+=`<div class="tlh" style="top:${y(k*60)}px"><span>${pad(k)}:00</span></div>`;
  const now=new Date(),nm=now.getHours()*60+now.getMinutes();
  if(d===T0&&nm>=TLH0*60&&nm<=TLH1*60)h+=`<div class="tlnow" style="top:${y(nm)}px"></div>`;
  for(const x of tlEvents(d)){const top=y(x.s),ht=Math.max(18,(x.e-x.s)*TLPX-2),i=x.i;
    const pos=`top:${top}px;height:${ht}px;left:calc(46px + (100% - 50px) * ${x.lane} / ${x.n});width:calc((100% - 50px) / ${x.n} - 3px)`;
    if(x.k==='ag')h+=`<div class="tle ag" style="${pos}" title="${esc(x.t)} ${hhmm(x.s)}-${hhmm(x.e)}"><span class="tlt">${esc(x.t)}</span><span class="tlm">${hhmm(x.s)}-${hhmm(x.e)}</span></div>`;
    else h+=`<div class="tle ${x.k} tp${x.k==='task'&&i.pri&&i.pri<4?i.pri:4}${ht<30?' sm':''}" style="${pos}" data-tl="${esc(i.id)}" data-d="${d}" title="${esc(i.title)}"><button class="cb p${i.pri&&i.pri<4?i.pri:4}" data-a="done" data-id="${esc(i.id)}" aria-label="Afronden: ${esc(i.title)}"></button><span class="tlt">${esc(i.title)}</span><span class="tlm">${hhmm(x.s)}${x.k==='task'?'-'+hhmm(x.e):''}</span>${x.k==='task'?'<i class="tlr" aria-hidden="true"></i>':''}</div>`}
  const noAg=d===mo&&!agendaRaw(d),nx=d===T0?agendaOf(T0).map(a=>({...a,s:hm(a.time)})).filter(a=>a.s>nm).sort((a,b)=>a.s-b.s)[0]:null;
  return `<div class="box tlbox"><div class="pnl-h" style="margin:0 0 8px"><h3 style="margin:0">Tijdlijn</h3><span class="seg"><button class="sm ${d===T0?'on':''}" data-a="tlDay" data-k="0">Vandaag</button><button class="sm ${d===mo?'on':''}" data-a="tlDay" data-k="1">Morgen</button></span></div>
  ${nx?`<p class="tlnext"><span class="kick">Volgende</span> <b>${esc(nx.title)}</b> <span class="mut">${esc(nx.time)} · over ${fmtMin(nx.s-nm)}</span></p>`:''}<div class="tlw" id="tlw"><div class="tl" id="tl" data-d="${d}" style="height:${H}px">${h}<div class="tlg" id="tlg" hidden></div></div></div>
  <p class="mut tlhint">${noAg?'Afspraken van morgen komen met de dagstart of het inbox sorteren van vandaag. ':''}Sleep een taak hierheen voor een tijd, versleep hem om te schuiven en trek aan de onderkant voor de duur.</p></div>`}
const pxOf=el=>{const x=el&&el.closest&&el.closest('[data-px]');return x?+x.dataset.px:TLPX};
const tlMinAt=(tl,clientY)=>{const r=tl.getBoundingClientRect(),P=pxOf(tl);return Math.max(TLH0*60,Math.min(TLH1*60-15,Math.round(((clientY-r.top)/P+TLH0*60)/15)*15))};
async function tlSet(id,d,p){const i=item(id);if(!i)return;const T0=TODAY(),q={...p};
  if(d&&i.plan!==d&&i.day!==d){q.plan=d;if(d===T0&&(i.kind==='taak'||i.kind==='uitgezet'))q.day=T0;else if(i.day&&i.day!==d){q.day=null;q.prio=null;q.avond=null}}
  else if(d===T0&&!isTodayI(i)&&(i.kind==='taak'||i.kind==='uitgezet')){q.plan=d;q.day=T0}
  await patch('items',id,q)}
let TLD=null;
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('.tle[data-tl]');if(!el||e.button!==0||e.target.closest('.cb'))return;
  const rout=el.classList.contains('rout'),col=el.closest('.tl'),cols=col&&col.classList.contains('agc')?[...document.querySelectorAll('.tl.agc')]:null;TLD={el,id:el.dataset.tl,d:el.dataset.d,rz:!rout&&!!e.target.closest('.tlr'),fixed:rout,y0:e.clientY,x0:e.clientX,top0:el.offsetTop,h0:el.offsetHeight,moved:false,col,cols,px:pxOf(el)};
  try{el.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!TLD)return;const dy=e.clientY-TLD.y0;if(Math.abs(dy)>4||Math.abs(e.clientX-TLD.x0)>6)TLD.moved=true;if(!TLD.moved||TLD.fixed)return;
  const P=TLD.px,q=15*P,snap=v=>Math.round(v/q)*q,el=TLD.el,m=el.querySelector('.tlm');
  if(TLD.rz){const hh=Math.max(q,snap(TLD.h0+2+dy))-2;el.style.height=hh+'px';const s=Math.round(el.offsetTop/P)+TLH0*60;if(m)m.textContent=hhmm(s)+'-'+hhmm(s+Math.round((hh+2)/P/15)*15)}
  else{const tp=Math.max(0,snap(TLD.top0+dy));el.style.top=tp+'px';const s=Math.round(tp/P)+TLH0*60,i=item(TLD.id);if(m)m.textContent=hhmm(s)+'-'+hhmm(s+(+((i||{}).dur)||30));
    if(TLD.cols){const c=TLD.cols.find(c=>{const r=c.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right});if(c){el.style.transform=`translateX(${c.getBoundingClientRect().left-TLD.col.getBoundingClientRect().left}px)`;TLD.d2=c.dataset.d}}}
  el.classList.add('drag')});
document.addEventListener('pointerup',e=>{if(!TLD)return;const t=TLD;TLD=null;if(!t.moved){openItem(t.id);return}if(t.fixed){render();return}
  if(t.rz){const dur=Math.max(15,Math.round((t.el.offsetHeight+2)/t.px/15)*15);patch('items',t.id,{dur});toast('Duur: '+durL(dur)+'.')}
  else{const s=Math.round(t.el.offsetTop/t.px/15)*15+TLH0*60,d=t.d2||t.d;tlSet(t.id,d,{time:hhmm(s)});toast('Verplaatst naar '+(d!==t.d?dLabel(d).toLowerCase()+' ':'')+hhmm(s)+'.')}});
document.addEventListener('pointercancel',()=>{if(TLD){TLD=null;render()}});
document.addEventListener('dragstart',e=>{const r=e.target.closest&&e.target.closest('li.tr[draggable],.agt[draggable]');if(!r)return;e.dataTransfer.setData('text/x-mos',r.dataset.open);e.dataTransfer.effectAllowed='move';document.body.classList.add('dragging')});
document.addEventListener('dragend',()=>{document.body.classList.remove('dragging');document.querySelectorAll('.tlg').forEach(g=>g.hidden=true);document.querySelectorAll('.agadc.over').forEach(x=>x.classList.remove('over'))});
document.addEventListener('dragover',e=>{if(!e.target.closest||!e.dataTransfer.types.includes('text/x-mos'))return;const adc=e.target.closest('.agadc');
  if(adc){e.preventDefault();e.dataTransfer.dropEffect='move';document.querySelectorAll('.agadc.over').forEach(x=>{if(x!==adc)x.classList.remove('over')});adc.classList.add('over');return}
  const tl=e.target.closest('.tl');if(!tl)return;e.preventDefault();e.dataTransfer.dropEffect='move';
  document.querySelectorAll('.tlg').forEach(x=>{if(x.parentNode!==tl)x.hidden=true});document.querySelectorAll('.agadc.over').forEach(x=>x.classList.remove('over'));
  const g=tl.querySelector('.tlg'),m=tlMinAt(tl,e.clientY);if(g){g.hidden=false;g.style.top=((m-TLH0*60)*pxOf(tl))+'px';g.textContent=hhmm(m)}});
document.addEventListener('dragleave',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('tl')){const g=t.querySelector('.tlg');if(g)g.hidden=true}});
document.addEventListener('drop',e=>{const adc=e.target.closest&&e.target.closest('.agadc');if(adc){const id=e.dataTransfer.getData('text/x-mos'),i=item(id);if(!i)return;e.preventDefault();adc.classList.remove('over');tlSet(id,adc.dataset.d,{time:null});toast(i.title+' op '+dLabel(adc.dataset.d).toLowerCase()+'.');return}
  const tl=e.target.closest&&e.target.closest('.tl');if(!tl)return;const id=e.dataTransfer.getData('text/x-mos');if(!id)return;e.preventDefault();
  const i=item(id),m=tlMinAt(tl,e.clientY);if(!i)return;tlSet(id,tl.dataset.d,{time:hhmm(m),...(i.dur?{}:{dur:30})});toast(i.title+(tl.dataset.d!==TODAY()?' '+dLabel(tl.dataset.d).toLowerCase():'')+' om '+hhmm(m)+'.')});

/* Agenda: week of 3 dagen */
const agWeek=()=>S.meta.find(m=>m.id==='agenda-week');
const addD=(d,n)=>{const x=pd(d);x.setDate(x.getDate()+n);return ymd(x)};
const isVrijD=d=>vrijeDagen().includes(pd(d).getDay())||inVak(d);
const AGM=(()=>{try{return localStorage.getItem('mos-agmode')||'week'}catch(e){return 'week'}})();
const agModeNow=()=>{const m=S.agMode||AGM;return NARROW()?(m==='week'?'3':m):(m==='1'?'3':m)};
function agDays(){const mode=agModeNow(),f=S.agFrom||TODAY();if(mode==='1')return [f];if(mode==='3')return [f,addD(f,1),addD(f,2)];const x=pd(f),off=(x.getDay()+6)%7;const m=addD(f,-off);return [...Array(7)].map((_,n)=>addD(m,n))}
function routOcc(i,d){const T=TODAY();if(d<T)return false;if(d===T)return routOn(i,d);if(!i.repeat)return i.plan===d;if(i.plan===d)return true;if(i.plan&&i.plan>d)return false;
  let x=i.plan||T,g=0;while(x&&x<d&&g++<400){const n=nextDate(i.repeat,x);if(!n||n<=x)return false;x=n}return x===d}
function agEvents(d){const ev=[],T=TODAY();
  agendaOf(d).forEach(a=>{const s=hm(a.time),e=hm(a.end);ev.push({k:'ag',s,e:e!=null&&e>s?e:s+30,t:a.title})});
  (d<T?[]:dayItems(d)).filter(i=>tMin(i)!=null).forEach(i=>{const s=tMin(i);ev.push({k:'task',s,e:s+(+i.dur||30),t:i.title,i})});
  S.items.filter(i=>i.status==='klaar'&&!i.kr&&i.kind!=='routine'&&tMin(i)!=null&&i.plan===d).forEach(i=>{const s=tMin(i);ev.push({k:'task done',s,e:s+(+i.dur||30),t:i.title,i})});
  open().filter(i=>i.kind==='routine'&&tMin(i)!=null&&routOcc(i,d)).forEach(i=>{const s=tMin(i);ev.push({k:'rout',s,e:s+(+i.dur||30),t:i.title,i})});
  ev.sort((a,b)=>a.s-b.s||b.e-a.e);
  let grp=[],gEnd=-1;const flush=()=>{const n=Math.max(...grp.map(x=>x.lane))+1;grp.forEach(x=>x.n=n);grp=[]};
  for(const x of ev){if(x.s>=gEnd&&grp.length)flush();const used=grp.filter(y=>y.e>x.s).map(y=>y.lane);let l=0;while(used.includes(l))l++;x.lane=l;grp.push(x);gEnd=Math.max(gEnd,x.e)}
  if(grp.length)flush();return ev}
function agChip(i,meta){const pr=i.pri&&i.pri<4?i.pri:4;return `<div class="agt tp${pr}" draggable="true" data-open="${esc(i.id)}" title="${esc(i.title)}"><button class="cb p${pr}" data-a="done" data-id="${esc(i.id)}" aria-label="Afronden: ${esc(i.title)}"></button><span class="agtt">${esc(i.title)}${meta?`<span class="mut">${meta}</span>`:''}</span></div>`}
function agBody(D){const T=TODAY(),P=D.length===1?TLPX:1,H=(TLH1-TLH0)*60*P,y=m=>Math.max(0,(m-TLH0*60)*P);
  const now=new Date(),nm=now.getHours()*60+now.getMinutes();
  const cols=`grid-template-columns:46px repeat(${D.length},minmax(0,1fr))`;
  const head=D.map(d=>{const x=pd(d);return `<div class="agdh ${d===T?'td':''} ${isVrijD(d)?'vrij':''}"><span>${WDN[x.getDay()]}</span> <b>${x.getDate()}</b>${inVak(d)?' <em>vakantie</em>':''}</div>`}).join('');
  const ad=D.map(d=>{const L=(d<T?[]:dayItems(d)).filter(i=>tMin(i)==null).sort(sorter),R=open().filter(i=>i.kind==='routine'&&tMin(i)==null&&routOcc(i,d)),dl=open().filter(i=>vis(i)&&i.due===d&&i.plan!==d&&!(d===T&&isTodayI(i)));
    return `<div class="agadc ${isVrijD(d)?'vrij':''}" data-d="${d}">${L.map(i=>agChip(i)).join('')}${R.map(i=>`<div class="agt rout" data-open="${esc(i.id)}"><span class="agtt">↻ ${esc(i.title)}</span></div>`).join('')}${dl.map(i=>`<div class="agt dl" data-open="${esc(i.id)}" title="Deadline: ${esc(i.title)}"><span class="agtt">⚑ ${esc(i.title)}</span></div>`).join('')}</div>`}).join('');
  let hl='';for(let k=TLH0;k<=TLH1;k++)hl+=`<div class="tlh" style="top:${y(k*60)}px"><span>${pad(k)}:00</span></div>`;
  const body=D.map(d=>{let h='';if(d===T&&nm>=TLH0*60&&nm<=TLH1*60)h+=`<div class="tlnow" style="top:${y(nm)}px"></div>`;
    for(const x of agEvents(d)){const top=y(x.s),ht=Math.max(16,(x.e-x.s)*P-2),i=x.i,nl=Math.floor((ht-4)/16),pos=`top:${top}px;height:${ht}px;left:calc(100% * ${x.lane} / ${x.n} + 2px);width:calc(100% / ${x.n} - 4px);--lc:${Math.max(1,nl>=3?nl-1:nl)}`;const nt=nl<3?' nt':'';
      if(x.k==='ag')h+=`<div class="tle ag${ht<40?' sm':''}${nt}" style="${pos}" title="${esc(x.t)} ${hhmm(x.s)}-${hhmm(x.e)}"><span class="tlt">${esc(x.t)}</span><span class="tlm">${hhmm(x.s)}-${hhmm(x.e)}</span></div>`;
      else if(x.k==='task done')h+=`<div class="tle task done tp4" style="${pos}" data-open="${esc(i.id)}" title="Afgerond: ${esc(i.title)}"><span class="tlt">${esc(i.title)}</span></div>`;
      else{const pr=x.k==='task'&&i.pri&&i.pri<4?i.pri:4;h+=`<div class="tle ${x.k} tp${pr}${ht<40?' sm':''}${nt}" style="${pos}" data-tl="${esc(i.id)}" data-d="${d}" title="${esc(i.title)}">${x.k==='task'?`<button class="cb p${pr}" data-a="done" data-id="${esc(i.id)}" aria-label="Afronden: ${esc(i.title)}"></button>`:''}<span class="tlt">${esc(i.title)}</span><span class="tlm">${hhmm(x.s)}${x.k==='task'?'-'+hhmm(x.e):''}</span>${x.k==='task'?'<i class="tlr" aria-hidden="true"></i>':''}</div>`}}
    return `<div class="tl agc ${d===T?'td':''} ${isVrijD(d)?'vrij':''}" data-d="${d}" style="height:${H}px">${h}<div class="tlg" hidden></div></div>`}).join('');
  const late=overTijd(),wk=addD(T,7),dln=open().filter(i=>vis(i)&&i.due&&i.due>=T&&i.due<=wk&&!i.plan).sort((a,b)=>a.due<b.due?-1:1),nx=open().filter(i=>vis(i)&&i.next&&!i.plan&&!i.due).sort(sorter);
  const grp=(t,L,meta)=>L.length?`<div class="agpg"><p class="lbl">${t} <span class="mut">${L.length}</span></p>${L.slice(0,S.agMore===t?999:12).map(i=>agChip(i,meta(i))).join('')}${L.length>12?`<button class="ghost sm lmore" data-a="agMore" data-k="${esc(t)}">${S.agMore===t?'Minder':'Nog '+(L.length-12)}</button>`:''}</div>`:'';
  const noWk=!agWeek()?'<p class="mut agnote">Afspraken verder dan morgen komen met de geplande taak Inbox sorteren.</p>':'';
  const showP=agPlanOn(D);
  return `<div class="ag ${D.length===1?'ag1':''} ${showP?'agp':''}">
<div class="agmain"><div class="agrow agh" style="${cols}"><div></div>${head}</div><div class="agrow agad" style="${cols}"><div class="agadl mut">hele dag</div>${ad}</div>
  <div class="agw" id="agw"><div class="agrow agcols" data-px="${P}" style="${cols};height:${H}px;--hr:${60*P}px"><div class="agl">${hl}</div>${body}</div></div></div>${showP?`<aside class="agside"><h3>Plannen</h3><p class="mut" style="font-size:13px;margin:0 0 10px">Sleep een taak naar een dag of een tijd.</p>${(()=>{const Z=agZT(D),dm=new Map(Z.map(x=>[x.i.id,x.d]));return grp(D.length===1?'Vandaag zonder tijd':'Zonder tijd',Z.map(x=>x.i),i=>D.length===1?'':' · '+esc(dLabel(dm.get(i.id)).toLowerCase()))})()}${grp('Over tijd',late,i=>' · te laat '+esc(fmtD(i.plan||i.due)))}${grp('Deadline deze week',dln,i=>' · deadline '+esc(fmtD(i.due)))}${grp('@next zonder datum',nx,()=>'')}${!agZT(D).length&&!late.length&&!dln.length&&!nx.length?'<p class="mut" style="font-size:14px">Niets om in te plannen.</p>':''}${noWk}</aside>`:''}</div>`}
const agPlanOn=D=>S.agPlan!=null?S.agPlan:(()=>{try{const v=localStorage.getItem('mos-agplan');return v!=null?v==='1':D.length===1&&!NARROW()}catch(e){return D.length===1&&!NARROW()}})();
const agZT=D=>{const T=TODAY();return D.filter(d=>d>=T).flatMap(d=>dayItems(d).filter(i=>tMin(i)==null&&i.kind!=='routine').sort(sorter).map(i=>({i,d})))};
const agPlanN=D=>{const T=TODAY(),wk=addD(T,7);return agZT(D).length+overTijd().length+open().filter(i=>vis(i)&&i.due&&i.due>=T&&i.due<=wk&&!i.plan).length+open().filter(i=>vis(i)&&i.next&&!i.plan&&!i.due).length};
const agPlanBtn=D=>`<button class="sm ${agPlanOn(D)?'on':''} agpb" data-a="agPlan" title="Taken om in te plannen">Plannen: ${agPlanN(D)}</button>`;
function agLabel(D){const a=pd(D[0]),b=pd(D[D.length-1]),mo=x=>x.toLocaleDateString('nl-NL',{month:'long'});return `Week ${isoWeek(D[0])} · ${a.getMonth()===b.getMonth()?mo(a):mo(a)+' en '+mo(b)} ${b.getFullYear()}`}
const KV=(()=>{try{return localStorage.getItem('mos-kview')||'lijst'}catch(e){return 'lijst'}})();
const kvSeg=kv=>`<span class="seg" role="group" aria-label="Weergave"><button class="sm ${kv!=='agenda'?'on':''}" data-a="kView" data-k="lijst">Lijst</button><button class="sm ${kv==='agenda'?'on':''}" data-a="kView" data-k="agenda">Agenda</button></span>`;
function vAgenda(){const D=agDays(),mode=agModeNow(),a=pd(D[0]),z=pd(D[D.length-1]),mo=x=>x.toLocaleDateString('nl-NL',{month:'long'}),lab=(a.getMonth()===z.getMonth()?mo(a):mo(a)+' en '+mo(z))+' '+z.getFullYear();
  return `<div class="vh"><h1>Komende</h1>${kvSeg('agenda')}</div>
  <div class="agbar"><b class="aglab">${esc(lab)}</b><span class="mut">week ${isoWeek(D[0])}</span><span class="topsp"></span><span class="agctl"><button class="sm ghost" data-a="agNav" data-k="-1" aria-label="Vorige">‹</button><button class="sm" data-a="agNav" data-k="0">Vandaag</button><button class="sm ghost" data-a="agNav" data-k="1" aria-label="Volgende">›</button></span><span class="seg">${NARROW()?`<button class="sm ${mode==='1'?'on':''}" data-a="agMode" data-k="1">Dag</button>`:`<button class="sm ${mode==='week'?'on':''}" data-a="agMode" data-k="week">Week</button>`}<button class="sm ${mode==='3'?'on':''}" data-a="agMode" data-k="3">3 dagen</button></span>${agPlanBtn(D)}</div>${agBody(D)}`}

const goalBars=g=>{const kr=krOf(g.id);return (g.kpis||[]).length?g.kpis.map(k=>kpiBar({kpiNow:k.now,kpiTarget:k.target,kt:k.t})).join(''):kr.length&&g.krStand?kpiBar({kpiNow:kr.filter(i=>i.status==='klaar').length,kpiTarget:kr.length,deadline:g.deadline}):kpiBar(g)};
const wkDone=pid=>S.items.filter(i=>{const p=proj(i.project);return p&&(p.id===pid||p.parent===pid)&&((i.doneAt&&age(i.doneAt)<=7)||(i.lastDone&&age(i.lastDone)<=7))}).length;
const sigRow=t=>{const m=String(t).match(/^([^.]{2,48}?):\s+([\s\S]+)$/);return `<li>${m?`<b>${esc(m[1])}</b><span>${esc(m[2])}</span>`:`<span>${esc(t)}</span>`}</li>`};
function dyDaily(){const uur=new Date().getHours(),pm=uur>=15,dn=note(dagNoteId());
  return `<section class="box dyday"><p class="kick">${pm?'Einde van de dag':'Begin van de dag'}</p><h2>${pm?'Daily review':'Daily start'}</h2>
  ${dn&&dn.snippet?`<p class="dysn">${esc(dn.snippet.slice(0,320))}${dn.snippet.length>320?'…':''}</p>`:`<p class="mut dysn">${pm?'Kijk terug op vandaag: wat ging goed, wat kostte energie en wat neem je mee naar morgen?':'Zet je dag neer: hoe ga je de dag in en wat moet er vandaag echt gebeuren?'}</p>`}
  <div class="ctl"><button class="${dn?'':'pri'}" data-a="dagOpen">${dn?'Open je daily':pm?'Start je daily review':'Start je daily'}</button></div></section>`}
function dyHabits(){const hd=S.habDay||TODAY(),d=dagDoc(hd),H=habits().list||[],done=H.filter(h=>(d.habits||{})[h.id]).length;
  return `<section class="box dyhab"><div class="pnl-h"><h3>Habits</h3>${H.length?`<span class="mut">${S.habDay?'gisteren':'vandaag'} ${done} van ${H.length}</span>`:''}</div>
  ${S.habDay?`<p class="habyd">Je vinkt nu habits van gisteren af (${esc(new Date(hd+'T12:00').toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}).</p>`:''}
  <ul class="dyhl">${H.map(h=>{const on=!!(d.habits||{})[h.id],r=habRun(h.id);return `<li class="${on?'on':''}"><button type="button" class="cb p4 ${on?'on':''}" data-a="habit" data-id="${esc(h.id)}" aria-pressed="${on}" aria-label="${on?'Niet gedaan':'Gedaan'}: ${esc(h.title)}"></button><span class="dyht">${esc(h.title)}</span><span class="hdots" title="Afgelopen 6 dagen">${habDots(h.id)}</span><span class="hstr" title="Dagen op rij">${r.cur>=2?'🔥 '+r.cur:''}</span>${S.habEdit?`<button type="button" class="ghost hdel" data-a="habDel" data-id="${esc(h.id)}" aria-label="Verwijder ${esc(h.title)}">×</button>`:''}</li>`}).join('')}</ul>
  ${S.habEdit?`<form class="add" data-f="habit"><input id="hab-new" placeholder="Habit" aria-label="Nieuwe habit"><button>Toevoegen</button></form>`:''}
  <div class="ctl dyhc"><button type="button" class="ghost sm" data-a="habEdit">${S.habEdit?'Klaar':H.length?'Habits aanpassen':'+ Habit'}</button>${H.length&&!S.habEdit?`<button type="button" class="ghost sm" data-a="habYday">${S.habDay?'Terug naar vandaag':'Gisteren bijwerken'}</button>`:''}</div></section>`}
const goalPct=g=>{const kr=krOf(g.id),pc=(c,t)=>{const T=num(t);return T>0?Math.max(0,Math.min(1,(num(c)||0)/T)):0};
  if((g.kpis||[]).length)return g.kpis.reduce((a,k)=>a+pc(k.now,k.target),0)/g.kpis.length;if(kr.length&&g.krStand)return kr.filter(i=>i.status==='klaar').length/kr.length;if(num(g.kpiTarget)!=null)return pc(g.kpiNow,g.kpiTarget);if(kr.length)return kr.filter(i=>i.status==='klaar').length/kr.length;return 0};
function dyGoals(){const jr=goalOrder(S.goals.filter(g=>g.horizon==='jaar'&&g.status!=='klaar')),kw=S.goals.filter(g=>g.horizon==='kwartaal'&&g.status!=='klaar'),wk=S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar');
  return `<section class="box dywk"><div class="pnl-h"><h3>Weekfocus</h3><span class="mut">${wk.length} van 3</span></div>${wk.length?`<ol class="dyfl">${wk.map((g,k)=>{const wp=proj(g.project);return `<li><span class="dyn">${k+1}</span><div><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}"><b>${esc(g.title)}</b></a><span class="mut">${wp?`<a href="#p-${esc(wp.id)}" class="plain">${esc(pname(wp))}</a> · ${wkDone(wp.id)} afgerond deze week`:'Onderhoud'}</span></div></li>`}).join('')}</ol>`:'<p class="mut" style="margin:0">Nog geen weekfocus. Die kies je in de weekly review.</p>'}</section>
  ${kw.length?`<section class="box dykw"><div class="pnl-h"><h3>Kwartaaldoel${kw.length>1?'en':''}</h3><a href="#doelen" class="mut plain">Doelen</a></div>${kw.map(g=>`<div class="dyg"><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}"><b>${esc(g.title)}</b></a>${goalBars(g)}</div>`).join('')}</section>`:''}
  ${jr.length?`<section class="box dyjr"><div class="pnl-h"><h3>Jaardoelen</h3><a href="#doelen" class="mut plain">Doelen</a></div><ul class="dyjl">${jr.map(g=>{const p=Math.round(goalPct(g)*100);return `<li><a href="#" class="plain dyjt" data-a="gOpen" data-id="${esc(g.id)}">${esc(g.title)}</a><span class="dyjp">${p}%</span><span class="gbar"><span style="width:${p}%"></span></span></li>`}).join('')}</ul></section>`:''}`}
function vDaily(){const ds=dagstart(),rv=review(),DP=dsProps();
  const stil=open().filter(i=>!i.kr&&(i.kind==='taak'||i.kind==='idee')&&goalOf(i)&&!isTodayI(i)&&age(i.updatedAt||i.createdAt)>STIL).slice(0,4);
  const ev=ds&&ds.elevation&&item(ds.elevation.id),sg=(ds&&ds.signalen)||[],np=DP.w.length+DP.e.length+(DP.p?1:0);
  return `<div class="vh"><h1>Daily</h1><span class="mut">${esc(new Date().toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}</span></div>
  <div class="grid dygrid"><div>${dyDaily()}${dyHabits()}
  ${ds?`<section class="box dyds"><div class="pnl-h"><h3>Dagstart</h3><span class="mut">${ds.createdAt?esc(new Date(ds.createdAt).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})):''}${ds.applied?' · overgenomen':''}</span></div>
    ${np&&!ds.applied?`<div class="dyvs"><span><b>${np}</b> ${np===1?'voorstel staat':'voorstellen staan'} klaar voor vandaag</span><a class="btn sm" href="#nu">Bekijk op Vandaag</a></div>`:''}
    ${ev&&isOpen(ev)?`<div class="dyev"><p class="kick">Elevation hour</p><a href="#" class="plain" data-a="openit" data-id="${esc(ev.id)}"><b>${esc(ev.title)}</b></a>${ds.elevation.why?`<p class="mut">${esc(ds.elevation.why)}</p>`:''}</div>`:''}
    ${sg.length?`<p class="lbl">Signalen</p><ul class="dysig">${sg.map(sigRow).join('')}</ul>`:'<p class="mut" style="margin:0">Geen signalen vandaag.</p>'}</section>`
  :`<section class="box"><h3>Dagstart</h3><p class="mut" style="margin:0">Nog geen dagstart voor vandaag.</p></section>`}</div>
  <aside>${dyGoals()}${rv.length?`<div class="box"><h3>Wacht op jouw oordeel</h3>${list(rv.slice(0,3),[])}${rv.length>3?`<p style="margin:8px 0 0"><a href="#beoordelen">Alle ${rv.length} bekijken</a></p>`:''}</div>`:''}
  ${weekly()?'<div class="box"><h3>Weekly review staat klaar</h3><p style="margin:0"><a href="#review">Start je weekly review</a></p></div>':''}
  ${jrActive()!=null?`<div class="box acc"><h3>Jaarreview ${esc(String(jrActive()))} staat klaar</h3><p style="margin:0"><a href="#jaar">${jrDoc(jrActive())?'Ga verder met je jaarreview':'Start je jaarreview'}</a></p></div>`:''}
  ${kwActive()?`<div class="box acc"><h3>Kwartaalreview ${esc(kwActive().label)} staat klaar</h3><p style="margin:0"><a href="#kwartaal">${kwDoc(kwActive())?'Ga verder met je kwartaalreview':'Start je kwartaalreview'}</a></p></div>`:''}
  ${stil.length?`<div class="box"><h3>Ligt te lang stil</h3>${list(stil,['today'])}</div>`:''}
  ${inbox().length?`<div class="box"><h3>Inbox</h3><p style="margin:0"><a href="#inbox">${inbox().length} te verwerken</a></p></div>`:''}</aside></div>`}
setInterval(()=>{const d=new Date(),m=d.getHours()*60+d.getMinutes();document.querySelectorAll('.tlnow').forEach(n=>{n.style.top=Math.max(0,(m-TLH0*60)*pxOf(n))+'px'})},60000);
function vKomende(){if((S.kView||KV)==='agenda')return vAgenda();const T0=TODAY(),act=['today','morgen','volgweek','later'];
  const late=open().filter(i=>vis(i)&&isLate(i)).sort(sorter);
  let h=`<div class="vh"><h1>Komende</h1><span class="vhr"><span class="mut">Verschuif met Morgen, Volgende week of Later</span>${kvSeg('lijst')}</span></div>`;
  if(late.length)h+=`<details open><summary class="sec"><h2 class="warn">Te laat</h2><span class="mut">${late.length}</span></summary>${list(late,act)}</details>`;
  for(let k=0;k<7;k++){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+k);const key=ymd(d);
    const its=open().filter(i=>vis(i)&&(i.plan===key||i.due===key||(k===0&&i.day===key))).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')||sorter(a,b));
    h+=`<div class="sec"><h2>${k===0?'Vandaag':k===1?'Morgen':esc(d.toLocaleDateString('nl-NL',{weekday:'long'}))} <span class="mut" style="font:400 14px Geist">${esc(fmtD(key))}</span></h2><span class="mut">${its.length||''}</span></div>${list(its,act,'Niets gepland.')}`}
  const e7=new Date();e7.setHours(0,0,0,0);e7.setDate(e7.getDate()+7);const K7=ymd(e7),dk=i=>[i.plan,i.due].filter(x=>x&&x>=K7).sort()[0];
  const later=open().filter(i=>vis(i)&&!isLate(i)&&dk(i)&&!((i.plan&&i.plan<K7)||(i.due&&i.due<K7))).sort((a,b)=>dk(a).localeCompare(dk(b))||sorter(a,b));
  if(later.length)h+=`<details class="sec-d" data-keep="later" ${dop('later',false)}><summary class="sec" style="margin-top:26px"><h2>Later</h2><span class="mut">${later.length}</span></summary>${list(later,act)}</details>`;
  return h}
const opts=(o,sel,blank)=>(blank!=null?`<option value="">${esc(blank)}</option>`:'')+Object.entries(o).map(([k,v])=>`<option value="${esc(k)}" ${String(sel)===String(k)?'selected':''}>${esc(v)}</option>`).join('');
const projMap=()=>Object.fromEntries(S.projects.filter(p=>!pArch(p.id)).slice().sort((a,b)=>pname(a).localeCompare(pname(b))).map(p=>[p.id,pname(p)]));
function vInbox(){
  const ib=inbox(),nv=ib.filter(i=>i.voorstel).length;
  const card=i=>{const v=i.voorstel||{},vp=proj(v.project),vk=v.kind==='uitgezet'?(v.wait||'delegated'):v.kind,vt=[KSEL[vk]||vk,vp&&vp.name,v.person&&'bij '+v.person].filter(Boolean).join(' · ');
    return `<li class="ibr"><div class="ibm" data-a="openit" data-id="${esc(i.id)}"><span class="ibt">${esc(i.title)}</span><span class="meta"><span>${esc(i.source||'handmatig')} · ${age(i.createdAt)} d</span>${i.voorstel?`<span class="ibv"${v.why?` title="${esc(v.why)}"`:''}>✦ ${esc(vt)}</span>`:''}${chatUrl(i)?`<a class="chatlink" href="${esc(appUrl(chatUrl(i)))}" target="_blank" rel="noopener">Chat ↗</a>`:''}</span>${i.note?`<span class="ibn">${esc(i.note)}</span>`:''}</div>
    <div class="ibb">${i.voorstel?`<button class="sm pri" data-a="akkoord" data-id="${esc(i.id)}">Neem over</button>`:''}<button class="sm" data-a="openit" data-id="${esc(i.id)}">${i.voorstel?'Aanpassen':'Indelen'}</button><button class="sm ghost" data-a="weg" data-id="${esc(i.id)}">Weg</button></div></li>`};
  const L=losse().sort(sorter),ni=noteInbox(),tot=ib.length+L.length+ni.length;
  return `<div class="vh"><h1>Inbox</h1>${nv?`<button class="pri" data-a="akkoordAll">Alles overnemen (${nv})</button>`:`<span class="mut">${ib.length+L.length?(ib.length+L.length)+' te verwerken':tot?'':'Leeg'}</span>`}</div>
  ${!tot?'<p class="empty">Niets te verwerken. Lekker.</p>':''}
  ${ib.length?`${L.length||ni.length?`<div class="sec" style="margin-top:0"><h2>Nieuw binnen</h2><span class="mut">${ib.length}</span></div>`:''}<ul class="iblist">${ib.map(card).join('')}</ul>`:''}
  ${L.length?`<div class="sec"${ib.length?'':' style="margin-top:0"'}><h2>Taken zonder project</h2><span class="mut">${L.length}</span></div>${list(L,['today','morgen'])}`:''}
  ${ni.length?`<div class="sec"><h2>Notities om in te delen</h2><span class="mut">${ni.length}</span></div>${noteGrid(ni.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)))}`:''}`;
}
function vWal(){const L=wal();const by={};L.forEach(i=>{const k=i.project&&proj(i.project)?i.project:'';(by[k]=by[k]||[]).push(i)});
  const ks=Object.keys(by).sort((a,b)=>(pEigen(a)-pEigen(b))||pname(proj(a)).localeCompare(pname(proj(b))));
  return `<div class="vh"><div><h1>Tussen wal en schip</h1><p class="mut" style="margin:4px 0 0">Open taken zonder datum, deadline, @next of wachten. Geef ze een plek: een dag, @next, uitzetten of weg.</p></div><span class="mut">${L.length}</span></div>
  ${L.length?ks.map(k=>`<div class="sec"><h2>${k?`<a href="#p-${esc(k)}" class="plain">${esc(pname(proj(k)))}</a>`:'Zonder project'}</h2><span class="mut">${by[k].length}</span></div>${list(by[k].sort(sorter),['today','morgen','volgweek','nxt'],'',{noProj:true})}`).join(''):'<p class="empty">Niets valt ertussen. Alles heeft een plek.</p>'}`}
const FL={next:()=>open().filter(i=>i.next&&i.kind!=='inbox'),waiting:()=>open().filter(i=>i.kind==='uitgezet'&&i.wait==='waiting'),delegated:()=>open().filter(i=>i.kind==='uitgezet'&&i.wait!=='waiting')};
function vFilter(k){const L=FL[k]().sort(sorter),T={next:['@next','Wat je als eerstvolgende wilt oppakken, zonder vaste dag.'],waiting:['@waiting','Je wacht op input van iemand anders.'],delegated:['@delegated','Uitgezet bij iemand. Check in tijdens je weekly.']}[k];
  const by={},ge={};L.forEach(i=>{const g=k==='next'?(i.project&&proj(i.project)?pname(proj(i.project)):'Zonder project'):(i.person||'Zonder naam');(by[g]=by[g]||[]).push(i);if(k==='next')ge[g]=isEigen(i)})
  return `<div class="vh"><div><h1>${T[0]}</h1><p class="mut" style="margin:4px 0 0">${T[1]}</p></div><span class="mut">${L.length}</span></div>${L.length?Object.keys(by).sort((a,b)=>((ge[a]?1:0)-(ge[b]?1:0))||a.localeCompare(b)).map(g=>`<div class="sec"><h2>${esc(g)}</h2><span class="mut">${by[g].length}</span></div>${list(by[g],k==='next'?['today','morgen']:['today','back'],'',{noProj:k==='next',noNext:k==='next'})}`).join(''):'<p class="empty">Niets met dit label.</p>'}`}
function vSettings(){const st=setting();
  return `<div class="vh"><h1>Instellingen</h1></div>
  <section class="rvcard" style="max-width:760px;margin-bottom:18px"><h2 style="font-size:22px;margin:0 0 6px">Over jou</h2>
  <p class="mut" style="margin:0 0 12px">Claude leest dit bij elke vraag in het Command Center. Zet hier je naam, je rol, je werkdagen, welke projecten eigen of privé zijn en hoe Claude moet schrijven.</p>
  <form class="add" data-f="setabout" style="flex-direction:column;align-items:stretch"><textarea id="set-about" rows="5" aria-label="Over jou" placeholder="Ik ben Sam, accountmanager. Ik werk ma t/m do. Schrijf kort en zonder jargon.">${esc(st.about||'')}</textarea><div><button class="pri">Bewaar</button></div></form></section>
  <section class="rvcard" style="max-width:760px;margin-bottom:18px"><h2 style="font-size:22px;margin:0 0 6px">Artifact-slug</h2>
  <p class="mut" style="margin:0 0 12px">De id van dit Command Center (een uuid). Open in Claude en Kopieer ID zetten hem in de tekst, zodat Claude in een chat de taak of notitie kan ophalen. Claude vult hem in bij het opzetten.</p>
  <form class="add" data-f="setslug"><input id="set-slug" value="${esc(st.slug||'')}" placeholder="00000000-0000-0000-0000-000000000000" aria-label="Artifact-slug"><button class="pri">Bewaar</button></form></section>
  <section class="rvcard" style="max-width:760px"><h2 style="font-size:22px;margin:0 0 6px">Standaard Claude Project</h2>
  <p class="mut" style="margin:0 0 12px">Voor taken en notities zonder eigen chat of Project. Open in Claude opent dan dit Project in de desktop-app, met de context op je klembord. Maak in Claude een Project, bijvoorbeeld "Command Center", en plak hier de link uit de adresbalk (claude.ai/project/...).</p>
  <form class="add" data-f="setproj"><input id="set-proj" type="url" value="${esc(st.claudeProject||'')}" placeholder="https://claude.ai/code/project/... of https://claude.ai/project/..." aria-label="Link naar standaard Claude Project"><button class="pri">Bewaar</button></form>
  ${st.claudeProject?`<p style="margin:10px 0 0;font-size:14px"><a href="${esc(appUrl(st.claudeProject))}" target="_blank" rel="noopener">Open dit Project ↗</a></p>`:''}</section>
  <section class="rvcard" id="vakantie" style="max-width:760px;margin-top:16px"><h2 style="font-size:22px;margin:0 0 6px">Vakantie</h2>
  <p class="mut" style="margin:0 0 12px">Tijdens je vakantie werkt elke dag als een vrije dag: eigen dingen bovenaan, werk ingeklapt. Je reeks loopt door en de dagstart voor werk slaat deze dagen over.</p>
  ${(v=>v&&v.tot>=TODAY()?`<p style="margin:0 0 10px"><b>${v.van<=TODAY()?'Nu op vakantie':'Gepland'}:</b> ${esc(fmtD(v.van))} t/m ${esc(fmtD(v.tot))}</p>`:'')(vakantie())}
  <form class="add vakf" data-f="setvak"><label>Van <input id="vak-van" type="date" value="${esc((vakantie()||{}).van||'')}"></label><label>Tot en met <input id="vak-tot" type="date" value="${esc((vakantie()||{}).tot||'')}"></label><button class="pri">Bewaar</button>${vakantie()?'<button type="button" class="ghost" data-a="vakWis">Wis</button>':''}</form></section>
  ${vRoutines()}`}
function vRoutines(){const R=open().filter(i=>i.kind==='routine').sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99')||String(a.title).localeCompare(String(b.title)));
  return `<section class="rvcard" id="routines" style="max-width:760px;margin-top:16px"><h2 style="font-size:22px;margin:0 0 6px">Routines</h2>
  <p class="mut" style="margin:0 0 12px">Vaste dingen die terugkomen. Ze staan op Vandaag op hun tijd en tellen niet mee als taak. Klik een routine om tijd, duur of herhaling aan te passen.</p>
  ${list(R,[],'Nog geen routines.')}
  <form class="add" data-f="routine" style="margin-top:10px"><input id="rt-new" placeholder="Nieuwe routine, bijv. Inbox zero elke werkdag 9:00" aria-label="Nieuwe routine"><button class="pri">Voeg toe</button></form></section>`}
function vAfgerond(){const D=S.items.filter(i=>i.status==='klaar'&&!i.kr&&(!i.parent||!item(i.parent)||isOpen(item(i.parent)))).sort((a,b)=>(b.doneAt||b.updatedAt||0)-(a.doneAt||a.updatedAt||0));
  const N=S.doneAll==='*'?D:D.slice(0,100),T0=TODAY(),key=i=>{const t=i.doneAt||i.updatedAt;if(!t)return 'Eerder';const d=new Date(t),k=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());const y=new Date(Date.now()-864e5),yk=y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());return k===T0?'Vandaag':k===yk?'Gisteren':d.toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long',year:d.getFullYear()!==new Date().getFullYear()?'numeric':undefined})};
  const G=[];N.forEach(i=>{const k=key(i);let g=G.find(x=>x[0]===k);if(!g)G.push(g=[k,[]]);g[1].push(i)});
  return `<div class="vh"><h1>Afgerond</h1><span class="mut">${D.length} taken</span></div>${D.length?G.map(([k,a])=>`<div class="sec"><h2 style="font-size:17px">${esc(k)}</h2><span class="mut">${a.length}</span></div><ul class="stree krl">${a.map(t=>`<li class="dn"><div class="srow" data-open="${esc(t.id)}"><button class="cb p4 on" data-a="reopen" data-id="${esc(t.id)}" aria-label="Heropenen: ${esc(t.title)}"></button><span class="st">${esc(t.title)}${t.parent&&item(t.parent)?` <span class="mut" style="display:block;text-decoration:none;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">in ${esc(item(t.parent).title)}</span>`:''}</span>${proj(t.project)?`<span class="mut dnp">${esc(proj(t.project).name)}</span>`:''}</div></li>`).join('')}</ul>`).join('')+(D.length>N.length?`<button class="addrow" data-a="doneShow" data-id="*">Toon alle ${D.length}</button>`:''):'<p class="empty">Nog niets afgerond.</p>'}`}
const archProjs=()=>S.projects.filter(p=>pArch(p.id));
const subIds=pid=>{const ids=new Set([pid]);let n=-1;while(n!==ids.size){n=ids.size;S.projects.forEach(c=>{if(c.parent&&ids.has(c.parent))ids.add(c.id)})}return ids};
const arDate=p=>{const r=pArchRoot(p.id)||p,t=r.closedAt||r.updatedAt;return t?new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric'}):''};
function vArchief(){const all=S.notes.filter(n=>n.status!=='weg'&&notePara(n)==='archief').sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const AP=archProjs(),roots=AP.filter(p=>!p.parent||!pArch(p.parent)).sort((a,b)=>(b.closedAt||0)-(a.closedAt||0));
  const row=(p,d)=>{const ids=subIds(p.id),op=S.items.filter(i=>isOpen(i)&&ids.has(i.project)).length,dn=S.items.filter(i=>i.status==='klaar'&&!i.parent&&ids.has(i.project)).length,nn=S.notes.filter(n=>n.status!=='weg'&&ids.has(n.project)).length,own=p.status==='klaar';
    return `<li class="arp${d?' sub':''}"><a href="#p-${esc(p.id)}" class="arpn"><b>${esc(p.name)}</b><span class="mut">${p.para==='project'?'Project':'Area'}${TYPE[p.type]?' · '+esc(TYPE[p.type]):''}${own?' · gearchiveerd '+esc(arDate(p)):' · via '+esc((pArchRoot(p.id)||{}).name||'')}${[dn&&dn+' afgerond',op&&op+' open',nn&&nn+(nn===1?' notitie':' notities')].filter(Boolean).map(x=>' · '+x).join('')}</span></a>${own?`<button class="sm" data-a="preopen" data-id="${esc(p.id)}">Heropen</button>`:''}</li>`};
  const tree=(p,d)=>row(p,d)+AP.filter(c=>c.parent===p.id).sort((a,b)=>a.name.localeCompare(b.name)).map(c=>tree(c,d+1)).join('');
  return `<div class="vh"><h1>Archief</h1><span class="mut">${AP.length?AP.length+(AP.length===1?' project of area · ':' projecten en areas · '):''}${all.length} notities</span></div>
  ${AP.length?`<div class="sec" style="margin-top:0"><h2>Projecten en areas</h2><span class="mut">${AP.length}</span></div><ul class="arpl">${roots.map(p=>tree(p,0)).join('')}</ul><div class="sec"><h2>Notities</h2><span class="mut">${all.length}</span></div>`:''}
  ${noteGrid(all,'Nog niets gearchiveerd.')}`}
function vBeoordelen(){
  const rv=review(),busy=agentBusy();
  const card=i=>`<div class="card"><div class="pnl-h" style="margin:0"><b style="cursor:pointer" data-a="openit" data-id="${esc(i.id)}">${esc(i.title)}${subOf(i,'blk')}</b><span class="kick">${esc(i.claudeKind||'resultaat')}${i.claudeAt?' · '+(age(i.claudeAt)?age(i.claudeAt)+' d':'vandaag'):''}</span></div>${proj(i.project)?`<p class="mut" style="margin:2px 0 0;font-size:13px">${esc(proj(i.project).name)}</p>`:''}
    ${i.agent==='fout'?`<p class="warn" style="margin:8px 0 0">Kon niet worden uitgevoerd: ${esc(i.agentError||'onbekende fout')}</p>`:''}${i.claudeOut?`<div class="out md">${mdOut(i.claudeOut)}</div>`:''}${propBox(i)}
    <div class="ctl"><button class="pri" data-a="goed" data-id="${esc(i.id)}">Goed</button><button data-a="tonote" data-id="${esc(i.id)}">Bewaar als notitie</button><button data-a="openit" data-id="${esc(i.id)}">Bijsturen</button><button data-a="done" data-id="${esc(i.id)}">Taak afronden</button></div></div>`;
  return `<div class="vh"><h1>Beoordelen</h1><span class="mut">Wat Claude voor je heeft gedaan</span></div>
  ${busy.length?`<div class="box"><h3>Claude werkt aan ${busy.length}</h3>${list(busy,[])}<p class="mut" style="margin:8px 0 0;font-size:14px">Opdrachten op de achtergrond worden opgepakt zodra de geplande taak Agents draait.</p></div>`:''}
  ${rv.length?rv.map(card).join(''):'<p class="empty">Niets te beoordelen. Open een taak en kies een Claude-actie, of geef een opdracht voor op de achtergrond.</p>'}`;
}
function vMensen(){const mf=S.mf||'',T0=TODAY(),ok=i=>!mf||(mf==='waiting'?i.wait==='waiting':i.wait!=='waiting'),U=uit().filter(ok);
  const ppl=[...new Set(U.map(i=>i.person||'Zonder naam'))].sort((a,b)=>(a==='Zonder naam')-(b==='Zonder naam')||a.localeCompare(b));
  const tot=U.length,old=U.filter(i=>age(i.createdAt)>LANG).length,nW=uit().filter(i=>i.wait==='waiting').length,nD=uit().length-nW;
  const chip=(k,l,n)=>`<button class="lb ${mf===k?'on':''}" data-a="mf" data-k="${k}">${l}${n!=null?` <span class="mut">${n}</span>`:''}</button>`;
  return `<div class="vh"><div><h1>Mensen</h1><p class="mut" style="margin:4px 0 0">Alles wat je hebt uitgezet of waarop je wacht, per persoon.</p></div><span class="mut">${tot} open${old?` · <span class="warn">${old} langer dan ${LANG} dagen</span>`:''}</span></div>
  <div class="lbls" style="margin:0 0 18px">${chip('','Alles',uit().length)}${chip('waiting','Wacht op',nW)}${chip('delegated','Gedelegeerd',nD)}</div>
  ${ppl.length?ppl.map(n=>{const its=U.filter(i=>(i.person||'Zonder naam')===n).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)),mx=age(its[0].createdAt),allT=its.every(i=>i.day===T0);
    return `<section class="psec"><div class="phd"><div class="pht"><h2>${esc(n)}</h2><span class="mut">${its.length} open · oudste ${mx} ${mx===1?'dag':'dagen'}</span></div><div class="ctl" style="margin:0">${n!=='Zonder naam'?`<button class="sm" data-a="checkin" data-p="${esc(n)}" ${allT?'disabled':''}>${allT?'✓ Check-in staat op vandaag':'Check-in op vandaag'}</button><button class="sm" data-a="copy" data-p="${esc(n)}">Kopieer lijst</button>`:''}</div></div>${list(its,['today','back'],'',{})}</section>`}).join(''):`<p class="empty">${mf?'Niets in deze lijst.':'Niets uitgezet.'}</p>`}`;
}

const RV_CHECKS=[
 ['agenda','Agendapunten van afgelopen week zijn uitgevoerd of hebben een vervolgactie'],
 ['inbox','Inbox in het command center is leeg',()=>inbox().length+losse().length===0,()=>inbox().length+losse().length+' over'],
 ['kanalen','Mail en chat zijn leeg: acties staan in het command center'],
 ['uitgezet','Uitgezet en wacht op gecheckt (Mensen)',null,()=>{const n=uit().filter(i=>age(i.createdAt)>LANG).length;return n?n+' langer dan '+LANG+' dagen':'niets te lang'}],
 ['wal','Tussen wal en schip is leeg: elke taak heeft een datum, @next, of staat uit',()=>wal().length===0,()=>wal().length?wal().length+' zonder plek':'leeg'],
 ['laat','Geen verlopen deadlines of datums zonder besluit',()=>!open().some(i=>vis(i)&&isLate(i)),()=>open().filter(i=>vis(i)&&isLate(i)).length+' te laat'],
 ['projecten','Lopende projecten kloppen: uitkomst en deadline staan erbij'],
 ['claude','Opruimvoorstellen van Claude bekeken',()=>oprAll(),()=>{const L=oprList();if(!L.length)return 'geen voorstellen';const st=curReview().opr||{};return L.filter((o,k)=>(st[k]||{}).st).length+' van '+L.length+' afgehandeld'}],
 ['kpi','KPI\'s bijgewerkt'],
 ['koers','Acties van afgelopen week pasten bij het kwartaaldoel'],
 ['agenda2','Agenda van komende week past bij energie en focus']];
const RV_Q={energieplus:'Wat gaf energie?',energiemin:'Wat kostte energie?',zin:'Eén zin die de week typeert',wins:'Wins',lessen:'Lessen',mandala:'Mandala: welke gedraging ging goed, welke bleef liggen?',kwwhy:'Zo niet, waarom niet?',bijsturen:'Wat stuur ik bij?',uitkomst:'Ideale uitkomst van komende week',nee:'Waar zeg ik nee tegen?',kpistand:'Stand van de KPI\'s'};
const oprNorm=x=>typeof x==='string'?{t:x,acties:[]}:{t:(x&&(x.t||x.tekst))||'',acties:Array.isArray(x&&x.acties)?x.acties.filter(a=>a&&a.id):[]};
const oprList=()=>{const w=prepDoc();return ((w&&w.opruimen)||[]).map(oprNorm)};
const oprAll=()=>{const L=oprList(),st=curReview().opr||{};return L.length>0&&L.every((o,k)=>(st[k]||{}).st)};
const DOE={plan:'Plannen',next:'@next',idee:'Idee, later',uitzetten:'Uitzetten',klaar:'Afvinken (al gedaan)',weg:'Weggooien (niet gedaan)',laten:'Laten staan'};
function oprPatch(x,i){switch(x.doe){case 'klaar':{if(i.repeat){const nx=nextDate(i.repeat,i.plan||TODAY());return nx?{plan:nx,day:null,prio:null,lastDone:Date.now(),doneCount:(i.doneCount||0)+1}:{status:'klaar',doneAt:Date.now()}}return {status:'klaar',doneAt:Date.now()}}case 'weg':return {status:'weg'};case 'plan':return x.plan?{plan:x.plan,day:null,prio:null}:null;case 'next':return {next:true};
  case 'idee':return {kind:'idee',plan:null,day:null,prio:null,next:null};case 'uitzetten':return {kind:'uitgezet',wait:x.wait||'delegated',person:x.person||i.person||null};default:return null}}
// Opruimpunt leesbaar maken: elke zin een bullet, het label vooraan (Werk:, Eigen:, Projecten:) vet.
function oprText(t){const S0=String(t||'').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9À-Ý"'(])/).map(x=>x.trim()).filter(Boolean);
  const f=x=>{const m=/^([A-Za-zÀ-ÿ][^:]{0,40}):\s+(.*)$/.exec(x);return m?`<b>${esc(m[1])}:</b> ${esc(m[2])}`:esc(x)};
  return S0.length<2?f(S0[0]||''):`<ul class="rvob">${S0.map(x=>`<li>${f(x)}</li>`).join('')}</ul>`}
const oprDesc=x=>x.doe==='plan'?'Plannen op '+(x.plan?dShort(x.plan):'?'):x.doe==='uitzetten'?'Uitzetten'+(x.person?' bij '+x.person:''):(DOE[x.doe]||x.doe);
function oprRow(o,k,s,done){
  const A=S.oprE&&S.oprE[k],ed=!!A&&!done,acts=(A||o.acties).map((x,j)=>({...x,j,i:item(x.id)}));
  if(s.st)return `<li class="rvo off"><div class="rvot">${oprText(o.t)}</div><p class="rvos">${s.st==='ja'?'✓ Doorgevoerd'+(s.n?' ('+s.n+(s.n===1?' taak':' taken')+')':''):'Niet doorgevoerd'} <button class="ghost" data-a="oprReset" data-k="${k}">Wijzig</button></p></li>`;
  const row=x=>{const i=x.i,gone=!i||!isOpen(i),t=i?i.title:x.id;
    if(!ed)return `<li class="${gone?'mut':''}"><span class="rvod">${gone?'Al afgehandeld':esc(oprDesc(x))}</span> <a href="#" class="wl" data-a="oprOpen" data-id="${esc(x.id)}">${esc(t)}</a></li>`;
    return `<li class="rvoe ${gone?'mut':''}"><span class="rvott">${esc(t)}</span>${gone?'<span class="mut">al afgehandeld</span>':`<span class="rvoc"><select data-opa="${k}" data-j="${x.j}" data-f="doe" aria-label="Actie voor ${esc(t)}">${opts(DOE,x.doe||'laten')}</select>${x.doe==='plan'?`<input type="date" data-opa="${k}" data-j="${x.j}" data-f="plan" value="${esc(x.plan||'')}" aria-label="Datum">`:''}${x.doe==='uitzetten'?`<input data-opa="${k}" data-j="${x.j}" data-f="person" value="${esc(x.person||'')}" placeholder="Bij wie" aria-label="Bij wie">`:''}</span>`}</li>`};
  const live=acts.filter(x=>x.i&&isOpen(x.i)&&x.doe!=='laten').length;
  if(S.busy.opr===k||(S.busy.oprAll&&S.busy.oprN===k+1))return `<li class="rvo"><div class="rvot">${oprText(o.t)}</div><p class="rvos">Claude zoekt de taken en voert het door…</p></li>`;
  const btn=acts.length||(AI&&!A)?(ed?`<button class="pri" data-a="oprApply" data-k="${k}">Doorvoeren${live?' ('+live+')':''}</button><button class="ghost" data-a="oprEdit" data-k="${k}">Annuleer</button><button class="ghost" data-a="oprSkip" data-k="${k}">Niet doorvoeren</button>`:`<button class="pri" data-a="oprApply" data-k="${k}">Doorvoeren</button><button data-a="oprEdit" data-k="${k}">Aanpassen</button><button class="ghost" data-a="oprSkip" data-k="${k}">Niet doorvoeren</button>`):`<button class="pri" data-a="oprDone" data-k="${k}">Gedaan</button><button class="ghost" data-a="oprSkip" data-k="${k}">Niet doorvoeren</button>`;
  if(ed&&!acts.length)return `<li class="rvo"><div class="rvot">${oprText(o.t)}</div><p class="rvos mut">Claude vond hier geen taak om aan te passen.</p><div class="ctl rvob"><button class="pri" data-a="oprDone" data-k="${k}">Gedaan</button><button class="ghost" data-a="oprEdit" data-k="${k}">Annuleer</button><button class="ghost" data-a="oprSkip" data-k="${k}">Niet doorvoeren</button></div></li>`;
  return `<li class="rvo"><div class="rvot">${oprText(o.t)}</div>${acts.length?`<ul class="rvoa">${acts.map(row).join('')}</ul>`:''}<div class="ctl rvob">${btn}</div></li>`}
async function oprDerive(o){if(o.acties.length||!AI)return o.acties;
  const L=open().filter(i=>!i.kr&&i.kind!=='routine').map(i=>[i.id,String(i.title).slice(0,90),i.kind+(i.wait?'/'+i.wait:''),pname(proj(i.project))||'-',i.plan||'-',i.due||'-',i.person||'-',age(i.updatedAt||i.createdAt)+'d'].join(' | '));
  const q='Zet dit opruimvoorstel om in concrete acties op taken.\nVoorstel: '+o.t+'\n\nVandaag is '+TODAY()+' ('+WDN[new Date().getDay()]+'). Werk plan je op werkdagen.\nOpen items (id | titel | soort | project | gepland | deadline | persoon | laatst aangeraakt):\n'+L.join('\n')+'\n\nGeef ALLEEN een JSON-lijst, zonder uitleg: [{"id":"...","doe":"plan|next|idee|uitzetten|weg|laten","plan":"JJJJ-MM-DD (alleen bij plan)","person":"naam (alleen bij uitzetten)"}]. Gebruik alleen ids uit de lijst die het voorstel noemt of duidelijk bedoelt. Voer uit wat het voorstel zegt. Zegt het voorstel plannen zonder datum, kies dan de eerstvolgende passende werkdag (eigen of privé: zaterdag). Zegt het voorstel alleen navragen, checken of verwerken zonder duidelijke uitkomst, gebruik dan laten of geef []. Geen andere acties.';
  const res=await AI(RULES()+'\n'+q,{cache:false});const m=String(res.text||'').match(/\[[\s\S]*\]/);if(!m)return [];let a=[];try{a=JSON.parse(m[0])}catch(e){return []}
  return (Array.isArray(a)?a:[]).filter(x=>x&&item(String(x.id))&&DOE[x.doe]).map(x=>({id:String(x.id),doe:x.doe,...(x.doe==='plan'&&/^\d{4}-\d\d-\d\d$/.test(x.plan||'')?{plan:x.plan}:{}),...(x.doe==='uitzetten'&&x.person?{person:String(x.person)}:{})})).filter(x=>x.doe!=='plan'||x.plan).slice(0,20)}
async function oprApply(k,given){const L=oprList(),o=L[k];if(!o)return;let A=given||(S.oprE&&S.oprE[k]);
  if(!A){if(!o.acties.length&&AI){S.busy.opr=k;render();try{A=await oprDerive(o)}catch(e){say('Claude kon het niet doen ('+(e&&e.code||'fout')+').');S.busy.opr=null;render();return}S.busy.opr=null}else A=o.acties}
  const prev=[];let n=0;
  for(const x of A){const i=item(x.id);if(!i||!isOpen(i))continue;const p=oprPatch(x,i);if(!p)continue;prev.push({...i});await patch('items',i.id,p);n++}
  if(S.oprE)delete S.oprE[k];const r=curReview();await rvSave({opr:{...(r.opr||{}),[k]:{st:'ja',n,at:Date.now(),acties:A}}});
  return prev}
async function oprOne(k){const prev=await oprApply(k);if(!prev)return;if(prev.length)sayUndo(prev.length+(prev.length===1?' taak':' taken')+' bijgewerkt.',prev,false);else toast('Afgehandeld, Claude vond geen taak om aan te passen.')}
async function oprAllApply(){const L=oprList(),all=[];S.busy.oprAll=true;
  try{for(let k=0;k<L.length;k++){const st=(curReview().opr||{})[k];if(st&&st.st)continue;S.busy.oprN=k+1;render();const prev=await oprApply(k);if(prev)all.push(...prev)}}
  finally{S.busy.oprAll=false;S.busy.oprN=null;render()}
  if(all.length)sayUndo('Alles doorgevoerd: '+all.length+(all.length===1?' taak':' taken')+' bijgewerkt.',all,false);else toast('Alles afgehandeld.')}
async function oprEditAI(k){const o=oprList()[k];if(!o)return;S.oprE=S.oprE||{};if(o.acties.length||!AI){S.oprE[k]=o.acties.map(x=>({...x}));render();return}
  S.busy.opr=k;render();try{S.oprE[k]=(await oprDerive(o)).map(x=>({...x}))}catch(e){say('Claude kon het niet doen.')}finally{S.busy.opr=null;render()}}
const prepDoc=()=>S.meta.filter(m=>String(m.id).startsWith('weekly-')&&age(m.createdAt)<7).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0];
function curReview(){const w=prepDoc(),d=w?w.date:TODAY(),id='review-'+d;return S.meta.find(m=>m.id===id)||{id,date:d,checks:{},answers:{},status:'open'}}
const rvTitle=n=>{const t=String(n.title||'').replace(/^Weekly review\s*-\s*/i,'').trim();return !t?'Weekly review':/^week$/i.test(t)?'Week zonder nummer':t.charAt(0).toUpperCase()+t.slice(1)};
// Weekly reviews uit Notions herhaalsjabloon (vanaf sep 2024) hebben een pagina-id waarvan de eerste 3 hextekens het dagnummer vanaf 28-12-2023 zijn. Oudere hebben een willekeurige id: jaar onbekend.
const rvDay=n=>{const m=/^notion-([0-9a-f]{3})d87648e358/.exec(n.id||'');if(!m)return null;const d=new Date(2023,11,28+parseInt(m[1],16));return d};
const rvYW=n=>{const d=n.rvDate?new Date(n.rvDate+'T12:00:00'):n.source!=='notion'&&n.createdAt?new Date(n.createdAt):rvDay(n);if(!d)return null;const t=new Date(d);t.setDate(t.getDate()+3);return {y:t.getFullYear(),w:isoWeek(ymd(d)),d:ymd(d)}};
const rvWk=n=>{const m=String(n.title||'').match(/week\s*(\d+)/i);return m?+m[1]:((rvYW(n)||{}).w||-1)};
const rvKey=n=>{const x=rvYW(n);return x?x.y*100+x.w:rvWk(n)};
const rvLabel=n=>{const x=rvYW(n);let t=rvTitle(n).replace(/^Week\s+/,'Wk ');if(x&&!/\d/.test(t)){const r=t.replace(/^(Weekly review|Wk zonder nummer|Wk)\s*/,'');t='Wk '+x.w+(r?' '+r:'')}if(x&&!/\b20\d\d\b|['‘’]\d\d\b/.test(t))t+=' · '+x.y;return t};
const oldRv=()=>S.notes.filter(n=>n.status!=='weg'&&(n.para==='weekly'||(n.tags||[]).some(t=>t==='weekly reviews'||t==='weekly-review'||t==='weekly review'||t==='weekly'))).sort((a,b)=>(!!rvYW(b))-(!!rvYW(a))||rvKey(b)-rvKey(a)||String(a.title).localeCompare(String(b.title)));
const rvList=()=>S.meta.filter(m=>String(m.id).startsWith('review-')&&m.status==='klaar').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
// Een afgeronde review wordt ook een notitie (rv-<datum>, tag weekly-review), zodat alle reviews in één lijst staan, net als die uit Notion.
const goalTxt=g=>{const kr=krOf(g.id);if(Array.isArray(g.kpis)&&g.kpis.length)return g.kpis.map(k=>(k.t?k.t+': ':'')+(k.now??'?')+' van '+(k.target??'?')).join(', ');
  if(kr.length&&g.krStand)return kr.filter(i=>i.status==='klaar').length+' van '+kr.length+' resultaten';if(g.kpiTarget!=null&&g.kpiTarget!=='')return (g.kpiNow??'?')+' van '+g.kpiTarget;return ''};
const rvGoalsNow=()=>S.goals.filter(g=>g.horizon==='kwartaal'&&g.status!=='klaar').map(g=>({id:g.id,title:g.title,stand:goalTxt(g)}));
function rvMd(r,G){const L=[],a=r.answers||{},t=k=>String(a[k]||'').trim();if(r.energie)L.push('**Energie:** '+r.energie+'/10','');
  G=G||rvGoalsNow();L.push('## Doel check-in','','**Bewust aan het kwartaaldoel gewerkt:** '+((r.checks||{}).kwartaal?'ja':'nee'),'');
  if(G.length)L.push(...G.map(g=>'- **'+g.title+'**'+(g.stand?': '+g.stand:'')),'');
  if(t('kwwhy'))L.push('**Zo niet, waarom niet?** '+t('kwwhy'),'');if(t('kpistand'))L.push("**Stand van de KPI's:**",'',t('kpistand'),'');
  for(const [k,l] of Object.entries(RV_Q))if(k!=='kwwhy'&&k!=='kpistand'&&t(k))L.push('## '+l,'',t(k),'');
  const fs=(r.focus||[]).filter(f=>f&&f.title);if(fs.length)L.push('## Focus voor komende week','',...fs.map(f=>'- '+f.title+(f.project&&proj(f.project)?' ('+pname(proj(f.project))+')':'')+(f.context==='eigen'?' (eigen)':'')),'');
  return L.join('\n').trim()}
async function rvNote(r){if(!db||!r||!r.date)return;const id='rv-'+r.date,now=Date.now(),n=note(id),G=(n&&n.rvGoals)||rvGoalsNow(),body=rvMd(r,G);
  await save('notes',{...(n||{}),id,title:'Weekly review - Week '+isoWeek(r.date)+' · '+(rvYW({rvDate:r.date})||{}).y,para:'weekly',project:null,tags:['weekly reviews'],energie:r.energie||null,rvGoals:G,kwartaalOk:!!(r.checks||{}).kwartaal,rvFocus:(r.focus||[]).filter(f=>f&&String(f.title||'').trim()).slice(0,3).map(f=>({title:f.title,project:f.project||null})),assets:(n&&n.assets)||[],snippet:plainOf(body).slice(0,300),source:'cc',status:'open',rvDate:r.date,review:r.id,createdAt:(n&&n.createdAt)||r.doneAt||now,updatedAt:now});
  await db.collection('notebody').doc(id).set({id,body,updatedAt:now})}
let RVM=false;async function rvMigrate(){if(RVM||!db)return;RVM=true;try{for(const r of rvList()){const n=note('rv-'+r.date);if(!n||!n.rvGoals||!n.rvFocus)await rvNote(r)}
  // Weekly reviews: één tag (weekly reviews) en een eigen plek, net als Dagboek.
  for(const n of S.notes.filter(n=>n.status!=='weg'&&n.para!=='archief'&&(n.tags||[]).some(t=>t==='weekly-review'||t==='weekly reviews')&&(n.para!=='weekly'||(n.tags||[]).includes('weekly-review'))))
    await save('notes',{...n,para:'weekly',tags:[...new Set((n.tags||[]).map(t=>t==='weekly-review'?'weekly reviews':t))]},false,true)}catch(e){}render()}
async function rvSave(p){const r=curReview();await save('meta',{...r,...p,startedAt:r.startedAt||Date.now()},false)}
function isoWeek(ds){const d=new Date(ds+'T12:00:00');const t=new Date(d);t.setDate(d.getDate()+3-((d.getDay()+6)%7));const w1=new Date(t.getFullYear(),0,4);return 1+Math.round(((t-w1)/864e5-3+((w1.getDay()+6)%7))/7)}
const projEigen=pid=>isEigen({project:pid});
const focusProjOpts=()=>Object.fromEntries(S.projects.filter(p=>!pArch(p.id)&&(p.para==='project'||p.para==='area')).map(p=>[p.id,pname(p)]).sort((a,b)=>a[1].localeCompare(b[1])));
function rvFocus(r,w){const guess=f=>f.project||((S.projects.find(p=>p.goal&&p.goal===f.parent&&!pArch(p.id))||{}).id)||'';
  const fs=(r.focus||((w&&w.focus)||[]).slice(0,3)).map(f=>{const pr=guess(f);return {title:f.title||'',why:f.why||'',parent:f.parent||'',project:pr,context:pr?(projEigen(pr)?'eigen':'werk'):(f.context||'werk')}});
  while(fs.length<3)fs.push({title:'',why:'',parent:'',project:'',context:'werk'});return fs}
function goalStand(g,ro){const kr=krOf(g.id),bar=(v,t)=>{const T=num(t),c=num(v)||0,pc=T>0?Math.max(0,Math.min(100,Math.round(c/T*100))):0;return `<span class="gbar"><span style="width:${pc}%"></span></span>`};
  const inp=(j,v,t,lab)=>`<div class="gst"><span class="gl">${esc(lab)}</span><input inputmode="decimal" data-gk="${esc(g.id)}" data-j="${j}" value="${esc(v??'')}" aria-label="Stand ${esc(lab)}" ${ro?'readonly':''}><span class="mut">van ${esc(t)}</span>${bar(v,t)}</div>`;
  if(Array.isArray(g.kpis)&&g.kpis.length)return g.kpis.map((k,j)=>inp(j,k.now,k.target,k.t)).join('');
  if(kr.length&&g.krStand){const d=kr.filter(i=>i.status==='klaar').length;return `<div class="gst"><span class="gl">Resultaten</span><b>${d}</b><span class="mut">van ${kr.length}</span>${bar(d,kr.length)}</div>`}
  if(num(g.kpiTarget)!=null)return inp(-1,g.kpiNow,g.kpiTarget,'Stand');return ''}
function rvDone(){const T=new Date();T.setHours(0,0,0,0);const st=new Date(T);st.setDate(st.getDate()-6);const pv=new Date(st);pv.setDate(pv.getDate()-7);
  const A=S.items.filter(i=>i.status==='klaar'&&!i.kr&&i.kind!=='routine'&&i.doneAt),D=A.filter(i=>i.doneAt>=st.getTime()),prev=A.filter(i=>i.doneAt>=pv.getTime()&&i.doneAt<st.getTime()).length;
  if(!D.length)return '<div class="rvdone"><p class="lbl">Afgerond afgelopen 7 dagen</p><p class="mut" style="margin:0">Niets afgerond.</p></div>';
  const by={};D.forEach(i=>{let p=proj(i.project);while(p&&p.parent&&proj(p.parent)&&p.para!=='project')p=proj(p.parent);const k=p?p.id:'';by[k]=(by[k]||0)+1});
  let ks=Object.keys(by).sort((a,b)=>by[b]-by[a]);if(ks.length>8){const rest=ks.slice(7).reduce((n,k)=>n+by[k],0);ks=ks.slice(0,7);by['~']=rest;ks.push('~')}
  const mx=Math.max(...ks.map(k=>by[k])),days=[...Array(7)].map((_,n)=>{const d=new Date(st);d.setDate(d.getDate()+n);const k=ymd(d);return {d,n:D.filter(i=>ymd(new Date(i.doneAt))===k).length}}),dm=Math.max(1,...days.map(x=>x.n),base().dailyGoal||0),goal=base().dailyGoal||0;
  return `<div class="rvdone"><div class="rvdh"><p class="lbl" style="margin:0">Afgerond afgelopen 7 dagen</p><span class="mut">${D.length} taken${prev?` · week ervoor ${prev}`:''}</span></div>
  <div class="rvdg"><div class="rvbars">${ks.map(k=>{const p=proj(k),e=p&&isEigen({project:k});return `<div class="rvbar"><span class="rvbl" title="${esc(k==='~'?'Overig':p?pname(p):'Zonder project')}">${esc(k==='~'?'Overig':p?p.name:'Zonder project')}</span><span class="rvbt"><i class="${e?'eig':''}" style="width:${Math.max(4,by[k]/mx*100)}%"></i></span><b>${by[k]}</b></div>`}).join('')}</div>
  <div class="rvdays" aria-label="Afgerond per dag">${goal?`<i class="rvgl" style="bottom:${18+goal/dm*72}px" title="Dagdoel ${goal}"></i>`:''}${days.map(x=>`<div class="rvday" title="${x.n} op ${esc(x.d.toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'short'}))}"><b>${x.n||''}</b><span style="height:${x.n/dm*72}px" class="${goal&&x.n>=goal?'ok':''}"></span><em>${WDN[x.d.getDay()]}</em></div>`).join('')}</div></div></div>`}
function vReview(){
  const r=curReview(),w=prepDoc(),a=r.answers||{},ck=r.checks||{},done=r.status==='klaar';
  const focus=rvFocus(r,w);
  const goalsOpen=S.goals.filter(g=>g.status!=='klaar'&&g.horizon!=='week');
  const q=(k,rows,bl)=>`<label class="rvq"><span class="lbl">${esc(RV_Q[k])}</span><textarea id="rv-${k}" data-rv="${k}" ${bl?'data-bl="1" placeholder="•"':''} rows="${rows||(bl?3:2)}" ${done?'readonly':''}>${esc(a[k]||'')}</textarea></label>`;
  const chk=([k,l,auto,info])=>{const ok=auto?auto():null,v=ck[k]||ok===true;return `<li><label><input type="checkbox" data-rvc="${k}" ${v?'checked':''} ${done?'disabled':''}> <span>${esc(l)}</span></label>${info?`<span class="${ok===false?'warn':'mut'}" style="font-size:13px;margin-left:8px">${esc(info())}</span>`:''}</li>`};
  const nChk=RV_CHECKS.filter(([k,l,auto])=>ck[k]||(auto&&auto())).length;
  const nFocus=focus.filter(f=>f.title.trim()).length;
  const ok3=[RV_CHECKS.slice(0,8).every(([k,l,auto])=>ck[k]||(auto&&auto())),nFocus>=1,!!(ck.agenda2)];
  const hist=rvList().filter(x=>x.id!==r.id);
  const st=+(S.rvStep||r.step||1),STP=[['Doelen'],['Opruimen'],['Terugblik'],['Richting'],['Vooruitblik'],['Focus beschermen'],['Afronden']];
  const has=k=>!!String(a[k]||'').replace(/[•\s-]/g,'');
  const okS={1:!!ck.kwartaal||has('kwwhy')||has('kpistand'),2:ok3[0]||oprAll(),3:!!r.energie&&['energieplus','energiemin','zin','wins','lessen'].some(has),4:!!ck.koers||has('bijsturen'),5:!!(r.focus&&r.focus.some(f=>String(f.title||'').trim())),6:has('nee'),7:done};
  (r.passed||[]).forEach(n=>{okS[n]=true});if(done)for(let n=1;n<=7;n++)okS[n]=true;
  const L=oprList(),os=r.opr||{},nOpr=L.filter((o,k)=>(os[k]||{}).st).length;
  const sec=(n,t,body)=>+n!==st?'':`<section class="rvs rvcard"><p class="rvn">Stap ${n} van 7</p><h2>${esc(t)}</h2>${body}<div class="rvnav">${st>1?`<button data-a="rvStep" data-k="${st-1}">← ${esc(STP[st-2][0])}</button>`:'<span></span>'}${st<7?`<button class="pri" data-a="rvStep" data-k="${st+1}" data-p="${st}">Volgende: ${esc(STP[st][0])} →</button>`:''}</div></section>`;
  return `<div class="vh"><div><p class="kick">Week ${isoWeek(r.date)} · ${esc(new Date(r.date+'T12:00:00').toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}</p><h1>Weekly review</h1></div><span class="${done?'mut':''}">${done?'Afgerond':nChk+' van '+RV_CHECKS.length+' checks'}</span></div>
  <nav class="rvstep" aria-label="Stappen">${STP.map(([l],k)=>`<button data-a="rvStep" data-k="${k+1}" class="${k+1===st?'on':''} ${okS[k+1]?'ok':''}"><span>${okS[k+1]?'✓':k+1}</span>${esc(l)}</button>`).join('')}</nav>
  <div class="grid rvgrid"><div>
  ${!w&&!done?'<p class="mut" style="margin:0 0 12px">Er is deze week nog geen voorbereiding van Claude. Die maakt de geplande taak Weekly review voorbereiden. Je kunt de review ook zonder voorbereiding doen.</p>':''}
  ${sec('1','Doel check-in',`<div class="rvkwb"><label class="rvkw"><input type="checkbox" data-rvc="kwartaal" ${ck.kwartaal?'checked':''} ${done?'disabled':''}> <span>Ik heb deze week bewust gewerkt aan mijn kwartaaldoel</span></label>${ck.kwartaal&&!has('kwwhy')?'':q('kwwhy')}</div>${[...goalOrder(goalsOpen.filter(g=>g.horizon==='kwartaal')),...goalOrder(goalsOpen.filter(g=>g.horizon!=='kwartaal'))].map(g=>{const st=((w&&w.doelen)||[]).find(d=>d.id===g.id),kr=krOf(g.id),ks=goalStand(g,done);return `<div class="rvg"><div class="rvgh"><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}"><b>${esc(g.title)}</b></a> <span class="kick">${esc(g.horizon)}</span></div>${g.kpi&&!kr.length&&!(Array.isArray(g.kpis)&&g.kpis.length)?`<p class="mut" style="margin:2px 0 0;font-size:14px;white-space:pre-line">${esc(g.kpi)}</p>`:''}${ks?`<div class="gsts">${ks}</div>`:''}${kr.length?krList(kr):''}${st&&st.status?(()=>{const t=String(st.status),m=t.match(/^.*?[.!?](\s|$)/),k=m?m[0].trim():t;return k.length<t.length?`<details class="gcl"><summary><span class="kick">Claude</span> ${esc(k)}</summary><p>${esc(t.slice(k.length).trim())}</p></details>`:`<p class="gcl"><span class="kick">Claude</span> ${esc(t)}</p>`})():''}</div>`}).join('')}${a.kpistand?`<p class="lbl">Stand van de KPI's (eerder ingevuld)</p><p style="margin:0;font-size:14px;white-space:pre-line">${esc(a.kpistand)}</p>`:''}`)}
  ${sec('2','Reset en opruimen',`${L.length?`<div class="rvoh"><p class="lbl" style="margin:0">Opruimvoorstellen van Claude</p><span class="${nOpr===L.length?'':'mut'}">${nOpr} van ${L.length} afgehandeld</span></div>${nOpr<L.length&&(AI||L.some(o=>o.acties.length))?`<div class="ctl" style="margin:0 0 10px"><button class="pri" data-a="oprAll" ${S.busy.oprAll||S.busy.opr!=null?'disabled':''}>${S.busy.oprAll?'Claude is bezig, punt '+(S.busy.oprN||1)+' van '+L.length:'Alles doorvoeren'}</button><span class="mut" style="font-size:13px;align-self:center">Claude voert de ${L.length-nOpr} open voorstellen uit. Je kunt het daarna ongedaan maken.</span></div>`:''}<ul class="rvol">${L.map((o,k)=>oprRow(o,k,os[k]||{},false)).join('')}</ul>`:''}<ul class="rvc">${RV_CHECKS.slice(0,8).map(chk).join('')}</ul><div class="ctl" style="margin-top:6px"><a class="btn" href="#inbox">Inbox</a><a class="btn" href="#mensen">Mensen</a><a class="btn" href="#wal">Wal en schip</a><a class="btn" href="#komende">Te laat</a></div>`)}
  ${sec('3','Terugblik',`${rvDone()}<p class="lbl">Energieniveau</p><div class="rve">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-a="rvEnergy" data-v="${n}" class="${r.energie===n?'on':''}" ${done?'disabled':''}>${n}</button>`).join('')}</div>${q('energieplus',0,1)}${q('energiemin',0,1)}${q('zin',1)}${q('wins',0,1)}${q('lessen',0,1)}${q('mandala',0,1)}`)}
  ${sec('4','Richting-check',`<ul class="rvc">${RV_CHECKS.slice(8,10).map(chk).join('')}</ul>${q('bijsturen')}`)}
  ${sec('5','Vooruitblik: maximaal drie focuspunten',`${focus.map((f,k)=>`<div class="rvf"><input data-rvf="${k}" data-k="title" value="${esc(f.title)}" placeholder="Focuspunt ${k+1} als uitkomst" aria-label="Focuspunt ${k+1}" ${done?'readonly':''}><div class="rvfm"><select data-rvf="${k}" data-k="project" aria-label="Project" ${done?'disabled':''}>${opts(focusProjOpts(),f.project,'Onderhoud, geen project')}</select>${f.project&&f.context==='eigen'?'<span class="mut" style="font-size:13px">eigen, na werktijd</span>':''}</div>${f.why?`<p class="mut" style="margin:4px 0 0;font-size:13px">${esc(f.why)}</p>`:''}</div>`).join('')}${q('uitkomst')}<ul class="rvc">${RV_CHECKS.slice(10).map(chk).join('')}</ul>`)}
  ${sec('6','Focus beschermen',q('nee'))}
  ${sec('7','Afronden',done?`<p style="margin:0">Afgerond op ${esc(new Date(r.doneAt).toLocaleString('nl-NL',{weekday:'long',hour:'2-digit',minute:'2-digit'}))}. De focuspunten staan bij Doelen.</p><div class="ctl"><button data-a="rvReopen">Heropenen</button></div>`:`<p class="mut" style="margin:0 0 8px;font-size:14px">In een drukke week is de review geslaagd als het opruimen klaar is, de focus gekozen is en de agenda klopt.</p><ul class="rvok">${[['Opruimen klaar',ok3[0]],['Focus gekozen',ok3[1]],['Agenda klopt',ok3[2]]].map(([l,v])=>`<li class="${v?'ok':''}">${v?'✓':'○'} ${l}</li>`).join('')}</ul><div class="ctl"><button class="pri" data-a="rvDone">Review afronden${nFocus?' en '+nFocus+' focuspunten overnemen':''}</button></div>`)}
  </div><aside>
  ${AI?`<div class="box acc"><h3>Claude</h3><p class="mut" style="margin:0 0 8px;font-size:14px">Leest deze review naast je eerdere reviews en de taken van afgelopen week.</p><div class="ctl" style="margin-top:0"><button data-a="rvAI" data-k="patronen" ${S.busy.rv?'disabled':''}>Patronen over weken</button><button data-a="rvAI" data-k="focus" ${S.busy.rv?'disabled':''}>Toets mijn focus</button></div>${S.busy.rv?`<div class="out md" id="rvout">${mdOut(S.stream.rv||'Claude denkt na…')}</div>`:r.ai?`<p class="lbl">${esc(r.aiKind||'Claude')}</p><div class="out md" style="margin-top:0">${mdOut(r.ai)}</div>`:''}</div>`:''}
  <div class="box"><h3>Eerdere reviews</h3>${(()=>{const L=oldRv();if(!L.length)return '<p class="empty">Nog geen eerdere reviews. Een afgeronde review komt hier te staan.</p>';const chip=n=>`<a href="#n-${esc(n.id)}" class="lb ${n.source==='cc'?'rvme':''}" data-a="nPeek" data-id="${esc(n.id)}" title="${n.energie?'Energie '+n.energie+'/10':''}${(n.rvGoals||[]).length?' · '+esc(n.rvGoals.map(g=>g.title).join(', ')):''}">${esc(rvLabel(n))}${n.energie?`<span class="rvcij">${n.energie}</span>`:''}</a>`,cw=isoWeek(TODAY()),zw=L.filter(n=>rvWk(n)===cw&&n.rvDate!==r.date),met=L.filter(n=>rvYW(n)),zonder=L.filter(n=>!rvYW(n));return `${zw.length?`<p class="lbl">Week ${cw} in eerdere jaren</p><div class="rvold">${zw.map(chip).join('')}</div>`:''}<p class="lbl">Alle reviews (${L.length})</p><div class="rvold">${met.slice(0,24).map(chip).join('')}</div>${zonder.length?`<details class="rvz"><summary class="lbl">Ouder, jaar onbekend (${zonder.length})</summary><div class="rvold">${zonder.map(chip).join('')}</div></details>`:''}${L.length>24?`<p style="margin:8px 0 0;font-size:13px"><a href="#notities" data-a="rvAll">Alle ${L.length} bij Weekly reviews</a></p>`:''}`})()}</div></aside></div>`;
}
async function rvAI(k){if(!AI||S.busy.rv)return;const r=curReview(),w=prepDoc(),hist=rvList().filter(x=>x.id!==r.id).slice(0,8);
  const wk=S.items.filter(i=>i.doneAt&&age(i.doneAt)<=7).map(i=>(isEigen(i)?'[eigen] ':'')+i.title).slice(0,60);
  const q=k==='patronen'?'Zoek patronen over de weken heen: wat komt steeds terug in energie, wins, lessen en waar de gebruiker nee tegen wil zeggen. Noem maximaal 4 patronen, elk met waar je het op baseert (welke weken). Sluit af met één concrete suggestie voor komende week. Zijn er minder dan 2 eerdere reviews, zeg dat eerlijk en kijk dan naar deze week en de afgeronde taken.':'Toets de gekozen focuspunten: zijn ze geformuleerd als uitkomst, passen ze bij de open doelen, is het haalbaar naast de agenda, en zijn werk en eigen gescheiden (eigen alleen na werktijd)? Geef per focuspunt één zin oordeel en een betere formulering als dat nodig is.';
  S.busy.rv=true;S.stream.rv='';render();
  let oud=[];try{oud=await Promise.all(oldRv().filter(n=>n.source!=='cc').slice(0,12).map(async n=>{let b='';try{const d=await db.collection('notebody').doc(n.id).get();b=d.exists?(d.data().body||''):''}catch(e){}return {...(n.source==='notion'?(rvYW(n)?{week:rvYW(n).d}:{}):{datum:ymd(new Date(n.createdAt||0))}),titel:rvYW(n)?rvLabel(n):n.title,tekst:b.slice(0,1800)}}))}catch(e){}
  try{const res=await AI(RULES()+'\nDeze review: '+JSON.stringify({datum:r.date,energie:r.energie,antwoorden:r.answers,focus:r.focus||(w&&w.focus),checks:r.checks})+'\nVoorbereiding van Claude: '+JSON.stringify(w?{opruimen:w.opruimen,doelen:w.doelen}:null)+'\nEerdere reviews: '+JSON.stringify(hist.map(x=>({datum:x.date,energie:x.energie,antwoorden:x.answers,focus:x.focus})))+'\nEerdere weekly reviews uit Notion: '+JSON.stringify(oud)+'\nAfgerond afgelopen week: '+JSON.stringify(wk)+'\n\nOpdracht: '+q,{cache:false,onText:({text})=>{S.stream.rv=text;const el=document.getElementById('rvout');if(el)el.textContent=text}});
    await rvSave({ai:res.text,aiKind:k==='patronen'?'Patronen over weken':'Toets van je focus'})}
  catch(e){say('Claude kon het niet doen ('+(e&&e.code||'fout')+').')}finally{S.busy.rv=false;S.stream.rv='';render()}}
const goalNotes=gid=>S.notes.filter(n=>n.status!=='weg'&&n.goal===gid).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
const num=v=>{const x=parseFloat(String(v??'').replace(',','.'));return isFinite(x)?x:null};
function kpiBar(g){const t=num(g.kpiTarget),c=num(g.kpiNow);if(t==null)return '';const pct=t>0?Math.max(0,Math.min(100,Math.round((c||0)/t*100))):0;
  return `<div class="kpib" role="img" aria-label="Stand ${esc(c??0)} van ${esc(t)}"><span style="width:${pct}%"></span></div><p class="mut" style="margin:2px 0 0;font-size:13px">${g.kt?esc(g.kt)+': ':'Stand '}${esc(c??0)} van ${esc(t)}${g.deadline?' · deadline '+esc(gDl(g.deadline)):''}</p>`}
function goalForm(g){const par=S.goals.filter(x=>x.id!==g.id&&x.horizon!=='week'&&x.status!=='klaar');
  return `<form class="card gform" data-f="gedit" data-id="${esc(g.id)}"><label>Doel<input id="ge-title" value="${esc(g.title)}" required></label>
  <label>KPI's of klaar als<textarea id="ge-kpi" rows="3">${esc(g.kpi||'')}</textarea></label>
  <div class="gnums"><label>Stand<input id="ge-now" inputmode="decimal" value="${esc(g.kpiNow??'')}"></label><label>Doel<input id="ge-target" inputmode="decimal" value="${esc(g.kpiTarget??'')}"></label><label>Deadline<input id="ge-dl" type="date" value="${esc(g.deadline||'')}"></label></div>
  <label>Horizon<select id="ge-hor">${opts({jaar:'Jaar',kwartaal:'Kwartaal',week:'Week'},g.horizon)}</select></label>
  ${g.horizon==='week'?`<label>Project<select id="ge-proj">${opts(focusProjOpts(),g.project||'','Onderhoud, geen project')}</select></label>`:''}
  <label>Onder doel<select id="ge-par">${opts(Object.fromEntries(par.map(x=>[x.id,x.title])),g.parent||'','Onder geen doel')}</select></label>
  <div class="ctl"><button class="pri">Bewaar</button><button type="button" class="ghost" data-a="gEdit" data-id="${esc(g.id)}">Annuleer</button></div></form>`}
/* ---- Doelen als pop-up en kwartaalreview (16 dec) ---- */
const gDl=d=>fmtD(d)+(String(d).slice(0,4)!==TODAY().slice(0,4)?' '+String(d).slice(0,4):'');
/* Doelen in vaste volgorde: een doel met daaronder direct zijn subdoelen. */
function goalOrder(L){const ids=new Set(L.map(g=>g.id)),top=L.filter(g=>!g.parent||!ids.has(g.parent)),out=[];const add=g=>{out.push(g);L.filter(k=>k.parent===g.id&&k!==g).forEach(add)};top.forEach(add);return out}
const getPath=(o,p)=>p.split('.').reduce((c,k)=>c==null?c:c[k],o);
const setPath=(o,p,v)=>{const r=JSON.parse(JSON.stringify(o||{})),ks=p.split('.');let c=r;for(let k=0;k<ks.length-1;k++){if(!c[ks[k]]||typeof c[ks[k]]!=='object')c[ks[k]]={};c=c[ks[k]]}c[ks[ks.length-1]]=v;return r};
const KW_T=[
  ['Vision',[['visie.woord','Een woord voor dit jaar'],['visie.prio','Mijn #1 prioriteit dit jaar'],['visie.altijd','Wat ik ALTIJD doe'],['visie.nooit','Wat ik NOOIT doe']]],
  ['Hypothese',[['hypothese.focus','Als ik dit kwartaal focus op ...'],['hypothese.verwacht','dan verwacht ik dat ... meetbaar verandert,'],['hypothese.bottleneck','omdat dit de bottleneck ... aanpakt.']]],
  ['Context',[['context','Waarom is dit nu de juiste hypothese? Wat zag ik in mijn kwartaalreview? (max. 4 regels)']]],
  ['Koppeling aan jaardoelen en BHAG',[['jaarCheck','Jaardoelen check: voel ik dit nog steeds? In 1 zin'],['bhagCheck','BHAG check: voel ik dit nog steeds? In 1 zin']]],
  ['Wat ik dit kwartaal expliciet NIET doe',[['nietDoen','Beschermt focus. Verplicht.'],['ontsporen','Wat kan dit experiment laten ontsporen en wanneer grijp ik in of stop ik?']]],
  ['Non-negotiables',[['always','ALWAYS'],['never','NEVER']]],
  ['Evaluatie (bij de kwartaalreview)',[['eval.hefboom','Wat bleek de echte hefboom?'],['eval.nietWerkte','Wat werkte niet zoals verwacht?'],['eval.volgende','Wat is de volgende logische hypothese?']]]];
const KW_FLD=Object.fromEntries(KW_T.flatMap(([,F])=>F));
/* Tekstveld voor een doel (data-gt, pad onder het doel) of voor de review (data-kq, pad onder het reviewdocument). */
const tplArea=(kind,id,path,label,val,rows,ro)=>`<label class="rvq"><span class="lbl">${esc(label)}</span><textarea id="${kind}-${esc(id)}-${path.replace(/\./g,'_')}" ${kind==='gt'?`data-gt="${esc(path)}" data-id="${esc(id)}"`:`data-${kind}="${esc(path)}"`} rows="${rows||2}" ${ro?'readonly':''}>${esc(val||'')}</textarea></label>`;
const tplFilled=(t,F=KW_FLD)=>!!t&&Object.keys(F).some(p=>String(getPath(t,p)||'').trim());
const goalNote=g=>(g.note&&note(g.note))||S.notes.find(n=>n.status!=='weg'&&n.title===g.title&&(n.tags||[]).some(t=>t==='kwartaaldoel'||t==='jaardoel'))||null;
function goalPanel(g){
  if(S.gedit===g.id)return `<div class="pnl-h"><span class="kick">Doel bewerken</span><button class="nbt" data-a="close" aria-label="Sluiten">✕</button></div>${goalForm(g)}`;
  const kr=krOf(g.id),HL={jaar:'Jaardoel',kwartaal:'Kwartaaldoel',week:'Weekfocus'},par=g.parent&&S.goals.find(x=>x.id===g.parent),nt=goalNote(g),st=goalStand(g,false),wp=g.horizon==='week'&&proj(g.project);
  const kids=S.goals.filter(x=>x.parent===g.id&&x.status!=='klaar');
  return `<div class="pnl-h"><span class="kick">${HL[g.horizon]||'Doel'}${g.deadline?' · tot '+esc(gDl(g.deadline)):''}</span><button class="nbt" data-a="close" aria-label="Sluiten">✕</button></div>
  <h2 class="gph">${esc(g.title)}</h2>
  ${par?`<p class="mut gpm">Onder <a href="#" class="plain" data-a="gOpen" data-id="${esc(par.id)}">${esc(par.title)}</a></p>`:''}${wp?`<p class="mut gpm">Project <a href="#p-${esc(wp.id)}" class="plain">${esc(pname(wp))}</a></p>`:''}
  ${g.kpi?`<p class="gpk">${esc(g.kpi)}</p>`:''}
  ${st?`<p class="lbl">Stand <span class="mut">(pas het getal aan, het telt direct mee)</span></p><div class="gsts">${st}</div>`:g.horizon!=='week'?`<div class="gpn"><p class="lbl">Stand</p><div class="gnums"><label>Nu<input inputmode="decimal" data-gk="${esc(g.id)}" data-j="-1" value="${esc(g.kpiNow??'')}"></label><label>Doel<input inputmode="decimal" data-gn="${esc(g.id)}" value="${esc(g.kpiTarget??'')}"></label></div></div>`:''}
  ${g.horizon==='week'?'':`<p class="lbl">${g.horizon==='kwartaal'?'Milestones':'Resultaten'}</p>${kr.length?krList(kr):''}<form class="add kradd" data-f="kr" data-id="${esc(g.id)}"><input id="kr-${esc(g.id)}" placeholder="+ ${g.horizon==='kwartaal'?'Milestone':'Resultaat'}, Enter bewaart" aria-label="Toevoegen aan ${esc(g.title)}"></form>`}
  ${kids.length?`<p class="lbl">Doelen hieronder</p>${kids.map(x=>`<p class="gpkid"><a href="#" class="plain" data-a="gOpen" data-id="${esc(x.id)}">${esc(x.title)}</a> <span class="mut">${x.horizon==='week'?'weekfocus':Math.round(goalPct(x)*100)+'%'}</span></p>`).join('')}`:''}
  ${g.horizon==='kwartaal'?`<div class="gtpl">${KW_T.map(([h,F])=>`<details class="gsec" ${F.some(([p])=>String(getPath(g.tpl,p)||'').trim())||!tplFilled(g.tpl)&&h==='Hypothese'?'open':''}><summary>${esc(h)}</summary>${F.map(([p,l])=>tplArea('gt',g.id,'tpl.'+p,l,getPath(g.tpl,p),p.startsWith('visie')?1:2)).join('')}</details>`).join('')}</div>`:''}
  ${g.horizon==='jaar'?`<div class="gtpl">${JR_T.map(([h,F])=>`<details class="gsec" ${F.some(([p])=>String(getPath(g.tpl,p)||'').trim())||!tplFilled(g.tpl,JR_FLD)&&h==='Richting'?'open':''}><summary>${esc(h)}</summary>${F.map(([p,l])=>tplArea('gt',g.id,'tpl.'+p,l,getPath(g.tpl,p),p.startsWith('kw.')?1:2)).join('')}</details>`).join('')}</div>`:''}
  ${nt?`<p class="gpn"><a href="#n-${esc(nt.id)}" data-a="nPeek" data-id="${esc(nt.id)}">Uitwerking uit Notion: ${esc(nt.title)}</a></p>`:''}
  <div class="ctl"><button data-a="gEdit" data-id="${esc(g.id)}">Titel, deadline en plek</button>${g.status==='klaar'?'':`<button data-a="gdone" data-id="${esc(g.id)}">Rond af</button>`}</div>`}
/* Kwartalen: de review staat klaar vanaf de 15e van de laatste maand tot hij af is (uiterlijk 3 weken na het kwartaal). */
const qInfo=(y,q)=>({y,q,id:y+'-Q'+q,label:'Q'+q+" '"+String(y).slice(2),start:ymd(new Date(y,(q-1)*3,1)),end:ymd(new Date(y,q*3,0)),open:ymd(new Date(y,q*3-1,15))});
const qOf=ds=>{const d=pd(ds);return qInfo(d.getFullYear(),Math.floor(d.getMonth()/3)+1)};
const qPrev=x=>x.q===1?qInfo(x.y-1,4):qInfo(x.y,x.q-1),qNext=x=>x.q===4?qInfo(x.y+1,1):qInfo(x.y,x.q+1);
const kwDoc=x=>S.meta.find(m=>m.id==='kwartaal-'+x.id);
function kwQ(){const T=TODAY(),c=qOf(T);if(T>=c.open)return c;const p=qPrev(c),d=kwDoc(p);if(T<=addD(p.end,21)&&!(d&&d.status==='klaar'))return p;return null}
const kwActive=()=>{const x=kwQ();if(!x)return null;const d=kwDoc(x);return d&&d.status==='klaar'?null:x};
const kwGoals=x=>S.goals.filter(g=>g.horizon==='kwartaal'&&(g.status!=='klaar'||g.closedBy==='kwartaal-'+x.id));
function kwCur(){const x=S.kwQ?qInfo(+S.kwQ.slice(0,4),+S.kwQ.slice(-1)):(kwQ()||qOf(TODAY()));const d=kwDoc(x);return {x,d:d||{id:'kwartaal-'+x.id,q:x.id,answers:{},nw:{},status:'open'}}}
async function kwSave(p){const {d}=kwCur();await save('meta',{...d,...p,startedAt:d.startedAt||Date.now()},false)}
const KW_STP=['Terugblik','Evaluatie','Successen','Richting','Nieuw doel','Meten','Focus beschermen','Afronden'];
const KW_Q={successen:'Wat zijn je belangrijkste successen en mijlpalen? Hoeveel voortgang op je BHAG en jaardoelen?',goed:'Wat ging goed? 3 tot 5 dingen en waarom',minder:'Wat ging minder goed? 3 tot 5 dingen en waarom',lessen:'Wat waren de grootste lessen?',jaar:'Jaardoelen check: voel ik dit nog steeds? Wat scherp ik aan?',bhag:'BHAG check: voel ik dit nog steeds?'};
function parseKpis(t){return String(t||'').split('\n').map(l=>l.replace(/^[\s•*-]+/,'').trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[\s:]+(\d+(?:[.,]\d+)?)\s*$/);return m?{t:m[1].trim(),now:0,target:num(m[2])}:{t:l,now:0,target:null}})}
function vKwartaal(){
  const {x,d}=kwCur(),done=d.status==='klaar',a=d.answers||{},nw=d.nw||{},G=kwGoals(x),nx=qNext(x),st=Math.min(8,Math.max(1,+(S.kwStep||d.step||1)));
  const q=(k,rows)=>tplArea('kq','',`answers.${k}`,KW_Q[k],a[k],rows||3,done);
  const has=p=>!!String(getPath(d,p)||'').trim();
  const okS={1:true,2:G.every(g=>String(getPath(g,'tpl.eval.hefboom')||'').trim()),3:has('answers.goed')||has('answers.successen'),4:has('answers.jaar')||has('nw.tpl.visie.woord'),5:has('nw.title')&&has('nw.tpl.hypothese.focus'),6:has('nw.kpis'),7:has('nw.tpl.nietDoen'),8:done};
  const sec=(n,t,body)=>+n!==st?'':`<section class="rvs rvcard"><p class="rvn">Stap ${n} van 8</p><h2>${esc(t)}</h2>${body}<div class="rvnav">${st>1?`<button data-a="kwStep" data-k="${st-1}">← ${esc(KW_STP[st-2])}</button>`:'<span></span>'}${st<8?`<button class="pri" data-a="kwStep" data-k="${st+1}">Volgende: ${esc(KW_STP[st])} →</button>`:''}</div></section>`;
  const gHead=g=>`<div class="rvgh"><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}"><b>${esc(g.title)}</b></a> <span class="kick">${Math.round(goalPct(g)*100)}%</span></div>`;
  const hyp=g=>{const h=g.tpl&&g.tpl.hypothese;if(h&&(h.focus||h.verwacht))return `<p class="kwhyp">Als ik ${esc(h.focus||'...')}, dan verwacht ik dat ${esc(h.verwacht||'...')}, omdat ${esc(String(h.bottleneck||'...').replace(/[.\s]+$/,''))}.</p>`;const n=goalNote(g);return n?`<p class="mut" style="margin:4px 0 8px;font-size:14px">Je hypothese staat in <a href="#n-${esc(n.id)}" data-a="nPeek" data-id="${esc(n.id)}">${esc(n.title)}</a>.</p>`:''};
  const jr=goalOrder(S.goals.filter(g=>g.horizon==='jaar'&&g.status!=='klaar'));
  const nwF=(p,l,rows)=>tplArea('kq','','nw.tpl.'+p,l,getPath(nw,'tpl.'+p),rows,done);
  const kp=parseKpis(nw.kpis),ms=String(nw.ms||'').split('\n').map(s=>s.replace(/^[\s•*-]+/,'').trim()).filter(Boolean);
  const task=open().find(i=>/kwartaal\s*review/i.test(i.title||''));
  return `<div class="vh"><div><p class="kick">${esc(x.label)} · ${esc(fmtD(x.start))} t/m ${esc(fmtD(x.end))}</p><h1>Kwartaalreview</h1></div><span class="${done?'':'mut'}">${done?'Afgerond':'Nieuw doel voor '+esc(nx.label)}</span></div>
  <nav class="rvstep" aria-label="Stappen">${KW_STP.map((l,k)=>`<button data-a="kwStep" data-k="${k+1}" class="${k+1===st?'on':''} ${okS[k+1]&&k+1!==1?'ok':''}"><span>${okS[k+1]&&k+1!==1?'✓':k+1}</span>${esc(l)}</button>`).join('')}</nav>
  <div class="grid rvgrid"><div>
  ${sec(1,'Terugblik op je kwartaaldoel',`${G.length?G.map(g=>`<div class="rvg">${gHead(g)}${hyp(g)}${goalStand(g,done)?`<div class="gsts">${goalStand(g,done)}</div>`:''}${krOf(g.id).length?`<p class="lbl">Milestones</p>${krList(krOf(g.id))}`:''}</div>`).join(''):'<p class="mut">Geen kwartaaldoel gevonden voor dit kwartaal.</p>'}<p class="mut" style="font-size:13px;margin:8px 0 0">Werk de stand bij en vink behaalde milestones af. Dat telt direct mee in Doelen en Daily.</p>`)}
  ${sec(2,'Evaluatie',G.map(g=>`<div class="rvg">${gHead(g)}${KW_T[6][1].map(([p,l])=>tplArea('gt',g.id,'tpl.'+p,l,getPath(g.tpl,p),3,done)).join('')}</div>`).join('')||'<p class="mut">Geen kwartaaldoel om te evalueren.</p>')}
  ${sec(3,'Successen, goed en minder goed',`${q('successen')}${q('goed',4)}${q('minder',4)}${q('lessen')}`)}
  ${sec(4,'Richting: vision, jaardoelen en BHAG',`<p class="lbl">Jaardoelen</p>${jr.map(g=>`<div class="rvg">${gHead(g)}${goalStand(g,done)?`<div class="gsts">${goalStand(g,done)}</div>`:''}</div>`).join('')}${q('jaar',2)}${q('bhag',2)}<p class="lbl" style="margin-top:14px">Vision voor ${esc(String(nx.y))}</p>${(()=>{const jv=jrVisie();return jv&&jv.y===nx.y&&Object.values(jv.v).some(x=>String(x||'').trim())?`<ul class="jrkw">${JR_VIS.map(([k,l])=>String(jv.v[k]||'').trim()?`<li><span class="mut">${esc(l.replace('het jaar',String(jv.y)))}</span> ${esc(jv.v[k])}</li>`:'').join('')}</ul><p class="mut" style="font-size:13px;margin:4px 0 0">Uit je jaarreview. Deze vision komt ook bij je nieuwe kwartaaldoel.</p>`:KW_T[0][1].map(([p,l])=>nwF(p,l,1)).join('')})()}`)}
  ${sec(5,'Nieuw kwartaaldoel: hypothese',`<label class="rvq"><span class="lbl">Titel van het doel voor ${esc(nx.label)}</span><input id="kq-title" data-kq="nw.title" value="${esc(nw.title||'')}" ${done?'readonly':''}></label><p class="mut" style="font-size:13px;margin:0 0 8px">Een kwartaaldoel is een experiment, geen belofte. Lukt de hypothese niet in 2 minuten, heroverweeg dan het doel.</p>${KW_T[1][1].map(([p,l])=>nwF(p,l,2)).join('')}${nwF('context',KW_FLD.context,3)}${nwF('jaarCheck',KW_FLD.jaarCheck,2)}${nwF('bhagCheck',KW_FLD.bhagCheck,2)}<label class="rvq"><span class="lbl">Valt onder jaardoel</span><select id="kq-par" data-kq="nw.parent" ${done?'disabled':''}>${opts(Object.fromEntries(jr.map(g=>[g.id,g.title])),nw.parent||'','Geen jaardoel')}</select></label>`)}
  ${sec(6,'Meten: KPI\'s en milestones',`${tplArea('kq','','nw.kpis',"KPI's: één per regel, met het doelgetal aan het eind (max. 3)",nw.kpis,3,done)}${kp.length?`<ul class="kwkp">${kp.map(k=>`<li>${esc(k.t)}${k.target!=null?` <span class="mut">doel ${esc(String(k.target))}</span>`:' <span class="warn">geen doelgetal</span>'}</li>`).join('')}</ul>`:''}${tplArea('kq','','nw.ms','Milestones: signalen, geen subdoelen. Eén per regel',nw.ms,3,done)}<p class="mut" style="font-size:13px;margin:4px 0 0">Twijfel? Kan ik alle milestones halen zonder dat mijn KPI beweegt? Ja = fout doel. Kan mijn KPI bewegen zonder dat alle milestones lukken? Ja = goed doel.</p>`)}
  ${sec(7,'Focus beschermen',`${nwF('nietDoen',KW_FLD.nietDoen,3)}${nwF('ontsporen',KW_FLD.ontsporen,3)}${nwF('always','ALWAYS',3)}${nwF('never','NEVER',3)}`)}
  ${sec(8,'Afronden',done?`<p style="margin:0">Afgerond op ${esc(new Date(d.doneAt).toLocaleString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}.${d.newGoal&&S.goals.find(g=>g.id===d.newGoal)?` Je nieuwe doel: <a href="#" data-a="gOpen" data-id="${esc(d.newGoal)}">${esc(S.goals.find(g=>g.id===d.newGoal).title)}</a>.`:''}</p>`:`<p style="margin:0 0 8px">Bij afronden:</p><ul class="sig"><li>${G.length?G.map(g=>esc(g.title)).join(', ')+' gaat op afgerond, met je evaluatie erbij.':'Er is geen oud kwartaaldoel om af te ronden.'}</li><li>${nw.title?`<b>${esc(nw.title)}</b> wordt je kwartaaldoel voor ${esc(nx.label)}, tot ${esc(fmtD(nx.end))}, met ${kp.length} KPI's en ${ms.length} milestones.`:'<span class="warn">Je nieuwe doel heeft nog geen titel (stap 5).</span>'}</li><li>De review komt als notitie bij Weekly reviews.</li></ul>${task?`<p class="mut" style="font-size:13px">Vink daarna zelf je taak <a href="#" data-a="openit" data-id="${esc(task.id)}">${esc(task.title)}</a> af.</p>`:''}<div class="ctl"><button class="pri" data-a="kwDone" ${nw.title?'':'disabled'}>Rond kwartaalreview af</button></div>`)}
  </div><aside><div class="box"><h3>Hoe het werkt</h3><p class="mut" style="margin:0;font-size:14px">De review staat vanaf de 15e van de laatste maand van het kwartaal klaar. Stap 1 en 2 kijken terug op je huidige doel, stap 4 tot en met 7 vullen het sjabloon voor je volgende doel.</p></div>
  ${(()=>{const L=oldRv().filter(n=>/quarterly review|kwartaalreview/i.test(n.title||'')).slice(0,6);return L.length?`<div class="box"><h3>Eerdere kwartaalreviews</h3>${L.map(n=>`<p style="margin:0 0 6px"><a href="#n-${esc(n.id)}" data-a="nPeek" data-id="${esc(n.id)}">${esc(n.title)}</a></p>`).join('')}</div>`:''})()}</aside></div>`}
function kwMd(x,d,G){const a=d.answers||{},L=[];
  for(const g of G){L.push('## '+g.title,'');const st=goalTxt(g);if(st)L.push('**Stand:** '+st,'');const ms=krOf(g.id);if(ms.length)L.push(...ms.map(i=>'- ['+(i.status==='klaar'?'x':' ')+'] '+i.title),'');
    for(const [p,l] of KW_T[6][1]){const v=String(getPath(g.tpl,p)||'').trim();if(v)L.push('**'+l+'** '+v,'')}}
  for(const k of Object.keys(KW_Q))if(String(a[k]||'').trim())L.push('## '+KW_Q[k],'',String(a[k]).trim(),'');
  const nw=d.nw||{};if(nw.title)L.push('## Nieuw doel: '+nw.title,'',...(getPath(nw,'tpl.hypothese.focus')?['Als ik '+getPath(nw,'tpl.hypothese.focus')+', dan verwacht ik dat '+(getPath(nw,'tpl.hypothese.verwacht')||'...')+', omdat '+(getPath(nw,'tpl.hypothese.bottleneck')||'...')+'.','']:[]));
  return L.join('\n').trim()}
/* ---- Jaardoelen met het jaarsjabloon en de jaarreview (16 dec) ---- */
const JR_T=[
  ['Richting',[['omschrijving','Waar gaat dit doel over'],['richting','Wat betekent dit jaardoel concreet aan het eind van het jaar? Wat is er anders dan nu? Waar zeg ik vaker ja tegen?']]],
  ['Waarom dit doel telt',[['waarom','Waarom is dit belangrijk voor mij nu (niet ooit)? Wat kost het me als ik dit niet doe?']]],
  ['Keuzefilter',[['vaker','Dit jaar kies ik vaker voor'],['nietVoor','Dit jaar kies ik bewust niet voor']]],
  ['Relatie tot BHAG',[['bhag','Dit jaardoel helpt mijn BHAG omdat (1 zin)']]],
  ['Wat dit jaardoel NIET is',[['nietIs','Om focus te bewaren, betekent dit doel niet dat ik']]],
  ['Kwartaalcheck',[['kw.Q1','Q1'],['kw.Q2','Q2'],['kw.Q3','Q3'],['kw.Q4','Q4']]],
  ['Evaluatie (bij de jaarreview)',[['eval.veranderd','Wat is er door dit jaardoel structureel veranderd?'],['eval.aanname','Wat bleek een verkeerde aanname?'],['eval.meenemen','Wat neem ik mee naar volgend jaar?']]]];
const JR_FLD=Object.fromEntries(JR_T.flatMap(([,F])=>F));
const JR_NEW=['omschrijving','richting','waarom','vaker','nietVoor','bhag','nietIs'];
const JR_VIS=[['woord','Een woord voor het jaar'],['prio','Mijn #1 prioriteit'],['altijd','Wat ik ALTIJD doe'],['nooit','Wat ik NOOIT doe']];
const JR_Q={momenten:'Welke momenten en mijlpalen maakten dit jaar? Kort, als hoofdstukken',stoppen:'Wat herhaal ik liever niet meer volgend jaar? (stoppen)',versterken:'Wat werkte zó goed dat ik het vaker wil inzetten? (versterken)',scherpstellen:'Welke jaardoelen voelden richtinggevend, welke vooral wenselijk? (scherpstellen)',focus:'Wat wordt mijn dominante focus voor het komende jaar? (actie)',bhag:'BHAG check: voel ik dit nog steeds? Wat scherp ik aan?'};
const JR_STP=['Terugblik','Evaluatie','Jaarvragen','BHAG en vision','Jaardoelen kiezen','Uitwerken','Afronden'];
/* De jaarreview staat klaar van 1 december tot hij af is, uiterlijk 31 januari. */
const jrDoc=y=>S.meta.find(m=>m.id==='jaar-'+y);
function jrY(){const T=TODAY(),y=+T.slice(0,4),mo=+T.slice(5,7);if(mo===12)return y;if(mo===1&&!(jrDoc(y-1)&&jrDoc(y-1).status==='klaar'))return y-1;return null}
const jrActive=()=>{const y=jrY();if(y==null)return null;const d=jrDoc(y);return d&&d.status==='klaar'?null:y};
const jrGoals=y=>S.goals.filter(g=>g.horizon==='jaar'&&(g.status!=='klaar'||g.closedBy==='jaar-'+y)&&String(g.deadline||y).slice(0,4)<=String(y));
function jrCur(){const y=S.jrY||jrY()||+TODAY().slice(0,4);const d=jrDoc(y);return {y,d:d||{id:'jaar-'+y,y,answers:{},nw:{},keep:{},status:'open'}}}
async function jrSave(p){const {d}=jrCur();await save('meta',{...d,...p,startedAt:d.startedAt||Date.now()},false)}
const jrNewList=nw=>Object.entries((nw&&nw.goals)||{}).map(([k,v])=>({k,...v})).sort((a,b)=>(a.ord||0)-(b.ord||0));
const jrVisie=()=>{const y=+TODAY().slice(0,4);for(const yy of [y,y-1]){const d=jrDoc(yy);if(d&&d.status==='klaar'&&d.nw&&d.nw.visie&&yy+1>=y)return {y:yy+1,v:d.nw.visie}}return null};
function vJaar(){
  const {y,d}=jrCur(),done=d.status==='klaar',a=d.answers||{},nw=d.nw||{},keep=d.keep||{},G=goalOrder(jrGoals(y)),ny=y+1,st=Math.min(7,Math.max(1,+(S.jrStep||d.step||1)));
  const q=(k,rows)=>tplArea('jq','',`answers.${k}`,JR_Q[k],a[k],rows||3,done);
  const has=p=>!!String(getPath(d,p)||'').trim();
  const NG=jrNewList(nw);
  const okS={1:true,2:G.length>0&&G.every(g=>String(getPath(g,'tpl.eval.veranderd')||getPath(g,'tpl.eval.meenemen')||'').trim()),3:has('answers.focus'),4:has('nw.visie.woord')||has('answers.bhag'),5:NG.length>0&&G.every(g=>keep[g.id]),6:NG.length>0&&NG.every(g=>String(g.title||'').trim()&&String(getPath(g,'tpl.richting')||'').trim()),7:done};
  const sec=(n,t,body)=>+n!==st?'':`<section class="rvs rvcard"><p class="rvn">Stap ${n} van 7</p><h2>${esc(t)}</h2>${body}<div class="rvnav">${st>1?`<button data-a="jrStep" data-k="${st-1}">← ${esc(JR_STP[st-2])}</button>`:'<span></span>'}${st<7?`<button class="pri" data-a="jrStep" data-k="${st+1}">Volgende: ${esc(JR_STP[st])} →</button>`:''}</div></section>`;
  const gHead=g=>`<div class="rvgh"><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}"><b>${esc(g.title)}</b></a> <span class="kick">${Math.round(goalPct(g)*100)}%</span></div>`;
  const kwG=S.goals.filter(g=>g.horizon==='kwartaal'&&String(g.deadline||'').startsWith(String(y)));
  const kwN=S.notes.filter(n=>n.status!=='weg'&&(n.tags||[]).includes('kwartaaldoel')&&(n.tags||[]).includes(String(y))&&!kwG.some(g=>g.title===n.title));
  const bhag=S.notes.filter(n=>n.status!=='weg'&&(n.tags||[]).includes('bhag')).sort((a,b)=>String(a.title).length-String(b.title).length)[0];
  const ngF=(g,p,l,rows)=>tplArea('jq','',`nw.goals.${g.k}.tpl.${p}`,l,getPath(g,'tpl.'+p),rows,done);
  const pm=p=>{const g=S.goals.find(x=>x.id===p);return g?g.title:''};
  return `<div class="vh"><div><p class="kick">${esc(String(y))} · terugblik en richting voor ${esc(String(ny))}</p><h1>Jaarreview</h1></div><span class="${done?'':'mut'}">${done?'Afgerond':'Jaardoelen voor '+esc(String(ny))}</span></div>
  <nav class="rvstep" aria-label="Stappen">${JR_STP.map((l,k)=>`<button data-a="jrStep" data-k="${k+1}" class="${k+1===st?'on':''} ${okS[k+1]&&k+1!==1?'ok':''}"><span>${okS[k+1]&&k+1!==1?'✓':k+1}</span>${esc(l)}</button>`).join('')}</nav>
  <div class="grid rvgrid"><div>
  ${sec(1,'Terugblik op '+y,`<p class="lbl">Jaardoelen</p>${G.map(g=>`<div class="rvg">${gHead(g)}${goalStand(g,done)?`<div class="gsts">${goalStand(g,done)}</div>`:''}${(()=>{const kw=(g.tpl&&g.tpl.kw)||{};const L=['Q1','Q2','Q3','Q4'].filter(k=>String(kw[k]||'').trim());return L.length?`<ul class="jrkw">${L.map(k=>`<li><b>${k}</b> ${esc(kw[k])}</li>`).join('')}</ul>`:''})()}</div>`).join('')||'<p class="mut">Geen jaardoelen gevonden.</p>'}
    ${kwG.length+kwN.length?`<p class="lbl" style="margin-top:14px">Kwartaaldoelen in ${esc(String(y))}</p><ul class="jrkw">${kwG.map(g=>`<li><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}">${esc(g.title)}</a> <span class="mut">${g.status==='klaar'?'afgerond':Math.round(goalPct(g)*100)+'%'}</span>${getPath(g,'tpl.eval.hefboom')?`<br><span class="mut">Hefboom: ${esc(getPath(g,'tpl.eval.hefboom'))}</span>`:''}</li>`).join('')}${kwN.map(n=>`<li><a href="#n-${esc(n.id)}" data-a="nPeek" data-id="${esc(n.id)}">${esc(n.title)}</a> <span class="mut">uit Notion</span></li>`).join('')}</ul>`:''}
    <p class="mut" style="font-size:13px;margin:8px 0 0">Werk de stand bij waar nodig. Dat telt direct mee in Doelen en Daily.</p>`)}
  ${sec(2,'Evaluatie per jaardoel',G.map(g=>`<div class="rvg">${gHead(g)}${JR_T[6][1].map(([p,l])=>tplArea('gt',g.id,'tpl.'+p,l,getPath(g.tpl,p),2,done)).join('')}</div>`).join('')||'<p class="mut">Geen jaardoelen om te evalueren.</p>')}
  ${sec(3,'Jaarvragen',`<p class="mut" style="font-size:14px;margin:0 0 6px">Geen lange review: je reflecteert het hele jaar al. Deze vragen helpen je betere keuzes te maken voor ${esc(String(ny))}.</p>${q('momenten')}${q('stoppen')}${q('versterken')}${q('scherpstellen')}${q('focus',2)}`)}
  ${sec(4,'BHAG en vision voor '+ny,`${bhag?`<p style="margin:0 0 6px"><a href="#n-${esc(bhag.id)}" data-a="nPeek" data-id="${esc(bhag.id)}">Lees je ${esc(bhag.title)}</a></p>`:''}${q('bhag',2)}<p class="lbl" style="margin-top:14px">Vision voor ${esc(String(ny))}</p>${JR_VIS.map(([k,l])=>tplArea('jq','','nw.visie.'+k,l.replace('het jaar',String(ny)),getPath(nw,'visie.'+k),1,done)).join('')}`)}
  ${sec(5,'Jaardoelen voor '+ny,`<p class="mut" style="font-size:14px;margin:0 0 8px">Een jaardoel stuurt keuzes, geen acties. Als je het kunt plannen, hoort het hier niet.</p>${G.map(g=>`<div class="rvg jrkeep">${gHead(g)}<div class="seg">${[['door','Doorzetten naar '+ny],['stop','Afronden']].map(([v,l])=>`<button data-a="jrKeep" data-id="${esc(g.id)}" data-k="${v}" class="${keep[g.id]===v?'on':''}" ${done?'disabled':''}>${esc(l)}</button>`).join('')}</div></div>`).join('')}
    <p class="lbl" style="margin-top:14px">Je jaardoelen voor ${esc(String(ny))}</p>${NG.length?`<ul class="jrkw">${NG.map(g=>`<li>${esc(g.title||'Nieuw jaardoel')}${g.from?' <span class="mut">doorgezet</span>':''}${g.parent?` <span class="mut">onder ${esc(pm(g.parent)||NG.find(x=>x.k===g.parent)?.title||'')}</span>`:''}</li>`).join('')}</ul>`:'<p class="mut">Nog geen. Zet doelen door of voeg een nieuw doel toe.</p>'}${done?'':`<div class="ctl"><button data-a="jrAdd">+ Nieuw jaardoel</button></div>`}<p class="mut" style="font-size:13px;margin:6px 0 0">Houd het bij drie à vier. Minder doelen is meer focus.</p>`)}
  ${sec(6,'Jaardoelen uitwerken',NG.map((g,n)=>`<div class="rvg"><p class="kick" style="margin:0">Jaardoel ${n+1} van ${NG.length}${g.from?' · doorgezet uit '+y:''}</p><label class="rvq"><span class="lbl">Titel</span><input id="jq-${esc(g.k)}-title" data-jq="nw.goals.${esc(g.k)}.title" value="${esc(g.title||'')}" ${done?'readonly':''}></label>${JR_NEW.map(p=>ngF(g,p,JR_FLD[p],p==='bhag'?1:2)).join('')}${tplArea('jq','',`nw.goals.${g.k}.kpi`,'Hoe weet ik dat het gelukt is? Eventueel een getal aan het eind, zoals 135 sportmomenten',g.kpi,2,done)}${done||g.from?'':`<div class="ctl"><button class="ghost" data-a="jrDel" data-k="${esc(g.k)}">Haal dit doel weg</button></div>`}</div>`).join('')||'<p class="mut">Kies eerst je jaardoelen in stap 5.</p>')}
  ${sec(7,'Afronden',done?`<p style="margin:0">Afgerond op ${esc(new Date(d.doneAt).toLocaleString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}. Je jaardoelen voor ${esc(String(ny))} staan bij <a href="#doelen">Doelen</a>.</p>`:`<p style="margin:0 0 8px">Bij afronden:</p><ul class="sig"><li>${G.length?G.map(g=>esc(g.title)).join(', ')+' gaan op afgerond, met je evaluatie erbij.':'Er zijn geen jaardoelen om af te ronden.'}</li><li>${NG.length?`${NG.length} jaardoel${NG.length>1?'en':''} voor ${esc(String(ny))}: ${NG.map(g=>'<b>'+esc(g.title||'zonder titel')+'</b>').join(', ')}.`:'<span class="warn">Je hebt nog geen jaardoelen voor '+esc(String(ny))+' (stap 5).</span>'}</li><li>Je vision voor ${esc(String(ny))} komt bovenaan Doelen.</li><li>De review komt als notitie bij Weekly reviews.</li></ul><div class="ctl"><button class="pri" data-a="jrDone" ${NG.length&&NG.every(g=>String(g.title||'').trim())?'':'disabled'}>Rond jaarreview af</button></div>`)}
  </div><aside><div class="box"><h3>Hoe het werkt</h3><p class="mut" style="margin:0;font-size:14px">De jaarreview staat vanaf 1 december klaar. Doe hem vóór je kwartaalreview van Q4, dan hangt je nieuwe kwartaaldoel meteen onder een jaardoel voor ${esc(String(ny))}.</p></div>
  ${(()=>{const L=S.notes.filter(n=>n.status!=='weg'&&/yearly review|jaarreview|jaarlijkse review/i.test(n.title||'')).slice(0,6);return L.length?`<div class="box"><h3>Eerdere jaarreviews en sjablonen</h3>${L.map(n=>`<p style="margin:0 0 6px"><a href="#n-${esc(n.id)}" data-a="nPeek" data-id="${esc(n.id)}">${esc(n.title)}</a></p>`).join('')}</div>`:''})()}</aside></div>`}
function jrMd(y,d,G){const a=d.answers||{},L=[],nw=d.nw||{};
  for(const g of G){L.push('## '+g.title,'');const st=goalTxt(g);if(st)L.push('**Stand:** '+st,'');
    for(const [p,l] of JR_T[6][1]){const v=String(getPath(g.tpl,p)||'').trim();if(v)L.push('**'+l+'** '+v,'')}
    L.push('**Keuze:** '+((d.keep||{})[g.id]==='door'?'doorgezet':'afgerond'),'')}
  for(const k of Object.keys(JR_Q))if(String(a[k]||'').trim())L.push('## '+JR_Q[k],'',String(a[k]).trim(),'');
  const v=nw.visie||{};if(Object.values(v).some(x=>String(x||'').trim())){L.push('## Vision '+(y+1),'');for(const [k,l] of JR_VIS)if(String(v[k]||'').trim())L.push('**'+l.replace('het jaar',String(y+1))+':** '+v[k],'');}
  const NG=jrNewList(nw);if(NG.length){L.push('## Jaardoelen '+(y+1),'');for(const g of NG)L.push('- **'+(g.title||'')+'**'+(getPath(g,'tpl.richting')?': '+String(getPath(g,'tpl.richting')).split('\n')[0]:''));L.push('')}
  return L.join('\n').trim()}
function vDoelen(){
  const mv=g=>{const its=g.horizon==='week'&&g.project?S.items.filter(i=>{const p=proj(i.project);return p&&(p.id===g.project||p.parent===g.project)}):S.items.filter(i=>goalOf(i)===g.id&&!i.kr);const last=Math.max(0,...its.map(i=>i.updatedAt||i.createdAt||0));return {n:its.filter(isOpen).length,d:last?age(last):null}};
  const wk=S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar'),w=weekly();
  const col=h=>{const gs=goalOrder(S.goals.filter(g=>g.horizon===h&&g.status!=='klaar'));
    return `<div><div class="sec" style="margin-top:0"><h2>${HOR[h]}</h2>${h==='week'?`<span class="${wk.length>3?'warn':'mut'}">${wk.length} van 3</span>`:`<button class="ghost sm" data-a="gNew" data-k="${h}">+ ${h==='jaar'?'Jaardoel':'Kwartaaldoel'}</button>`}</div>${gs.map(g=>{const m=mv(g),still=m.d===null||m.d>STIL;
      if(S.gedit===g.id)return goalForm(g);
      const kr=krOf(g.id),wp=h==='week'?proj(g.project):null,wdone=wp?S.items.filter(i=>{const p=proj(i.project);return p&&(p.id===wp.id||p.parent===wp.id)&&((i.doneAt&&age(i.doneAt)<=7)||(i.lastDone&&age(i.lastDone)<=7))}).length:0;
      return `<div class="card"><a href="#" class="plain" data-a="gOpen" data-id="${esc(g.id)}"><b>${esc(g.title)}</b></a>${h==='week'?`<p class="mut" style="margin:4px 0 0;font-size:13px">${wp?`<a href="#p-${esc(wp.id)}" class="plain">${esc(pname(wp))}</a> · ${wdone} afgerond deze week · ${m.n} open`:'Onderhoud, geen project'}</p>`:''}${g.kpi&&!kr.length?`<p class="mut" style="margin:4px 0 0;white-space:pre-line;font-size:14px">${esc(g.kpi)}</p>`:''}${(g.kpis||[]).length?g.kpis.map(k=>kpiBar({kpiNow:k.now,kpiTarget:k.target,kt:k.t})).join(''):kr.length&&g.krStand?kpiBar({kpiNow:kr.filter(i=>i.status==='klaar').length,kpiTarget:kr.length,deadline:g.deadline}):kpiBar(g)}${kr.length?krList(kr):''}${h!=='week'&&S.kradd===g.id?`<form class="add kradd" data-f="kr" data-id="${esc(g.id)}"><input id="kr-${esc(g.id)}" placeholder="Taak bij dit doel, Enter bewaart" aria-label="Taak bij ${esc(g.title)}"></form>`:''}${h==='week'?'':`<p class="${still&&h!=='jaar'?'warn':'mut'}" style="margin:6px 0 0;font-size:13px">${m.n} open · ${m.d===null?'nog niets gekoppeld':(m.d===0?'vandaag nog bewogen':'laatste beweging '+m.d+' d geleden')}</p>`}${goalNotes(g.id).length?`<div style="margin-top:8px">${goalNotes(g.id).map(n=>`<p style="margin:0 0 4px;font-size:14px"><a href="#n-${esc(n.id)}" class="wl" data-a="nPeek" data-id="${esc(n.id)}">${esc(n.title||'Zonder titel')}</a></p>`).join('')}</div>`:''}<div class="ctl" style="margin-top:6px"><button class="ghost" style="min-height:30px;font-size:13px" data-a="gEdit" data-id="${esc(g.id)}">Bewerk</button>${h!=='week'?`<button class="ghost" style="min-height:30px;font-size:13px" data-a="krOpen" data-id="${esc(g.id)}">+ Taak</button>`:''}<button class="ghost" style="min-height:30px;font-size:13px" data-a="nForGoal" data-id="${esc(g.id)}">+ Notitie</button><button class="ghost" style="min-height:30px;font-size:13px" data-a="gdone" data-id="${esc(g.id)}">Rond af</button></div></div>`}).join('')||(h==='week'?'<p class="empty">Nog geen weekfocus. Je kiest hem in de <a href="#review">weekly review</a>.</p>':'<p class="empty">Nog geen doelen.</p>')}</div>`};
  const wh=w?`<div class="box acc" style="margin-bottom:24px"><p class="kick">Weekly review · voorbereid ${esc(new Date(w.createdAt).toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}))}</p><h2 style="font-size:24px;margin:6px 0 4px">Opruimen is gedaan, kiezen is aan jou</h2>
    <div class="cols" style="margin-top:10px"><div><p class="lbl">Reset en opruimen</p>${(w.opruimen||[]).length?`<ul class="sig">${w.opruimen.map(t=>`<li>${esc(oprNorm(t).t)}</li>`).join('')}</ul>`:'<p class="empty">Niets.</p>'}</div>
    <div><p class="lbl">Richting-check</p>${(w.doelen||[]).map(d=>`<p style="margin:0 0 8px;font-size:14px"><b>${esc(d.title)}</b><br><span class="mut">${esc(d.status||'')}</span></p>`).join('')}</div>
    <div><p class="lbl">Voorstel weekfocus</p><ol style="margin:0;padding-left:20px;font-size:14px">${(w.focus||[]).slice(0,3).map(f=>`<li style="margin-bottom:6px"><b>${esc(f.title)}</b>${f.why?`<br><span class="mut">${esc(f.why)}</span>`:''}</li>`).join('')}</ol></div></div>
    <p class="mut" style="margin:10px 0 0;font-size:14px">Terugblik, energie, wins en lessen doe je in je eigen template.</p>
    <div class="ctl"><a class="btn pri" href="#review">Start de weekly review</a></div></div>`:'';
  const visie=S.notes.filter(n=>n.status!=='weg'&&(n.tags||[]).some(t=>t==='bhag'||t==='visie')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const gids=new Set(S.goals.map(g=>g.id)),overig=S.notes.filter(n=>n.status!=='weg'&&!gids.has(n.goal)&&!visie.includes(n)&&(n.tags||[]).includes('doelen')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const kwa=kwActive(),jra=jrActive(),jv=jrVisie();
  return `<div class="vh"><h1>Doelen</h1></div>${jra!=null?`<div class="box acc kwban"><div><p class="kick">Jaarreview ${esc(String(jra))}</p><b>Kijk terug op ${esc(String(jra))} en kies je jaardoelen voor ${esc(String(jra+1))}</b></div><a class="btn pri" href="#jaar">${jrDoc(jra)?'Ga verder':'Start'}</a></div>`:''}${jv&&Object.values(jv.v).some(x=>String(x||'').trim())?`<div class="box jrvis"><p class="kick">Vision ${esc(String(jv.y))}</p>${JR_VIS.map(([k,l])=>String(jv.v[k]||'').trim()?`<p><span class="mut">${esc(l.replace('het jaar',String(jv.y)))}</span> <b>${esc(jv.v[k])}</b></p>`:'').join('')}</div>`:''}${kwa?`<div class="box acc kwban"><div><p class="kick">Kwartaalreview ${esc(kwa.label)}</p><b>Kijk terug op dit kwartaal en stel je doel voor ${esc(qNext(kwa).label)} op</b></div><a class="btn pri" href="#kwartaal">${kwDoc(kwa)?'Ga verder':'Start'}</a></div>`:''}${visie.length?`<div class="sec" style="margin-top:0"><h2>Visie</h2></div>${noteGrid(visie,'',{gallery:true})}`:''}<div class="cols">${col('jaar')}${col('kwartaal')}${col('week')}</div>
  ${(habits().list||[]).length?`<div class="sec"><h2>Habits</h2><span class="mut">laatste 30 dagen</span></div><div class="hlist">${habits().list.map(h=>{const r=habRun(h.id);return `<div class="hrow"><b>${esc(h.title)}</b><span class="hgrid">${habGrid(h.id,30)}</span><span class="hnum"><span title="Huidige reeks">🔥 ${r.cur}</span><span class="mut">record ${r.best}</span><span class="mut">${r.n30}/30</span></span></div>`}).join('')}</div>`:''}
  ${overig.length?`<div class="sec"><h2>Doelen en reviews uit je notities</h2><span class="mut">${overig.length}</span></div>${noteGrid(overig)}`:''}
  <div class="card" style="margin-top:20px"><b>Doel toevoegen</b><form class="add" data-f="goal"><input id="ng-title" aria-label="Doel" placeholder="Doel" required><select id="ng-hor" aria-label="Horizon">${opts({jaar:'Jaar',kwartaal:'Kwartaal',week:'Week'},'week')}</select><select id="ng-par" aria-label="Onder doel">${opts(Object.fromEntries(S.goals.filter(g=>g.horizon!=='week'&&g.status!=='klaar').map(g=>[g.id,g.title])),'','Onder geen doel')}</select><input id="ng-kpi" aria-label="KPI" placeholder="KPI of klaar als"><button class="pri">Toevoegen</button></form></div>`;
}
function vProject(pid){
  const p=proj(pid);if(!p)return vNu();
  const desc=id=>S.projects.filter(c=>c.parent===id&&!pArch(c.id)).flatMap(c=>[c,...desc(c.id)]);const kidsL=desc(p.id).map(c=>[c,open().filter(i=>i.project===c.id&&['taak','uitgezet'].includes(i.kind))]).filter(([c,a])=>a.length);
  const L=open().filter(i=>(i.project===p.id||(i.also||[]).includes(p.id))&&i.kind!=='inbox'),by=k=>L.filter(i=>i.kind===k).sort(sorter),dl=daysTo(p.deadline),url=safeUrl(p.url);
  const vs=inbox().filter(i=>i.voorstel&&i.voorstel.project===p.id);
  const head=p.para==='project'?`<p class="${!p.outcome||(dl!==null&&dl<0)?'warn':'mut'}" style="margin:4px 0 0">${p.outcome?'Uitkomst: '+esc(p.outcome):'Uitkomst ontbreekt'} · ${p.deadline?'deadline '+esc(fmtD(p.deadline))+(dl!==null?' ('+dl+' dagen)':''):'geen deadline'}</p>`:'';
  const par=p.parent&&proj(p.parent);
  const sect=(k,acts,lab)=>by(k).length?`<div class="sec"><h2>${lab}</h2><span class="mut">${by(k).length}</span></div>${list(by(k),acts,'',{noProj:true})}`:'';
  return `<div class="vh"><div><p class="kick">${p.para==='project'?'Project':'Area'}${par?' · '+esc(par.name):''} · ${esc(TYPE[p.type]||'')}</p><h1>${esc(p.name)}</h1>${head}${p.note?`<p class="mut" style="margin:4px 0 0;font-size:14px">${esc(p.note)}</p>`:''}</div></div>
  ${pArch(p.id)?(r=>`<div class="arban"><span>${p.status==='klaar'?(p.para==='project'?'Afgerond':'Gearchiveerd')+' op '+esc(arDate(p))+'. Staat in het archief en niet meer in het menu of in Zoeken.':'Valt onder '+esc(r?r.name:'')+', en dat staat in het archief.'}</span>${p.status==='klaar'?`<button class="sm" data-a="preopen" data-id="${esc(p.id)}">Heropen</button>`:r?`<a class="btn sm" href="#p-${esc(r.id)}">Naar ${esc(r.name)}</a>`:''}<a class="btn sm ghost" href="#archief">Archief</a></div>`)(pArchRoot(p.id)):''}
  ${url?'':`<details class="plinkd"><summary><span class="kick">Claude Project koppelen</span></summary><form class="add plink" data-f="plink" data-id="${esc(p.id)}"><input id="plink-${esc(p.id)}" type="url" placeholder="Link naar het Claude Project" aria-label="Link naar Claude Project"><button>Koppel</button></form></details>`}
  <div class="ptabs"><button data-a="ptab" data-id="${esc(p.id)}" data-k="taken" class="${(S.ptab[p.id]||'taken')==='taken'?'on':''}">Taken <span class="mut">${L.filter(i=>i.kind!=='idee').length}</span></button><button data-a="ptab" data-id="${esc(p.id)}" data-k="notities" class="${S.ptab[p.id]==='notities'?'on':''}">Notities <span class="mut">${notesOf(p.id).length}</span></button><span class="ptact">${url?`<a class="btn sm" href="${esc(appUrl(url))}" target="_blank" rel="noopener">Open Claude Project ↗</a>`:''}${p.para!=='project'&&!p.parent?`<button class="sm" data-a="subarea" data-id="${esc(p.id)}">+ ${p.type==='klant'?'Klant':'Sub-area'}</button>`:''}<button class="sm" data-a="pedit" data-id="${esc(p.id)}">Bewerk</button></span></div>
  <div class="grid pj"><div>${S.ptab[p.id]==='notities'?`<div class="ctl" style="margin:0 0 12px"><button class="pri" data-a="nNewP" data-id="${esc(p.id)}">+ Notitie in ${esc(p.name)}</button></div>${noteGrid(notesOf(p.id),'Nog geen notities in dit project.',{noProj:!p.parent})}`:`${sect('taak',['today','morgen','toidee'],'Taken')||(kidsL.length?'':'<p class="empty">Geen open taken.</p>')}<button class="addrow" data-a="addIn" data-id="${esc(p.id)}">+ Taak toevoegen</button>${kidsL.map(([c,arr])=>`<div class="sec"><h2><a href="#p-${esc(c.id)}" class="plain">${esc(c.name)}</a></h2><span class="mut">${arr.length}</span></div>${list(arr.sort(sorter),['today','morgen'],'',{noProj:true})}`).join('')}${sect('uitgezet',['back'],'Uitgezet')}${sect('bouwsteen',[],'Bouwstenen')}${sect('routine',[],'Routines')}${by('idee').length?`<details><summary class="sec"><h2>Ideeën en later</h2><span class="mut">${by('idee').length}</span></summary>${list(by('idee'),['totaak','weg'],'',{noProj:true})}</details>`:''}${doneBlock(p.id)}${notesOf(p.id).length?`<div class="sec"><h2>Laatste notities</h2><a href="#" data-a="ptab" data-id="${esc(p.id)}" data-k="notities" class="mut">alle ${notesOf(p.id).length}</a></div>${noteGrid(notesOf(p.id).slice(0,3),'',{noProj:true})}`:''}`}</div>
  <aside>${chatCard(p.id,'Claude voor '+p.name,'Plak de notitie van een meeting: Claude zet de vervolgacties als voorstel klaar. Of vraag: wat is de stand, wat ligt stil, wat moet er nog van anderen komen?')}
  ${vs.length?`<div class="box"><h3>Voorstellen (${vs.length})</h3>${vs.map(i=>`<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b style="font-size:14px">${esc(i.title)}</b><p class="mut" style="margin:2px 0 0;font-size:13px">${esc([KSEL[i.voorstel.kind==='uitgezet'?(i.voorstel.wait||'delegated'):i.voorstel.kind],i.voorstel.person&&'bij '+i.voorstel.person,i.voorstel.plan&&fmtD(i.voorstel.plan),i.voorstel.why].filter(Boolean).join(' · '))}</p><div class="ctl" style="margin-top:6px"><button class="pri" style="min-height:30px;font-size:13px" data-a="akkoord" data-id="${esc(i.id)}">Akkoord</button><button style="min-height:30px;font-size:13px" data-a="openit" data-id="${esc(i.id)}">Aanpassen</button><button style="min-height:30px;font-size:13px" data-a="weg" data-id="${esc(i.id)}">Weg</button></div></div>`).join('')}<div class="ctl"><button data-a="akkoordP" data-id="${esc(p.id)}">Alle ${vs.length} akkoord</button></div></div>`:''}</aside></div>`;
}
function searchBox(){if(S.search==null)return '';const q=S.search.trim().toLowerCase();
  const has=v=>String(v||'').toLowerCase().includes(q);
  const arI=i=>!isOpen(i)&&i.project&&pArch(i.project),arN=n=>notePara(n)==='archief',inA=S.srArch;
  const hitsA=q.length<2?[]:S.items.filter(i=>i.status!=='weg').filter(i=>[i.title,i.note,i.person,(proj(i.project)||{}).name,...kidsOf(i).map(x=>x.title)].some(has)).sort((a,b)=>(isOpen(b)-isOpen(a))||sorter(a,b)).slice(0,40);
  const hits=hitsA.filter(i=>inA||!arI(i));
  const phA=q.length<2?[]:S.projects.filter(p=>has(p.name)||has(p.outcome)),ph=phA.filter(p=>inA||!pArch(p.id));
  const op=hits.filter(isOpen),dn=hits.filter(i=>!isOpen(i));
  const nhA=q.length<2?[]:S.notes.filter(n=>n.status!=='weg').filter(n=>[n.title,n.snippet,n.summary,(n.tags||[]).join(' ')].some(has)),nh=nhA.filter(n=>inA||!arN(n)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,12);
  const nArc=phA.filter(p=>pArch(p.id)).length+hitsA.filter(arI).length+nhA.filter(arN).length;
  const arLine=nArc?`<p class="srarch mut">${inA?'Ook het archief is doorzocht.':nArc+' '+(nArc===1?'resultaat':'resultaten')+' in het archief verborgen.'} <button class="lb" data-a="srArch">${inA?'Verberg archief':'Toon ook archief'}</button></p>`:'';
  return `<div class="box acc" id="srbox"><div class="pnl-h" style="margin:0"><p class="kick" style="margin:0">Zoeken</p><button class="ghost" data-a="srchClose" style="min-height:30px;font-size:13px">Sluit</button></div><input id="srch" type="search" style="width:100%;margin-top:8px" aria-label="Zoeken" placeholder="Zoeken${matchMedia('(pointer:coarse)').matches?'':'   (Ctrl K)'}" value="${esc(S.search)}">${arLine}
  ${ph.length?`<div class="sproj">${ph.map(p=>`<a href="#p-${esc(p.id)}">${esc(pname(p))}${pArch(p.id)?' <span class="mut">· archief</span>':''}</a>`).join('')}</div>`:''}
  ${q.length<2?'':(op.length||dn.length)?(op.length?`<p class="lbl">Taken</p>`:'')+list(op,['today'])+(dn.length?`<details><summary class="sec"><h2 style="font-size:16px">Afgerond</h2><span class="mut">${dn.length}</span></summary>${dn.map(i=>`<p class="srow" data-open="${esc(i.id)}">${esc(i.title)}${parOf(i)?' <span class="mut">· subtaak van '+esc(parOf(i).title)+'</span>':''}${i.doneAt?' · '+esc(new Date(i.doneAt).toLocaleDateString('nl-NL',{day:'numeric',month:'short'})):''}</p>`).join('')}</details>`:''):(ph.length||nh.length?'':`<p class="empty">Niets gevonden${nArc&&!inA?' buiten het archief':''}.</p>`)}
  ${nh.length?`<p class="lbl">Notities</p>${noteGrid(nh)}`:''}</div>`}
const ART=()=>{const s=String(setting().slug||'').trim();return s?'artifact '+s:'het artifact "Command Center" (zoek de slug op met list_artifacts)'};
function ctxText(k,id){
  if(k==='t'){const i=item(id);if(!i)return '';const p=proj(i.project),ks=kidsOf(i);
    return `CC-taak: items/${i.id} · "${i.title}"\n`+[p&&('Project: '+pname(p)),i.plan&&('Gepland: '+i.plan+(i.time?' '+i.time:'')),i.due&&('Deadline: '+i.due),i.person&&('Bij: '+i.person),ks.length&&('Subtaken: '+ks.map(x=>(isOpen(x)?'[ ] ':'[x] ')+x.title).join('; ')),i.note&&('Notitie: '+String(i.note).slice(0,400))].filter(Boolean).join('\n')+
      `\n\nHaal de volledige context op uit mijn Command Center (${ART()}): lees items/${i.id} met db_get, de subtaken (items met parent ${i.id}) en de notities die ernaar linken. Werk daarna met mij verder aan deze taak.`}
  const n=note(id);if(!n)return '';const p=proj(n.project);
  return `CC-notitie: notes/${n.id} · "${n.title||'Zonder titel'}"\n`+[p&&('Plek: '+pname(p)),(n.tags||[]).length&&('Tags: '+n.tags.join(', ')),(n.summary||n.snippet)&&('Kort: '+String(n.summary||n.snippet).slice(0,400))].filter(Boolean).join('\n')+
    `\n\nHaal de volledige notitie op uit mijn Command Center (${ART()}): lees notes/${n.id} en notebody/${n.id} met db_get. Werk daarna met mij verder op basis van deze notitie.`}
function claudeTarget(k,id){const o=k==='t'?item(id):note(id);if(!o)return null;const c=k==='t'?chatUrl(o):null;if(c)return {url:c,kind:'chat'};const pu=projUrl(proj(o.project));if(pu)return {url:pu,kind:'project'};const dp=safeUrl(setting().claudeProject);if(dp)return {url:dp,kind:'project'};return null}
const setting=()=>S.meta.find(m=>m.id==='settings')||{id:'settings'};
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}
function openLink(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}
function claudeHref(k,id){const tg=claudeTarget(k,id);if(tg)return appUrl(tg.url);const o=k==='t'?item(id):note(id);
  const first=(k==='t'?`CC-taak items/${id}`:`CC-notitie notes/${id}`)+` "${String((o&&o.title)||'').slice(0,80)}". Lees eerst de context met db_get uit ${ART()}.`;
  return (window.matchMedia&&matchMedia('(pointer:coarse)').matches)?'https://claude.ai/new':null}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-copy]');if(!a)return;const [k,id]=[a.dataset.copy.slice(0,1),a.dataset.copy.slice(2)];const t=ctxText(k,id);const tg=claudeTarget(k,id);
  navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>sayLinks('Context gekopieerd. '+(tg?(tg.kind==='chat'?'De gekoppelde chat gaat open: plak hem als je hem erbij wilt.':'Het Claude Project gaat open: plak hem in een nieuwe chat.'):'Claude gaat open: start een nieuwe chat en plak de context met Ctrl+V.'),tg?(appUrl(tg.url)!==tg.url?tg.url:null):(a.getAttribute('href').startsWith('claude:')?'https://'+a.getAttribute('href').slice(9):null)),()=>{})},true);
async function toClaude(k,id){const t=ctxText(k,id);if(!t)return;const tg=claudeTarget(k,id);const ok=await copyText(t);
  if(tg){const u=appUrl(tg.url);openLink(u);sayLinks((ok?'Context gekopieerd. ':'')+(tg.kind==='chat'?'De gekoppelde chat gaat open: plak de context als je die erbij wilt.':'Het Claude Project gaat open: plak de context in een nieuwe chat.'),u!==tg.url?tg.url:null);return}
  const o=k==='t'?item(id):note(id),first=(k==='t'?`CC-taak items/${id}`:`CC-notitie notes/${id}`)+` "${String((o&&o.title)||'').slice(0,80)}". Lees eerst de context met db_get uit ${ART()}.`;
  const web='https://claude.ai/new?q='+encodeURIComponent(first);openLink(web);
  sayLinks('Nieuwe chat gaat open met een verwijzing naar '+(k==='t'?'deze taak':'deze notitie')+'.'+(ok?' De volledige context staat op je klembord om te plakken.':''),null)}
function sayLinks(t,web){const m=$('#msg');m.textContent=t+' ';if(web){const a=document.createElement('a');a.href=web;a.target='_blank';a.rel='noopener';a.textContent='Lukt het niet? Open in de browser';m.appendChild(a)}clearTimeout(say.t);say.t=setTimeout(()=>{m.textContent=''},12000)}
function itemPanel(i){
  const kindSel=i.kind==='uitgezet'?(i.wait||'delegated'):i.kind,busy=S.busy[i.id],sg=S.sugg[i.id],f=(k)=>`data-fld="${k}" data-id="${esc(i.id)}"`;
  const par=i.parent&&item(i.parent),pp=proj(i.project);
  return `<div class="pnl-h tph"><span class="crumb">${pp?`<a href="#p-${esc(pp.id)}" class="plain"># ${esc(pname(pp))}</a>`:'<span class="mut">Geen project</span>'}${par?` › <a href="#" class="plain" data-a="openit" data-id="${esc(par.id)}">${esc(par.title)}</a>`:''}</span><span class="tpha">${claudeHref('t',i.id)?`<a class="nbt" href="${esc(claudeHref('t',i.id))}" target="_blank" rel="noopener" data-copy="t:${esc(i.id)}" title="Kopieert de context en opent de gekoppelde chat of het Claude Project">✦ Open in Claude</a>`:`<button class="nbt" data-a="copyRef" data-k="t" data-id="${esc(i.id)}" title="Kopieert de context. Druk daarna in Claude op Ctrl+N en Ctrl+V">✦ Kopieer voor Claude</button>`}${claudeHref('t',i.id)?`<button class="nbt" data-a="copyRef" data-k="t" data-id="${esc(i.id)}">Kopieer ID</button>`:''}<button class="nbt" data-a="close" aria-label="Sluiten">✕</button></span></div>
  <div class="tpg"><div class="tpm">
  <div class="pnl-t"><button class="cb p${i.pri&&i.pri<4?i.pri:4}" style="margin-top:8px" data-a="done" data-id="${esc(i.id)}" aria-label="Afronden"></button><textarea id="d-title" rows="1" ${f('title')} aria-label="Titel">${esc(i.title)}</textarea></div><div class="tchips" id="tchips-d" hidden></div>
  ${i.kind==='inbox'?`<div class="vs" style="margin:10px 0"><b>Indelen</b><p class="mut" style="margin:2px 0 6px;font-size:13px">Kies het project hieronder en daarna wat het is.</p><div class="ctl" style="margin-top:0">${[['taak','Taak'],['delegated','Gedelegeerd'],['waiting','Wacht op'],['idee','Idee of later']].map(([k,l])=>`<button data-a="toKind" data-k="${k}" data-id="${esc(i.id)}" style="min-height:32px;font-size:14px">${l}</button>`).join('')}<button class="ghost" data-a="weg" data-id="${esc(i.id)}" style="min-height:32px;font-size:14px">Weg</button></div></div>`:''}
  ${revOf(i)?`<div class="chatbar"><a class="btn pri chatgo" href="#${revOf(i)[0]}" data-a="revGo" data-k="${revOf(i)[0]}">Naar je ${esc(revOf(i)[1].toLowerCase())} →</a></div>`:''}
  ${chatUrl(i)?`<div class="chatbar"><a class="btn pri chatgo" href="${esc(appUrl(chatUrl(i)))}" target="_blank" rel="noopener">Verder in de chat ↗</a>${appUrl(chatUrl(i))!==chatUrl(i)?`<a class="mut" style="font-size:13px;margin-left:10px" href="${esc(chatUrl(i))}" target="_blank" rel="noopener">of in de browser</a>`:''}${isShare(chatUrl(i))?`<p class="mut" style="margin:6px 0 0;font-size:13px">Dit is een deellink: een momentopname, daarin werk je niet verder. Open de chat zelf en plak hier de link uit de adresbalk.</p><input type="url" class="chatfix" ${f('chat')} value="" placeholder="https://claude.ai/chat/..." aria-label="Link naar de chat zelf">`:''}</div>`:''}

  ${i.note&&S.noteEd!==i.id?`<div class="tdesc tdv" data-a="noteEd" data-id="${esc(i.id)}" role="button" tabindex="0" aria-label="Beschrijving bewerken">${linkText(i.note)}</div>`:`<textarea id="d-note" class="tdesc" ${f('note')} rows="2" placeholder="Beschrijving" aria-label="Beschrijving">${esc(i.note||'')}</textarea>`}
  ${safeUrl(i.link)?`<p style="margin:4px 0 0;font-size:13px"><a href="${esc(i.link)}" target="_blank" rel="noopener">${i.source==='todoist'?'Open in Todoist':'Open bron'}</a></p>`:''}
  <div class="tsub"><p class="lbl">Subtaken${kidsOf(i).length?` <span class="mut">${kidsOf(i).filter(x=>!isOpen(x)).length}/${kidsOf(i).length}</span>`:''}</p>${subTree(i,0)}
  <form class="add subadd" data-f="sub" data-id="${esc(i.id)}"><input id="sub-${esc(i.id)}" placeholder="+ Subtaak toevoegen" aria-label="Subtaak toevoegen"></form></div>
  ${AI?`<form class="add sgf" data-f="subai" data-id="${esc(i.id)}"><input id="sgin-${esc(i.id)}" placeholder="${kidsOf(i).length?'Wat mist er nog?':'Waar op letten? (optioneel)'}" aria-label="Input voor subtaken"><button ${busy?'disabled':''}>✦ Stel subtaken voor</button></form>`:''}
  ${sg?`<div class="vs"><b>Voorstel subtaken</b><p class="mut" style="margin:2px 0 6px;font-size:13px">Vink uit wat je niet wilt.</p><ul class="subl">${sg.map((t,k)=>`<li><input type="checkbox" data-sgi="${k}" data-id="${esc(i.id)}" ${(S.sgOff[i.id]||[]).includes(k)?'':'checked'} aria-label="${esc(t)}"><span style="flex:1">${esc(t)}</span></li>`).join('')}</ul><div class="ctl" style="margin-top:8px"><button class="pri" data-a="takeSugg" data-id="${esc(i.id)}">Neem over (${sg.length-(S.sgOff[i.id]||[]).length})</button><button data-a="ai" data-k="split" data-id="${esc(i.id)}" ${busy?'disabled':''}>Opnieuw</button><button data-a="dropSugg" data-id="${esc(i.id)}">Laat maar</button></div></div>`:''}
  <p class="lbl">Notities</p>${(()=>{const ns=S.notes.filter(n=>n.status!=='weg'&&((n.links||[]).includes('t:'+i.id)||n.fromItem===i.id));return (ns.length?ns.map(n=>`<p style="margin:0 0 6px"><a href="#n-${esc(n.id)}" class="wl" data-a="nPeek" data-id="${esc(n.id)}">${esc(n.title||'Zonder titel')}</a></p>`).join(''):'')+`<button class="ghost" data-a="nForTask" data-id="${esc(i.id)}" style="min-height:30px;font-size:14px;padding:0">+ Notitie bij deze taak</button>`})()}
  <p class="lbl">Claude</p>${AI?`<div class="aibar"><button data-a="ai" data-k="next" data-id="${esc(i.id)}" ${busy?'disabled':''}>Volgende stap</button><button data-a="ai" data-k="prep" data-id="${esc(i.id)}" ${busy?'disabled':''}>Bereid voor</button><button data-a="ai" data-k="brief" data-id="${esc(i.id)}" ${busy?'disabled':''}>Delegatiebriefing</button>${!i.repeat&&isOpen(i)?`<button data-a="half" data-id="${esc(i.id)}" ${busy?'disabled':''}>Half af</button>`:''}</div>
  <form data-f="aiask" data-id="${esc(i.id)}" style="margin-top:8px"><textarea id="ask-${esc(i.id)}" rows="2" placeholder="Opdracht voor Claude" aria-label="Opdracht voor Claude"></textarea><div class="ctl" style="margin-top:6px"><button class="pri" ${busy?'disabled':''}>Nu doen</button><button type="button" data-a="bg" data-id="${esc(i.id)}">Op de achtergrond</button>${projUrl(proj(i.project))?`<a class="btn" href="${esc(appUrl(projUrl(proj(i.project))))}" target="_blank" rel="noopener" data-send="${esc(i.id)}">Naar Claude Project</a>`:''}</div></form>`:'<p class="mut" style="margin:0;font-size:14px">Claude is in deze weergave niet beschikbaar.</p>'}
  ${S.half[i.id]&&!busy?`<form class="vs" data-f="half" data-id="${esc(i.id)}"><b>Half af</b><p class="mut" style="margin:4px 0 8px;font-size:14px">Wat is er al af? Claude vinkt dat deel af en maakt een vervolgtaak voor de rest.</p><textarea id="half-${esc(i.id)}" rows="2" aria-label="Wat is er al af">${esc(kidsOf(i).filter(x=>!isOpen(x)).map(x=>x.title).join('; '))}</textarea><div class="ctl" style="margin-top:8px"><button class="pri">Maak voorstel</button><button type="button" data-a="halfClose" data-id="${esc(i.id)}">Annuleer</button></div></form>`:''}
  ${S.halfProp[i.id]?(()=>{const h=S.halfProp[i.id];return `<div class="vs"><b>Voorstel</b><p style="margin:6px 0 0">Afvinken als: <b>${esc(h.klaar)}</b></p><p style="margin:6px 0 0">Nieuwe taak: <b>${esc(h.titel)}</b></p>${h.subtaken.length?`<ol style="margin:4px 0 0;padding-left:20px">${h.subtaken.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:''}<div class="ctl" style="margin-top:8px"><button class="pri" data-a="halfApply" data-id="${esc(i.id)}">Doe dit</button><button data-a="halfDrop" data-id="${esc(i.id)}">Laat maar</button></div></div>`})():''}
  ${S.sent[i.id]?`<div class="vs"><b>Overdracht voor het Claude Project</b><p class="mut" style="margin:4px 0 8px;font-size:14px">Gekopieerd. Plak hem in een nieuwe chat in het Project dat net is geopend. Lukte kopiëren niet, selecteer dan de tekst hieronder.</p><textarea readonly rows="6" aria-label="Overdracht">${esc(S.sent[i.id])}</textarea><div class="ctl" style="margin-top:8px"><button data-a="sentClose" data-id="${esc(i.id)}">Sluit</button></div></div>`:''}
  ${busy?`<div class="out md" id="aiout-${esc(i.id)}">${mdOut(S.stream[i.id]||'Claude denkt na…')}</div>`:''}
  ${i.agent==='wacht'||i.agent==='bezig'?`<p class="tool" style="margin:8px 0 0">Op de achtergrond: ${esc(i.agentTask||'')}</p>`:''}
  ${i.claudeOut&&!busy?`<p class="lbl">${esc(i.claudeKind||'Resultaat')}${i.reviewed===false?' · te beoordelen':''}</p><div class="out md" style="margin-top:0">${mdOut(i.claudeOut)}</div><div class="ctl"><button class="pri" data-a="goed" data-id="${esc(i.id)}">Goed</button><button data-a="tonote" data-id="${esc(i.id)}">Bewaar als notitie</button>${i.claudeKind==='Volgende stap'?`<button data-a="outToSub" data-id="${esc(i.id)}">Als subtaak</button>`:''}<button data-a="copyout" data-id="${esc(i.id)}">Kopieer</button><button class="ghost" data-a="clearout" data-id="${esc(i.id)}">Wis</button></div>`:''}
  ${!busy?propBox(i):''}
  </div><aside class="tps">
  <div class="tprop"><span>Project</span><button type="button" class="ppbtn" data-a="projPop" data-id="${esc(i.id)}" aria-haspopup="dialog">${pp?`<span class="dot ${esc(pp.type||'')}"></span><span class="ppn">${esc(pname(pp))}${pArch(pp.id)?' (archief)':''}</span>`:'<span class="mut">Geen (inbox)</span>'}<span class="ppv" aria-hidden="true">▾</span></button></div>
  <div class="tprop"><span>Datum</span><button class="dbtn ${i.plan&&i.plan<TODAY()&&i.day!==TODAY()?'late':i.plan||i.day?'set':''}" data-a="dpOpen" data-k="plan" data-id="${esc(i.id)}">${dLabel(i.day===TODAY()?TODAY():i.plan,'Geen datum')}${i.time?' '+esc(i.time):''}${i.dur?' · '+esc(durL(i.dur)):''}${i.repeat?' · ↻ '+esc(i.repeat):''}</button></div>
  ${i.kind==='taak'||i.kind==='uitgezet'?`<div class="tprop"><span></span><button class="sm ${isTodayI(i)?'on':''}" data-a="${isTodayI(i)?'untoday':'today'}" data-id="${esc(i.id)}">${isTodayI(i)?'✓ Op vandaag':'Zet op vandaag'}</button></div>`:''}
  <div class="tprop"><span>Deadline</span><button class="dbtn ${i.due&&i.due<TODAY()?'late':i.due?'set':''}" data-a="dpOpen" data-k="due" data-id="${esc(i.id)}">${dLabel(i.due,'Geen deadline')}</button></div>
  <label class="tprop"><span>Prioriteit</span><select id="d-pri" ${f('pri')}>${opts({1:'P1',2:'P2',3:'P3',4:'P4'},i.pri||4)}</select></label>
  <div class="tprop"><span>Labels</span><div class="lbls"><button class="lb ${i.next?'on':''}" data-a="lblNext" data-id="${esc(i.id)}">@next</button><button class="lb ${i.kind==='uitgezet'&&i.wait==='waiting'?'on':''}" data-a="lblWait" data-k="waiting" data-id="${esc(i.id)}">@waiting</button><button class="lb ${i.kind==='uitgezet'&&i.wait!=='waiting'?'on':''}" data-a="lblWait" data-k="delegated" data-id="${esc(i.id)}">@delegated</button><button class="lb ${i.kind==='idee'?'on':''}" data-a="lblIdee" data-id="${esc(i.id)}" title="Idee of later: geen actie nu">Idee</button>${i.kind==='inbox'?`<button class="lb" data-a="lblTaak" data-id="${esc(i.id)}">Maak taak</button>`:''}${i.kind==='bouwsteen'?`<button class="lb on" data-a="lblTaak" data-id="${esc(i.id)}" title="Terug naar taak">Bouwsteen</button>`:''}</div></div>
  ${i.kind==='uitgezet'?`<label class="tprop"><span>${i.wait==='waiting'?'Wacht op':'Bij'}</span><input type="text" id="d-person" ${f('person')} value="${esc(i.person||'')}" placeholder="Typ een naam"></label><div class="pchips">${people().filter(x=>x!==i.person).slice(0,8).map(x=>`<button class="lb" data-a="setPerson" data-k="${esc(x)}" data-id="${esc(i.id)}">${esc(x)}</button>`).join('')}</div>`:''}
  <details class="meer" data-keep="meer" ${dop('meer',false)}><summary><span class="kick">Meer</span></summary><div class="eg">
    <label class="full">Bronlink<input ${f('link')} value="${esc(i.link||'')}" placeholder="https://"></label>
    <label class="full">Chatlink<input type="url" id="d-chat" ${f('chat')} value="${esc(safeUrl(i.chat)||'')}" placeholder="${chatUrl(i)&&!i.chat?'nu uit bronlink of notitie':'https://claude.ai/chat/...'}"></label>
    ${i.kind==='taak'||i.kind==='routine'?`<label class="full chkl"><input type="checkbox" data-a="lblRoutine" data-id="${esc(i.id)}" ${i.kind==='routine'?'checked':''}> Routine (telt niet mee voor vandaag)</label>`:''}
    ${i.goal&&!i.kr?`<label class="full">Doel<select ${f('goal')}>${opts(Object.fromEntries(S.goals.filter(g=>g.status!=='klaar'||g.id===i.goal).map(g=>[g.id,g.title])),i.goal||'','Via project')}</select></label>`:''}
    ${(i.also||[]).length?`<p class="full mut" style="margin:0;font-size:13px">Ook bruikbaar voor: ${esc(i.also.map(x=>pname(proj(x))||x).join(', '))}</p>`:''}
  </div><div class="ctl"><button data-a="weg" data-id="${esc(i.id)}">Weggooien</button></div><p class="mut" style="font-size:12px;margin:10px 0 0">Aangemaakt ${esc(new Date(i.createdAt||Date.now()).toLocaleDateString('nl-NL'))} · bron ${esc(i.source||'handmatig')}</p></details></aside></div>`;
}
function projectPanel(p){
  const f=k=>`data-pfld="${k}" data-id="${esc(p.id)}"`;
  return `<div class="pnl-h"><span class="kick">${p.id==='__new'?'Nieuw project of area':'Project of area bewerken'}</span><button class="nbt" data-a="close" aria-label="Sluiten">✕</button></div>
  <div class="eg"><label class="full">Naam<input ${f('name')} value="${esc(p.name||'')}"></label>
  <label>Soort<select ${f('para')}>${opts({project:'Project (uitkomst + deadline)',area:'Area (doorlopend)'},p.para||'project')}</select></label>
  <label>Context<select ${f('type')}>${opts(TYPE,p.type||'klant')}</select></label>
  <label class="full">Uitkomst<input ${f('outcome')} value="${esc(p.outcome||'')}" placeholder="Wanneer is dit af?"></label>
  <label>Deadline<input type="date" ${f('deadline')} value="${esc(p.deadline||'')}"></label>
  <label>Onder<select ${f('parent')}>${opts(Object.fromEntries(S.projects.filter(x=>x.id!==p.id&&!x.parent&&!pArch(x.id)).map(x=>[x.id,x.name])),p.parent||'','Niets')}</select></label>
  <label>Doel<select ${f('goal')}>${opts(Object.fromEntries(S.goals.filter(g=>g.status!=='klaar'&&(g.horizon!=='week'||g.id===p.goal)).map(g=>[g.id,g.title])),p.goal||'','Geen')}</select></label>
  <label>Standaard niveau<select ${f('level')}>${opts(LVL,p.level||1)}</select></label>
  <label class="full">Link naar Claude Project<input ${f('url')} value="${esc(p.url||'')}" placeholder="https://claude.ai/project/..."></label>
  <label class="full">Notitie<textarea ${f('note')} rows="3">${esc(p.note||'')}</textarea></label></div>
  ${p.id==='__new'?'<div class="ctl"><button class="pri" data-a="pcreate">Aanmaken</button></div>':`<div class="ctl">${p.status==='klaar'?`<button class="pri" data-a="preopen" data-id="${esc(p.id)}">Heropen</button>`:`<button data-a="parchive" data-id="${esc(p.id)}">${p.para==='project'?'Project afronden':'Area archiveren'}</button>`}</div>`}`;
}
let newProj=null;
/*NOTES*/
const PARA={inbox:'Inbox',project:'Projecten',area:'Areas',resource:'Resources',archief:'Archief',dagboek:'Dagboek',weekly:'Weekly reviews'};
let ASSETS=null;
const TRASH='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
const note=id=>S.notes.find(n=>n.id===id);
const notePara=n=>n.para==='archief'?'archief':n.para==='dagboek'?'dagboek':n.para==='weekly'?'weekly':n.project&&proj(n.project)&&pArch(n.project)?'archief':n.project&&proj(n.project)?(proj(n.project).para==='project'?'project':'area'):(n.para==='resource'?'resource':n.para==='archief'?'archief':'inbox');
const notesOf=pid=>S.notes.filter(n=>n.status!=='weg'&&n.para!=='archief'&&(n.project===pid||(proj(n.project)||{}).parent===pid||(n.links||[]).includes('p:'+pid))).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
const noteInbox=()=>S.notes.filter(n=>n.status!=='weg'&&notePara(n)==='inbox');
const plainOf=md=>String(md||'').replace(/!\[[^\]]*\]\([^)]*\)/g,' ').replace(/\[\[[ntp]:[^|\]]*\|([^\]]*)\]\]/g,'$1').replace(/\[\[([^\]|]*)\]\]/g,'$1').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/^[\s>]*(?:[-*+•]|\d+\.)\s+(?:\[[ xX]\]\s*)?/gm,'').replace(/^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-*:?\s*$/gm,' ').replace(/<\/?u>/g,'').replace(/[#>*`|~]+/g,' ').replace(/(^|[\s(])_+|_+(?=[\s.,;:!?)]|$)/g,'$1').replace(/(^|\s)[-–—]+(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();
const blobUrl=u=>/^\/_blob\/[A-Za-z0-9_.-]+$/.test(u||'')?u:safeUrl(u);
const LINKRE=/\[\[([ntp]):([A-Za-z0-9_-]+)\|([^\]]*)\]\]/g;
function linkHtml(k,id,lab){
  if(k==='n'){const n=note(id);return `<a href="#n-${id}" class="wl" data-a="nPeek" data-id="${id}">${esc(n?(n.title||'Zonder titel'):lab)}</a>`}
  if(k==='t'){const i=item(id);const done=i&&!isOpen(i);return `<a href="#" class="wl t ${done?'done':''}" data-a="openit" data-id="${id}">${done?'☑':'☐'} ${esc(i?i.title:lab)}</a>`}
  const p=proj(id);return `<a href="#p-${id}" class="wl p">${esc(p?p.name:lab)}</a>`}
function mdInline(t){
  const keep=[];t=String(t).replace(LINKRE,(m,k,id,lab)=>{keep.push(linkHtml(k,id,lab));return '\u0000'+(keep.length-1)+'\u0000'});
  t=t.replace(/\[\[([^\]\n|]{1,80})\]\]/g,(m,ti)=>{const n=S.notes.find(x=>(x.title||'').toLowerCase()===ti.trim().toLowerCase());keep.push(n?linkHtml('n',n.id,ti):`<a href="#" class="wl new" data-a="nCreateLink" data-k="${esc(ti.trim())}">${esc(ti)}</a>`);return '\u0000'+(keep.length-1)+'\u0000'});
  let s=esc(t);
  const K=h=>{keep.push(h);return '\u0000'+(keep.length-1)+'\u0000'};/* html van links en plaatjes buiten de opmaak houden, zodat een * in een url niets cursief maakt */
  s=s.replace(/`([^`\n]+)`/g,(m,c)=>K('<code>'+c+'</code>')).replace(/(^|[^*])\*{4}(?!\*)/g,'$1');/* code eerst: daarbinnen geen links of opmaak; lege vetgedrukte **** uit Notion weg */
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,(m,a,u)=>{const raw=u.replace(/&amp;/g,'&');
    if(/^https?:\/\//i.test(raw)){/* afbeeldingen van andere sites mag het artifact niet laden: toon een nette kaart met de link */let host='';try{host=new URL(raw).hostname.replace(/^www\./,'')}catch(e){}const v=safeUrl(raw);
      return K(`<a class="ximg"${v?` href="${esc(v)}" target="_blank" rel="noopener"`:''} data-src="${u}" data-alt="${a}" title="${u}"><span class="xi" aria-hidden="true"></span><span class="xt">${a&&!/\.(png|jpe?g|gif|webp|svg)$/i.test(a)?a:'Afbeelding'}</span><span class="xh">${esc(host)} ↗</span></a>`)}
    const v=blobUrl(raw);return v?K(`<img src="${esc(v)}" alt="${a}" loading="lazy" data-zoom>`):m});
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,a,u)=>{const v=safeUrl(u.replace(/&amp;/g,'&'))||blobUrl(u);return v?K(`<a href="${esc(v)}" target="_blank" rel="noopener">`)+a+'</a>':K(`<span class="mdl0" data-href="${u}" title="${u}">`)+a+'</span>'});
  s=s.replace(/(^|[\s(])(https:\/\/[^\s<\u0000]+?)(?=[.,;:!?)*_~]*(?:\s|$|<|\u0000))/g,(m,pre,u)=>pre+K(`<a class="al" href="${u}" target="_blank" rel="noopener">${u}</a>`));
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>').replace(/(^|[^\w_])_([^_\s][^_]*?)_(?!\w)/g,'$1<i>$2</i>').replace(/~~([^~]+)~~/g,'<s>$1</s>').replace(/==([^=]+)==/g,'<mark>$1</mark>').replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g,'<u>$1</u>');
  return s.replace(/\u0000(\d+)\u0000/g,(m,k)=>keep[+k])}
const mdOut=t=>mdRender(String(t||'')).replace(/ data-a="nCk" data-ln="\d+"/g,'');
/* citaat en Notion-callout: de inhoud is gewone markdown, dus koppen, lijsten en geneste citaten werken ook daarbinnen */
const CALLOUT=/^\s*(?![©®™‼⁉])(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*)\uFE0F?\s*(.*)$/u;
function mdQuote(q,off){let k=0;while(k<q.length&&!q[k].trim())k++;let icon='',inl=false;const m=k<q.length&&q[k].match(CALLOUT);
  if(m){icon=m[1];q=q.slice();q[k]=m[2];inl=!!m[2].trim()}
  const inner=mdRender(q.join('\n'),off)||'<p><br></p>';
  return icon?`<blockquote class="callout" data-icon="${esc(icon)}"${inl?' data-inl="1"':''}>${inner}</blockquote>`:`<blockquote>${inner}</blockquote>`}
function mdRender(md,off){off=off||0;
  const L=String(md||'').replace(/\r/g,'').split('\n');let h='',i=0;
  while(i<L.length){const l=L[i];
    if(/^```/.test(l)){const lg=l.slice(3).trim().replace(/[^\w+#.-]/g,'').slice(0,20);let c=[];i++;while(i<L.length&&!/^```/.test(L[i]))c.push(L[i++]);i++;h+=`<pre${lg?` data-lang="${lg}"`:''}>${esc(c.join('\n'))}</pre>`;continue}
    if(/^\s*\|.*\|\s*$/.test(l)){let rows=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))rows.push(L[i++]);rows=rows.filter(r=>!/^\s*\|[\s:|-]+\|\s*$/.test(r));
      h+='<div class="tblw"><table>'+rows.map((r,k)=>'<tr>'+r.trim().replace(/^\||\|$/g,'').split('|').map(c=>k?`<td>${mdInline(c.trim())}</td>`:`<th>${mdInline(c.trim())}</th>`).join('')+'</tr>').join('')+'</table></div>';continue}
    let m;
    if(m=l.match(/^(#{1,4})\s+(.*)/)){h+=`<h${m[1].length+1}>${mdInline(m[2])}</h${m[1].length+1}>`;i++;continue}
    if(/^\s*([-*]|\d+[.)])\s+/.test(l)){const its=[],stk=[],ISLI=/^\s*([-*]|\d+[.)])\s+/;let gap=false;
      while(i<L.length){
        if(!ISLI.test(L[i])){
          if(L[i].trim()&&/^\s/.test(L[i])){its[its.length-1].html+=(gap?'<span class="lgap"></span>':'<br>')+mdInline(L[i].trim());gap=false;i++;continue}
          if(!L[i].trim()){let j=i;while(j<L.length&&!L[j].trim())j++;if(j<L.length&&(/^\s+\S/.test(L[j])||ISLI.test(L[j]))){gap=/^\s+\S/.test(L[j])&&!ISLI.test(L[j]);i=j;continue}}
          break}
        const ln=i;const x=L[i++].replace(/\t/g,'  ');const w=x.match(/^\s*/)[0].length;
        while(stk.length&&stk[stk.length-1]>w)stk.pop();if(!stk.length||stk[stk.length-1]<w)stk.push(w);const lvl=stk.length-1;const c=x.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)/);const ol=/^\s*\d/.test(x);
        its.push({lvl,ol,html:c?`<li class="ck ${c[1]!==' '?'dn':''}"><span class="box2 ${c[1]!==' '?'on':''}" data-a="nCk" data-ln="${ln+off}" role="checkbox" aria-checked="${c[1]!==' '}"></span><span>${mdInline(c[2])}</span>`:`<li>${mdInline(x.replace(/^\s*([-*]|\d+[.)])\s+/,''))}`})}
      let st=[],prev=-1;for(const it of its){const lv=Math.min(it.lvl,prev+1);prev=lv;const tag=it.ol?'ol':'ul';
        while(st.length>lv+1)h+='</li></'+st.pop()+'>';
        if(st.length===lv+1){if(st[lv]!==tag){h+='</li></'+st.pop()+'><'+tag+'>';st.push(tag)}else h+='</li>'}else{h+='<'+tag+'>';st.push(tag)}
        h+=it.html}
      while(st.length)h+='</li></'+st.pop()+'>';continue}
    if(/^>/.test(l)){const q0=i;let q=[];while(i<L.length&&/^>/.test(L[i]))q.push(L[i++].replace(/^> ?/,''));h+=mdQuote(q,off+q0);continue}
    if(/^\s*(---|\*\*\*)\s*$/.test(l)){h+='<hr>';i++;continue}
    if(!l.trim()){i++;continue}
    let p=[];while(i<L.length&&L[i].trim()&&!/^(#{1,4}\s|```|>|\s*[-*]\s|\s*\d+[.)]\s|\s*\|)/.test(L[i]))p.push(L[i++]);
    if(!p.length){p.push(L[i++])}h+=`<p>${p.map(mdInline).join('<br>')}</p>`}
  return h}
const thumbOf=n=>(n.assets||[]).find(a=>/^image/.test(a.type||'')||/\.(png|jpe?g|gif|webp|heic)$/i.test(a.name||''));
function noteCard(n,opt){opt=opt||{};const p=proj(n.project),t=thumbOf(n);
  return `<a class="ncard" href="#n-${esc(n.id)}" data-a="nPeek" data-id="${esc(n.id)}">${t?`<img src="/_blob/${esc(t.id)}" alt="" loading="lazy">`:''}<span class="ncb"><b>${esc(n.title||'Zonder titel')}</b>${nSnip(n)?`<span class="nsn">${esc(nSnip(n).slice(0,180))}</span>`:''}<span class="kick">${esc([!opt.noProj&&(p?pname(p):PARA[notePara(n)]),(n.tags||[]).slice(0,3).join(' · '),n.updatedAt?fmtD(ymd(new Date(n.updatedAt))):''].filter(Boolean).join(' · '))}${(n.assets||[]).length?' · '+n.assets.length+' bijlage'+(n.assets.length>1?'n':''):''}</span></span></a>`}
const nEmoji=n=>{const m=String(n.title||'').match(/^\s*(\p{Extended_Pictographic}\uFE0F?)/u)||String(n.snippet||'').match(/^\s*(\p{Extended_Pictographic}\uFE0F?)/u);return m?m[1]:''};
const nTags=n=>{const seen=new Set();return (n.tags||[]).filter(t=>{const k=String(t).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/s$/,'');if(seen.has(k))return false;seen.add(k);return true})};
const nWhen=t=>{if(!t)return '';const d=new Date(t),t0=new Date();t0.setHours(0,0,0,0);return d>=t0?d.toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}):dLabel(ymd(d))};
function nBucket(t){const t0=new Date();t0.setHours(0,0,0,0);const a=t0.getTime(),D=864e5;if(!t)return 'Zonder datum';if(t>=a)return 'Vandaag';if(t>=a-D)return 'Gisteren';if(t>=a-6*D)return 'Afgelopen 7 dagen';if(t>=a-29*D)return 'Afgelopen 30 dagen';const d=new Date(t);return d.toLocaleDateString('nl-NL',{month:'long',year:'numeric'})}
const NDOC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6 M10 17h6"/></svg>';
const nSnip=n=>String(n.summary||n.snippet||'').replace(/\[\[[ntp]:[^|\]]*\|([^\]]*)\]\]/g,'$1').replace(/(^|\s)\[[ xX]?\](?=\s|$)/g,'$1').replace(/ {2,}/g,' ').replace(/^\s*[-*•]\s+/gm,'').replace(/\s*\n\s*/g,' · ');
const noteRow=(n,opt)=>{opt=opt||{};const p=proj(n.project),t=thumbOf(n),d=n.updatedAt||n.createdAt;
  const em=t?'':nEmoji(n),ti=String(n.title||'Zonder titel').replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u,'')||'Zonder titel';
  return `<a class="nrow" href="#n-${esc(n.id)}" data-a="nPeek" data-id="${esc(n.id)}">${t?`<img src="/_blob/${esc(t.id)}" alt="" loading="lazy">`:`<span class="nic${em?' em':''}">${em?esc(em):NDOC}</span>`}<span class="nrt"><b>${esc(ti)}</b>${nSnip(n)?`<span>${esc(nSnip(n).replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u,'').slice(0,160))}</span>`:''}</span><span class="nrm">${!opt.noProj?`<span class="np">${esc(p?pname(p):PARA[notePara(n)]||'')}</span>`:''}${nTags(n).slice(0,2).map(x=>`<span class="nt">${esc(x)}</span>`).join('')}${(n.assets||[]).length?`<span class="na" title="${n.assets.length} bijlage${n.assets.length>1?'n':''}">⎘ ${n.assets.length}</span>`:''}<span class="nd">${esc(nWhen(d))}</span></span></a>`};
const noteGroups=(arr,opt)=>{const g=[];for(const n of arr){const b=nBucket(n.updatedAt||n.createdAt);if(!g.length||g[g.length-1][0]!==b)g.push([b,[]]);g[g.length-1][1].push(n)}
  return g.map(([b,L])=>`<section class="ngsec"><h2 class="ngh">${esc(b.charAt(0).toUpperCase()+b.slice(1))}<span>${L.length}</span></h2><div class="nlist">${L.map(n=>noteRow(n,opt)).join('')}</div></section>`).join('')};
const noteGrid=(arr,empty,opt)=>arr.length?(opt&&opt.gallery?`<div class="ngrid">${arr.map(n=>noteCard(n,opt)).join('')}</div>`:`<div class="nlist">${arr.map(n=>noteRow(n,opt)).join('')}</div>`):(empty?`<p class="empty">${esc(empty)}</p>`:'');
const impDoc=()=>S.meta.find(m=>m.id==='import-notion');
async function runImport(){const m=impDoc();if(!m||S.imp)return;S.imp={done:0,skip:0,fail:0,total:m.total||0};render();
  const have=new Set(S.notes.map(n=>n.id));
  for(const b of (m.bundles||[])){let docs=[];try{const r=await fetch('/_blob/'+b);docs=await r.json()}catch(e){S.imp.fail+=1;continue}
    for(const d of docs){const n=d.note,bd=d.body;if(!n||!n.id||!bd)continue;if(have.has(n.id)){S.imp.skip++;render();continue}
      try{await db.collection('notebody').doc(n.id).set(clean(bd));await db.collection('notes').doc(n.id).set(clean(n));have.add(n.id);S.imp.done++}catch(e){S.imp.fail++}
      if((S.imp.done+S.imp.skip)%10===0)render()}}
  const r=S.imp;S.imp=null;await save('meta',{...m,ranAt:Date.now(),written:r.done,skipped:r.skip,failed:r.fail,status:r.fail?'deels':'klaar'});
  say('Notion-import klaar: '+r.done+' nieuw, '+r.skip+' bestond al'+(r.fail?', '+r.fail+' mislukt':'')+'.')}
function impBox(){const m=impDoc();if(!m)return '';if(S.imp)return `<div class="box acc"><h3>Notion-import loopt</h3><p style="margin:0">${S.imp.done} geschreven, ${S.imp.skip} overgeslagen van ${S.imp.total}. Laat deze pagina open.</p></div>`;
  if(m.status==='klaar')return '';
  return `<div class="box acc"><h3>Notion-import staat klaar</h3><p style="margin:0">${esc(m.total||0)} notities uit je Notion-export. Notities die al bestaan worden overgeslagen, er wordt niets overschreven.</p>${m.status==='deels'?`<p class="warn" style="margin:6px 0 0">Vorige run: ${esc(m.written||0)} geschreven, ${esc(m.failed||0)} mislukt. Opnieuw draaien vult de rest aan.</p>`:''}<div class="ctl"><button class="pri" data-a="impRun">Start de import</button></div></div>`}
function vNotities(){
  const f=S.nfilter||'alles',q=(S.nq||'').toLowerCase().trim();
  const all=S.notes.filter(n=>n.status!=='weg');
  const cnt=k=>all.filter(n=>notePara(n)===k).length;
  let L=all.filter(n=>f==='alles'?notePara(n)!=='archief':notePara(n)===f);
  /* zoeken: alle woorden moeten ergens voorkomen; treffers in de titel eerst, dan tags en plek, dan de tekst */
  const qw=q.split(/\s+/).filter(Boolean),sc={};
  if(q){L=L.filter(n=>{const ti=String(n.title||'').toLowerCase(),tg=(n.tags||[]).join(' ').toLowerCase(),pl=String((proj(n.project)||{}).name||'').toLowerCase(),tx=(String(n.snippet||'')+' '+String(n.summary||'')).toLowerCase();let x=0;
    for(const w of qw){if(ti.includes(w))x+=ti.startsWith(w)?4:3;else if(tg.includes(w))x+=2;else if(pl.includes(w))x+=1;else if(!tx.includes(w))return false}if(ti.includes(q))x+=3;sc[n.id]=x;return true})}
  if(f==='weekly'&&!q){const o=oldRv(),ix=new Map(o.map((n,k)=>[n.id,k]));L.sort((a,b)=>(ix.get(a.id)??1e9)-(ix.get(b.id)??1e9))}
  else L.sort((a,b)=>(q?(sc[b.id]-sc[a.id]):0)||(b.updatedAt||0)-(a.updatedAt||0));
  const tags=[...new Set(all.filter(n=>notePara(n)==='resource').flatMap(n=>n.tags||[]))].sort();
  return `<div class="vh"><h1>Notities</h1><button class="pri" data-a="nNew">+ Nieuwe notitie</button></div>${impBox()}
  <div class="nfil">${[['alles','Alles'],...Object.entries(PARA)].map(([k,l])=>`<button data-a="nFilter" data-k="${k}" class="${f===k?'on':''}">${l}${k!=='alles'?` <span class="mut">${cnt(k)}</span>`:''}</button>`).join('')}</div>
  <input id="nq" type="search" class="nqi" placeholder="Filter op titel, tekst, tag of project" value="${esc(S.nq||'')}" aria-label="Filter notities">
  ${f==='resource'&&tags.length&&!q?`<div class="sproj">${tags.map(t=>`<a href="#" data-a="nTag" data-k="${esc(t)}">${esc(t)}</a>`).join('')}</div>`:''}
  ${L.length?(q?`<p class="nqc mut">${L.length} ${L.length===1?'notitie':'notities'} gevonden</p>${noteGrid(L.slice(0,S.nmore||60),'')}`:noteGroups(L.slice(0,S.nmore||60))):`<p class="empty">${q?'Niets gevonden.':'Nog geen notities hier.'}</p>`}${L.length>(S.nmore||60)?`<div class="ctl"><button data-a="nMore">Meer laden (${L.length-(S.nmore||60)})</button></div>`:''}`}
function vResources(){
  const all=S.notes.filter(n=>n.status!=='weg'&&notePara(n)==='resource'),g={};
  for(const n of all){const t=(n.tags||[])[0]||'zonder groep';(g[t]=g[t]||[]).push(n)}
  const groups=Object.entries(g).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]));
  const t=S.rtag&&g[S.rtag]?S.rtag:null;
  if(t){const isRv=n=>(n.tags||[]).includes('weekly-review'),L=g[t].every(isRv)?oldRv().filter(n=>notePara(n)==='resource'&&(n.tags||[])[0]===t):g[t].slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    return `<div class="vh"><h1>${esc(t)}</h1><a href="#" class="mut" data-a="rTag" data-k="" style="text-decoration:none">← Alle resources</a></div>${noteGrid(L.slice(0,S.nmore||60),'Nog geen notities hier.')}${L.length>(S.nmore||60)?`<div class="ctl"><button data-a="nMore">Meer laden (${L.length-(S.nmore||60)})</button></div>`:''}`}
  return `<div class="vh"><h1>Resources</h1><span class="mut">${all.length} notities als naslag</span></div>
  ${groups.length?`<div class="rtiles">${groups.map(([k,L])=>`<a href="#" class="rtile" data-a="rTag" data-k="${esc(k)}"><b>${esc(k)}</b><span class="mut">${L.length} ${L.length===1?'notitie':'notities'}</span></a>`).join('')}</div>`:'<p class="empty">Nog geen resources. Zet een notitie op Plek: Resource en geef hem een tag, dan verschijnt hier de groep.</p>'}`}
const NB={id:null,body:'',loadedAt:0,dirty:false,conflict:null,unsub:null,saving:false,mode:'lees'};
function openNoteBody(id){
  if(NB.id===id)return;if(NB.unsub){try{NB.unsub()}catch(e){}}
  Object.assign(NB,{id,body:'',loadedAt:0,pendingAt:0,dirty:false,conflict:null,unsub:null,loaded:false,mode:'lees'});
  if(!db)return;
  NB.unsub=db.collection('notebody').doc(id).onSnapshot(s=>{const d=s.exists?s.data():null;const at=d?d.updatedAt||0:0,body=d?d.body||'':'';
    if(NB.id!==id)return;if(NB.loaded&&at&&at===NB.pendingAt){NB.loadedAt=at;return}
    if(!NB.loaded||(!NB.dirty&&at!==NB.loadedAt)){NB.body=body;NB.loadedAt=at;NB.loaded=true;if(!body&&!(note(id)||{}).snippet)NB.mode='edit';render()}
    else if(NB.dirty&&at!==NB.loadedAt&&at>NB.loadedAt){NB.conflict={body,at};render()}},e=>{say('Notitie laden mislukt.')})}
let nbTimer=null;
function noteSaveSoon(){clearTimeout(nbTimer);nbTimer=setTimeout(noteSave,900);const st=document.getElementById('nstat');if(st)st.textContent='Opslaan…'}
async function noteSave(force){
  const id=NB.id;if(!id||!db||!NB.dirty||NB.saving)return;const n=note(id);if(!n)return;
  if(NB.conflict&&!force){render();return}
  NB.saving=true;const now=Date.now(),body=NB.body;NB.pendingAt=now;
  try{await db.collection('notebody').doc(id).set({id,body,updatedAt:now});NB.loadedAt=now;NB.dirty=NB.body!==body;NB.conflict=null;
    await save('notes',{...n,snippet:plainOf(body.replace(LINKRE,'$3')).slice(0,300),links:[...new Set([...body.matchAll(LINKRE)].map(m=>m[1]+':'+m[2]))],updatedAt:now,bodyAt:now},true,true);
    const st=document.getElementById('nstat');if(st)st.textContent='Opgeslagen '+new Date(now).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})}
  catch(e){say('Opslaan van de notitie mislukt. Je tekst staat nog in het veld.')}finally{NB.saving=false;if(NB.dirty)noteSaveSoon()}}
async function newNote(o){o=o||{};const id=uid(),now=Date.now();
  const n={id,title:o.title||'',para:o.para||(o.project?'project':'inbox'),project:o.project||null,tags:o.tags||[],goal:o.goal||null,assets:[],snippet:plainOf(o.body||'').slice(0,300),source:o.source||'handmatig',status:'open',createdAt:now,updatedAt:now,fromItem:o.fromItem||null};
  if(n.project&&proj(n.project))n.para=proj(n.project).para==='project'?'project':'area';
  await save('notes',n);if(db)await db.collection('notebody').doc(id).set({id,body:o.body||'',updatedAt:now});return id}
async function uploadFiles(id,files){
  if(!ASSETS){say('Bijlagen toevoegen kan hier niet. Open het command center ingelogd op claude.ai.');return []}
  const out=[];for(const f of files){if(f.size>32*1024*1024){say(f.name+' is groter dan 32 MB.');continue}
    try{say('Uploaden: '+f.name+'…');const r=await ASSETS.upload(f);out.push({id:r.id,name:f.name||'afbeelding',type:r.contentType||f.type,size:r.sizeBytes})}catch(e){say('Uploaden mislukt: '+(e&&e.message||f.name))}}
  if(out.length){const n=note(id);await save('notes',{...n,assets:[...(n.assets||[]),...out]});
    const img=out.filter(a=>/^image/.test(a.type||''));if(img.length&&NB.id===id&&edInsertImages(img)){}else if(img.length){NB.body=(NB.body?NB.body.replace(/\s*$/,'')+'\n\n':'')+img.map(a=>`![${a.name}](/_blob/${a.id})`).join('\n');NB.dirty=true;noteSave()}
    say(out.length+' bijlage'+(out.length>1?'n':'')+' toegevoegd.')}
  return out}
const placeOpts=n=>{const P=S.projects.filter(p=>!pArch(p.id));const g=(t,arr)=>arr.length?`<optgroup label="${t}">${arr.sort((a,b)=>pname(a).localeCompare(pname(b))).map(p=>`<option value="p:${esc(p.id)}" ${n.project===p.id&&n.para!=='archief'?'selected':''}>${esc(pname(p))}</option>`).join('')}</optgroup>`:'';
  const cur=n.para==='archief'?'archief':n.project&&!pArch(n.project)?'':notePara(n),ap=n.para!=='archief'&&n.project&&pArch(n.project)&&proj(n.project);
  return `<option value="inbox" ${cur==='inbox'?'selected':''}>Inbox (nog indelen)</option><option value="resource" ${cur==='resource'?'selected':''}>Resource (naslag)</option><option value="archief" ${cur==='archief'?'selected':''}>Archief</option>${cur==='dagboek'?'<option value="dagboek" selected>Dagboek</option>':''}<option value="weekly" ${cur==='weekly'?'selected':''}>Weekly reviews</option>${ap?`<option value="p:${esc(ap.id)}" selected>${esc(pname(ap))} (archief)</option>`:''}${g('Projecten',P.filter(p=>p.para==='project'))}${g('Areas',P.filter(p=>p.para!=='project'))}`};
/* inhoud van een notitie: koppen #, ## en ### in dezelfde volgorde als in de editor (ook binnen citaten) */
function noteToc(md){const out=[];let code=false;for(const l of String(md||'').split('\n')){if(/^(>\s?)*```/.test(l)){code=!code;continue}if(code)continue;const m=l.match(/^(?:>\s?)*(#{1,3})\s+(.*)/);if(m)out.push({lvl:m[1].length,t:plainOf(m[2]).trim()})}return out.filter(x=>x.t)}
const noteWords=md=>(plainOf(String(md||'').replace(/```[\s\S]*?```/g,' ')).match(/[\p{L}\p{N}]+/gu)||[]).length;
function vNote(id,peek){
  const n=note(id);if(!n)return '<p class="empty">Deze notitie bestaat niet (meer).</p>';
  openNoteBody(id);const p=proj(n.project),busy=S.busy['n-'+id];
  const linked=S.items.filter(i=>i.fromNote===id);
  const isImg=a=>/^image/.test(a.type||'')||/\.(png|jpe?g|gif|webp)$/i.test(a.name||'');const files=(n.assets||[]).filter(a=>!isImg(a));const loose=(n.assets||[]).filter(a=>isImg(a)&&!NB.body.includes(a.id));
  const bl=S.notes.filter(x=>x.id!==id&&x.status!=='weg'&&(x.links||[]).includes('n:'+id));
  const crumb=[peek?'':`<a href="#notities" class="plain">Notities</a>`,p?`<a href="#p-${esc(p.id)}" class="plain">${esc(pname(p))}</a>`:`<span>${esc(PARA[notePara(n)]||'')}</span>`].filter(Boolean).join('<span class="sl">/</span>');
  const when=n.bodyAt||n.updatedAt,dt=t=>new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:new Date(t).getFullYear()!==new Date().getFullYear()?'numeric':undefined});
  const tocAll=NB.loaded?noteToc(NB.body):[];let toc=tocAll;while(toc.length>14&&new Set(toc.map(h=>h.lvl)).size>1){const mx=Math.max(...toc.map(h=>h.lvl));toc=toc.filter(h=>h.lvl<mx)}const words=NB.loaded?noteWords(NB.body):0;
  const head=`<div class="ntop"><div class="ncrumb"><span class="nic0" aria-hidden="true">▤</span>${crumb}</div><div class="nact"><span id="nstat" class="mut">${when?'Bewerkt '+esc(new Date(when).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})):''}</span>
    ${claudeHref('n',id)?`<a class="nbt" href="${esc(claudeHref('n',id))}" target="_blank" rel="noopener" data-copy="n:${esc(id)}" title="Kopieert de context en opent het Claude Project">✦ Open in Claude</a>`:`<button class="nbt" data-a="copyRef" data-k="n" data-id="${esc(id)}" title="Kopieert de context. Druk daarna in Claude op Ctrl+N en Ctrl+V">✦ Kopieer voor Claude</button>`}
    <details class="nmenu"><summary class="nbt" aria-label="Meer">•••</summary><div class="nmenu-b">${peek?`<a href="#n-${esc(id)}">Open als pagina</a>`:''}<button data-a="copyRef" data-k="n" data-id="${esc(id)}">Kopieer ID voor Claude</button>${notePara(n)!=='archief'?`<button data-a="nArchive" data-id="${esc(id)}">Naar archief</button>`:`<button data-a="nUnarchive" data-id="${esc(id)}">Terug uit archief</button>`}${S.delAsk===id?`<button class="danger on" data-a="nDelYes" data-id="${esc(id)}">${TRASH}Definitief verwijderen</button><button data-a="nDelNo">Annuleer</button>`:`<button class="danger" data-a="nDel" data-id="${esc(id)}">${TRASH}Verwijderen</button>`}</div></details>
    ${peek?'<button class="nbt" data-a="close" aria-label="Sluiten">✕</button>':''}</div></div>`;
  const rvx=n.rvDate||n.para==='weekly'?rvYW(n):null;
  const side=`<aside class="nside">
    ${n.rvDate||n.energie||(n.rvGoals||[]).length||(n.rvFocus||[]).length?`<div class="tprop nrv"><span>Weekly review</span><div>${rvx?`<p class="nrvw">Week ${rvx.w} · ${rvx.y}</p>`:''}${n.energie?`<p class="nrve"><b>${n.energie}</b><span class="mut">/10 energie</span></p>`:''}${(n.rvGoals||[]).length?`<p class="lbl">Kwartaaldoel${n.rvGoals.length>1?'en':''}${n.kwartaalOk!=null?` <span class="mut">· ${n.kwartaalOk?'bewust aan gewerkt':'niet bewust aan gewerkt'}</span>`:''}</p>${n.rvGoals.map(g=>`<a href="#doelen" class="wl nrvg">${esc(g.title)}${g.stand?`<span class="mut">${esc(g.stand)}</span>`:''}</a>`).join('')}`:''}${(n.rvFocus||[]).length?`<p class="lbl">Focus voor de week erna</p>${n.rvFocus.map(f=>{const p=f.project&&proj(f.project);return `<a href="${p?'#p-'+esc(p.id):'#doelen'}" class="wl nrvg">${esc(f.title)}<span class="mut">${p?esc(pname(p)):'Onderhoud'}</span></a>`}).join('')}`:''}</div></div>`:''}
    <label class="tprop"><span>Plek</span><select id="nplace" aria-label="Plek">${placeOpts(n)}</select></label>
    <div class="tprop"><span>Tags</span><div class="ntags">${(n.tags||[]).map(t=>`<span class="ntag">${esc(t)}<button data-a="nTagDel" data-k="${esc(t)}" aria-label="Haal tag ${esc(t)} weg">×</button></span>`).join('')}<input id="ntags" placeholder="${(n.tags||[]).length?'+ tag':'Tag toevoegen'}" aria-label="Tag toevoegen" autocomplete="off"></div></div>
    <div class="tprop"><span>Bijlagen</span><div class="nfiles">${files.map(a=>`<a class="nfile" href="/_blob/${esc(a.id)}" target="_blank" rel="noopener" title="${esc(a.name)}"><span aria-hidden="true">⎘</span>${esc(a.name)}</a>`).join('')}<label class="lnk"><input type="file" id="nfile" multiple accept="image/*,application/pdf" hidden>+ Bestand of afbeelding</label></div></div>
    ${toc.length>=3?`<div class="tprop ntoc"><span>Inhoud</span><nav>${toc.slice(0,40).map((h,k)=>`<a href="#" class="l${h.lvl-Math.min(...toc.map(x=>x.lvl))+1}" data-a="nToc" data-k="${tocAll.indexOf(h)}">${esc(h.t)}</a>`).join('')}</nav></div>`:''}
    ${n.summary&&NB.loaded?`<details class="tprop nsum" data-keep="nsum-${esc(id)}" ${dop('nsum-'+id,toc.length<3)}><summary>Samenvatting</summary><div class="md">${mdOut(n.summary)}</div></details>`:''}
    ${bl.length?`<div class="tprop"><span>Links hierheen</span>${bl.slice(0,8).map(x=>`<a href="#n-${esc(x.id)}" class="wl" data-a="nPeek" data-id="${esc(x.id)}">${esc(x.title||'Zonder titel')}</a>`).join('')}${bl.length>8?`<span class="mut">en nog ${bl.length-8}</span>`:''}</div>`:''}
    ${AI?`<div class="tprop nclaude"><span>✦ Claude</span><div class="aibar"><button data-a="nAI" data-k="sum" data-id="${esc(id)}" ${busy?'disabled':''}>${n.summary?'Nieuwe samenvatting':'Samenvatten'}</button><button data-a="nAI" data-k="tasks" data-id="${esc(id)}" ${busy?'disabled':''}>Taken eruit halen</button></div>
    <form data-f="nask" data-id="${esc(id)}"><textarea id="nask-${esc(id)}" rows="2" placeholder="Vraag iets over deze notitie" aria-label="Vraag over de notitie"></textarea><div class="ctl" style="margin-top:6px"><button class="pri" ${busy?'disabled':''}>Vraag</button></div></form>
    ${busy?`<div class="out md" id="nout">${mdOut(S.stream['n-'+id]||'Claude leest mee…')}</div>`:n.aiOut?`<p class="lbl">${esc(n.aiKind||'Claude')}</p><div class="out md" style="margin-top:0">${mdOut(n.aiOut)}</div><div class="ctl"><button data-a="nAiToBody" data-id="${esc(id)}">Onder de notitie zetten</button><button class="ghost" data-a="nAiClear" data-id="${esc(id)}">Wis</button></div>`:''}</div>`:''}
    <p class="ninfo">${[n.createdAt?'Aangemaakt '+dt(n.createdAt):'',n.source&&n.source!=='handmatig'?'uit '+({notion:'Notion',daily:'de daily',chat:'een chat',notitie:'een notitie',dictaat:'dictaat'}[n.source]||n.source):'',words?words.toLocaleString('nl-NL')+' woorden'+(words>400?' · '+Math.max(1,Math.round(words/230))+' min lezen':''):''].filter(Boolean).map(esc).join(' · ')}</p>
  </aside>`;
  return `<div class="npg${peek?' peek':''}">${head}
  ${NB.conflict?`<div class="box warnbox nconf"><b>Deze notitie is op een ander apparaat gewijzigd terwijl jij typte.</b><div class="ctl"><button data-a="nTakeTheirs">Laad die versie</button><button class="pri" data-a="nKeepMine">Bewaar mijn tekst</button></div></div>`:''}
  <div class="nwrap"><article class="ndoc">
  <textarea id="ntitle" class="ntitle" rows="1" placeholder="Zonder titel" aria-label="Titel">${esc(n.title)}</textarea>
  ${!NB.loaded?'<p class="mut nload">Notitie laden…</p>':`<div id="ned" class="ned nview" data-id="${esc(id)}" data-ph="Begin met schrijven. Typ / voor blokken en [[ om te linken." aria-label="Notitie" role="textbox" aria-multiline="true" spellcheck="true"></div>`}
  ${loose.length?`<div class="nimgs">${loose.map(a=>`<img src="/_blob/${esc(a.id)}" alt="${esc(a.name)}" loading="lazy" data-zoom>`).join('')}</div>`:''}
  ${linked.length?`<div class="nback"><p class="nbh">Taken uit deze notitie</p>${list(linked,[])}</div>`:''}
  </article>${side}</div></div>`}
async function imgBlobs(n){const out=[];for(const a of (n.assets||[]).filter(a=>/^image\/(png|jpe?g|gif|webp)/.test(a.type||'')).slice(0,4)){try{const r=await fetch('/_blob/'+a.id);if(r.ok)out.push(await r.blob())}catch(e){}}return out}
async function noteAI(id,k,q){const n=note(id);if(!n||!AI||S.busy['n-'+id])return;if(NB.dirty)await noteSave();
  const body=NB.id===id?NB.body:'';const p=proj(n.project);S.busy['n-'+id]=true;S.stream['n-'+id]='';render();
  const base=RULES()+'\n'+ctxProj(p)+'\nNotitie "'+(n.title||'')+'":\n'+body.slice(0,40000);
  let images=[];try{const lm=await AI.limits();if(lm&&lm.images)images=await imgBlobs(n)}catch(e){}
  const opts={cache:false,onText:({text})=>{S.stream['n-'+id]=text;const el=document.getElementById('nout');if(el)el.innerHTML=mdOut(text)}};if(images.length)opts.images=images;
  try{
    if(k==='sum'){const r=await AI(base+'\n\nVat deze notitie samen: maximaal 5 korte regels met de kern, besluiten en open vragen. Geen inleiding.',opts);await patch('notes',id,{summary:r.text},true)}
    else if(k==='tasks'){const r=await AI.json(base+'\n\nHaal uit deze notitie de concrete vervolgacties. Elke actie begint met een werkwoord. soort: taak, delegated (de gebruiker geeft het aan iemand) of waiting (de gebruiker wacht op iemand). Geen acties verzinnen die er niet staan. Antwoord alleen met JSON: {"taken":[{"titel":"...","soort":"taak","wie":null,"waarom":"..."}]}',{cache:false,...(images.length?{images}:{})});
      const T=(r&&Array.isArray(r.taken)?r.taken:[]).slice(0,12);
      for(const t of T){const kk=['taak','delegated','waiting'].includes(t.soort)?t.soort:'taak';await save('items',{id:uid(),title:String(t.titel||'').slice(0,200),kind:'inbox',status:'open',source:'notitie',fromNote:id,project:n.project||null,createdAt:Date.now(),voorstel:{kind:kk,project:n.project||null,person:t.wie||null,level:(p&&p.level)||1,why:t.waarom||'Uit notitie '+(n.title||'')}})}
      await patch('notes',id,{aiOut:T.length?T.length+' voorstellen in je inbox gezet:\n'+T.map(t=>'- '+t.titel).join('\n'):'Geen concrete acties gevonden.',aiKind:'Taken eruit gehaald'},true)}
    else{const r=await AI(base+'\n\nVraag van de gebruiker: '+q,opts);await patch('notes',id,{aiOut:r.text,aiKind:'Antwoord'},true)}
  }catch(e){say(e&&e.code==='not_granted'?'Claude heeft nog geen toestemming.':'Claude kon het niet doen ('+(e&&e.code||'fout')+').')}
  finally{S.busy['n-'+id]=false;S.stream['n-'+id]='';render()}}
function noteTools(scope){
  const inScope=n=>scope==='alles'||n.project===scope||(proj(n.project)||{}).parent===scope;
  return [
    {name:'notities_zoeken',description:'Zoek in de notities'+(scope==='alles'?'':' van dit project')+' op titel, tekst en tags. Geeft id, titel, plek en het begin van de tekst.',inputSchema:{type:'object',properties:{zoek:{type:'string'}}},
      execute:x=>{const q=String(x&&x.zoek||'').toLowerCase();return S.notes.filter(n=>n.status!=='weg'&&inScope(n)).filter(n=>!q||[n.title,n.snippet,n.summary,(n.tags||[]).join(' ')].some(v=>String(v||'').toLowerCase().includes(q))).slice(0,40).map(n=>({id:n.id,titel:n.title,plek:(proj(n.project)||{}).name||PARA[notePara(n)],begin:(n.summary||n.snippet||'').slice(0,200)}))}},
    {name:'notitie_lezen',description:'Lees de volledige tekst van één notitie.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},
      execute:async x=>{const n=note(String(x.id));if(!n)throw new Error('Onbekende notitie');const s=await db.collection('notebody').doc(n.id).get();return {titel:n.title,tekst:String((s.exists&&s.data().body)||'').slice(0,30000)}}},
    {name:'notitie_maken',description:'Maak een nieuwe notitie, bijvoorbeeld een uitgewerkte gespreksnotitie of samenvatting. Komt in '+(scope==='alles'?'de inbox':'dit project')+'.',inputSchema:{type:'object',properties:{titel:{type:'string'},tekst:{type:'string',description:'markdown'}},required:['titel','tekst']},
      execute:async x=>{const id=await newNote({title:String(x.titel).slice(0,200),body:String(x.tekst||''),project:scope==='alles'?null:scope,source:'claude'});return {id}}}]}


/* nieuwe notitie: meteen de titel klaar om te typen, ook als de pagina daarna nog een keer opnieuw tekent */
function focusNewTitle(id){let n=0;const go=()=>{if((document.activeElement||{}).id==='ned')return;const t=document.getElementById('ntitle');if(t&&NB.id===id&&!t.value){if(document.activeElement!==t)t.focus()}if(++n<8)setTimeout(go,120)};setTimeout(go,60)}
function closePeek(){SELTB.ai=null;SELTB.busy=false;selHide();if(NB.dirty)noteSave();if(NB.unsub){try{NB.unsub()}catch(e){}}NB.id=null;NB.unsub=null;S.peek=null;forget('ntitle','ntags');palClose()}
function peekNote(id){if(S.peek&&S.peek!==id)closePeek();S.sel=null;S.peek=id;render()}
/* editor helpers */
const ta=()=>document.getElementById('nbody');
function edSet(v,caret){const t=ta();NB.body=v;NB.dirty=true;if(t){t.value=v;t.focus();if(caret!=null)t.setSelectionRange(caret,caret)}noteSaveSoon()}
function lineStart(v,p){return v.lastIndexOf('\n',p-1)+1}
function fmt(k){const t=ta();if(!t)return;const v=t.value,a=t.selectionStart,b=t.selectionEnd,sel=v.slice(a,b);
  const wrap=(l,r,ph)=>{const x=sel||ph;edSet(v.slice(0,a)+l+x+r+v.slice(b),a+l.length+x.length)};
  const pre=p=>{const ls=lineStart(v,a);edSet(v.slice(0,ls)+p+v.slice(ls),a+p.length)};
  const block=x=>{const ls=lineStart(v,a);const nl=(a>ls?'\n':'');edSet(v.slice(0,a)+nl+x+v.slice(b),a+nl.length+x.length)};
  ({b:()=>wrap('**','**','vet'),i:()=>wrap('*','*','schuin'),s:()=>wrap('~~','~~','doorgehaald'),h:()=>pre('## '),ck:()=>pre('- [ ] '),ul:()=>pre('- '),ol:()=>pre('1. '),q:()=>pre('> '),
    code:()=>block('```\n'+(sel||'')+'\n```\n'),tbl:()=>block('| Kolom | Kolom |\n|---|---|\n|  |  |\n'),
    link:()=>{edSet(v.slice(0,a)+'[['+v.slice(b),a+2);palCheck()},
    taak:()=>{edSet(v.slice(0,a)+'/taak '+v.slice(b),a+6);palCheck()}})[k]()}

/* selection toolbar */
const SELTB={a:0,b:0,ai:null,aiText:'',busy:false,menu:''};
function caretXY(t,pos){const cs=getComputedStyle(t),d=document.createElement('div');
  for(const p of ['boxSizing','width','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderLeftWidth','borderRightWidth','borderBottomWidth','tabSize'])d.style[p]=cs[p];
  Object.assign(d.style,{position:'absolute',visibility:'hidden',whiteSpace:'pre-wrap',overflowWrap:'break-word',top:'0',left:'-9999px'});
  d.textContent=t.value.slice(0,pos);const sp=document.createElement('span');sp.textContent='​';d.appendChild(sp);document.body.appendChild(d);
  const r={x:sp.offsetLeft,y:sp.offsetTop,h:sp.offsetHeight};d.remove();const tr=t.getBoundingClientRect();return {x:tr.left+r.x-t.scrollLeft,y:tr.top+r.y-t.scrollTop,h:r.h}}
function selEl(){let e=document.getElementById('seltb');if(!e){e=document.createElement('div');e.id='seltb';e.hidden=true;document.body.appendChild(e);
  e.addEventListener('mousedown',ev=>{if(!ev.target.closest('input,textarea'))ev.preventDefault()});
  e.addEventListener('click',ev=>{const b=ev.target.closest('[data-tb]');if(b)selAction(b.dataset.tb,b.dataset.k)});
  e.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='selq'){ev.preventDefault();selAI('ask',ev.target.value)}if(ev.key==='Escape'){selHide();const t=ta();if(t)t.focus()}})}return e}
function selHide(){if(SELTB.busy||SELTB.ai)return;const e=document.getElementById('seltb');if(e){e.hidden=true;e.innerHTML=''}SELTB.menu=''}
function selCheck(){const t=ta();if(!t||PAL.open){selHide();return}const a=t.selectionStart,b=t.selectionEnd;
  if(document.activeElement!==t&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#seltb'))){selHide();return}
  if(b-a<1){if(!SELTB.ai&&!SELTB.busy)selHide();return}SELTB.a=a;SELTB.b=b;selDraw()}
const TB_TYPES=[['p','Tekst'],['h1','Kop 1'],['h2','Kop 2'],['h3','Kop 3'],['ul','Lijst'],['ol','Genummerde lijst'],['ck','Takenlijst'],['q','Citaat'],['callout','Callout']];
const TB_AI=[['beter','Verbeter schrijfstijl'],['spelling','Corrigeer spelling'],['korter','Maak korter'],['uitleg','Leg uit'],['taken','Maak er een takenlijst van'],['en','Vertaal naar Engels']];
function selDraw(){const t=ta();if(!t)return;const e=selEl();const p=caretXY(t,SELTB.a);
  let h='';
  if(SELTB.ai||SELTB.busy){h=`<div class="tbai"><div class="out md" id="selout">${mdOut(SELTB.aiText||'Claude denkt na…')}</div>${SELTB.busy?'':`<div class="ctl" style="margin-top:6px">${SELTB.ai!=='uitleg'?'<button class="pri" data-tb="rep">Vervang selectie</button>':''}<button data-tb="below">Zet eronder</button><button data-tb="close">Sluit</button></div>`}</div>`}
  else{h=`<div class="tbrow"><button data-tb="menu" data-k="type">${esc((TB_TYPES.find(x=>x[0]===curType(t))||TB_TYPES[0])[1])} ▾</button><span class="sep"></span>
    <button data-tb="fmt" data-k="b"><b>B</b></button><button data-tb="fmt" data-k="i"><i>I</i></button><button data-tb="fmt" data-k="s"><s>S</s></button><button data-tb="fmt" data-k="mark">▮</button><button data-tb="fmt" data-k="code">&lt;/&gt;</button><button data-tb="fmt" data-k="url">Link</button><span class="sep"></span>
    ${AI?'<button data-tb="menu" data-k="ai" class="aib">✦ AI ▾</button>':''}</div>`;
    if(SELTB.menu==='type')h+=`<div class="tbmenu">${TB_TYPES.map(([k,l])=>`<button data-tb="type" data-k="${k}">${l}</button>`).join('')}</div>`;
    if(SELTB.menu==='ai')h+=`<div class="tbmenu">${TB_AI.map(([k,l])=>`<button data-tb="ai" data-k="${k}">${l}</button>`).join('')}<input id="selq" placeholder="Of vraag iets over de selectie…" aria-label="Vraag AI"></div>`}
  e.innerHTML=h;e.hidden=false;
  const w=e.offsetWidth||360,top=Math.max(8,p.y-e.offsetHeight-8);e.style.left=Math.max(8,Math.min(innerWidth-w-8,p.x-20))+'px';e.style.top=(top<60?p.y+p.h+8:top)+'px'}
function curType(t){const v=t.value,ls=lineStart(v,t.selectionStart),line=v.slice(ls,v.indexOf('\n',ls)<0?v.length:v.indexOf('\n',ls));
  return /^#\s/.test(line)?'h1':/^##\s/.test(line)?'h2':/^###\s/.test(line)?'h3':/^\s*[-*]\s\[[ xX]\]\s/.test(line)?'ck':/^\s*[-*]\s/.test(line)?'ul':/^\s*\d+[.)]\s/.test(line)?'ol':/^>\s?/.test(line)?'q':'p'}
function setType(k){const t=ta();if(!t)return;const v=t.value,a=SELTB.a,b=SELTB.b,ls=lineStart(v,a);let le=v.indexOf('\n',Math.max(b-1,a));if(le<0)le=v.length;
  let n=0;const pre={p:'',h1:'# ',h2:'## ',h3:'### ',ul:'- ',ck:'- [ ] ',q:'> '};
  const out=v.slice(ls,le).split('\n').map(line=>{const ind=(line.match(/^\s*/)[0]);const body=line.replace(/^\s*(#{1,4}\s|[-*]\s\[[ xX]\]\s|[-*]\s|\d+[.)]\s|>\s?)?/,'');n++;return (k.startsWith('h')||k==='q'||k==='p'?'':ind)+(k==='ol'?n+'. ':pre[k])+body}).join('\n');
  edSet(v.slice(0,ls)+out+v.slice(le),ls+out.length);SELTB.menu='';selHide()}
function selAction(k,x){const t=ta();if(!t)return;
  if(k==='menu'){SELTB.menu=SELTB.menu===x?'':x;selDraw();if(x==='ai')setTimeout(()=>{},0);return}
  if(k==='type'){t.focus();t.setSelectionRange(SELTB.a,SELTB.b);setType(x);return}
  if(k==='fmt'){t.focus();t.setSelectionRange(SELTB.a,SELTB.b);
    if(x==='mark'){const v=t.value,sel=v.slice(SELTB.a,SELTB.b);edSet(v.slice(0,SELTB.a)+'=='+sel+'=='+v.slice(SELTB.b),SELTB.b+4)}
    else if(x==='url'){const u=prompt('Link (https://…)');if(u&&/^https:\/\//.test(u)){const v=t.value,sel=v.slice(SELTB.a,SELTB.b);edSet(v.slice(0,SELTB.a)+'['+sel+']('+u+')'+v.slice(SELTB.b),SELTB.b+u.length+4)}}
    else fmt(x);selHide();return}
  if(k==='ai'){selAI(x);return}
  if(k==='close'){SELTB.ai=null;SELTB.aiText='';selHide();t.focus();return}
  if(k==='rep'||k==='below'){const v=NB.body,txt=SELTB.aiText.trim();const nv=k==='rep'?v.slice(0,SELTB.a)+txt+v.slice(SELTB.b):v.slice(0,SELTB.b)+'\n\n'+txt+v.slice(SELTB.b);
    SELTB.ai=null;SELTB.aiText='';edSet(nv,(k==='rep'?SELTB.a:SELTB.b+2)+txt.length);selHide();return}}
async function selAI(k,q){if(!AI||SELTB.busy)return;const sel=NB.body.slice(SELTB.a,SELTB.b);if(!sel.trim())return;const n=note(NB.id)||{};
  const ask={beter:'Herschrijf deze tekst zodat hij helderder en sterker is. Zelfde taal, zelfde betekenis, behoud markdown.',spelling:'Corrigeer alleen spelling en grammatica. Verander verder niets, behoud markdown.',korter:'Maak deze tekst korter zonder informatie te verliezen. Behoud markdown.',
    uitleg:'Leg deze tekst kort en helder uit.',taken:'Zet deze tekst om in een markdown-takenlijst (- [ ] ...), één concrete actie per regel, beginnend met een werkwoord.',en:'Vertaal naar natuurlijk Engels. Behoud markdown.',ask:q||''}[k];
  SELTB.busy=true;SELTB.ai=k;SELTB.aiText='';SELTB.menu='';selDraw();
  try{const r=await AI(RULES()+'\nNotitie: "'+(n.title||'')+'".\nContext (begin van de notitie):\n'+NB.body.slice(0,4000)+'\n\nGeselecteerde tekst:\n"""\n'+sel+'\n"""\n\nOpdracht: '+ask+'\nGeef alleen het resultaat, zonder inleiding of aanhalingstekens.',{cache:false,modelTier:k==='spelling'?'quick':'default',onText:({text})=>{SELTB.aiText=text;const o=document.getElementById('selout');if(o)o.textContent=text}});SELTB.aiText=r.text}
  catch(e){SELTB.aiText='Claude kon het niet doen ('+(e&&e.code||'fout')+').';SELTB.ai='uitleg'}finally{SELTB.busy=false;selDraw()}}
function indentLines(t,out){const v=t.value,a=t.selectionStart,b=t.selectionEnd,ls=lineStart(v,a);let le=v.indexOf('\n',Math.max(b-1,a));if(le<0)le=v.length;
  let da=0,db=0;const lines=v.slice(ls,le).split('\n').map((line,k)=>{if(out){const m=line.match(/^ {1,2}/);const r=m?m[0].length:0;if(k===0)da=-r;db-=r;return line.slice(r)}if(k===0)da=2;db+=2;return '  '+line});
  const nv=v.slice(0,ls)+lines.join('\n')+v.slice(le);NB.body=nv;NB.dirty=true;t.value=nv;t.setSelectionRange(Math.max(ls,a+da),Math.max(ls,b+db));noteSaveSoon();renumber(t)}
function renumber(t){const L=t.value.split('\n');let cnt=[],ch=false;
  for(let k=0;k<L.length;k++){const m=L[k].match(/^(\s*)(\d+)([.)])\s/);const lm=L[k].match(/^(\s*)([-*]|\d+[.)])\s/);
    if(!lm){if(L[k].trim()==='')cnt=[];continue}const lv=Math.floor(lm[1].replace(/\t/g,'  ').length/2);cnt=cnt.slice(0,lv+1);
    if(m){cnt[lv]=(cnt[lv]||0)+1;const nl=m[1]+cnt[lv]+m[3]+' '+L[k].slice(m[0].length);if(nl!==L[k]){L[k]=nl;ch=true}}else cnt[lv]=0}
  if(ch){const a=t.selectionStart,b=t.selectionEnd;const nv=L.join('\n');NB.body=nv;t.value=nv;t.setSelectionRange(a,b)}}

/* palette for [[ and / */
const PAL={open:false,mode:'',q:'',start:0,items:[],sel:0,key:''};
function palClose(){PAL.open=false;const p=document.getElementById('pal');if(p){p.hidden=true;p.innerHTML=''}}
const SLASH=[['Kop 1','# '],['Kop 2','## '],['Kop 3','### '],['Takenlijst','- [ ] '],['Lijst','- '],['Genummerde lijst','1. '],['Citaat','> '],['Code','```\n\n```'],['Tabel','| Kolom | Kolom |\n|---|---|\n|  |  |\n'],['Scheidingslijn','---\n'],['Link naar notitie, taak of project','[['],['Afbeelding of pdf','@file']];
function palCheck(){const t=ta();if(!t){palClose();return}const v=t.value,c=t.selectionStart,before=v.slice(0,c);let m;
  if(m=before.match(/\[\[([^\]\n|]{0,40})$/)){PAL.mode='link';PAL.q=m[1];PAL.start=c-m[0].length}
  else if(m=before.match(/(^|\n)\/([^\n]{0,60})$/)){PAL.mode='slash';PAL.q=m[2];PAL.start=c-m[2].length-1}
  else{palClose();return}
  const key=PAL.mode+'|'+PAL.q;if(key!==PAL.key){PAL.sel=0;PAL.key=key}
  const q=PAL.q.toLowerCase().trim();let it=[];
  if(PAL.mode==='link'){
    it=[...S.notes.filter(n=>n.status!=='weg'&&n.id!==NB.id&&(!q||(n.title||'').toLowerCase().includes(q))).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,5).map(n=>({k:'n',id:n.id,lab:n.title||'Zonder titel',sub:'Notitie'})),
      ...open().filter(i=>i.kind!=='inbox'&&q&&i.title.toLowerCase().includes(q)).slice(0,4).map(i=>({k:'t',id:i.id,lab:i.title,sub:'Taak'})),
      ...S.projects.filter(p=>!pArch(p.id)&&q&&p.name.toLowerCase().includes(q)).slice(0,3).map(p=>({k:'p',id:p.id,lab:p.name,sub:p.para==='project'?'Project':'Area'}))];
    if(q)it.push({k:'new',lab:PAL.q.trim(),sub:'Nieuwe notitie'})}
  else{it=SLASH.filter(([l])=>!q||l.toLowerCase().includes(q)).map(([l,x])=>({k:'blk',lab:l,x,sub:'Blok'}));
    const nq=PAL.q.match(/^(?:notitie|note)\s+(.+)/i);if(nq)it.unshift({k:'mkn',lab:nq[1].trim(),sub:'Maak notitie'});else if(!q||'notitie'.startsWith(q)||'note'.startsWith(q))it.unshift({k:'hint',lab:'Typ /notitie of /note gevolgd door de titel',sub:'Notitie maken'});
    const tq=PAL.q.match(/^taak\s+(.+)/i);if(tq)it.unshift({k:'mk',lab:tq[1].trim(),sub:'Maak taak'});else if(!q||'taak'.startsWith(q))it.unshift({k:'hint',lab:'Typ /taak gevolgd door de taak',sub:'Taak maken'})}
  PAL.items=it;PAL.sel=Math.min(PAL.sel,Math.max(0,it.length-1));PAL.open=it.length>0;palDraw()}
function palDraw(){let p=document.getElementById('pal');if(!p){p=document.createElement('div');p.id='pal';document.body.appendChild(p)}
  if(!PAL.open){p.hidden=true;return}const t=ta(),r=t?t.getBoundingClientRect():{left:20,width:400};
  p.hidden=false;p.style.left=Math.max(8,r.left)+'px';p.style.width=Math.min(r.width,520)+'px';p.innerHTML='';
  PAL.items.forEach((x,k)=>{const b=document.createElement('button');b.type='button';b.className='pi'+(k===PAL.sel?' on':'');const s1=document.createElement('span');s1.textContent=x.lab;const s2=document.createElement('span');s2.className='kick';s2.textContent=x.sub;b.append(s1,s2);
    b.addEventListener('mousedown',e=>{e.preventDefault();palPick(k)});p.appendChild(b)})}
async function palPick(k){const x=PAL.items[k];if(!x||x.k==='hint')return;const t=ta();if(!t)return;const v=t.value,c=t.selectionStart;let ins='';
  if(x.k==='blk'){if(x.x==='@file'){edSet(v.slice(0,PAL.start)+v.slice(c),PAL.start);palClose();const f=document.getElementById('nfile');if(f)f.click();return}
    ins=x.x;if(ins==='[['){edSet(v.slice(0,PAL.start)+'[['+v.slice(c),PAL.start+2);palCheck();return}}
  else if(x.k==='new'){const id=await newNote({title:x.lab,project:(note(NB.id)||{}).project});ins=`[[n:${id}|${x.lab}]]`}
  else if(x.k==='mkn'){const n=note(NB.id)||{};const id=await newNote({title:x.lab.slice(0,200),project:n.project||null,source:'notitie'});ins=`[[n:${id}|${x.lab.replace(/[\]|]/g,'')}]]`;say('Notitie gemaakt'+(n.project?' in '+pname(proj(n.project)):'')+'.')}
  else if(x.k==='mk'){const n=note(NB.id)||{};const id=uid();await save('items',{id,title:x.lab.slice(0,200),kind:'taak',status:'open',source:'notitie',fromNote:NB.id,project:n.project||null,pri:4,createdAt:Date.now()});ins=`- [[t:${id}|${x.lab}]]`;say('Taak gemaakt'+(n.project?' in '+pname(proj(n.project)):'')+'.')}
  else ins=`[[${x.k}:${x.id}|${x.lab.replace(/[\]|]/g,'')}]]`;
  const nv=v.slice(0,PAL.start)+ins+v.slice(c);edSet(nv,PAL.start+ins.length);palClose()}
function toggleCk(ln){const L=NB.body.split('\n');if(L[ln]==null)return;L[ln]=L[ln].replace(/\[( |x|X)\]/,m=>m==='[ ]'?'[x]':'[ ]');NB.body=L.join('\n');NB.dirty=true;noteSave();render()}

let RENDERING=false,RERENDER=false;
const HIST={st:[],i:-1,lock:false,pending:null};
const histNow=()=>({h:location.hash||'#nu',sel:S.sel||null,peek:S.peek||null});
const histKey=x=>x.h+'|'+(x.sel||'')+'|'+(x.peek||'');
function histRecord(){if(!S.ready)return;const c=histNow(),k=histKey(c),cur=HIST.st[HIST.i];
  if(!(cur&&histKey(cur)===k)&&!HIST.lock){HIST.st=HIST.st.slice(0,HIST.i+1);HIST.st.push(c);if(HIST.st.length>100)HIST.st.shift();HIST.i=HIST.st.length-1}
  const b=document.getElementById('navb'),f=document.getElementById('navf');if(b)b.disabled=HIST.i<=0;if(f)f.disabled=HIST.i>=HIST.st.length-1}
function histRest(st){if(st.peek){if(S.peek!==st.peek)peekNote(st.peek)}else{if(S.peek)closePeek();S.sel=st.sel&&item(st.sel)?st.sel:null}HIST.lock=false;render()}
function histGo(d){const j=HIST.i+d;if(j<0||j>=HIST.st.length)return;HIST.i=j;const st=HIST.st[j];HIST.lock=true;
  if((location.hash||'#nu')!==st.h){HIST.pending=st;location.hash=st.h}else histRest(st)}
function render(){if(RENDERING){RERENDER=true;return}RENDERING=true;try{renderNow();histRecord()}finally{RENDERING=false;if(RERENDER){RERENDER=false;setTimeout(render,0)}}}
function renderNow(){
  const v=curView();if(S.ready&&!MIGR)setTimeout(migrateSubs,50);if(S.ready&&!SPM)setTimeout(migrateSubProj,80);if(S.ready&&!DPM)setTimeout(migrateDayPlan,110);
  $('#sb').innerHTML=sidebar();
  $('#app').classList.toggle('menu',S.menu);
  const box=$('#view'),pn=$('#panel');
  if(S.err){box.innerHTML=`<p class="warn">${esc(S.err)}</p>`;pn.innerHTML='';return}
  if(!S.ready){box.innerHTML='<p class="mut">Verbinden met je command center…</p>';return}
  const fid=document.activeElement&&document.activeElement.id,ss=document.activeElement&&document.activeElement.selectionStart;
  const st=pn.firstElementChild?pn.firstElementChild.scrollTop:0,stp=pn.scrollTop;/* lezen voor de editor eruit gaat, anders klapt de scroll van een lange notitie terug */
  const oldEd=document.getElementById('ned'),edSel=oldEd&&edSaveSel(oldEd);if(oldEd)oldEd.remove();
  const fn={instellingen:vSettings,afgerond:vAfgerond,'f-next':()=>vFilter('next'),'f-waiting':()=>{S.mf='waiting';return vMensen()},'f-delegated':()=>{S.mf='delegated';return vMensen()},archief:vArchief,wal:vWal,nu:vNu,daily:vDaily,agenda:()=>{S.kView='agenda';setTimeout(()=>location.replace('#komende'),0);return vAgenda()},komende:vKomende,inbox:vInbox,notities:vNotities,resources:vResources,beoordelen:vBeoordelen,mensen:vMensen,doelen:vDoelen,review:vReview,kwartaal:vKwartaal,jaar:vJaar}[v];
  const tlw0=document.getElementById('tlw'),tls=tlw0?tlw0.scrollTop:null,agw0=document.getElementById('agw'),ags=agw0?agw0.scrollTop:null;if(SRK.q!==S.search){SRK.q=S.search;SRK.n=-1}{const so=$('#srov'),sb=searchBox();if(sb){$('#srmdl').innerHTML=sb;so.hidden=false}else if(!so.hidden){so.hidden=true;$('#srmdl').innerHTML=''}}box.innerHTML=(fn?fn():v.startsWith('n-')?vNote(v.slice(2)):vProject(v.slice(2)));
  if(SRK.n>=0)srchMark();
  {const w=document.getElementById('tlw');if(w){if(tls!=null)w.scrollTop=tls;else{const n=new Date();w.scrollTop=Math.max(0,((n.getHours()-1)*60-TLH0*60)*TLPX)}}}
  {const w=document.getElementById('agw');if(w){if(ags!=null)w.scrollTop=ags;else{const n=new Date();w.scrollTop=Math.max(0,((Math.min(n.getHours(),17)-1)*60-TLH0*60)*pxOf(w.querySelector('.agcols')))}}}
  {let bw=document.getElementById('bulkwrap');if(!bw){bw=document.createElement('div');bw.id='bulkwrap';document.body.appendChild(bw)}const sel=bw.querySelector('#bulkproj');bw.innerHTML=bulkBar()}
  $('#app').classList.toggle('noteview',v.startsWith('n-'));
  let ph='',wide=false;if(S.sel){if(S.sel.startsWith('g:')){const g=S.goals.find(x=>x.id===S.sel.slice(2));ph=g?goalPanel(g):''}else if(S.sel.startsWith('p:')){const p=S.sel==='p:__new'?newProj:proj(S.sel.slice(2));ph=p?projectPanel(p):''}else{const i=item(S.sel);ph=i?itemPanel(i):'';if(ph)wide='task'}if(!ph)S.sel=null}
  if(!ph&&S.peek){if(note(S.peek)&&!v.startsWith('n-')){ph=vNote(S.peek,true);wide=true}else S.peek=null}
  pn.innerHTML=ph?`<div class="mdl ${wide===true?'wide':wide||''}" role="dialog" aria-modal="true">${ph}</div>`:'';pn.classList.toggle('show',!!ph);document.body.classList.toggle('modal',!!ph||S.search!=null||capIsOpen());pn.scrollTop=stp;if(pn.firstElementChild)pn.firstElementChild.scrollTop=st;
  for(const [k,val] of Object.entries(drafts)){const el=document.getElementById(k);if(el&&el.type!=='checkbox'&&el.type!=='file')try{el.value=val}catch(e){}}
  if(fid&&fid!=='ned'){const el=document.getElementById(fid);if(el){el.focus();try{if(ss!=null&&el.setSelectionRange)el.setSelectionRange(ss,ss)}catch(e){}}}
  edAttach(oldEd,fid==='ned'?edSel:null);
  if(st&&pn.firstElementChild&&pn.firstElementChild.scrollTop!==st&&!(fid==='ned'&&edSel))pn.firstElementChild.scrollTop=st;
}
const val=id=>{const el=document.getElementById(id);return el?el.value.trim():''};
const forget=(...ids)=>ids.forEach(k=>delete drafts[k]);
function openItem(id){S.sel=id;render()}
async function apply(i,v){
  if(v.kind==='weg')return patch('items',i.id,{status:'weg',voorstel:null});
  const p=proj(v.project);let kind=v.kind||'taak',wait=v.wait||null;
  if(kind==='delegated'||kind==='waiting'){wait=kind;kind='uitgezet'}
  if(kind==='uitgezet'&&!wait)wait='delegated';
  return patch('items',i.id,{kind,wait,project:v.project||null,person:v.person||null,level:Number(v.level)||(p&&p.level)||null,goal:v.goal||null,plan:v.plan||i.plan||null,due:v.due||i.due||null,voorstel:null});
}
function reschedDay(n){const d=new Date();d.setHours(0,0,0,0);
  if(n==='week'){do{d.setDate(d.getDate()+1)}while(d.getDay()!==1)}else d.setDate(d.getDate()+n);return ymd(d)}
function resched(id,n){const i=item(id);if(!i)return;const v=reschedDay(n);
  const prev={...i};patch('items',id,{plan:v,day:null,prio:null});sayUndo('Verschoven naar '+fmtD(v)+'.',prev,false)}
const ctxProj=p=>p?`Project of area: ${p.name} (${p.para==='project'?'project':'area'}${p.outcome?', uitkomst: '+p.outcome:''}${p.deadline?', deadline '+p.deadline:''}${p.note?', notitie: '+p.note:''}).`:'';
const RULES=()=>{const ab=String(setting().about||'').trim();return `Je bent Claude in het Command Center van de gebruiker: een persoonlijk systeem voor taken, projecten, doelen en notities volgens Building a Second Brain (PARA en CODE).
${ab?'Over de gebruiker (eigen tekst uit Instellingen):\n'+ab+'\nSpreek de gebruiker aan met de naam die hierboven staat, als die er staat.':'De gebruiker heeft bij Instellingen nog niets over zichzelf ingevuld.'}
Schrijf in het Nederlands, direct en concreet, zonder marketingtaal.
Autonomieniveaus: 1 voorbereiden (concept, analyse), 2 intern uitvoeren, 3 extern (alleen met akkoord per actie). Werk en eigen zijn gescheiden: projecten van type eigen of prive horen niet onder werktijd, alleen 's avonds of in het weekend. Stel die nooit voor voor werkblokken of de werkdag. Je mag alleen voorstellen doen en teksten voorbereiden. Je rondt niets af, verwijdert niets en verstuurt niets.
Vandaag is ${new Date().toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (${TODAY()}).`};
const brief=i=>({id:i.id,titel:i.title,soort:i.kind,status:i.status,project:(proj(i.project)||{}).name,gepland:i.plan,deadline:i.due,wie:i.person,prio:i.pri,herhaalt:i.repeat,subtaken:kidsOf(i).map(s=>(isOpen(s)?'[ ] ':'[x] ')+s.title),notitie:(i.note||'').slice(0,600),chat:chatUrl(i)||undefined});
function tools(scope){
  const inScope=i=>scope==='alles'||i.project===scope||(i.also||[]).includes(scope);
  return [
    {name:'open_items',description:'Lijst van open taken, uitgezette items, bouwstenen en ideeën'+(scope==='alles'?'':' van dit project')+'. Geeft id, titel, soort, gepland, deadline, wie, prio en project.',inputSchema:{type:'object',properties:{zoek:{type:'string',description:'optioneel zoekwoord'}}},
      execute:x=>{const q=String(x&&x.zoek||'').toLowerCase();return open().filter(inScope).filter(i=>!q||(i.title+' '+(i.person||'')+' '+(i.note||'')).toLowerCase().includes(q)).slice(0,80).map(i=>({id:i.id,titel:i.title,soort:i.kind,gepland:i.plan,deadline:i.due,wie:i.person,prio:i.pri,project:(proj(i.project)||{}).name}))}},
    {name:'item_details',description:'Alle details van één item: notitie, subtaken, herhaling.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},
      execute:x=>{const i=item(String(x.id));if(!i)throw new Error('Onbekend id');return brief(i)}},
    {name:'stel_taken_voor',description:'Zet nieuwe taken als voorstel in de inbox. De gebruiker keurt ze zelf goed. Gebruik dit voor vervolgacties uit een gespreksnotitie. soort: taak, delegated (de gebruiker geeft het aan iemand), waiting (de gebruiker wacht op iemand), idee. Geeft de aangemaakte ids terug.',
      inputSchema:{type:'object',properties:{taken:{type:'array',items:{type:'object',properties:{titel:{type:'string'},soort:{type:'string'},wie:{type:'string'},gepland:{type:'string',description:'YYYY-MM-DD'},deadline:{type:'string',description:'YYYY-MM-DD'},niveau:{type:'number'},waarom:{type:'string'}},required:['titel']}}},required:['taken']},
      execute:async x=>{const out=[],p=scope==='alles'?null:proj(scope);for(const t of (x.taken||[]).slice(0,15)){const id=uid();const k=String(t.soort||'taak');
        await save('items',{id,title:String(t.titel).slice(0,200),kind:'inbox',status:'open',source:'claude',project:p?p.id:null,createdAt:Date.now(),voorstel:{kind:['taak','delegated','waiting','idee','bouwsteen'].includes(k)?k:'taak',project:p?p.id:null,person:t.wie||null,plan:/^\d{4}-\d{2}-\d{2}$/.test(t.gepland||'')?t.gepland:null,due:/^\d{4}-\d{2}-\d{2}$/.test(t.deadline||'')?t.deadline:null,level:Number(t.niveau)||(p&&p.level)||1,why:t.waarom||''}});out.push(id)}
        return {aangemaakt:out.length}}},
    {name:'subtaken_toevoegen',description:'Voeg subtaken toe aan een bestaand item.',inputSchema:{type:'object',properties:{id:{type:'string'},subtaken:{type:'array',items:{type:'string'}}},required:['id','subtaken']},
      execute:async x=>{const i=item(String(x.id));if(!i)throw new Error('Onbekend id');await addSubs(i,(x.subtaken||[]).slice(0,15));return 'ok'}},
    {name:'resultaat_bij_item',description:'Zet een uitgewerkte tekst (concept, analyse, briefing) bij een item, zodat de gebruiker hem kan beoordelen.',inputSchema:{type:'object',properties:{id:{type:'string'},soort:{type:'string'},tekst:{type:'string'}},required:['id','tekst']},
      execute:async x=>{const i=item(String(x.id));if(!i)throw new Error('Onbekend id');await patch('items',i.id,{claudeOut:String(x.tekst),claudeKind:String(x.soort||'Resultaat'),claudeAt:Date.now(),reviewed:false});return 'ok'}}
  ];
}
function projBrief(i,ask){const p=proj(i.project),os=openSubs(i),ds=kidsOf(i).filter(x=>!isOpen(x)).map(x=>({t:x.title,done:true}));
  return ['Taak uit mijn command center: '+i.title,
    p&&p.outcome?'Uitkomst van het project: '+p.outcome+(p.deadline?' (deadline '+p.deadline+')':''):'',
    i.due?'Deadline van deze taak: '+i.due:'',i.person?'Betrokken: '+i.person:'',
    i.note?'Notitie:\n'+i.note:'',
    ds.length?'Al gedaan:\n'+ds.map(x=>'- '+x.t).join('\n'):'',os.length?'Nog te doen:\n'+os.map(x=>'- '+x.t).join('\n'):'',
    'Wat ik van je wil: '+(ask||(os.length?'Help me de eerste open stap af te ronden.':'Help me deze taak af te ronden.')),
    'Sluit af met een korte overdracht in drie kopjes: Gedaan, Nog open, Vervolgtaken (met wie en wanneer). Die plak ik terug in mijn command center.'].filter(Boolean).join('\n\n')}
function sendToProject(id){const i=item(id);if(!i)return;const t=projBrief(i,val('ask-'+id));forget('ask-'+id);
  try{navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}
  setTimeout(()=>{S.sent[id]=t;patch('items',id,{sentAt:Date.now()})},400)}
async function halfProposal(id,txt){const i=item(id);if(!i)return;const os=openSubs(i);
  const fallback={klaar:txt?i.title+' (deel: '+txt.slice(0,80)+')':i.title+' (eerste deel)',titel:vervolgTitle(i.title),subtaken:os.map(x=>x.t)};
  if(!AI){S.halfProp[id]=fallback;S.half[id]=false;render();return}
  S.busy[id]=true;S.half[id]=false;S.stream[id]='Claude knipt de taak op…';render();
  try{const r=await AI.json(RULES()+'\n'+ctxProj(proj(i.project))+'\nDeze taak is half af en de gebruiker wil het afgeronde deel afvinken. Item:\n'+JSON.stringify(brief(i),null,1)+'\n\nWat de gebruiker zegt dat al af is: '+(txt||'(niets gezegd, kijk naar de afgevinkte subtaken)')+'\n\nGeef: klaar = korte titel voor het deel dat af is, als voltooide handeling en met het onderwerp erin zodat hij los leesbaar is; titel = titel van één vervolgtaak die begint met een werkwoord en zegt wat er nog moet gebeuren; subtaken = 1 tot 6 concrete stappen voor de rest, neem de open subtaken mee als ze nog kloppen. Antwoord alleen met JSON: {"klaar":"...","titel":"...","subtaken":["..."]}',{cache:false});
    S.halfProp[id]=r&&r.klaar&&r.titel?{klaar:String(r.klaar).slice(0,200),titel:String(r.titel).slice(0,200),subtaken:(Array.isArray(r.subtaken)?r.subtaken:[]).map(String).slice(0,8)}:fallback}
  catch(e){S.halfProp[id]=fallback;say('Claude kon het niet opknippen ('+(e&&e.code||'fout')+'). Hier is een eenvoudig voorstel.')}
  finally{S.busy[id]=false;S.stream[id]='';render()}}
async function splitOff(id,h){const i=item(id);if(!i)return;const now=Date.now(),nid=uid();
  await save('items',{id:nid,title:h.titel,kind:i.kind==='inbox'?'taak':i.kind,status:'open',source:'handmatig',project:i.project||null,also:i.also||null,person:i.person||null,wait:i.wait||null,level:i.level||null,goal:i.goal||null,pri:i.pri||4,plan:i.plan||null,time:i.time||null,due:i.due||null,day:i.day||null,prio:i.prio||null,next:!!i.next,note:i.note||null,link:i.link||null,sub:openSubs(i).length?[]:h.subtaken.map(t=>({t,done:false})),subN:0,splitFrom:i.id,createdAt:now});
  for(const k of kidsOf(i).filter(isOpen))await patch('items',k.id,{parent:nid});await patch('items',id,{title:h.klaar,status:'klaar',doneAt:now,prio:null,splitTo:nid});
  bump(1);delete S.halfProp[id];if(S.sel===id)S.sel=nid;render();say('Afgevinkt. De rest staat als nieuwe taak klaar.')}
const ctls={};
async function chat(scope,msg){
  if(!AI||S.busy['chat-'+scope])return;
  const doc=S.meta.find(m=>m.id==='chat-'+scope)||{id:'chat-'+scope,msgs:[]},hist=(doc.msgs||[]).slice(-16);
  const p=scope==='alles'?null:proj(scope);
  const lead=RULES()+'\n'+(p?ctxProj(p)+'\nJe praat met de gebruiker over dit project. Gebruik de tools om de taken te lezen. Plakt de gebruiker een gespreksnotitie of een overdracht uit een Claude Project (Gedaan, Nog open, Vervolgtaken), haal er dan de vervolgacties uit en zet die met stel_taken_voor als voorstel klaar; noem welke bestaande taken of subtaken af lijken, zodat de gebruiker ze zelf afvinkt. Vat daarna kort samen wat je hebt klaargezet.':'Je helpt de gebruiker overzicht te houden over al zijn werk. Gebruik de tools om taken te lezen.')+`\nVandaag op de lijst: ${todayList().map(i=>i.title).join('; ')||'niets'}.`;
  const turns=[];for(const x of [...hist,{role:'user',content:msg}]){const r=x.role==='assistant'?'assistant':'user';if(!turns.length&&r==='assistant')continue;const L=turns[turns.length-1];if(L&&L.role===r)L.content+='\n\n'+x.content;else turns.push({role:r,content:String(x.content)})}
  turns[0].content=lead+'\n\n---\n\n'+turns[0].content;
  S.busy['chat-'+scope]=true;S.stream[scope]='';const newMsgs=[...(doc.msgs||[]),{role:'user',content:msg,at:Date.now()}];
  await save('meta',{...doc,msgs:newMsgs.slice(-40)},true);
  const ctl=new AbortController();ctls['chat-'+scope]=ctl;
  try{const r=await AI(turns,{tools:[...tools(scope),...noteTools(scope)],signal:ctl.signal,onText:({text})=>{S.stream[scope]=text;const el=document.getElementById('stream-'+scope);if(el)el.innerHTML=mdOut(text)}});
    const d2=S.meta.find(m=>m.id==='chat-'+scope)||doc;await save('meta',{...d2,msgs:[...(d2.msgs||newMsgs),{role:'assistant',content:r.text,at:Date.now()}].slice(-40)},true)}
  catch(e){say((ctl.signal.aborted||(e&&/cancel|abort/.test(e.code||'')))?'Gestopt.':'Claude kon niet antwoorden ('+(e&&e.code||'fout')+').');if(e&&e.text){const d2=S.meta.find(m=>m.id==='chat-'+scope)||doc;await save('meta',{...d2,msgs:[...(d2.msgs||[]),{role:'assistant',content:e.text+' [onderbroken]',at:Date.now()}].slice(-40)},true)}}
  finally{S.busy['chat-'+scope]=false;S.stream[scope]='';render()}
}
const DRE=/^\d{4}-\d{2}-\d{2}$/;
function wijzigTool(id){return {name:'stel_wijziging_voor',description:'Stel een aanpassing van dit item voor: titel, soort, wie, datum, deadline, prio, een stuk notitie of nieuwe subtaken. Er verandert niets tot de gebruiker op Neem over klikt. Geef alleen de velden die anders moeten. Gebruik dit altijd als je voorstelt de taak zelf aan te passen, en beschrijf die wijziging dan niet nog eens in je tekst.',
  inputSchema:{type:'object',properties:{titel:{type:'string'},soort:{type:'string',description:'taak, delegated (de gebruiker geeft het aan iemand), waiting (de gebruiker wacht op iemand) of idee'},wie:{type:'string'},gepland:{type:'string',description:'YYYY-MM-DD'},deadline:{type:'string',description:'YYYY-MM-DD'},prio:{type:'number',description:'1 (hoogst) tot 4'},notitie:{type:'string',description:'tekst die onder de bestaande notitie komt'},subtaken:{type:'array',items:{type:'string'}}}},
  execute:async x=>{const v={};if(x.titel)v.titel=String(x.titel).slice(0,200);if(['taak','delegated','waiting','idee'].includes(x.soort))v.soort=x.soort;if(x.wie)v.wie=String(x.wie).slice(0,80);if(DRE.test(x.gepland||''))v.gepland=x.gepland;if(DRE.test(x.deadline||''))v.deadline=x.deadline;if([1,2,3,4].includes(Number(x.prio)))v.prio=Number(x.prio);if(x.notitie)v.notitie=String(x.notitie).slice(0,4000);if(Array.isArray(x.subtaken)&&x.subtaken.length)v.subtaken=x.subtaken.map(String).filter(Boolean).slice(0,12);
    if(!Object.keys(v).length)return 'Geen wijziging gevonden.';await patch('items',id,{claudeProp:{...v,at:Date.now()}});return 'Voorstel staat klaar. De gebruiker keurt het goed.'}}}
const kindOf=i=>i.kind==='uitgezet'?(i.wait==='waiting'?'waiting':'delegated'):i.kind;
function propBox(i){const v=i.claudeProp;if(!v)return '';const r=[],ch=(l,a,b)=>r.push(`<li><span class="mut">${l}:</span> ${a?`<s class="mut">${esc(a)}</s> → `:''}<b>${esc(b)}</b></li>`);
  if(v.titel&&v.titel!==i.title)ch('Titel',i.title,v.titel);
  if(v.soort&&v.soort!==kindOf(i))ch('Soort',KSEL[kindOf(i)]||kindOf(i),KSEL[v.soort]||v.soort);
  if(v.wie&&v.wie!==i.person)ch('Bij',i.person,v.wie);
  {const cur=i.day===TODAY()?TODAY():i.plan;if(v.gepland&&v.gepland!==cur)ch('Datum',cur?dLabel(cur):'',dLabel(v.gepland))}
  if(v.deadline&&v.deadline!==i.due)ch('Deadline',i.due?fmtD(i.due):'',fmtD(v.deadline));
  if(v.prio&&v.prio!==(i.pri||4))ch('Prio','P'+(i.pri||4),'P'+v.prio);
  if(v.notitie)r.push(`<li><span class="mut">Notitie erbij:</span> ${esc(v.notitie.slice(0,240))}${v.notitie.length>240?'…':''}</li>`);
  if(v.subtaken)r.push(`<li><span class="mut">Subtaken erbij:</span><ol style="margin:2px 0 0;padding-left:20px">${v.subtaken.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></li>`);
  return `<div class="vs cprop"><b>✦ Voorstel om de taak aan te passen</b>${r.length?`<ul style="margin:6px 0 0;padding-left:18px;font-size:14px">${r.join('')}</ul>`:'<p class="mut" style="margin:4px 0 0">Geen verschil met hoe de taak nu is.</p>'}<div class="ctl" style="margin-top:8px"><button class="pri" data-a="propApply" data-id="${esc(i.id)}">Neem over</button><button data-a="propDrop" data-id="${esc(i.id)}">Laat maar</button></div></div>`}
async function aiItem(id,k,custom){
  const i=item(id);if(!i||!AI||S.busy[id])return;const p=proj(i.project);
  const base=RULES()+'\n'+ctxProj(p)+'\nHet item:\n'+JSON.stringify(brief(i),null,1);
  S.busy[id]=true;S.stream[id]='';render();
  const onText=({text})=>{S.stream[id]=text;const el=document.getElementById('aiout-'+id);if(el)el.innerHTML=mdOut(text)};
  try{
    if(k==='split'){const has=kidsOf(i).length;const r=await AI.json(base+'\n\n'+(has?'Er zijn al subtaken (zie hierboven). Stel alleen de stappen voor die nog ontbreken om de taak echt af te krijgen, geen dubbele.':'Stel de subtaken voor waarmee deze taak echt af komt.')+' Elke subtaak is in één keer te doen (maximaal ongeveer een uur), begint met een werkwoord en is concreet genoeg om meteen te starten. De laatste subtaak is het moment waarop de taak af is. Geef 3 tot 7 stappen in logische volgorde.'+(custom?'\nInput van de gebruiker: '+custom:'')+'\nAntwoord alleen met JSON: {"subtaken":["..."]}',{cache:false});S.sgOff[id]=[];
      S.sugg[id]=(r&&Array.isArray(r.subtaken)?r.subtaken:[]).map(String).slice(0,10)}
    else{const q={next:['Volgende stap','Wat is de eerstvolgende concrete fysieke actie voor deze taak? Antwoord in één zin, daarna maximaal twee zinnen waarom.'],
        prep:['Voorbereiding','Bereid deze taak zo ver mogelijk voor op niveau 1: maak het concept, de analyse, de agenda of de checklist die de gebruiker nodig heeft om het af te ronden. Ontbreekt informatie, zet dan bovenaan wat je hebt aangenomen of wat de gebruiker moet aanvullen.'],
        brief:['Delegatiebriefing','Schrijf een delegatiebriefing voor een collega: context, wat er moet gebeuren, een heldere Definition of Done als afvinkbare lijst, deadline als die bekend is, en waar je het resultaat terug wilt hebben. Kort en zonder jargon.'],
        ask:['Antwoord',custom||'']}[k];
      const r=await AI(base+'\n\nOpdracht van de gebruiker: '+q[1]+'\n\nWil je de taak zelf aanpassen (titel, soort, wie, datum, deadline, prio, notitie of subtaken), roep dan stel_wijziging_voor aan. De gebruiker neemt het met één knop over.',{onText,cache:false,modelTier:k==='next'?'quick':'default',tools:[wijzigTool(id)]});
      await patch('items',id,{claudeOut:r.text,claudeKind:q[0],claudeAt:Date.now(),reviewed:false})}
  }catch(e){say(e&&e.code==='not_granted'?'Claude heeft nog geen toestemming. Probeer opnieuw en sta het toe.':'Claude kon het niet doen ('+(e&&e.code||'fout')+').')}
  finally{S.busy[id]=false;S.stream[id]='';render()}
}
async function bump(n){const st=stats(),d={...(st.days||{})};d[TODAY()]=Math.max(0,(d[TODAY()]||0)+n);await save('meta',{...st,id:'stats',days:d},true)}
const A={
  done:(id,b)=>{const i=item(id);if(!i)return;
    if(i.repeat){const nx=nextDate(i.repeat,i.plan||TODAY());if(!nx){say('Herhaling "'+i.repeat+'" niet herkend. Pas hem aan in het paneel.');openItem(id);return}
      const prev={...i};patch('items',id,{plan:nx,day:null,prio:null,lastDone:Date.now(),doneCount:(i.doneCount||0)+1});kidsOf(i).forEach(k=>{if(!isOpen(k))patch('items',k.id,{status:'open',doneAt:null})});bump(1);sayUndo('Afgevinkt. Volgende keer: '+fmtD(nx)+'.',prev,true);return}
    const os=openSubs(i),ds=kidsOf(i).length-os.length;
    if(os.length&&!(b&&b.dataset.force)){doneAsk(i,os,ds);return}
    const prev={...i};if(S.sel===id)S.sel=i.parent&&item(i.parent)?i.parent:null;patch('items',id,{status:'klaar',doneAt:Date.now()});const closeK=x=>kidsOf(x).forEach(k=>{if(isOpen(k)){patch('items',k.id,{status:'klaar',doneAt:Date.now()});closeK(k)}});if(b&&b.dataset.force)closeK(i);bump(1);sayUndo('Afgerond: '+i.title,prev,true)},
  doneShow:id=>{S.doneAll=id;render()},
  reopen:id=>{const i=item(id);if(!i)return;const prev={...i};patch('items',id,{status:'open',doneAt:null});if(i.doneAt&&ymd(new Date(i.doneAt))===TODAY())bump(-1);toast('Heropend: '+i.title)},
  bulkClear:()=>{MS.clear();render()},
  bulkDate:(id,b)=>{const d=new Date();d.setDate(d.getDate()+ +b.dataset.k);const v=b.dataset.k==='7'?(()=>{const x=new Date();x.setDate(x.getDate()+((8-x.getDay())%7||7));return ymd(x)})():ymd(d);const ids=[...MS];ids.forEach(id=>{const i=item(id);if(!i)return;const p={plan:v};if(v===TODAY()&&(i.kind==='taak'||i.kind==='uitgezet'))p.day=TODAY();else if(i.day)p.day=null;patch('items',id,p)});toast(ids.length+' taken op '+dLabel(v).toLowerCase()+'.');MS.clear();render()},
  bulkPick:(id,b)=>{const ids=[...MS];if(!ids.length)return;DP.id=ids[0];DP.multi=ids;DP.k='plan';DP.m=null;dpDraw(b)},
  bulkPri:(id,b)=>{const ids=[...MS];ids.forEach(id=>patch('items',id,{pri:+b.dataset.k}));toast(ids.length+' taken op P'+b.dataset.k+'.');MS.clear();render()},
  bulkNext:()=>{const ids=[...MS];ids.forEach(id=>patch('items',id,{next:true}));toast(ids.length+' taken op @next.');MS.clear();render()},
  bulkDone:()=>{const ids=[...MS].filter(id=>item(id)&&isOpen(item(id)));const prev=ids.map(id=>({...item(id)}));const now=Date.now();ids.forEach(id=>patch('items',id,{status:'klaar',doneAt:now}));MS.clear();sayUndo(ids.length+(ids.length===1?' taak':' taken')+' afgerond.',prev,true);bump(ids.length);render()},
  toClaude:(id,b)=>toClaude(b.dataset.k,id),
  copyRef:async(id,b)=>{const ok=await copyText(ctxText(b.dataset.k,id));say(ok?'Gekopieerd. Ga naar Claude, druk Ctrl+N voor een nieuwe chat en plak met Ctrl+V. Tip: stel bij Instellingen een standaard Claude Project in, dan opent deze knop dat Project.':'Kopiëren lukte niet in deze weergave.')},
  nClaude:()=>{S.nClaude=!S.nClaude;render()},
  nTagDel:(id,b)=>{const n=note(NB.id);if(n)patch('notes',n.id,{tags:(n.tags||[]).filter(x=>x!==b.dataset.k)})},
  nToc:(id,b)=>{const h=[...document.querySelectorAll('#ned h2,#ned h3,#ned h4')][+b.dataset.k];if(!h)return;const m=h.closest('.mdl'),sc=m||document.scrollingElement,hd=h.closest('.npg').querySelector('.ntop');const y=h.getBoundingClientRect().top-(hd?hd.getBoundingClientRect().bottom:0)-14;sc.scrollTo({top:sc.scrollTop+y});h.classList.add('nflash');setTimeout(()=>h.classList.remove('nflash'),1200)},
  dpOpen:(id,b)=>{if(DP.id===id&&DP.k===b.dataset.k){dpClose();return}DP.id=id;DP.k=b.dataset.k;DP.m=null;dpDraw(b)},
  setPerson:(id,b)=>patch('items',id,{person:b.dataset.k}),
  rvStep:(id,b)=>{const k=+b.dataset.k,r=curReview();S.rvStep=k;const p={step:k};if(b.dataset.p)p.passed=[...new Set([...(r.passed||[]),+b.dataset.p])];rvSave(p);render();scrollTo(0,0)},
  oprApply:(id,b)=>oprOne(+b.dataset.k),
  oprAll:()=>{if(!S.busy.oprAll)oprAllApply()},
  krOpen:id=>{S.kradd=S.kradd===id?null:id;render();setTimeout(()=>{const el=document.getElementById('kr-'+id);if(el)el.focus()},30)},
  totaak:id=>{const i=item(id);if(!i)return;const prev={...i};patch('items',id,{kind:'taak'});sayUndo('Naar taken: '+i.title,prev,false)},
  toidee:id=>{const i=item(id);if(!i)return;const prev={...i};patch('items',id,{kind:'idee',plan:null,day:null,prio:null,avond:null,next:null});sayUndo('Naar ideeën en later: '+i.title,prev,false)},
  oprOpen:id=>{if(item(id))openItem(id)},
  oprEdit:(id,b)=>{const k=+b.dataset.k;S.oprE=S.oprE||{};if(S.oprE[k]){delete S.oprE[k];render()}else oprEditAI(k)},
  oprSkip:(id,b)=>{const k=+b.dataset.k,r=curReview();if(S.oprE)delete S.oprE[k];rvSave({opr:{...(r.opr||{}),[k]:{st:'nee',at:Date.now()}}})},
  oprDone:(id,b)=>{const k=+b.dataset.k,r=curReview();rvSave({opr:{...(r.opr||{}),[k]:{st:'ja',at:Date.now()}}})},
  oprReset:(id,b)=>{const k=+b.dataset.k,r=curReview(),o={...(r.opr||{})};delete o[k];rvSave({opr:o})},
  checkin:(id,b)=>{const n=b.dataset.p,T0=TODAY();const its=uit().filter(i=>(i.person||'')===n&&i.day!==T0);its.forEach(i=>patch('items',i.id,{day:T0,plan:onDay(i)}));say(its.length+' check-ins voor '+n+' staan op vandaag.')},
  lblIdee:id=>{const i=item(id);if(!i)return;if(i.kind==='idee')patch('items',id,{kind:'taak'});else{patch('items',id,{kind:'idee',wait:null,plan:null,day:null,prio:null,avond:null,next:null,voorstel:null})}},
  lblTaak:id=>{const i=item(id);if(i)patch('items',id,{kind:'taak',wait:null,voorstel:null})},
  lblRoutine:(id,b)=>{const i=item(id);if(i)patch('items',id,{kind:i.kind==='routine'?'taak':'routine'})},
  lblNext:id=>{const i=item(id);if(i)patch('items',id,{next:!i.next})},
  lblWait:(id,b)=>{const i=item(id);if(!i)return;const k=b.dataset.k;if(i.kind==='uitgezet'&&(i.wait||'delegated')===k)patch('items',id,{kind:'taak',wait:null});else patch('items',id,{kind:'uitgezet',wait:k})},
  doneAskClose:()=>doneAskClose(),
  doneAll:id=>{doneAskClose();A.done(id,{dataset:{force:1}})},
  splitRest:id=>{doneAskClose();const i=item(id);if(!i)return;$('#msg').textContent='';splitOff(id,{klaar:i.title,titel:vervolgTitle(i.title),subtaken:openSubs(i).map(x=>x.t)})},
  halfOpen:id=>{doneAskClose();$('#msg').textContent='';S.half[id]=true;openItem(id)},
  half:id=>{S.half[id]=!S.half[id];delete S.halfProp[id];render()},
  halfClose:id=>{S.half[id]=false;render()},
  halfDrop:id=>{delete S.halfProp[id];render()},
  halfApply:id=>{const h=S.halfProp[id];if(h)splitOff(id,h)},
  sentClose:id=>{delete S.sent[id];render()},
  outToSub:id=>{const i=item(id);if(!i||!i.claudeOut)return;const t=String(i.claudeOut).split('\n').map(x=>x.trim()).find(Boolean).replace(/^[-*\d.\s]+/,'').slice(0,160);addSubs(i,[t]);patch('items',id,{reviewed:true,agent:null})},
  subarea:pid=>{const p=proj(pid);if(!p)return;newProj={id:'__new',name:'',para:'area',type:p.type||'klant',parent:pid,level:p.level||1};S.sel='p:__new';render()},
  undo:async()=>{const u=undoBuf;if(!u)return;undoBuf=null;for(const p of u.prev)await save(u.col||'items',p,true);if(u.bumped)bump(-u.bumped);toast(u.prev.length>1?u.prev.length+' taken teruggezet.':'Teruggezet.')},
  back:id=>{const i=item(id);if(!i)return;const prev={...i};patch('items',id,{status:'klaar',doneAt:Date.now()});bump(1);sayUndo('Ontvangen: '+i.title,prev,true)},
  weg:id=>{const i=item(id);if(!i)return;const prev={...i};if(S.sel===id)S.sel=null;patch('items',id,{status:'weg'});sayUndo('Weggegooid: '+i.title,prev,false)},
  today:id=>{const i=item(id);if(!i)return;if(isEigen(i)){if(eigenToday().length>=MAXE){say('Na werktijd zit vol: maximaal '+MAXE+'.');return}}else if(werkToday().length>=MAX){say('Vandaag zit vol: maximaal '+MAX+'. Haal er eerst één af.');return}patch('items',id,{day:TODAY(),plan:onDay(i),kind:i.kind==='inbox'?'taak':i.kind})},
  untoday:id=>{const i=item(id);if(i&&i.plan===TODAY()){patch('items',id,{avond:null});resched(id,1);return}patch('items',id,{day:null,prio:null,avond:null})},
  avond:async id=>{const cur=avondItem();if(cur&&cur.id!==id)await patch('items',cur.id,{avond:null});const it=item(id);patch('items',id,{avond:TODAY(),day:TODAY(),plan:it?onDay(it):null})},
  prio:async id=>{const cur=prioItem();if(cur&&cur.id!==id)await patch('items',cur.id,{prio:null});const it=item(id);patch('items',id,{prio:TODAY(),day:TODAY(),plan:it?onDay(it):null})},
  morgen:id=>resched(id,1),nxt:id=>{patch('items',id,{next:true});say('Op @next gezet.')},
  fold:id=>{FOLD.has(id)?FOLD.delete(id):FOLD.add(id);try{localStorage.setItem('mos-fold',JSON.stringify([...FOLD]))}catch(e){}render()},
  addIn:id=>{location.hash='#p-'+id;setTimeout(()=>capOpen(),60)},volgweek:id=>resched(id,'week'),
  later:id=>{const i=item(id);if(!i)return;const prev={...i};patch('items',id,{plan:null,day:null,prio:null});sayUndo('Zonder datum gezet.',prev,false)},
  sub:(id,b)=>{const i=item(id);if(!i)return;const s=(i.sub||[]).map(x=>({...x}));const k=Number(b.dataset.i);if(s[k])s[k].done=!s[k].done;patch('items',id,{sub:s})},
  subdel:(id,b)=>{const i=item(id);if(!i)return;const s=(i.sub||[]).filter((x,k)=>k!==Number(b.dataset.i));patch('items',id,{sub:s})},
  toKind:async(id,b)=>{const i=item(id);if(!i)return;const k=b.dataset.k,p=proj(i.project);await apply(i,{kind:k,project:i.project,person:i.person,level:i.level,goal:i.goal,plan:i.plan,due:i.due});
    sayChoice(p?'Staat nu bij '+pname(p)+'.':'Staat nu in de Inbox onder Nog zonder project.',[['Open','openit',id]])},
  akkoord:async id=>{const i=item(id);if(!i||!i.voorstel)return;const p=proj(i.voorstel.project);await apply(i,i.voorstel);
    if(i.voorstel.kind!=='weg')sayChoice(p?'Staat nu bij '+pname(p)+'.':'Staat nu in de Inbox onder Nog zonder project.',[['Open','openit',id]])},
  akkoordAll:async()=>{for(const i of inbox().filter(x=>x.voorstel))await apply(i,i.voorstel);say('Alle voorstellen verwerkt.')},
  akkoordP:async pid=>{for(const i of inbox().filter(x=>x.voorstel&&x.voorstel.project===pid))await apply(i,i.voorstel);say('Voorstellen verwerkt.')},
  agNav:(id,b)=>{const k=+b.dataset.k,m=agModeNow(),n=m==='3'?3:m==='1'?1:7;S.agFrom=k?addD(S.agFrom||TODAY(),k*n):null;render()},
  agPlan:(id,b)=>{S.agPlan=!b.classList.contains('on');try{localStorage.setItem('mos-agplan',S.agPlan?'1':'0')}catch(e){}render()},
  agMode:(id,b)=>{S.agMode=b.dataset.k;try{localStorage.setItem('mos-agmode',S.agMode)}catch(e){}render()},
  agMore:(id,b)=>{S.agMore=S.agMore===b.dataset.k?null:b.dataset.k;render()},
  kView:(id,b)=>{S.kView=b.dataset.k;try{localStorage.setItem('mos-kview',S.kView)}catch(e){}render()},
  nuView:(id,b)=>{S.nuView=b.dataset.k;try{localStorage.setItem('mos-nuview',S.nuView)}catch(e){}render()},
  vakWis:()=>{save('meta',{...setting(),vakantie:null});say('Vakantie gewist.')},
  openit:id=>openItem(id),tlDay:(id,b)=>{S.tlDay=b.dataset.k==='1'?tomorrow():null;render()},
  lateAll:(id,b)=>{S.lateAll=S.lateAll===b.dataset.k?null:b.dataset.k;render()},
  herplan:(id,b)=>{const L=overTijd().filter(i=>b.dataset.k==='latee'?isEigen(i):b.dataset.k==='latew'?!isEigen(i):true).map(i=>i.id);if(!L.length)return;DP.id=L[0];DP.multi=L;DP.k='plan';DP.m=null;dpDraw(b)},close:()=>{dpClose();if(S.sel){S.sel=null}else if(S.peek){closePeek()}render()},
  pedit:id=>{S.sel='p:'+id;render()},
  search:()=>{openSearch()},
  capOpen:()=>{capOpen()},
  noteEd:(id,b,e)=>{S.noteEd=id;render();const t=document.getElementById('d-note');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);t.style.height='auto';t.style.height=t.scrollHeight+'px'}},
  projPop:(id,b)=>{if(PP.id===id){ppClose();return}ppOpen(id,b)},
  srchClose:()=>{S.search=null;render()},
  srArch:()=>{S.srArch=!S.srArch;render();const s=document.getElementById('srch');if(s)s.focus()},
  newproj:()=>{newProj={id:'__new',name:'',para:'project',type:'klant',level:1};S.sel='p:__new';S.menu=false;render()},
  pcreate:()=>{const p=newProj;if(!p||!p.name){say('Geef het project eerst een naam.');return}const id=uid();save('projects',{...p,id,status:'open',createdAt:Date.now(),url:safeUrl(p.url)||null});newProj=null;S.sel=null;location.hash='#p-'+id},
  parchive:id=>{const p=proj(id);if(!p)return;const prev={...p};S.sel=null;patch('projects',id,{status:'klaar',closedAt:Date.now()});location.hash='#nu';sayUndo((p.para==='project'?'Project afgerond':'Area gearchiveerd')+'. Je vindt '+(p.para==='project'?'het':'hem')+' terug in Archief.',prev,false,'projects')},
  preopen:id=>{const p=proj(id);if(!p)return;S.sel=null;patch('projects',id,{status:'open',closedAt:null,reopenedAt:Date.now()});say(p.name+' is weer actief.')},
  gdone:id=>{const g=S.goals.find(x=>x.id===id);if(!g)return;const prev={...g};patch('goals',id,{status:'klaar',doneAt:Date.now()});sayUndo('Doel afgerond: '+g.title,prev,false,'goals')},
  dsSkip:async id=>{const ds=dagstart();if(!ds)return;await save('meta',{...ds,skip:[...(ds.skip||[]),id]},false,true);render()},
  dsApply:async()=>{const ds=dagstart();if(!ds)return;let n=werkToday().length,ne=eigenToday().length,skip=0;
    for(const id of [...(ds.vandaag||[]),...(ds.elevation?[ds.elevation.id]:[]),...(ds.avondprio?[ds.avondprio.id]:[]),...(ds.avond||[])]){const i=item(id);if((ds.skip||[]).includes(id)||!i||!isOpen(i)||isTodayI(i)||i.kind==='routine')continue;
      if(isEigen(i)){if(ne>=MAXE){skip++;continue}ne++}else{if(n>=MAX){skip++;continue}n++}await patch('items',id,{day:TODAY(),plan:onDay(i)})}
    const ai=ds.avondprio&&item(ds.avondprio.id);if(ai&&isOpen(ai)&&isEigen(ai)&&!avondItem()&&isTodayI(ai))await A.avond(ai.id);
    const pi=ds.prio&&item(ds.prio.id);if(pi&&!(ds.skip||[]).includes(pi.id)&&isOpen(pi)&&!prioItem()&&(isTodayI(pi)||n<MAX))await A.prio(pi.id);
    await save('meta',{...ds,applied:Date.now()});say(skip?'Dagstart overgenomen. '+skip+' taken pasten niet binnen het maximum.':'Dagstart overgenomen.')},
  zoomClose:()=>{const z=$('#zoom');z.hidden=true;z.innerHTML=''},
  nPeek:id=>peekNote(id),
  nCk:(id,b)=>toggleCk(+b.dataset.ln),
  nFmt:(id,b)=>fmt(b.dataset.k),
  nCreateLink:async(id,b)=>{const t=b.dataset.k;const nid=await newNote({title:t,project:(note(NB.id)||{}).project});NB.body=NB.body.split('[['+t+']]').join(`[[n:${nid}|${t}]]`);NB.dirty=true;await noteSave();peekNote(nid)},
  nForGoal:async id=>{const g=S.goals.find(x=>x.id===id);if(!g)return;const nid=await newNote({title:g.title,para:'area',tags:['doelen'],goal:g.id,body:''});peekNote(nid)},
  nForTask:async id=>{const i=item(id);if(!i)return;const nid=await newNote({title:i.title,project:i.project,body:`Over [[t:${i.id}|${i.title}]]\n\n`,fromItem:i.id});peekNote(nid)},
  ptab:(id,b)=>{S.ptab[id]=b.dataset.k;render()},
  nNew:async()=>{const id=await newNote({});location.hash='#n-'+id;focusNewTitle(id)},
  nNewP:async pid=>{const id=await newNote({project:pid});location.hash='#n-'+id;focusNewTitle(id)},
  nFilter:(id,b)=>{S.nfilter=b.dataset.k;S.nmore=60;render()},
  nTag:(id,b)=>{S.nq=b.dataset.k;render()},
  nMore:()=>{S.nmore=(S.nmore||60)+60;render()},
  nMode:(id,b)=>{if(NB.mode==='edit'&&b.dataset.k==='lees'&&NB.dirty)noteSave();NB.mode=b.dataset.k;render();if(NB.mode==='edit')setTimeout(()=>{const t=document.getElementById('nbody');if(t)t.focus()},0)},
  nTakeTheirs:()=>{if(!NB.conflict)return;NB.body=NB.conflict.body;NB.loadedAt=NB.conflict.at;NB.conflict=null;NB.dirty=false;render()},
  nKeepMine:()=>{NB.conflict=null;noteSave(true)},
  nAI:(id,b)=>noteAI(id,b.dataset.k),
  nAiToBody:id=>{const n=note(id);if(!n||!n.aiOut||NB.id!==id)return;NB.body=(NB.body?NB.body.replace(/\s*$/,'')+'\n\n':'')+'## '+(n.aiKind||'Claude')+'\n\n'+n.aiOut;NB.dirty=true;noteSave();patch('notes',id,{aiOut:null,aiKind:null},true)},
  nAiClear:id=>patch('notes',id,{aiOut:null,aiKind:null},true),
  nDel:id=>{S.delAsk=id;render()},
  nDelNo:()=>{S.delAsk=null;render()},
  nDelYes:async id=>{const n=note(id);if(!n||!db)return;S.delAsk=null;if(NB.id===id){NB.dirty=false;clearTimeout(nbTimer)}
    if(S.peek===id)closePeek();else if(NB.id===id){if(NB.unsub){try{NB.unsub()}catch(e){}}NB.id=null;NB.unsub=null}
    S.notes=S.notes.filter(x=>x.id!==id);if(location.hash==='#n-'+id)location.hash='#notities';render();
    try{const vw=S.meta.find(m=>m.id==='verwijderd')||{id:'verwijderd',notes:[]};if(!(vw.notes||[]).includes(id))await save('meta',{...vw,notes:[...(vw.notes||[]),id]},false,true);
      await db.collection('notes').doc(id).delete();await db.collection('notebody').doc(id).delete();say('Notitie verwijderd.')}catch(e){say('Verwijderen mislukt: '+(e&&e.message||'onbekend'))}},
  rvAll:()=>{S.nfilter='weekly';S.nq='';S.nmore=60;location.hash='#notities'},
  rTag:(id,b)=>{S.rtag=b.dataset.k||null;S.nmore=60;window.scrollTo(0,0);render()},
  gEdit:id=>{S.gedit=S.gedit===id?null:id;render()},
  gOpen:id=>{if(!S.goals.find(g=>g.id===id))return;S.gedit=null;S.sel='g:'+id;render()},
  gNew:(id,b)=>{const h=b.dataset.k||'kwartaal',T=TODAY(),q=qOf(T),dl=h==='jaar'?T.slice(0,4)+'-12-31':h==='kwartaal'?q.end:null,gid=uid();save('goals',{id:gid,title:h==='jaar'?'Nieuw jaardoel':'Nieuw kwartaaldoel',horizon:h,status:'open',deadline:dl,source:'handmatig',createdAt:Date.now()});S.sel='g:'+gid;S.gedit=gid;render()},
  revGo:(id,b)=>{S.sel=null;S.gedit=null;if(location.hash==='#'+b.dataset.k)render();else location.hash=b.dataset.k},
  jrStep:(id,b)=>{S.jrStep=+b.dataset.k;jrSave({step:S.jrStep});window.scrollTo(0,0)},
  jrKeep:(id,b)=>{const {d}=jrCur(),v=b.dataset.k,g=S.goals.find(x=>x.id===id);if(!g)return;const nw={...(d.nw||{})},goals={...(nw.goals||{})};
    if(v==='door'&&!goals[id]){const t={};for(const p of JR_NEW){const x=getPath(g.tpl,p);if(String(x||'').trim())t[p]=x}goals[id]={title:g.title,from:g.id,parent:g.parent||null,ord:jrNewList(nw).length+1,tpl:t,kpi:g.kpi||''}}
    if(v==='stop')delete goals[id];jrSave({keep:{...(d.keep||{}),[id]:v},nw:{...nw,goals}})},
  jrAdd:()=>{const {d}=jrCur(),nw={...(d.nw||{})},k='n'+uid();jrSave({nw:{...nw,goals:{...(nw.goals||{}),[k]:{title:'',ord:jrNewList(nw).length+1,tpl:{}}}}});S.jrStep=6;setTimeout(()=>{const e=document.getElementById('jq-'+k+'-title');if(e)e.focus()},60)},
  jrDel:(id,b)=>{const {d}=jrCur(),nw={...(d.nw||{})},goals={...(nw.goals||{})};delete goals[b.dataset.k];jrSave({nw:{...nw,goals}})},
  jrDone:async()=>{const {y,d}=jrCur(),G=jrGoals(y),nw=d.nw||{},NG=jrNewList(nw),ny=y+1,now=Date.now();if(!NG.length||NG.some(g=>!String(g.title||'').trim())){say('Geef elk jaardoel eerst een titel (stap 6).');return}
    const ids={...(d.newGoals||{})};for(const g of NG)if(!ids[g.k])ids[g.k]=g.from?g.from+'-'+ny:'jaar-'+ny+'-'+uid();
    const closing=new Set(G.filter(g=>g.status!=='klaar').map(g=>g.id)),mapId=p=>!p?null:ids[p]?ids[p]:(closing.has(p)?null:p);
    for(const [n,g] of NG.entries()){const m=String(g.kpi||'').match(/(\d+(?:[.,]\d+)?)/),tg=m?num(m[1]):null,old=S.goals.find(x=>x.id===ids[g.k]);
      await save('goals',{...(old||{}),id:ids[g.k],title:String(g.title).trim(),horizon:'jaar',status:'open',deadline:ny+'-12-31',parent:mapId(g.parent),kpi:String(g.kpi||'').trim()||null,kpiNow:old?old.kpiNow:(tg!=null?0:null),kpiTarget:tg,tpl:g.tpl||{},from:g.from||null,ord:n+1,source:'jaarreview',createdAt:old?old.createdAt:now+n},false,true)}
    for(const g of G.filter(g=>g.status!=='klaar'))await patch('goals',g.id,{status:'klaar',doneAt:now,closedBy:'jaar-'+y});
    for(const g of S.goals.filter(g=>g.status!=='klaar'&&g.horizon!=='jaar'&&closing.has(g.parent)&&String(g.deadline||'9999')>y+'-12-31')){const np=mapId(g.parent);await patch('goals',g.id,{parent:np});const pg=np&&S.goals.find(x=>x.id===np);if(pg&&g.horizon==='kwartaal'&&g.deadline){const k='kw.Q'+qOf(g.deadline).q;if(!String(getPath(pg.tpl,k)||'').trim())await patch('goals',pg.id,{tpl:setPath(pg,'tpl.'+k,g.title).tpl})}}
    const nid='jv-'+y,body=jrMd(y,d,G);await save('notes',{...(note(nid)||{}),id:nid,title:'Yearly review '+y,para:'weekly',project:null,tags:['weekly reviews'],assets:[],snippet:plainOf(body).slice(0,300),source:'cc',status:'open',rvDate:y+'-12-31',createdAt:now,updatedAt:now});await db.collection('notebody').doc(nid).set({id:nid,body,updatedAt:now});
    await save('meta',{...d,status:'klaar',doneAt:now,newGoals:ids,step:7});say('Jaarreview afgerond. Je jaardoelen voor '+ny+' staan klaar.')},
  kwStep:(id,b)=>{S.kwStep=+b.dataset.k;kwSave({step:S.kwStep});window.scrollTo(0,0)},
  kwDone:async()=>{const {x,d}=kwCur(),G=kwGoals(x),nw=d.nw||{},nx=qNext(x),now=Date.now();if(!nw.title){say('Geef je nieuwe doel eerst een titel (stap 5).');return}
    for(const g of G.filter(g=>g.status!=='klaar'))await patch('goals',g.id,{status:'klaar',doneAt:now,closedBy:'kwartaal-'+x.id});
    const gid=d.newGoal&&S.goals.find(g=>g.id===d.newGoal)?d.newGoal:uid(),kp=parseKpis(nw.kpis);
    await save('goals',{...(S.goals.find(g=>g.id===gid)||{}),id:gid,title:nw.title,horizon:'kwartaal',status:'open',deadline:nx.end,parent:nw.parent||null,kpis:kp.length?kp:null,kpi:kp.map(k=>k.t).join('\n')||null,kpiNow:kp[0]?0:null,kpiTarget:kp[0]?kp[0].target:null,tpl:(()=>{const t={...(nw.tpl||{})},jv=jrVisie();if(jv&&jv.y===nx.y&&!Object.values(t.visie||{}).some(x=>String(x||'').trim()))t.visie={...jv.v};return t})(),source:'kwartaalreview',createdAt:now});
    {const pg=nw.parent&&S.goals.find(g=>g.id===nw.parent);if(pg&&pg.horizon==='jaar'&&String(pg.deadline||nx.y).slice(0,4)===String(nx.y)&&!String(getPath(pg.tpl,'kw.Q'+nx.q)||'').trim())await patch('goals',pg.id,{tpl:setPath(pg,'tpl.kw.Q'+nx.q,nw.title).tpl});}
    const ms=String(nw.ms||'').split('\n').map(t=>t.replace(/^[\s•*-]+/,'').trim()).filter(Boolean);if(!d.newGoal)for(const [k,t] of ms.entries())await save('items',{id:gid+'-kr'+uid(),title:t.slice(0,200),kind:'taak',status:'open',goal:gid,kr:true,ord:k+1,source:'kwartaalreview',createdAt:now+k},false,true);
    const nid='kv-'+x.id,body=kwMd(x,d,G);await save('notes',{...(note(nid)||{}),id:nid,title:'Quarterly review '+x.label,para:'weekly',project:null,tags:['weekly reviews'],assets:[],snippet:plainOf(body).slice(0,300),source:'cc',status:'open',rvDate:x.end,createdAt:now,updatedAt:now});await db.collection('notebody').doc(nid).set({id:nid,body,updatedAt:now});
    await save('meta',{...d,status:'klaar',doneAt:now,newGoal:gid,step:8});say('Kwartaalreview afgerond. Je doel voor '+nx.label+' staat klaar.')},
  dqUse:(id,b)=>{dqSave(b.dataset.k,b.dataset.v||'')},
  dagOpen:()=>dagOpen(),
  habit:(id,b)=>{const day=S.habDay||TODAY(),d=dagDoc(day);dagSave({habits:{...(d.habits||{}),[id]:!(d.habits||{})[id]}},day)},
  habDot:(id,b)=>{const day=b.dataset.d;if(!day)return;const d=dagDoc(day);dagSave({habits:{...(d.habits||{}),[id]:!(d.habits||{})[id]}},day)},
  habYday:()=>{if(S.habDay)S.habDay=null;else{const d=new Date();d.setDate(d.getDate()-1);S.habDay=ymd(d)}render()},
  habEdit:()=>{S.habEdit=!S.habEdit;render()},
  habDel:id=>{const h=habits();save('meta',{...h,list:(h.list||[]).filter(x=>x.id!==id)})},
  impRun:()=>runImport(),
  nArchive:id=>{patch('notes',id,{para:'archief'});say('Naar het archief. Je vindt hem bij Notities onder Archief.')},
  nUnarchive:id=>{const n=note(id);patch('notes',id,{para:n.project?'project':'inbox'})},
  nOpenCap:id=>{location.hash='#n-'+id},
  rvEnergy:(id,b)=>rvSave({energie:+b.dataset.v}),
  rvAI:(id,b)=>rvAI(b.dataset.k),
  rvReopen:()=>rvSave({status:'open',doneAt:null}),
  rvDone:async()=>{const r=curReview(),w=prepDoc();const fs=rvFocus(r,w).filter(f=>f.title&&f.title.trim()).slice(0,3);
    if(fs.length){for(const g of S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar'))await patch('goals',g.id,{status:'klaar',closedBy:r.id});
      for(const f of fs)await save('goals',{id:uid(),title:f.title.trim(),horizon:'week',parent:f.parent||null,project:f.project||null,context:f.context||'werk',status:'open',createdAt:Date.now()})}
    await rvSave({status:'klaar',doneAt:Date.now(),focus:fs});try{await rvNote(curReview())}catch(e){}if(w&&!w.applied)await save('meta',{...w,applied:Date.now()});say('Weekly review afgerond.'+(fs.length?' '+fs.length+' focuspunten staan bij Doelen.':''))},
  wkApply:async()=>{const w=weekly();if(!w)return;for(const g of S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar'))await patch('goals',g.id,{status:'klaar',closedBy:w.id});
    for(const f of rvFocus({},w).filter(f=>f.title))await save('goals',{id:uid(),title:f.title,horizon:'week',parent:f.parent||null,project:f.project||null,context:f.context||'werk',status:'open',createdAt:Date.now()});await save('meta',{...w,applied:Date.now()});say('Weekfocus overgenomen.')},
  wkDone:async()=>{const w=weekly();if(w){await save('meta',{...w,applied:Date.now()});say('Weekly review afgerond.')}},
  copy:(id,b)=>{const n=b.dataset.p;const txt='Check-in met '+n+':\n'+uit().filter(i=>(i.person||'Zonder naam')===n).map(i=>'- '+i.title+' ('+age(i.createdAt)+' dagen)').join('\n');
    try{navigator.clipboard.writeText(txt).then(()=>say('Check-in lijst gekopieerd.'),()=>say('Kopiëren lukte niet.'))}catch(e){say('Kopiëren lukte niet.')}},
  copyout:id=>{const i=item(id);try{navigator.clipboard.writeText(i.claudeOut||'').then(()=>say('Gekopieerd.'),()=>say('Kopiëren lukte niet.'))}catch(e){say('Kopiëren lukte niet.')}},
  goed:id=>patch('items',id,{reviewed:true,agent:null}),
  mf:(id,b)=>{S.mf=b.dataset.k||'';render()},
  propDrop:id=>patch('items',id,{claudeProp:null}),
  propApply:async id=>{const i=item(id);if(!i||!i.claudeProp)return;const v=i.claudeProp,u={claudeProp:null},prev={...i};
    if(v.titel)u.title=v.titel;if(v.soort){if(v.soort==='delegated'||v.soort==='waiting'){u.kind='uitgezet';u.wait=v.soort}else{u.kind=v.soort;u.wait=null}}
    if(v.wie)u.person=v.wie;if(v.gepland){u.plan=v.gepland;if(i.day&&i.day!==v.gepland)u.day=null}if(v.deadline)u.due=v.deadline;if(v.prio)u.pri=v.prio;
    if(v.notitie)u.note=((i.note?i.note+'\n\n':'')+v.notitie).slice(0,20000);
    await patch('items',id,u);if(v.subtaken)await addSubs(item(id)||i,v.subtaken);sayUndo('Voorstel overgenomen.',prev,false)},
  tonote:id=>{const i=item(id);if(!i)return;patch('items',id,{note:((i.note?i.note+'\n\n':'')+(i.claudeKind||'Claude')+':\n'+(i.claudeOut||'')).slice(0,20000),reviewed:true,agent:null});say('Bewaard in de notitie.')},
  clearout:id=>patch('items',id,{claudeOut:null,claudeKind:null,reviewed:true,agent:null}),
  ai:(id,b)=>aiItem(id,b.dataset.k,b.dataset.k==='split'?(S.sgIn||{})[id]:undefined),
  takeSugg:id=>{const i=item(id),sg=S.sugg[id];if(!i||!sg)return;const off=S.sgOff[id]||[];delete S.sugg[id];delete S.sgOff[id];addSubs(i,sg.filter((t,k)=>!off.includes(k)))},
  dropSugg:id=>{delete S.sugg[id];delete S.sgOff[id];render()},
  bg:id=>{const t=val('ask-'+id);const i=item(id);if(!i)return;if((i.level||1)>=3){say('Niveau 3 voert Claude niet op de achtergrond uit. Zet het niveau lager of doe het samen.');return}
    patch('items',id,{agent:'wacht',agentTask:t||'Bereid deze taak voor op niveau '+(i.level||1)+'.',agentAt:Date.now()});forget('ask-'+id);say('Staat klaar voor Claude op de achtergrond.')},
  stop:(id,b)=>{const c=ctls['chat-'+b.dataset.scope];if(c)c.abort()},
  chatclear:async(id,b)=>{const sc=b.dataset.scope;const d=S.meta.find(m=>m.id==='chat-'+sc);if(d)await save('meta',{...d,msgs:[]},true)}
};
function setField(el){
  const id=el.dataset.id,k=el.dataset.fld,i=item(id);if(!i)return;let v=el.type==='checkbox'?null:el.value.trim();const p={};
  if(k==='also'){p.also=[...document.querySelectorAll(`input[data-fld="also"][data-id="${CSS.escape(id)}"]:checked`)].map(x=>x.value)}
  else if(k==='kind'){if(v==='delegated'||v==='waiting'){p.kind='uitgezet';p.wait=v}else{p.kind=v;p.wait=null}if(p.kind!=='inbox')p.voorstel=null}
  else if(k==='repeat'){if(v&&!nextDate(v,i.plan||TODAY())){say('Herhaling niet herkend. Probeer: elke week, elke 2 weken, elke maand, elke di, elke werkdag, elke 25e.');return}p.repeat=v||null;if(v&&!i.plan)p.plan=nextDate(v,null,true)}
  else if(k==='pri'||k==='level')p[k]=Number(v)||(k==='pri'?4:null);
  else if(k==='link')p.link=safeUrl(v)||null;
  else if(k==='chat'){if(v&&!/^https:\/\/claude\.ai\//.test(v)){say('Plak een link van claude.ai, bijv. https://claude.ai/chat/...');return}p.chat=v||null}
  else if(k==='title'){if(!v)return;forget(el.id);saveEdit(id,v);return}
  else p[k]=v||null;
  if(k==='person'&&v&&i.kind==='taak'){p.kind='uitgezet';p.wait=i.wait||'delegated'}
  forget(el.id);patch('items',id,p);
}
function setPField(el){const k=el.dataset.pfld,id=el.dataset.id;let v=el.value.trim();
  const p={};if(k==='level')p.level=Number(v)||1;else if(k==='url')p.url=safeUrl(v)||null;else if(k==='name'){if(!v&&id!=='__new')return;p.name=v}else p[k]=v||null;
  if(id==='__new'){Object.assign(newProj,p);return}patch('projects',id,p)}
document.addEventListener('click',e=>{
  const snd=e.target.closest('a[data-send]');if(snd){sendToProject(snd.dataset.send);return}
  if(e.target.id==='panel'){A.close();return}
  const b=e.target.closest('[data-a]');
  {const lk=e.target.closest('a[href]');if(b&&lk&&lk!==b&&b.contains(lk))return}
  if(b){const a=b.dataset.a;if(A[a]){if(b.tagName!=='INPUT')e.preventDefault();e.stopPropagation();A[a](b.dataset.id,b,e)}return}
  if(e.target.closest('a,input,select,textarea,label,button,summary'))return;
  const r=e.target.closest('[data-open]');if(!r)return;const rid=r.dataset.open;
  if(e.ctrlKey||e.metaKey){e.preventDefault();MS.has(rid)?MS.delete(rid):MS.add(rid);render();return}
  if(e.shiftKey&&MS.size){e.preventDefault();const all=[...document.querySelectorAll('#view [data-open]')].map(x=>x.dataset.open);const last=[...MS].pop(),a=all.indexOf(last),b2=all.indexOf(rid);if(a>=0&&b2>=0)all.slice(Math.min(a,b2),Math.max(a,b2)+1).forEach(x=>MS.add(x));render();return}
  if(e.altKey){e.preventDefault();startEdit(rid);return}
  if(MS.size){MS.has(rid)?MS.delete(rid):MS.add(rid);render();return}
  openItem(rid);
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset&&t.dataset.gt){const g=S.goals.find(x=>x.id===t.dataset.id);if(!g)return;const p=t.dataset.gt,top=p.split('.')[0];forget(t.id);patch('goals',g.id,{[top]:setPath(g,p,t.value)[top]});return}
  if(t.dataset&&t.dataset.jq){const {d}=jrCur(),p=t.dataset.jq,top=p.split('.')[0];forget(t.id);jrSave({[top]:setPath(d,p,t.value)[top]});return}
  if(t.dataset&&t.dataset.kq){const {d}=kwCur(),p=t.dataset.kq,top=p.split('.')[0];forget(t.id);kwSave({[top]:setPath(d,p,t.value)[top]});return}
  if(t.dataset&&t.dataset.gn){const g=S.goals.find(x=>x.id===t.dataset.gn);if(g)patch('goals',g.id,{kpiTarget:num(t.value)});return}
  if(t.id==='nbody'||t.id==='nq'||t.id==='srch')return;
  if(t.id==='ntitle'&&NB.id){forget('ntitle');patch('notes',NB.id,{title:t.value.trim()});return}
  if(t.id==='ntags'&&NB.id){forget('ntags');const add=t.value.split(',').map(x=>x.trim().replace(/^#/,'')).filter(Boolean);t.value='';if(add.length)patch('notes',NB.id,{tags:[...new Set([...((note(NB.id)||{}).tags||[]),...add])]});return}
  if(t.id==='nplace'&&NB.id){const v=t.value;if(v.startsWith('p:')){const p=proj(v.slice(2));patch('notes',NB.id,{project:p.id,para:p.para==='project'?'project':'area'})}else patch('notes',NB.id,{project:null,para:v});return}
  if(t.id==='nfile'&&NB.id){const fs=[...t.files];t.value='';uploadFiles(NB.id,fs);return}
  if(t.dataset&&t.dataset.dq){dqSave(t.dataset.dq,t.value);return}
  if(t.dataset&&t.dataset.rv){const r=curReview();forget(t.id);rvSave({answers:{...(r.answers||{}),[t.dataset.rv]:t.dataset.bl&&/^[\s•-]*$/.test(t.value)?'':t.value}});return}
  if(t.dataset&&t.dataset.opa!=null){const k=+t.dataset.opa,j=+t.dataset.j;if(S.oprE&&S.oprE[k]&&S.oprE[k][j]){S.oprE[k][j][t.dataset.f]=t.value;if(t.dataset.f==='doe')render()}return}
  if(t.dataset&&t.dataset.rvc){const r=curReview();rvSave({checks:{...(r.checks||{}),[t.dataset.rvc]:t.checked}});return}
  if(t.dataset&&t.dataset.rvf!=null){const r=curReview(),w=prepDoc();let fs=rvFocus(r,w);const f=fs[+t.dataset.rvf];f[t.dataset.k]=t.value;if(t.dataset.k==='project'){f.context=t.value&&projEigen(t.value)?'eigen':'werk';const pg=(proj(t.value)||{}).goal;if(pg)f.parent=pg}rvSave({focus:fs});return}
  if(t.dataset&&t.dataset.gk){const g=S.goals.find(x=>x.id===t.dataset.gk);if(!g)return;const j=+t.dataset.j,v=num(t.value);if(j<0)patch('goals',g.id,{kpiNow:v});else{const ks=(g.kpis||[]).map(k=>({...k}));if(ks[j])ks[j].now=v;patch('goals',g.id,{kpis:ks,...(j===0?{kpiNow:v}:{})})}return}if(t.dataset&&t.dataset.sgi!=null){const id=t.dataset.id,k=+t.dataset.sgi,o=new Set(S.sgOff[id]||[]);t.checked?o.delete(k):o.add(k);S.sgOff[id]=[...o];render();return}if(t.dataset&&t.dataset.fld){setField(t);return}if(t.dataset&&t.dataset.pfld){setPField(t);return}if(t.id&&t.type!=='checkbox'&&t.closest('#view,#panel'))drafts[t.id]=t.value});
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='nbody'){const c=t.selectionStart,v=t.value,ls=lineStart(v,c),bef=v.slice(ls,c);let m;
    if(m=bef.match(/^(\s*)\[ ?\]\s$/)){const nv=v.slice(0,ls)+m[1]+'- [ ] '+v.slice(c);t.value=nv;t.setSelectionRange(ls+m[1].length+6,ls+m[1].length+6)}
    else if(m=bef.match(/^(\s*)\*\s$/)){const nv=v.slice(0,ls)+m[1]+'- '+v.slice(c);t.value=nv;t.setSelectionRange(ls+m[1].length+2,ls+m[1].length+2)}
    NB.body=t.value;NB.dirty=true;noteSaveSoon();palCheck();selHide();return}
  if(t.id==='nq'){S.nq=t.value;render();return}
  if(t.id==='srch'){S.search=t.value;render();return}
  if(t.id==='capin'){const v0=t.value.replace(URLRE,' ').trim(),c=[...(v0?qaChips(parseQuick(v0)):[]),...(CHATRE.test(t.value)?['Claude-chat']:[])],q=$('#qa');q.textContent='';if(t.value.trim())c.forEach(x=>{const sp=document.createElement('span');sp.textContent=x;q.appendChild(sp)});return}
  if(t.id==='ned')return;
  if(t.id&&t.type!=='file'&&t.closest('#view,#panel')&&!t.dataset.fld&&!t.dataset.pfld)drafts[t.id]=t.value});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
  if(f.id==='capf'&&S.capNote){const full=$('#capin').value.trim();if(!full)return;const lines=full.split('\n');const r=parseQuick(lines[0]);const v=curView();const pid=r.project||(v.startsWith('p-')?v.slice(2):null);
    newNote({title:(r.title||lines[0]).slice(0,200),body:lines.slice(1).join('\n'),project:pid}).then(id=>{$('#capin').value='';$('#qa').textContent='';capClose();sayChoice('Notitie bewaard'+(pid?' bij '+pname(proj(pid)):' in de inbox')+'.',[['Open','nOpenCap',id]])});return}
  if(f.id==='capf'){const full=$('#capin').value.trim();if(!full)return;const urls=full.match(URLRE)||[],raw=full.replace(URLRE,' ').replace(/\s+/g,' ').trim();
    const cu=urls.find(u=>CHATRE.test(u)),lu=urls.find(u=>u!==cu);const r=parseQuick(raw||'x'),now=Date.now();if(!raw)r.title='';const v=curView();if(!r.project&&v.startsWith('p-'))r.project=v.slice(2);
    const direct=r.project||r.plan||r.due||r.repeat||r.pri||r.person||r.wait;
    const it={id:uid(),title:r.title||raw||'Verder met Claude-chat',status:'open',source:'handmatig',createdAt:now};if(cu)it.chat=cu.match(CHATRE)[0];if(lu)it.link=lu;
    if(direct)Object.assign(it,{kind:(r.person||r.wait)?'uitgezet':'taak',project:r.project||null,plan:r.plan||null,time:r.time||null,dur:r.dur||null,due:r.due||null,repeat:r.repeat||null,pri:r.pri||4,person:r.person||null,wait:r.wait||null,next:!!r.next,level:(proj(r.project)||{}).level||null});else{it.kind='inbox';if(r.next)it.next=true}
    save('items',it).then(ok=>{if(ok){$('#capin').value='';$('#qa').textContent='';capClose();say(direct?'Toegevoegd'+(r.project?' aan '+pname(proj(r.project)):'')+(r.plan?' voor '+fmtD(r.plan):'')+'.':'In de inbox gezet.')}});return}
  const k=f.dataset.f;
  if(k==='sub'){const id=f.dataset.id,t=val('sub-'+id);if(!t)return;const i=item(id);forget('sub-'+id);if(i)addSubs(i,[t]);setTimeout(()=>{const el=document.getElementById('sub-'+id);if(el){el.value='';el.focus()}},0);return}
  if(k==='chat'){const sc=f.dataset.scope,t=val('chat-'+sc);if(!t)return;forget('chat-'+sc);const el=document.getElementById('chat-'+sc);if(el)el.value='';chat(sc,t);return}
  if(k==='aiask'){const id=f.dataset.id,t=val('ask-'+id);if(!t)return;forget('ask-'+id);aiItem(id,'ask',t);return}
  if(k==='nask'){const id=f.dataset.id,t=val('nask-'+id);if(!t)return;forget('nask-'+id);noteAI(id,'ask',t);return}
  if(k==='routine'){const v=val('rt-new');if(!v)return;forget('rt-new');const r=parseQuick(v),tm=!r.time&&String(r.repeat||'').match(/\b(\d{1,2})[:.](\d{2})\b/);if(tm)r.time=pad(+tm[1])+':'+tm[2];save('items',{id:uid(),title:r.title||v,kind:'routine',status:'open',source:'handmatig',createdAt:Date.now(),project:r.project||null,plan:r.plan||(r.repeat?TODAY():null),time:r.time||null,dur:r.dur||null,repeat:r.repeat||null,pri:4}).then(ok=>{if(ok){const el=document.getElementById('rt-new');if(el)el.value='';say('Routine toegevoegd.')}});return}
  if(k==='setvak'){const a=val('vak-van'),b=val('vak-tot');forget('vak-van');forget('vak-tot');if(!a||!b||b<a){say('Kies een begin- en einddatum, de einddatum op of na het begin.');return}save('meta',{...setting(),vakantie:{van:a,tot:b}});say('Vakantie bewaard: '+fmtD(a)+' t/m '+fmtD(b)+'.');return}
  if(k==='setabout'){const v=val('set-about');forget('set-about');save('meta',{...setting(),about:v||null});say(v?'Bewaard. Claude leest dit voortaan mee.':'Gewist.');return}
  if(k==='setslug'){const v=val('set-slug');forget('set-slug');if(v&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)){say('Plak de slug als uuid, zoals 00000000-0000-0000-0000-000000000000.');return}save('meta',{...setting(),slug:v.toLowerCase()||null});say(v?'Slug bewaard.':'Slug gewist.');return}
  if(k==='setproj'){const v=val('set-proj');forget('set-proj');if(v&&!/^https:\/\/claude\.ai\/(code\/)?project\/[A-Za-z0-9_-]+\/?$/.test(v)){say('Plak de link van een Claude Project (claude.ai/project/... of claude.ai/code/project/...).');return}save('meta',{...setting(),claudeProject:v.replace(/\/$/,'')||null});say(v?'Standaard Claude Project bewaard.':'Standaard Claude Project gewist.');return}
  if(k==='subai'){const id=f.dataset.id,t=val('sgin-'+id);forget('sgin-'+id);S.sgIn=S.sgIn||{};S.sgIn[id]=t;const el=document.getElementById('sgin-'+id);if(el)el.value='';aiItem(id,'split',t);return}
  if(k==='half'){const id=f.dataset.id;const t=val('half-'+id);forget('half-'+id);halfProposal(id,t);return}
  if(k==='plink'){const id=f.dataset.id,u=safeUrl(val('plink-'+id));if(!u){say('Plak een link die begint met https://');return}forget('plink-'+id);patch('projects',id,{url:u});say('Claude Project gekoppeld.');return}
  if(k==='gedit'){const id=f.dataset.id,t=val('ge-title');if(!t)return;const n=num(val('ge-now')),tg=num(val('ge-target'));
    patch('goals',id,{title:t,kpi:val('ge-kpi')||null,kpiNow:n,kpiTarget:tg,deadline:val('ge-dl')||null,horizon:val('ge-hor')||'kwartaal',parent:val('ge-par')||null,...(document.getElementById('ge-proj')?{project:val('ge-proj')||null}:{})});S.gedit=null;say('Doel bijgewerkt.');return}
  if(k==='kr'){const gid=f.dataset.id,t=val('kr-'+gid);if(!t)return;forget('kr-'+gid);const kr=krOf(gid);save('items',{id:gid+'-kr'+uid(),title:t,kind:'taak',status:'open',goal:gid,kr:true,ord:kr.length?Math.max(...kr.map(i=>i.ord||0))+1:1,source:'handmatig',createdAt:Date.now()});setTimeout(()=>{const el=document.getElementById('kr-'+gid);if(el){el.value='';el.focus()}},0);return}
  if(k==='habit'){const t=val('hab-new');if(!t)return;forget('hab-new');const h=habits();save('meta',{...h,list:[...(h.list||[]),{id:uid(),title:t}]});setTimeout(()=>{const el=document.getElementById('hab-new');if(el){el.value='';el.focus()}},0);return}
  if(k==='goal'){const t=val('ng-title'),h=val('ng-hor');if(!t)return;if(h==='week'&&S.goals.filter(g=>g.horizon==='week'&&g.status!=='klaar').length>=3){say('Weekfocus is vol: maximaal drie.');return}
    save('goals',{id:uid(),title:t,horizon:h,parent:val('ng-par')||null,kpi:val('ng-kpi')||null,status:'open',createdAt:Date.now()});forget('ng-title','ng-kpi');return}
});
document.addEventListener('focusout',e=>{if(e.target.id==='d-note'&&S.noteEd){setTimeout(()=>{if(document.activeElement&&document.activeElement.id==='d-note')return;S.noteEd=null;render()},120)}});
document.addEventListener('focusout',e=>{if(e.target.id==='nbody')setTimeout(()=>{palClose();const ae=document.activeElement;if(!(ae&&ae.closest&&ae.closest('#seltb')))selHide()},150)});
document.addEventListener('mouseup',e=>{if(e.target.id==='nbody')setTimeout(selCheck,0)});
document.addEventListener('keyup',e=>{if(e.target.id==='nbody'&&(e.shiftKey||e.key.startsWith('Arrow')||e.key==='a'))selCheck()});
document.addEventListener('select',e=>{if(e.target.id==='nbody')selCheck()},true);
document.addEventListener('scroll',()=>{if(!SELTB.ai&&!SELTB.busy)selHide()},true);
document.addEventListener('paste',e=>{if(e.target.id!=='nbody'||!NB.id)return;const fs=[...(e.clipboardData&&e.clipboardData.files||[])];if(fs.length){e.preventDefault();uploadFiles(NB.id,fs)}});
document.addEventListener('dragover',e=>{if(e.target.closest&&e.target.closest('.nbody,.nview,.nfiles'))e.preventDefault()});
document.addEventListener('drop',e=>{if(!(e.target.closest&&e.target.closest('.nbody,.nview,.nfiles'))||!NB.id)return;const fs=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(fs.length){e.preventDefault();uploadFiles(NB.id,fs)}});
document.addEventListener('click',e=>{const im=e.target.closest&&e.target.closest('img[data-zoom]');if(im){e.stopPropagation();e.preventDefault();const z=$('#zoom');z.innerHTML='<button type="button" class="zx" data-a="zoomClose" aria-label="Sluiten">✕</button>';const i2=document.createElement('img');i2.src=im.src;i2.alt=im.alt||'';z.appendChild(i2);z.hidden=false}},true);
document.addEventListener('keydown',e=>{if(PAL.open&&e.target.id==='nbody'){if(e.key==='ArrowDown'){e.preventDefault();PAL.sel=(PAL.sel+1)%PAL.items.length;palDraw();return}if(e.key==='ArrowUp'){e.preventDefault();PAL.sel=(PAL.sel-1+PAL.items.length)%PAL.items.length;palDraw();return}if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();palPick(PAL.sel);return}if(e.key==='Escape'){e.preventDefault();palClose();return}}
  if(e.target.id==='nbody'&&e.key==='Enter'&&!e.shiftKey){const t=e.target,v=t.value,c=t.selectionStart,ls=lineStart(v,c),line=v.slice(ls,c),m=line.match(/^(\s*)([-*] \[[ xX]\] |[-*] |(\d+)\. |> )/);
    if(m){e.preventDefault();if(line.trim()===m[2].trim()){edSet(v.slice(0,ls)+v.slice(c),ls);return}let nx=m[1]+(m[3]?(+m[3]+1)+'. ':m[2].replace(/\[[xX]\]/,'[ ]'));edSet(v.slice(0,c)+'\n'+nx+v.slice(t.selectionEnd),c+1+nx.length);return}}
  if(e.target.id==='nbody'&&(e.metaKey||e.ctrlKey)&&['b','i'].includes(e.key)){e.preventDefault();fmt(e.key);return}
  if(e.target.id==='nbody'&&e.key==='Tab'){e.preventDefault();indentLines(e.target,e.shiftKey);return}
},true);
document.addEventListener('keydown',e=>{const t=e.target,typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);
  if(t&&t.id==='d-title'&&e.key==='Enter'){e.preventDefault();t.blur();return}
  if(e.key==='Escape'&&!$('#zoom').hidden){A.zoomClose();return}
  if(e.key==='Escape'&&DP.id){const p=document.getElementById('dpop');if(p&&!p.hidden){e.preventDefault();dpClose();return}}
  if(e.key==='Escape'){if(capIsOpen()){capClose();return}if(S.sel||S.peek){A.close();return}if(S.search!=null){S.search=null;render()}if(typing)t.blur();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();return}
  if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='q'){e.preventDefault();capOpen()}
  else if(/^[1-7]$/.test(e.key)){location.hash='#'+NAV[+e.key-1][0]}});
$('#menu').addEventListener('click',()=>{S.menu=!S.menu;render()});
const HP={open:false,el:null,items:[],sel:0,start:0};
function hpCheck(el){const v=el.value,c=el.selectionStart??v.length,before=v.slice(0,c),m=before.match(/(^|\s)#([^\s#]*)$/);
  if(!m){hpClose();return}const q=norm(m[2]);HP.el=el;HP.start=c-m[2].length-1;
  const ord=projTree().flatMap(([,L])=>L);
  let it=ord.filter(o=>!q||norm(o.p.name).includes(q)||norm(pname(o.p)).includes(q));if(!q)it=[{p:null,d:0},...it];
  HP.items=it.slice(0,40);if(!HP.items.length){hpClose();return}if(HP.sel>=HP.items.length)HP.sel=0;HP.open=true;hpDraw()}
function hpDraw(){let e=document.getElementById('hpal');if(!e){e=document.createElement('div');e.id='hpal';e.setAttribute('role','listbox');document.body.appendChild(e)}
  const r=HP.el.getBoundingClientRect(),wd=Math.min(innerWidth-16,Math.max(280,Math.min(420,r.width)));e.style.width=wd+'px';e.style.left=Math.max(8,Math.min(r.left,innerWidth-wd-8))+'px';e.style.top=(r.bottom+4)+'px';e.hidden=false;
  e.innerHTML=HP.items.map((o,k)=>`<button type="button" class="hpi ${k===HP.sel?'on':''}" data-hp="${k}" style="padding-left:${12+o.d*18}px"><span class="hh ${o.p?esc(o.p.type||''):''}">#</span>${o.p?esc(o.p.name):'Inbox'}${o.p&&o.p.para!=='project'&&!o.p.parent?'<span class="mut" style="margin-left:auto;font-size:12px">area</span>':''}</button>`).join('');
  const on=e.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
function hpClose(){HP.open=false;HP.sel=0;const e=document.getElementById('hpal');if(e)e.hidden=true}
function hpPick(k){const o=HP.items[k],el=HP.el;if(!el)return;const c=el.selectionStart??el.value.length;const tok=o&&o.p?'#'+norm(o.p.name)+' ':'';el.value=el.value.slice(0,HP.start)+tok+el.value.slice(c);const np=HP.start+tok.length;hpClose();el.focus();try{el.setSelectionRange(np,np)}catch(e){}el.dispatchEvent(new Event('input',{bubbles:true}))}
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.id==='capin'||(t.classList&&t.classList.contains('tedit'))))hpCheck(t)});
window.addEventListener('keydown',e=>{if(!HP.open||e.target!==HP.el)return;e.stopImmediatePropagation&&['ArrowDown','ArrowUp','Enter','Tab','Escape'].includes(e.key)&&e.stopImmediatePropagation();
  if(e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();HP.sel=(HP.sel+1)%HP.items.length;hpDraw()}
  else if(e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();HP.sel=(HP.sel-1+HP.items.length)%HP.items.length;hpDraw()}
  else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();hpPick(HP.sel)}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hpClose()}},true);
document.addEventListener('mousedown',e=>{const b=e.target.closest('[data-hp]');if(b){e.preventDefault();hpPick(+b.dataset.hp);return}if(HP.open&&e.target!==HP.el)hpClose()},true);
/* zoeken: pijltjes door de resultaten, Enter opent */
function srchHits(){const b=document.getElementById('srbox');return b?[...b.querySelectorAll('.sproj a,[data-open],a.ncard,a.nrow')].filter(x=>x.offsetParent!==null&&!x.parentElement.closest('[data-open]')):[]}
function srchMark(){const h=srchHits();h.forEach((x,k)=>x.classList.toggle('kbon',k===SRK.n));const on=h[SRK.n];if(on)on.scrollIntoView({block:'nearest'})}
document.addEventListener('keydown',e=>{if(!e.target||e.target.id!=='srch')return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){const h=srchHits();if(!h.length)return;e.preventDefault();
    SRK.n=e.key==='ArrowDown'?(SRK.n+1)%h.length:(SRK.n<=0?h.length-1:SRK.n-1);srchMark();return}
  if(e.key==='Enter'){const h=srchHits();if(!h.length)return;e.preventDefault();const el=h[Math.max(0,SRK.n)];SRK.n=-1;el.click()}},true);
function openSearch(){capClose();S.search=S.search||'';S.menu=false;render();const s=document.getElementById('srch');if(s)s.focus()}
const capIsOpen=()=>!$('#capov').hidden;
function capOpen(pre){if(S.search!=null){S.search=null;render()}S.menu=false;$('#capov').hidden=false;document.body.classList.add('modal');const i=$('#capin');if(pre&&!i.value)i.value=pre;i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(e){}i.dispatchEvent(new Event('input',{bubbles:true}))}
function capClose(){const o=$('#capov');if(!o||o.hidden)return;o.hidden=true;if(typeof hpClose==='function'&&HP.open)hpClose();if(!S.sel&&!S.peek&&S.search==null)document.body.classList.remove('modal');const i=$('#capin');if(i)i.blur()}
$('#addbtn').addEventListener('click',()=>capOpen());$('#capx').addEventListener('click',capClose);
$('#capov').addEventListener('mousedown',e=>{if(e.target.id==='capov')capClose()});
$('#srov').addEventListener('mousedown',e=>{if(e.target.id==='srov'){S.search=null;render()}});
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('#srbox [data-open],#srbox a[href^="#"]');if(h&&!e.target.closest('button,input,select'))setTimeout(()=>{if(S.search!=null){S.search=null;render()}},0)});
$('#srchbtn').addEventListener('click',openSearch);
try{S.capNote=localStorage.getItem('capNote')==='1'}catch(e){}
function capModeUi(){const b=$('#capmode');b.textContent=S.capNote?'Maak er een taak van':'Maak er een notitie van';$('#caph').textContent=S.capNote?'Nieuwe notitie':'Nieuwe taak';$('#capok').textContent=S.capNote?'Notitie bewaren':'Taak toevoegen';$('#caphint').textContent=S.capNote?'Titel van de notitie, eventueel met #project':'Typ erbij: morgen 10:00, 1u, p1, #project, @next';$('#capin').placeholder=S.capNote?'Notitietitel':'Taaknaam'}
$('#capmode').addEventListener('click',()=>{S.capNote=!S.capNote;try{localStorage.setItem('capNote',S.capNote?'1':'0')}catch(e){}capModeUi();$('#capin').focus()});capModeUi();
window.addEventListener('hashchange',()=>{forget('ntitle','ntags','nq');dpClose();if(S.peek){if(location.hash==='#n-'+S.peek){S.peek=null}else closePeek()}S.sel=null;palClose();if(NB.id&&location.hash!=='#n-'+NB.id){if(NB.dirty)noteSave();if(NB.unsub){try{NB.unsub()}catch(e){}}NB.id=null;NB.unsub=null}S.menu=false;S.search=null;S.sel=null;if(HIST.pending){const st=HIST.pending;HIST.pending=null;histRest(st)}else render();window.scrollTo(0,0)});
$('#navb').addEventListener('click',()=>histGo(-1));$('#navf').addEventListener('click',()=>histGo(1));
document.addEventListener('keydown',e=>{if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;e.preventDefault();histGo(e.key==='ArrowLeft'?-1:1)});
['mousedown','mouseup','auxclick'].forEach(ev=>document.addEventListener(ev,e=>{if(e.button!==3&&e.button!==4)return;e.preventDefault();if(ev==='mouseup')histGo(e.button===3?-1:1)}));
window.addEventListener('beforeunload',()=>{if(NB.dirty)noteSave()});
render();
(async()=>{
  const cl=window.claude;
  const timer=setTimeout(()=>{if(!S.ready){S.err='Geen verbinding met de database. Ververs de pagina of open het command center ingelogd op claude.ai.';render()}},12000);
  try{db=cl&&cl.use?await cl.use('db'):null}catch(e){db=null}
  if(!db){clearTimeout(timer);S.err='De database is in deze weergave niet beschikbaar. Open het command center ingelogd op claude.ai.';render();return}
  for(const c of ['items','projects','goals','meta','notes']){
    db.collection(c).onSnapshot(snap=>{S[c]=snap.docs.map(d=>{const x=d.data();return {...x,id:x.id||d.id}});S.got[c]=1;
      if(Object.keys(S.got).length===5&&!S.ready){S.ready=true;S.err='';clearTimeout(timer);setTimeout(()=>{migrate();rvMigrate()},500)}render()},
      err=>{S.err='Lezen mislukt: '+(err&&err.message||'onbekend');render()});
  }
})();
(async()=>{const cl=window.claude;try{ASSETS=cl&&cl.use?await cl.use('assets'):null}catch(e){ASSETS=null}render()})();
/* Geïnstalleerde app: dat venster opent zelf geen claude://-links. De app start ze dan via het systeem (vraagt per gepubliceerde versie één keer volledige toegang). Lukt dat niet, dan gaat de https-versie naar de browser. */
let DK=null;(async()=>{const cl=window.claude;try{DK=cl&&cl.use?await cl.use('desktop'):null}catch(e){DK=null}})();
async function openViaOS(u){if(!/^claude:\/\/claude\.ai\/[A-Za-z0-9_\-\/?=.]+$/.test(u))throw new Error('EINVAL');
  let st=await DK.permissions.state('full-access');if(st==='prompt')st=((await DK.permissions.request(['full-access']))||{})['full-access'];if(st!=='granted')throw new Error('EPERM: '+st);
  const pf=await DK.os.platform(),cmd=pf==='win32'?`start "" "${u}"`:pf==='darwin'?`open "${u}"`:`xdg-open "${u}"`;const r=await DK.childProcess.exec(cmd,{timeout:15000});if(r&&r.code)throw new Error('exit '+r.code)}
document.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href^="claude://"]');if(!a||!(DK&&DK.childProcess))return;e.preventDefault();const u=a.getAttribute('href');
  openViaOS(u).catch(()=>{openLink('https://'+u.slice(9));say('De desktop-app kon de link niet openen. Hij staat nu in de browser.')})},true);
/* App-icoon voor de geïnstalleerde desktop-app (bron: app/icon.svg, app/icon.png) */
const APPICON='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAQAElEQVR4AeydC3xU1Z3H/2cSCAkgPgsLSQTXfnTtZ21FIbFYRa1CIj5r0a0FtSKgWyvVan0UsaXarltFbV0BactadFvq2kolAfrCRyXhUbXYh91WSxJUUARBgkAyZ89vDBogyX3MvXfOvfd3P3MyM/ee8398z/n/5s6dTJIRbiRAAqklQAFI7dQzcRIQoQBwFZBAiglQAFI8+Uw93QSQPQUAFNhIIKUEKAApnXimTQIgQAEABTYSSCkBCkBKJ55pp5vAnuwTLQDl404cUjFm5Kcqx1ZfWlFT9Y3KmuoFFTXVvzX3ayprqv5SUVvdUllbtbmytlqzpZFB1WazLpqxFrAmOtbGAvP867k1Y9ZOxRnHDd5TLEm8T5QADBpbPbSyduQUU9j/W2kKO5PVLaoo87T5sHO+Umq6KLlEKRlt7oeLUkcpkSEi6kDhllIC6kClVDnWgigZrt5fG5eIUrdJRuZj7aheJeuxlkx7rHJs1WSsMUnQFmsBOGz0Mf3Kx4483yj3g2aC/t47I6+KZGYrkQuEhS3cgiKgzIuE+oxk1BysMbPe/mbaf1XUjDzvMLMGJcZbLAVg4Jkjh1XUVs0sLTvgpUwm87hR7qki6gjhRgIREDDr7Z9Nu0qpzM/6lB7wfEVN1fTBZ46oiMB1IC46G4mNABx6zqj+OAWrrKl+tqQ484oS9TWTyOGm8UYCBSNghOBIpdQ3iooy68xZ6G8qzfWmgWce27dgAXl0bL8A1BxZUjG26uqytrYXxZyCiZJRHnNkdxIInYARASWiTpWMzC8pLv1DRe3IqUNHD+0jlm/WCsDBNVUHGEW9uVIdsk5l1AMiaphwI4FYEFBHKMk8mC0b+A9zxvrVgz59/ACxdLNRADI41TfnUK+IqDtNGyjcSCCWBNRAc8b67X69iv9eXlN9pUmh4PVmYtjrZlVAg2tOOM4o5ioxp/pKqUP2ipRPSCCmBLCWM0rmYm1jjduUhhUCMOT0kYfgY5UiVbTaKOZwmwAxFhIIjICS4VjjFbVVD2DNB2Y3D0MFFwCjiqOKStQflZKrlKiCx5MHSw4lAUcCWOOmXW3W/EsVtSNOdhwQcofCFdxnpQifn2olT4mY90rCjQTSREANEin6jTnzvdVkrUwL/daVg4IIwMAzP/mRinerlivz+anJvKirwLiPBJJOAGtfKfmmEYHFHzm9amAh8o1cACprqo7pXdS+Ril1UiESpk8SsI2AUlJT0ltWozaiji1SAeh4z/Ocwhcwos6U/kjAYgIdNfFcR41EFmlkAjCkpupCpYuWiVLW/lJEZNTpiAS6ImBqAzWCWunqcD77uhsbiQBU1lZdaxwtFCUl3QXC/SRAAoaAqZGMyELUjHkW+s34CtdH5diqm0TUveYURwk3EiABRwLv14q69/3aceyeV4dQBaBibNXFklHfyitCDiaBtBIwtVNeU31JmOmHJgBDxow8S5T6UZjB0zYJJJ2AOW2eX1lTfXY+efY0NhQBKK858ZSiTOYxpaS4J+c8RgIk0DOBjhpaWDF2xIiee/o7GrgA4Jd8Mir7E1Fi/Xeh/SHjKBKImICpJZXJLArjl4WCFgDVu8gUP3+1N+IVQnfJJ6AG9emtHjF5mncF5mdAt0AFoLK2eoY5ZRkdUGw0QwIk0JmAktNRY513OT12Oh6YAOB9vxY93ckhj5MACfgngBobUjPyNP8W9h4ZiADsed+vhF/n3Rsvn5FAsARQY0VKPRLU9YBABKB3cftc4ft+4UYC0RBQg0pKZE4QvvIWgPLaEWONKp0bRDC0QQIk4I4Aag6111NvN8fyE4DPHtM7I0Wz3DhiHxIggWAJZHTmbjE1mI/VvASgclv/64zzo03jjQRIIGoCSh3TUYO+PfsWgCE1VeWSUbf49syBJEAC+RMwNTj47OMP9WvItwBklOBfc/X365jjSIAEAiHQv6i9+Jv7WnL73JcAHFY7YpCImijcSIAELCCgJlaccdxgP4H4EoBSraYpkVI/DjmGBEggWAKoRVXc60t+rHoWgNz/OVNqih9nHEMCJBASAZWZfODoTxzo1bpnAehfXHyViPLsSLiRAAmESeCgA/qUTIUDL82zAEhGJntxwL4kQAIREVBymXjcPAnAkJqqahE1TLiRAAnYR0Cpo4bUjviEl8A8CYASudiLcfYlARKIloDSGU9nARnX4Y0eXaxEfc51f3YkARKInEBGmRdpU6tuHbsWgIrS1nFKyWFuDbMfCZBAIQiogeVl2z/t1rNrARDJnOfWKPuRAAkUkIDOjHXrPeO2o3n155/6cguL/UiggARMUQcrAIPGVg81+RxuGm8kQAKWEvggLPNpQEfNfrCruwdGLLo79OH+Xhnhq79wI4H4EHBbs64EQLRQAIQbCcSIgMuadSUAfP8fo4lnqCRgCLitWUcB6PiCAd//G6i8kYCtBLqI6/CO2u3i0Ie7HAWgb1kvXAD8cAQfkYBlBPqVlsqFp42RB2+cLnWzZsvq+QtzbfE9s3P7Lhh9hpT16WNZ1OGH46Z2HQUgk83wb/6FP1f04IPAIQMOlJsmTpJn5iyQmVOukdHHV8mwweXSt7Qs144YUi7Yd8dV18qzcxfIjROukIP7D/DhKZ5D3NSuowCojKIAxHP+Ex31KcNHyLL758mlZ50nfUpKHHMtLekjl487X5be/5CMOvY4x/5J6OCmdh0FQGvhWwDhZhOBSed8RmZ/dYav0/p+ZWUy79aZMqHmbJtSyiuW7ga7qV1HARDRg7pzwP0kEDWBSedeKNdfcnnebm+5bIqcNeqUvO3YbcC5dp0FQAn/+o9ws4HAlPMvkus/5+nbrj2G/Z0v3SDD/mlIj31ifdBF7ToKgNJCARBuhSaAV/5pF08IPIwvjr8kcJsWGXT86MNRAEQpRyMWJcxQEkgAxR/kK39nRDUnfkoG9O3XeVesHvcUrHnxdqxdZwEQ7WikpyB4jATyIRBm8SMupZTUjjoZD5PXgngLIFrxLUDylkYsMgq7+PdAGFP9qT0Pk3XvonadzwCUOH/ImixszMYCAlEVP1I9+vCE/p1bF7WbAQA2ErCJQJTFj7xL+8TzNQ6x59soAPkS5PhACURd/Ah+1+423KWyUQBSOe12Jl2I4geJNzdvwl0qGwUgldNuX9KFKn6QeHndq7hLZaMApHLa7Uq6kMUPEiteehF3sWpBBUsBCIok7fgiUOjiR9Ar1lIAwIGNBCIlYEPxP/38amne8HqkedvkjGcANs1GimKxofh37d4tMx76Xoqo758qBWB/JtwTMgEbih8p3vTAPfLGprfwMFYtyGApAEHSpC1HApPPGx/oV3odHXbT4T8f+YHUr3imm6Pp2U0BSM9cFzxTvPJ/+d8mFjyOux+dLz9Y9HjB47AhAAqADbOQghhQ/GF9pdcLPhT/vCce8zIk0X0pAImeXjuSY/EHNw9BW6IABE2U9vYiwOLfC4d1TygA1k1JcgJi8ds/lxQA++colhGy+OMxbRSAeMxTrKJk8YczXWFYpQCEQTXFNln88Zp8CkC85svqaFn8Vk9Pl8FRALrEwp1eCbD4vRKzoz8FwI55iHUULP7wpy8sDxSAsMimxC6LP94TTQGI9/wVNHoWf0HxB+KcAhAIxvQZYfEnY84pAMmYx0izYPFHilvC9EYB6IJuv9JSufC0MTL7qzOkbtZsWT1/Ya4tvme2PHjjdLlg9BlS1ied/zJxyvkXWfF9/ln/87DwW31dLF6PuygAnYAdMuBAufnSK+WZOQtk5pRr5JThI2TY4HLpW1qWa0cMKZfRx1fJHVddK8/OXSA3TrhCDu4/oJOFZD/EK/+0iycUPEl8pXfuzxcWPI4kBEAB6JjFUcceJ8vunycTa8+VPiXO/yqqtKSPXD7ufFl6/0OCsR1mEnuH4uf3+ZM3vRQAM6cTas6RebfO9HVa36+sLDf28nHnSVI3W/6MVxpP+8NeU6kXgLNPGi23XDY5b843TpgkeJXM25BlBpCTLX/Gi6f9wS+OVAvAkeWVctc1XwmMKk6Rp5iLZIEZLLAh5IKcChyG8JU/vBlItQBcM/7zgZPFRTK8agZuOGKDyAG5ROx2P3e84LcfkkB3pFYAcMX/jJEnBgpzjzG8aqKA9jyP2z1iRw6FjhvFn+aP+qLgn1oBqP3kyaKUCo0xCgiFFJqDkAwjZsQeknnXZln8rlHl1TG1AjC2+qS8wLkZjEJCQbnpa0MfxIqYCx0Liz+6GUitABw9dFgklFFQKKxInOXhBDEi1jxMBDKUxR8IRtdGUisAZX1KXUPKtyMKCwWWr52wxiM2xBiWfbd2WfwfkorqUWoFYFfb7qgY5/ygwFBouScW/UBMiK3QIbH4CzMDqRWADZveipw4Cg0FF7njbhwiFsTUzeHIdrP4I0O9n6PUCsBfm9ftByOKHSg4FF4UvnrygRgQS099ojjG4o+Ccvc+UisAK/7wQvdUQj6CwkMBhuymW/PwjRi67RDRARZ/16Cj3JteAVhbOAHABKMAUYh4HGWDT/iO0mdXvlj8XVGJfl9qBeCV11pkRcpEgMUffYHZ7jG1AoCJuW3ud2V3WxseFqzh1RiFGXYA8AFfYftxss9XfidC0R5PtQC0bNwgMx76XrTEu/CGwkSBdnEokF2wDR+BGMvDCIvfGV7UPVItAID9s+W/EixMPC5kQ4HiD28EHQNswnbQdr3a41d6vRKLpn/qBQCY8Y0zG0QAf3gDr9aIKYgGW7AZhK18bIAt/5hHPgTDG0sB6GBriwjg1RqF2xGW7zvYgC3fBgIaiOIH24DM0UzABCgAnYBioWLBdtpVkIcoXBSwX+cYCxt+xwc1DizBNCh7SbdTiPwoAPtQx4LFwt1nd+RPUcAoZK+OMQZjvY4Luj8YgmXQdmkvWAIUgC54YuFiAXdxKNJdKGQUtFun6IsxbvuH1Q/swDAs+7QbHAEKQDcssYCxkLs5HNluFDQK28kh+qCvU7+wj4MZ2IXth/aDIUAB6IEjFjIWdA9dIjmEwkaBd+cMx9Cnu+NR7QcrMIvKX5L8FCoXCoADeSxoLGyHbqEfRoGj0Pd1hH04tu/+qJ+DEVhF7Zf+8iNAAXDBDwsbC9xF11C7oNBR8Huc4DH27XleqHuwAaNC+adf/wQoAC7ZYYFjobvsHlo3FDwKHw2PQ3Pk0jCYgI3L7uxmGQEKgIcJwULHr7R6GBJKVxQ+WijGPRgFCzDxMIRduyBQyF0UAI/08SuteNXzOCxx3cEALBKXWMoSogD4mHC86qEAfAxNxBDkDgaJSCblSVAAfC4AFAAKwefw2A5Dzsg9tgkw8L0IUAD2wuHtCQoBBeFtVHx7I1fkHN8M7Iu80BFRAPKcARQECiNPM9YPR47I1fpAGaAnAhQAT7i67ozCQIF0fTT+e5Ebcox/JsxgXwIUgH2J+HyOAkGh+Bxu7TDkhNysDZCB5UWAApAXvr0Ho1Dw2fjee+P7DLkgp/hmYHfk//iTagAADWxJREFUNkRHAQh4FvDZOF41AzYbuTnkgFwid0yHkRKgAISAG6+aKKAQTEdiErEjh0ic0UlBCVAAQsKPAkIhhWQ+NLOIGbGH5oCGrSJAAQhxOlBIKKgQXQRqGrEi5kCN0liXBGzZSQEIeSZQUCiskN3kbR4xIta8DdFArAhQACKYLhQWCiwCV75cIDbE6GswB8WaAAUgoulDgaHQInLn2g1iQmyuB7BjoghQACKcThQaCi5Clz26QiyIqcdOPBg4AZsMUgAing0UHAovYrf7uUMMiGW/A9yRKgIUgAJMNwoPBVgA1zmX8I0Yck/4I9UEKAAFmn4UIAoxavfwCd9R+6U/OwlQAAo4LyhEFGRUIcAXfEblj372J2DbHgpAgWcEBYnCDDsM+ICvsP3QfrwIUAAsmC8UJgo0rFBgGz7Csk+78SVAAbBk7lCgKNSgw4FN2A7aLu0lgwAFwKJ5RKGiYIMKCbZgMyh7tJMfARtHUwAsmxUU7F0Lvp93VHf9aJ7AVt6GaCDRBCgAFk7vD3/xM5nyrdtl+3s7PEf3bmurTLpjuvzwyZ97HssB6SNAAbB0zp9+YbWMu+4qefbF37uOEH3P/srV8rs/PO96DDummwAFwOL5f2PTW3LlnbfJxNtvlgcee1SeMaLw6mstsn1Ha669sr4ltw/H0Ad9McbilFIbmq2JUwBsnZlOca3681r53k8flcnmbUHtl6fKCZeNz7Wzrpua24dj6NNpCB+SgCsCFABXmNiJBJJJgAKQzHllViTgigAFwBUmdiIB/wRsHkkBsHl2GBsJhEyAAhAyYJonAZsJUABsnh3GRgIhE6AAhAyY5tNNwPbsKQC2zxDjI4EQCVAAQoRL0yRgOwEKgO0zxPhIIEQCFIAQ4dJ0ugnEIXsKQBxmiTGSQEgEKAAhgaVZEogDAQpAHGaJMZJASAQoACGBpdl0E4hL9hSAuMwU4ySBEAhQAEKASpMkEBcCFIC4zBTjJIEQCFAAQoBKk+kmEKfsKQBxmi3GSgIBE6AABAyU5kggTgQoAHGaLcZKAgEToAAEDJTm0k0gbtlTAOI2Y4yXBAIkQAEIECZNkUDcCFAA4jZjjJcEAiRAAQgQJk2lm0Acs6cAxHHWGDMJBESAAhAQSJohgTgSoADEcdYYMwkERIACEBBImkk3gbhmTwGI68wxbhIIgAAFIACINEECcSVAAdhn5j5yWEbOGVsit0zrJ7PvOkAe+/5BUvfowWwxZIC5wxxiLs8ZUyKHHar2mW0+pQB0rIEB/ZVMmVgmD909QKZO7CsnjewtleXFUlaqOnrwLm4EMHeYQ8zl1Ev7yrx7DpQpE0oFcx1kLnG2RQEws3fIwUq+Pb2/nDu2j/QqZsEbJIm8YW7PrSnNzTXmPJFJekwq9QJQOaRIZn19gBxuXu2FWyoIYK4x55j7VCTcQ5LOAqBlZw/jY32oqEjkmkllcughzhiEW6IIYM7//QtlgjWQqMQ6J+Oidl2sfP1eZ5tJenzBWSXysaN6JSkl5uKBwL/+Sy/BGvAwZL+uVu9QeotTfM4CoCSRAoALQRedW+bEh8cTTmD8OUm+KKgca9dZALQ4qojEcPukucqPq8QxDJ0hB0igb1lGsBYCNGmPKe189u4oAFpJMgXgBJ76C7ccgRM+nsy14KZ2HQVAtPNpRI5izH4MO7w4ZhEz3LAIHHWkv7UQVjyB2XVx9u4sACL/kARu/fomMCmm5ItActeCesMJiKMAKCWJFADhRgIJJ6C0/otTio4CoLPORpyc2Hh8cyKvbNhI2v6YkroWtHKuXUcByGayjipi/xTvH+Er69r238k9qSTgZy3EAVR7e7tj7ToKwM7i3n/XIu1xSNhLjKtf3O2lO/smmEAS1wJq9rVla/7qNG2OAvDWot9tE9EvORmK2/Gnntsl21uzcQub8QZMYMs7WVn+XBJ/2z1Xs44L3FEAwFtrWS4J21p3aFm4aEfCsmI6Xgn85IkdsiOBy8BtzboSACU6cQKAhfL44p2y9s98KwAWaWx/fHm3PPlL76/+cWDltmZdCYDOFj2tRTueTsQBTOcY282VjTvve1c2vmUedD7Ax4kn8Oamdpl5z7uCNZC0ZFGrKrPjKTd5uRKAlqUr3lZa/s+Nwbj1eWerlutv3yrrWvipQNzmzm+8mOvrZmyVrdu0XxO2j1vbtHjtZjdBuhIAGNKiGnCfxLbpbS03GBF4oj6BbwaTOGF55PTEkvfkelP8mPM8zFg91O37fyThWgBEsj/HgKS2d1tF5vxoh1x27RaZ/d/b5dmVu6TJnBXgYmFSc056Xpg7zCHmcvbD22XiNZtlzsOt0pqHzseCmcoucRunawFo3lH2pIje4NZwXPttfDMri5bulDvvfVem3rhVLrxis9R+7m22GDLA3GEOMZeLluyUtzbpuC5L13GbV/83W1r7/srtANcCIMuXt2W1/NitYfYjARKInoC5APgoatWtZ/cCYCwa/aQAGA68kYCtBLTKzvcSmycBWF/f2GBOMf7mxQH7kkBSCFifh9Yvr69b9YKXOD0JAAwrJY/gno0ESMAyAkp5PkP3LABbW9+716Tt6jNG0483EiCBSAjoLdt27Z7l1ZVnAdiy/IUtorNzvTpifxIggTAJqPs2/2rNO149eBYAOFDZ9vvMBcGkf5qKVNlIIEfA5h+oRT+v/sjJlwCsW7rmdRH9MAywkQAJFJaA1nqun1d/RO1LADCwvS17h7nfZhpvJEAChSOwTe/SM/269y0Ary1b1SxZfadfxxxHAiQQAAFTg+t/vXKTX0u+BQAOm/pvu0e0/hMes5FAUglYnNdfcjWYR4B5CYD89E+7sip7fR7+OZQESMAngay0fxk16HN4blh+AmBMtNStWmIuQiw1D3kjARKIiIAW/QRqL193eQsAAti5Sy419/zlIAOBNxIIn4DesqutaHIQfgIRgI2/btyQzcqkIAKiDRKwiYCNseisunTDsuc2BhFbIAKAQFqWNDye1fo+PGYjARIIhwBqrHlJw6KgrAcmAAioZWPbDVokcf9DALmxkUChCWgtq1p2lH4lyDgCFQBZs2a3am+/2FwU3B5kkLRFAmknYC76tbapzGe9/LEPN8yCFQDjsWnpqj9ms/oio1Zt5ilvJBBbArYEjlrKtuvxr9c9ty7omAIXAAS4funKxaL1BKNaWTxnIwES8EcgV0OmlnI15c9Ej6NCEQB4bF7S+GMl+mo8ZiMBEvBHADWEWvI32nlUaAIA1011K+dIVt+Mx2wkQAIeCZjaydWQx2FeuocqAAikaUnjt81FwUCvXMIuGwmESaCQtk29mA/T9DTUTthxhC4ASKC5vvFuczHgSlzMwHM2EiCBrgmYym83tTK+qa4xkt+piUQAkGpLXcO8bDZ7nlE3fkQIIGwksA8Bc8GvVUv7uPX1jY/tcyi0p5EJADLIXcnU2VNF9BY8ZyMBEnifgDk7flMpOTmIL/i8b9Hdz0gFACE1L1m1SlT78UYE1uA5GwnYRiD6ePQalWmrblrcGHlNRC4AgNu0ePUrTRvaThSd/Q/zlkBjHxsJpI0A1r5p30EtoCYKkX9BBCCX6Jo1u5vqV95kTnvGmLOBxP/T0VzO/EECHxDQG7D2m+sbb8Cv0H+wO+IHhROAjkTN1c5f7pDsJ4wS/tA0ng10cOFdMglgjZtFPr99p/4Y1n6hsyy4AADAm3Wr3jBK+IWs1qOEf2MQSNgKRCBUt1p+jzXeXNdw+fo8/pBnkDFaIQB7Elq/ZOWKph2lH89q+ZIRgq179vOeBGJNQGuzlvW0pvqGEVjjNuVilQDkwCxf3tZS3/BdybQONc+/bj4eedvc80YCsSOQW7tafwNr2Zzu4xd7srYlYZ8AdBBqWrx2c1Ndw+3txbsrdDZ7nXnv1NJxiHckYDkB/aoW/UWs3ab6xhlYy7YGbK0A7AH22i/WtDYvWTmreWPbEVktnzequnbPMd6TQJAE8rWFtZnN6glNfRs/2lzX+ADWbr42wx5vvQB8AMB8bGjeGjzSXN9w7M627BFa5/4dUuB/IOEDf3xAAi4ImKL/m1mLt2FNYm22LGlcID+VdhdDregSHwHohGvDspWvNtc33mbeIgzNajVaRN8v5gprpy58SALhEdDyPNYc1l5zfcNHm+sbZ2JNhucwPMuxFIDOOFrqVzzVVNd4bVN9w/FtRbv7ZrNyqtbZW02fJ80nCa+be95IwD8BrbGGnjSv9F/D2sIaM2ttONYc1p5/w3aMjL0AdMaI91wtSxqWN9evvLOpruHspvrGwaK2H9yus6cbxZ6mtf6BmcjlouX3RhxeNs/NhUXNLyZ1hpiqx3qLFlmPtZBbE6J/ax4/lDUfQ2dxZmnWDtYQ1lJzfcMdWFtYY0lClCgB6GpicAV2ff3K3zTVNd7XXN94RXN9w6lN5myhqb7x6Ob6xgqz/6CmugbFlkYGjQc11zWUYy00YU3UNZ7WVN84ucV8DN2CM0vzSVRXaypJ+xIvAEmaLOZCAkEToAAETZT2SCBGBCgAMZoshhoOgTRbpQCkefaZe+oJUABSvwQIIM0EKABpnn3mnnoCFIDUL4F0A0h79v8PAAD//0/xh8kAAAAGSURBVAMAdyJKpk5gwJcAAAAASUVORK5CYII=';
(async()=>{const cl=window.claude;try{const dk=cl&&cl.use?await cl.use('desktop'):null;if(dk&&dk.app&&dk.app.dock)await dk.app.dock.setIcon(APPICON)}catch(e){}})();
(async()=>{const cl=window.claude;try{AI=cl&&cl.use?await cl.use('sample'):null}catch(e){AI=null}if(AI){try{const lm=await AI.limits();if(!lm||!lm.tools){}}catch(e){}}render()})();
(async()=>{const cl=window.claude;
  try{const d=cl&&cl.use?await cl.use('dictation'):null;if(d){DICT.d=d;const mic=$('#mic');mic.hidden=false;let on=false;
    d.onFinal(({text})=>{if(S.capNote||!AI){const i=$('#capin');i.value=(i.value?i.value+' ':'')+text;i.dispatchEvent(new Event('input',{bubbles:true}));return}DICT.text=(DICT.text?DICT.text+' ':'')+text;dictDraw()});
    d.onPartial&&d.onPartial(({text})=>{if(S.capNote||!AI)return;DICT.part=text;dictDraw()});
    d.onState(({state})=>{const was=on;on=state==='listening';mic.classList.toggle('on',on);if(on&&!was&&!S.capNote&&AI){DICT.text='';DICT.part='';DICT.items=null;DICT.open=true;dictDraw()}if(was&&!on&&!S.capNote&&AI){DICT.part='';setTimeout(dictRun,300)}});
    mic.addEventListener('click',()=>{if(on){d.stop().catch(()=>{})}else{d.start().catch(err=>{if(String(err&&err.message||err).includes('not_granted'))mic.hidden=true})}});
  }}catch(e){}
})();
document.addEventListener('keydown',e=>{const t=e.target;
  if(t.classList&&t.classList.contains('tedit')){if(e.key==='Enter'){e.preventDefault();saveEdit(t.dataset.id,t.value)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();S.edit=null;forget(t.id);render()}return}
  if(e.key==='Escape'&&MS.size&&!(t.closest&&t.closest('input,textarea,[contenteditable]'))){MS.clear();render()}},true);
document.addEventListener('input',e=>{const t=e.target;if(!t.classList||!t.classList.contains('tedit'))return;const c=document.getElementById('tchips-'+t.dataset.id);if(!c)return;const i=item(t.dataset.id);const ch=i?qaChips(editParse(i,t.value).r):[];c.textContent=ch.length?'Wordt: '+ch.join(' · '):'Enter bewaart, Esc annuleert.'});
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='d-title')return;const c=document.getElementById('tchips-d'),i=item(t.dataset.id);if(!c||!i)return;const ch=qaChips(editParse(i,t.value).r);c.hidden=!ch.length;c.textContent=ch.length?'Wordt: '+ch.join(' · ')+'. Enter bewaart.':''});
document.addEventListener('focusout',e=>{const t=e.target;if(!t.classList||!t.classList.contains('tedit'))return;setTimeout(()=>{if(t.isConnected&&S.edit===t.dataset.id&&document.activeElement!==t)saveEdit(t.dataset.id,t.value)},120)});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='Enter'||e.shiftKey||e.isComposing||!t.dataset||!t.dataset.bl||t.readOnly)return;
  const v=t.value,c=t.selectionStart,ls=v.lastIndexOf('\n',c-1)+1,line=v.slice(ls,c),m=line.match(/^(\s*)([-•*])\s*/);if(!m)return;e.preventDefault();
  let nv,pos;if(!line.slice(m[0].length).trim()){nv=v.slice(0,ls)+v.slice(c);pos=ls}else{const ins='\n'+m[1]+m[2]+' ';nv=v.slice(0,c)+ins+v.slice(t.selectionEnd);pos=c+ins.length}
  t.value=nv;t.setSelectionRange(pos,pos);if(t.id)drafts[t.id]=nv});
document.addEventListener('focusin',e=>{const t=e.target;if(t.dataset&&t.dataset.bl&&!t.readOnly&&!t.value){t.value='• ';t.setSelectionRange(2,2)}});
document.addEventListener('focusout',e=>{const t=e.target;if(t.dataset&&t.dataset.bl&&/^[\s•-]*$/.test(t.value)&&t.value){t.value=''}},true);
document.addEventListener('change',e=>{if(e.target.id!=='bulkproj'||!e.target.value)return;const v=e.target.value,ids=[...MS];ids.forEach(id=>patch('items',id,{project:v}));toast(ids.length+' taken naar '+pname(proj(v))+'.');MS.clear();render()});
}
