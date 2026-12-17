const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const fmtD=s=>s?pd(s).toLocaleDateString('nl-NL',{day:'numeric',month:'short'}):'';
const daysTo=s=>{if(!s)return null;const t=new Date();t.setHours(0,0,0,0);return Math.round((pd(s)-t)/DAY)};
const WD={zo:0,zondag:0,sunday:0,ma:1,maandag:1,monday:1,di:2,dinsdag:2,tuesday:2,wo:3,woensdag:3,wednesday:3,do:4,donderdag:4,thursday:4,vr:5,vrijdag:5,friday:5,za:6,zaterdag:6,saturday:6};
function nextDate(rep,from,incl){
  const r=String(rep||'').toLowerCase(),base=from?pd(from):new Date(),today=new Date();today.setHours(0,0,0,0);base.setHours(0,0,0,0);
  const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
  const addM=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth()+n,1);x.setDate(Math.min(d.getDate(),new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return x};
  const days=Object.keys(WD).filter(k=>new RegExp('(^|[^a-z])'+k+'([^a-z]|$)').test(r)).map(k=>WD[k]);
  let m,step=null,anch=true;
  if(/1st|eerste/.test(r)&&days.length)step=d=>{const x=new Date(d.getFullYear(),d.getMonth()+1,1);while(x.getDay()!==days[0])x.setDate(x.getDate()+1);return x};
  else if(/werkdag|weekday/.test(r))step=d=>{let x=add(d,1);while(x.getDay()===0||x.getDay()===6)x=add(x,1);return x};
  else if(days.length&&!/\d+\s*(week|weken|weeks)/.test(r))step=d=>{let x=add(d,1);while(!days.includes(x.getDay()))x=add(x,1);return x};
  else if(m=r.match(/(\d+)\s*(maand|maanden|month|months)/)){const n=+m[1];anch=false;step=d=>addM(d,n)}
  else if(/maand|month/.test(r)){anch=false;step=d=>addM(d,1)}
  else if(m=r.match(/(\d+)\s*(week|weken|weeks)/)){const n=+m[1];anch=false;step=d=>add(d,7*n)}
  else if(/week/.test(r)){anch=false;step=d=>add(d,7)}
  else if(m=r.match(/(?:elke|every)\s+(\d+)(?:e|ste|de|th|st|nd|rd)?(?![\d]|\s*(dag|dagen|day|days))/)){const n=+m[1];step=d=>{let x=new Date(d.getFullYear(),d.getMonth(),n);if(x<=d)x=new Date(d.getFullYear(),d.getMonth()+1,n);return x}}
  else if(m=r.match(/(\d+)\s*(dag|dagen|day|days)/)){const n=+m[1];anch=false;step=d=>add(d,n)}
  else if(/dag|day|daily/.test(r))step=d=>add(d,1);
  if(!step)return null;
  if(incl&&!anch)return ymd(today);
  if(incl){base.setTime(today.getTime());base.setDate(base.getDate()-1)}
  let x=step(base),g=0;while((incl?x<today:x<=today)&&g++<800)x=step(x);return ymd(x);
}
const sorter=(a,b)=>((a.pri||4)-(b.pri||4))||((a.plan||'9999')<(b.plan||'9999')?-1:(a.plan||'9999')>(b.plan||'9999')?1:0)||(a.createdAt||0)-(b.createdAt||0);

