import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
const events=new Set(['email','outbound','free-brief','internal','markdown','view-mode']);
const folder='.private';
export const enabled=process.env.LOCAL_COUNTS==='1';
export function count(name) {
  if(!enabled)return;
  try {
    const day=new Date().toISOString().slice(0,10);
    mkdirSync(folder,{recursive:true,mode:0o700});
    const path=folder+'/traffic-'+day+'.json';
    let counts={};
    try {counts=JSON.parse(readFileSync(path,'utf8'));} catch(error) {if(error.code!=='ENOENT')throw error;}
    counts[name]=(counts[name]||0)+1;
    writeFileSync(path,JSON.stringify(counts,null,2),{mode:0o600});
  } catch {console.warn('Local count unavailable');}
}
export function track(path) {
  const name=path.slice('/events/'.length);
  if(events.has(name))count('click '+name);
}
