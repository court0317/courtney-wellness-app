
const STORE='courtneyWellnessPWA_v1';
let state=JSON.parse(localStorage.getItem(STORE)||'null')||{
  entries:{},measurements:{},
  settings:{startWeight:90,goalWeight:60,calorieGoal:1550,proteinGoal:100,waterGoal:8,
  goals:['Hit my protein goal','Ate fruit','Ate vegetables','Stayed within calorie goal']}
};
let selected=new Date(), calendarMonth=new Date(selected.getFullYear(),selected.getMonth(),1);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseISO=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const persist=()=>localStorage.setItem(STORE,JSON.stringify(state));
const getEntry=(k=iso(selected))=>state.entries[k]||(state.entries[k]={water:0});
function toast(t='Saved ✓'){const x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),1000)}
function completed(e){return !!(e&&(e.weight||e.calories||e.steps||e.todayWin||e.breakfast))}
function sortedKeys(){return Object.keys(state.entries).sort()}
function latestWeight(){const a=sortedKeys().filter(k=>+state.entries[k].weight).map(k=>[k,+state.entries[k].weight]);return a.at(-1)}
function streak(){let n=0,d=new Date();while(completed(state.entries[iso(d)])){n++;d.setDate(d.getDate()-1)}return n}
function bestStreak(){const ks=sortedKeys().filter(k=>completed(state.entries[k]));if(!ks.length)return 0;let best=1,cur=1;for(let i=1;i<ks.length;i++){let a=parseISO(ks[i-1]);a.setDate(a.getDate()+1);cur=iso(a)===ks[i]?cur+1:1;best=Math.max(best,cur)}return best}
function avg7(f){let a=[];for(let i=0;i<7;i++){let d=new Date();d.setDate(d.getDate()-i);let v=+(state.entries[iso(d)]||{})[f];if(v)a.push(v)}return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0}
function showPage(id){$$('.page').forEach(x=>x.classList.toggle('active',x.id===id));$$('.tabs button').forEach(x=>x.classList.toggle('active',x.dataset.page===id));if(id==='progress')setTimeout(()=>drawChart('#progressChart'),20)}
$$('.tabs button').forEach(b=>b.onclick=()=>showPage(b.dataset.page));

