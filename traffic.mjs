import {readdirSync,readFileSync,existsSync} from 'node:fs';

const visits=new Map();
for (const file of existsSync('.private') ? readdirSync('.private').sort() : []) {
  if (!/^events-\d{4}-\d{2}-\d{2}\.jsonl$/.test(file)) continue;
  for (const line of readFileSync('.private/'+file,'utf8').trim().split('\n')) {
    if (!line) continue;
    const e=JSON.parse(line);
    if (e.utm_source==='qa' && e.utm_campaign==='check') continue;
    const key=[e.visitor,e.utm_source,e.utm_medium,e.utm_campaign,e.utm_term,e.utm_content].join('|');
    if (!visits.has(key)) visits.set(key,{
      browser:e.visitor.slice(0,8),source:e.utm_source||'untagged',medium:e.utm_medium||'',
      campaign:e.utm_campaign||'',term:e.utm_term||'',content:e.utm_content||'',
      last:e.at,views:0,submits:0,clicks:[]
    });
    const visit=visits.get(key);
    visit.last=e.at;
    if(e.action==='view') visit.views++;
    if(e.action==='submit') visit.submits++;
    if(e.action==='click') visit.clicks.push(e.target);
  }
}
if(visits.size) console.table([...visits.values()].map(v=>({...v,clicks:v.clicks.join(' → ')})));
else console.log('No opted-in visits recorded yet.');
