'use strict';
const KEY='scratchlab-putting-v1';
let db;try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}db=db&&Array.isArray(db.sessions)&&Array.isArray(db.rounds)?db:{sessions:[],rounds:[],active:null};
let page='home',detail=null,filters={from:'',to:'',drill:'all',surface:'all'},compare={from:'',to:''};
const drills=[
{id:'gate',name:'Start-line calibration',skill:'Start line',mins:5,n:12,dist:[6],target:'10 / 12 through the gate',text:'12 putts from 5–6 ft on a straight or nearly straight putt. Use ProTutor, WhyGolf or a railway device. A gate pass is a start-line result, not a holed putt.',kind:'gate'},
{id:'circle',name:'Pressure circle',skill:'Short putting',mins:10,n:18,dist:[4,5,6],target:'13 / 18; build towards 14 / 18',text:'Six putts each from 4, 5 and 6 ft. Move around the hole to vary break and slope. Read → AimPoint feel → aim → one look → stroke.',kind:'make'},
{id:'break',name:'Breaking putts',skill:'Green reading',mins:8,n:12,dist:[6],target:'8 / 12 with intended line + pace',text:'Four balls on each of three slopes: about 1%, 2%, and 2–3%. Feel the slope with your feet, check with a digital level, then record estimate, actual slope and outcome.',kind:'break'},
{id:'birdie',name:'Birdie conversion',skill:'Mid-range conversion',mins:10,n:15,dist:[15,17,19,21,23],target:'18+ points / 30',text:'Three putts at each of 15, 17, 19, 21 and 23 ft, spread across three areas. Holed = 2 points; miss within 2 ft = 1; outside 2 ft = 0.',kind:'birdie'},
{id:'lag',name:'Lag ladder',skill:'Pace control',mins:10,n:12,dist:[30,40,50],target:'10+ points; avoid leaves over 5 ft',text:'Four putts each from 30, 40 and 50 ft, changing the exact starting position. Holed = 2; within target = 1; outside target to 5 ft = 0; over 5 ft = −1. Start with a 3 ft target, progress to 2.5 ft.',kind:'lag'},
{id:'finish',name:'Pressure finish',skill:'Pressure',mins:2,n:5,dist:[5],target:'Five consecutive makes',text:'Putt from different points around the hole at 5 ft. A miss resets the streak. The two-minute time is a guide: finish early whenever you need to.',kind:'streak'}];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s), pct=(a,n)=>n?`${(100*a/n).toFixed(1)}%`:'—',date=s=>new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),dby=id=>[...drills,challenge,quick].find(d=>d.id===id),uid=()=>crypto.randomUUID();
function save(data=db){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{alert('Could not save. Export your data before closing the app.');return false}}
function toast(s){const t=document.createElement('div');t.className='toast';t.textContent=s;document.body.append(t);setTimeout(()=>t.remove(),2800)}
function nav(p){page=p;detail=null;render();window.scrollTo(0,0)}
const btn=(s,fn,cls='')=>`<button class="${cls}" onclick="${fn}">${s}</button>`;
function cardMetric(label,val,note=''){return `<div class="card"><small>${label}</small><div class="metric">${val}</div><small>${note}</small></div>`}
function render(){const titles={home:'Today',practice:'Practice',stats:'Stats',shields:'Levels'};$('#app').innerHTML=`<div class="shell"><header class="top"><div class="brand"><i class="brand-mark" aria-hidden="true"></i><div>Scratch<span>Lab</span></div></div><div class="tag">PUTTING LAB</div></header><main>${db.active&&page==='session'?(current().id===challenge.id?challengeSessionView():sessionView()):detail?summaryView(detail):({home,practice,stats,shields,performance}[page]||home)()}</main><nav class="nav">${Object.entries(titles).map(([k,v])=>btn(v,`nav('${k}')`,(page===k||page==='performance'&&k===Perf.navTab())?'active':'')).join('')}</nav></div><dialog id="level-reveal" class="level-reveal" aria-labelledby="level-reveal-title"><h2 id="level-reveal-title">Practice milestone</h2><div id="level-milestones"></div><form method="dialog"><button class="primary" autofocus>View session review</button></form></dialog>`}
function home(){return performanceUnfinished()+todayOverview()}
function personalPractice(sessions){
  if(!sessions.some(session=>session.attempts.some(attempt=>!['gate','quick'].includes(attempt.drill)))){
    return {drill:challenge.id,detail:'Set a baseline across 5, 10, 15 and 20 ft. The scorecard takes 20 putts.'};
  }
  const ordered=sessions.slice().sort((a,b)=>b.date.localeCompare(a.date)||(b.ended??0)-(a.ended??0));
  const recent=ordered.slice(0,4);
  const focus=practiceFocus(recent,practiceStats(recent,'all'));
  if(focus.drill&&focus.drill!=='quick')return focus;
  const last=ordered.flatMap(session=>session.attempts).find(attempt=>!['gate','quick'].includes(attempt.drill));
  return {drill:last?.drill??'circle',detail:'Repeat a standard test under similar conditions to see how your results are changing.'};
}

function nextPracticeCard(sessions,primary=true,feature=primary){
  const focus=personalPractice(sessions);
  return `<section class="card ${feature?'hero tour-hero':'stats-focus tour-next'}">
    <div class="eyebrow">Next practice</div>
    <div class="tour-hero-content">
      <h2>${dby(focus.drill).name}</h2>
      <p>${focus.detail}</p>
      ${btn(primary?'Start drill':'Set up '+dby(focus.drill).name,`prepare('${focus.drill}')`,primary?'primary tour-action':'')}
    </div>
  </section>`;
}

function todayOverview(){
  const last=db.sessions.at(-1);
  return `<h1 class="tour-page-title">Today</h1>
    ${db.active?`<div class="card row between space tour-resume"><div><h2>Resume practice</h2><p class="muted">${esc(db.active.name)} · ${db.active.attempts.length} recorded</p></div>
      ${btn('Resume',"nav('session')",'primary')}</div>`:''}
    ${nextPracticeCard(db.sessions,!db.active,true)}
    <div class="tour-shortcuts">
      ${btn('Quick Practice',"prepare('quick')",'tour-shortcut')}
      ${btn('Browse drills and plans',"nav('practice')",'tour-shortcut')}
    </div>
    <div class="grid two section">
      <section class="card"><h2>Latest session</h2>
        ${last?`<p>${esc(last.name)} · ${last.attempts.length} recorded</p>${btn('Review result',`showSummary('${last.id}')`,'small')}`:'<p class="muted">Your first saved result will appear here.</p>'}
      </section>
    </div>${dataTools()}`;
}