const stats=()=>S.meta.find(m=>m.id==='stats')||{id:'stats',days:{}};
const base=()=>S.meta.find(m=>m.id==='streak')||{dailyGoal:5,weeklyGoal:30,daily:0,dailyUntil:'2000-01-01',weekly:0,weeklyUntil:'2000-01-01',workdays:[1,2,3,4,5]};
const cnt=d=>(stats().days||{})[d]||0;
async function bump(n){const st=stats(),d={...(st.days||{})};d[TODAY()]=Math.max(0,(d[TODAY()]||0)+n);await save('meta',{...st,id:'stats',days:d})}
const wkStart=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const wkCount=ws=>{let n=0;for(let k=0;k<7;k++){const x=new Date(ws);x.setDate(x.getDate()+k);n+=cnt(ymd(x))}return n};
function streaks(){const b=base(),wd=b.workdays||[1,2,3,4,5],today=TODAY();let d=new Date();d.setHours(0,0,0,0);let ds=0;
  for(let g=0;g<800;g++){const k=ymd(d);if(k<=b.dailyUntil){ds+=b.daily;break}if(cnt(k)>=b.dailyGoal)ds++;else if(k!==today&&wd.includes(d.getDay())&&!(typeof inVak==='function'&&inVak(k)))break;d.setDate(d.getDate()-1)}
  let ws=wkStart(new Date()),cur=ymd(ws),w=0;for(let g=0;g<500;g++){const k=ymd(ws);if(k<=b.weeklyUntil){w+=b.weekly;break}if(wkCount(ws)>=b.weeklyGoal)w++;else if(k!==cur&&!(typeof inVak==='function'&&[0,1,2,3,4].some(n=>{const x=new Date(ws);x.setDate(x.getDate()+n);return inVak(ymd(x))})))break;ws.setDate(ws.getDate()-7)}
  return {ds,w,today:cnt(today),week:wkCount(wkStart(new Date())),b}}

const MON=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'],MONL={januari:0,februari:1,maart:2,april:3,mei:4,juni:5,juli:6,augustus:7,september:8,oktober:9,november:10,december:11,mar:2,maa:2,oct:9};
const FULLDAYS={maandag:1,dinsdag:2,woensdag:3,donderdag:4,vrijdag:5,zaterdag:6,zondag:0};
const SHORTDAYS={ma:1,di:2,wo:3,do:4,vr:5,za:6,zo:0};
const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function nextWd(n){const d=new Date();d.setHours(0,0,0,0);do{d.setDate(d.getDate()+1)}while(d.getDay()!==n);return ymd(d)}
function parseDate(str){const s=str.toLowerCase().trim(),d=new Date();d.setHours(0,0,0,0);let m;
  if(s==='vandaag')return ymd(d);if(s==='morgen'){d.setDate(d.getDate()+1);return ymd(d)}if(s==='overmorgen'){d.setDate(d.getDate()+2);return ymd(d)}
  if(s==='volgende week')return nextWd(1);if(FULLDAYS[s]!=null)return nextWd(FULLDAYS[s]);if(m=s.match(/^op\s+(ma|di|wo|do|vr|za|zo)$/))return nextWd(SHORTDAYS[m[1]]);
  if(m=s.match(/^(\d{1,2})[-\/](\d{1,2})(?:[-\/](\d{2,4}))?$/)){let y=m[3]?+m[3]:d.getFullYear();if(y<100)y+=2000;let x=new Date(y,+m[2]-1,+m[1]);if(!m[3]&&x<d)x=new Date(y+1,+m[2]-1,+m[1]);return ymd(x)}
  if(m=s.match(/^(\d{1,2})\s+([a-z]+)$/)){const mi=MON.indexOf(m[2].slice(0,3))>=0?MON.indexOf(m[2].slice(0,3)):MONL[m[2]];if(mi==null||mi<0)return null;let x=new Date(d.getFullYear(),mi,+m[1]);if(x<d)x=new Date(d.getFullYear()+1,mi,+m[1]);return ymd(x)}
  return null}
