/* Notitie-editor: één modus zoals Notion. Opslag blijft markdown (NB.body). */
const ED={el:null,md:'',pal:{open:false,items:[],sel:0,mode:'',q:'',node:null,start:0,key:''},tb:{range:null,menu:'',ai:null,aiText:'',busy:false,md:''}};
const ED_BLOCK=/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|PRE)$/,ED_INNER=/^(P|DIV|UL|OL|H\d|PRE|BLOCKQUOTE|TABLE|HR)$/;
function edHtml(md){
  const d=document.createElement('div');d.innerHTML=String(md||'').trim()?mdRender(md):'<p><br></p>';
  d.querySelectorAll('li.ck').forEach(li=>{const on=li.classList.contains('dn'),box=li.querySelector(':scope>.box2'),sp=box&&box.nextElementSibling;li.removeAttribute('class');li.dataset.ck=on?'1':'0';if(box)box.remove();if(sp&&sp.tagName==='SPAN'){while(sp.firstChild)li.insertBefore(sp.firstChild,sp);sp.remove()}});
  d.querySelectorAll('a').forEach(a=>{a.contentEditable='false';if(a.classList.contains('t'))a.textContent=a.textContent.replace(/^[☐☑]\s*/,'')});
  d.querySelectorAll('img').forEach(i=>i.removeAttribute('data-zoom'));
  d.querySelectorAll('.tblw').forEach(w=>{const t=w.querySelector('table');if(t)w.replaceWith(t)});
  d.querySelectorAll('h2,h3,h4,h5').forEach(h=>{const n=h.nextElementSibling;if(!n||(/^H\d$/.test(n.tagName)&&+n.tagName[1]<=+h.tagName[1])){const p=document.createElement('p');p.appendChild(document.createElement('br'));h.after(p)}});
  d.querySelectorAll('li').forEach(li=>{if(!li.firstChild||(li.firstElementChild&&/^(UL|OL)$/.test(li.firstChild.tagName||'')))li.insertBefore(document.createElement('br'),li.firstChild)});
  return d.innerHTML}
function edInline(n){let s='';
  for(const c of n.childNodes){
    if(c.nodeType===3){s+=c.nodeValue.replace(/ /g,' ').replace(/​/g,'');continue}
    if(c.nodeType!==1)continue;const t=c.tagName;
    if(t==='BR'){s+='\n';continue}
    if(t==='UL'||t==='OL')continue;
    if(t==='SPAN'&&c.classList.contains('lgap')){s+='\n\u0001';continue}
    if(t==='A'&&c.classList.contains('al')){s+=c.getAttribute('href')||c.textContent;continue}
    if(t==='A'&&c.classList.contains('ximg')){s+=`![${(c.dataset.alt||'').replace(/[\[\]]/g,'')}](${c.dataset.src||''})`;continue}
    if(t==='A'&&c.classList.contains('wl')){const lab=c.textContent.replace(/^[☐☑]\s*/,'').replace(/[\]|]/g,'').trim();
      if(c.classList.contains('new'))s+=`[[${c.dataset.k||lab}]]`;
      else if(c.classList.contains('p'))s+=`[[p:${(c.getAttribute('href')||'').replace('#p-','')}|${lab}]]`;
      else s+=`[[${c.classList.contains('t')?'t':'n'}:${c.dataset.id}|${lab}]]`;continue}
    if(t==='SPAN'&&c.classList.contains('mdl0')){s+=`[${edInline(c)}](${c.dataset.href||''})`;continue}
    if(t==='A'){const h=c.getAttribute('href')||'';s+=h?`[${edInline(c)}](${h})`:edInline(c);continue}
    if(t==='IMG'){s+=`![${(c.alt||'').replace(/[\[\]]/g,'')}](${c.getAttribute('src')})`;continue}
    if(t==='U'){const x=edInline(c);s+=x.trim()?'<u>'+x+'</u>':x;continue}
    const w={B:'**',STRONG:'**',I:'*',EM:'*',S:'~~',STRIKE:'~~',DEL:'~~',MARK:'==',CODE:'`'}[t];
    if(w){const m=edInline(c).match(/^(\s*)([\s\S]*?)(\s*)$/);const v=w==='*'&&(/\*$/.test(s)||/^\*/.test(m[2]))&&!/_/.test(m[2])?'_':w;s+=m[2]?m[1]+v+m[2]+v+m[3]:m[1]+m[3];continue}
    s+=edInline(c)}
  return s}