let practiceMode='drills';
const practiceGroups=[
  ['Start line',['start-line']],
  ['Short putts',['scoring-zone','break']],
  ['Pace & conversion',['birdie','lag','exercise:defence']],
  ['Pressure & games',['finish','100-ft','exercise:round','exercise:pressure']],
  ['Open practice',['quick']]
];
const combinedGames={
  'start-line':{name:'Start Line',meta:'20 putts · WhyGolf',first:'exercise:gate',formats:[['exercise:gate','WhyGolf'],['gate','12-putt calibration']]},
  'scoring-zone':{name:'Scoring Zone',meta:'18 or 30 putts · 4–6 ft',first:'circle',formats:[['circle','18 putts'],['exercise:zone','30 putts']]},
  '100-ft':{name:'100 ft Challenge',meta:'20 putts · Fixed or Random',first:'challenge',formats:[['challenge','Fixed'],['exercise:footage','Random']]}
};
const combinedAlias=Object.fromEntries(Object.entries(combinedGames).flatMap(([key,game])=>game.formats.map(([id])=>[id,key])));
function canonicalPracticeKey(key){return Object.hasOwn(combinedAlias,key)?combinedAlias[key]:key}
function validPracticeKey(key){
  return typeof key==='string'&&practiceGroups.some(([,keys])=>keys.includes(canonicalPracticeKey(key)));
}
function pairedSetup(format){
  const key=canonicalPracticeKey(format),pair=combinedGames[key];
  if(!pair)return '';
  const active=Perf.activeId();
  return `<div class="tour-switch paired-formats" role="group" aria-label="${pair.name} format">
    ${pair.formats.map(([id,label])=>`<button type="button" aria-pressed="${id===format}" ${id!==format&&id.startsWith('exercise:')&&active&&active!==id.slice(9)?'disabled':''} onclick="if(this.getAttribute('aria-pressed')!=='true')switchPairedFormat('${id}')">${label}</button>`).join('')}
  </div>`;
}
function formatDisplayName(id){return ({circle:'Scoring Zone · 18 putts',gate:'Start Line · 12-putt calibration',challenge:'100 ft Challenge · Fixed'}[id]??dby(id).name)}
function setupName(id){const pair=combinedGames[canonicalPracticeKey(id)];return pair?.name??dby(id).name}
function switchPairedFormat(id){
  if(!Object.hasOwn(combinedAlias,id))return;
  if(id.startsWith('exercise:')&&Perf.activeId()){if(Perf.activeId()===id.slice(9))Perf.handle('resume');return;}
  const tags=[...setupTags],draft=$('#new-tag')?.value;
  if(id.startsWith('exercise:'))Perf.handle('open:'+id.slice(9));else prepare(id);
  setupTags=tags;
  const choices=$('#setup-tags');if(choices)choices.innerHTML=tagChoices();
  if(draft&&$('#new-tag')){$('#new-tag').value=draft;const details=$('.tag-editor');if(details)details.open=true}
  refreshTagSelection();
}
function cleanMobile(raw){
  if(!raw||typeof raw!=='object')return {favourites:[],recent:null,lastTags:[]};
  return {
    favourites:Array.isArray(raw.favourites)?[...new Set(raw.favourites.filter(validPracticeKey).map(canonicalPracticeKey))]:[],
    recent:validPracticeKey(raw.recent)?canonicalPracticeKey(raw.recent):null,
    lastTags:validTags(raw.lastTags)?uniqueTags(raw.lastTags):[]
  };
}
function mobilePractice(){return cleanMobile(db.mobile)}
function sessionMobile(key,tags){return {...mobilePractice(),recent:validPracticeKey(key)?canonicalPracticeKey(key):mobilePractice().recent,lastTags:tags.length?uniqueTags(tags):mobilePractice().lastTags}}
function toggleFavourite(key){
  if(!validPracticeKey(key))return;
  key=canonicalPracticeKey(key);
  const mobile=mobilePractice();
  const selected=mobile.favourites.includes(key);
  const updated={...db,mobile:{...mobile,favourites:selected?mobile.favourites.filter(k=>k!==key):[...mobile.favourites,key]}};
  if(!save(updated))return;
  db=updated;
  render();
  document.querySelector('[data-favourite="'+key+'"]')?.focus?.({preventScroll:true});
}
function latestPracticeKey(){
  const m=mobilePractice();if(m.recent)return m.recent;
  const candidates=(db.exercises?.history??[]).slice(0,1).map(x=>({key:'exercise:'+x.id,time:x.started??x.ended??0}));
  const last=db.sessions.at(-1);
  if(last?.plan?.length===1)candidates.push({key:last.plan[0],time:last.started??last.ended??Date.parse(last.date)});
  return canonicalPracticeKey(candidates.sort((a,b)=>b.time-a.time).find(x=>validPracticeKey(x.key))?.key??null);
}
function openPractice(key){
  if(!validPracticeKey(key))return;
  key=canonicalPracticeKey(key);
  const pair=combinedGames[key],active=Perf.activeId();
  if(active&&(key==='exercise:'+active||canonicalPracticeKey('exercise:'+active)===key)){Perf.handle('resume');return}
  const format=pair?.first??key;
  if(format.startsWith('exercise:')){Perf.handle('open:'+format.slice(9));return;}
  prepare(format);
}
// Small putting diagrams for the eleven catalogue entries; the text names the game.
const practiceIconPaths={
  'start-line':'<path d="M3 8v8M21 8v8M3 12h6m6 0h6"/><circle cx="12" cy="12" r="2.15" fill="currentColor" stroke="none"/>',
  'scoring-zone':'<ellipse cx="12" cy="9" rx="4.25" ry="2"/><circle cx="5" cy="15" r="1.4"/><circle cx="12" cy="19" r="1.4"/><circle cx="19" cy="15" r="1.4"/>',
  break:'<ellipse cx="19" cy="5.5" rx="3.2" ry="1.65"/><path d="M6.3 18c5.4.1 9.5-2.7 11.3-8" stroke-dasharray="1 3"/><circle cx="4" cy="18" r="1.65"/>',
  birdie:'<path d="M15 18V5l5.5 2.7L15 10M12.5 18h5M7 15h1m2.5 1.3h1M8 5v5M5.5 7.5h5"/><circle cx="4.5" cy="17.5" r="1.55"/>',
  lag:'<path d="M8.5 6h7M6 12h12M3.5 18h17"/>',
  'exercise:defence':'<ellipse cx="12" cy="12" rx="9" ry="4.6"/><ellipse cx="12" cy="12" rx="4.25" ry="2.2"/><circle cx="17.2" cy="13.2" r="1.1" fill="currentColor" stroke="none"/>',
  finish:'<path d="M4.6 21 9 3.5m-.4 1.5c4.5-2 6.3 3 12 1l-2 8c-5.7 2-7.4-3-12-1m6-8.5-.9 4.1m4.3.9-1 4.1M8 9c4.6-2 6.3 3 12 1"/>',
  '100-ft':'<path d="M2.5 15h14M3 12v6m4.5-5v4m4.5-5v6m4.5-5v4"/><circle cx="20" cy="15" r="1.75" fill="currentColor" stroke="none"/>',
  'exercise:round':'<path d="M3.5 13a8.6 8.6 0 0 1 14.9-6.8L21 8m0-4v4h-4M20.5 11A8.6 8.6 0 0 1 5.6 17.8L3 16m0 4v-4h4"/><text x="12" y="14.8" text-anchor="middle" fill="currentColor" stroke="none" font-size="7" font-weight="750">18</text>',
  'exercise:pressure':'<path d="M5.5 18V6l12.7 1.6-1.1 8.4L5.5 15m-1.7 3h5"/><text x="12.4" y="13.6" text-anchor="middle" fill="currentColor" stroke="none" font-size="6.8" font-weight="750">9</text><path d="m18.4 5.2 1.7-2m-.6 4.5 2.4-.3"/>',
  quick:'<path d="M3.2 12h4m10 0h4M7.2 9.5l2.5 2.5-2.5 2.5m9.8-5-2.5 2.5 2.5 2.5"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>'
};
function practiceIcon(key){
  if(!Object.hasOwn(practiceIconPaths,key))return '';
  return `<span class="practice-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" focusable="false">${practiceIconPaths[key]}</svg></span>`;
}
function practiceCard(key,showFavourite=true){
  key=canonicalPracticeKey(key);
  const pair=combinedGames[key],extra=key.startsWith('exercise:'),d=pair??(extra?Perf.meta(key.slice(9)):dby(key));
  if(!d)return '';
  const meta=pair?pair.meta:extra?d.tag:key==='quick'?'Choose distance and putt count':d.mins+' min · '+(key==='finish'?'Streak challenge':d.n+' putts');
  const favourite=mobilePractice().favourites.includes(key),active=Perf.activeId();
  const resume=active&&canonicalPracticeKey('exercise:'+active)===key;
  const disabled=active&&!resume&&(key.startsWith('exercise:')||pair?.first.startsWith('exercise:'));
  return `<article class="practice-row">
    <button type="button" class="practice-row-open" ${disabled?'disabled':''} onclick="openPractice(&quot;${key}&quot;)">
      ${practiceIcon(key)}<span class="practice-label"><strong>${esc(d.name)}</strong><small>${esc(meta)}</small></span><span class="practice-chevron" aria-hidden="true">${resume?'Resume ›':'›'}</span>
    </button>
    ${showFavourite?`<button type="button" class="practice-star" data-favourite="${key}" aria-label="${favourite?'Remove':'Add'} ${esc(d.name)} ${favourite?'from':'to'} favourites" aria-pressed="${favourite}" onclick="toggleFavourite('${key}')">${favourite?'★':'☆'}</button>`:''}
  </article>`;
}
function practice(){
  const {favourites}=mobilePractice(),last=latestPracticeKey();
  return `<h1 class="tour-page-title">Practice</h1>
    <div class="tour-switch" role="group" aria-label="Practice options">
      ${['drills','plans'].map(mode=>`<button type="button" aria-pressed="${practiceMode===mode}"
        onclick="practiceMode='${mode}';render()">${mode==='drills'?'Drills':'Plans'}</button>`).join('')}
    </div>
    ${practiceMode==='drills'?`
      ${performanceUnfinished()}
      <div class="practice-shortcuts">
        ${last?`<section aria-labelledby="practice-last"><h2 id="practice-last">Last played</h2>${practiceCard(last,false)}</section>`:''}
        <section aria-labelledby="practice-favourites"><h2 id="practice-favourites">Favourites</h2>
          ${favourites.length?favourites.map(key=>practiceCard(key,false)).join(''):'<p class="muted">Tap the star beside a game to pin it here.</p>'}
        </section>
      </div>
      <nav class="practice-jumps" aria-label="Drill groups">${practiceGroups.map(([label],i)=>`<a href="#practice-group-${i}">${label}</a>`).join('')}</nav>
      ${practiceGroups.map(([label,keys],i)=>`<section class="practice-group" id="practice-group-${i}"><h2>${label}</h2>${keys.map(key=>practiceCard(key)).join('')}</section>`).join('')}`:`<div class="tour-library">
      <article class="card tour-drill tour-featured"><div class="eyebrow">45 min · 6 drills</div><h3>Full putting plan</h3>
        <p>Start line, short putts, green reading, mid-range conversion, pace and pressure.</p>
        ${btn('Full plan · 45 min',"prepare('full')",'tour-card-action primary')}</article>
      <article class="card tour-drill"><div class="eyebrow">20 min · 3 drills</div><h3>Essentials</h3>
        <p class="muted">Pressure circle, Lag ladder and Birdie conversion. Finish any drill early to stay on time.</p>
        ${btn('Essentials · 20 min',"prepare('short')",'tour-card-action')}</article>
    </div>`}`;
}
// Example layouts are illustrative; the game supplies the actual distance and targets.
const drillArtwork={
  gate:['start-line-calibration','Set a straight 5–6 ft putt with your chosen start-line aid. The two tees represent the gate; count passes, not makes.'],
  circle:['pressure-circle','Move around one hole, varying the break and slope. Hit six putts each from 4, 5 and 6 ft.'],
  break:['breaking-putts','Set up a 6 ft putt on each of three slopes: about 1%, 2%, and 2–3%. Feel each slope, check it with a digital level, then hit four putts per slope.'],
  birdie:['birdie-conversion','Play three putts each from 15, 17, 19, 21 and 23 ft across three areas. A miss inside or on the 2 ft target earns one point.'],
  lag:['lag-ladder','Putt four times each from 30, 40 and 50 ft. The image shows the standard 3 ft target; use the smaller 2.5 ft radius if selected.'],
  finish:['pressure-finish','Move around the hole at 5 ft. Make five in a row; any miss resets the streak.'],
  challenge:['100-ft-challenge','At each of five hole locations, play one putt from 5, 10, 15 and 20 ft. Only holed putts add footage.'],
  quick:['quick-practice','Choose one distance and a putt count. The image shows a single ball and target cup.']
};
const gameArtwork={
  round:['round-18','The marked starts are examples. Use the distance (3–60 ft) and line shown for each hole, move your one ball, and putt out.'],
  zone:['scoring-zone','Set up from 4, 5 and 6 ft around a hole and vary the line. Hit ten putts at each distance, one attempt per start.'],
  footage:['footage-100','The marked starts are examples. Use each distance the app gives you, from 4–25 ft. Only holed putts count toward 100 ft.'],
  defence:['3-putt-defence','The picture shows a 40 ft example with a 4 ft leave target. At each start (25–60 ft), aim to leave within 10% of that distance and hole the next putt for the bonus.'],
  pressure:['pressure-9','The image shows the final 6 ft putt to win. For the other eight holes, use the distance and scenario shown in the app and putt out.'],
  gate:['6ft-start-line','Measure 6 ft from the ball to the hole on a straight line. The two posts represent the WhyGolf gate. Choose setting 1–4 and leave the gate in place for the whole session. Record left, through or right.']
};
function setupArtwork(id,group=drillArtwork){
  const entry=group[id];if(!entry)return '';
  const [file,caption]=entry;
  return `<figure class="setup-artwork"><img src="./artwork/${file}.webp" width="756" height="500" alt="" decoding="async"><figcaption>${caption}</figcaption></figure>`;
}
let pending=[];
function prepare(id){pending=id==='full'?drills.map(d=>d.id):id==='short'?['circle','lag','birdie']:[id];setupTags=[];page='setup';detail=null;$('#app main').innerHTML=`<div class="eyebrow">Session setup</div><h1>${id==='full'?'The full putting session':id==='short'?'20-minute essentials':setupName(id)}</h1>${pairedSetup(id)}${id==='circle'?'<p class="muted">18 putts · Six each at 4, 5 and 6 ft; vary the break.</p>':id==='gate'?'<p class="muted">12 putts · Original calibration format.</p>':id==='challenge'?'<p class="muted">Fixed · 5, 10, 15 and 20 ft at five locations.</p>':''}${setupArtwork(id)}${skillSetupNote(pending)}<div class="grid two"><div class="card"><h2>Practice details</h2>${setupFields(id)}</div><div class="list">${pending.map((x,i)=>{const d=dby(x);return `<div class="card drill"><div class="num">${i+1}</div><div><h3>${d.name}</h3><p class="muted">${x===quick.id?'Choose your distance and putt count':x===challenge.id?'20 putts':(id==='short'?({circle:8,lag:8,birdie:4}[x]):d.mins)+' min'} · ${d.target}</p></div></div>`}).join('')}</div></div>`;window.scrollTo(0,0);}
let setupTags=[];
function validTags(tags){
  return Array.isArray(tags)&&tags.every(tag=>typeof tag==='string'&&tag.trim()===tag&&tag.length>0&&tag.length<=60);
}
function uniqueTags(tags){
  const unique=new Map();
  for(const tag of tags)if(typeof tag==='string'&&tag.trim()&&tag.trim().length<=60&&!unique.has(tag.trim().toLowerCase()))unique.set(tag.trim().toLowerCase(),tag.trim());
  return [...unique.values()].sort((a,b)=>a.localeCompare(b));
}
function knownTags(){
  const exercises=db.exercises;
  return uniqueTags([...(db.tags??[]),...db.sessions.flatMap(session=>session.settings.tags??[]),
    ...(db.active?.settings.tags??[]),...(exercises?.active?.tags??[]),...(exercises?.history??[]).flatMap(test=>test.tags??[])]);
}
function matchesTags(tags=[],selected=[]){
  const keys=new Set(tags.map(t=>t.toLowerCase()));
  return selected.every(t=>keys.has(t.toLowerCase()));
}
function tagSetupFields(){
  const last=mobilePractice().lastTags;
  return `<fieldset class="setup-field setup-tag-field"><legend>Equipment and conditions tags</legend>
    ${last.length?`<div class="tag-last"><p class="muted">Last used: ${last.map(esc).join(', ')}</p><button type="button" class="small" onclick="useLastSetupTags()">Use last tags</button></div>`:''}
    <p id="setup-tag-choice" role="status" class="muted">${tagSelectionText()}</p>
    <details class="tag-editor"><summary>Choose or add tags</summary>
      <div id="setup-tags" class="setup-tag-list">${tagChoices()}</div>
      <label>New tag<input id="new-tag" maxlength="60" placeholder="e.g. Ping Oslo or Garden green" onkeydown="if(event.key==='Enter'){event.preventDefault();addSetupTag()}"></label>
      <button type="button" class="small" onclick="addSetupTag()">Add tag</button>
    </details>
  </fieldset>`;
}
function tagSelectionText(){return setupTags.length?'Selected: '+esc(setupTags.join(', ')):'No tags selected';}
function refreshTagSelection(){
  const summary=$('#setup-tag-choice');if(summary)summary.innerHTML=tagSelectionText();
}
function useLastSetupTags(){
  setupTags=uniqueTags([...setupTags,...mobilePractice().lastTags]);
  const choices=$('#setup-tags');if(choices)choices.innerHTML=tagChoices();
  refreshTagSelection();
}
function setupLaunch(label,action){
  return '<div class="setup-launch">'+btn('Back',"nav('practice')",'ghost')+btn(label,action,'primary')+'</div>';
}

function setupFields(id){
  if(id===quick.id)return `<div class="grid space">
    <label>Distance (ft)<input id="quick-distance" type="number" min="0.5" max="100" step="0.5" value="8" required></label>
    <label>Number of putts<input id="quick-count" type="number" min="1" max="100" step="1" value="15" required></label>
    <label>Surface<select id="surface"><option value="indoor">Indoor / putting mat</option><option value="outdoor">Outdoor green</option></select></label>
    <input id="sessionDate" type="hidden" value="${localDate()}">
    ${tagSetupFields()}
    </div>${setupLaunch('Start putting',"begin('quick')")}`;
  if(id===challenge.id)return `<div class="grid space">
    <label>Date<input id="sessionDate" type="date" value="${localDate()}" required></label>
    <label>Venue <input id="challenge-venue" maxlength="80" placeholder="Optional"></label>
    <label>Notes <textarea id="challenge-notes" maxlength="500" rows="2" placeholder="Optional"></textarea></label>
    ${tagSetupFields()}
    <label>Surface<select id="surface"><option value="outdoor">Outdoor green</option><option value="indoor">Indoor / putting mat</option></select></label>
    </div>${setupLaunch('Start scorecard',"begin('challenge')")}`;

  const gate=pending.includes('gate');
  const lag=pending.includes('lag');
  return `<div class="grid space">
    <label>Practice date<input id="sessionDate" type="date" value="${localDate()}" required></label>
    <label>Surface<select id="surface"><option value="outdoor">Outdoor green</option><option value="indoor">Indoor / putting mat</option></select></label>
    ${gate?`<fieldset class="setup-field"><legend>Start-line calibration</legend>
      <label>Start-line device<select id="device"><option>ProTutor</option><option>WhyGolf</option><option>Railway</option><option>Other</option></select></label>
      <label>Gate setting / width<input id="gateSetting" placeholder="e.g. Setting 3 · 46 mm"></label>
      <label>Gate test distance (ft)<input id="gateDistance" type="number" min="5" max="6" step="0.5" value="6" required></label>
    </fieldset>`:''}
    ${lag?`<label>Lag ladder target radius<select id="radius"><option value="3">3 ft · standard</option><option value="2.5">2.5 ft · tighter target</option></select>
      <small>A miss within this distance earns one point. Use 3 ft for comparable practice levels.</small>
    </label>`:''}
    ${tagSetupFields()}
  </div>
  ${setupLaunch('Start session',`begin('${id}')`)}`;
}

