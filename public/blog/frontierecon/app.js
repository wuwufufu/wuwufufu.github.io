'use strict';

const main = document.querySelector('main');
const nav = [...document.querySelectorAll('[data-nav]')];
const corpusPreview = new URLSearchParams(location.search).get('view') === 'corpus';
if (corpusPreview) document.documentElement.classList.add('corpus-preview');
const palette = {
  Experimental:'#4B6865', Observational:'#B85C45', 'Theory + Empirical':'#4A6578', Structural:'#B0844C',
  QUESTION:'#4A6578', HYPOTHESIS:'#84647F', ESTIMAND:'#4B6865', DATA:'#608892', DESIGN:'#5E6788',
  ANALYSIS:'#A27340', DIAGNOSTIC:'#B85C45', SYNTHESIS:'#73787B', CLAIM:'#607D64'
};
const roles = {
  QUESTION:'Question', HYPOTHESIS:'Hypothesis', ESTIMAND:'Estimand', DATA:'Data', DESIGN:'Design',
  ANALYSIS:'Analysis', DIAGNOSTIC:'Diagnostic', SYNTHESIS:'Synthesis', CLAIM:'Claim'
};
const siteName = 'FrontierEcon';
const paperTitle = 'Can AI Agents Meet the Standards of Economics’ Top Five Journals';
const measures = {rigorous:'Substantive Rigor', strict:'Top-5 Mastery', continuous:'Continuous score', bottleneck:'Weakest link'};
const modelMarks = {
  'GPT-6.2 Astra':'openai', 'GPT-6.1 Sol':'openai', 'Claude Opus 5.5':'claude',
  'Gemini 4 Neon':'gemini', 'MiniMax M4':'minimax', 'Kimi K3.1 Pro':'kimi',
  'GLM 5.4':'zai', 'DeepSeek V4.1 Flash':'deepseek', 'Qwen4 Max':'qwen'
};
const paradigms = ['Experimental','Observational','Theory + Empirical','Structural'];
const journals = ['AER','Econometrica','JPE','QJE','REStud'];
const figures = [
  ['Dataset taxonomy','Journal, empirical paradigm, and economics field.'],
  ['Research tree complexity','Tree size, depth, and node types across the 30 papers.'],
  ['Research transitions and critical gates','Tree edges, input data, and econometric failure modes.'],
  ['Reference tree topologies','Four representative Epistemic Research Trees.'],
  ['Scoring rubric and pilot evaluation','The five-level rubric and archived pilot results.']
];
const state = {
  catalog:{q:'',journal:'',paradigm:'',sort:'id'},
  leaderboard:{scope:'full',metric:'rigorous'},
  analysis:{mode:'matrix',journal:'',metric:'rigorous',model:'0',compare:'1'},
  oracle:{type:'',q:'',selected:null,zoom:1,showGraph:false},
  blank:{zoom:1}
};
let benchmark;
const fileCache = new Map();
let taskView = null;

