// Read-only input snapshot and report reader. No imports from the audited site.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {newIndex,addFile,inventory,locationOf} from './lokasi.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [mode,site,stamp,exitText]=process.argv.slice(2);
const rec=x=>x!=null && typeof x==='object' && !Array.isArray(x);
const text=x=>typeof x==='string' && x.trim().length>0;
const has=(o,k)=>Object.hasOwn(o,k);
// Match one entire status token. Do not rewrite the saved JSON or other fields.
const isComplete=v=>typeof v==='string' && v.length===8 && /^complete$/i.test(v);
function check(value,kind) { if (!value) throw Object.assign(new Error(kind),{kind}); }
function line(s,n=500) {
  return String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n);
}
function snapshot(){
  const rootDir=path.join(root,'masukan',site), snap=newIndex(), names=snap.names, hash=createHash('sha256');
  let bytes=0, entries=0;
  function walk(name,relative,depth){
    check(depth<=64 && ++entries<=20000,'SKALA');
    const st=fs.lstatSync(name,{bigint:true});
    check(!st.isSymbolicLink() && path.relative(name,fs.realpathSync.native(name))==='','TAUTAN');
    hash.update(JSON.stringify([relative,st.dev+'',st.ino+'',st.size+'',st.mtimeNs+'',st.ctimeNs+'']));
    if(st.isDirectory()){
      for(const leaf of fs.readdirSync(name).sort()){
        check(!/[\x00-\x1f\\/:*?"<>|]|[. ]$/.test(leaf),'NAMA');
        check(!/^(?:\.git|\.svn|\.hg|\.env(?:\..*)?|node_modules|\.ssh|\.aws|\.npmrc|\.htpasswd|\.DS_Store)$/i.test(leaf) &&
              !/\.(?:pem|pfx|p12|key|sql|sqlite|db|bak|zip|7z|rar|docx?|xlsx?|pptx?|pdf|exe|bat|ps1|cmd)$/i.test(leaf),'PERIKSA_BAHAN');
        walk(path.join(name,leaf),relative?relative+'/'+leaf:leaf,depth+1);
      }
    } else {
      check(st.isFile() && st.nlink===1n,'JENIS_BERKAS');
      bytes+=Number(st.size);
      check(st.size<=67108864n && bytes<=536870912,'SKALA');
      const data=fs.readFileSync(name);
      check(BigInt(data.length)===st.size,'BERUBAH');
      hash.update(addFile(snap,relative,data));
    }
  }
  walk(rootDir,'',0);
  check(names.size>0,'KOSONG');
  check([...names.keys()].some(v=>/\.html?$/i.test(v)),'TANPA_HTML');
  return {...snap,digest:hash.digest('hex')};
}
// Keep the structured report authoritative. Require corroboration from the CLI
// summary and reject actual exceptions, even after a valid zero counter.
function checkText(err,rc,list) {
  check(text(err),'STDERR_KOSONG');
  check(!/\b(?:ERR_ACCESS_DENIED|EACCES|EPERM)\b/i.test(err),'AKSES_DITOLAK');
  const rows=err.split(/\r\n?|\n/).map(s=>s.trim()).filter(Boolean);
  const heads=[];
  const reportedErrors=list.filter(f=>rec(f) && /^(?:error|galat)$/i.test(f.severity)).length;
  const labels=/^(errors?|galat|failures?|gagal|fatal|warnings?|peringatan|info|informasi|notes?|catatan|high|medium|low|critical|kritis|tinggi|sedang|rendah|temuan|findings?|files?|berkas|total)\s*[:=]?\s*(0|[1-9]\d{0,8}|nihil|none|null|false|tidak ada)$/i;
  for(const s of rows) {
    check(!/^(?:[a-zA-Z]*Error|Exception)\s*(?:\[|:|$)/i.test(s) || /^Error\s*[:=]/i.test(s),'EKSEPSI');
    check(!/^(?:at\s+\S+.*:\d+:\d+|(?:uncaught|unhandled)\b|ERR_[A-Z_]+\b)/i.test(s),'EKSEPSI');
    check(!/^(?:status|state)\s*[:=]\s*(?:incomplete|partial|aborted|failed|error|fatal|invalid|gagal)\b/i.test(s),'STATUS_TEKS');
    if (/^(?:errors?|galat|fatal|gagal|failures?|warnings?|peringatan)\s*[:=]/i.test(s)) {
      // Only an entire counter row can be treated as a count, never a prefix.
      const fields=s.replace(/\.$/,'').split(/\s*(?:[|,;\/\u00b7\u2022\u2502]|\u2013|\u2014)\s*|\s+(?=[a-z]+\s*[:=])/i);
      const seen=new Set();
      for(const part of fields) {
        const hit=labels.exec(part);
        check(hit,'EKSEPSI');
        const name=hit[1].toLowerCase(),count=Number(hit[2])||0;
        check(!seen.has(name),'HITUNGAN_TEKS');
        seen.add(name);
        if(/^(gagal|failures?|fatal)$/.test(name))check(count===0,'HITUNGAN_TEKS');
        if(/^(errors?|galat)$/.test(name) && count!==0)
          check(site==='situs' && rc===1 && count===reportedErrors,'HITUNGAN_TEKS');
        if(/^(temuan|findings?)$/.test(name))check(count===list.length,'HITUNGAN_TEKS');
        if(!list.length && /^(warnings?|peringatan|high|medium|low|critical|kritis|tinggi|sedang|rendah)$/.test(name))check(count===0,'HITUNGAN_TEKS');
      }
    }
    if(/\bCOMPLETE\b/i.test(s))heads.push(s);
  }
  check(heads.length,'TEKS_TANPA_COMPLETE');
  const head=heads[0];
  check(heads.length===1 && head.match(/\bCOMPLETE\b/ig).length===1 &&
        !/\b(?:no|not|belum|tidak|bukan|non|failed|incomplete|partial|aborted|gagal|stop)\b/i.test(head),'STATUS_TEKS');
  const codes=[...head.matchAll(/\b(?:kode(?:[ _-]?(?:proses|keluar))?|exit(?:[ _-]?code)?|code|rc|keluar)\b[\s:=(#\[\x22\x27\x60]*([+-]?\d+)\b(?![.,]\d)/ig)];
  check(codes.length===1 && codes[0][1]===String(rc),'KODE_TEKS');
}
function describe(raw,err,snap){
  check(exitText==='0'||exitText==='1','KODE_PROSES');
  let parsed;
  try{parsed=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{check(false,'JSON')}
  check(rec(parsed),'JSON');
  const wrapped=rec(parsed.report) && has(parsed.report,'result');
  check(!(wrapped && has(parsed,'result')),'BUNGKUS');
  const r=wrapped?parsed.report:parsed;
  const data=r.result, rc=Number(exitText);
  check(has(r,'status'),'STATUS_ABSEN');
  check(typeof r.status==='string','STATUS_TIPE');
  check(isComplete(r.status),'STATUS_JSON');
  check(has(r,'exitCode'),'KODE_ABSEN');
  check(r.exitCode===rc,'KODE_JSON');
  check(rec(data),'RESULT_OBJEK');
  for (const o of new Set([parsed,r,data])) {
    for(const k of ['exitCode','exit_code'])if(has(o,k))check(o[k]===rc,'KODE_JSON');
    if(o!==r && has(o,'status'))check(isComplete(o.status),o===data?'STATUS_RESULT':'STATUS_LUAR');
    if(o!==data && has(o,'state'))check(isComplete(o.state),'STATE_JSON');
    check(o.complete!==false,'FLAG_COMPLETE');
    check(!o.failed && !o.fatal && !o.aborted,'FLAG_GAGAL');
    for(const v of [o.error,o.errors])check(!v || (Array.isArray(v)&&!v.length) || (rec(v)&&!Object.keys(v).length),'GALAT');
  }
  const list=data.findings;
  check(Array.isArray(list),'DAFTAR_TEMUAN');
  check(Array.isArray(data.files),'DAFTAR_BERKAS');
  if(site==='contoh')check(data.files.length===1 && rec(data.files[0]),'DAFTAR_CONTOH');
  for(const o of new Set([parsed,r,data])){
    if(!list.length)for(const v of [o.errorCount,o.fatalCount,o.summary?.errorCount,o.summary?.fatalCount,o.summary?.errors])
      if(typeof v==='number')check(v===0,'GALAT_JSON');
    for(const v of [o.findingCount,o.totalFindings,o.summary?.findingCount,o.summary?.totalFindings,o.summary?.findings])
      if(typeof v==='number')check(v===list.length,'JUMLAH');
  }
  check(list.length>0 || rc===0,'KODE_TANPA_TEMUAN');
  checkText(err,rc,list);
  const ids=inventory(data.files,snap);
  const summary=['STATIC SITE QA AUDITOR    /    v0.1.0    /    LOKAL 058','',
      (site==='contoh'?'Contoh bawaan':'Salinan situs')+'    |    '+snap.names.size+' berkas masukan',
      'Audit selesai    |    '+list.length+' temuan    |    Kode keluar '+rc,''];
  let resolved=0,byContent=0;
  for(const [index,f] of list.entries()){
    check(rec(f) && text(f.code) && text(f.severity) && text(f.message),'ITEM');
    const loc=locationOf(f,ids);
    if(loc.via)resolved++;
    if(loc.via==='SHA256')byContent++;
    if(index>=500) continue;
    summary.push((index+1)+'.  '+line(f.severity,40)+'    '+line(f.code,90),
      '    '+loc.display,'    '+line(f.message,1000),'');
  }
  if(!list.length)summary.push('Tidak ada temuan pada pemeriksaan statis ini.','');
  if(list.length>500)summary.push('500 temuan pertama ditampilkan. Laporan JSON memuat daftar lengkap.','');
  if(byContent)summary.push(byContent+' temuan dipetakan lewat kecocokan isi berkas (SHA-256).',
    'Nama relatif berasal dari salinan lokal saat audit. Jaga kerahasiaan laporan.','');
  if(resolved<list.length)summary.push('Lokasi cocok untuk '+resolved+' dari '+list.length+' temuan.',
    'Lokasi perlu ID unik dan jalur masukan yang cocok atau isi berkas yang cocok secara unik.','');
  summary.push('Laporan lokal. Periksa data pribadi sebelum membagikan hasil.',
    'Pemeriksaan statis tidak menguji klik, formulir atau koneksi situs.');
  return {findingsTotal:list.length,files:snap.names.size,matched:resolved,byContent,rc,body:summary.join('\r\n')+'\r\n'};
}
try{
  const perm=process.permission;
  check(perm && !['child','fs.read','fs.write','net','worker','addon'].some(k=>perm.has(k)) &&
        !perm.has('fs.read',path.dirname(root)) && perm.has('fs.read',root),'IZIN');
  check(['contoh','situs'].includes(site)&&path.relative(process.cwd(),root)==='','FOLDER');
  const snap=snapshot();
  if(mode==='awal' && process.argv.length===4)process.stdout.write(snap.digest);
  else {
    check(mode==='akhir' && process.argv.length===6 && stamp===snap.digest,'BERUBAH');
    const packet=fs.readFileSync(0,'utf8'),cut=packet.indexOf('\0');
    check(cut>=0 && cut===packet.lastIndexOf('\0'),'PAKET');
    const raw=packet.slice(0,cut), err=packet.slice(cut+1);
    check(text(raw),'STDOUT_KOSONG');
    const summary=describe(raw,err,snap);
    process.stdout.write(JSON.stringify(summary));
  }
}catch(e){
  // A failed check may return only these fixed labels, never site contents.
  process.stderr.write(e.kind||'BACA_LOKAL');
  process.exitCode=2;
}
