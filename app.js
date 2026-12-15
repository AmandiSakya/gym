const API = 'https://script.google.com/macros/s/AKfycbzi7aR69G7tnJiSKDFigV3rANO74vByIwDvr6m64Dn47cQWHdlOTFeL4fxJuZo-Z579/exec';
let D = {exercises:[],log:[],routines:[],body:[]}, pin = localStorage.getItem('pin') || '', charts = {};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today = () => new Date().toISOString().slice(0,10);
function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),2200); }

/* ---------- data (Doherty: show cached data instantly, refresh in background) ---------- */
async function load(){
  const c = localStorage.getItem('cache');
  if(c){ D = JSON.parse(c); render(); }
  try{ D = await (await fetch(API+'?a=all')).json(); localStorage.setItem('cache', JSON.stringify(D)); render(); }
  catch(e){ toast('Offline – showing saved data'); }
}
async function post(body){
  try{
    const j = await (await fetch(API,{method:'POST',body:JSON.stringify({pin,...body})})).json();
    if(j.error){ toast('Wrong PIN – tap 🔒'); return false; }
    return true;
  }catch(e){ toast('Could not save'); return false; }
}
async function add(tab,row){            // optimistic: update screen first, sync after
  D[tab].push({...row,_row:D[tab].length+2}); render();
  if(await post({op:'add',tab,row})) { toast('Saved ✓'); load(); }
}
async function del(tab,row){ D[tab]=D[tab].filter(r=>r._row!==row); render(); if(await post({op:'del',tab,row})) load(); }

/* ---------- lock / tabs ---------- */
function setLock(){ document.body.classList.toggle('unlocked', !!pin); $('#lock').textContent = pin ? '🔓' : '🔒'; }
$('#lock').onclick = () => {
  if(pin){ pin=''; localStorage.removeItem('pin'); }
  else { const p = prompt('Enter your PIN'); if(p){ pin=p; localStorage.setItem('pin',p); } }
  setLock(); if(pin) loadPhotos();
};
$$('nav button').forEach(b => b.onclick = () => {
  $$('nav button,.tab').forEach(e => e.classList.remove('on'));
  b.classList.add('on'); $('#'+b.dataset.t).classList.add('on');
  if(b.dataset.t==='progress') drawCharts(); if(b.dataset.t==='photos') loadPhotos();
});

/* ---------- render ---------- */
const uniq = k => [...new Set(D.exercises.map(e=>e[k]).filter(Boolean))].sort();
function fill(sel, arr, first){ const v=sel.value; sel.innerHTML = (first?`<option value="">${first}</option>`:'') + arr.map(a=>`<option>${esc(a)}</option>`).join(''); sel.value=v; }
function media(u){
  if(!u) return '<div class="ph">💪</div>';
  return /\.(mp4|webm)$/i.test(u) ? `<video src="${esc(u)}" autoplay loop muted playsinline></video>` : `<img src="${esc(u)}" loading="lazy" alt="">`;
}
function render(){
  fill($('#fm'),uniq('muscle'),'All muscles'); fill($('#fe'),uniq('equipment'),'All equipment'); fill($('#fd'),['Beginner','Intermediate','Advanced'],'All levels');
  const names = D.exercises.map(e=>e.name);
  fill($('#jx'),names); fill($('#rx'),names); fill($('#px'),[...new Set(D.log.map(l=>l.exercise))]);
  filterLib(); renderJournal(); if($('#progress').classList.contains('on')) drawCharts();
}
function filterLib(){
  const q=$('#q').value.toLowerCase(), m=$('#fm').value, e=$('#fe').value, d=$('#fd').value;
  $('#exGrid').innerHTML = D.exercises.filter(x => (!q||x.name.toLowerCase().includes(q)) && (!m||x.muscle===m) && (!e||x.equipment===e) && (!d||x.difficulty===d))
    .map(x => `<div class="ex">${media(x.media)}<div><b>${esc(x.name)}</b><span class="tag">${esc(x.muscle)}</span><span class="tag">${esc(x.equipment)}</span><span class="tag">${esc(x.difficulty)}</span></div></div>`).join('') || '<p class="muted">No exercises yet.</p>';
}
['q','fm','fe','fd'].forEach(i => $('#'+i).oninput = filterLib);
function renderJournal(){
  if(!$('#jd').value) $('#jd').value = today();
  const recent = [...D.log].reverse().slice(0,25);
  $('#logList').innerHTML = recent.map(l=>`<div class="item"><span><b>${esc(l.exercise)}</b><br>${l.sets}×${l.reps} @ ${l.weight}kg <small class="muted">${esc(l.date)}</small></span><button class="edit" onclick="del('log',${l._row})">✕</button></div>`).join('') || '<p class="muted">Nothing logged yet.</p>';
  $('#rtList').innerHTML = D.routines.map(r=>`<div class="item"><span><b>${esc(r.name)}</b></span><button style="width:auto;color:var(--ink);background:var(--sky);padding:0 14px" onclick="startRt(${r._row})">Start</button></div>`).join('');
}
function startRt(row){
  const r = D.routines.find(x=>x._row===row); const list = String(r.exercises).split('|');
  $('#chips').innerHTML = list.map(n=>`<button onclick="$('#jx').value='${esc(n).replace(/'/g,"\\'")}'">${esc(n)}</button>`).join('');
  toast('Tap an exercise below to log it');
}