function edMd(root){const out=[];
  const list=(l,lvl)=>{let k=0;const r=[];
    for(const li of l.children){
      if(li.tagName==='UL'||li.tagName==='OL'){r.push(...list(li,lvl+1));continue}
      if(li.tagName!=='LI')continue;k++;
      const pre=l.tagName==='OL'?k+'. ':li.dataset.ck!=null?`- [${li.dataset.ck==='1'?'x':' '}] `:'- ';
      const ind='  '.repeat(lvl),txt=edInline(li).split('\n').map(x=>x.trim()).filter(Boolean);
      r.push(ind+pre+(txt[0]||'').replace(/\u0001/g,''));txt.slice(1).forEach(x=>{if(x[0]==='\u0001'){x=x.slice(1).trim();if(!x)return;r.push('')}r.push(ind+'  '+x)});
      for(const sub of li.children)if(sub.tagName==='UL'||sub.tagName==='OL')r.push(...list(sub,lvl+1))}
    return r};
  const block=b=>{
    if(b.nodeType===3){const t=b.nodeValue.trim();if(t)out.push(t);return}
    if(b.nodeType!==1)return;const t=b.tagName;
    if(/^H[1-6]$/.test(t)){const x=edInline(b).replace(/\n/g,' ').trim();if(x)out.push('#'.repeat(Math.max(1,Math.min(4,+t[1]-1)))+' '+x);return}
    if(t==='UL'||t==='OL'){const r=list(b,0);if(r.length)out.push(r.join('\n'));return}
    if(t==='BLOCKQUOTE'){const icon=b.classList.contains('callout')?b.dataset.icon||'':'';let x=[...b.childNodes].some(c=>c.nodeType===1&&ED_INNER.test(c.tagName))?edMd(b):edInline(b).replace(/^\n+|\n+$/g,'');
      if(icon)x=b.dataset.inl==='1'&&x&&!/^(#|[-*] |\d+[.)] |>|```|\|)/.test(x)?icon+' '+x:icon+(x?'\n\n'+x:'');
      if(x.trim())out.push(x.split('\n').map(l=>l?'> '+l:'>').join('\n'));return}
    if(t==='PRE'){out.push('```'+(b.dataset.lang||'')+'\n'+b.textContent.replace(/\n$/,'')+'\n```');return}
    if(t==='TABLE'){const rows=[...b.rows].map(r=>'| '+[...r.cells].map(c=>edInline(c).replace(/\n/g,' ').replace(/\|/g,'/').trim()).join(' | ')+' |');if(rows.length){rows.splice(1,0,'|'+' --- |'.repeat(b.rows[0].cells.length))}out.push(rows.join('\n'));return}
    if(t==='HR'){out.push('---');return}
    if(t==='IMG'){out.push(edInline({childNodes:[b]}));return}
    if((t==='DIV'||t==='P')&&[...b.children].some(c=>/^(P|DIV|UL|OL|H\d|PRE|BLOCKQUOTE|TABLE|HR)$/.test(c.tagName))){[...b.childNodes].forEach(block);return}
    const x=edInline(b).replace(/^\n+|\n+$/g,'');if(x.trim())out.push(x)};
  [...root.childNodes].forEach(block);return out.join('\n\n').replace(/\u0001/g,'')}
/* koppelen aan render */
function edSaveSel(el){const s=getSelection();if(!s.rangeCount||!el.contains(s.anchorNode))return null;const r=s.getRangeAt(0);return {a:r.startContainer,ao:r.startOffset,b:r.endContainer,bo:r.endOffset,y:el.closest('.mdl')?el.closest('.mdl').scrollTop:scrollY}}
function edAttach(old,sel){
  const ph=document.getElementById('ned');if(!ph){ED.el=null;edPalClose();return}
  if(old&&old.dataset.id===ph.dataset.id){ph.replaceWith(old);ED.el=old;
    if(NB.body!==ED.md){old.innerHTML=edHtml(NB.body);ED.md=NB.body;edEmpty()}
    else if(sel){try{old.focus({preventScroll:true});getSelection().setBaseAndExtent(sel.a,sel.ao,sel.b,sel.bo);const m=old.closest('.mdl');if(m)m.scrollTop=sel.y;else scrollTo(scrollX,sel.y)}catch(e){}}
    return}
  ED.el=ph;ph.contentEditable='true';ph.innerHTML=edHtml(NB.body);ED.md=NB.body;edEmpty();
  try{document.execCommand('defaultParagraphSeparator',false,'p');document.execCommand('styleWithCSS',false,false)}catch(e){}
  if(!NB.body.trim()&&!(note(NB.id)||{}).title){}else if(!NB.body.trim())setTimeout(()=>{if(ED.el===ph)edCaret(ph.firstElementChild||ph,true)},0)}
function edEmpty(){if(ED.el)ED.el.classList.toggle('empty',!ED.el.textContent.trim()&&!ED.el.querySelector('img,hr,table,li'))}
function edChanged(){if(!ED.el)return;edEmpty();const md=edMd(ED.el);ED.md=md;if(md!==NB.body){NB.body=md;NB.dirty=true;noteSaveSoon()}}
/* hulpjes */
function edCaret(node,start){const r=document.createRange();r.selectNodeContents(node);r.collapse(!!start);const s=getSelection();s.removeAllRanges();s.addRange(r)}
function edBlockOf(n){while(n&&n!==ED.el){if(n.nodeType===1&&ED_BLOCK.test(n.tagName)&&(n.parentNode===ED.el||n.tagName==='LI'||n.parentNode.tagName==='BLOCKQUOTE'))return n;n=n.parentNode}return null}
function edCur(){const s=getSelection();return s.rangeCount&&ED.el&&ED.el.contains(s.anchorNode)?edBlockOf(s.anchorNode):null}
function edTopOf(b){while(b&&b.parentNode!==ED.el)b=b.parentNode;return b}
function edAtStart(b){const s=getSelection();if(!s.rangeCount||!s.isCollapsed)return false;const r=document.createRange();r.setStart(b,0);r.setEnd(s.anchorNode,s.anchorOffset);const f=r.cloneContents();return !f.textContent.length&&!f.querySelector('img')}
function edMove(from,to){while(from.firstChild){const c=from.firstChild;if(c.nodeType===1&&/^(UL|OL)$/.test(c.tagName)&&to.tagName!=='LI'){from.removeChild(c);continue}to.appendChild(c)}if(!to.firstChild)to.appendChild(document.createElement('br'))}
function edSetBlock(b,k){if(!b)return null;let n;const top=b.tagName==='LI'?b:b;
  const tag={p:'P',h1:'H2',h2:'H3',h3:'H4',q:'BLOCKQUOTE',callout:'BLOCKQUOTE',code:'PRE'}[k];
  if(tag){n=document.createElement(tag);if(k==='code'){n.textContent=b.textContent||'';if(!n.textContent)n.appendChild(document.createElement('br'))}else if(k==='q'||k==='callout'){const p=document.createElement('p');edMove(b,p);n.appendChild(p);if(k==='callout'){n.className='callout';n.dataset.icon='💡';n.dataset.inl='1'}}else edMove(b,n);
    if(b.tagName==='LI'){const l=b.parentNode,after=[...l.children].slice([...l.children].indexOf(b)+1);const sub=[...b.children].filter(c=>/^(UL|OL)$/.test(c.tagName));
      let anchor=l;while(anchor.parentNode!==ED.el)anchor=anchor.parentNode;
      if(!after.length&&l.children.length===1){anchor===l?l.replaceWith(n):(b.remove(),anchor.after(n))}
      else{const rest=document.createElement(l.tagName);after.forEach(x=>rest.appendChild(x));b.remove();if(anchor===l){l.after(n);if(rest.children.length)n.after(rest);if(!l.children.length)l.remove()}else{anchor.after(n);if(rest.children.length)n.after(rest)}}
      sub.forEach(x=>n.after(x))}
    else b.replaceWith(n);return n}
  const lt=k==='ol'?'OL':'UL';
  if(b.tagName==='LI'){if(k==='ck')b.dataset.ck=b.dataset.ck||'0';else delete b.dataset.ck;
    if(b.parentNode.tagName!==lt){const l=b.parentNode,nl=document.createElement(lt);l.parentNode.insertBefore(nl,l);[...l.children].forEach(x=>nl.appendChild(x));l.remove()}return b}
  const li=document.createElement('li');if(k==='ck')li.dataset.ck='0';edMove(b,li);
  const prev=b.previousElementSibling,next=b.nextElementSibling;
  if(prev&&prev.tagName===lt){prev.appendChild(li);b.remove();if(next&&next.tagName===lt){[...next.children].forEach(x=>prev.appendChild(x));next.remove()}}
  else if(next&&next.tagName===lt){next.insertBefore(li,next.firstChild);b.remove()}
  else{const l=document.createElement(lt);l.appendChild(li);b.replaceWith(l)}
  return li}
function edIndent(li,out){const s=edSaveSel(ED.el);const l=li.parentNode;
  if(!out){const prev=li.previousElementSibling;if(!prev||prev.tagName!=='LI')return;let sub=[...prev.children].find(c=>/^(UL|OL)$/.test(c.tagName)&&c===prev.lastElementChild);if(!sub){sub=document.createElement(l.tagName);prev.appendChild(sub)}sub.appendChild(li)}
  else{const pl=l.parentNode;if(!pl||pl.tagName!=='LI')return;const after=[...l.children].slice([...l.children].indexOf(li)+1);if(after.length){let sub=[...li.children].find(c=>/^(UL|OL)$/.test(c.tagName));if(!sub){sub=document.createElement(l.tagName);li.appendChild(sub)}after.forEach(x=>sub.appendChild(x))}pl.after(li);if(!l.children.length)l.remove()}
  if(s)try{getSelection().setBaseAndExtent(s.a,s.ao,s.b,s.bo)}catch(e){}edChanged()}
const edLastIn=b=>{let n=b.nextSibling;while(n){if(n.nodeType===1&&n.tagName!=='BR')return false;if(n.nodeType===3&&n.nodeValue.trim())return false;n=n.nextSibling}return true};
/* een blok uit een citaat of callout halen: vooraan met Backspace, achteraan met Enter op een lege regel */
function edLift(b,after){const q=b.parentNode;if(after)while(b.nextSibling)b.nextSibling.remove();if(after)q.after(b);else q.before(b);if(!q.textContent.trim()&&!q.querySelector('img,hr,table,li'))q.remove();if(!b.firstChild)b.appendChild(document.createElement('br'));edCaret(b,true);edChanged()}
function edFromHtml(html){const t=document.createElement('template');t.innerHTML=html;return t.content}
function edLinkNode(k,id,lab){const f=edFromHtml(edHtml(`[[${k}:${id}|${String(lab).replace(/[\]|]/g,'')}]]`));const a=f.querySelector('a');return a||document.createTextNode(lab)}
function edInsertNode(node){const s=getSelection();if(!s.rangeCount)return;const r=s.getRangeAt(0);r.deleteContents();r.insertNode(node);const sp=document.createTextNode(' ');node.after(sp);const r2=document.createRange();r2.setStart(sp,1);r2.collapse(true);s.removeAllRanges();s.addRange(r2)}
function edInsertBlocks(md,after){const f=edFromHtml(edHtml(md));const nodes=[...f.childNodes];let ref=after?edTopOf(after):ED.el.lastChild;
  if(ref){ref.after(f)}else ED.el.appendChild(f);const last=nodes[nodes.length-1];if(last&&last.nodeType===1)edCaret(last,false);edChanged()}
/* sneltoetsen aan het begin van een regel */
const ED_SHORT={'#':'h1','##':'h2','###':'h3','-':'ul','*':'ul','1.':'ol','[]':'ck','[ ]':'ck','>':'q','```':'code'};
function edShortcut(){const s=getSelection(),b=edCur();if(!b||!s.isCollapsed)return false;const n=s.anchorNode;if(n.nodeType!==3)return false;
  const r=document.createRange();r.setStart(b,0);r.setEnd(n,s.anchorOffset);const before=r.toString();
  if(before==='---'&&b.tagName!=='LI'){const hr=document.createElement('hr'),p=document.createElement('p');p.appendChild(document.createElement('br'));n.nodeValue=n.nodeValue.slice(s.anchorOffset);edTopOf(b).after(hr);hr.after(p);if(!b.textContent.trim())b.remove();edCaret(p,true);edChanged();return true}
  const k=ED_SHORT[before];if(!k)return false;if(b.tagName==='LI'&&k!=='ck'&&k!=='ol'&&k!=='ul')return false;
  n.nodeValue=n.nodeValue.slice(s.anchorOffset);const nb=edSetBlock(b,k);if(nb){if(!nb.textContent&&!nb.querySelector('br'))nb.appendChild(document.createElement('br'));edCaret(nb.tagName==='LI'?nb:nb,true)}edChanged();return true}
/* palet: / voor blokken, [[ voor links */
function edPalCheck(){const P=ED.pal,s=getSelection();if(!ED.el||!s.rangeCount||!s.isCollapsed){edPalClose();return}const n=s.anchorNode;if(!n||n.nodeType!==3||!ED.el.contains(n)){edPalClose();return}
  const before=n.nodeValue.slice(0,s.anchorOffset);let m;
  if(m=before.match(/\[\[([^\]\n|]{0,40})$/)){P.mode='link';P.q=m[1];P.start=s.anchorOffset-m[0].length}
  else if(m=before.match(/(^|[\s ])\/([^\/\n]{0,40})$/)){P.mode='slash';P.q=m[2];P.start=s.anchorOffset-m[2].length-1}
  else{edPalClose();return}
  P.node=n;const key=P.mode+'|'+P.q;if(key!==P.key){P.sel=0;P.key=key}
  const q=P.q.toLowerCase().trim();let it=[];
  if(P.mode==='link'){
    it=[...S.notes.filter(x=>x.status!=='weg'&&x.id!==NB.id&&(!q||(x.title||'').toLowerCase().includes(q))).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,5).map(x=>({k:'n',id:x.id,lab:x.title||'Zonder titel',sub:'Notitie'})),
      ...open().filter(i=>i.kind!=='inbox'&&q&&i.title.toLowerCase().includes(q)).slice(0,4).map(i=>({k:'t',id:i.id,lab:i.title,sub:'Taak'})),
      ...S.projects.filter(p=>p.status!=='klaar'&&q&&p.name.toLowerCase().includes(q)).slice(0,3).map(p=>({k:'p',id:p.id,lab:p.name,sub:p.para==='project'?'Project':'Area'}))];
    if(q)it.push({k:'new',lab:P.q.trim(),sub:'Nieuwe notitie'})}
  else{const B=[['Tekst','p'],['Kop 1','h1'],['Kop 2','h2'],['Kop 3','h3'],['Takenlijst','ck'],['Lijst','ul'],['Genummerde lijst','ol'],['Citaat','q'],['Callout','callout'],['Code','code'],['Tabel','tbl'],['Scheidingslijn','hr'],['Link naar notitie, taak of project','lnk'],['Afbeelding of pdf','file']];
    it=B.filter(([l])=>!q||l.toLowerCase().includes(q)).map(([l,x])=>({k:'blk',lab:l,x,sub:'Blok'}));
    const nq=P.q.match(/^(?:notitie|note)\s+(.+)/i);if(nq)it.unshift({k:'mkn',lab:nq[1].trim(),sub:'Maak notitie'});else if(!q||'notitie'.startsWith(q)||'note'.startsWith(q))it.unshift({k:'hint',lab:'Typ /notitie of /note gevolgd door de titel',sub:'Notitie maken'});
    const tq=P.q.match(/^taak\s+(.+)/i);if(tq)it.unshift({k:'mk',lab:tq[1].trim(),sub:'Maak taak'});else if(!q||'taak'.startsWith(q))it.unshift({k:'hint',lab:'Typ /taak gevolgd door de taak',sub:'Taak maken'})}
  if(!it.length){edPalClose();return}P.items=it;P.open=true;if(P.sel>=it.length)P.sel=0;edPalDraw()}
function edPalClose(){ED.pal.open=false;const p=document.getElementById('pal');if(p)p.hidden=true}
function edPalDraw(){const P=ED.pal;let p=document.getElementById('pal');if(!p){p=document.createElement('div');p.id='pal';document.body.appendChild(p)}
  const s=getSelection();let r={left:20,bottom:100};try{r=s.getRangeAt(0).getBoundingClientRect();if(!r.left&&!r.bottom)r=edCur().getBoundingClientRect()}catch(e){}
  p.hidden=false;p.innerHTML='';p.style.width='320px';p.style.left=Math.max(8,Math.min(innerWidth-330,r.left))+'px';
  P.items.forEach((x,k)=>{const b=document.createElement('button');b.type='button';b.className='pi'+(k===P.sel?' on':'')+(x.k==='hint'?' hint':'');const s1=document.createElement('span');s1.textContent=x.lab;const s2=document.createElement('span');s2.className='kick';s2.textContent=x.sub;b.append(s1,s2);
    b.addEventListener('mousedown',e=>{e.preventDefault();edPalPick(k)});p.appendChild(b)});
  const h=p.offsetHeight;const below=r.bottom+6;p.style.bottom='auto';p.style.top=(below+h>innerHeight-8?Math.max(8,r.top-h-6):below)+'px'}
async function edPalPick(k){const P=ED.pal,x=P.items[k];if(!x||x.k==='hint'||!P.node)return;
  const s=getSelection(),r=document.createRange();r.setStart(P.node,P.start);r.setEnd(s.anchorNode,s.anchorOffset);r.deleteContents();s.removeAllRanges();s.addRange(r);edPalClose();
  const b=edCur();
  if(x.k==='blk'){
    if(x.x==='file'){edChanged();const f=document.getElementById('nfile');if(f)f.click();return}
    if(x.x==='lnk'){const t=document.createTextNode('[[');r.insertNode(t);const r2=document.createRange();r2.setStart(t,2);r2.collapse(true);s.removeAllRanges();s.addRange(r2);edPalCheck();return}
    if(x.x==='tbl'){edInsertBlocks('| Kolom | Kolom |\n|---|---|\n|  |  |',b);return}
    if(x.x==='hr'){const hr=document.createElement('hr'),p=document.createElement('p');p.appendChild(document.createElement('br'));const top=b?edTopOf(b):ED.el.lastChild;if(top){top.after(hr);if(!top.textContent.trim()&&!top.querySelector('img'))top.remove()}else ED.el.appendChild(hr);hr.after(p);edCaret(p,true);edChanged();return}
    const nb=edSetBlock(b||ED.el.firstElementChild,x.x);if(nb){if(!nb.textContent)nb.innerHTML='<br>';edCaret(nb,false)}edChanged();return}
  if(x.k==='new'){const id=await newNote({title:x.lab,project:(note(NB.id)||{}).project});edInsertNode(edLinkNode('n',id,x.lab))}
  else if(x.k==='mkn'){const n=note(NB.id)||{};const id=await newNote({title:x.lab.slice(0,200),project:n.project||null,source:'notitie'});edInsertNode(edLinkNode('n',id,x.lab));say('Notitie gemaakt'+(n.project?' in '+pname(proj(n.project)):'')+'.')}
  else if(x.k==='mk'){const n=note(NB.id)||{};const id=uid();await save('items',{id,title:x.lab.slice(0,200),kind:'taak',status:'open',source:'notitie',fromNote:NB.id,project:n.project||null,pri:4,createdAt:Date.now()});edInsertNode(edLinkNode('t',id,x.lab));say('Taak gemaakt'+(n.project?' in '+pname(proj(n.project)):'')+'.')}
  else edInsertNode(edLinkNode(x.k,x.id,x.lab));
  edChanged()}
/* selectiebalk */
function edSelCheck(){const s=getSelection();if(!ED.el||!s.rangeCount||s.isCollapsed||!ED.el.contains(s.anchorNode)||!ED.el.contains(s.focusNode)){if(!ED.tb.busy&&!ED.tb.ai&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#seltb')))edSelHide();return}
  const r=s.getRangeAt(0);if(!r.toString().trim()&&!r.cloneContents().querySelector('img'))return;ED.tb.range=r.cloneRange();const d=document.createElement('div');d.appendChild(r.cloneContents());ED.tb.md=edMd(d)||r.toString();ED.tb.menu='';edSelDraw()}
function edSelHide(){const e=document.getElementById('seltb');if(e)e.hidden=true;ED.tb.menu='';ED.tb.ai=null;ED.tb.aiText=''}
function edTbEl(){let e=document.getElementById('seltb');if(!e){e=document.createElement('div');e.id='seltb';document.body.appendChild(e);
  e.addEventListener('mousedown',ev=>{if(!ev.target.closest('input'))ev.preventDefault()});
  e.addEventListener('click',ev=>{const b=ev.target.closest('[data-et]');if(b)edSelAction(b.dataset.et,b.dataset.k)});
  e.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='selq'){ev.preventDefault();edSelAI('ask',ev.target.value)}if(ev.key==='Enter'&&ev.target.id==='selurl'){ev.preventDefault();edSelAction('urlok')}if(ev.key==='Escape'){edSelHide();if(ED.el)ED.el.focus()}})}return e}
