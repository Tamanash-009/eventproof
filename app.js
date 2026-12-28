import {VERSION,CHECKLIST,STATUS,CONSENT,newEvent,demoState,dateToday,loadState,saveDetails,saveAttendance,saveRecord,saveSummary,metrics,getEffectiveRecord,markdownReport,csvReport} from './model.js';
const KEY='eventproof.workspace.v1';
const $=s=>document.querySelector(s);
const main=$('#main'),dlg=$('#dialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eattr=esc;
const routes=[{id:'evidence',title:'Evidence ledger',crumb:'Evidence',icon:'ledger'},{id:'attendance',title:'Attendance',crumb:'Attendance',icon:'attendance'},{id:'report',title:'Report & export',crumb:'Report',icon:'report'},{id:'events',title:'My events',crumb:'Events',icon:'events'},{id:'overview',title:'Overview & help',crumb:'Overview',icon:'help'}];
const icons={ledger:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',attendance:'<path d="M3 20v-2a5 5 0 015-5h3a5 5 0 015 5v2m-4-9a4 4 0 10-8 0m14 1c3 0 4 2 4 5v3"/><circle cx="8" cy="6" r="3"/>',report:'<path d="M7 3h8l4 4v14H5V3h2zm7 1v5h5M8 14h8M8 17h5"/>',events:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 116 1c0 2-3 2.5-3 5m0 3h.01"/>'};
function icon(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>'}
let state,storageFault='';
try { const raw=localStorage.getItem(KEY);state=loadState(raw);if(raw&&!state)storageFault='Existing saved data could not be read. It has not been overwritten. Changes now stay in this session only.'; }
catch{storageFault='Browser storage is unavailable. Changes stay in this session only.';}
if(!state)state=demoState();
let noticeTimer,installPrompt=null,prevFocus=null;
function persist(){if(storageFault)return false;try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{storageFault='Browser storage is full or unavailable. Changes stay in this session until you export.';return false}}
function active(){return state.events.find(x=>x.id===state.activeId)}
function replace(event){state={...state,events:state.events.map(e=>e.id===event.id?event:e)};return persist()}
function toast(msg){clearTimeout(noticeTimer);const el=$('#toast');el.textContent=msg;el.hidden=false;noticeTimer=setTimeout(()=>el.hidden=true,4400)}
function route(){return routes.some(r=>r.id===location.hash.slice(1))?location.hash.slice(1):'evidence'}
function goto(id){if(route()===id){render();return;}location.hash=id;}
function fmtDate(s){if(!s)return 'Not recorded';const p=s.split('-').map(Number),dt=new Date(p[0],p[1]-1,p[2]);return new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}).format(dt)}
function fmtTime(s){if(!s)return 'Not recorded';try{return new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(s))}catch{return 'Not recorded'}}
function localTime(value){const d=value?new Date(value):new Date();if(isNaN(d.valueOf()))return '';const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`}
function iso(s){return s&&!isNaN(Date.parse(s))?new Date(s).toISOString():''}
const badgeNames={'recorded':'Recorded','pending':'Missing','withheld':'Withheld','not-applicable':'N/A'};
const rowGlyph={agenda:'≡',attendance:'◎',outcomes:'↗',media:'◈',followup:'→'};
function badge(s){return '<span class="badge '+s+'">'+badgeNames[s]+'</span>'}
function hero(k,title,sub,action=''){return '<section class="hero"><div><div class="eyebrow">'+esc(k)+'</div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+action+'</section>'}
function metric(label,big,extra,description,glyph,cls=''){return '<div class="metric"><div><span class="metric-kicker">'+esc(label)+'</span><strong>'+esc(big)+(extra?'<span>'+esc(extra)+'</span>':'')+'</strong><small>'+esc(description)+'</small></div><span class="glyph '+cls+'" aria-hidden="true">'+esc(glyph)+'</span></div>'}
function storageWarning(){return storageFault?'<div class="error" role="alert">'+esc(storageFault)+'</div>':''}
function evidenceView(e){
 const m=metrics(e);
 return '<section class="hero"><div><div class="eyebrow">01 / POST-EVENT EVIDENCE</div><div class="event-title-edit"><h1>'+esc(e.title)+'</h1><button class="btn secondary small" data-action="edit">Edit details</button></div><p>'+esc(e.purpose||'Collect evidence that supports the event report. No attendee lists required.')+'</p><div class="event-meta">'+(e.demo?'<span class="demo">SYNTHETIC DEMO</span>':'')+'<span>'+esc(fmtDate(e.date))+'</span><span aria-hidden="true">·</span><span>'+esc(e.format)+'</span>'+(e.venue?'<span aria-hidden="true">·</span><span>'+esc(e.venue)+'</span>':'')+'</div></div><a class="btn primary" href="#report">Preview report <span aria-hidden="true">↗</span></a></section>'+
 '<section class="metrics" aria-label="Event summary">'+metric('Evidence recorded',m.recorded,' / '+m.total,'Organizer-entered','✓')+metric('Checked in',e.checkedIn===null?'—':e.checkedIn,e.rsvps===null?'':' / '+e.rsvps,e.rsvps===null?'RSVPs not recorded':m.walkins?'Count exceeds RSVP':'Aggregate only','◎')+metric('Missing proof',m.pending,'',m.pending?'Needs review':'All categories reviewed','!',m.pending?'gold':'')+'</section>'+
 (m.walkins?'<div class="notice">Checked-in exceeds RSVPs. Walk-ins may explain the difference; verify the counting method before publishing.</div>':'')+
 '<div class="layout"><section class="card" aria-label="Proof checklist"><div class="card-heading"><div><h2>Proof checklist</h2><p>Reference what exists. Keep sensitive evidence private.</p></div><span class="micro">5 ITEMS</span></div>'+
 CHECKLIST.map(c=>{
   const r=getEffectiveRecord(e,e.records.find(r=>r.id===c.id));let desc=r.status==='recorded'?r.source+' · '+fmtTime(r.capturedAt):r.status==='withheld'?'Excluded from the report by design.':r.status==='not-applicable'?'Reason noted in report.':c.hint;
   return '<article class="ledger-row"><div class="row-icon '+r.status+'" aria-hidden="true">'+rowGlyph[c.id]+'</div><div><p class="row-category">'+esc(c.category)+'</p><h3 class="row-title">'+esc(c.title)+'</h3><p class="row-sub">'+esc(desc)+'</p></div><div class="row-actions">'+badge(r.status)+'<button class="btn secondary" data-action="record" data-id="'+c.id+'" aria-label="'+esc((r.status==='pending'?'Add':'Review')+' '+c.title)+'">'+(r.status==='pending'?'Add proof':'Review')+'</button></div></article>'
 }).join('')+
 '</section><div class="side-stack"><section class="card review-side"><div class="eyebrow">REPORT READINESS</div><h2>'+ (m.pending?'Not ready to share yet.':'All categories reviewed.')+'</h2><p>'+ (m.pending?'Review missing items or mark them not applicable. Withheld media is intentionally excluded.':'Review the generated report. Recorded evidence is not independently verified.')+'</p><div class="progress-row"><span>Reviewed categories</span><strong>'+m.reviewed+'/'+m.total+'</strong></div><progress aria-label="Reviewed evidence categories" class="progress" value="'+m.reviewed+'" max="'+m.total+'"></progress><div class="check-detail"><span>Recorded</span><strong>'+m.recorded+'</strong></div><div class="check-detail"><span>Withheld</span><strong>'+m.withheld+'</strong></div><div class="check-detail"><span>Not applicable</span><strong>'+m.skipped+'</strong></div><div class="check-detail"><span>Missing</span><strong>'+m.pending+'</strong></div><a href="#report" class="btn">Review report <span aria-hidden="true">↗</span></a></section>'+
 '<section class="card note-card"><div class="micro">PRIVACY NOTE</div><h3>Consent is not a checkbox.</h3><p>Unknown or denied media consent means the reference is withheld. This tool never uploads files or photos.</p></section></div></div>';
}
function field(label,name,markup,help=''){return '<div class="field"><label for="'+name+'">'+esc(label)+'</label>'+markup+(help?'<small>'+esc(help)+'</small>':'')+'</div>'}
function input(name,value,attrs=''){return '<input id="'+name+'" name="'+name+'" value="'+eattr(value??'')+'" '+attrs+'>'}
function textarea(name,value,max,ph=''){return '<textarea id="'+name+'" name="'+name+'" maxlength="'+max+'" placeholder="'+eattr(ph)+'">'+esc(value)+'</textarea>'}
function select(name,list,selected){return '<select name="'+name+'" id="'+name+'">'+list.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'}
function formError(){return '<div id="form-error" class="error" role="alert" hidden></div>'}
function submit(label){return '<div class="form-actions"><button class="btn primary" type="submit">'+esc(label)+'</button></div>'}
function attendanceView(e){
 const m=metrics(e);
 return hero('02 / PARTICIPATION','Attendance, without the roster.','Capture aggregate numbers with their source and timestamp. No names, email addresses or device identifiers.')+
 '<section class="metrics">'+metric('RSVPs',e.rsvps??'—','','Optional registration aggregate','≡')+metric('Checked in',e.checkedIn??'—','','Manually entered','◎')+metric('Check-ins / RSVP',m.rate===null?'—':m.rate+'%','',m.walkins?'Review possible walk-ins':'Not a unique attendance audit','↗',m.walkins?'gold':'')+'</section>'+
 '<div class="layout"><section class="card body-card"><h2>Record your count</h2><p>Leave an unknown count blank. Enter zero only if you actually counted zero.</p><form id="attendance-form" data-form="attendance">'+formError()+'<div class="field-grid">'+field('RSVPs (optional)','rsvps',input('rsvps',e.rsvps,'type="number" min="0" max="100000" step="1" inputmode="numeric"'))+field('Checked in','checkedIn',input('checkedIn',e.checkedIn,'type="number" min="0" max="100000" step="1" inputmode="numeric"'))+'</div>'+
 field('Counting method','attendanceMethod',input('attendanceMethod',e.attendanceMethod,'type="text" maxlength="160" placeholder="e.g. Manual door tally"'),'Use a non-identifying reference, not a raw attendee list.')+
 field('Count captured (device local time)','attendanceAt',input('attendanceAt',e.attendanceAt?localTime(e.attendanceAt):'','type="datetime-local"'),'Exports preserve the capture timestamp as an ISO date-time.')+
 (m.walkins?'<div class="notice">More check-ins than RSVPs: confirm whether walk-ins were counted or an entry was duplicated.</div>':'')+
 '<p class="input-bottom">Updating the count, method, or capture time reopens the attendance evidence for review.</p>'+submit('Save attendance')+'</form></section>'+
 '<div><section class="card body-card"><div class="eyebrow">NEXT STEP</div><h2>Reference the count.</h2><p>Saving a count is not the same as proof. Add a source reference to the attendance checklist item.</p><button data-action="record" data-id="attendance" class="btn secondary">Review evidence ↗</button></section></div></div>';
}
function reportView(e){
 const m=metrics(e);
 return hero('03 / TRANSPARENT EXPORT','A report you can explain.','Preview exactly what will be exported. Pending or withheld evidence references and their notes are not included.')+
 (m.pending?'<div class="notice">'+m.pending+' item'+(m.pending===1?' is':'s are')+' missing. Draft exports remain available, but missing evidence is clearly labeled.</div>':'<div class="notice recorded-note">Every category has been reviewed. You still must verify organizer-entered claims before sharing.</div>')+
 '<div class="layout"><div><div class="report-controls"><button class="btn primary" data-action="export-md">↓ Markdown</button><button class="btn secondary" data-action="export-csv">↓ CSV</button><button class="btn secondary" data-action="print">Print / PDF</button></div><pre class="paper" id="report-preview">'+esc(markdownReport(e))+'</pre></div><section class="card body-card"><div class="eyebrow">PUBLIC SUMMARY</div><h2>Outcomes and follow-up</h2><p>Only include what belongs in the shared report. Do not enter personal information.</p><form data-form="summary">'+formError()+field('Outcome summary','summary',textarea('summary',e.summary,800,'What was achieved? What needs to happen next?'))+submit('Save summary')+'</form><p>CSV includes rows for every evidence category and the aggregate count. Markdown and print also include this summary.</p></section></div>';
}
function eventsView(){
 return hero('04 / LOCAL WORKSPACE','Your evidence workspaces.','Switch between events on this device. New events never overwrite existing ones.','<button class="btn primary" data-action="new">＋ New event</button>')+
 '<div class="event-list">'+state.events.map(e=>{const m=metrics(e);return '<article class="card event-tile '+(e.id===state.activeId?'active':'')+'"><div><h2>'+esc(e.title)+' '+(e.demo?'<span class="demo">DEMO</span>':'')+'</h2><p>'+esc(fmtDate(e.date))+' · '+esc(e.format)+' · '+m.recorded+'/'+m.total+' recorded · '+m.pending+' missing</p></div><button class="btn '+(e.id===state.activeId?'primary':'secondary')+'" data-action="open" data-id="'+esc(e.id)+'">'+(e.id===state.activeId?'Continue':'Open ledger')+' ↗</button></article>'}).join('')+'</div>';
}
function overviewView(){
 return hero('05 / THE WORKBENCH','Evidence, not event hype.','EventProof helps community organizers make a clear, evidence-backed post-event report. It is not a ticketing platform, identity system or verification service.')+
 '<div class="overview-grid">'+[
 ['01','Record the facts','Create a workspace for the event. Add the purpose, date and aggregate attendance while keeping attendee identities out of the app.','New event','new'],
 ['02','Review the evidence','Capture a short source reference and timestamp for each category. Missing proof stays visible. Recorded means you entered it, not that we checked it.','Evidence ledger','evidence'],
 ['03','Respect consent','Only record a media reference after consent for the report is confirmed. Withheld records are represented without private references or notes. No images are uploaded.','Review checklist','evidence'],
 ['04','Export transparently','Download Markdown or CSV, or print the report to PDF through your browser. Review every field before sharing. The app does not send anything.','Preview report','report']
 ].map(([n,t,d,b,a])=>'<section class="card overview-card"><span class="step-num">'+n+'</span><h2>'+esc(t)+'</h2><p>'+esc(d)+'</p>'+(a==='new'?'<button class="btn secondary" data-action="new">'+esc(b)+' ↗</button>':'<a class="btn secondary" href="#'+a+'">'+esc(b)+' ↗</a>')+'</section>').join('')+'</div><section class="card body-card note-card"><h2>Storage & installation</h2><p>EventProof saves metadata in your browser storage. Clearing storage or using another device does not synchronize your data. Export a report for your own records. No external analytics, login or API key is needed. Once the app shell is cached, the workbench can reopen offline. If your browser offers Install or Add to Home Screen, use it to install the PWA. Private browsing may not preserve records.</p><button class="btn secondary" data-action="install">Install / help</button></section>';
}
function render(){const r=route(),e=active();$('#crumb').textContent=routes.find(x=>x.id===r).crumb;$('#nav').innerHTML=routes.map((x,i)=>'<a class="nav-item" href="#'+x.id+'" aria-current="'+(x.id===r?'page':'false')+'">'+icon(x.icon)+'<span>'+x.title+'</span><span class="nav-n">0'+(i+1)+'</span></a>').join('');
 main.innerHTML=storageWarning()+({evidence:evidenceView,attendance:attendanceView,report:reportView,events:eventsView,overview:overviewView}[r])(e);
}
function openDialog(title,intro,content,form,ctx={}){
 prevFocus=document.activeElement;
 dlg.innerHTML='<div class="dialog-title"><div><div class="micro">EVENTPROOF / FIELD NOTES</div><h2 id="dialog-title">'+esc(title)+'</h2><p>'+esc(intro)+'</p></div><button type="button" class="icon-button" data-action="close" aria-label="Close dialog">×</button></div><form data-form="'+form+'" '+(ctx.id?'data-id="'+esc(ctx.id)+'"':'')+'>'+formError()+content+'<div class="form-actions"><button class="btn secondary" type="button" data-action="close">Cancel</button><button class="btn primary" type="submit">'+esc(ctx.label||'Save')+'</button></div></form>';
 dlg.showModal();
}
function detailsDialog(isNew){
 const e=isNew?{title:'',date:dateToday(),format:'In person',venue:'',purpose:''}:active();
 openDialog(isNew?'New event':'Edit event details',isNew?'Create an independent workspace. No existing event will be changed.':'Update the descriptive event metadata.',field('Event title','title',input('title',e.title,'required maxlength="100" type="text" placeholder="e.g. Beginner web workshop"'))+'<div class="field-grid">'+field('Event date','date',input('date',e.date,'required type="date"'))+field('Format','format',select('format',['In person','Online','Hybrid'].map(v=>[v,v]),e.format))+'</div>'+field('Venue or platform (optional)','venue',input('venue',e.venue,'maxlength="100" type="text" placeholder="e.g. Community lab"'))+field('Purpose (optional)','purpose',textarea('purpose',e.purpose,300,'What was this event for?')),isNew?'new':'details',{label:isNew?'Create workspace':'Save details'});
}
function evidenceDialog(id){
 const e=active(),c=CHECKLIST.find(x=>x.id===id),r=e.records.find(x=>x.id===id);
 if(!c||!r)return;
 const statusOptions=STATUS.map(s=>[s,s==='pending'?'Missing / pending':s==='recorded'?'Recorded':s==='withheld'?'Withheld':'Not applicable']);
 openDialog(c.title,c.hint,
 field('Status','status',select('status',statusOptions,r.status),'Recorded requires a source and capture time; withheld and missing details never enter reports.')+
 (id==='media'?field('Consent for this report','consent',select('consent',CONSENT.map(x=>[x,{unknown:'Unknown / not documented',granted:'Confirmed for this report',denied:'Denied'}[x]]),r.consent),'No photos or identifiable media are stored or uploaded. Unknown / denied cannot be recorded.'):'')+
 field('Source reference','source',input('source',r.source,'type="text" maxlength="160" placeholder="e.g. Session outline v1"'),'Keep this non-identifying. Do not paste links to private materials or names.')+
 field('Evidence captured (device local time)','capturedAt',input('capturedAt',r.capturedAt?localTime(r.capturedAt):localTime(''),'type="datetime-local"'))+
 field('Note or reason','note',textarea('note',r.note,600,'Context, short explanation or N/A reason'))+(id==='attendance'&&e.checkedIn===null?'<div class="notice">Add aggregate attendance first. You can save a pending item now.</div>':''),
 'record',{id,label:'Save evidence'});
}
function fileName(e,ext){return (e.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'event')+'-report.'+ext}
function download(text,ext,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=fileName(active(),ext);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);toast('Report downloaded. Review it before sharing.')}
function openMenu(v){$('#sidebar').classList.toggle('open',v);$('#menu').setAttribute('aria-expanded',String(v))}
function updateOnline(){const el=$('#online');el.classList.toggle('offline',!navigator.onLine);el.innerHTML='<i aria-hidden="true"></i> '+(navigator.onLine?'Local workspace':'Offline');}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-action]');if(!b)return;
 const a=b.dataset.action,e=active();
 if(a==='new')detailsDialog(true);
 else if(a==='edit')detailsDialog(false);
 else if(a==='record')evidenceDialog(b.dataset.id);
 else if(a==='close')dlg.close();
 else if(a==='open'){if(state.events.some(e=>e.id===b.dataset.id)){state={...state,activeId:b.dataset.id};persist();goto('evidence');}}
 else if(a==='export-md')download(markdownReport(e),'md','text/markdown;charset=utf-8');
 else if(a==='export-csv')download(csvReport(e),'csv','text/csv;charset=utf-8');
 else if(a==='print'){window.print();}
 else if(a==='install'){if(installPrompt){await installPrompt.prompt();installPrompt=null;$('#install').hidden=true;}else toast('Use your browser menu → Install app / Add to Home Screen, if supported.');}
});
document.addEventListener('submit',ev=>{
 const form=ev.target;if(!form.matches('[data-form]'))return;
 ev.preventDefault();
 const type=form.dataset.form, data=Object.fromEntries(new FormData(form)),e=active();
 const error=form.querySelector('#form-error');error.hidden=true;
 try{
  let message,saved;
  if(type==='new'){
    const next=newEvent(data);state={...state,events:[...state.events,next],activeId:next.id};saved=persist();message='New event saved. Existing events are unchanged.';dlg.close();goto('evidence');
  }else if(type==='details'){saved=replace(saveDetails(e,data));message='Event details saved.';dlg.close();}
  else if(type==='attendance'){saved=replace(saveAttendance(e,{...data,attendanceAt:iso(data.attendanceAt)}));message='Attendance saved. Review its evidence.';}
  else if(type==='record'){saved=replace(saveRecord(e,form.dataset.id,{...data,capturedAt:iso(data.capturedAt)}));message='Evidence updated.';dlg.close();}
  else if(type==='summary'){saved=replace(saveSummary(e,data.summary));message='Outcome summary saved.';}
  render();toast(saved?message:'Updated for this session. Browser storage is unavailable.');
 }catch(err){error.textContent=err.message;error.hidden=false;error.scrollIntoView({block:'nearest'});}
});
dlg.addEventListener('close',()=>{if(prevFocus?.isConnected)prevFocus.focus()});
$('#menu').addEventListener('click',()=>openMenu($('#menu').getAttribute('aria-expanded')!=='true'));
$('#sidebar').addEventListener('click',e=>{if(e.target.closest('a'))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open)openMenu(false)});
window.addEventListener('hashchange',()=>{openMenu(false);render();main.focus({preventScroll:true});window.scrollTo(0,0)});
window.addEventListener('online',updateOnline);window.addEventListener('offline',updateOnline);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install').hidden=false});
window.addEventListener('appinstalled',()=>{installPrompt=null;$('#install').hidden=true;toast('App installed.')});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
render();updateOnline();$('#splash').hidden=true;
