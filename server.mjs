import {enabled,track} from './counts.mjs';
import {renderSession,handleBrief} from "./brief-server.mjs";
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';

const types = {'.mp3':'audio/mpeg','.ttf':'font/ttf','.webm':'video/webm','.mp4':'video/mp4','.pdf':'application/pdf','.md':'text/markdown; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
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
  if (req.url === "/api/brief" && process.env.ENABLE_BRIEFS === "1" && files.has("/competitor-brief/index.html")) return handleBrief(req,res);
  if (req.method === "POST" && req.url === "/events") return track(req,res);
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
    res.writeHead(308,{Location:path+'/'+url.search});
    return res.end();
  }
  const accept = req.headers.accept || '';
  const markdown = path.endsWith('/') && accept.startsWith('text/markdown');
  const resource = path.endsWith('/') ? path+(markdown?'index.md':'index.html') : path;
  const file = files.get(resource);
  if (path.endsWith('/')) res.setHeader('Vary','Accept');
  if (!file) return send(404,'Page not found');
  if (file.type.startsWith('audio/') || file.type.startsWith('video/')) {
    const length=file.body.length;
    res.setHeader('Accept-Ranges','bytes');
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
    if(range){
      const start=Number(range[1]);
      const end=range[2]?Math.min(Number(range[2]),length-1):length-1;
      if(start>end){
        res.setHeader('Content-Range','bytes */'+length);
        return send(416,'');
      }
      res.setHeader('Content-Range',`bytes ${start}-${end}/${length}`);
      res.setHeader('Content-Length',end-start+1);
      return send(206,file.body.subarray(start,end+1),file.type);
    }
    res.setHeader('Content-Length',length);
  }
  if (resource.endsWith('.md')) res.setHeader('X-Robots-Tag','noindex');
  if (resource.endsWith('.html')) {
    let html=file.body.toString();
    if(resource==='/competitor-brief/index.html' && process.env.ENABLE_BRIEFS==='1'){
      html=renderSession(req,res,html);
    }
    if(enabled) html=html.replace('<body','<body data-count');
    return send(200,html,file.type);
  }
  return send(200,file.body,file.type);
});
server.listen(Number(process.env.PORT || 3000),process.env.HOST || '0.0.0.0');
