import {appendFileSync, mkdirSync} from 'node:fs';

export const enabled = process.env.LOCAL_COUNTS === '1';
const fields = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'];
const safe = value => typeof value === 'string' && /^[a-z0-9_ .:/#~-]{1,96}$/i.test(value) ? value : '';

export async function track(req,res) {
  const finish = code => {res.writeHead(code);res.end();};
  const cookies = req.headers.cookie || '';
  const visitor = cookies.match(/(?:^|;\s*)portfolioId=([a-f0-9-]{36})(?:;|$)/)?.[1];
  if (!enabled || req.headers['sec-fetch-site'] !== 'same-origin' || !visitor ||
      !/(?:^|;\s*)portfolioChoice=yes(?:;|$)/.test(cookies)) return finish(403);
  try {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 2048) return finish(413);
    }
    const {action,page,target,campaign} = JSON.parse(body);
    if (!['view','click','submit'].includes(action) || !safe(page) || !safe(target)) return finish(400);
    const at = new Date().toISOString();
    const row = {at,visitor,action,page,target};
    for (const key of fields) if (safe(campaign?.[key])) row[key]=campaign[key];
    mkdirSync('.private',{recursive:true,mode:0o700});
    appendFileSync('.private/events-'+at.slice(0,10)+'.jsonl',JSON.stringify(row)+'\n',{mode:0o600});
    finish(204);
  } catch { finish(400); }
}