function homeTemplate(){
  return `<div class="grid">
  <div class="card span12">
    <div class="section-head"><div><h2 id="hello"></h2><div class="muted" id="todayLabel"></div></div><button class="btn pink" id="logToday">Log today</button></div>
    <div class="metrics" style="margin-top:14px">
      <div class="metric"><b id="lostMetric">0 kg</b><small>Total lost</small></div>
      <div class="metric"><b id="streakMetric">0</b><small>Day streak 🔥</small></div>
      <div class="metric"><b id="avgCalMetric">0</b><small>7-day avg calories</small></div>
      <div class="metric"><b id="avgStepsMetric">0</b><small>7-day avg steps</small></div>
    </div>
  </div>
  <div class="card span4"><div class="section-head"><button class="btn" id="prevMonth">‹</button><h3 id="calTitle"></h3><button class="btn" id="nextMonth">›</button></div><div class="week"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div class="days" id="days"></div></div>
  <div class="card span8"><h2>Weight progress</h2><canvas id="weightChart" width="800" height="270"></canvas></div>
  <div class="card span6"><h2>Next milestone</h2><div id="nextMilestone"></div></div>
  <div class="card span6"><h2>Achievements</h2><div id="badges"></div></div>
  </div>`;
}
function dailyTemplate(){
  return `<div class="card"><div class="section-head"><h2>Daily log</h2><div><input id="entryDate" type="date" style="width:auto"> <button class="btn" id="deleteDay">Delete</button></div></div>
  <div class="grid" style="margin-top:12px">
  <div class="card span6"><h2>♡ Morning & sleep</h2><div class="two"><div><label>Morning weight (kg)</label><input data-f="weight" type="number" step=".1"></div><div><label>Sleep hours</label><input data-f="sleepHours" type="number" step=".1"></div></div><label>Sleep quality /10</label><input data-f="sleepQuality" type="number"><label>Oura readiness (optional)</label><input data-f="ouraReadiness" type="number"></div>
  <div class="card span6"><h2>✿ Movement</h2><label>Steps</label><input data-f="steps" type="number"><label>Exercise</label><textarea data-f="exercise"></textarea></div>
  <div class="card span6"><h2>💧 Water</h2><div class="drops" id="drops"></div><p class="muted">Tap a droplet for every glass.</p></div>
  <div class="card span6"><h2>Nutrition goals</h2><div id="goals"></div></div>
  <div class="card span6"><h2>♡ Meals</h2><label>Breakfast</label><textarea data-f="breakfast"></textarea><label>Lunch</label><textarea data-f="lunch"></textarea><label>Dinner</label><textarea data-f="dinner"></textarea><label>Snacks</label><textarea data-f="snacks"></textarea><div class="two"><div><label>Calories consumed</label><input data-f="calories" type="number"></div><div><label>Protein (g)</label><input data-f="protein" type="number"></div></div><label>Fibre (g)</label><input data-f="fibre" type="number"></div>
  <div class="card span6"><h2>Wegovy</h2><label>Dose</label><input data-f="dose"><label>Injection site</label><select data-f="injectionSite"><option value="">Choose...</option><option>Left thigh</option><option>Right thigh</option><option>Left stomach</option><option>Right stomach</option><option>Left arm</option><option>Right arm</option></select><label>Side effects</label><textarea data-f="sideEffects"></textarea><label>Appetite /10</label><input data-f="appetite" type="number"></div>
  <div class="card span6"><h2>Mood, energy & digestion</h2><div class="three"><div><label>Mood /10</label><input data-f="mood" type="number"></div><div><label>Energy /10</label><input data-f="energy" type="number"></div><div><label>Stress /10</label><input data-f="stress" type="number"></div></div><div id="digestion"></div></div>
  <div class="card span6"><h2>☆ Today's win</h2><textarea data-f="todayWin"></textarea><label>Reminder to myself</label><textarea data-f="reminders"></textarea></div>
  <div class="card span12"><h2>✿ Reflection</h2><div class="two"><div><label>What went well?</label><textarea data-f="wentWell"></textarea></div><div><label>What could I improve tomorrow?</label><textarea data-f="improveTomorrow"></textarea></div></div></div>
  </div></div>`;
}
function progressTemplate(){return `<div class="grid">
  <div class="card span12"><h2>Progress overview</h2><div class="metrics"><div class="metric"><b id="currentWeight">—</b><small>Current weight</small></div><div class="metric"><b id="goalWeight">—</b><small>Goal weight</small></div><div class="metric"><b id="remainingWeight">—</b><small>Remaining</small></div><div class="metric"><b id="bestStreak">0</b><small>Best streak</small></div></div></div>
  <div class="card span8"><h2>Weight history</h2><canvas id="progressChart" width="800" height="270"></canvas></div>
  <div class="card span4"><h2>Measurements</h2><label>Date</label><input id="measureDate" type="date"><label>Waist (cm)</label><input id="waist" type="number"><label>Hips (cm)</label><input id="hips" type="number"><label>Thigh (cm)</label><input id="thigh" type="number"><button class="btn pink" id="saveMeasure" style="margin-top:10px">Save measurements</button></div>
  <div class="card span12"><h2>Milestones</h2><div id="milestones"></div></div></div>`}
function photosTemplate(){return `<div class="card"><div class="section-head"><div><h2>Progress photos</h2><p class="muted">Stored privately on this device.</p></div><input id="photoDate" type="date" style="width:auto"></div><div class="photo-grid"><div class="photo-slot" id="frontSlot"></div><div class="photo-slot" id="sideSlot"></div><div class="photo-slot" id="backSlot"></div></div></div>`}
function settingsTemplate(){return `<div class="grid"><div class="card span6"><h2>Your goals</h2><label>Starting weight (kg)</label><input id="startWeight" type="number"><label>Goal weight (kg)</label><input id="goalWeightInput" type="number"><label>Daily calorie goal</label><input id="calorieGoal" type="number"><label>Daily protein goal (g)</label><input id="proteinGoal" type="number"><label>Daily water goal (glasses)</label><input id="waterGoal" type="number"><button id="saveSettings" class="btn pink" style="margin-top:10px">Save settings</button></div><div class="card span6"><h2>Nutrition goal labels</h2><div id="goalSettings"></div><button id="saveGoalLabels" class="btn sage" style="margin-top:10px">Save labels</button></div><div class="card span12"><h2>Backup</h2><button id="exportBtn" class="btn">Export backup</button> <label class="btn">Import backup<input id="importFile" type="file" accept=".json" hidden></label><p class="muted">Automatic Apple Health requires a native iPhone app. Oura automatic syncing requires a secure developer connection, so this version includes manual Oura entry.</p></div></div>`}

$('#home').innerHTML=homeTemplate();$('#daily').innerHTML=dailyTemplate();$('#progress').innerHTML=progressTemplate();$('#photos').innerHTML=photosTemplate();$('#settings').innerHTML=settingsTemplate();

