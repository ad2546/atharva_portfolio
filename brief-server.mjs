import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';

const python = existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python3';
export const mode = ['website', process.env.BRAVE_SEARCH_API_KEY && 'search',
  process.env.DEEPSEEK_API_KEY && 'ai'].filter(Boolean).join('-');

let running = false;
export async function handleBrief(req,res) {
  const reply = (code,data) => {
    res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(data));
  };
  if (req.method !== 'POST') return reply(405,{error:'POST required.'});
  const origin = req.headers.origin;
  if (!['http://127.0.0.1:'+req.socket.localPort,'http://localhost:'+req.socket.localPort,
       process.env.BRIEF_ORIGIN].filter(Boolean).includes(origin) ||
       req.headers['content-type'] !== 'application/json') {
    return reply(403,{error:'Use the form on this site.'});
  }
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 4096) return reply(413,{error:'Please shorten your request.'});
      chunks.push(chunk);
    }
    if (running) return reply(429,{error:'A brief is in progress. Try again in a minute.'});
    running = true;
    const worker = execFile(python,['brief.py'],{timeout:85000,maxBuffer:65536},(error,stdout) => {
      running = false;
      if (!error) {
        try {
          const result = JSON.parse(stdout);
          return reply(result.status || 200,result);
        } catch {}
      }
      reply(503,{error:'Research is unavailable. Please try later.'});
    });
    worker.stdin.on('error',()=>{});
    worker.stdin.end(Buffer.concat(chunks));
  } catch {
    return reply(400,{error:'Could not read this request.'});
  }
}