const DATEPAT="vandaag|overmorgen|morgen|volgende week|maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|op (?:ma|di|wo|do|vr|za|zo)|\\d{1,2}[-\\/]\\d{1,2}(?:[-\\/]\\d{2,4})?|\\d{1,2} (?:jan|feb|mrt|maart|apr|april|mei|jun|juni|jul|juli|aug|augustus|sep|september|okt|oktober|nov|november|dec|december|januari|februari)";
function parseQuick(raw){let t=' '+raw+' ';const r={};Object.defineProperty(r,'hits',{value:[],enumerable:false});let m;
  if(m=t.match(/\s(?:elke|every)\s.*?(?=\s[#@]|\sp[1-4]\s|\sdeadline\s|\s$)/i)){const rp=m[0].trim();if(nextDate(rp,null,true)){r.repeat=rp;r.hits.push(m[0].trim());t=t.replace(m[0],' ')}}
  if(m=t.match(new RegExp('\\sdeadline\\s+('+DATEPAT+')(?=\\s)','i'))){const d=parseDate(m[1]);if(d){r.due=d;r.hits.push(m[0].trim());t=t.replace(m[0],' ')}}
  if(m=t.match(/\sp([1-4])(?=\s)/i)){r.pri=+m[1];r.hits.push(m[0].trim());t=t.replace(m[0],' ')}
  if(m=t.match(/\s#([^\s#@]+)(?=\s)/)){const q=norm(m[1]);
      const L=S.projects.filter(x=>x.status!=='klaar').map(x=>({x,n:norm(x.name),i:norm(x.id)}));const pX=L.find(o=>o.n===q)||L.find(o=>o.n.startsWith(q))||L.find(o=>o.n.includes(q)||o.i.includes(q));if(pX){r.project=pX.x.id;r.hits.push(m[0].trim());t=t.replace(m[0],' ')}}
  t=t.replace(/\s@([^\s#@]+)(?=\s)/g,(all,l)=>{r.hits.push(all.trim());const k=l.toLowerCase();if(k==='next'){r.next=true}else if(k==='wacht'||k==='waiting'||k==='wachtop'){r.wait='waiting'}else if(k==='delegated'||k==='gedelegeerd'){r.wait=r.wait||'delegated'}else{r.person=l.charAt(0).toUpperCase()+l.slice(1);r.wait=r.wait||'delegated'}return ' '});
  if(m=t.match(/\s(?:om\s+)?(\d{1,2})[:.](\d{2})(?=\s)/i)){r.time=pad(+m[1])+':'+m[2];r.hits.push(m[0].trim());t=t.replace(m[0],' ')}else if(m=t.match(/\som\s+(\d{1,2})(?:u|\s?uur)?(?=\s)/i)){r.time=pad(+m[1])+':00';r.hits.push(m[0].trim());t=t.replace(m[0],' ')}
  if(m=t.match(/\s(?:voor\s+)?(\d{1,2})u(\d{2})(?=\s)/i)){r.dur=+m[1]*60+ +m[2];r.hits.push(m[0].trim());t=t.replace(m[0],' ')}
  else if(m=t.match(/\s(?:voor\s+)?(\d{1,2}(?:[.,]\d{1,2})?)\s?(?:u|uur|h)(?=\s)/i)){r.dur=Math.round(parseFloat(m[1].replace(',','.'))*60);r.hits.push(m[0].trim());t=t.replace(m[0],' ')}
  else if(m=t.match(/\s(?:voor\s+)?(\d{1,3})\s?(?:m|min|minuten)(?=\s)/i)){r.dur=+m[1];r.hits.push(m[0].trim());t=t.replace(m[0],' ')}
  if(r.dur!=null&&!(r.dur>=5&&r.dur<=720))delete r.dur;
  if(m=t.match(new RegExp('\\s('+DATEPAT+')(?=\\s)','i'))){const d=parseDate(m[1]);if(d){r.plan=d;r.hits.push(m[0].trim());t=t.replace(m[0],' ')}}
  if(r.repeat&&!r.plan)r.plan=nextDate(r.repeat,null,true);
  r.title=t.replace(/\s+/g,' ').trim();return r}
function qaChips(r){const c=[];if(r.project)c.push(pname(proj(r.project)));if(r.plan)c.push(fmtD(r.plan)+(r.time?' '+r.time:''));else if(r.time)c.push(r.time);if(r.due)c.push('deadline '+fmtD(r.due));if(r.dur)c.push(durL(r.dur));if(r.repeat)c.push(r.repeat);if(r.pri)c.push('p'+r.pri);if(r.person)c.push((r.wait==='waiting'?'wacht op ':'bij ')+r.person);else if(r.wait)c.push(WAIT[r.wait]);if(r.next)c.push('@next');return c}

const MIGR_PRI={};
let migrating=false;
async function migrate(){if(migrating||!db||S.meta.find(m=>m.id==='migr-pri'))return;migrating=true;
  for(const [id,p] of Object.entries(MIGR_PRI)){const i=S.items.find(x=>x.id===id);if(i&&i.pri==null)await save('items',{...i,pri:p},true)}
  for(const i of S.items.filter(x=>x.kind==='uitgezet'&&!x.wait))await save('items',{...i,wait:'delegated'},true);
  await save('meta',{id:'migr-pri',at:Date.now()});migrating=false}