function edSelDraw(){const T=ED.tb,e=edTbEl();if(!T.range)return;let h='';const b=edBlockOf(T.range.startContainer);
  const cur=b?(b.tagName==='LI'?(b.dataset.ck!=null?'ck':b.parentNode.tagName==='OL'?'ol':'ul'):{H2:'h1',H3:'h2',H4:'h3',BLOCKQUOTE:'q',PRE:'code'}[b.tagName]||'p'):'p';
  if(T.ai||T.busy){h=`<div class="tbai"><div class="out" id="selout">${esc(T.aiText||'Claude denkt na…')}</div>${T.busy?'':`<div class="ctl" style="margin-top:6px">${T.ai!=='uitleg'?'<button class="pri" data-et="rep">Vervang selectie</button>':''}<button data-et="below">Zet eronder</button><button data-et="close">Sluit</button></div>`}</div>`}
  else{h=`<div class="tbrow"><button data-et="menu" data-k="type">${esc((TB_TYPES.find(x=>x[0]===cur)||TB_TYPES[0])[1])} ▾</button><span class="sep"></span><button data-et="fmt" data-k="bold" title="Vet"><b>B</b></button><button data-et="fmt" data-k="italic" title="Cursief"><i>I</i></button><button data-et="fmt" data-k="strikeThrough" title="Doorhalen"><s>S</s></button><button data-et="wrap" data-k="MARK" title="Markeren">▮</button><button data-et="wrap" data-k="CODE" title="Code">&lt;/&gt;</button><button data-et="menu" data-k="url">Link</button>${AI?'<span class="sep"></span><button data-et="menu" data-k="ai" class="aib">✦ AI ▾</button>':''}</div>`;
    if(T.menu==='type')h+=`<div class="tbmenu">${TB_TYPES.map(([k,l])=>`<button data-et="type" data-k="${k}">${l}</button>`).join('')}</div>`;
    if(T.menu==='ai')h+=`<div class="tbmenu">${TB_AI.map(([k,l])=>`<button data-et="ai" data-k="${k}">${l}</button>`).join('')}<input id="selq" placeholder="Of vraag iets over de selectie…" aria-label="Vraag AI"></div>`;
    if(T.menu==='url')h+=`<div class="tbmenu"><input id="selurl" type="url" placeholder="https://…" aria-label="Link"><button data-et="urlok" class="pri">Koppel</button></div>`}
  e.innerHTML=h;e.hidden=false;const rr=T.range.getBoundingClientRect(),w=e.offsetWidth||360,top=rr.top-e.offsetHeight-8;
  e.style.left=Math.max(8,Math.min(innerWidth-w-8,rr.left))+'px';e.style.top=(top<8?rr.bottom+8:top)+'px';
  if(T.menu==='url'||T.menu==='ai')setTimeout(()=>{const i=document.getElementById(T.menu==='url'?'selurl':'selq');if(i)i.focus()},0)}
