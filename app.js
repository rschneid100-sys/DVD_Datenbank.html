// === KONFIGURATION ===
const OMDB_API_KEY = 'DEIN_API_KEY_HIER';
const BARCODELOOKUP_API_KEY = '';
const UPCITEMDB_API_KEY = '';

// === IndexedDB ===
const DB_NAME = 'dvdCatalogDB';
const STORE = 'dvds';
let db;

function openDB(){
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open(DB_NAME, 7);
    req.onupgradeneeded = e => {
      db = e.target.result;
      if(!db.objectStoreNames.contains(STORE)){
        const os = db.createObjectStore(STORE, {keyPath: 'id', autoIncrement: true});
        os.createIndex('title', 'title', {unique:false});
        os.createIndex('year', 'year', {unique:false});
        os.createIndex('genre', 'genre', {unique:false});
        os.createIndex('profile', 'profile', {unique:false});
      } else {
        const os = e.target.transaction.objectStore(STORE);
        if(!os.indexNames.contains('profile')) os.createIndex('profile','profile',{unique:false});
      }
    };
    req.onsuccess = e => { db = e.target.result; resolve(db); };
    req.onerror = e => reject(e);
  });
}
function tx(storeName, mode='readonly'){ return db.transaction(storeName, mode).objectStore(storeName); }
async function addDVD(dvd){ return new Promise((res,rej)=>{ const store = tx(STORE,'readwrite'); const req=store.add(dvd); req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
async function getAllDVDs(){ return new Promise((res,rej)=>{ const store = tx(STORE); const req = store.getAll(); req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
async function updateDVD(dvd){ return new Promise((res,rej)=>{ const store = tx(STORE,'readwrite'); const req = store.put(dvd); req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
async function deleteDVD(id){ return new Promise((res,rej)=>{ const store = tx(STORE,'readwrite'); const req = store.delete(id); req.onsuccess=()=>res(); req.onerror=()=>rej(req.error); }); }

// Helpers
function fileToDataUrl(file){ return new Promise((res)=>{ if(!file){res(null);return;} const r=new FileReader(); r.onload=e=>res(e.target.result); r.readAsDataURL(file); }); }
function stars(n){ if(!n) return ''; const s=Math.max(1,Math.min(5,Number(n))); return '★'.repeat(s) + '☆'.repeat(5-s); }
async function urlToDataURL(url){ const resp=await fetch(url); const blob=await resp.blob(); return await new Promise(resolve=>{ const r=new FileReader(); r.onload=e=>resolve(e.target.result); r.readAsDataURL(blob); }); }
function todayStr(){ const d=new Date(); const pad=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function normTags(s){ return (s||'').split(',').map(t=>t.trim()).filter(Boolean).map(t=>t.toLowerCase()); }

// I18N (kurz, wie vorher)
const I18N = {
  de: { lbl_title:'Titel', lbl_genre:'Genre', lbl_year:'Erscheinungs-Jahr', lbl_actors:'Hauptdarsteller', lbl_music:'Musik komponiert von', lbl_length:'Filmlänge (Min)', lbl_location:'Drehort', lbl_shelf:'Regal-Nr.', lbl_rating:'Bewertung (1–5)', lbl_notes:'Notizen', lbl_cover:'Cover-Foto', btn_save:'Speichern', btn_cancel:'Abbrechen', title_list:'Meine DVDs', btn_clear:'Filter zurücksetzen', btn_edit:'Edit', btn_delete:'Löschen', btn_new:'Neue DVD', btn_load:'Daten laden (OMDb)', btn_scan:'Scannen', dlg_scan_title:'Code scannen', btn_start:'Start', btn_stop:'Stop', btn_close:'Schließen', dlg_scan_hint:'Tipp: Gute Beleuchtung & Kamera auf den Strichcode/QR richten.', lbl_fav:'Favorit', lbl_tags:'Tags (Komma-getrennt)', lbl_fav_only:'nur Favoriten', th_cover:'Cover', th_title:'Titel', th_genre:'Genre', th_year:'Jahr', th_actors:'Hauptdarsteller', th_music:'Musik', th_length:'Länge', th_location:'Drehort', th_shelf:'Regal', th_rating:'Bewertung', th_tags:'Tags', th_notes:'Notizen', th_action:'Aktion' },
  en: { lbl_title:'Title', lbl_genre:'Genre', lbl_year:'Year', lbl_actors:'Actors', lbl_music:'Music by', lbl_length:'Runtime (min)', lbl_location:'Location', lbl_shelf:'Shelf No.', lbl_rating:'Rating (1–5)', lbl_notes:'Notes', lbl_cover:'Cover photo', btn_save:'Save', btn_cancel:'Cancel', title_list:'My DVDs', btn_clear:'Reset filters', btn_edit:'Edit', btn_delete:'Delete', btn_new:'New DVD', btn_load:'Fetch (OMDb)', btn_scan:'Scan', dlg_scan_title:'Scan code', btn_start:'Start', btn_stop:'Stop', btn_close:'Close', dlg_scan_hint:'Tip: Good lighting & aim at barcode/QR.', lbl_fav:'Favorite', lbl_tags:'Tags (comma-separated)', lbl_fav_only:'favorites only', th_cover:'Cover', th_title:'Title', th_genre:'Genre', th_year:'Year', th_actors:'Actors', th_music:'Music', th_length:'Length', th_location:'Location', th_shelf:'Shelf', th_rating:'Rating', th_tags:'Tags', th_notes:'Notes', th_action:'Action' }
};
function applyI18N(lang){
  const dict = I18N[lang] || I18N.de;
  document.getElementById('t-app-title').textContent = 'DVD Katalog ⭐ All-in-One';
  document.getElementById('t-form-title').textContent = dict.btn_new;
  document.getElementById('t-hint').textContent = dict.dlg_scan_hint;
  document.querySelectorAll('[data-i18n]').forEach(el=>{ const k=el.getAttribute('data-i18n'); if(dict[k]) el.textContent=dict[k]; });
  document.getElementById('search').placeholder = lang==='en' ? 'Search...' : 'Suche...';
}
const langSelect = document.getElementById('langSelect');
(function initLang(){
  const saved = localStorage.getItem('lang');
  const sys = (navigator.language||'de').slice(0,2);
  const lang = saved || (sys==='en' ? 'en' : 'de');
  langSelect.value = lang;
  applyI18N(lang);
})();
langSelect.addEventListener('change', ()=>{ const lang=langSelect.value; localStorage.setItem('lang',lang); applyI18N(lang); });

// Profiles
const profileSelect=document.getElementById('profileSelect');
const newProfileBtn=document.getElementById('newProfileBtn');
function getProfiles(){ const p=JSON.parse(localStorage.getItem('profiles')||'["default"]'); if(!p.includes('default')) p.unshift('default'); return p; }
function saveProfiles(arr){ localStorage.setItem('profiles', JSON.stringify(Array.from(new Set(arr)))); }
function currentProfile(){ return localStorage.getItem('currentProfile') || 'default'; }
function setCurrentProfile(p){ localStorage.setItem('currentProfile', p); }
function populateProfiles(){ const arr=getProfiles(); profileSelect.innerHTML=arr.map(p=>`<option value="${p}">${p}</option>`).join(''); profileSelect.value=currentProfile(); }
newProfileBtn.addEventListener('click', ()=>{ const name=prompt('Profilname:'); if(!name)return; const arr=getProfiles(); arr.push(name); saveProfiles(arr); setCurrentProfile(name); populateProfiles(); refresh(); });
profileSelect.addEventListener('change', ()=>{ setCurrentProfile(profileSelect.value); refresh(); });

// UI Elements
const addBtn=document.getElementById('addBtn');
const formSection=document.getElementById('formSection');
const dvdForm=document.getElementById('dvdForm');
const cancelBtn=document.getElementById('cancelBtn');
const dvdTableBody=document.querySelector('#dvdTable tbody');
const rowTpl=document.getElementById('rowTpl');
const searchInput=document.getElementById('search');
const countSpan=document.getElementById('count');
const filterYear=document.getElementById('filterYear');
const filterGenre=document.getElementById('filterGenre');
const tagChips=document.getElementById('tagChips');
const tagMode=document.getElementById('tagMode');
const filterFav=document.getElementById('filterFav');
const clearFilters=document.getElementById('clearFilters');
const exportCSVBtn=document.getElementById('exportCSV');
const exportJSONBtn=document.getElementById('exportJSON');
const importCSVInput=document.getElementById('importCSV');
const btnImportJSON=document.getElementById('btnImportJSON');
const importJSONInput=document.getElementById('importJSON');
const loadAPIBtn=document.getElementById('loadAPI');
const toggleDarkBtn=document.getElementById('toggleDark');
const sortSelect=document.getElementById('sortSelect');
const exportPDFBtn=document.getElementById('exportPDF');

let editId=null;
let dvdsCache=[];
let apiPosterDataURL=null;
let activeTagFilters=new Set();

// Theme
(function initTheme(){ const pref=localStorage.getItem('theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'); if(pref==='dark'){document.documentElement.classList.add('dark');} toggleDarkBtn.textContent=document.documentElement.classList.contains('dark')?'☀️':'🌙'; })();
toggleDarkBtn.addEventListener('click', ()=>{ document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', document.documentElement.classList.contains('dark')?'dark':'light'); toggleDarkBtn.textContent=document.documentElement.classList.contains('dark')?'☀️':'🌙'; });

// Events
addBtn.addEventListener('click', ()=>{ formSection.classList.remove('hidden'); window.scrollTo({top:0,behavior:'smooth'}); });
cancelBtn.addEventListener('click', ()=>{ dvdForm.reset(); formSection.classList.add('hidden'); editId=null; apiPosterDataURL=null; });

dvdForm.addEventListener('submit', async e=>{
  e.preventDefault();
  const f=new FormData(dvdForm);
  const coverFile=f.get('cover');
  let coverData=await fileToDataUrl(coverFile && coverFile.size ? coverFile : null);
  if(!coverData && apiPosterDataURL){ coverData=apiPosterDataURL; }

  const tags = normTags(f.get('tags'));
  const dvd={
    title:f.get('title')||'', genre:f.get('genre')||'', year:f.get('year')?Number(f.get('year')):null,
    actors:f.get('actors')||'', music:f.get('music')||'', length:f.get('length')?Number(f.get('length')):null,
    location:f.get('location')||'', shelf:f.get('shelf')||'', rating:f.get('rating')?Number(f.get('rating')):null,
    notes:f.get('notes')||'', favorite: f.get('favorite')==='on', tags: tags, cover:coverData, profile: currentProfile()
  };

  if(editId){ dvd.id=editId; await updateDVD(dvd); editId=null; } else { await addDVD(dvd); }
  dvdForm.reset(); formSection.classList.add('hidden'); apiPosterDataURL=null;
  await refresh();
});

searchInput.addEventListener('input', ()=> renderList(dvdsCache));
filterYear.addEventListener('change', ()=> renderList(dvdsCache));
filterGenre.addEventListener('change', ()=> renderList(dvdsCache));
tagMode.addEventListener('change', ()=> renderList(dvdsCache));
filterFav.addEventListener('change', ()=> renderList(dvdsCache));
clearFilters.addEventListener('click', ()=>{ filterYear.value=''; filterGenre.value=''; activeTagFilters.clear(); renderTagChipsFromSet(); filterFav.checked=false; renderList(dvdsCache); });
sortSelect.addEventListener('change', ()=> renderList(dvdsCache));

// CSV Export/Import
exportCSVBtn.addEventListener('click', ()=>{
  const headers = ["Titel","Genre","Jahr","Hauptdarsteller","Musik","Filmlaenge","Drehort","Regal","Bewertung","Notizen","Favorit","Tags","Cover","Profil"];
  let csv = headers.join(",") + "\\n";
  dvdsCache.forEach(d=>{
    const vals=[d.title,d.genre,d.year,d.actors,d.music,d.length,d.location,d.shelf,d.rating,d.notes,d.favorite?1:0,(d.tags||[]).join('|'),d.cover,d.profile];
    const quoted=vals.map(v=>{ const s=(v==null)?'':String(v); return '"' + s.replace(/"/g,'""') + '"'; });
    csv += quoted.join(",") + "\\n";
  });
  const blob=new Blob([csv],{type:'text/csv'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=`dvd_catalog_${todayStr()}.csv`; a.click();
});
function parseCSVLine(line){
  const out=[]; let cur=''; let inq=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch=='"'){ if(inq && line[i+1]=='"'){ cur+='"'; i++; } else inq=!inq; }
    else if(ch==',' && !inq){ out.push(cur); cur=''; }
    else { cur+=ch; }
  }
  out.push(cur); return out;
}
importCSVInput.addEventListener('change', async e=>{
  const file=e.target.files[0]; if(!file) return;
  const text=await file.text();
  const lines=text.split(/\\r?\\n/).filter(Boolean);
  lines.shift();
  for(const line of lines){
    const p=parseCSVLine(line);
    const dvd={
      title:p[0]||'', genre:p[1]||'', year:p[2]?Number(p[2]):null, actors:p[3]||'', music:p[4]||'',
      length:p[5]?Number(p[5]):null, location:p[6]||'', shelf:p[7]||'', rating:p[8]?Number(p[8]):null,
      notes:p[9]||'', favorite:(p[10]||'')==='1', tags:(p[11]||'').split('|').filter(Boolean), cover:p[12]||null, profile:p[13]||currentProfile()
    };
    await addDVD(dvd);
  }
  e.target.value=''; await refresh();
});

// JSON Export/Import
exportJSONBtn.addEventListener('click', async ()=>{
  const data = JSON.stringify({exported:new Date().toISOString(),items:dvdsCache}, null, 2);
  const blob=new Blob([data],{type:'application/json'});
  const file=new File([blob], `dvd_catalog_${todayStr()}.json`, {type:'application/json'});
  if(navigator.canShare && navigator.canShare({files:[file]})){
    try{ await navigator.share({title:'DVD Catalog Backup', text:'Backup JSON', files:[file]}); }catch(e){/*cancel*/}
  } else { const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=file.name; a.click(); }
});
btnImportJSON.addEventListener('click', ()=> importJSONInput.click());
importJSONInput.addEventListener('change', async e=>{
  const file=e.target.files[0]; if(!file) return;
  try{
    const text = await file.text();
    const j = JSON.parse(text);
    const items = (j.items || j || []); // tolerates plain array or {items:[]}
    if(!Array.isArray(items)) throw new Error('JSON enthält keine items-Liste.');
    const modeReplace = confirm('JSON-Wiederherstellung: Bestehende Einträge des aktuellen Profils ERSETZEN? (Abbrechen = zusammenführen)');
    const curProf = currentProfile();
    if(modeReplace){
      // delete all items of current profile
      const all = await getAllDVDs();
      const toDel = all.filter(x=> (x.profile||'default')===curProf).map(x=>x.id);
      for(const id of toDel){ await deleteDVD(id); }
    }
    for(const raw of items){
      const d = {
        title: raw.title || raw.Titel || '',
        genre: raw.genre || raw.Genre || '',
        year: raw.year || Number(raw.Jahr)|| null,
        actors: raw.actors || raw.Hauptdarsteller || '',
        music: raw.music || raw.Musik || '',
        length: raw.length || Number(raw.Filmlaenge)|| null,
        location: raw.location || raw.Drehort || '',
        shelf: raw.shelf || raw.Regal || '',
        rating: raw.rating != null ? Number(raw.rating) : null,
        notes: raw.notes || raw.Notizen || '',
        favorite: !!(raw.favorite || raw.Favorit || raw.fav || raw.Star),
        tags: Array.isArray(raw.tags) ? raw.tags.map(t=>String(t).toLowerCase()) : normTags(raw.tags || ''),
        cover: raw.cover || null,
        profile: curProf
      };
      await addDVD(d);
    }
    alert('JSON-Import abgeschlossen.');
    e.target.value='';
    await refresh();
  }catch(err){
    console.error(err);
    alert('JSON-Import fehlgeschlagen: '+ err.message);
  }
});

// OMDb
async function loadOMDbByTitle(title){
  if(!OMDB_API_KEY || OMDB_API_KEY==='DEIN_API_KEY_HIER'){ alert('Bitte zuerst OMDb API-Key in app.js eintragen.'); return; }
  const res=await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(title)}&plot=short&r=json&apikey=${OMDB_API_KEY}`);
  const data=await res.json();
  if(data.Response==='True'){
    dvdForm.genre.value=data.Genre||'';
    dvdForm.year.value=data.Year||'';
    dvdForm.actors.value=data.Actors||'';
    if(!dvdForm.music.value) dvdForm.music.value='';
    const rt=(data.Runtime||'').match(/\\d+/); dvdForm.length.value=rt?Number(rt[0]):'';
    apiPosterDataURL=null;
    if(data.Poster && data.Poster!=='N/A'){ try{ apiPosterDataURL=await urlToDataURL(data.Poster); }catch(e){} }
  } else { alert('Film nicht gefunden.'); }
}
document.getElementById('loadAPI').addEventListener('click', async ()=>{
  const title=dvdForm.title.value.trim();
  if(!title){ alert('Bitte Titel eingeben'); return; }
  try{ await loadOMDbByTitle(title); alert('Daten geladen.'); }catch(err){ console.error(err); alert('Fehler beim Laden aus OMDb.'); }
});

// EAN Lookup
async function lookupTitleByEAN(ean){
  if(BARCODELOOKUP_API_KEY){
    try{
      const r=await fetch(`https://api.barcodelookup.com/v3/products?barcode=${encodeURIComponent(ean)}&key=${BARCODELOOKUP_API_KEY}`);
      const j=await r.json();
      if(j && j.products && j.products[0]) return j.products[0].title || j.products[0].product_name || null;
    }catch(e){}
  }
  if(UPCITEMDB_API_KEY){
    try{
      const r=await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(ean)}`, {headers:{'user_key':UPCITEMDB_API_KEY}});
      const j=await r.json();
      if(j && j.items && j.items[0]) return j.items[0].title || null;
    }catch(e){}
  }
  return null;
}
async function handleEAN(ean){
  const title = await lookupTitleByEAN(ean);
  if(title){ dvdForm.title.value=title; try{ await loadOMDbByTitle(title); }catch(e){} alert('EAN erkannt → Titel gefunden.'); }
  else { dvdForm.title.value=ean; alert('EAN erkannt (kein Titel gefunden).'); }
}

// Render, Sort, Filters inkl. Multi-Tag AND/OR
function sortList(list){
  const v=sortSelect.value;
  const arr=[...list];
  const byTitle=(a,b)=> (a.title||'').localeCompare(b.title||'', 'de', {sensitivity:'base'});
  const byYear=(a,b)=> (a.year||0)-(b.year||0);
  const byRating=(a,b)=> (a.rating||0)-(b.rating||0);
  const byFav=(a,b)=> (b.favorite?1:0)-(a.favorite?1:0) || byTitle(a,b);
  if(v==='fav_desc') arr.sort(byFav);
  else if(v==='title_asc') arr.sort(byTitle);
  else if(v==='title_desc') arr.sort((a,b)=>-byTitle(a,b));
  else if(v==='year_asc') arr.sort(byYear);
  else if(v==='year_desc') arr.sort((a,b)=>-byYear(a,b));
  else if(v==='rating_asc') arr.sort(byRating);
  else if(v==='rating_desc') arr.sort((a,b)=>-byRating(a,b));
  return arr;
}
function renderTagsBadges(tags){ return (tags||[]).map(t=>`<span class="tagsBubble">${t}</span>`).join(''); }

function tagFilterPass(item){
  if(activeTagFilters.size===0) return true;
  const itemTags = new Set((item.tags||[]).map(t=>t.toLowerCase()));
  const sel = Array.from(activeTagFilters);
  if(tagMode.value==='AND'){ return sel.every(t=>itemTags.has(t)); }
  // OR
  return sel.some(t=>itemTags.has(t));
}

function renderList(list){
  dvdTableBody.innerHTML='';
  const q=searchInput.value.trim().toLowerCase();
  const fy=filterYear.value, fg=filterGenre.value, ff=filterFav.checked;
  const curProf = currentProfile();
  let filtered=list.filter(d=>{
    if(d.profile && d.profile!==curProf) return false;
    if(fy && String(d.year)!==fy) return false;
    if(fg && d.genre!==fg) return false;
    if(ff && !d.favorite) return false;
    if(!tagFilterPass(d)) return false;
    if(!q) return true;
    return (d.title||'').toLowerCase().includes(q) ||
           (d.genre||'').toLowerCase().includes(q) ||
           (d.actors||'').toLowerCase().includes(q) ||
           (d.music||'').toLowerCase().includes(q) ||
           (d.location||'').toLowerCase().includes(q) ||
           (d.shelf||'').toLowerCase().includes(q) ||
           (d.notes||'').toLowerCase().includes(q) ||
           ((d.tags||[]).join(' ').toLowerCase().includes(q));
  });
  filtered=sortList(filtered);
  countSpan.textContent=`(${filtered.length})`;
  for(const d of filtered){
    const tr=rowTpl.content.cloneNode(true);
    tr.querySelector('.coverImg').src=d.cover||'';
    tr.querySelector('.titleCell').textContent=d.title||'';
    tr.querySelector('.genreCell').textContent=d.genre||'';
    tr.querySelector('.yearCell').textContent=d.year||'';
    tr.querySelector('.actorsCell').textContent=d.actors||'';
    tr.querySelector('.musicCell').textContent=d.music||'';
    tr.querySelector('.lengthCell').textContent=d.length? (d.length+' Min') : '';
    tr.querySelector('.locationCell').textContent=d.location||'';
    tr.querySelector('.shelfCell').textContent=d.shelf||'';
    tr.querySelector('.ratingCell').textContent=d.rating? `${d.rating} (${stars(d.rating)})` : '';
    tr.querySelector('.favCell').textContent=d.favorite?'★':'';
    if(d.favorite) tr.querySelector('.favCell').classList.add('favOn');
    tr.querySelector('.tagsCell').innerHTML=renderTagsBadges(d.tags);
    const favBtn = tr.querySelector('.favToggleBtn');
    favBtn.className = 'favToggleBtn ' + (d.favorite ? 'favOn' : '');
    favBtn.addEventListener('click', async ()=>{ d.favorite=!d.favorite; await updateDVD(d); await refresh(); });
    tr.querySelector('.editBtn').addEventListener('click', ()=>openEdit(d));
    tr.querySelector('.delBtn').addEventListener('click', async ()=>{ if(confirm('Löschen?')){ await deleteDVD(d.id); await refresh(); } });
    dvdTableBody.appendChild(tr);
  }
}

function openEdit(d){
  editId=d.id;
  formSection.classList.remove('hidden');
  dvdForm.title.value=d.title||''; dvdForm.genre.value=d.genre||''; dvdForm.year.value=d.year||'';
  dvdForm.actors.value=d.actors||''; dvdForm.music.value=d.music||''; dvdForm.length.value=d.length||'';
  dvdForm.location.value=d.location||''; dvdForm.shelf.value=d.shelf||''; dvdForm.rating.value=d.rating||'';
  dvdForm.notes.value=d.notes||''; dvdForm.favorite.checked=!!d.favorite; dvdForm.tags.value=(d.tags||[]).join(', ');
  apiPosterDataURL=d.cover||null;
  window.scrollTo({top:0,behavior:'smooth'});
}

function renderTagChipsFromSet(){
  // Re-render chip UI and activate selected ones
  const curProf=currentProfile();
  const scoped=dvdsCache.filter(d=>!d.profile || d.profile===curProf);
  const tagsSet=new Set(); scoped.forEach(d=> (d.tags||[]).forEach(t=>tagsSet.add(t.toLowerCase())));
  tagChips.innerHTML = Array.from(tagsSet).sort().map(t=>`<button type="button" class="tagsBubble ${activeTagFilters.has(t)?'active':''}" data-tag="${t}">${t}</button>`).join('');
  tagChips.querySelectorAll('.tagsBubble').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const t=btn.getAttribute('data-tag');
      if(activeTagFilters.has(t)) activeTagFilters.delete(t); else activeTagFilters.add(t);
      renderTagChipsFromSet();
      renderList(dvdsCache);
    });
  });
}

function populateFilters(list){
  const curProf=currentProfile();
  const scoped=list.filter(d=>!d.profile || d.profile===curProf);
  const years=Array.from(new Set(scoped.map(d=>d.year).filter(Boolean))).sort((a,b)=>b-a);
  const genres=Array.from(new Set(scoped.map(d=>d.genre||'').filter(Boolean))).sort();
  filterYear.innerHTML='<option value=\"\">Alle Jahre</option>'+years.map(y=>`<option value=\"${y}\">${y}</option>`).join('');
  filterGenre.innerHTML='<option value=\"\">Alle Genres</option>'+genres.map(g=>`<option value=\"${g}\">${g}</option>`).join('');
  renderTagChipsFromSet();
}

async function refresh(){
  dvdsCache=await getAllDVDs();
  renderList(dvdsCache);
  populateFilters(dvdsCache);
}

// PDF Export
exportPDFBtn.addEventListener('click', ()=>{
  const curProf=currentProfile();
  const rows=dvdsCache.filter(d=>!d.profile || d.profile===curProf).map(d=>`
    <tr>
      <td>${d.cover?`<img src="${d.cover}" style="width:40px;height:58px;object-fit:cover">`:''}</td>
      <td>${d.title||''}</td>
      <td>${d.genre||''}</td>
      <td>${d.year||''}</td>
      <td>${d.actors||''}</td>
      <td>${d.music||''}</td>
      <td>${d.length?d.length+' Min':''}</td>
      <td>${d.location||''}</td>
      <td>${d.shelf||''}</td>
      <td>${d.rating||''}</td>
      <td>${(d.tags||[]).join(', ')}</td>
      <td>${(d.notes||'').replace(/</g,'&lt;')}</td>
    </tr>`).join('');
  const html=`<html><head><title>DVD Backup ${todayStr()}</title>
  <style>body{font-family:Arial,sans-serif;color:#111}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #ccc;padding:6px;text-align:left;vertical-align:top}</style>
  </head><body><h1>DVD-Katalog – Profil: ${curProf} – ${todayStr()}</h1>
  <table><thead><tr><th>Cover</th><th>Titel</th><th>Genre</th><th>Jahr</th><th>Hauptdarsteller</th><th>Musik</th><th>Länge</th><th>Drehort</th><th>Regal</th><th>Bewertung</th><th>Tags</th><th>Notizen</th></tr></thead>
  <tbody>${rows}</tbody></table><script>setTimeout(()=>window.print(),400);</script></body></html>`;
  const w=window.open('', '_blank'); w.document.write(html); w.document.close();
});

// Scanner (BarcodeDetector + Quagga fallback)
const scanBtn=document.getElementById('scanBtn');
const scanDialog=document.getElementById('scanDialog');
const scanVideo=document.getElementById('scanVideo');
const startScanBtn=document.getElementById('startScan');
const stopScanBtn=document.getElementById('stopScan');
const closeScanBtn=document.getElementById('closeScan');
let scanStream=null, rafId=null, detector=null, quaggaLoaded=false, quaggaActive=false;
scanBtn.addEventListener('click', ()=>{ if(typeof scanDialog.showModal==='function'){ scanDialog.showModal(); } else { alert('Dialog wird nicht unterstützt.'); } });
closeScanBtn.addEventListener('click', ()=>{ stopScanning(); scanDialog.close(); });
startScanBtn.addEventListener('click', startScanning);
stopScanBtn.addEventListener('click', stopScanning);

async function startScanning(){
  if('BarcodeDetector' in window){
    try{
      detector=new BarcodeDetector({formats:['ean_13','code_128','qr_code','ean_8']});
      scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      scanVideo.srcObject=scanStream; await scanVideo.play(); scanLoop(); return;
    }catch(e){ console.warn('BarcodeDetector failed; falling back', e); }
  }
  await loadQuagga();
  if(window.Quagga){
    quaggaActive=true;
    window.Quagga.init({inputStream:{name:'Live',type:'LiveStream',target:scanVideo,constraints:{facingMode:'environment'}},decoder:{readers:['ean_reader','ean_8_reader','code_128_reader','upc_reader','upc_e_reader']}}, err=>{
      if(err){ console.error(err); alert('Quagga konnte nicht initialisiert werden.'); return; }
      window.Quagga.start();
      window.Quagga.onDetected(res=>{ if(!res||!res.codeResult) return; const value=res.codeResult.code; handleEAN(value); stopScanning(); alert('Code erkannt: '+value); });
    });
  } else { alert('Kein Scanner verfügbar.'); }
}
function stopScanning(){ if(rafId) cancelAnimationFrame(rafId); rafId=null; if(scanStream){ scanStream.getTracks().forEach(t=>t.stop()); scanStream=null; } if(window.Quagga && quaggaActive){ try{window.Quagga.stop();}catch(e){} quaggaActive=false; } }
async function scanLoop(){
  if(!detector || !scanVideo.videoWidth){ rafId=requestAnimationFrame(scanLoop); return; }
  try{
    const barcodes=await detector.detect(scanVideo);
    if(barcodes && barcodes.length){ const value=barcodes[0].rawValue||''; await handleEAN(value); stopScanning(); return; }
  }catch(e){}
  rafId=requestAnimationFrame(scanLoop);
}
async function loadQuagga(){
  if(quaggaLoaded) return;
  await new Promise((resolve,reject)=>{ const el=document.createElement('script'); el.src=document.getElementById('quaggaScript').getAttribute('data-src'); el.onload=()=>resolve(); el.onerror=reject; document.body.appendChild(el); });
  quaggaLoaded=true;
}

// Init
(async ()=>{ populateProfiles(); await openDB(); await refresh(); })();
