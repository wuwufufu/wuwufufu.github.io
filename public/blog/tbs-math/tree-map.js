'use strict';
(() => {
 const byId = id => document.getElementById(id);
 const svg = byId('math-map'), world = byId('map-world'), dialog = byId('map-dialog');
 const work = byId('map-work'), info = byId('map-info'), pane = svg.parentElement, tip = byId('map-tip');
 const isPreview = document.documentElement.classList.contains('tree-preview');
 const palette = ['#145d49','#486c93','#817445','#795f83','#4b7971','#985840'];
 const ns = 'http://www.w3.org/2000/svg', limit = 32;
 const nodes = treeRecords.map((r,id) => ({...r,id,children:[]}));
 nodes.slice(1).forEach(n => nodes[n.parent].children.push(n.id));
 function element(tag, attrs = {}, parent) {
   const el = document.createElementNS(ns,tag);
   for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
   if(parent)parent.append(el);
   return el;
 }
 function part(tag, text, cls, parent) {
   const el = document.createElement(tag);el.textContent=text;
   if(cls)el.className=cls;parent.append(el);return el;
 }
 function chain(id) {
   const a=[];while(id!==null){a.push(id);id=nodes[id].parent;}return a.reverse();
 }
 const branch = element('g',{'aria-hidden':'true'},world);
 const trace = element('path',{class:'trace-line','aria-hidden':'true'},world);
 const dots = element('g',{},world);
 const activeRing = element('circle',{class:'hover-ring',visibility:'hidden','aria-hidden':'true'},world);
 const pstr=(x,y)=>x.toFixed(4)+' '+y.toFixed(4);
 function edge(n) {
   if(n.l<=1)return '';
   const parent=nodes[n.parent],r=32+22*(parent.l-1),delta=n.a-parent.a;
   return 'M'+pstr(parent.x,parent.y)+' A'+r+' '+r+' 0 '+Number(Math.abs(delta)>Math.PI)+' '+Number(delta>0)+' '+pstr(r*Math.cos(n.a),r*Math.sin(n.a))+' L'+pstr(n.x,n.y);
 }
 const glyphs=[], routes=nodes.map(edge);
 function diamond(n){return {x:n.x+8*Math.cos(n.a),y:n.y+8*Math.sin(n.a)};}
 const marks=nodes.filter(n=>n.kind==='original');
 for(const n of nodes){
   const color=palette[n.g]||'#315147';
   if(routes[n.id])element('path',{class:'map-edge',stroke:color,d:routes[n.id]},branch);
   const name=n.title||n.name;
   const g=element('g',{class:'map-mark','data-node':n.id,role:'button',tabindex:n.id===0?'0':'-1','aria-label':n.id?'第 '+n.l+' 层 · '+name:'TBS · 六棵数学问题树'},dots);
   glyphs.push(g);
   element('circle',{class:'hit-zone',cx:n.x,cy:n.y,r:n.id?3.2:18},g);
   if(n.id===0){
     element('circle',{class:'root-ring',r:18,fill:'transparent'},g);
     element('text',{x:0,y:5,'text-anchor':'middle',fill:color,'font-family':'Georgia,serif','font-size':15},g).textContent='TBS';
   }else{
     element('circle',{class:'node-dot',cx:n.x,cy:n.y,r:n.l===1?2.1:n.l===9?1.02:.96,fill:color},g);
     if(n.kind==='original'){
       const pos=diamond(n);
       element('path',{fill:'#b54b24',stroke:'white','stroke-width':.55,d:'M'+pstr(pos.x,pos.y-3)+'l3 3 -3 3 -3 -3z'},g);
     }
   }
 }
 let view={x:0,y:0,k:1}, prior={...view},selected=0,hot=0,inspected=-1;
 function applyView(){
   const k=view.k;const bound=226*(1-1/k)+10*(k>1);
   view.x=Math.max(-bound,Math.min(bound,view.x));view.y=Math.max(-bound,Math.min(bound,view.y));
   world.setAttribute('transform','scale('+k+') translate('+(-view.x)+' '+(-view.y)+')');
   byId('map-scale').textContent=Math.round(k*100)+'%';byId('map-minus').disabled=k<=1;byId('map-plus').disabled=k>=limit;
   if(inspected>=0)activeRing.setAttribute('r',Math.max(.65,3.8/k));
 }
 function toViewport(clientX,clientY){
   const p=svg.createSVGPoint();p.x=clientX;p.y=clientY;return p.matrixTransform(svg.getScreenCTM().inverse());
 }
 function toMap(clientX,clientY){const p=toViewport(clientX,clientY);return {x:view.x+p.x/view.k,y:view.y+p.y/view.k};}
 function zoomAt(newK,clientX,clientY){
   const k=Math.max(1,Math.min(limit,newK));const p=clientX==null?{x:0,y:0}:toViewport(clientX,clientY);
   view.x+=p.x*(1/view.k-1/k);view.y+=p.y*(1/view.k-1/k);view.k=k;applyView();tip.hidden=true;
 }
 function centerOn(id,minZoom){
   const n=nodes[id];view.k=Math.max(view.k,minZoom);view.x=n.x;view.y=n.y;applyView();
 }
 function highlight(id){
   inspected=id;const n=nodes[id];trace.setAttribute('d',chain(id).map(j=>routes[j]).join(' '));
   activeRing.setAttribute('visibility',id?'visible':'hidden');activeRing.setAttribute('cx',n.x);activeRing.setAttribute('cy',n.y);activeRing.setAttribute('r',Math.max(.65,3.8/view.k));
 }
 function rove(id){glyphs[hot].setAttribute('tabindex','-1');hot=id;glyphs[id].setAttribute('tabindex','0');}
 function writeDetails(id){
   const n=nodes[id];info.replaceChildren();
   part('div',n.l?'第 '+n.l+' 层 / 共 9 层　·　'+(n.l===9?(n.kind==='original'?'TBS 原题':n.kind==='new'?'实测新题':n.role):n.count+' 条叶记录'):'6 棵树　·　350 条叶记录','map-meta',info);
   part('h2',n.title||n.name,'',info);
   const add=(h,body)=>{if(body){part('h3',h,'',info);part('p',body,'',info);}};
   if(n.l===9){if(n.title)part('p',n.name,'map-selected',info);add('题型设定',n.task);add('参考解思路',n.method);add(n.kind==='new'?'正式集结果':'判定方式',n.check);
    if(n.kind==='new')part('p','每题 18 个实例，全部实例的三个预算检查点均达标才算通过。','map-meta',info);
   }else if(n.id){add('这一层的求解方法',n.method);}
   else part('p','从中心的六个领域出发，每往外走一层，就多限定一项数学条件。','',info);
   if(n.children.length){
     part('h3',n.id?'下一层':'六个领域','',info);const group=part('div','','node-list',info);
     for(const j of n.children){const c=nodes[j];const b=part('button',c.title||c.name,'node-link',group);b.type='button';b.onclick=()=>select(j,true,true);}
   }
   if(id){part('h3','从根到此处','',info);const wrap=part('div','','crumbs',info);
     for(const j of chain(id)){const b=part('button',nodes[j].name,'map-crumb',wrap);b.type='button';if(j===id)b.setAttribute('aria-current','true');b.onclick=()=>select(j,true,true);}
   }
   if (n.readingUrl) {
     const reading = part('a', '查看题面解读与 Opus 5.5 轨迹', 'map-leaf-link', info);
     reading.href = n.readingUrl;
   }
   if(n.url){const a=part('a','阅读 TBS 原题','map-leaf-link',info);a.href=n.url;a.target='_blank';a.rel='noopener noreferrer';}
   if (n.caseUrl) {
     const link = part('a','查看题面与解题轨迹','map-leaf-link',info);
     link.href = n.caseUrl;
   }
   info.scrollTop=0;
 }
 let returnFocus=null;
 function enlarge(){
   if(dialog.open)return false;
   returnFocus=document.activeElement;prior={...view};tip.hidden=true;dialog.append(work);info.hidden=false;
   byId('map-open').hidden=true;byId('map-close').hidden=false;dialog.showModal();return true;
 }
 function select(id,navigate=false,focusPanel=false){
   const opened=enlarge();selected=id;rove(id);writeDetails(id);
   if(id&&(opened||navigate))centerOn(id,nodes[id].l>7?3.2:2);
   if(!id&&navigate){view={x:0,y:0,k:1};applyView();}
   highlight(id);tip.hidden=true;
   if(focusPanel){info.tabIndex=-1;info.focus({preventScroll:true});}
 }
 function closeViewer(){
   if (location.hash === '#tbs-044-branch') history.replaceState(history.state, '', location.pathname + location.search + '#trees');
   byId('map-slot').append(work);info.hidden=true;byId('map-open').hidden=false;byId('map-close').hidden=true;
   tip.hidden=true;view={...prior};applyView();highlight(0);rove(selected);
   if(returnFocus?.isConnected&&returnFocus!==document.body&&!returnFocus.hidden)returnFocus.focus({preventScroll:true});else byId('map-open').focus({preventScroll:true});
 }
 dialog.addEventListener('close',closeViewer);
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 byId('map-open').onclick=()=>{enlarge();selected=0;rove(0);writeDetails(0);highlight(0);};
 byId('map-close').onclick=()=>dialog.close();
 byId('map-plus').onclick=()=>zoomAt(view.k*1.6);
 byId('map-minus').onclick=()=>zoomAt(view.k/1.6);
 byId('map-reset').onclick=()=>{view={x:0,y:0,k:1};applyView();selected=0;rove(0);highlight(0);tip.hidden=true;if(dialog.open)writeDetails(0);};
 svg.addEventListener('wheel', e => {
   if (isPreview && !dialog.open) return;
   e.preventDefault();
   const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 250 : 1);
   zoomAt(view.k * Math.exp(Math.max(-1, Math.min(1, -d * .002))), e.clientX, e.clientY);
 }, {passive:false});
 function pick(x,y){
   const p=toMap(x,y);const scale=svg.getScreenCTM().a*view.k;let best=-1,dist=Infinity;
   if(Math.hypot(p.x,p.y)<17)return 0;
   for(const n of nodes.slice(1)){
     const d=Math.hypot(p.x-n.x,p.y-n.y);
     if(d<dist){dist=d;best=n.id;}
   }
   for(const n of marks){const pos=diamond(n),d=Math.hypot(p.x-pos.x,p.y-pos.y);if(d<3.8&&d<dist)return n.id;}
   return dist<=Math.max(1.4,10/scale)?best:-1;
 }
 function tooltip(id,x,y){
   if(id<0){tip.hidden=true;highlight(dialog.open?selected:0);return;}
   highlight(id);const n=nodes[id];tip.textContent=n.id?'L'+n.l+' · '+(n.title||n.name):'TBS · 六棵问题树';
   tip.hidden=false;const box=pane.getBoundingClientRect();tip.style.left=Math.max(2,Math.min(box.width-tip.offsetWidth-3,x-box.left+12))+'px';tip.style.top=Math.max(2,Math.min(box.height-tip.offsetHeight-3,y-box.top+14))+'px';
 }
 const touches=new Map();let start=null,last=null,moved=false,suppressClick=false;
 const pt=e=>({x:e.clientX,y:e.clientY}),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 svg.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   suppressClick=false;touches.set(e.pointerId,pt(e));start=pt(e);last=pt(e);moved=touches.size>1;tip.hidden=true;
   svg.setPointerCapture(e.pointerId);
 });
 svg.addEventListener('pointermove',e=>{
   if(!touches.has(e.pointerId)){if(!touches.size&&e.pointerType!=='touch')tooltip(pick(e.clientX,e.clientY),e.clientX,e.clientY);return;}
   const prev=[...touches.values()];touches.set(e.pointerId,pt(e));const now=[...touches.values()];
   if(now.length===2){const a=mid(...prev),b=mid(...now);const anchor=toMap(a.x,a.y),screen=toViewport(b.x,b.y);
     view.k=Math.min(limit,Math.max(1,view.k*distance(...now)/Math.max(1,distance(...prev))));
     view.x=anchor.x-screen.x/view.k;view.y=anchor.y-screen.y/view.k;applyView();moved=true;
   }else if(now.length===1){if(distance(start,pt(e))>4)moved=true;
     if(moved){const a=toViewport(last.x,last.y),b=toViewport(e.clientX,e.clientY);view.x+=(a.x-b.x)/view.k;view.y+=(a.y-b.y)/view.k;applyView();}
   }
   last=pt(e);if(moved){tip.hidden=true;svg.classList.add('dragging');}
 });
 function end(e,cancel){
   if(!touches.has(e.pointerId))return;
   const tap=touches.size===1&&!moved&&!cancel;touches.delete(e.pointerId);suppressClick=true;
   if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
   if(touches.size){start=last=[...touches.values()][0];moved=true;}else svg.classList.remove('dragging');
   if(tap){const id=pick(e.clientX,e.clientY);if(id>=0)select(id);}
 }
 svg.addEventListener('pointerup',e=>end(e,false));svg.addEventListener('pointercancel',e=>end(e,true));
 svg.addEventListener('pointerleave',()=>{tip.hidden=true;highlight(dialog.open?selected:0);});
 svg.addEventListener('click',e=>{if(suppressClick&&e.detail){suppressClick=false;return;}const g=e.target.closest('[data-node]');if(g)select(Number(g.dataset.node));});
 svg.addEventListener('keydown',e=>{
   const target=e.target.closest('[data-node]');if(!target)return;
   const id=Number(target.dataset.node),n=nodes[id],siblings=n.parent===null?[0]:nodes[n.parent].children;
   let next=id;
   switch(e.key){
     case 'Enter':case ' ':e.preventDefault();select(id);glyphs[id].focus({preventScroll:true});return;
     case 'ArrowLeft':next=n.parent??id;break;
     case 'ArrowRight':next=n.children[0]??id;break;
     case 'ArrowDown':next=siblings[(siblings.indexOf(id)+1)%siblings.length];break;
     case 'ArrowUp':next=siblings[(siblings.indexOf(id)+siblings.length-1)%siblings.length];break;
     case 'Home':next=0;break;
     default:return;
   }
   e.preventDefault();rove(next);if(dialog.open)select(next,true);else if(view.k>1)centerOn(next,view.k);highlight(next);glyphs[next].focus({preventScroll:true});
 });
 function openLinkedBranch() {
   if (location.hash !== '#tbs-044-branch') return;
   const original = nodes.find(n => n.kind === 'original' && n.title.startsWith('TBS-044 '));
   if (original) select(original.parent, true, true);
 }
 window.addEventListener('hashchange', openLinkedBranch);
 applyView();
 openLinkedBranch();
})();