/* ---------- add forms ---------- */
$('#addEx').onclick = () => { const n=$('#xn').value.trim(); if(!n) return toast('Enter a name');
  add('exercises',{id:Date.now(),name:n,muscle:$('#xm').value.trim(),equipment:$('#xe').value.trim(),difficulty:$('#xd').value,media:$('#xu').value.trim()});
  ['xn','xm','xe','xu'].forEach(i=>$('#'+i).value=''); };
$('#addLog').onclick = () => { if(!$('#jx').value||!$('#jw').value) return toast('Pick exercise & weight');
  add('log',{date:$('#jd').value,exercise:$('#jx').value,sets:$('#js').value||1,reps:$('#jr').value||1,weight:$('#jw').value,notes:$('#jn').value}); $('#jn').value=''; };
$('#addRt').onclick = () => { const n=$('#rn').value.trim(), ex=[...$('#rx').selectedOptions].map(o=>o.value); if(!n||!ex.length) return toast('Name + pick exercises');
  add('routines',{name:n,exercises:ex.join('|')}); $('#rn').value=''; };
$('#addBw').onclick = () => { if($('#bw').value) add('body',{date:today(),weight:$('#bw').value}); $('#bw').value=''; };

/* ---------- charts ---------- */
const col = {pink:'#C48CB3', sky:'#83A6CE', blush:'#E5C9D7'};
function chart(id,type,labels,data,color,label){
  charts[id]?.destroy();
  charts[id] = new Chart($('#'+id),{type,data:{labels,datasets:[{label,data,borderColor:color,backgroundColor:color,tension:.3}]},
    options:{plugins:{legend:{display:false}},scales:{x:{ticks:{color:col.blush}},y:{ticks:{color:col.blush},grid:{color:'#26415E'}}}}});
}
function drawCharts(){
  const vol = {}; D.log.forEach(l => vol[l.date] = (vol[l.date]||0) + l.sets*l.reps*l.weight);
  const ks = Object.keys(vol).sort(); chart('c1','bar',ks,ks.map(k=>vol[k]),col.pink,'Volume');
  const ex = $('#px').value, best = {};
  D.log.filter(l=>l.exercise===ex).forEach(l => best[l.date] = Math.max(best[l.date]||0, l.weight));
  const ek = Object.keys(best).sort(); chart('c2','line',ek,ek.map(k=>best[k]),col.sky,'Best kg');
  const b = [...D.body].sort((a,b)=>a.date>b.date?1:-1); chart('c3','line',b.map(x=>x.date),b.map(x=>x.weight),col.blush,'kg');
}
$('#px').onchange = drawCharts;

/* ---------- calculators ---------- */
const v = id => parseFloat($('#'+id).value);
const calcBMI = () => { const b = v('b1')/Math.pow(v('b2')/100,2); $('#bo').textContent = isFinite(b) ? `BMI ${b.toFixed(1)} – ${b<18.5?'Underweight':b<25?'Healthy':b<30?'Overweight':'Obese'}` : 'Fill both fields'; };
const calcTDEE = () => { const bmr = 10*v('t1')+6.25*v('t2')-5*v('t3')+($('#t4').value==='m'?5:-161), t = bmr*$('#t5').value;
  $('#to').textContent = isFinite(t) ? `BMR ${Math.round(bmr)} · Maintenance ${Math.round(t)} kcal/day` : 'Fill all fields'; };
const calcORM = () => { const r = v('o1')*(1+v('o2')/30); $('#oo').textContent = isFinite(r) ? `Estimated 1RM: ${r.toFixed(1)} kg` : 'Fill both fields'; };
const calcMacro = () => { const w=v('m1'), c=v('m2')+parseFloat($('#m3').value), p=2*w, f=.8*w, carb=(c-p*4-f*9)/4;
  $('#mo').textContent = isFinite(c) ? `${Math.round(c)} kcal → Protein ${Math.round(p)}g · Fat ${Math.round(f)}g · Carbs ${Math.round(carb)}g` : 'Fill both fields'; };

/* ---------- private photos ---------- */
async function loadPhotos(){
  if(!pin){ $('#phNote').style.display='block'; $('#phGrid').innerHTML=''; return; }
  $('#phNote').textContent = 'Loading…';
  try{ const j = await (await fetch(`${API}?a=photos&pin=${encodeURIComponent(pin)}`)).json();
    if(j.error) return $('#phNote').textContent='Wrong PIN – tap 🔓 then 🔒 to retry';
    $('#phNote').style.display='none';
    $('#phGrid').innerHTML = j.photos.map(p=>`<div class="ex"><img src="${p.data}" alt=""><div><b>${esc(p.label)}</b><span class="tag">${esc(p.date)}</span></div></div>`).join('') || '<p class="muted">No photos yet.</p>';
  }catch(e){ $('#phNote').textContent='Could not load photos'; }
}
$('#addPh').onclick = () => {
  const f = $('#pf').files[0]; if(!f) return toast('Choose a photo');
  const img = new Image(); img.onload = async () => {
    const s = Math.min(1, 900/img.width), c = document.createElement('canvas'); c.width=img.width*s; c.height=img.height*s;
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    toast('Uploading…');
    if(await post({op:'add',tab:'photos',row:{date:today(),label:$('#pl').value},data:c.toDataURL('image/jpeg',.8).split(',')[1]})){ toast('Uploaded ✓'); $('#pf').value=''; loadPhotos(); }
  }; img.src = URL.createObjectURL(f);
};

setLock(); load();