function edRestore(){const T=ED.tb;if(!T.range||!ED.el)return null;ED.el.focus({preventScroll:true});const s=getSelection();s.removeAllRanges();s.addRange(T.range);return T.range}
function edSelAction(k,x){const T=ED.tb;
  if(k==='menu'){T.menu=T.menu===x?'':x;edSelDraw();return}
  if(k==='fmt'){edRestore();document.execCommand(x);edChanged();T.range=getSelection().getRangeAt(0).cloneRange();edSelDraw();return}
  if(k==='wrap'){const r=edRestore();if(!r)return;const inW=(n=>{while(n&&n!==ED.el){if(n.tagName===x)return n;n=n.parentNode}return null})(r.commonAncestorContainer);
    if(inW){const p=inW.parentNode;while(inW.firstChild)p.insertBefore(inW.firstChild,inW);inW.remove()}else{const w=document.createElement(x.toLowerCase());w.appendChild(r.extractContents());r.insertNode(w);const s=getSelection();s.removeAllRanges();const r2=document.createRange();r2.selectNodeContents(w);s.addRange(r2)}
    edChanged();edSelHide();return}
  if(k==='urlok'){const u=(document.getElementById('selurl')||{}).value||'';const v=safeUrl(u.trim());if(!v){say('Gebruik een link die met https:// begint.');return}const r=edRestore();if(!r)return;const a=document.createElement('a');a.href=v;a.target='_blank';a.rel='noopener';a.contentEditable='false';a.appendChild(r.extractContents());r.insertNode(a);edChanged();edSelHide();return}
  if(k==='type'){const r=edRestore();if(!r)return;const bs=[];let n=edBlockOf(r.startContainer);const end=edBlockOf(r.endContainer);
    const all=[...ED.el.querySelectorAll('p,div,h2,h3,h4,h5,li,blockquote,pre')].filter(b=>edBlockOf(b)===b);const i0=all.indexOf(n),i1=all.indexOf(end);
    (i0>=0&&i1>=i0?all.slice(i0,i1+1):[n]).forEach(b=>{if(b&&b.isConnected)edSetBlock(b,x)});edChanged();edSelHide();return}
  if(k==='ai'){edSelAI(x);return}
  if(k==='close'){edSelHide();if(ED.el)ED.el.focus();return}
  if(k==='rep'||k==='below'){const txt=T.aiText.trim();const r=edRestore();if(!r||!txt){edSelHide();return}
    const endB=edBlockOf(r.endContainer);
    if(k==='rep'){const single=!/\n/.test(txt)&&!/^(#{1,4}\s|[-*]\s|\d+[.)]\s|>|```|\|)/.test(txt);
      if(single){r.deleteContents();const f=edFromHtml(mdInline(txt));const last=f.lastChild;r.insertNode(f);if(last)edCaret(last,false);edChanged()}
      else{const sb=edBlockOf(r.startContainer);r.deleteContents();const ref=sb&&sb.isConnected?sb:endB;edInsertBlocks(txt,ref);if(sb&&sb.isConnected&&!sb.textContent.trim()&&!sb.querySelector('img'))sb.remove();edChanged()}}
    else edInsertBlocks(txt,endB);
    edSelHide();return}}
async function edSelAI(k,q){const T=ED.tb;if(!AI||T.busy)return;const sel=T.md;if(!sel.trim())return;const n=note(NB.id)||{};
  const ask={beter:'Herschrijf deze tekst zodat hij helderder en sterker is. Zelfde taal, zelfde betekenis, behoud markdown.',spelling:'Corrigeer alleen spelling en grammatica. Verander verder niets, behoud markdown.',korter:'Maak deze tekst korter zonder informatie te verliezen. Behoud markdown.',
    uitleg:'Leg deze tekst kort en helder uit.',taken:'Zet deze tekst om in een markdown-takenlijst (- [ ] ...), één concrete actie per regel, beginnend met een werkwoord.',en:'Vertaal naar natuurlijk Engels. Behoud markdown.',ask:q||''}[k];
  T.busy=true;T.ai=k;T.aiText='';T.menu='';edSelDraw();
  try{const r=await AI(RULES()+'\nNotitie: "'+(n.title||'')+'".\nContext (begin van de notitie):\n'+NB.body.slice(0,4000)+'\n\nGeselecteerde tekst:\n"""\n'+sel+'\n"""\n\nOpdracht: '+ask+'\nGeef alleen het resultaat, zonder inleiding of aanhalingstekens.',{cache:false,modelTier:k==='spelling'?'quick':'default',onText:({text})=>{T.aiText=text;const o=document.getElementById('selout');if(o)o.textContent=text}});T.aiText=r.text}
  catch(e){T.aiText='Claude kon het niet doen ('+(e&&e.code||'fout')+').';T.ai='uitleg'}finally{T.busy=false;edSelDraw()}}
/* afbeeldingen in de tekst zetten */
function edInsertImages(assets){if(!ED.el||!assets.length)return false;const md=assets.map(a=>`![${a.name}](/_blob/${a.id})`).join('\n\n');const b=edCur();edInsertBlocks(md,b||ED.el.lastChild);return true}
/* gebeurtenissen */
/* inline markdown tijdens het typen: **vet**, *schuin*, _schuin_, `code` en ~~doorhalen~~ worden meteen opmaak, zoals in Notion */
function edInlineFmt(){const sel=getSelection();if(!sel.rangeCount||!sel.isCollapsed)return false;const n=sel.anchorNode;if(!n||n.nodeType!==3||!n.parentElement||n.parentElement.closest('pre,code'))return false;
  const off=sel.anchorOffset,before=n.nodeValue.slice(0,off);
  const R=[[/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/,'b',0],[/~~([^~\s](?:[^~]*[^~\s])?)~~$/,'s',0],[/`([^`]+)`$/,'code',0],[/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*$/,'i',1],[/(^|[^_\w])_([^_\s](?:[^_]*[^_\s])?)_$/,'i',1]];
  for(const [re,tag,g] of R){const m=before.match(re);if(!m)continue;const start=m.index+(g?m[1].length:0),inner=g?m[2]:m[1];
    const r=document.createRange();r.setStart(n,start);r.setEnd(n,off);r.deleteContents();const el=document.createElement(tag);el.textContent=inner;r.insertNode(el);
    const z=document.createTextNode('​');el.after(z);const c=document.createRange();c.setStart(z,1);c.collapse(true);sel.removeAllRanges();sel.addRange(c);return true}
  return false}
document.addEventListener('input',e=>{if(!ED.el||!ED.el.contains(e.target))return;
  if(e.inputType==='insertParagraph'){const b=edCur();{const pv=b&&b.previousElementSibling;if(pv&&/^(P|DIV)$/.test(pv.tagName)&&/^(-{3,}|\*{3,}|_{3,})$/.test(pv.textContent.trim())&&pv.parentNode===ED.el)pv.replaceWith(document.createElement('hr'))}if(b&&b.tagName==='LI'&&b.dataset.ck!=null)b.dataset.ck='0';if(b&&/^H\d$/.test(b.tagName)&&!b.textContent.trim()){const p=edSetBlock(b,'p');edCaret(p,true)}}
  if(e.inputType==='insertText'&&/^[*_`~]$/.test(e.data||''))edInlineFmt();
  edChanged();edPalCheck();if(!ED.tb.ai)edSelHide()},true);
