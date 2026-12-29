import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {createInterface} from 'node:readline';

const python = existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python3';
const mode = ['website', process.env.BRAVE_SEARCH_API_KEY && 'search',
  process.env.DEEPSEEK_API_KEY && 'ai'].filter(Boolean).join('-');
const lifetime = 2 * 60 * 60 * 1000;
const sessions = new Map();
let running = false;

function session(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const now = Date.now();
  for (const [id, entry] of sessions) if (entry.expires <= now) sessions.delete(id);
  let id = req.headers.cookie?.match(/(?:^|;\s*)briefSid=([a-f0-9-]{36})(?:;|$)/)?.[1];
  if (!sessions.has(id)) {
    if (sessions.size >= 256) sessions.delete(sessions.keys().next().value);
    id = randomUUID();
    sessions.set(id,{state:{phase:'idle'}});
    const secure = process.env.BRIEF_ORIGIN?.startsWith('https:') ? '; Secure' : '';
    res.setHeader('Set-Cookie','briefSid='+id+'; HttpOnly; SameSite=Strict; Path=/'+secure);
  }
  const entry = sessions.get(id);
  entry.expires = now + lifetime;
  return entry;
}

export function renderSession(req,res,html) {
  const {state} = session(req,res);
  const json = JSON.stringify(state).replaceAll('<','\\u003c');
  const tag = '<body class="brief-site" data-research="'+mode+'"><script id="brief-state" type="application/json">'+json+'</script>';
  return html.replace('<body class="brief-site">',()=>tag);
}

function start(entry, body) {
  const worker = spawn(python,['brief.py'],{timeout:115000,stdio:['pipe','pipe','ignore']});
  running = true;
  entry.state = {phase:'running',stage:'Starting research'};
  let result;
  worker.stdin.on('error',()=>{});
  worker.stdin.end(body);
  worker.on('error',()=>{ result = null; });
  createInterface({input:worker.stdout}).on('line',line=>{
    try {
      const message = JSON.parse(line);
      if (message.stage) entry.state.stage = message.stage;
      else result = message;
    } catch { result = null; }
  });
  worker.on('close',code=>{
    running = false;
    entry.state = code===0 && result?.domain ? {phase:'ready',result} :
      {phase:'failed',error:result?.error || 'Research stopped. Please try again later.'};
  });
}

export async function handleBrief(req,res) {
  const reply = (code,data) => {
    res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'private, no-store'});
    res.end(JSON.stringify(data));
  };
  if (req.method === 'GET') return reply(200,session(req,res).state);
  if (!['POST','DELETE'].includes(req.method)) return reply(405,{error:'Unsupported method.'});
  const origin = req.headers.origin;
  if (!['http://127.0.0.1:'+req.socket.localPort,'http://localhost:'+req.socket.localPort,
       process.env.BRIEF_ORIGIN].filter(Boolean).includes(origin) ||
       req.headers['content-type'] !== 'application/json') {
    return reply(403,{error:'Use the form on this site.'});
  }
  const entry = session(req,res);
  if (req.method === 'DELETE') {
    if (entry.state.phase==='running') return reply(409,{error:'Research still running.'});
    entry.state={phase:'idle'};
    return reply(200,entry.state);
  }
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 4096) return reply(413,{error:'Please shorten your request.'});
      chunks.push(chunk);
    }
    if (entry.state.phase==='running') return reply(202,entry.state);
    if (running) return reply(429,{error:'Another brief is in progress. Please try again shortly.'});
    start(entry,Buffer.concat(chunks));
    reply(202,entry.state);
  } catch {
    reply(400,{error:'Could not read this request.'});
  }
}