function bindDaily(){
  $$('[data-f]').forEach(x=>x.oninput=saveDaily);
  $('#entryDate').onchange=e=>{selected=parseISO(e.target.value);loadDaily();renderCalendar()};
  $('#deleteDay').onclick=()=>{if(confirm('Delete this day?')){delete state.entries[iso(selected)];persist();loadDaily();refresh()}};
}
function saveDaily(){const e=getEntry();$$('[data-f]').forEach(x=>e[x.dataset.f]=x.value);$$('[data-c]').forEach(x=>e[x.dataset.c]=x.checked);persist();toast();refresh()}
function loadDaily(){const e=getEntry();$('#entryDate').value=iso(selected);$$('[data-f]').forEach(x=>x.value=e[x.dataset.f]??'');renderDrops();renderGoals();renderDigestion()}
function renderDrops(){const n=+getEntry().water||0,goal=+state.settings.waterGoal||8,w=$('#drops');w.innerHTML='';for(let i=1;i<=goal;i++){let b=document.createElement('button');b.className='drop'+(i<=n?' filled':'');b.onclick=()=>{getEntry().water=(i===n?i-1:i);persist();renderDrops();refresh();toast()};w.appendChild(b)}}
function renderGoals(){const w=$('#goals'),e=getEntry();w.innerHTML='';state.settings.goals.forEach((g,i)=>{w.insertAdjacentHTML('beforeend',`<label class="checkrow"><input type="checkbox" data-c="goal${i}" ${e['goal'+i]?'checked':''}><span>${g}</span></label>`)});$$('[data-c^=goal]').forEach(x=>x.onchange=saveDaily)}
function renderDigestion(){const w=$('#digestion'),e=getEntry();w.innerHTML='';['Normal','Constipation','Diarrhoea','Nausea','Bloating'].forEach(v=>{const k='dig'+v;w.insertAdjacentHTML('beforeend',`<label class="checkrow"><input type="checkbox" data-c="${k}" ${e[k]?'checked':''}><span>${v}</span></label>`)});$$('[data-c^=dig]').forEach(x=>x.onchange=saveDaily)}
function renderCalendar(){const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth();$('#calTitle').textContent=calendarMonth.toLocaleDateString(undefined,{month:'long',year:'numeric'});const w=$('#days');w.innerHTML='';const first=(new Date(y,m,1).getDay()+6)%7,start=new Date(y,m,1-first);for(let i=0;i<42;i++){let d=new Date(start);d.setDate(start.getDate()+i);let k=iso(d),b=document.createElement('button');b.className='day'+(d.getMonth()!==m?' other':'')+(k===iso(new Date())?' today':'')+(k===iso(selected)?' selected':'')+(completed(state.entries[k])?' done':'');b.textContent=d.getDate();b.onclick=()=>{selected=d;calendarMonth=new Date(d.getFullYear(),d.getMonth(),1);showPage('daily');loadDaily();renderCalendar()};w.appendChild(b)}}
function drawChart(sel){const c=$(sel);if(!c)return;const ctx=c.getContext('2d'),data=sortedKeys().filter(k=>+state.entries[k].weight).slice(-30).map(k=>({k,v:+state.entries[k].weight}));ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#eadfe2';for(let i=1;i<5;i++){let y=i*c.height/5;ctx.beginPath();ctx.moveTo(45,y);ctx.lineTo(c.width-15,y);ctx.stroke()}if(data.length<2){ctx.fillStyle='#7c7277';ctx.font='16px sans-serif';ctx.fillText('Log at least two weights to see your graph.',55,140);return}const min=Math.min(...data.map(x=>x.v))-1,max=Math.max(...data.map(x=>x.v))+1;ctx.strokeStyle='#f4a7b8';ctx.lineWidth=4;ctx.beginPath();data.forEach((x,i)=>{let px=50+i*(c.width-75)/(data.length-1),py=20+(max-x.v)*(c.height-45)/(max-min);i?ctx.lineTo(px,py):ctx.moveTo(px,py)});ctx.stroke()}
function renderProgress(){const lw=latestWeight()?.[1];$('#currentWeight').textContent=lw?lw.toFixed(1)+' kg':'—';$('#goalWeight').textContent=state.settings.goalWeight+' kg';$('#remainingWeight').textContent=lw?Math.max(0,lw-state.settings.goalWeight).toFixed(1)+' kg':'—';$('#bestStreak').textContent=bestStreak();let cur=lw??state.settings.startWeight,go=+state.settings.goalWeight,start=+state.settings.startWeight,vals=[];for(let x=Math.floor(start/5)*5;x>=go;x-=5)vals.push(x);$('#milestones').innerHTML=vals.map(v=>`<p><b>${v} kg ${cur<=v?'🎉':''}</b></p><div class="progressbar"><i style="width:${cur<=v?100:0}%"></i></div>`).join('')}
function renderHome(){const now=new Date(),hr=now.getHours(),g=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';$('#hello').textContent=`${g}, Courtney 🌸`;$('#todayLabel').textContent=now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});const lw=latestWeight()?.[1],lost=lw?Math.max(0,state.settings.startWeight-lw):0;$('#lostMetric').textContent=lost.toFixed(1)+' kg';$('#streakMetric').textContent=streak();$('#avgCalMetric').textContent=avg7('calories').toLocaleString();$('#avgStepsMetric').textContent=avg7('steps').toLocaleString();let next=Math.max(state.settings.goalWeight,Math.floor((lw??state.settings.startWeight-1)/5)*5);$('#nextMilestone').innerHTML=`<h3>${(lw??state.settings.startWeight).toFixed(1)} kg → ${next} kg</h3><p>${Math.max(0,(lw??state.settings.startWeight)-next).toFixed(1)} kg until your next milestone.</p>`;const n=sortedKeys().filter(k=>completed(state.entries[k])).length,loss=lost,s=bestStreak();const badges=[['First log',n>=1],['3-day streak',s>=3],['7-day streak',s>=7],['5 kg down',loss>=5],['10 kg down',loss>=10]];$('#badges').innerHTML=badges.map(x=>`<span class="badge ${x[1]?'':'locked'}">${x[1]?'🏆':'🔒'} ${x[0]}</span>`).join('');drawChart('#weightChart');renderCalendar()}
function settingsUI(){const s=state.settings;$('#startWeight').value=s.startWeight;$('#goalWeightInput').value=s.goalWeight;$('#calorieGoal').value=s.calorieGoal;$('#proteinGoal').value=s.proteinGoal;$('#waterGoal').value=s.waterGoal;$('#goalSettings').innerHTML=s.goals.map((g,i)=>`<label>Goal ${i+1}</label><input data-goal-label="${i}" value="${g}">`).join('')}
function bindSettings(){$('#saveSettings').onclick=()=>{Object.assign(state.settings,{startWeight:+$('#startWeight').value,goalWeight:+$('#goalWeightInput').value,calorieGoal:+$('#calorieGoal').value,proteinGoal:+$('#proteinGoal').value,waterGoal:+$('#waterGoal').value});persist();renderDrops();refresh();toast('Settings saved ✓')};$('#saveGoalLabels').onclick=()=>{state.settings.goals=$$('[data-goal-label]').map(x=>x.value);persist();renderGoals();toast('Goal labels saved ✓')};$('#exportBtn').onclick=()=>{let blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wellness-backup.json';a.click();URL.revokeObjectURL(a.href)};$('#importFile').onchange=async e=>{try{state=JSON.parse(await e.target.files[0].text());persist();settingsUI();loadDaily();refresh();toast('Backup imported ✓')}catch{alert('Could not read that file.')}}}
async function photoDB(){return new Promise((res,rej)=>{const r=indexedDB.open('courtneyPhotosPWA',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function putPhoto(k,f){const db=await photoDB();return new Promise((res,rej)=>{const tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(f,k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}
async function getPhoto(k){const db=await photoDB();return new Promise((res,rej)=>{const r=db.transaction('photos').objectStore('photos').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function renderPhotos(){for(const t of ['front','side','back']){const slot=$('#'+t+'Slot'),f=await getPhoto($('#photoDate').value+'-'+t);slot.innerHTML=f?`<img src="${URL.createObjectURL(f)}">`:`<label>${t[0].toUpperCase()+t.slice(1)} photo<input type="file" accept="image/*" capture="environment" data-photo="${t}" hidden></label>`}$$('[data-photo]').forEach(i=>i.onchange=async e=>{const f=e.target.files[0];if(f){await putPhoto($('#photoDate').value+'-'+e.target.dataset.photo,f);renderPhotos();toast('Photo saved privately ✓')}})}
function refresh(){renderHome();renderProgress();drawChart('#progressChart')}
$('#logToday').onclick=()=>{selected=new Date();showPage('daily');loadDaily()};
$('#prevMonth').onclick=()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);renderCalendar()};
$('#nextMonth').onclick=()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);renderCalendar()};
$('#measureDate').value=iso(new Date());$('#saveMeasure').onclick=()=>{state.measurements[$('#measureDate').value]={waist:$('#waist').value,hips:$('#hips').value,thigh:$('#thigh').value};persist();toast('Measurements saved ✓')};
$('#photoDate').value=iso(new Date());$('#photoDate').onchange=renderPhotos;
bindDaily();settingsUI();bindSettings();loadDaily();refresh();renderPhotos();

let deferredPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('#installBtn').classList.remove('hidden')});
$('#installBtn').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('#installBtn').classList.add('hidden')};
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js'));
