const PIN = '1234'; // CHANGE THIS to your friend's secret PIN
const SS = SpreadsheetApp.getActive();
const TZ = Session.getScriptTimeZone();
const HEAD = {
  exercises: ['id','name','muscle','equipment','difficulty','media'],
  log: ['date','exercise','sets','reps','weight','notes'],
  routines: ['name','exercises'],
  body: ['date','weight'],
  photos: ['date','fileId','label']
};
function sheet(n){
  let s = SS.getSheetByName(n);
  if(!s){ s = SS.insertSheet(n); s.appendRow(HEAD[n]); }
  return s;
}
function rows(n){
  const v = sheet(n).getDataRange().getValues(); const h = v.shift();
  return v.map((r,i)=>{ const o={_row:i+2};
    h.forEach((k,j)=> o[k] = r[j] instanceof Date ? Utilities.formatDate(r[j],TZ,'yyyy-MM-dd') : r[j]);
    return o; });
}
function out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e){
  const a = e.parameter.a;
  if(a==='all') return out({exercises:rows('exercises'),log:rows('log'),routines:rows('routines'),body:rows('body')});
  if(a==='photos'){
    if(e.parameter.pin!==PIN) return out({error:'pin'});
    return out({photos: rows('photos').map(p=>({...p, data:'data:image/jpeg;base64,'+Utilities.base64Encode(DriveApp.getFileById(p.fileId).getBlob().getBytes())}))});
  }
  return out({error:'bad request'});
}

function doPost(e){
  const d = JSON.parse(e.postData.contents);
  if(d.pin!==PIN) return out({error:'pin'});
  const t = d.tab;
  if(d.op==='add'){
    if(t==='photos'){
      const f = DriveApp.createFile(Utilities.newBlob(Utilities.base64Decode(d.data),'image/jpeg','gym-'+Date.now()+'.jpg'));
      sheet('photos').appendRow([d.row.date, f.getId(), d.row.label]);
    } else sheet(t).appendRow(HEAD[t].map(k => d.row[k] ?? ''));
  }
  if(d.op==='del') sheet(t).deleteRow(d.row);
  return out({ok:1});
}
