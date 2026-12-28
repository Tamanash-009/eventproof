export const VERSION = 1;
export const CHECKLIST = [
  { id:'agenda', title:'Agenda & session material', category:'DELIVERY', hint:'Record the agenda, slides or exercise that was actually delivered.' },
  { id:'attendance', title:'Aggregate attendance', category:'PARTICIPATION', hint:'Record the method and aggregate count, never names or contact information.' },
  { id:'outcomes', title:'Learning & outcomes', category:'IMPACT', hint:'Describe what was achieved, with a non-identifying source reference.' },
  { id:'media', title:'Photo & media consent', category:'MEDIA', hint:'Only include a non-identifying reference if consent covers this report. No media is uploaded.' },
  { id:'followup', title:'Follow-up & next steps', category:'FOLLOW-UP', hint:'Record the agreed follow-up or the next action, without naming individuals.' }
];
export const STATUS = ['pending','recorded','withheld','not-applicable'];
export const CONSENT = ['unknown','granted','denied'];
const max = (x,n=600) => typeof x === 'string' ? x.slice(0,n).trim() : '';
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10) === s;
const validTime = s => typeof s === 'string' && !isNaN(Date.parse(s));
const validCount = x => x === '' || x === null ? null : typeof x === 'number' && Number.isInteger(x) && x >= 0 && x<=100000 ? x : null;
const countOrNull = x => x === '' || x === null || x === undefined ? null : validCount(Number(x));
const emptyRecord = id => ({id,status:'pending',source:'',note:'',capturedAt:'',updatedAt:'',consent:'unknown'});
export function dateToday(){const d=new Date();const z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;}
export function newEvent(input={}, now = new Date().toISOString(), id = globalThis.crypto.randomUUID()) {
  const title=max(input.title,100), date=max(input.date,10);
  if (!title) throw Error('Enter an event title.');
  if (!validDate(date)) throw Error('Enter a valid event date.');
  return {id, title,date,format:['In person','Online','Hybrid'].includes(input.format)?input.format:'In person',venue:max(input.venue,100),purpose:max(input.purpose,300),rsvps:null,checkedIn:null,attendanceMethod:'',attendanceAt:'',summary:'',createdAt:now,updatedAt:now,demo:false,records:CHECKLIST.map(x=>emptyRecord(x.id))};
}
function normalizeRecord(raw, id) {
  const r={...emptyRecord(id),...raw,id};
  let status=STATUS.includes(r.status)?r.status:'pending';
  let consent=CONSENT.includes(r.consent)?r.consent:'unknown';
  const source=max(r.source,160), note=max(r.note), capturedAt=validTime(r.capturedAt)?r.capturedAt:'', updatedAt=validTime(r.updatedAt)?r.updatedAt:'';
  if (status==='recorded' && (!source || !capturedAt || (id==='media' && consent!=='granted'))) status='pending';
  if (status==='not-applicable' && !note) status='pending';
  return {id,status,source,note,capturedAt,updatedAt,consent};
}
export function loadState(raw) {
  if (!raw) return null;
  try {
    const data=JSON.parse(raw);
    if(data.version!==VERSION || !Array.isArray(data.events) || !data.events.length) return null;
    const seen=new Set();
    const events=data.events.map((e)=>{
      if(!e || typeof e.id!=='string'||seen.has(e.id)) throw Error('Invalid event');
      seen.add(e.id);
      let next = newEvent(e,validTime(e.createdAt)?e.createdAt:new Date().toISOString(),max(e.id,128));
      Object.assign(next,{rsvps:validCount(e.rsvps),checkedIn:validCount(e.checkedIn),attendanceMethod:max(e.attendanceMethod,160),attendanceAt:validTime(e.attendanceAt)?e.attendanceAt:'',summary:max(e.summary,800),demo:e.demo===true,updatedAt:validTime(e.updatedAt)?e.updatedAt:next.createdAt});
      next.records=CHECKLIST.map(c=>normalizeRecord(Array.isArray(e.records)?e.records.find(r=>r?.id===c.id):null,c.id));
      return next;
    });
    return {version:VERSION,events,activeId:events.some(e=>e.id===data.activeId)?data.activeId:events[0].id};
  } catch { return null; }
}
export function demoState(){
 const e=newEvent({title:'Community Code Clinic',date:'2026-12-12',format:'In person',venue:'Community lab, Room 2',purpose:'Help beginners ship their first accessible webpage.'},'2026-12-12T10:30:00+05:30','demo-code-clinic');
 e.demo=true;e.rsvps=42;e.checkedIn=31;e.attendanceMethod='Manual door tally';e.attendanceAt='2026-12-12T11:50:00+05:30';e.summary='Participants practiced keyboard navigation, created semantic headings and reviewed their markup in pairs. Next session: accessibility testing.';
 e.records=[{...emptyRecord('agenda'),status:'recorded',source:'Session outline v1 (local reference)',note:'HTML structure, navigation and a short practice exercise.',capturedAt:'2026-12-12T10:45:00+05:30',updatedAt:'2026-12-12T12:30:00+05:30'},{...emptyRecord('attendance'),status:'recorded',source:'Aggregate tally at room exit',note:'Counted people; no attendee list retained.',capturedAt:'2026-12-12T11:50:00+05:30',updatedAt:'2026-12-12T12:32:00+05:30'},{...emptyRecord('outcomes'),status:'recorded',source:'Facilitator notes, end of session',note:'Beginner pairs completed a simple semantic page.',capturedAt:'2026-12-12T12:15:00+05:30',updatedAt:'2026-12-12T12:35:00+05:30'},{...emptyRecord('media'),status:'withheld',source:'Consent has not been confirmed',note:'No identifiable images will be shared.',consent:'unknown',updatedAt:'2026-12-12T12:40:00+05:30'},emptyRecord('followup')];
 return {version:VERSION,events:[e],activeId:e.id}
}
export function saveDetails(e,input,now=new Date().toISOString()){
 const details=newEvent(input, e.createdAt, e.id);
 return {...e,title:details.title,date:details.date,format:details.format,venue:details.venue,purpose:details.purpose,updatedAt:now};
}
export function saveAttendance(e,input,now=new Date().toISOString()){
 let rsvps=countOrNull(input.rsvps), checkedIn=countOrNull(input.checkedIn);
 if(input.rsvps!=='' && input.rsvps!==null && rsvps===null || input.checkedIn!=='' && input.checkedIn!==null && checkedIn===null) throw Error('Counts must be whole numbers from 0 to 100,000.');
 const attendanceMethod=max(input.attendanceMethod,160),attendanceAt=max(input.attendanceAt,60);
 if(checkedIn!==null && !attendanceMethod) throw Error('Add the method used to count attendance.');
 if(checkedIn!==null && !validTime(attendanceAt)) throw Error('Add when attendance was counted.');
 let records=e.records;
 if(checkedIn===null || checkedIn!==e.checkedIn || attendanceMethod!==e.attendanceMethod || Date.parse(attendanceAt)!==Date.parse(e.attendanceAt)) {
  records=records.map(r=>r.id==='attendance'&&r.status==='recorded'?{...r,status:'pending',updatedAt:now}:r);
 }
 return {...e,rsvps,checkedIn,attendanceMethod:checkedIn===null?'':attendanceMethod,attendanceAt:checkedIn===null?'':attendanceAt,records,updatedAt:now};
}
export function saveRecord(e,id,input,now=new Date().toISOString()){
 if(!CHECKLIST.some(c=>c.id===id)) throw Error('Unknown evidence type.');
 const status=STATUS.includes(input.status)?input.status:'pending';
 const source=max(input.source,160),note=max(input.note),capturedAt=max(input.capturedAt,60),consent=CONSENT.includes(input.consent)?input.consent:'unknown';
 if(status==='recorded'){
  if(!source || !validTime(capturedAt)) throw Error('Recorded evidence requires a source reference and capture time.');
  if(id==='attendance' && (e.checkedIn===null||!e.attendanceMethod||!validTime(e.attendanceAt))) throw Error('First record the aggregate checked-in count, its method and time.');
  if(id==='media' && consent!=='granted') throw Error('Media can be recorded only after consent for this report is confirmed. Use Withheld instead.');
 }
 if(status==='not-applicable'&&!note) throw Error('Explain why this evidence is not applicable.');
 if(status==='withheld' && id==='media' && consent==='granted') throw Error('Choose Unknown or Denied for withheld media.');
 const r={id,status,source,note,capturedAt:validTime(capturedAt)?capturedAt:'',updatedAt:now,consent:id==='media'?consent:'unknown'};
 return {...e,records:e.records.map(old=>old.id===id?r:old),updatedAt:now};
}
export function saveSummary(e,summary,now=new Date().toISOString()){return {...e,summary:max(summary,800),updatedAt:now};}
export function getEffectiveRecord(e,r){
 if(r.id==='media'&&r.status==='recorded'&&r.consent!=='granted')return {...r,status:'withheld'};
 if(r.id==='attendance'&&r.status==='recorded'&&(e.checkedIn===null||!e.attendanceMethod||!validTime(e.attendanceAt)))return {...r,status:'pending'};
 return r;
}
export function metrics(e){
 const records=e.records.map(r=>getEffectiveRecord(e,r));
 const recorded=records.filter(r=>r.status==='recorded').length,withheld=records.filter(r=>r.status==='withheld').length,skipped=records.filter(r=>r.status==='not-applicable').length,pending=records.filter(r=>r.status==='pending').length;
 return {recorded,withheld,skipped,pending,total:records.length,reviewed:recorded+withheld+skipped,rate:e.rsvps>0&&e.checkedIn!==null?Math.round(e.checkedIn/e.rsvps*100):null,walkins:e.rsvps!==null&&e.checkedIn!==null&&e.checkedIn>e.rsvps};
}
function md(s){return String(s??'').replace(/[\\`*_{}\[\]<>#|!]/g,'\\$&').replace(/\r?\n/g,' ');}
const names = {'pending':'Missing / not yet recorded','recorded':'Recorded (organizer-entered)','withheld':'Withheld from report','not-applicable':'Not applicable'};
export function reportRows(e){
 return CHECKLIST.map(c=>{
  const r=getEffectiveRecord(e,e.records.find(r=>r.id===c.id)||emptyRecord(c.id));
  // Withheld/pending references and private notes never enter exports. A justified N/A may state its reason.
  return {type:c.title,status:names[r.status],source:r.status==='recorded'?r.source:'',capturedAt:r.status==='recorded'?r.capturedAt:'',updatedAt:r.updatedAt||'',note:r.status==='recorded'||r.status==='not-applicable'?r.note:'',consent:r.id==='media'?(r.status==='recorded'?'Confirmed for report':'Not included'):''};
 });
}
export function markdownReport(e,now=new Date().toISOString()){
 const m=metrics(e), count=n=>n===null?'Not recorded':String(n);
 return [
 '# EventProof · Event report','',e.demo?'**SYNTHETIC DEMO — not a real event.**':'**Organizer-entered records — not independently verified.**','',
 '## '+md(e.title),'',`- Date: ${e.date}`,`- Format: ${md(e.format)}`,`- Venue: ${md(e.venue||'Not recorded')}`,`- Purpose: ${md(e.purpose||'Not recorded')}`,`- Exported: ${now}`,'',
 '## Attendance (aggregate only)','',`- RSVPs: ${count(e.rsvps)}`,`- Checked in: ${count(e.checkedIn)}`,`- Counting method: ${md(e.attendanceMethod||'Not recorded')}`,`- Count captured: ${e.attendanceAt||'Not recorded'}`,`- Check-ins / RSVPs: ${m.rate===null?'Unavailable':m.rate+'%'}`,...(m.walkins?['- Check-ins exceed RSVPs; verify possible walk-ins or duplicate counts.']:[]),'',
 '## Evidence ledger','',`${m.recorded} recorded · ${m.withheld} withheld · ${m.skipped} not applicable · ${m.pending} missing.`,'',
 ...reportRows(e).flatMap(r=>['### '+r.type,`Status: ${r.status}`,...(r.source?['Source: '+md(r.source)]:[]),...(r.capturedAt?['Captured: '+r.capturedAt]:[]),...(r.updatedAt?['Updated: '+r.updatedAt]:[]),...(r.consent?['Consent: '+r.consent]:[]),...(r.note?['Note: '+md(r.note)]:[]),'']),
 '## Outcomes and next steps','',md(e.summary||'No outcomes summary recorded.'),'','---','Export excludes pending and withheld evidence details. No attendee records, photos or attachments are stored. Review this report before sharing. EventProof records organizer-entered claims; it does not certify the event.'
 ].join('\n');
}
export function csvCell(value){
 let s=String(value??'');
 if(/^[\s]*[=+\-@\t\r\n]/.test(s)) s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function csvReport(e){ const m=metrics(e);const head=['Event','Date','Evidence type','Status','Source reference','Captured at','Updated at','Note','Consent','RSVPs','Checked in','Attendance method','Count captured','Check-ins/RSVPs %','Demo'];return [head,...reportRows(e).map(r=>[e.title,e.date,r.type,r.status,r.source,r.capturedAt,r.updatedAt,r.note,r.consent,e.rsvps??'',e.checkedIn??'',e.attendanceMethod,e.attendanceAt,m.rate??'',e.demo?'YES':'NO'])].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';}