document.addEventListener('keydown',e=>{if(!ED.el||!ED.el.contains(e.target))return;const P=ED.pal;
  if(P.open){if(e.key==='ArrowDown'){e.preventDefault();P.sel=(P.sel+1)%P.items.length;edPalDraw();return}if(e.key==='ArrowUp'){e.preventDefault();P.sel=(P.sel-1+P.items.length)%P.items.length;edPalDraw();return}
    if(e.key==='Enter'||e.key==='Tab'){if(P.items[P.sel]&&P.items[P.sel].k!=='hint'){e.preventDefault();e.stopPropagation();edPalPick(P.sel);return}}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();edPalClose();return}}
  if(e.key===' '&&!e.metaKey&&!e.ctrlKey){if(edShortcut()){e.preventDefault();return}}
  if(e.key==='Tab'){e.preventDefault();const b=edCur();if(b&&b.tagName==='LI')edIndent(b,e.shiftKey);return}
  if(e.key==='Backspace'){const b=edCur();if(b&&edAtStart(b)&&b.tagName!=='LI'&&b.parentNode.tagName==='BLOCKQUOTE'&&b===b.parentNode.firstElementChild){e.preventDefault();edLift(b,false);return}
    if(b&&edAtStart(b)){
    if(b.tagName==='LI'&&b.dataset.ck!=null){e.preventDefault();delete b.dataset.ck;edChanged();return}
    if(b.tagName==='LI'&&b.parentNode.parentNode.tagName==='LI'){e.preventDefault();edIndent(b,true);return}
    if(/^(H\d|BLOCKQUOTE|PRE)$/.test(b.tagName)||b.tagName==='LI'){e.preventDefault();const p=edSetBlock(b,'p');if(p)edCaret(p,true);edChanged();return}}}
  if(e.key==='Enter'&&!e.shiftKey){const b=edCur();if(b&&b.tagName==='PRE'){e.preventDefault();document.execCommand('insertText',false,'\n');return}
    if(b&&b.tagName==='P'&&b.parentNode.tagName==='BLOCKQUOTE'&&!b.textContent.trim()&&!b.querySelector('img')&&edLastIn(b)&&b.previousElementSibling){e.preventDefault();edLift(b,true);return}}
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='e'){e.preventDefault();const s=getSelection();if(s.rangeCount&&!s.isCollapsed){ED.tb.range=s.getRangeAt(0).cloneRange();edSelAction('wrap','CODE')}return}
  if((e.metaKey||e.ctrlKey)&&e.shiftKey&&e.key.toLowerCase()==='x'){e.preventDefault();document.execCommand('strikeThrough');edChanged();return}},true);