function tagChoices(){
  const tags=uniqueTags([...knownTags(),...setupTags]);
  return tags.length?tags.map(tag=>
    `<label class="check"><input type="checkbox" ${matchesTags(setupTags,[tag])?'checked':''} onchange="toggleSetupTag(this)" value="${esc(tag)}">${esc(tag)}</label>`).join('')
    :'<small>No saved tags yet.</small>';
}
function toggleSetupTag(input){
  setupTags=input.checked?uniqueTags([...setupTags,input.value]):setupTags.filter(tag=>tag.toLowerCase()!==input.value.toLowerCase());
  refreshTagSelection();
}
function addSetupTag(){
  const input=$('#new-tag');
  const name=input?.value.trim();
  if(!name)return true;
  if(name.length>60){alert('Use no more than 60 characters for a tag.');return false}
  const existing=knownTags(),tag=existing.find(item=>item.toLowerCase()===name.toLowerCase())??name;
  const next={...db,tags:uniqueTags([...existing,tag])};
  if(!save(next))return false;
  db=next;setupTags=uniqueTags([...setupTags,tag]);
  input.value='';
  const choices=$('#setup-tags');if(choices)choices.innerHTML=tagChoices();
  refreshTagSelection();
  return true;
}
function begin(mode){
  const dateInput=$('#sessionDate');
  const gateInput=$('#gateDistance');
  if(!dateInput.reportValidity()||(gateInput&&(!gateInput.value||!gateInput.reportValidity())))return;
  const quickDistance=$('#quick-distance'),quickCount=$('#quick-count');
  if(mode===quick.id&&(!quickDistance.reportValidity()||!quickCount.reportValidity()))return;
  if(db.active&&!confirm('Replace the unfinished session? Saved sessions will remain.'))return;
  if(!addSetupTag())return;
  const tags=[...setupTags];
  const settings={surface:$('#surface').value,tags};
  if(mode===quick.id)Object.assign(settings,{quickDistance:Number(quickDistance.value),quickCount:Number(quickCount.value)});
  if(mode===challenge.id)Object.assign(settings,{conditions:$('#challenge-venue').value.trim(),notes:$('#challenge-notes').value.trim()});
  if(gateInput)Object.assign(settings,{device:$('#device').value,gate:$('#gateSetting').value.trim()||'Unspecified',gateDistance:Number(gateInput.value)});
  const radius=$('#radius');
  if(radius)settings.radius=Number(radius.value);
  const active={id:uid(),date:dateInput.value,name:mode==='full'?'45-minute putting plan':mode==='short'?'20-minute essentials':formatDisplayName(mode),
    plan:[...pending],stage:0,attempts:[],completed:[],settings,started:Date.now()};
  const saved={...db,active,tags:uniqueTags([...knownTags(),...tags]),mobile:sessionMobile(mode,tags)};
  if(!save(saved))return;
  db=saved;
  page='session';
  render();
  window.scrollTo(0,0);
}

function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function current(){
  const drill=dby(db.active.plan[db.active.stage]);
  return drill.id===quick.id?{...quick,dist:[db.active.settings.quickDistance],n:db.active.settings.quickCount}:drill;
}
function distanceFor(d,n){if(d.id==='gate')return db.active.settings.gateDistance;return d.dist[Math.min(d.dist.length-1,Math.floor(n/(d.n/d.dist.length)))]}
function streak(a){let n=0;for(let i=a.length-1;i>=0&&a[i].made;i--)n++;return n}
let puttEntry={};
function entryForCurrent(){const key=db.active.id+':'+db.active.stage;if(puttEntry.key!==key)puttEntry={key,direction:null,leave:null,estimate:null,actual:null,quality:false};return puttEntry;}
function pickEntry(key,value){entryForCurrent()[key]=value;rerenderLeave();}
function rerenderLeave(){const open=$('.leave-more')?.open;render();const d=$('.leave-more');if(open&&d)d.open=true;}
function bumpLeave(delta){const e=entryForCurrent();e.leave=Math.min(100,Math.max(0.5,(e.leave||0)+delta));rerenderLeave();}
function slopeButtons(key,label){const e=entryForCurrent();return '<fieldset class="tap-field"><legend>'+label+'</legend><div class="slope-buttons">'+Array.from({length:11},(_,i)=>{const n=i/2;return '<button type="button" aria-pressed="'+(e[key]===n)+'" onclick="pickEntry(&quot;'+key+'&quot;,'+n+')">'+n.toFixed(1)+'%</button>'}).join('')+'</div></fieldset>';}
function outcomeButtons(d){const e=entryForCurrent(),pace=['birdie','lag'].includes(d.kind),positions=attemptOutcomes;return '<fieldset class="tap-field"><legend>'+(pace?'1 · Where did it finish?':'Where did it finish?')+'</legend><div class="outcome-grid">'+positions.map(([label,arrow])=>{const action=label==='Holed'?"record('made')":pace?"pickEntry('direction','"+label+"')":"record('"+label.toLowerCase()+"')";return '<button type="button" class="'+(label==='Holed'?'hole-button':'')+'" aria-pressed="'+(e.direction===label)+'" onclick="'+action+'"><span aria-hidden="true">'+arrow+'</span>'+label+'</button>'}).join('')+'</div></fieldset>'+(pace?'<fieldset class="tap-field"><legend>2 · How far from the hole? <span class="accent">'+(e.leave===null?'Tap a distance':e.leave+' ft')+'</span></legend><div class="distance-buttons">'+[1,2,2.5,3,4,5,6].map(n=>'<button type="button" aria-pressed="'+(e.leave===n)+'" onclick="pickEntry(&quot;leave&quot;,'+n+')">'+n+' ft</button>').join('')+'</div><details class="leave-more"><summary>More distances / half feet</summary><div class="distance-buttons">'+[0.5,1.5,7,8,9,10].map(n=>'<button type="button" aria-pressed="'+(e.leave===n)+'" onclick="pickEntry(&quot;leave&quot;,'+n+')">'+n+' ft</button>').join('')+'</div><div class="row fine-adjust"><button type="button" onclick="bumpLeave(-0.5)" aria-label="Reduce leave distance by half a foot">− 0.5 ft</button><span aria-live="polite">'+(e.leave===null?'Adjust if needed':e.leave+' ft')+'</span><button type="button" onclick="bumpLeave(0.5)" aria-label="Increase leave distance by half a foot">+ 0.5 ft</button></div></details></fieldset><button type="button" class="primary full save-putt" onclick="record(&quot;miss&quot;)" '+(!e.direction||e.leave===null?'disabled':'')+'>'+(e.direction&&e.leave!==null?'Save · '+e.leave+' ft '+e.direction.toLowerCase():'Choose direction and distance')+'</button>':'');}
function sessionView(){const s=db.active,d=current(),a=s.attempts.filter(x=>x.drill===d.id),dist=distanceFor(d,a.length),e=entryForCurrent(),end=a.length>=d.n&&d.kind!=='streak'||d.kind==='streak'&&streak(a)>=5;return '<div class="legacy-play '+(['make','streak','gate'].includes(d.kind)?'legacy-simple':'')+'"><div class="row between space"><div class="eyebrow">DRILL '+(s.stage+1)+' / '+s.plan.length+' · '+(s.settings.surface==='indoor'?'INDOOR MAT':'OUTDOOR GREEN')+'</div>'+btn('Pause & save',"nav('home')",'small ghost')+'</div><h1>'+formatDisplayName(d.id)+'</h1><div class="progress"><span style="width:'+Math.min(100,100*a.length/d.n)+'%"></span></div><div class="grid two section"><div class="card hero"><div class="row between"><div><small>Next putt</small><div class="metric accent">'+dist+' ft</div></div><div><small>'+(d.kind==='streak'?'Current streak':'Attempts')+'</small><div class="metric">'+(d.kind==='streak'?streak(a):a.length)+'<small> / '+d.n+'</small></div></div></div><details class="drill-help"><summary>Drill instructions & target</summary><p>'+d.text+'</p><span class="pill">TARGET · '+d.target+'</span></details>'+(d.kind==='break'?slopeButtons('estimate','Estimated slope · feel it first')+slopeButtons('actual','Measured slope · check your level')+'<label class="check space quality-check"><input id="quality" type="checkbox" '+(e.quality?'checked':'')+' onchange="entryForCurrent().quality=this.checked">Intended start line and pace</label><p class="source muted">Choose the nearest 0.5%. These selections are rounded measurements.</p>':'')+(end?'<div class="notice space">'+(d.kind==='streak'?'Five in a row — target reached. You can continue for a longer streak or complete the drill.':(s.stage===s.plan.length-1?'Test complete. Select Complete drill to save and open your session review.':'Test complete. Check Live results, then select Complete drill to start the next drill.'))+'</div>':'')+(d.kind==='break'&&!end?breakControls(e):'')+(d.kind==='gate'?'<p class="muted">'+esc(s.settings.device)+' · '+esc(s.settings.gate)+'</p><div class="record-buttons">'+btn('Miss left',"record('left')")+btn('Pass',"record('made')",'primary')+btn('Miss right',"record('right')")+'</div>':d.kind!=='streak'&&end?'':outcomeButtons(d))+'<details class="section"><summary class="muted">Optional Blast face angle</summary><label>Face angle ° (manual)<input id="face" type="number" min="-30" max="30" step="0.1" placeholder="Leave blank if not measured"></label></details><div class="row section">'+btn('Undo last putt','undo()','small ghost')+btn(end?'Complete drill':'Finish drill early','nextDrill()','small')+btn('Finish session','finishSession()','small ghost')+'</div></div><div><section class="card legacy-live" aria-labelledby="legacy-live-title"><h3 id="legacy-live-title">Live results</h3>'+drillSummary(d,a,s)+'<div class="divider"></div><div>'+ (a.slice(-18).map((x,i)=>'<span class="result-dot">'+(a.length-Math.min(a.length,18)+i+1)+' · '+(x.made?'✓':esc(x.direction||x.result))+(x.leave!=null?' '+x.leave+' ft':'')+'</span>').join('')||'<p class="muted">Record your first putt.</p>')+'</div></section></div></div></div>';}

function record(result){const s=db.active,d=current(),a=s.attempts.filter(x=>x.drill===d.id),e=entryForCurrent();if(d.kind!=='streak'&&a.length>=d.n)return toast('Drill complete — continue to the next drill.');let leave=null;if(['birdie','lag'].includes(d.kind)&&result!=='made'){if(!e.direction||e.leave===null)return alert('Tap a direction and a leave distance.');leave=e.leave;if(!Number.isFinite(leave)||leave<=0||leave>100)return alert('Choose a leave distance between 0.5 and 100 ft.');}let estimate=null,actual=null;if(d.kind==='break'){estimate=e.estimate;actual=e.actual;if([estimate,actual].some(x=>x===null||!Number.isFinite(x)||x<0||x>5||x*2!==Math.round(x*2)))return alert('Select both slope estimates using the percentage buttons.');}const face=$('#face')?.value;if(face!==''&&face!=null&&(!Number.isFinite(Number(face))||Math.abs(Number(face))>30))return alert('Check the face angle.');s.attempts.push({drill:d.id,distance:distanceFor(d,a.length),result,made:result==='made',leave:result==='made'?0:leave,direction:result==='made'?'Holed':e.direction||result,estimate,actual,slopePrecision:d.kind==='break'?0.5:null,quality:d.kind==='break'?e.quality:null,breakDirection:d.kind==='break'?e.breakDirection??null:null,missReason:d.kind==='break'&&result!=='made'?e.missReason??null:null,face:face!==''&&face!=null?Number(face):null,time:Date.now()});const keepSlope=d.kind==='break'&&(a.length+1)%4!==0;puttEntry={key:e.key,direction:null,leave:null,estimate:keepSlope?estimate:null,actual:keepSlope?actual:null,breakDirection:keepSlope?e.breakDirection:null,missReason:null,quality:false};save();render();}

