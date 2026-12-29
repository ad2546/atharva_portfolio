import {mode,handleBrief} from "./brief-server.mjs";
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';

const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.xml':'application/xml',
  '.json':'application/json','.txt':'text/plain; charset=utf-8'};
const files = new Map();
for (const file of readdirSync('dist', {recursive:true})) {
  const type = types[extname(file)];
  if (type) files.set('/' + file.replaceAll('\\','/'), {type, body:readFileSync('dist/'+file)});
}
const profile = JSON.parse(files.get('/profile.json').body);
const server = createServer((req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  const send = (status,body,type='text/plain') => {
    res.writeHead(status,{'Content-Type':type});
    res.end(req.method==='HEAD' ? undefined : body);
  };
  if (req.url === "/api/brief" && process.env.ENABLE_BRIEFS === "1") return handleBrief(req,res);
  if (!['GET','HEAD'].includes(req.method)) return send(405,'Method not allowed');
  let url;
  try { url = new URL(req.url, 'http://localhost'); }
  catch { return send(400,'Invalid URL'); }
  const path = url.pathname;
  if (path === '/health') return send(200,'ok');
  if (path === '/api/articles') {
    const query = (url.searchParams.get('q') || '').trim().toLowerCase();
    const results = profile.articles.filter(a => (a.title+' '+a.topic).toLowerCase().includes(query));
    return send(200,JSON.stringify(results),'application/json');
  }
  if (files.has(path + '/index.html')) {
    res.writeHead(308,{Location:path+'/'});
    return res.end();
  }
  const file = files.get(path.endsWith('/') ? path+'index.html' : path);
  if (!file) return send(404,'Page not found');
  if ((path === "/" || path === "/index.html") && process.env.ENABLE_BRIEFS === "1") {
    return send(200,file.body.toString().replace('<body id="top">','<body id="top" data-research="'+mode+'">'),file.type);
  }
  return send(200,file.body,file.type);
});
server.listen(Number(process.env.PORT || 3000),process.env.HOST || '0.0.0.0');
