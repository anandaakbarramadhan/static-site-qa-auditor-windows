// Never open a path provided by a report. All names come from the checked snapshot.
import {createHash} from 'node:crypto';
const idKey=/^(?:id|uid|fileid|file_id|identifier|key|ref|fileRef|index|fileIndex|publicId|documentId)$/i;
const pathKey=/^(?:path|filePath|relativePath|relative|relPath|sourcePath|url|href|uri|displayPath)$/i;
const clean=v=>typeof v==='string'&&v.length>0&&v.trim()===v&&
  !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ufeff]/.test(v);
const safeName=v=>clean(v)&&v.length<=500&&!/[\\:]/.test(v)&&
  v.split('/').every(a=>a&&a!=='.'&&a!=='..');
const digest=v=>clean(v)&&/^(?:sha256:)?[0-9a-f]{64}$/i.test(v)?v.toLowerCase().replace(/^sha256:/,''):null;
function unique(m,k,v){m.set(k,m.has(k)?null:v)}
export function newIndex(){return {names:new Map(),byHash:new Map()}}
export function addFile(index,name,bytes){
  const raw=createHash('sha256').update(bytes).digest(), hex=raw.toString('hex');
  unique(index.names,name,hex);
  unique(index.byHash,hex,name);
  return raw;
}
export function inventory(files,index){
  const rows=new Map(), sums=new Map(), claimed=new Map(), out=new Map();
  for(const r of files){
    if(!r || typeof r!=='object'||Array.isArray(r))continue;
    const cols=Object.keys(r), keys=cols.filter(k=>idKey.test(k)), paths=cols.filter(k=>pathKey.test(k));
    const hashes=cols.filter(k=>/^sha256$/i.test(k));
    const sum=hashes.length===1?digest(r[hashes[0]]):null;
    if(sum)unique(sums,sum,r);
    for(const k of paths)if(clean(r[k])){
      const path=r[k].replaceAll('\\','/').replace(/^\.\//,'');
      unique(claimed,path,r);
    }
    for(const k of keys){
      if(!clean(r[k]))continue;
      const ok=keys.length===1&&paths.length===1&&hashes.length<=1;
      unique(rows,r[k],ok?{r,k,p:paths[0],sum,hasHash:hashes.length>0}:null);
    }
  }
  const used=new Map();
  for(const [id,item] of rows){
    if(!item)continue;
    const {r,k,p,sum}=item;
    let relative,via;
    if(clean(r[p])){
      relative=r[p].replaceAll('\\','/').replace(/^\.\//,'');
      if(claimed.get(relative)!==r)continue;
      if(item.hasHash&&(!sum||sum!==index.names.get(relative)))continue;
      via='PATH';
    }else{
      // Only the explicit null form in the confirmed id/path/sha256 schema.
      if(k.toLowerCase()!=='id'||p.toLowerCase()!=='path'||r[p]!==null||!sum||sums.get(sum)!==r)continue;
      relative=index.byHash.get(sum);
      if(!relative||claimed.has(relative)||index.names.get(relative)!==sum)continue;
      via='SHA256';
    }
    if(!safeName(relative)||!index.names.get(relative))continue;
    unique(used,relative,id);
    out.set(id,{relative,via});
  }
  for(const [id,hit] of out)if(used.get(hit.relative)!==id)out.delete(id);
  return out;
}
export function locationOf(f,ids){
  const hit=clean(f.file)?ids.get(f.file):null;
  const pos=['number','string'].includes(typeof f.line)&&/^[1-9]\d{0,8}$/.test(String(f.line))?'    |    baris '+f.line:'';
  return {via:hit?.via||null,display:(hit?.relative||'Lokasi belum dapat dicocokkan')+pos};
}