function undo(){const s=db.active;if(s.attempts.at(-1)?.drill===current().id){s.attempts.pop();save();render()}}
function nextDrill(){const s=db.active,d=current();s.completed.push(d.id);if(s.stage<s.plan.length-1){s.stage++;save();render();window.scrollTo(0,0)}else finishSession()}
const quick={id:'quick',name:'Quick Practice',kind:'make',
  target:'Log makes and miss direction at your chosen distance.',
  text:'Putt from your chosen distance and tap the result. Finish whenever you have done enough.'};
const challenge={id:'challenge',name:'100 ft Challenge',skill:'Putting test',n:20,dist:[5,10,15,20],
  target:'Aim to hole 100 ft across five hole locations.'};
const challengeHoles=[1,2,3,4,5];
const challengeTotal=challengeHoles.length*challenge.dist.reduce((sum,distance)=>sum+distance,0);

function challengeScore(attempts){
  return attempts.reduce((score,attempt)=>score+(attempt.made?attempt.distance:0),0);
}

function challengeCard(session,editing=false){
  const attempts=session.attempts.filter(attempt=>attempt.drill===challenge.id);
  const score=challengeScore(attempts);
  const made=attempts.filter(attempt=>attempt.made).length;
  const savedIndex=db.sessions.findIndex(item=>item.id===session.id);
  const history=savedIndex<0?db.sessions:db.sessions.slice(0,savedIndex);
  const prior=history.filter(item=>item.plan?.includes(challenge.id)&&item.attempts.length===challenge.n);
  const best=prior.length?Math.max(...prior.map(item=>challengeScore(item.attempts))):null;
  const cell=(hole,distance)=>{
    const attempt=attempts.find(item=>item.hole===hole&&item.distance===distance);
    const result=attempt?.made?'Holed':attempt?'Missed':'Unrecorded';
    const symbol=attempt?.made?'✓':attempt?'×':'·';
    return `<td>${editing?`<button class="score-cell" data-result="${result}" id="challenge-${hole}-${distance}"
      aria-label="Hole ${hole}, ${distance} ft: ${result}" onclick="cycleChallenge(${hole},${distance})">${symbol}</button>`
      :`<span class="score-cell" data-result="${result}" role="img" aria-label="${result}">${symbol}</span>`}</td>`;
  };
  return `<section class="card challenge-card">
    ${session.settings.conditions?`<p class="muted">${esc(session.settings.conditions)}</p>`:''}
    <div class="challenge-metrics tour-scoreboard">
      ${cardMetric('Footage holed',score+' ft','100 ft target · '+challengeTotal+' ft available')}
      ${cardMetric('Putts holed',made+' / '+challenge.n,attempts.length?'Make rate '+pct(made,attempts.length):'')}
      ${cardMetric(editing?'Personal best':'Previous best',best===null?'—':best+' ft',!editing&&best!==null&&score>best&&attempts.length===challenge.n?'New personal best':'')}
    </div>
    ${editing?'<p class="muted tour-score-help">Tap to cycle: ✓ Holed · × Missed · Blank</p>':''}
    <div class="table-wrap"><table class="challenge-table">
      <thead><tr><th scope="col">Hole</th>${challenge.dist.map(distance=>`<th scope="col">${distance} ft</th>`).join('')}<th scope="col">Total</th></tr></thead>
      <tbody>${challengeHoles.map(hole=>`<tr><th scope="row">${hole}</th>${challenge.dist.map(distance=>cell(hole,distance)).join('')}<td>${challengeScore(attempts.filter(attempt=>attempt.hole===hole))} ft</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Holed</th>${challenge.dist.map(distance=>`<td>${attempts.filter(attempt=>attempt.made&&attempt.distance===distance).length} / 5</td>`).join('')}<td>${score} ft</td></tr></tfoot>
    </table></div>
    ${session.settings.notes?`<p class="muted section">${esc(session.settings.notes)}</p>`: ''}
    ${editing?`<div class="tour-score-actions"><strong>${attempts.length} / ${challenge.n} recorded</strong>
      <button class="primary" onclick="finishSession()" ${attempts.length===challenge.n?'':'disabled'}>Save challenge</button></div>`:''}
  </section>`;
}

function challengeSessionView(){
  return `<div class="legacy-play"><div class="row between tour-score-title"><h1 class="tour-page-title">${challenge.name}</h1>${btn('Pause & save',"nav('home')",'small ghost')}</div>
    <p class="muted">Use five hole locations. Take one putt at each distance per hole and change your angle each time.</p>
    ${challengeCard(db.active,true)}</div>`;
}

function cycleChallenge(hole,distance){
  const active=db.active;
  if(!active?.plan.includes(challenge.id)||!challengeHoles.includes(hole)||!challenge.dist.includes(distance))return;
  const match=attempt=>attempt.hole===hole&&attempt.distance===distance;
  const previous=active.attempts.find(match);
  const attempts=active.attempts.filter(attempt=>!match(attempt));
  if(!previous||previous.made){
    const made=!previous;
    attempts.push({drill:challenge.id,hole,distance,made,result:made?'made':'miss',direction:made?'Holed':null,leave:made?0:null,time:Date.now()});
  }
  attempts.sort((a,b)=>a.hole-b.hole||a.distance-b.distance);
  const saved={...db,active:{...active,attempts}};
  if(!save(saved))return;
  db=saved;
  render();
  $('#challenge-'+hole+'-'+distance).focus?.({preventScroll:true});
}

function finishSession(){
  if(!db.active.attempts.length)return toast('Record at least one attempt before saving a session.');
  if(db.active.plan.includes(challenge.id)&&db.active.attempts.length!==challenge.n)return;
  const session={...db.active,ended:Date.now()};
  const milestones=newPracticeLevels(session,db.sessions);
  const saved={...db,sessions:[...db.sessions,session],active:null};
  if(!save(saved))return;
  db=saved;
  page='progress';
  detail=session;
  render();
  window.scrollTo(0,0);
  if(milestones.length)showLevelReveal(milestones);
}

function newPracticeLevels(session,history){
  return [...new Set(session.attempts.map(attempt=>attempt.drill).filter(id=>id!==challenge.id&&id!==quick.id))].flatMap(id=>{
    const result=levelInfo(id,[...history,session]);
    if(!result.earned||!result.ss.includes(session))return [];
    const previous=levelInfo(id,history,session.settings);
    return result.earned>previous.earned?[{name:dby(id).name,level:result.earned}]:[];
  });
}

function showLevelReveal(milestones){
  const dialog=$('#level-reveal');
  if(!dialog?.showModal)return;
  $('#level-milestones').innerHTML=milestones.map(({name,level})=>`
    <div class="level-milestone">
      <p class="eyebrow">${name}</p>
      <p class="revealed-level">Level ${level}</p>
      <p class="baseline-note">Earned · Three qualifying tests in a four-test window</p>
    </div>`).join('');
  dialog.showModal();
}

function circleTargets(attempts){
  const total=dby('circle').n;
  if(attempts.length<total)return '<p class="muted">Complete all 18 putts for a comparable test.</p>';
  const made=attempts.filter(attempt=>attempt.made).length;
  const target=made<13?13:made<14?14:null;
  return `<div class="circle-targets">
    <div class="target-ring" style="--result:${made/total*100}%" aria-hidden="true">
      <span class="target-tick" style="--angle:${13/total}turn"></span>
      <span class="stretch-tick" style="--angle:${14/total}turn"></span>
      <strong>${made} / ${total}</strong>
    </div>
    <div class="target-labels">
      <div><span class="target-key"></span> Target <strong>13 / 18</strong></div>
      <div><span class="stretch-key"></span> Stretch <strong>14 / 18</strong></div>
      <p class="baseline-note">${target===null?'Stretch target reached.':`${target-made} more ${target-made===1?'make':'makes'} to hit your ${target===13?'target':'stretch target'}.`}</p>
      <p class="baseline-note">13 / 18 qualifies towards Level 8. 14 / 18 qualifies towards Level 9.</p>
    </div>
  </div>`;
}

function reviewDrill(id,session){
  if(id===challenge.id)return challengeCard(session);
  const drill=dby(id);
  const attempts=session.attempts.filter(attempt=>attempt.drill===id);
  if(id===quick.id)return `<section class="card"><h3>Quick Practice · ${session.settings.quickDistance} ft</h3>
    <p class="metric">${attempts.filter(attempt=>attempt.made).length} / ${attempts.length} holed · ${pct(attempts.filter(attempt=>attempt.made).length,attempts.length)}</p>
    <small>Included in Putting analysis.</small></section>`;
  return `<div class="card"><h3>${drill.name}</h3>${drillSummary(drill,attempts,session,id==='circle')}${id==='circle'?circleTargets(attempts)+circleLevelTrack():''}</div>`;
}

function retestComparison(session,id,history){
  if(id===quick.id)return null;
  const currentAttempts=session.attempts.filter(attempt=>attempt.drill===id);
  if(!isCompleteTest(id,currentAttempts))return null;
  const key=attempts=>attempts.map(attempt=>attempt.distance).sort((a,b)=>a-b).join(',');
  const settings=['surface'];
  if(id==='gate')settings.push('device','gate','gateDistance');
  if(id==='lag')settings.push('radius');
  if(id===challenge.id)settings.push('conditions');
  const sorted=[...history].sort((a,b)=>a.date.localeCompare(b.date)||(a.ended??0)-(b.ended??0));
  const position=sorted.findIndex(item=>item.id===session.id);
  const earlier=(position<0?sorted:sorted.slice(0,position)).filter(item=>settings.every(field=>
    (item.settings[field]??'')===(session.settings[field]??''))
    &&(item.settings.tags??[]).map(tag=>tag.toLowerCase()).sort().join('\u0000')===
      (session.settings.tags??[]).map(tag=>tag.toLowerCase()).sort().join('\u0000'))
    .map(item=>item.attempts.filter(attempt=>attempt.drill===id))
    .filter(attempts=>isCompleteTest(id,attempts)&&(id==='finish'||key(attempts)===key(currentAttempts)))
    .slice(-3);
  if(!earlier.length)return {tests:0};
  if(id===challenge.id||id==='finish'){
    const score=id===challenge.id?challengeScore:bestStreak;
    return {tests:earlier.length,current:score(currentAttempts),previous:earlier.reduce((sum,attempts)=>sum+score(attempts),0)/earlier.length,
      unit:id===challenge.id?' ft':' in a row',changeUnit:id===challenge.id?' ft':' putts',label:id===challenge.id?'Footage holed':'Best streak'};
  }
  function measure(attempts){
    if(id!=='lag')return metric(attempts,id);
    const measured=attempts.filter(attempt=>attempt.made||Number.isFinite(attempt.leave)&&attempt.leave>0);
    const inRadius=measured.filter(attempt=>attempt.made||attempt.leave<=session.settings.radius).length;
    return measured.length?100*inRadius/measured.length:null;
  }
  const previous=measure(earlier.flat());
  const current=measure(currentAttempts);
  if(previous===null||current===null)return {tests:0};
  return {tests:earlier.length,current,previous,unit:'%',changeUnit:' pp',label:metricLabel(id)};
}

function reviewRetest(session){
  const results=[...new Set(session.attempts.map(attempt=>attempt.drill))]
    .map(id=>({id,result:retestComparison(session,id,db.sessions)})).filter(({result})=>result);
  if(!results.length)return '';
  return `<section class="card section"><h2>Compared with earlier tests</h2>
    ${results.map(({id,result})=>{
      const {tests,current,previous,unit,changeUnit,label}=result;
      const change=current-previous;
      return `<div class="retest-row"><h3>${dby(id).name}</h3>${tests?`
        <p>${label} · <strong>${current.toFixed(1)}${unit}</strong> vs ${previous.toFixed(1)}${unit} earlier
        <span class="${change>0?'accent':change<0?'gold':'muted'}">(${change>0?'+':''}${change.toFixed(1)}${changeUnit})</span></p>
        <small>Compared with ${tests} earlier comparable ${tests===1?'test':'tests'}.</small>
      `:'<p class="muted">Baseline recorded. Repeat with the same setup to see a comparison.</p>'}</div>`;
    }).join('')}
  </section>`;
}

function circleLevelTrack(){
  const {level,earned,tiers,qualifying,nextLevel}=levelInfo('circle');
  const status=level?`Level ${level} · ${earned?'Earned':'Provisional'}`:'Complete an outdoor test to set a level';
  return `<div class="circle-level-track">
    <div class="row between"><strong>Pressure circle levels</strong><small>${status}</small></div>
    <ol aria-label="Pressure circle level thresholds">
      ${tiers.map((threshold,index)=>{
        const rank=index+1;
        return `<li class="${rank<=earned?'reached':''}" ${rank===level?'aria-current="step"':''}
          aria-label="Level ${rank}, ${threshold}% threshold" title="Level ${rank} · ${threshold}% threshold">${rank}</li>`;
      }).join('')}
    </ol>
    ${level&&earned<10?`<p class="baseline-note">${qualifying} of 3 qualifying tests for Level ${nextLevel} · Latest 4 comparable tests</p>`:''}
  </div>`;
}
function points(d,a,r=3){return a.reduce((sum,x)=>sum+(d.kind==='birdie'?(x.made?2:x.leave<=2?1:0):d.kind==='lag'?(x.made?2:x.leave>5?-1:x.leave<=r?1:0):0),0)}
function drillSummary(d,a,s,hideTarget=false){const made=a.filter(x=>x.made).length,good=d.kind==='break'?a.filter(x=>x.made&&x.quality).length:made;let stat=d.kind==='gate'?`${made} / ${a.length} passed · ${pct(made,a.length)}`:['birdie','lag'].includes(d.kind)?`${points(d,a,s.settings.radius)} points · ${made} holed`:`${made} / ${a.length} holed · ${pct(made,a.length)}`;return `<div class="metric" style="font-size:23px">${stat}</div>${d.kind==='break'?`<p class="muted">${good} holed with intended line + pace</p>`:''}${d.kind==='lag'?`<p class="muted">${a.filter(x=>x.leave<=s.settings.radius).length} / ${a.length} within ${s.settings.radius} ft · ${a.filter(x=>x.leave>5).length} leaves over 5 ft</p>`:''}<small>${a.length<d.n?'Partial drill · ':''}${hideTarget?'':d.target}</small>`}
function showSummary(id){detail=db.sessions.find(x=>x.id===id);render();window.scrollTo(0,0)}
const attemptOutcomes=[
  ['Long left','↖'],['Long','↑'],['Long right','↗'],
  ['Left','←'],['Holed','●'],['Right','→'],
  ['Short left','↙'],['Short','↓'],['Short right','↘']
];

function editAttempt(index){
  const attempt=detail.attempts[index];
  const drill=dby(attempt.drill);
  const pace=['birdie','lag'].includes(drill.kind);
  const options=drill.id===challenge.id?['Holed','Missed']:drill.kind==='gate'?['Pass','Left','Right']:attemptOutcomes.map(([label])=>label);
  const result=attempt.made?options.find(label=>['Pass','Holed'].includes(label)):drill.id===challenge.id?'Missed':attempt.direction||attempt.result;
  const dialog=$('#attempt-editor');
  dialog.innerHTML=`<h2 id="attempt-editor-title">Edit ${drill.kind==='gate'?'gate attempt':'putt'}</h2>
    <p class="muted">${drill.name} · ${attempt.distance} ft</p>
    <form id="attempt-edit-form">
      <label>Outcome<select name="outcome" autofocus>
        ${options.map(label=>`<option ${label.toLowerCase()===String(result).toLowerCase()?'selected':''}>${label}</option>`).join('')}
      </select></label>
      ${pace?`<label>Leave distance (ft)<input name="leave" type="number" min="0.5" max="100" step="0.5" value="${attempt.leave>0?attempt.leave:''}"></label>`:''}
      ${drill.kind==='break'?`
        <label>Break direction<select name="breakDirection">${optionalChoices(breakDirections,attempt.breakDirection)}</select></label>
        <label>Miss reason<select name="missReason">${optionalChoices(missReasons,attempt.missReason)}</select></label>
        <label class="check"><input type="checkbox" name="quality" ${attempt.quality?'checked':''}>Intended start line and pace</label>`:''}
      <div class="row"><button type="submit" class="primary">Save changes</button><button type="button" class="ghost" onclick="this.closest('dialog').close()">Cancel</button></div>
    </form>`;
  const form=$('#attempt-edit-form');
  const fields=form.elements;
  if(pace){
    const updateLeave=()=>{
      const holed=fields.outcome.value==='Holed';
      fields.leave.disabled=holed;
      fields.leave.required=!holed;
      fields.leave.parentElement.hidden=holed;
    };
    fields.outcome.addEventListener('change',updateLeave);
    updateLeave();
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const revised=correctedAttempt(attempt,fields.outcome.value,fields.leave?.valueAsNumber,fields.quality?.checked);
    if(drill.kind==='break'){
      revised.breakDirection=fields.breakDirection.value||null;
      revised.missReason=revised.made?null:fields.missReason.value||null;
    }
    const attempts=detail.attempts.map((item,i)=>i===index?revised:item);
    const updated={...detail,attempts};
    const saved={...db,sessions:db.sessions.map(session=>session.id===detail.id?updated:session)};
    if(!save(saved))return;
    db=saved;
    detail=updated;
    dialog.close();
    render();
    $('#attempt-review').open=true;
    $('#edit-attempt-'+index).focus();
    toast('Putt updated');
  });
  dialog.showModal();
}

function optionalChoices(choices,current){
  return '<option value="">Unrecorded</option>'+choices.map(label=>
    `<option ${label===current?'selected':''}>${label}</option>`).join('');
}

function correctedAttempt(attempt,outcome,leave,quality){
  const drill=dby(attempt.drill);
  const made=outcome==='Holed'||outcome==='Pass';
  const pace=['birdie','lag'].includes(drill.kind);
  const direction=made?'Holed':drill.id===challenge.id?null:pace?outcome:outcome.toLowerCase();
  return {...attempt,made,direction,result:made?'made':pace||drill.id===challenge.id?'miss':direction,
    leave:made?0:pace?leave:null,quality:drill.kind==='break'?quality:attempt.quality};
}
function summaryView(s){return `<div class="eyebrow">Session review · ${date(s.date)}</div><h1>${s.plan?.includes(challenge.id)?challenge.name:"Every putt tells you something."}</h1><p class="muted">${esc(s.name)} · ${s.attempts.length} attempts · ${s.settings.surface} · ${esc(s.settings.conditions)}</p>${s.settings.tags?.length?`<p class="muted">Tags · ${s.settings.tags.map(esc).join(", ")}</p>`:""}<div class="grid ${s.plan?.includes(challenge.id)?'':'two'}">${s.plan?.includes(challenge.id)?challengeCard(s):[...new Set(s.attempts.map(x=>x.drill))].map(id=>reviewDrill(id,s)).join('')}</div>${skillResultNote(s,false)}${reviewRetest(s)}<div class="section">${nextPracticeCard(db.sessions,false)}</div><div class="row section">${btn('Review progress',"nav('progress')",'primary')}${btn('Skill levels',"nav('shields')")}${btn('Back home',"nav('home')",'ghost')}</div><details id="attempt-review" class="card section"><summary>Review and correct attempts</summary><div class="table-wrap"><table><thead><tr><th>Drill</th><th>Distance</th><th>Result</th><th>Action</th></tr></thead><tbody>${s.attempts.map((a,i)=>`<tr><td>${dby(a.drill).name}</td><td>${a.distance} ft</td><td>${a.made?(a.drill==='gate'?'Pass':'Holed'):esc(a.direction||a.result)}${a.leave!=null?' · '+a.leave+' ft':''}</td><td class="attempt-actions"><button id="edit-attempt-${i}" class="small" onclick="editAttempt(${i})">Edit</button>${btn('Remove',`removeAttempt('${s.id}',${i})`,'small ghost')}</td></tr>`).join('')}</tbody></table></div></details><dialog id="attempt-editor" class="attempt-editor" aria-labelledby="attempt-editor-title"></dialog>`}
function removeAttempt(id,i){if(!confirm('Remove this attempt from the saved session?'))return;const s=db.sessions.find(x=>x.id===id);s.attempts.splice(i,1);save();render()}
function selected(f=filters){return db.sessions.filter(s=>(!f.from||s.date>=f.from)&&(!f.to||s.date<=f.to)&&(filters.surface==='all'||s.settings.surface===filters.surface))}
const breakDirections=['Left to right','Right to left','Straight'];
const missReasons=['Speed','Line','Both','Unsure'];
const statsFilter={tag:'',tagAlso:'',drill:'all',distance:'all'};
function activeStatTags(){return [statsFilter.tag,statsFilter.tagAlso].filter(Boolean)}
function setStatTag(key,value){
  if(key==='tag'){statsFilter.tag=value;if(!value||value===statsFilter.tagAlso)statsFilter.tagAlso=''}
  else if(key==='tagAlso')statsFilter.tagAlso=value;
  statsFilter.distance='all';render();
}
function statTagOptions(selected,exclude=''){
  return knownTags().filter(tag=>tag!==exclude).map(tag=>`<option value="${esc(tag)}" ${tag===selected?'selected':''}>${esc(tag)}</option>`).join('');
}
function gateAnalysis(sessions){
  const attempts=aggregate(sessions,'gate'), groups=new Map();
  for(const a of attempts){const e=a.settings, key=JSON.stringify([e.surface,e.device??'Device not recorded',e.gate??'Width not recorded',a.distance]);
    if(!groups.has(key))groups.set(key,{e,d:a.distance,n:0,m:0});const g=groups.get(key);g.n++;if(a.made)g.m++}
  return `<section class="card section"><h2>Start-line calibration</h2>${attempts.length?[...groups.values()].map(({e,d,n,m})=>
    `<p>${esc(e.device??'Device not recorded')} · ${esc(e.gate??'Width not recorded')} · ${d} ft · ${e.surface==='indoor'?'Indoor':'Outdoor'}: <strong>${m} / ${n} through · ${pct(m,n)}</strong></p>`).join('')
    :'<p class="muted">No start-line calibration results match these filters.</p>'}</section>`;
}

const puttingBands=[
  {label:'Under 4 ft',min:0,max:4},
  {label:'4–6 ft',min:4,max:7},
  {label:'7–14 ft',min:7,max:15},
  {label:'15–24 ft',min:15,max:25},
  {label:'25–39 ft',min:25,max:40},
  {label:'40+ ft',min:40,max:Infinity}
];
const inPuttingBand=(attempt,band)=>!band||(Number.isFinite(attempt.distance)&&attempt.distance>=band.min&&attempt.distance<band.max);

function breakControls(entry){
  return `<fieldset class="tap-field"><legend>Break direction</legend>
    <div class="row break-options">${breakDirections.map(label=>
      `<button type="button" aria-pressed="${entry.breakDirection===label}" onclick="pickEntry('breakDirection','${label}')">${label}</button>`).join('')}</div>
  </fieldset><fieldset class="tap-field"><legend>Miss reason <small>Optional · select before recording a miss</small></legend>
    <div class="row break-options">${missReasons.map(label=>
      `<button type="button" aria-pressed="${entry.missReason===label}" onclick="pickEntry('missReason',entryForCurrent().missReason==='${label}'?null:'${label}')">${label}</button>`).join('')}</div>
  </fieldset>`;
}

function practiceStats(sessions,drill='all',band){
  const allPutts=aggregate(sessions,drill).filter(attempt=>attempt.drill!=='gate');
  const putts=allPutts.filter(attempt=>inPuttingBand(attempt,band));
  const misses=putts.filter(attempt=>!attempt.made);
  const distances=puttingBands.map(range=>{
    const attempts=allPutts.filter(attempt=>inPuttingBand(attempt,range));
    return {label:range.label,attempts:attempts.length,made:attempts.filter(attempt=>attempt.made).length};
  });
  const outcomes=attemptOutcomes.map(([label])=>label).filter(label=>label!=='Holed');
  const buckets=outcomes.map(label=>misses.filter(attempt=>String(attempt.direction||attempt.result).toLowerCase()===label.toLowerCase()).length);
  const breaking=putts.filter(attempt=>attempt.drill==='break');
  const reasons=[...missReasons,'Unrecorded'].map(label=>[label,breaking.filter(attempt=>
    !attempt.made&&(missReasons.includes(attempt.missReason)?attempt.missReason:'Unrecorded')===label).length]);
  const breaks=[...breakDirections,'Unrecorded'].map(label=>{
    const matching=breaking.filter(attempt=>(breakDirections.includes(attempt.breakDirection)?attempt.breakDirection:'Unrecorded')===label);
    return {label,attempts:matching.length,misses:matching.filter(attempt=>!attempt.made).length};
  });
  const leaves=misses.filter(attempt=>Number.isFinite(attempt.leave)&&attempt.leave>0);
  return {allPutts,putts,misses,distances,outcomes,buckets,reasons,breaks,leaves};
}

function statsBars(rows,total){
  return `<div class="stats-bars">${rows.map(([label,count])=>`
    <div><span>${label}</span><div class="progress" aria-hidden="true"><span style="width:${total?100*count/total:0}%"></span></div><strong>${count}</strong></div>`).join('')}</div>`;
}

function distanceBars(distances){
  return `<div class="distance-bars">
    ${distances.map(({label,attempts,made},index)=>`
      <button type="button" aria-pressed="${statsFilter.distance===String(index)}"
        ${attempts?'':'disabled'} onclick="statsFilter.distance=statsFilter.distance==='${index}'?'all':'${index}';render();$('#distance-${index}').focus()"
        id="distance-${index}">
        <span class="row between"><strong>${label}</strong><span>${attempts?pct(made,attempts):'No data'}</span></span>
        <span class="distance-track" aria-hidden="true"><span style="width:${attempts?100*made/attempts:0}%"></span></span>
        <small>${attempts?`${made} / ${attempts} holed${attempts<10?' · Small sample':''}`:'No recorded putts'}</small>
      </button>`).join('')}
  </div>`;
}

function practiceFocus(sessions,{putts,leaves,reasons}){
  const circle=putts.filter(attempt=>attempt.drill==='circle');
  const completeCircle=sessions.flatMap(session=>{
    const attempts=session.attempts.filter(attempt=>attempt.drill==='circle');
    return attempts.length===18?attempts:[];
  });
  const circleMade=completeCircle.filter(attempt=>attempt.made).length;
  if(circle.length&&completeCircle.length&&circleMade/completeCircle.length<13/18){
    return {drill:'circle',detail:`You holed ${circleMade} / ${completeCircle.length} across ${completeCircle.length/18} complete Pressure circle ${completeCircle.length===18?'test':'tests'}. Repeat the 4–6 ft drill and aim for 13 / 18.`};
  }
  const lagLeaves=leaves.filter(attempt=>attempt.drill==='lag');
  const longLeaves=lagLeaves.filter(attempt=>attempt.leave>5).length;
  if(longLeaves>=2){
    return {drill:'lag',detail:`${longLeaves} of ${lagLeaves.length} measured lag misses finished more than 5 ft away. Repeat Lag ladder and aim to leave each miss within 3 ft.`};
  }
  const recorded=reasons.slice(0,3).reduce((total,[,count])=>total+count,0);
  const [reason,count]=reasons.slice(0,3).sort((a,b)=>b[1]-a[1])[0];
  if(recorded>=3&&count>recorded/2){
    const focus={Speed:'matching pace on both break directions',Line:'reading the break and committing to a start line',Both:'choosing a start line and pace together'}[reason];
    return {drill:'break',detail:`You logged ${reason.toLowerCase()} on ${count} of ${recorded} misses with a specific reason. Repeat Breaking putts and work on ${focus}.`};
  }
  const birdieLeaves=leaves.filter(attempt=>attempt.drill==='birdie');
  const birdieOutside=birdieLeaves.filter(attempt=>attempt.leave>2).length;
  if(birdieLeaves.length>=3&&birdieOutside>birdieLeaves.length/2){
    return {drill:'birdie',detail:`${birdieOutside} of ${birdieLeaves.length} measured birdie misses finished outside 2 ft. Repeat Birdie conversion and use the 2 ft leave as your pace target.`};
  }
  const drillsInView=new Set(putts.map(attempt=>attempt.drill));
  return drillsInView.size===1
    ?{drill:putts[0].drill,detail:'Repeat this drill under similar conditions to build a clearer comparison.'}
    :{detail:'Keep logging comparable tests and mark speed or line on breaking misses to help identify what to practise next.'};
}

function statsRecent(sessions,choice){
  const matches=sessions.filter(s=>choice==='all'||s.attempts.some(a=>a.drill===choice))
    .slice().sort((a,b)=>b.date.localeCompare(a.date)||(b.ended??0)-(a.ended??0));
  if(!matches.length)return '';
  const latest=matches[0],d=dby(choice);
  const same=s=>s.settings.surface===latest.settings.surface&&(choice!=='lag'||s.settings.radius===latest.settings.radius)
    &&(choice!=='quick'||s.settings.quickDistance===latest.settings.quickDistance)
    &&(choice!=='gate'||['device','gate','gateDistance'].every(k=>s.settings[k]===latest.settings[k]));
  const recent=d?matches.filter(same).slice(0,5):[];
  const label=(s,a)=>choice===challenge.id?challengeScore(a)+' ft holed':choice==='finish'?bestStreak(a)+' in a row':choice==='lag'?pct(a.filter(x=>x.made||(Number.isFinite(x.leave)&&x.leave<=(s.settings.radius||3))).length,a.length)+' within target':metricText(a,choice);
  const safeId=id=>esc(JSON.stringify(id));
  return `<section class="card section stats-recent">
    <h2>${d?'Recent results · '+formatDisplayName(choice):'Practice history'}</h2>
    ${recent.length?`<p class="muted">Latest comparable sessions · ${esc(latest.settings.surface)}${choice==='gate'?' · '+esc(latest.settings.device)+' · '+esc(latest.settings.gate):''}</p>
      <ol class="recent-results">${recent.map(s=>{const a=aggregate([s],choice);return `<li><span>${date(s.date)} · ${a.length} putts</span><strong>${label(s,a)}</strong></li>`}).join('')}</ol>`:''}
    <details><summary>Review saved practice</summary><ul class="recent-results">${matches.map(s=>`<li><span>${esc(s.name)} · ${date(s.date)}</span><button type="button" class="small ghost" onclick="showSummary(${safeId(s.id)})">Review</button></li>`).join('')}</ul></details>
  </section>`;
}
function stats(){
  const tags=activeStatTags(),choice=statsFilter.drill,extra=choice.startsWith('exercise:');
  const sessions=db.sessions.filter(session=>matchesTags(session.settings.tags??[],tags));
  const band=puttingBands[statsFilter.distance];
  const data=practiceStats(sessions,statsFilter.drill,band);
  const {allPutts,putts,misses,distances,outcomes,buckets,reasons,breaks,leaves}=data;
  const unrecorded=misses.length-buckets.reduce((total,count)=>total+count,0);
  const countWhere=matches=>outcomes.reduce((total,label,index)=>total+(matches(label)?buckets[index]:0),0);
  const short=countWhere(label=>label.startsWith('Short'));
  const long=countWhere(label=>label.startsWith('Long'));
  const left=countWhere(label=>label.toLowerCase().endsWith('left'));
  const right=countWhere(label=>label.toLowerCase().endsWith('right'));
  const focus=practiceFocus(sessions,data);
  const breakingMisses=reasons.reduce((sum,[,count])=>sum+count,0);
  const measuredInside=leaves.filter(attempt=>attempt.leave<=3).length;
  return `<h1 class="tour-page-title">Putting analysis</h1>
    <div class="card filter tour-filters">
      <label>Equipment or conditions tag<select onchange="setStatTag('tag',this.value)">
        <option value="">All tags</option>${statTagOptions(statsFilter.tag)}
      </select></label>
      ${statsFilter.tag?`<label>Also match (optional)<select onchange="setStatTag('tagAlso',this.value)">
        <option value="">Any other tag</option>${statTagOptions(statsFilter.tagAlso,statsFilter.tag)}
      </select></label>`:''}
      <label>Drill or game<select onchange="statsFilter.drill=this.value;statsFilter.distance='all';render()"><option value="all">All exercises</option>
        ${[...drills,challenge,quick].map(drill=>`<option value="${drill.id}" ${drill.id===choice?'selected':''}>${drill.id==='circle'?'Scoring Zone · 18 putts':drill.id==='challenge'?'100 ft Challenge · Fixed':drill.id==='gate'?'Start Line · 12-putt calibration':drill.name}</option>`).join('')}
        ${Perf.statsOptions(choice)}
      </select></label>
    </div>
    ${!extra&&choice!=='all'?statsRecent(sessions,choice):''}
    ${(choice==='gate'||extra)?'':!allPutts.length?'<div class="card empty">No saved putting results match these filters.</div>':`
      <section class="card tour-analysis">
        <h2>Make rate by distance</h2>
        <p class="muted">${allPutts.length} practice putts. Select a distance range to break down its misses.</p>
        ${distanceBars(distances)}
      </section>
      <div class="section row between">
        <h2>${band?band.label:'All distances'}</h2>
        ${band?btn('Show all distances',"statsFilter.distance='all';render()",'small ghost'):''}
      </div>
      ${!putts.length?'<div class="card empty">No saved putts in this range.</div>':`
        <div class="grid two">
          <section class="card">
            <h2>Where misses finished</h2>
            ${misses.length?`<p>${short} short · ${long} long · ${left} left · ${right} right</p>
              ${statsBars([...outcomes.map((label,index)=>[label,buckets[index]]),['Unrecorded',unrecorded]],misses.length)}
              <small>Bars show share of ${misses.length} misses. Diagonal misses count in both relevant totals above.</small>`:'<p class="muted">No misses in this selection.</p>'}
          </section>
          <section class="card">
            <h2>Why you missed</h2>
            ${breakingMisses?`<p class="muted">Reasons you logged on Breaking putts.</p>
              ${statsBars(reasons,breakingMisses)}`:'<p class="muted">Record speed or line on a breaking miss to see it here.</p>'}
            ${breaks.some(group=>group.attempts)?`<h3 class="section">Miss rate by break</h3>
              ${breaks.filter(group=>group.attempts).map(({label,misses,attempts})=>`
                <div class="stats-rate"><div class="row between"><span>${label}</span><strong>${misses} / ${attempts} missed · ${pct(misses,attempts)}</strong></div>
                <div class="progress" aria-hidden="true"><span style="width:${100*misses/attempts}%"></span></div></div>`).join('')}`:''}
          </section>
          ${leaves.length?`<section class="card"><h2>Pace on measured misses</h2>
            <p><strong>${measuredInside} / ${leaves.length} within 3 ft · ${pct(measuredInside,leaves.length)}</strong></p>
            ${statsBars([['Within 3 ft',measuredInside],['Over 3 to 5 ft',leaves.filter(attempt=>attempt.leave>3&&attempt.leave<=5).length],
              ['Over 5 ft',leaves.filter(attempt=>attempt.leave>5).length]],leaves.length)}
            <small>Includes misses with a recorded leave distance.</small></section>`:''}
          <section class="card stats-focus tour-next"><h2>What to practise next</h2><p>${focus.detail}</p>
            ${focus.drill?btn('Set up '+dby(focus.drill).name,`prepare('${focus.drill}')`,'primary tour-action'):''}</section>
        </div>`}
    `}
    ${(choice==='gate'||choice==='all'&&sessions.some(session=>session.attempts.some(a=>a.drill==='gate')))?gateAnalysis(sessions):''}
    ${choice==='all'?statsRecent(sessions,choice):''}
    ${choice==='all'||extra?performanceExerciseStats(tags,extra?choice.slice(9):null):''}`;
}

function aggregate(ss,id){return ss.flatMap(s=>s.attempts.filter(a=>(id==='all'||a.drill===id)).map(a=>({...a,settings:s.settings,date:s.date}))) }
function rate(a){return pct(a.filter(x=>x.made).length,a.length)}
function metric(a,id){if(!a.length)return null;if(id==='lag')return 100*a.filter(x=>x.leave<=(x.settings?.radius||3)).length/a.length;if(id==='break')return 100*a.filter(x=>x.made&&x.quality).length/a.length;if(id==='birdie')return 100*points(dby(id),a)/(2*a.length);return 100*a.filter(x=>x.made).length/a.length}
function metricLabel(id){return {gate:'Gate pass rate',circle:'Make rate',break:'Holed with intended line + pace',birdie:'Points earned / possible points',lag:'Within target radius',finish:'Make rate',challenge:'Make rate',quick:'Make rate'}[id]||'Result'}
function metricText(a,id){const m=metric(a,id);return m==null?'—':m.toFixed(1)+'%'}
function progress(){const ss=selected(),a=aggregate(ss,filters.drill);return `<div class="eyebrow">Your practice database</div><h1>Look for lasting progress.</h1><p class="muted">Filter by date, skill and surface. Percentages use total successes / total attempts.</p><div class="card"><div class="filter"><label>From<input type="date" value="${filters.from}" onchange="filters.from=this.value;render()"></label><label>To<input type="date" value="${filters.to}" onchange="filters.to=this.value;render()"></label><label>Drill<select onchange="filters.drill=this.value;render()"><option value="all">All drills</option>${[...drills,challenge,quick].map(d=>`<option value="${d.id}" ${filters.drill===d.id?'selected':''}>${d.name}</option>`).join('')}</select></label><label>Surface<select onchange="filters.surface=this.value;render()">${['all','outdoor','indoor'].map(x=>`<option ${filters.surface===x?'selected':''}>${x}</option>`).join('')}</select></label>${btn('Reset',"filters={from:'',to:'',drill:'all',surface:'all'};render()",'small ghost')}</div>${filters.from&&filters.to&&filters.from>filters.to?'<p class="gold">Choose an end date on or after the start date.</p>':''}<div class="row between"><h3>${ss.length} sessions · ${a.length} attempts</h3>${filters.drill==='all'?'<small>Choose a drill to see a comparable metric.</small>':`<span class="accent">${metricLabel(filters.drill)}: ${metricText(a,filters.drill)}</span>`}</div>${trend(ss,filters.drill)}<p class="source muted">Keep distance mix and device settings consistent. Gate results with different widths should not be treated as equivalent. This chart shows session results, not proof of improvement.</p></div><div class="card section"><h2>Compare with another period</h2><div class="filter"><label>Comparison from<input type="date" value="${compare.from}" onchange="compare.from=this.value;render()"></label><label>Comparison to<input type="date" value="${compare.to}" onchange="compare.to=this.value;render()"></label></div>${comparison(ss)}</div><div class="section row between"><h2>Session history</h2>${btn('Export backup','exportData()','small')}</div><div class="list">${ss.slice().reverse().map(s=>`<div class="card drill history-row" onclick="showSummary('${s.id}')"><div class="num">↗</div><div class="body"><h3>${esc(s.name)}</h3><p class="muted">${date(s.date)} · ${s.settings.surface} · ${s.attempts.length} attempts${s.plan?.includes(challenge.id)?' · '+challengeScore(s.attempts)+' ft holed':''}</p></div><span class="accent">Review →</span></div>`).join('')||'<div class="card empty">No sessions in this period. Your completed practice will appear here.</div>'}</div>`}
function trend(ss,id){if(id==='all')return '<p class="muted">Select an individual drill for a result chart.</p>';const rows=ss.map(s=>({s,a:s.attempts.filter(x=>x.drill===id)})).filter(x=>x.a.length);return rows.map(({s,a})=>`<div class="barrow"><span>${date(s.date)}</span><div class="progress"><span style="width:${metric(a,id)}%"></span></div><span>${metricText(a,filters.drill)}</span></div>`).join('')||'<div class="empty">Complete this drill to start your trend.</div>'}
function comparison(ss){if(!compare.from||!compare.to)return '<p class="muted">Choose a drill above and enter comparison dates to compare two periods.</p>';if(compare.from>compare.to)return '<p class="gold">Comparison dates are reversed.</p>';if(filters.drill==='all')return '<p class="muted">Choose a drill first. Mixing gate passes and holed putts would give a misleading percentage.</p>';const b=aggregate(selected(compare),filters.drill),a=aggregate(ss,filters.drill),v=x=>metric(x,filters.drill);return `<div class="grid three">${cardMetric('Selected period',metricText(a,filters.drill),a.length+' attempts')}${cardMetric('Comparison period',metricText(b,filters.drill),b.length+' attempts')}${cardMetric('Difference',v(a)!=null&&v(b)!=null?((v(a)-v(b)>=0?'+':'')+(v(a)-v(b)).toFixed(1)+' pp'):'—','percentage points')}</div><p class="muted section">Descriptive comparison only. Overlapping dates reuse the same records. Match surfaces, drill conditions and distances before interpreting a change.</p>`}
const levelThresholds={gate:[40,50,60,70,75,80,85,90,95,100],circle:[35,40,45,50,55,60,65,70,75,80],break:[25,30,35,40,45,50,55,60,65,70],birdie:[20,25,30,35,40,45,50,55,60,65],lag:[20,30,40,50,60,65,70,75,80,85],finish:[1,2,3,4,5,6,7,8,9,10]};
function isCompleteTest(id,attempts){
  return id==='finish'?bestStreak(attempts)>=dby(id).n:attempts.length>=dby(id).n;
}
function bestStreak(attempts){
  let current=0,best=0;
  for(const attempt of attempts){
    current=attempt.made?current+1:0;
    best=Math.max(best,current);
  }
  return best;
}
function levelInfo(id,sessions=db.sessions,gateSettings){
  const complete=sessions
    .filter(session=>isCompleteTest(id,session.attempts.filter(attempt=>attempt.drill===id))
      &&(id==='gate'||session.settings.surface==='outdoor')
      &&(id!=='lag'||session.settings.radius===3))
    .sort((a,b)=>a.date.localeCompare(b.date)||(a.ended??0)-(b.ended??0));
  const reference=gateSettings??complete.at(-1)?.settings;
  const comparable=id==='gate'&&reference?complete.filter(({settings})=>
    ['device','gate','gateDistance','surface'].every(field=>settings[field]===reference[field])):complete;
  const tiers=levelThresholds[id];
  const scores=comparable.map(session=>{
    const attempts=aggregate([session],id);
    return id==='finish'?bestStreak(attempts):metric(attempts,id);
  });
  let provenScore=-Infinity;
  for(let index=2;index<scores.length;index++){
    const window=scores.slice(Math.max(0,index-3),index+1).sort((a,b)=>b-a);
    provenScore=Math.max(provenScore,window[2]);
  }
  const earned=tiers.filter(threshold=>provenScore>=threshold).length;
  const provisional=scores.length?Math.max(1,tiers.filter(threshold=>scores[0]>=threshold).length):0;
  const level=earned||provisional;
  const nextLevel=earned?earned+1:Math.max(1,provisional);
  const next=tiers[nextLevel-1];
  const ss=comparable.slice(-4);
  const recent=scores.slice(-4);
  const qualifying=recent.filter(score=>score>=next).length;
  const value=id==='finish'?(recent.length?recent.reduce((total,score)=>total+score,0)/recent.length:null):metric(aggregate(ss,id),id);
  return {ss,value,tiers,level,earned,nextLevel,next,qualifying};
}
const skillBands={
  short:{name:'Short Putting',range:[4,6],minimum:4,measure:'holed from 4–6 ft',tiers:levelThresholds.circle,
    formats:{circle:'Scoring Zone · 18',zone:'Scoring Zone · 30',round:'Round 18',pressure:'Pressure 9'}},
  mid:{name:'Mid-range Conversion',range:[12,24],minimum:4,measure:'holed from 12–24 ft',tiers:[10,15,20,25,30,35,40,45,50,55],
    formats:{birdie:'Birdie Conversion',challenge:'100 ft Challenge · Fixed',footage:'100 ft Challenge · Random',round:'Round 18'}},
  lag:{name:'Lag Putting',range:[25,60],minimum:4,measure:'within 10% of the starting distance on 25–60 ft first putts',tiers:levelThresholds.lag,
    formats:{lag:'Lag Ladder',defence:'3-Putt Defence',round:'Round 18'}}
};
const classicSkillFormats=new Set(['circle','birdie','challenge','lag']);
const surfaceNames={indoor:'Indoor / mat',outdoor:'Outdoor green',unknown:'Surface not recorded'};
function skillSurfaceKey(value){return value==='indoor'||value==='outdoor'?value:'unknown'}
function levelSkills(formats){
  const ids=Array.isArray(formats)?formats:[formats];
  return Object.entries(skillBands).filter(([,band])=>ids.some(id=>Object.hasOwn(band.formats,id)));
}
function skillSetupNote(formats){
  const names=levelSkills(formats).map(([,band])=>band.name);
  return names.length?`<p class="muted skill-credit"><strong>Counts towards:</strong> ${names.join(' · ')}</p>`:'';
}
function skillEvidenceFor(s,exercise){
  if(!s||!Array.isArray(s.attempts))return [];
  const attempts=s.attempts,seen=new Set();
  const formats=exercise?[s.id]:[...new Set(attempts.map(a=>a.drill))].filter(id=>classicSkillFormats.has(id));
  return formats.flatMap(id=>{
    let first;
    if(exercise){
      if(!Array.isArray(s.targets)||!Number.isFinite(s.ended))return [];
      first=attempts.filter(a=>{
        if(seen.has(a.i))return false;seen.add(a.i);return true;
      }).map(a=>({d:a.d,made:a.result==='holed',leave:a.leave}));
      if(first.length!==s.targets.length)return [];
    }else{
      const played=attempts.filter(a=>a.drill===id);
      if(played.length<dby(id).n)return [];
      first=played.map(a=>({d:a.distance,made:a.made===true,leave:a.leave}));
    }
    return levelSkills(id).flatMap(([skill,band])=>{
      const [low,high]=band.range;
      const valid=first.filter(a=>Number.isFinite(a.d)&&a.d>=low&&a.d<=high&&(skill!=='lag'||a.made||Number.isFinite(a.leave)&&a.leave>0));
      if(valid.length<band.minimum)return [];
      const hits=valid.filter(a=>a.made||skill==='lag'&&a.leave<=a.d*.1).length;
      const at=Number.isFinite(s.ended)?s.ended:Date.parse(s.date);
      if(!Number.isFinite(at))return [];
      return [{skill,format:id,label:band.formats[id],surface:skillSurfaceKey(exercise?s.surface:s.settings?.surface),
        id:(exercise?'exercise:':'practice:')+(exercise?s.sessionId:s.id),at,hits,total:valid.length,score:hits*100/valid.length}];
    });
  });
}
function skillHistory(database=db){
  return [...database.sessions.flatMap(s=>skillEvidenceFor(s,false)),...(database.exercises?.history??[]).flatMap(s=>skillEvidenceFor(s,true))].sort((a,b)=>a.at-b.at);
}
function skillStanding(skill,surface,history){
  const band=skillBands[skill],dedup=new Map();
  for(const row of history)if(row.skill===skill&&row.surface===surface){
    // At most one test per saved session. Combine eligible evidence if a future plan covers a skill twice.
    const previous=dedup.get(row.id);
    if(!previous){dedup.set(row.id,row);continue;}
    const hits=previous.hits+row.hits,total=previous.total+row.total;
    dedup.set(row.id,{...row,label:previous.label+' + '+row.label,hits,total,score:100*hits/total});
  }
  const tests=[...dedup.values()];
  let proven=-Infinity;
  for(let i=2;i<tests.length;i++){
    const scores=tests.slice(Math.max(0,i-3),i+1).map(t=>t.score).sort((a,b)=>b-a);
    proven=Math.max(proven,scores[2]);
  }
  const earned=band.tiers.filter(n=>proven>=n).length;
  const latest=tests.at(-1);
  const provisional=latest?band.tiers.filter(n=>latest.score>=n).length:0;
  const nextLevel=earned?earned+1:Math.max(1,provisional);
  const threshold=band.tiers[nextLevel-1],recent=tests.slice(-4);
  return {earned,provisional,nextLevel,threshold,recent,latest,qualifying:recent.filter(r=>r.score>=threshold).length};
}
let selectedSkillSurface=null;
function setSkillSurface(surface){
  if(Object.hasOwn(surfaceNames,surface))selectedSkillSurface=surface;
  render();
}
function skillResultNote(s,exercise){
  const evidence=skillEvidenceFor(s,exercise);
  if(!evidence.length)return '';
  return `<section class="card section skill-result-note"><h2>Skill level progress</h2><p class="muted">${surfaceNames[evidence[0].surface]}</p>
    <ul>${evidence.map(row=>`<li><strong>${skillBands[row.skill].name}</strong> · ${row.hits}/${row.total} qualifying putts (${pct(row.hits,row.total)})</li>`).join('')}</ul>
    ${btn('See Levels',"nav('shields')",'small')}</section>`;
}
function skillCard(id,surface,history){
  const band=skillBands[id],result=skillStanding(id,surface,history),level=result.earned||result.provisional;
  const active=Perf.activeId();
  return `<article class="card level-card tour-level skill-level" data-skill="${id}">
    <span class="eyebrow">Practice skill</span><h2>${band.name}</h2>
    <div class="level-number ${result.latest&&!result.earned?'provisional-level':''}">Level ${level||'—'}</div>
    <div class="progress"><span style="width:${result.earned*10}%"></span></div>
    <p>${result.earned?'Earned level':result.latest?(level?'Provisional estimate':'Provisional · below Level 1'):'Complete your first qualifying test'}</p>
    <p class="muted skill-measure">${id==='lag'?'First putts from 25–60 ft finished within 10% of starting distance.':'First putts '+band.measure+'.'}</p>
    ${result.earned===10?'<p class="accent">Top practice level earned</p>':`<div class="tour-level-target">
      <span class="eyebrow">Next target</span><strong>Level ${result.nextLevel} · ${result.qualifying} of 3 qualifying tests</strong>
      <span class="tour-level-steps" aria-hidden="true">${[1,2,3].map(step=>`<i class="${step<=result.qualifying?'is-earned':''}"></i>`).join('')}</span>
      <small>Each test needs ${result.threshold}% ${band.measure}.</small>
    </div>`}
    ${result.recent.length?`<details class="skill-recent"><summary>Latest ${result.recent.length} ${result.recent.length===1?'test':'tests'}</summary>
      <ul>${result.recent.slice().reverse().map(r=>`<li><span>${r.label} · ${date(r.at)}</span><strong>${r.hits}/${r.total} · ${pct(r.hits,r.total)}</strong></li>`).join('')}</ul></details>`:''}
    <div class="skill-train"><h3>Games that count</h3>
      ${Object.entries(band.formats).map(([format,label])=>!classicSkillFormats.has(format)&&active&&active!==format?`<button type="button" class="small" disabled>${label}</button>`:btn(label,active===format?"Perf.handle('resume')":`trainSkillFormat('${format}','${surface}')`,'small')).join('')}
    </div>
  </article>`;
}
function trainSkillFormat(format,surface){
  if(!levelSkills(format).length)return;
  if(classicSkillFormats.has(format)){
    prepare(format);
    const control=$('#surface');
    if(control&&surface!=='unknown')control.value=surface;
  }else{
    Perf.handle('open:'+format);
    if(surface!=='unknown')Perf.handle('surface:'+surface);
  }
}
function shields(){
  const history=skillHistory(),surface=selectedSkillSurface??history.at(-1)?.surface??'outdoor';
  return `<div class="eyebrow">Level up your putting</div><h1 class="tour-page-title">Levels</h1>
    <p class="muted">Different games can build the same skill. Get a provisional level from one complete test, then confirm it by meeting the target in three of your latest four tests. Each test needs at least four relevant first putts.</p>
    <label class="skill-surface-filter">Compare by surface<select onchange="setSkillSurface(this.value)">
       ${Object.entries(surfaceNames).map(([value,label])=>`<option value="${value}" ${value===surface?'selected':''}>${label}</option>`).join('')}
    </select></label>
    <div class="grid three">${Object.keys(skillBands).map(id=>skillCard(id,surface,history)).join('')}</div>
    <p class="muted section">These are Scratch Lab practice milestones, not handicap ratings. Your earned levels stay visible when your recent form changes.</p>
    <h2 class="section">Individual skills</h2><div class="grid three">${drills.filter(d=>!['circle','birdie','lag'].includes(d.id)).map(levelCard).join('')}</div>
    <details class="card section"><summary>Original drill levels and on-course record</summary>
      <p class="muted">Your original drill achievements are kept here. They use their original scoring and are separate from the new shared skill levels.</p>
      <div class="grid three">${drills.filter(d=>['circle','birdie','lag'].includes(d.id)).map(levelCard).join('')}</div>
      ${db.rounds.length?`<div class="section"><h3>On-course short putting · prior rounds</h3>${courseLevels()}</div>`:''}
    </details>`;
}
function levelCard(drill){
  const result=levelInfo(drill.id);
  const provisional=result.level&&!result.earned;
  const unit={finish:'consecutive makes',birdie:'% of possible points',lag:'% within 3 ft',
    break:'% holed with intended line + pace',gate:'% gate passes',circle:'% holed'}[drill.id];
  const conditions=drill.id==='gate'?'Same device, setting, distance and surface.':drill.id==='lag'?'Outdoor · 3 ft target.':'Outdoor green.';
  return `<div class="card level-card tour-level">
    <span class="eyebrow">${drill.skill}</span>
    <div class="level-number ${provisional?'provisional-level':''}">Level ${result.level||'—'}</div>
    <h3>${drill.name}</h3>
    <div class="progress"><span style="width:${result.earned*10}%"></span></div>
    <p>${result.earned?'Earned level':provisional?'Provisional estimate':'Complete your first comparable test'}</p>
    ${result.ss.length?`<p class="baseline-note">Recent form · ${result.value.toFixed(1)} ${unit} across ${result.ss.length} ${result.ss.length===1?'test':'tests'}</p>`:''}
    ${result.earned===10?'<p class="accent">Top practice level earned</p>':`<div class="tour-level-target">
      <span class="eyebrow">Next target</span>
      <strong>Level ${result.nextLevel} · ${result.qualifying} of 3 qualifying tests</strong>
      <span class="tour-level-steps" aria-hidden="true">${[1,2,3].map(step=>`<i class="${step<=result.qualifying?'is-earned':''}"></i>`).join('')}</span>
      <small>Each test needs ${result.next} ${unit}.</small>
    </div>`}
    <small>Latest 4 comparable tests. ${conditions}</small>
    <div class="section">${btn('Train this skill',"prepare('"+drill.id+"')",'small')}</div>
  </div>`;
}


function courseLevels(){const cutoff=new Date();cutoff.setDate(cutoff.getDate()-90);const low=cutoff.toISOString().slice(0,10),today=localDate(),r=db.rounds.filter(x=>x.date>=low&&x.date<=today&&x.attempts>0),n=r.reduce((s,x)=>s+x.attempts,0),m=r.reduce((s,x)=>s+x.made,0),confirmed=n>=100&&r.length>=5,value=n?100*m/n:0,tiers=[50,55,58,60,63,66,69,72,75,78],level=Math.max(1,tiers.filter(t=>value>=t).length);if(!n)return '<p class="muted">Log 4–6 ft attempts on the Rounds screen to see an on-course level.</p>';return '<div class="level-number">Level '+level+' <small> / 10 · '+(confirmed?'Confirmed':'Provisional')+'</small></div><div class="progress"><span style="width:'+level*10+'%"></span></div><p>'+value.toFixed(1)+'% · '+(n+' recorded attempts across '+r.length+' rounds')+'</p><p class="accent">'+(level<10?'Next: Level '+(level+1)+' at '+tiers[level]+'%':'Top on-course level reached')+'</p>';}
function rounds(){return `<div class="eyebrow">From the mat to the course</div><h1>Is practice changing your rounds?</h1><div class="grid two section"><div class="card"><h2>Add a round summary</h2><div class="grid space"><label>Date<input id="roundDate" type="date" value="${localDate()}"></label><label>Course<input id="course" placeholder="Course name"></label><div class="grid two"><label>Gross score<input id="score" type="number" min="18" max="200"></label><label>Putting SG (optional)<input id="sg" type="number" step="0.01"></label></div><label>4–6 ft putts made / attempted<div class="grid two"><input aria-label="4 to 6 feet makes" id="rmade" type="number" min="0" placeholder="Made"><input aria-label="4 to 6 feet attempts" id="ratt" type="number" min="0" placeholder="Attempts"></div></label><label>41+ ft starts ending in 3+ putts / starts<div class="grid two"><input aria-label="Long putt three putts" id="rthree" type="number" min="0" placeholder="3+ putts"><input aria-label="Long putt starts" id="rstarts" type="number" min="0" placeholder="Starts"></div></label></div>${btn('Save round','saveRound()','primary full')}</div><div class="card"><h2>New round trends</h2>${roundTrends()}<p class="muted section">Enter round summaries to track how your practice carries over to the course.</p></div></div><div class="list section">${db.rounds.slice().reverse().map(r=>`<div class="card row between"><div><h3>${esc(r.course)}</h3><small>${date(r.date)} · ${r.score} gross${r.sg!=null?' · '+r.sg+' putting SG':''}</small></div>${btn('Remove',`removeRound('${r.id}')`,'small ghost')}</div>`).join('')}</div>`}
function saveRound(){const names=['rmade','ratt','rthree','rstarts'],nums=names.map(id=>$('#'+id).value===''?null:Number($('#'+id).value));const score=Number($('#score').value);if(!$('#roundDate').value||!$('#course').value.trim()||!Number.isInteger(score)||score<18||score>200)return alert('Enter a date, course and valid gross score.');if(nums.some(x=>x!=null&&(!Number.isInteger(x)||x<0))||((nums[0]==null)!==(nums[1]==null))||((nums[2]==null)!==(nums[3]==null))||nums[0]>nums[1]||nums[2]>nums[3])return alert('Enter both values in a pair; successes cannot exceed attempts.');const sg=$('#sg').value===''?null:Number($('#sg').value);if(sg!=null&&!Number.isFinite(sg))return alert('Check putting SG.');db.rounds.push({id:uid(),date:$('#roundDate').value,course:$('#course').value.trim(),score,sg,made:nums[0],attempts:nums[1],three:nums[2],starts:nums[3]});save();render();toast('Round saved')}
function removeRound(id){if(confirm('Remove this round?')){db.rounds=db.rounds.filter(r=>r.id!==id);save();render()}}
function roundTrends(){const r=db.rounds;if(!r.length)return '<div class="empty">Add your next round to begin measuring transfer.</div>';const sum=k=>r.reduce((t,x)=>t+(x[k]||0),0);return `<div class="metric">${(sum('score')/r.length).toFixed(1)} <small>average score</small></div><p>4–6 ft: <b>${pct(sum('made'),sum('attempts'))}</b> · ${sum('attempts')} putts</p><p>41+ ft three-putts: <b>${pct(sum('three'),sum('starts'))}</b> · ${sum('starts')} starts</p><small>${r.length} newly recorded rounds. No inferred strokes-gained values.</small>`}
function dataTools(){return `<details class="card section"><summary>Data, backups & sources</summary><p class="muted section">Practice saves to this browser on this device. It does not yet sync between your iPhone and laptop. Export a JSON backup before updating or moving the app. On iPhone you can find it in Safari Downloads or Files. It includes saved practice, exercises, rounds and paused sessions.</p><div class="row">${btn('Download JSON backup','exportData()','small')}${btn('Export attempts CSV','exportCSV()','small')}<label class="small">Restore JSON backup<input type="file" accept="application/json,.json" onchange="restoreData(this)"></label></div><p class="source muted section">Practice suggestions are based on your saved drill results.</p></details>`}
function download(name,text,type){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  link.hidden=true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function exportData(){download('scratch-lab-backup-'+localDate()+'.json',JSON.stringify({version:1,...db},null,2),'application/json')}
function exportCSV(){const rows=[['session_id','date','surface','device','gate','drill','distance_ft','made_or_passed','result','leave_ft','estimated_slope','measured_slope','intended_line_and_pace','blast_face_deg','break_direction','miss_reason','tags','hole_location']];db.sessions.forEach(s=>s.attempts.forEach(a=>rows.push([s.id,s.date,s.settings.surface,s.settings.device,s.settings.gate,a.drill,a.distance,a.made,a.result,a.leave,a.estimate,a.actual,a.quality,a.face,a.breakDirection,a.missReason,(s.settings.tags??[]).join(" | "),a.hole])));download('scratch-lab-attempts.csv',rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')}
function readBackup(text){
  const backup=JSON.parse(text);
  if(backup?.version!==1||!Array.isArray(backup.sessions)||!Array.isArray(backup.rounds)){
    throw Error('Choose a Scratch Lab JSON backup.');
  }
  const hasIdentity=record=>typeof record?.id==='string'&&/^[\w-]+$/.test(record.id)
    &&typeof record.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(record.date);
  if(backup.tags!=null&&!validTags(backup.tags))throw Error('Invalid equipment or conditions tags.');
  const optionalNumber=value=>value==null||Number.isFinite(value);
  const validChallenge=session=>{
    const entries=session.attempts.filter(attempt=>attempt.drill===challenge.id);
    if(!(Array.isArray(session.plan)&&session.plan.includes(challenge.id))&&!entries.length)return true;
    return Array.isArray(session.plan)&&session.plan.length===1&&session.plan[0]===challenge.id
      &&entries.length===session.attempts.length
      &&entries.every(attempt=>challengeHoles.includes(attempt.hole)&&challenge.dist.includes(attempt.distance))
      &&new Set(entries.map(attempt=>attempt.hole+':'+attempt.distance)).size===entries.length;
  };
  const validQuick=session=>{
    const entries=session.attempts.filter(attempt=>attempt.drill===quick.id);
    if(!(Array.isArray(session.plan)&&session.plan.includes(quick.id))&&!entries.length)return true;
    const {quickDistance,quickCount}=session.settings;
    return Array.isArray(session.plan)&&session.plan.length===1&&session.plan[0]===quick.id
      &&Number.isFinite(quickDistance)&&quickDistance>=0.5&&quickDistance<=100
      &&Number.isInteger(quickCount)&&quickCount>=1&&quickCount<=100
      &&entries.length===session.attempts.length&&entries.length<=quickCount
      &&entries.every(attempt=>attempt.distance===quickDistance);
  };
  const validSession=session=>hasIdentity(session)
    &&['outdoor','indoor'].includes(session.settings?.surface)
    &&(session.settings.tags==null||validTags(session.settings.tags))
    &&optionalNumber(session.settings.radius)
    &&optionalNumber(session.settings.gateDistance)
    &&Array.isArray(session.attempts)
    &&session.attempts.every(attempt=>dby(attempt?.drill)&&typeof attempt.made==='boolean'
      &&Number.isFinite(attempt.distance)&&optionalNumber(attempt.leave))&&validChallenge(session)&&validQuick(session);
  if(!backup.sessions.every(validSession))throw Error('Invalid saved practice data.');
  const active=backup.active??null;
  if(active!==null&&(!validSession(active)||!Array.isArray(active.plan)
    ||!active.plan.every(id=>dby(id))||!Number.isInteger(active.stage)
    ||active.stage<0||active.stage>=active.plan.length||!Array.isArray(active.completed))){
    throw Error('Invalid paused session data.');
  }
  if(!backup.rounds.every(round=>hasIdentity(round)&&Number.isFinite(round.score)
    &&['sg','made','attempts','three','starts'].every(field=>optionalNumber(round[field])))){
    throw Error('Invalid round data.');
  }
  const exercises=backup.exercises==null?null:Perf.readData(backup.exercises);
  return {sessions:backup.sessions,rounds:backup.rounds,active,...(backup.tags?{tags:backup.tags}:{}),...(exercises?{exercises}:{}),...(backup.mobile?{mobile:cleanMobile(backup.mobile)}:{})};
}

async function restoreData(input){
  const file=input.files[0];
  if(!file)return;
  input.value='';
  let backup;
  try{backup=readBackup(await file.text())}
  catch(error){alert('Could not restore: '+error.message);return}
  const contents=backup.sessions.length+' saved sessions, '+backup.rounds.length+' rounds, '+(backup.exercises?.history.length??0)+' exercise results and '
    +(backup.active?'one paused session':'no paused session');
  if(!confirm('Restore '+contents+'? This replaces all Scratch Lab records on this device. Export your current backup first if you want to keep it.'))return;
  if(!save(backup))return;
  db=backup;
  Perf.attach(db.exercises);
  puttEntry={};
  statsFilter.tag='';statsFilter.tagAlso='';
  nav('home');
  toast('Backup restored');
}
Perf.attach(db.exercises);
render();