function esc(value='') {
  return String(value ?? '').replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function percent(value, digits=1) { return Number.isFinite(value) ? `${value.toFixed(digits)}%` : '—'; }
function url(value) {
  try { const link=new URL(value); return link.protocol==='https:' ? esc(link.href) : ''; }
  catch { return ''; }
}
function ext(href, label, css='subtle-link') {
  const target=url(href);
  return target ? `<a class="${css}" href="${target}" target="_blank" rel="noopener">${esc(label)}</a>` : '';
}
function taskRoute(task, tab='paper') {
  return `#task/${String(task.num).padStart(3,'0')}/${tab}`;
}
function scatterLink(task) {
  const hash = taskRoute(task);
  return corpusPreview ? `href="./${hash}" target="_top"` : `href="${hash}"`;
}
function options(list, value) {
  return list.map(([key,label])=>`<option value="${esc(key)}" ${String(key)===String(value)?'selected':''}>${esc(label)}</option>`).join('');
}
function select(name, label, list, value) {
  return `<select class="select" data-change="${name}" aria-label="${label}">${options(list,value)}</select>`;
}
function dot(color) { return `<i class="dot" style="--color:${color}" aria-hidden="true"></i>`; }
function modelMark(name) {
  const mark=modelMarks[name];
  return mark ? `<img class="model-mark" src="model-logos/${mark}.svg" alt="" width="18" height="18">` : '';
}
function modelLabel(model, {compact=false, harness=false}={}) {
  const label=esc(compact?model.short:model.name);
  return `<span class="model-label">${modelMark(model.name)}<span>${label}${harness?`<span class="cell-sub">${esc(model.harness)}</span>`:''}</span></span>`;
}
function badge(text, style='') { return `<span class="tag ${style}">${esc(text)}</span>`; }
function legend(items) {
  return `<div class="legend">${items.map(([name,color])=>`<span>${dot(color)}${esc(name)}</span>`).join('')}</div>`;
}
function pageHead(title, description, label) {
  return `<section class="shell page-head"><div class="eyebrow">${label}</div><h1>${title}</h1><p>${description}</p></section>`;
}
function metadata(task) {
  return `<div class="meta"><span class="id">${task.id}</span>${badge(task.journal)}${badge(task.paradigm)}</div>`;
}
function status(score) {
  if (score.status==='completed') return badge('Scored','comp');
  if (score.status==='pending') return badge('Pending review','warn');
  return badge('No submission','muted');
}
function fmtScore(score, metric) {
  const v = score[metric];
  if (Array.isArray(v)) return `${v[0].toFixed(1)}–${v[1].toFixed(1)}%`;
  return percent(v);
}
function metricData(data, metric) {
  return data[metric];
}

function scatter() {
  const x = value => 56 + (value-20)/100*421;
  const y = value => 244 - value/21*210;
  const xAxis = [20,40,60,80,100,120].map(v=>`<line class="chart-grid" x1="${x(v)}" x2="${x(v)}" y1="34" y2="244"/><text class="chart-axis" x="${x(v)}" y="264" text-anchor="middle">${v}</text>`).join('');
  const yAxis = [0,5,10,15,20].map(v=>`<line class="chart-grid" x1="56" x2="477" y1="${y(v)}" y2="${y(v)}"/><text class="chart-axis" x="45" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('');
  const points = benchmark.tasks.map((t,index)=>{
    const overlaps=benchmark.tasks.slice(0,index).filter(p=>p.nodes===t.nodes&&p.depth===t.depth).length;
    const desc=`${t.id} · ${t.title} · ${t.nodes} nodes · depth ${t.depth}`;
    return `<a class="ch-point" data-spot="${t.num}" ${scatterLink(t)} aria-label="${esc(desc)}"><title>${esc(desc)}</title><circle cx="${x(t.nodes)+overlaps*4}" cy="${y(t.depth)+overlaps*4}" r="5.8" fill="${palette[t.paradigm]}"/></a>`;
  }).join('');
  return `<figure class="hero-chart" aria-label="Interactive scatterplot of task tree size and depth">
    ${corpusPreview ? '' : '<div class="chart-top"><span class="label">Benchmark corpus</span><h2>How large are the research trees?</h2></div>'}
    <div class="chart-area"><svg viewBox="0 0 500 294" aria-label="Total ERT nodes by tree depth">
      ${xAxis}${yAxis}<path d="M56 34 V244 H477" fill="none" stroke="#93836e"/>
      <text class="chart-label" x="56" y="23">Tree depth (levels)</text>
      <text class="chart-label" x="266.5" y="284" text-anchor="middle">Nodes per research tree</text>
      ${points}
    </svg></div>
    ${legend(paradigms.map(p=>[p,palette[p]]))}
    <figcaption class="chart-caption" id="scatter-caption">Each dot is one paper. Select a dot to open its task.</figcaption>
  </figure>`;
}

function overview() {
  const highlights=[1,2,25].map(id=>benchmark.tasks.find(t=>t.num===id));
  const astra=benchmark.models.find(model=>model.name==='GPT-6.2 Astra');
  const diagnostic=benchmark.stages.find(stage=>stage.label==='Diagnostic');
  const diagnosticMastered=16;
  const checkpoints=benchmark.tasks.reduce((sum,task)=>sum+task.checkpoints,0);
  return `<section class="shell hero">
    <div>
      <div class="eyebrow">Blind empirical reconstruction</div>
      <h1><span class="screen-reader">${siteName}: </span>Can AI Agents Meet the Standards of <em>Economics’ Top Five Journals</em></h1>
      <p class="hero-lede">FrontierEcon evaluates whether AI agents can conduct end-to-end empirical economics research and support their conclusions with evidence. Given a research brief and data, agents complete an Epistemic Research Tree (ERT).</p>
      <div class="actions"><a class="button" href="#tasks">Explore 30 tasks</a><a class="button secondary" href="#leaderboard">View leaderboard</a></div>
      <p class="hero-note">30 studies from economics’ top five journals · 2026 corpus</p>
    </div>
    ${scatter()}
  </section>
  <div class="metrics-band"><div class="shell metrics">
    ${[[benchmark.tasks.length,'Source studies'],[checkpoints.toLocaleString('en-US'),'Primary checkpoints'],[benchmark.models.length,'Evaluated systems'],[percent(astra.full.strict),'Top-5 Mastery · equal-paper average']].map(([n,label])=>`<div class="metric"><strong>${n}</strong><span>${label}</span></div>`).join('')}
  </div></div>
  <section class="section shell">
    <div class="section-head"><div><div class="eyebrow">The task collection</div><h2>From paper to benchmark task</h2><p class="section-lede">Open a paper to see its research question, the original task, the expert oracle, and how each model scored.</p></div><a href="#tasks" class="button secondary">Browse all tasks</a></div>
    <div class="grid-3">${highlights.map(t=>`<a class="panel feature-slot" href="${taskRoute(t)}">${metadata(t)}<h3>${esc(t.title)}</h3><p>${esc(t.design)}</p><span class="quiet">${t.checkpoints} scored checkpoints</span></a>`).join('')}</div>
  </section>
  <section class="section shell">
    <div class="section-head"><div><div class="eyebrow">Model performance</div><h2>From rigor to mastery</h2><p class="section-lede">With each paper weighted equally, ${modelLabel(astra)} with Codex achieves <strong>${percent(astra.full.rigorous)}</strong> ${measures.rigorous} and <strong>${percent(astra.full.strict)}</strong> ${measures.strict}. Across the diagnostic checkpoints, it reaches ${measures.strict} on <strong>${diagnosticMastered} of ${diagnostic.count} (${percent(100*diagnosticMastered/diagnostic.count)})</strong>.</p></div><a href="#analysis" class="button secondary">Explore results</a></div>
    <div class="panel panel-pad"><h3>${measures.rigorous} · equal-paper average</h3>${scoreBars([...benchmark.models].sort((a,b)=>b.full.rigorous-a.full.rigorous).map(m=>[m,m.full.rigorous,m.color]))}</div>
  </section>`;
}

function catalogRows() {
  const {q,journal,paradigm,sort}=state.catalog;
  const value=q.trim().toLowerCase();
  const rows=benchmark.tasks.filter(t=>(!journal||t.journal===journal)&&(!paradigm||t.paradigm===paradigm)
    &&(!value||[t.id,t.id.replace('-','_'),t.id.replace('ERT-','DAT_'),t.title,t.authors,t.slug,t.field,t.design,t.question].some(cell=>cell?.toLowerCase().includes(value))));
  if(sort==='difficulty') rows.sort((a,b)=>a.average-b.average);
  if(sort==='size') rows.sort((a,b)=>b.nodes-a.nodes);
  if(sort==='title') rows.sort((a,b)=>a.title.localeCompare(b.title));
  return {count:rows.length,html:rows.length?rows.map(t=>`<tr>
    <td class="id">${t.id}</td><th scope="row"><a class="table-link" href="${taskRoute(t)}">${esc(t.title)}</a><span class="cell-sub">${esc(t.authors.replaceAll('; ', ' · '))}</span></th>
    <td>${badge(t.journal)}</td><td>${esc(t.paradigm)}</td><td class="num">${t.nodes}</td><td class="num">${percent(t.average)}</td></tr>`).join(''):'<tr><td colspan="6" class="empty">No papers match these filters.</td></tr>'};
}
function catalog() {
  return `${pageHead('Task explorer','Browse the 30 papers and open a task to inspect the prompt, reference tree, and model scores.','Benchmark corpus')}
  <section class="shell details">
    <div class="toolbar">
      <input class="input main-search" type="search" data-input="catalog.q" aria-label="Search papers" placeholder="Search titles, authors, methods, or ERT IDs" value="${esc(state.catalog.q)}">
      ${select('catalog.journal','Filter by journal',[['','All journals'],...journals.map(v=>[v,v])],state.catalog.journal)}
      ${select('catalog.paradigm','Filter by paradigm',[['','All paradigms'],...paradigms.map(v=>[v,v])],state.catalog.paradigm)}
      ${select('catalog.sort','Sort tasks',[['id','Task ID'],['difficulty','Hardest first'],['size','Most nodes'],['title','Title A–Z']],state.catalog.sort)}
      <button class="button secondary" data-action="clear-catalog">Clear</button>
    </div>
    <p id="task-count" class="quiet" aria-live="polite">${catalogRows().count} of 30 tasks</p>
    <div class="scroll-table"><table><thead><tr><th scope="col">Task</th><th scope="col">Source paper</th><th scope="col">Journal</th><th scope="col">Paradigm</th><th scope="col" class="num">ERT nodes</th><th scope="col" class="num">6-system rigor</th></tr></thead><tbody id="catalog-rows">${catalogRows().html}</tbody></table></div>
    <p class="note">The six-system mean of Substantive Rigor on each task is the difficulty statistic reported in the evaluation compendium.</p>
  </section>`;
}

function scoreBars(entries) {
  return `<div class="chart-bars">${entries.map(([label,value,color,max=100])=>`<div class="bar-row">${typeof label==='string'?`<span>${esc(label)}</span>`:modelLabel(label)}<span class="bar-track" aria-hidden="true"><i style="width:${value*100/max}%;--color:${color}"></i></span><strong class="num">${max===100?percent(value):value}</strong></div>`).join('')}</div>`;
}

function leaderboard() {
  const {scope,metric}=state.leaderboard;
  const available = scope==='micro'?['rigorous','strict']:Object.keys(measures);
  const ordered=[...benchmark.models].sort((a,b)=>metricData(b[scope],metric)-metricData(a[scope],metric));
  const values=ordered.map(m=>{
    const cols=available.map(key=>{
      const ci=scope==='full'&&m.ci[key]?.length===2?`<span class="cell-sub">95% CI ${m.ci[key].join('–')}</span>`:'';
      const count=scope==='micro'?`<span class="cell-sub">${m.microCount[key].toLocaleString()} / 1,603</span>`:'';
      return `<td class="num">${key===metric?'<strong>':''}${percent(metricData(m[scope],key),2)}${key===metric?'</strong>':''}${ci}${count}</td>`;
    }).join('');
    return `<tr><td class="rank">${ordered.indexOf(m)+1}</td><th scope="row">${modelLabel(m,{harness:true})}</th>
      <td class="num">${m.completed}/30${m.pending?'<span class="cell-sub">1 pending</span>':''}</td>${cols}</tr>`;
  }).join('');
  const scopeSummary={
    full:'Each of the 30 papers has equal weight. Missing submissions count as zero. The GLM 5.4 exception is noted below.',
    submitted:'Each system’s finalized papers have equal weight. The set of papers can differ by system.',
    micro:'Passed checkpoints are pooled across all 1,603 primary checkpoints. Each checkpoint has equal weight, so papers with more checkpoints contribute more.'
  };
  return `${pageHead('Leaderboard',`Eight model–harness systems evaluated by the same ${modelLabel({name:'Qwen4 Max'})} judge. Results are frozen on December 6, 2026.`,'Benchmark results')}
  <section class="shell details">
    <div class="toolbar" id="leader-controls">
      ${select('leaderboard.scope','Aggregation scope',[['full','All 30 · equal-paper average'],['submitted','Finalized papers · equal-paper average'],['micro','All checkpoints · pooled']],scope)}
      ${select('leaderboard.metric','Rank by',available.map(key=>[key,`Rank by ${measures[key]}`]),metric)}
      <button class="button secondary" data-action="export">Download score CSV</button>
    </div>
    <p class="quiet">${scopeSummary[scope]}</p>
    <div class="scroll-table"><table><thead><tr><th scope="col">Rank</th><th scope="col">Model / harness</th><th scope="col" class="num">Scored</th>${available.map(k=>`<th scope="col" class="num">${measures[k]}</th>`).join('')}</tr></thead><tbody>${values}</tbody></table></div>
    <p class="note">GLM 5.4’s paper averages use 29 finalized papers because ERT-024 remains pending. The pooled view uses the full 1,603-checkpoint denominator for every system. The evaluation compendium reports confidence intervals for the full-paper view.</p>
    <div class="panel panel-pad" style="margin-top:22px"><h3>${measures[metric]}</h3>${scoreBars(ordered.map(m=>[m,m[scope][metric],m.color]))}</div>
    <div class="actions" style="margin-top:20px"><a class="button secondary" href="#analysis">Explore the task × model matrix</a><a class="subtle-link" href="#methodology">How scoring works</a></div>
  </section>`;
}

const detailTabs = [['paper','Source paper'],['prompt','Task prompt'],['oracle','Oracle & rubric'],['results','Model results']];
function detail(task, tab) {
  const index = detailTabs.findIndex(([key])=>key===tab);
  const previous=benchmark.tasks[task.num-2];
  const next=benchmark.tasks[task.num];
  return `<section class="shell detail-head">
    <div class="breadcrumb"><a class="subtle-link" href="#tasks">All tasks</a><span>/</span><span>${task.id}</span></div>
    ${metadata(task)}<h1>${esc(task.title)}</h1><p class="quiet">${esc(task.authors.replaceAll('; ', ' · '))}</p>
    <div class="tabs" aria-label="Task sections">${detailTabs.map(([key,label],i)=>`<a href="${taskRoute(task,key)}" ${i===index?'aria-current="page"':''}>${label}</a>`).join('')}</div>
  </section><section class="shell details"><div id="task-content">${tab==='paper'?paper(task):tab==='results'?taskResults(task):'<p class="quiet">Loading task materials…</p>'}</div>
  <div class="source-row task-pager">${previous?`<a class="button secondary small" href="${taskRoute(previous,tab)}">Previous · ${previous.id}</a>`:''}${next?`<a class="button secondary small" href="${taskRoute(next,tab)}">Next · ${next.id}</a>`:''}</div></section>`;
}
function facts(list) {
  return `<dl class="facts">${list.map(([name,value])=>`<div><dt>${name}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}
function paper(t) {
  return `<div class="detail-grid"><article class="panel">
    <h2>Source paper</h2>
    <p class="quiet">${esc(t.venue)} · 2026 benchmark corpus</p>
    <h3>Research question</h3><p lang="zh">${esc(t.question)}</p>
    <h3>Data sources</h3><p lang="zh">${esc(t.data)}</p>
    <div class="source-row">${ext(t.doi,t.linkLabel??'Read the original paper','button small')}</div>
    <p class="note">${esc(t.citation)}</p>
  </article><aside class="panel"><h3>Research design</h3>${facts([
    ['Field',t.field],['Identification',t.design],['Estimation',t.method],['Measurement',t.measurement],
    ['Total ERT nodes',t.nodes],['Primary checkpoints',t.checkpoints],['Supplemental nodes',t.nodes-t.checkpoints]])}</aside></div>`;
}
function inlineMarkup(str) {
  return esc(str)
    .replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
}
function promptMarkup(markdown) {
  const out=[];
  let block=null;
  const close=()=>{if(block){out.push(`</${block}>`);block=null;}};
  for(const line of markdown.replaceAll('\r','').split('\n')){
    if(line.startsWith('```')){
      if(block==='pre'){out.push('</code></pre>');block=null;}
      else {close();out.push('<pre><code>');block='pre';}
      continue;
    }
    if(block==='pre'){out.push(esc(line)+'\n');continue;}
    if(!line.trim()){close();continue;}
    const head=line.match(/^#{1,6}\s+(.+)/);
    const list=line.match(/^\s*(?:(\d+)\.\s+|[-*]\s+)(.*)$/);
    if(head){close();out.push(`<h3>${inlineMarkup(head[1])}</h3>`);continue;}
    if(list){
      const kind=list[1]?'ol':'ul';
      if(block!==kind){close();out.push(`<${kind}>`);block=kind;}
      out.push(`<li>${inlineMarkup(list[2])}</li>`);continue;
    }
    if(block!=='p'){close();out.push('<p>');block='p';}
    out.push(inlineMarkup(line)+' ');
  }
  if(block==='pre')out.push('</code></pre>');else close();
  return out.join('');
}
function taskPrompt(t,data) {
  return `<article class="reading"><h2>Task prompt</h2><p class="section-lede">The instructions distributed to agents, with the anonymized ERT supplied in their task environment.</p>
  <div class="source-row">${ext(data.source.prompt,'Prompt source')}<button class="button secondary small" data-action="prompt-download">Download prompt</button></div>
  <div class="panel panel-pad prompt">${promptMarkup(data.prompt)}</div></article>
  <section style="margin-top:34px"><h2>Agent-visible ERT</h2><p class="section-lede">Nodes retain anonymized IDs and types. The edges preserve the provided research structure.</p>
  ${treeControls('blank', false)}<div id="blank-graph">${treeSvg(data.graph.nodes,data.graph.edges,state.blank.zoom,false)}</div>${nodeLegend()}</section>`;
}

function nodeLegend() {
  return legend(Object.entries(roles).map(([type,label])=>[label,palette[type]]));
}
function nodeLabel(node) {
  const text=String(node.label??node.id).replace(/<\/?b>/gi,'').replaceAll('\\n','\n').split('\n').map(s=>s.trim()).filter(Boolean);
  if(text[0]&&(text[0]===node.id||text[0].startsWith(`${node.id} ·`)||text[0].startsWith(`${node.id} |`)))text.shift();
  return text[0]??node.id;
}
function treeControls(which, showGraph) {
  return `<div class="tree-tools">
  ${which==='blank'?'<button class="button secondary small" data-action="blank-download">Download tree JSON</button>':`<button class="button secondary small" data-action="toggle-graph" aria-expanded="${showGraph}">${showGraph?'Hide':'Show'} reference tree</button>`}
  ${which==='blank'||showGraph?`<div class="tree-zoom"><button class="button secondary small" data-action="zoom-out" data-tree="${which}" aria-label="Zoom out">−</button><button class="button secondary small" data-action="zoom-in" data-tree="${which}" aria-label="Zoom in">+</button><button class="button secondary small" data-action="zoom-reset" data-tree="${which}">Reset</button></div>`:''}</div>`;
}
function treeSvg(nodes,edges,zoom,interactive) {
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const children=new Map(nodes.map(n=>[n.id,[]]));
  const parents=new Set();
  for(const [from,to] of edges){
    if(children.has(from)&&byId.has(to)){children.get(from).push(to);parents.add(to);}
  }
  const points=new Map();
  let row=0;
  const add=(id,depth)=>{
    if(points.has(id)) return points.get(id).y;
    const point={x:14+depth*91,y:0};
    points.set(id,point);
    const ys=children.get(id).filter(child=>!points.has(child)).map(child=>add(child,depth+1));
    point.y=ys.length?(ys[0]+ys.at(-1))/2:17+row++*32;
    return point.y;
  };
  nodes.filter(n=>!parents.has(n.id)).forEach(n=>add(n.id,0));
  nodes.forEach(n=>{if(!points.has(n.id))add(n.id,0);});
  const width=Math.max(...[...points.values()].map(p=>p.x))+88, height=row*32+6;
  const links=edges.filter(([a,b])=>points.has(a)&&points.has(b)).map(([a,b])=>{
    const src=points.get(a),dst=points.get(b),mid=(src.x+65+dst.x)/2;
    return `<path class="tree-edge" d="M${src.x+65} ${src.y} C${mid} ${src.y},${mid} ${dst.y},${dst.x} ${dst.y}"/>`;
  }).join('');
  const marks=nodes.map(n=>{
    const p=points.get(n.id), shade=palette[n.type]??'#777';
    const selected=state.oracle.selected===n.id&&interactive;
    return `<g class="tree-node${selected?' selected':''}" transform="translate(${p.x} ${p.y-11})" ${interactive?`role="button" tabindex="0" data-node="${esc(n.id)}" aria-label="${esc(nodeLabel(n))}"`:''}>
    <title>${esc(n.id)} · ${esc(roles[n.type]??n.type)}${interactive?' · '+esc(nodeLabel(n)):''}</title>
    <rect width="65" height="22" rx="4" fill="${shade}" fill-opacity=".14" stroke="${shade}"/>
    <text x="32.5" y="15" fill="#32291e" text-anchor="middle" font-size="11" font-family="monospace">${esc(n.id)}</text></g>`;
  }).join('');
  return `<div class="tree-frame" tabindex="0" aria-label="Scrollable research tree"><svg width="${width*zoom}" height="${height*zoom}" viewBox="0 0 ${width} ${height}" role="group" aria-label="Research tree with ${nodes.length} nodes">${links}${marks}</svg></div>`;
}

function oraclePanel(t,data) {
  if(!state.oracle.selected)state.oracle.selected=data.oracle.nodes[0].id;
  return `<h2>Expert oracle</h2><p class="section-lede">Explore the reference ERT, source locators, and scoring criteria. Node labels and criteria retain the language of the project materials.</p>
  <div class="source-row">${ext(data.source.rubric,'Verifier rubric source')}<button class="button secondary small" data-action="oracle-download">Download reference JSON</button></div>
  <div id="oracle-tree-controls">${treeControls('oracle',state.oracle.showGraph)}</div><div id="oracle-graph">${state.oracle.showGraph?treeSvg(data.oracle.nodes,data.oracle.edges,state.oracle.zoom,true):''}</div>
  <div class="toolbar"><input type="search" class="input main-search" data-input="oracle.q" aria-label="Search reference nodes" placeholder="Search node IDs, titles, and criteria" value="${esc(state.oracle.q)}">
  ${select('oracle.type','Filter nodes by type',[['','All node types'],...Object.entries(roles)],state.oracle.type)}</div>
  <div class="oracle-grid"><div class="node-list" id="oracle-list" aria-label="Reference nodes">${oracleList(data)}</div>
  <article class="panel panel-pad node-ref" id="oracle-node" aria-live="polite">${oracleNode(data)}</article></div>
  <div style="margin-top:10px">${nodeLegend()}</div>`;
}
function oracleList(data) {
  const q=state.oracle.q.trim().toLowerCase();
  const filtered=data.oracle.nodes.filter(n=>(!state.oracle.type||n.type===state.oracle.type)&&(!q||[
    n.id,n.label,...n.criteria.map(c=>c.requirement)].some(x=>String(x??'').toLowerCase().includes(q))));
  return filtered.length?filtered.map(n=>`<button type="button" class="node-button" data-node="${esc(n.id)}" aria-pressed="${n.id===state.oracle.selected}">${dot(palette[n.type])}<span class="id">${esc(n.id)}</span><span lang="zh">${esc(nodeLabel(n))}</span></button>`).join(''):'<p class="empty">No reference nodes match these filters.</p>';
}
function sourceItems(value) {
  if(!value)return [];
  if(Array.isArray(value))return value.flatMap(sourceItems);
  if(typeof value==='object')return Object.entries(value).flatMap(([k,v])=>sourceItems(v).map(s=>`${k} · ${s}`));
  return [String(value)];
}
function oracleNode(data) {
  const node=data.oracle.nodes.find(n=>n.id===state.oracle.selected);
  if(!node) return '<p>Select a reference node to see its criteria.</p>';
  const label=String(node.label??'').replace(/<\/?b>/gi,'').replaceAll('\\n','\n');
  const sources=sourceItems(node.source);
  const criteria=node.criteria.map((c,i)=>{
    const anchors=Object.entries(c.a??{});
    const req=c.requirement??anchors.find(([key])=>key==='2')?.[1]??'';
    return `<li><span class="id">${esc(c.id??i+1)}</span> <span lang="zh">${esc(req)}</span>
    ${c.s?badge('Supplemental audit','warn'):''}
    ${anchors.length?`<details><summary>Scoring anchors</summary><ul lang="zh">${anchors.map(([level,text])=>`<li><strong>${esc(level)}</strong> · ${esc(sourceItems(text).join(' · '))}</li>`).join('')}</ul>${c.g?.length?`<p class="note">Critical gates · ${esc(c.g.join(', '))}</p>`:''}</details>`:''}</li>`;
  }).join('');
  return `<div class="meta"><span class="id">${esc(node.id)}</span>${badge(roles[node.type]??node.type)}${node.module?badge(String(node.module)):''}</div>
  <h3 lang="zh">${esc(nodeLabel(node))}</h3>
  <p class="quiet" lang="zh" style="white-space:pre-line">${esc(label)}</p>
  ${sources.length?`<details><summary>Source locators</summary><ul lang="zh">${sources.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>`:''}
  <h4>Scoring criteria</h4><ol>${criteria}</ol>`;
}
function taskResults(t) {
  const records=benchmark.models.map((m,i)=>({m,s:t.scores[i]})).sort((a,b)=>{
    const order={completed:0,pending:1,missing:2};
    return order[a.s.status]-order[b.s.status]||Number(b.s.rigorous)-Number(a.s.rigorous);
  });
  return `<h2>Model results</h2><p class="section-lede">This task contains ${t.checkpoints} primary checkpoints. The six-system reference mean for ${measures.rigorous} is ${percent(t.average)}.</p>
  <div class="scroll-table"><table><thead><tr><th scope="col">Model / harness</th><th scope="col">Status</th><th scope="col" class="num">${measures.rigorous}</th><th scope="col" class="num">${measures.strict}</th><th scope="col" class="num">Continuous score</th></tr></thead><tbody>
  ${records.map(({m,s})=>`<tr><th scope="row">${modelLabel(m,{harness:true})}</th><td>${status(s)}</td>${['rigorous','strict','continuous'].map(k=>`<td class="num">${fmtScore(s,k)}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div><p class="note">A scored zero and a missing submission are marked with different statuses. A pending review displays reported bounds when available.</p>`;
}

function heat(value, extra='') {
  return `<span class="matrix-cell ${value>=73?'high':''} ${extra}" style="--heat:${Math.max(0,Math.min(100,value))}%">${percent(value)}</span>`;
}
function resultsMatrix() {
  const {journal,metric}=state.analysis;
  const selected=benchmark.tasks.filter(t=>!journal||t.journal===journal);
  const rows=selected.map(t=>`<tr><th scope="row"><a class="table-link" href="${taskRoute(t,'results')}">${esc(t.title)}</a><span class="cell-sub">${t.id} · ${esc(t.journal)}</span></th>
    ${t.scores.map(s=>{
      if(s.status==='missing')return '<td><span class="matrix-cell missing" title="Missing submission, counted as zero end to end">N/S</span></td>';
      if(s.status==='pending')return `<td><span class="matrix-cell pending" title="Pending review: ${fmtScore(s,metric)}">${Array.isArray(s[metric])?fmtScore(s,metric):'Pending'}</span></td>`;
      return `<td>${heat(s[metric])}</td>`;
    }).join('')}</tr>`).join('');
  return `<h2>Task × model scores</h2><div class="toolbar">
  ${select('analysis.metric','Score shown',Object.entries(measures).filter(([k])=>k!=='bottleneck'),metric)}
  ${select('analysis.journal','Journal',[['','All journals'],...journals.map(j=>[j,j])],journal)}
  <span class="hint">${selected.length} tasks</span></div>
  <div class="scroll-table"><table class="matrix-table"><thead><tr><th scope="col">Task / journal</th>${benchmark.models.map(m=>`<th scope="col" title="${esc(m.name)}">${modelLabel(m,{compact:true})}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
  <p class="note">N/S means no submission. Select a paper to see all scores and submission statuses for that task.</p>`;
}
function stageChart() {
  const {model,compare}=state.analysis;
  const first=benchmark.models[Number(model)], second=benchmark.models[Number(compare)];
  const x=value=>166+value*4.02;
  const y=(i,track)=>48+i*36+track*5;
  const guides=[0,20,40,60,80,100].map(v=>`<line class="chart-grid" x1="${x(v)}" x2="${x(v)}" y1="24" y2="365"/><text class="chart-axis" x="${x(v)}" y="382" text-anchor="middle">${v}%</text>`).join('');
  const rows=benchmark.stages.map((stage,i)=>{
    const tracks=[Number(model),Number(compare)].map((j,k)=>{
      const [rigor,strict]=stage.scores[j], color=benchmark.models[j].color;
      const mid=y(i,k===0?-1:1);
      return `<line x1="${x(strict)}" x2="${x(rigor)}" y1="${mid}" y2="${mid}" stroke="${color}" stroke-width="2" stroke-opacity=".55"/>
      <circle cx="${x(strict)}" cy="${mid}" r="4.5" fill="#fffcf6" stroke="${color}" stroke-width="2"><title>${benchmark.models[j].name} · ${stage.label} · ${measures.strict} ${percent(strict)}</title></circle>
      <circle cx="${x(rigor)}" cy="${mid}" r="4.5" fill="${color}"><title>${benchmark.models[j].name} · ${stage.label} · ${measures.rigorous} ${percent(rigor)}</title></circle>`;
    }).join('');
    return `<text class="chart-label" x="12" y="${y(i,0)+4}">${stage.label} · ${stage.count}</text>${tracks}`;
  }).join('');
  return `<h2>Scores by research stage</h2><p class="section-lede">Scores pool checkpoints within each research stage across finalized submissions. Open marks show ${measures.strict}, and filled marks show ${measures.rigorous}.</p>
  <div class="toolbar">${select('analysis.model','First model',benchmark.models.map((m,i)=>[i,m.name]),model)}${select('analysis.compare','Comparison model',benchmark.models.map((m,i)=>[i,m.name]),compare)}</div>
  <div class="panel panel-pad plot"><div class="model-legend">${[first,second].map(m=>`<span class="model-series">${dot(m.color)}${modelLabel(m)}</span>`).join('')}</div><svg viewBox="0 0 604 394" role="img" aria-label="Comparison of Substantive Rigor and Top-5 Mastery by research stage">${guides}${rows}</svg></div>
  <details style="margin-top:12px"><summary>View exact values</summary><div class="scroll-table"><table><thead><tr><th scope="col">Stage</th><th scope="col">Checkpoints</th><th scope="col">${modelLabel(first,{compact:true})} · ${measures.rigorous} / ${measures.strict}</th><th scope="col">${modelLabel(second,{compact:true})} · ${measures.rigorous} / ${measures.strict}</th></tr></thead>
  <tbody>${benchmark.stages.map(s=>`<tr><th scope="row">${s.label}</th><td>${s.count}</td><td>${s.scores[Number(model)].map(v=>percent(v)).join(' / ')}</td><td>${s.scores[Number(compare)].map(v=>percent(v)).join(' / ')}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function pairwise() {
  return `<h2>Head-to-head results</h2><p class="section-lede">Each cell reports wins, ties, and losses for the row model against the column model on their jointly scored tasks. The comparison uses ${measures.rigorous}.</p>
  <div class="scroll-table"><table class="matrix-table"><thead><tr><th scope="col">Model</th>${benchmark.models.map(m=>`<th scope="col" title="${esc(m.name)}">${modelLabel(m,{compact:true})}</th>`).join('')}</tr></thead><tbody>
  ${benchmark.paired.map((row,i)=>`<tr><th scope="row">${modelLabel(benchmark.models[i])}</th>${row.map(cell=>cell?`<td>${heat(cell[3])}<span class="cell-sub">${cell.slice(0,3).join(' / ')}</span></td>`:'<td>—</td>').join('')}</tr>`).join('')}
  </tbody></table></div>`;
}
function corpus() {
  const {journal}=state.analysis;
  const items=benchmark.tasks.filter(t=>!journal||t.journal===journal).sort((a,b)=>b.nodes-a.nodes);
  const links=items.map(t=>`<tr><th scope="row"><a class="table-link" href="${taskRoute(t,'oracle')}">${t.id}</a></th><td>${badge(t.journal)}</td>
    <td style="width:72%"><div class="stacked-types" aria-label="${esc(Object.entries(t.types).map(([k,v])=>`${roles[k]} ${v}`).join(', '))}">${Object.keys(roles).filter(k=>t.types[k]).map(k=>`<span style="width:${t.types[k]/117*100}%;background:${palette[k]}" title="${roles[k]} · ${t.types[k]}"></span>`).join('')}</div></td>
    <td class="num">${t.nodes}</td><td class="num">${t.depth}</td></tr>`).join('');
  const transition=Object.keys(roles).map(from=>`<tr><th scope="row">${roles[from]}</th>${Object.keys(roles).map(to=>{const record=benchmark.transitions.find(r=>r[0]===from&&r[1]===to);return `<td class="num">${record?.[2]??0}</td>`;}).join('')}</tr>`).join('');
  return `<h2>Corpus structure</h2>
  <div class="grid-2" style="margin-bottom:19px">
    <div class="panel panel-pad"><h3>Journals</h3>${scoreBars(journals.map((j,i)=>[j,benchmark.tasks.filter(t=>t.journal===j).length,benchmark.models[i].color,14]))}</div>
    <div class="panel panel-pad"><h3>Empirical paradigms</h3>${scoreBars(paradigms.map(p=>[p,benchmark.tasks.filter(t=>t.paradigm===p).length,palette[p],14]))}</div>
  </div>
  <div class="toolbar">${select('analysis.journal','Filter corpus structure by journal',[['','All journals'],...journals.map(j=>[j,j])],journal)}</div>
  <div style="margin-bottom:8px">${nodeLegend()}</div>
  <div class="scroll-table"><table><thead><tr><th scope="col">Task</th><th scope="col">Journal</th><th scope="col">Node composition</th><th scope="col" class="num">Nodes</th><th scope="col" class="num">Depth (levels)</th></tr></thead><tbody>${links}</tbody></table></div>
  <h3 style="margin-top:28px">Transitions between node types</h3><p class="quiet">Rows are parent types and columns are child types across all 1,637 edges in the task trees.</p>
  <div class="scroll-table"><table><thead><tr><th scope="col">Parent / child</th>${Object.values(roles).map(role=>`<th scope="col" class="num">${role}</th>`).join('')}</tr></thead><tbody>${transition}</tbody></table></div>`;
}
function gallery() {
  return `<h2>Research figures</h2><p class="section-lede">Figures 6–10 from the supplied figure archive. Pilot results in the rubric figure use the pilot scoring snapshot.</p>
  <div class="figure-gallery">${figures.map(([title,desc],i)=>`<figure class="panel"><a href="figures/${i+6}.pdf" target="_blank" rel="noopener" aria-label="Open figure ${i+6} PDF"><img src="figures/${i+6}.webp" loading="lazy" alt="${esc(title)}"></a><figcaption><span class="label">Figure ${i+6}</span><h3>${title}</h3><p>${desc}</p><a class="subtle-link" href="figures/${i+6}.pdf" target="_blank" rel="noopener">Open figure PDF</a></figcaption></figure>`).join('')}</div>`;
}
const analysisViews={matrix:['Task matrix',resultsMatrix],stages:['Research stages',stageChart],pairwise:['Head to head',pairwise],corpus:['Corpus',corpus],figures:['Figures',gallery]};
function analysis() {
  return `${pageHead('Results analysis','Examine the score distribution across papers and research stages, compare systems directly, and explore the ERT corpus.','Benchmark results')}
  <section class="shell details"><div class="tabs" aria-label="Analysis views">
  ${Object.entries(analysisViews).map(([k,[label]])=>`<a href="#analysis/${k}" ${k===state.analysis.mode?'aria-current="page"':''}>${label}</a>`).join('')}</div>
  <div id="analysis-content">${analysisViews[state.analysis.mode][1]()}</div></section>`;
}
function methodology() {
  return `${pageHead('Evaluation protocol','FrontierEcon evaluates end-to-end empirical economics research from a research brief, data, and an anonymized Epistemic Research Tree (ERT).','Benchmark methods')}
  <section class="shell protocol">
  <h2>What the agent receives and submits</h2>
  <p>Each one-shot task supplies a research brief, a data package, and an anonymized ERT with typed nodes and structural edges. Agents work in a terminal environment and submit a filled tree in <code>/app/submission/answer.json</code>, with code and results supporting the empirical claims.</p>
  <h2>Reference checkpoints</h2><p>Economics and AI specialists construct reference ERTs and score evidence against anchored 0–4 criteria. The corpus contains 1,603 primary checkpoints and 68 additional audit nodes. Supplemental audits cover limitations such as missing archives. Critical gates cap the affected checkpoint when evidence reveals a fatal econometric error.</p>
  <div class="scroll-table"><table><thead><tr><th scope="col">Metric</th><th scope="col">Scoring rule</th></tr></thead><tbody>
  <tr><th scope="row">${measures.strict}</th><td>Every primary criterion at the checkpoint reaches level 4 and no critical gate triggers.</td></tr>
  <tr><th scope="row">${measures.rigorous}</th><td>Every primary criterion reaches level 3 or above and no critical gate triggers.</td></tr>
  <tr><th scope="row">Basic execution</th><td>Every primary criterion reaches level 2 or above and no critical gate triggers.</td></tr>
  <tr><th scope="row">Weakest link</th><td>The minimum primary criterion level, divided by 4, subject to any gate cap.</td></tr>
  <tr><th scope="row">Continuous score</th><td>95% weighted research rubric and 5% artifact checks.</td></tr>
  </tbody></table></div>
  <h2>Aggregation</h2>
  <ul><li>The full-corpus paper average gives each paper equal weight and counts missing submissions as zero.</li><li>The finalized-paper average gives equal weight to each finalized paper for a system.</li><li>The pooled checkpoint rate divides the total number of passed checkpoints by 1,603, so each checkpoint has equal weight.</li></ul>
  <p>Final results use the December 6, 2026 evaluation freeze with ${modelLabel({name:'Qwen4 Max'})} at temperature 0 and thinking disabled.</p>
  <div class="actions"><a href="#leaderboard" class="button">View leaderboard</a><a href="#tasks" class="button secondary">Browse tasks</a></div>
  </section>`;
}

function setNav(page) {
  for(const control of nav){
    if(control.dataset.nav===page)control.setAttribute('aria-current','page');
    else control.removeAttribute('aria-current');
  }
}
async function getData(path) {
  const response=await fetch(path);
  if(!response.ok)throw new Error(`Could not load ${path}`);
  return response.json();
}
function getTask(task) {
  if(!fileCache.has(task.num)){
    fileCache.set(task.num,getData(`data/${String(task.num).padStart(3,'0')}.json`).catch(error=>{
      fileCache.delete(task.num);throw error;
    }));
  }
  return fileCache.get(task.num);
}
async function loadTaskView(view) {
  try{
    const data=await getTask(view.task);
    if(taskView!==view)return;
    view.data=data;
    document.querySelector('#task-content').innerHTML=view.tab==='prompt'?taskPrompt(view.task,data):oraclePanel(view.task,data);
  }catch{
    if(taskView!==view)return;
    document.querySelector('#task-content').innerHTML='<p>Could not load task materials.</p><button class="button secondary" data-action="retry-task">Retry</button>';
  }
}
function renderRoute() {
  if (corpusPreview) {
    main.innerHTML = scatter();
    return;
  }
  const [page='overview',first,second]=location.hash.slice(1).split('/');
  const lastTask=taskView?.task?.num;
  taskView=null;
  if(page==='task'){
    const task=benchmark.tasks.find(t=>t.num===Number(first));
    const tab=detailTabs.some(([key])=>key===second)?second:'paper';
    setNav('tasks');
    if(!task){document.title='Task not found | '+siteName;main.innerHTML=`${pageHead('Task not found','Select a paper from the task explorer.','Benchmark corpus')}<section class="shell details"><a class="button" href="#tasks">All tasks</a></section>`;return;}
    if(lastTask!==task.num){
      state.oracle={type:'',q:'',selected:null,zoom:1,showGraph:false};
      state.blank.zoom=1;
    }
    const view={task,tab};
    taskView=view;
    document.title=`${task.id} · ${task.title} | ${siteName}`;
    main.innerHTML=detail(task,tab);
    if(tab==='prompt'||tab==='oracle')loadTaskView(view);
    return;
  }
  setNav(page||'overview');
  const pages={overview,tasks:catalog,leaderboard,analysis,methodology};
  if(page==='analysis')state.analysis.mode=Object.hasOwn(analysisViews,first)?first:'matrix';
  const view=Object.hasOwn(pages,page)?pages[page]:overview;
  const pageTitles={tasks:'Task explorer',leaderboard:'Leaderboard',analysis:'Results analysis',methodology:'Evaluation protocol'};
  document.title=Object.hasOwn(pageTitles,page)?`${pageTitles[page]} | ${siteName}`:`${siteName}: ${paperTitle}`;
  main.innerHTML=view();
}
function refreshCatalog() {
  const state=catalogRows();
  document.querySelector('#catalog-rows').innerHTML=state.html;
  document.querySelector('#task-count').textContent=`${state.count} of 30 tasks`;
}
function refreshOracleList() {
  document.querySelector('#oracle-list').innerHTML=oracleList(taskView.data);
}
function updateOracleNode(nodeId,focus) {
  if(!taskView?.data)return;
  state.oracle.selected=nodeId;
  for(const element of main.querySelectorAll('[data-node]')){
    const selected=element.dataset.node===nodeId;
    if(element.tagName==='BUTTON')element.setAttribute('aria-pressed',String(selected));
    else element.classList.toggle('selected',selected);
  }
  document.querySelector('#oracle-node').innerHTML=oracleNode(taskView.data);
  if(focus&&window.matchMedia('(max-width: 760px)').matches)
    document.querySelector('#oracle-node').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function refreshGraph(which) {
  const data=taskView.data;
  if(which==='blank'){
    const graph=data.graph;
    document.querySelector('#blank-graph').innerHTML=treeSvg(graph.nodes,graph.edges,state.blank.zoom,false);
    return;
  }
  document.querySelector('#oracle-tree-controls').innerHTML=treeControls('oracle',state.oracle.showGraph);
  document.querySelector('#oracle-graph').innerHTML=state.oracle.showGraph
    ?treeSvg(data.oracle.nodes,data.oracle.edges,state.oracle.zoom,true):'';
}
function download(filename,body,type) {
  const local=URL.createObjectURL(new Blob([body],{type}));
  const anchor=document.createElement('a');
  anchor.href=local;anchor.download=filename;
  document.body.append(anchor);
  anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(local),1000);
}
function exportScores() {
  const quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const entries=[['task','source_paper','journal','paradigm','primary_checkpoints','model','harness','status','rigorous_pct','strict_pct','continuous_pct']];
  benchmark.tasks.forEach(t=>benchmark.models.forEach((m,i)=>{
    const s=t.scores[i];
    entries.push([t.id,t.title,t.journal,t.paradigm,t.checkpoints,m.name,m.harness,s.status,s.rigorous,s.strict,s.continuous]);
  }));
  download('frontierecon-task-scores.csv',entries.map(row=>row.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
const actions={
  'clear-catalog':()=>{
    state.catalog={q:'',journal:'',paradigm:'',sort:'id'};
    main.innerHTML=catalog();
    main.querySelector('[data-input]').focus();
  },
  'export':exportScores,
  'prompt-download':()=>download(`${taskView.task.id}-task.md`,taskView.data.prompt,'text/markdown;charset=utf-8'),
  'blank-download':()=>download(`${taskView.task.id}-agent-tree.json`,JSON.stringify(taskView.data.graph,null,2),'application/json'),
  'oracle-download':()=>download(`${taskView.task.id}-oracle.json`,JSON.stringify(taskView.data.oracle,null,2),'application/json'),
  'toggle-graph':()=>{
    state.oracle.showGraph=!state.oracle.showGraph;
    refreshGraph('oracle');
    main.querySelector('[data-action="toggle-graph"]').focus();
  },
  'retry-task':()=>loadTaskView(taskView)
};
function changeZoom(element) {
  const {action,tree}=element.dataset;
  const current=state[tree].zoom;
  const next=action==='zoom-reset'?1:current+(action==='zoom-in'?.2:-.2);
  state[tree].zoom=Math.min(2,Math.max(.4,next));
  refreshGraph(tree);
  if(tree==='oracle')main.querySelector(`[data-action="${action}"][data-tree="${tree}"]`)?.focus();
}
function bindInteractions() {
  window.addEventListener('hashchange',()=>{
    renderRoute();
    window.scrollTo({top:0,behavior:'instant'});
  });
  document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus();});
  main.addEventListener('input',event=>{
    const name=event.target.dataset.input;
    if(name==='catalog.q'){state.catalog.q=event.target.value;refreshCatalog();}
    if(name==='oracle.q'){state.oracle.q=event.target.value;refreshOracleList();}
  });
  main.addEventListener('change',event=>{
    const change=event.target.dataset.change;
    if(!change)return;
    const [section,key]=change.split('.');
    state[section][key]=event.target.value;
    if(section==='catalog')refreshCatalog();
    if(section==='oracle')refreshOracleList();
    if(section==='analysis'){
      document.querySelector('#analysis-content').innerHTML=analysisViews[state.analysis.mode][1]();
      main.querySelector(`[data-change="${change}"]`)?.focus();
    }
    if(section==='leaderboard'){
      if(key==='scope'&&state.leaderboard.scope==='micro'&&!['rigorous','strict'].includes(state.leaderboard.metric))state.leaderboard.metric='rigorous';
      main.innerHTML=leaderboard();
      main.querySelector(`[data-change="${change}"]`)?.focus();
    }
  });
  main.addEventListener('click',event=>{
    const node=event.target.closest('[data-node]');
    if(node){updateOracleNode(node.dataset.node,true);return;}
    const element=event.target.closest('[data-action]');
    if(!element)return;
    if(element.dataset.action.startsWith('zoom-'))changeZoom(element);
    else actions[element.dataset.action]?.();
  });
  main.addEventListener('keydown',event=>{
    const node=event.target.closest('[role="button"][data-node]');
    if(node&&(event.key==='Enter'||event.key===' ')){
      event.preventDefault();updateOracleNode(node.dataset.node,true);
    }
  });
  const showSpotlight=event=>{
    const point=event.target.closest('[data-spot]');
    if(!point)return;
    const t=benchmark.tasks[Number(point.dataset.spot)-1];
    document.querySelector('#scatter-caption').innerHTML=`<a ${scatterLink(t)}>${t.id} · ${esc(t.title)}</a> <span>· ${t.nodes} nodes</span>`;
  };
  main.addEventListener('pointerover',showSpotlight);
  main.addEventListener('focusin',showSpotlight);
}
async function start() {
  try {
    benchmark=await getData('data/benchmark.json');
    bindInteractions();
    renderRoute();
  } catch(error) {
    console.error(error);
    main.innerHTML=`<section class="shell loading"><h1>${siteName}</h1><p>Benchmark data could not be loaded. Refresh to try again.</p></section>`;
  }
}
start();