const ED_ICONS=['💡','📌','⚠️','✅','❗','🎯','📝','🔑','🔥','ℹ️'];
document.addEventListener('mousedown',e=>{if(!ED.el||!ED.el.contains(e.target))return;const co=e.target.closest('blockquote.callout');
  if(co&&e.target===co){const r=co.getBoundingClientRect();if(e.clientX-r.left<46&&e.clientY-r.top<46){e.preventDefault();const k=ED_ICONS.indexOf(co.dataset.icon);co.dataset.icon=ED_ICONS[(k+1)%ED_ICONS.length];edChanged();return}}
  const li=e.target.closest('li[data-ck]');
  if(li&&e.target===li&&e.clientX-li.getBoundingClientRect().left<28){e.preventDefault();li.dataset.ck=li.dataset.ck==='1'?'0':'1';edChanged()}},true);
document.addEventListener('mouseup',e=>{if(ED.el&&ED.el.contains(e.target))setTimeout(edSelCheck,0)});
document.addEventListener('keyup',e=>{if(ED.el&&ED.el.contains(e.target)&&(e.shiftKey||e.key==='a'))edSelCheck()});
document.addEventListener('selectionchange',()=>{if(!ED.el)return;const s=getSelection();if(s.rangeCount&&ED.el.contains(s.anchorNode)&&s.isCollapsed&&!ED.tb.ai&&!ED.tb.busy){const e=document.getElementById('seltb');if(e&&!e.hidden&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#seltb')))edSelHide()}});
document.addEventListener('focusout',e=>{if(ED.el&&e.target===ED.el)setTimeout(()=>{edPalClose();if(NB.dirty)noteSave()},150)});
/* plakken uit een webpagina, Google Docs, Word of Notion: de opmaak (koppen, lijsten, vet, links, tabellen) gaat via markdown mee. Zonder zulke opmaak (bijvoorbeeld code uit een editor) blijft het platte tekst. */
function edPasteHtml(html){if(!html||!/<(h[1-6]|ul|ol|li|table|blockquote|b|strong|i|em|a\s[^>]*href|pre|p)[\s>]/i.test(html))return null;
  let doc;try{doc=new DOMParser().parseFromString(html,'text/html')}catch(e){return null}const r=doc.body;if(!r)return null;
  r.querySelectorAll('script,style,meta,link,title,noscript,svg,iframe,object,embed,form,input,button,select,textarea,template').forEach(x=>x.remove());
  r.querySelectorAll('[style]').forEach(x=>{const st=x.getAttribute('style')||'';if(/^(B|STRONG)$/.test(x.tagName)&&/font-weight:\s*(normal|[1-5]00)\b/.test(st)){x.replaceWith(...x.childNodes);return}
    if(x.tagName==='SPAN'){const bold=/font-weight:\s*(bold|[6-9]00)\b/.test(st),it=/font-style:\s*italic/.test(st);if(bold||it){let inner=[...x.childNodes];if(it){const i=doc.createElement('i');i.append(...inner);inner=[i]}if(bold){const b=doc.createElement('b');b.append(...inner);inner=[b]}x.replaceChildren(...inner)}}});
  r.querySelectorAll('img').forEach(x=>{const u=x.getAttribute('src')||'';x.replaceWith(/^https:\/\//.test(u)?doc.createTextNode(`![${(x.alt||'').replace(/[\[\]]/g,'')}](${u})`):'')});
  r.querySelectorAll('a').forEach(x=>{const h=x.getAttribute('href')||'';if(!/^https?:\/\//i.test(h))x.replaceWith(...x.childNodes)});
  /* omhulsels zonder betekenis weghalen, zodat de blokken eronder blokken blijven */
  for(let k=0;k<4;k++)r.querySelectorAll('span,font,section,article,main,header,footer,b,strong,i,em,u').forEach(x=>{if([...x.children].some(c=>/^(P|DIV|UL|OL|H\d|PRE|BLOCKQUOTE|TABLE|HR)$/.test(c.tagName)))x.replaceWith(...x.childNodes)});
  const tw=doc.createTreeWalker(r,4);const ts=[];while(tw.nextNode())ts.push(tw.currentNode);ts.forEach(t=>{if(!t.parentElement.closest('pre'))t.nodeValue=t.nodeValue.replace(/\s+/g,' ')});
  r.querySelectorAll('li > p:only-child').forEach(x=>x.replaceWith(...x.childNodes));
  const md=edMd(r).replace(/\n{3,}/g,'\n\n').trim();return md||null}
document.addEventListener('paste',e=>{if(!ED.el||!ED.el.contains(e.target)||!NB.id)return;const cd=e.clipboardData;if(!cd)return;let fs=[...(cd.files||[])];if(!fs.length)fs=[...(cd.items||[])].filter(x=>x.kind==='file').map(x=>x.getAsFile()).filter(Boolean);
  e.preventDefault();if(fs.length){uploadFiles(NB.id,fs);return}
  const hm=edPasteHtml(cd.getData('text/html')||'');
  if(hm!=null){const b=edCur();if(!/\n/.test(hm)&&!/^(#{1,4}\s|[-*]\s|\d+[.)]\s|>\s|```|\||---$)/.test(hm)){document.execCommand('insertHTML',false,mdInline(hm));edChanged();return}const empty=b&&!b.textContent.trim();edInsertBlocks(hm,b);if(empty&&b.isConnected&&b.tagName!=='LI')b.remove();edChanged();return}
  const t=cd.getData('text/plain')||'';if(!t)return;
  if(/\n/.test(t.trim())||/^(#{1,4}\s|[-*]\s|\d+[.)]\s|>\s|```)/.test(t)){const b=edCur();const empty=b&&!b.textContent.trim();edInsertBlocks(t.replace(/\r/g,''),b);if(empty&&b.isConnected&&b.tagName!=='LI')b.remove();edChanged()}
  else{document.execCommand('insertText',false,t)}},true);
document.addEventListener('click',e=>{if(!ED.el||!ED.el.contains(e.target))return;const a=e.target.closest('a[href]');if(a&&!a.dataset.a&&/^https?:/.test(a.getAttribute('href')||'')){e.preventDefault();const x=document.createElement('a');x.href=a.href;x.target='_blank';x.rel='noopener';document.body.appendChild(x);x.click();x.remove()}},true);
window.MOS=()=>({ED,NB,edMd,edSelCheck,S,openItem,render,item});

document.addEventListener('keydown',e=>{if(e.target.id==='ntitle'&&e.key==='Enter'){e.preventDefault();e.target.blur();const ed=document.getElementById('ned');if(ed){ed.focus();edCaret(ed.firstElementChild||ed,true)}}});
