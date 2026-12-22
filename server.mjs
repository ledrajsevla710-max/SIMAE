import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const files = new Map([['/','index.html'],['/index.html','index.html'],['/app.js','app.js'],['/admin.js','admin.js'],['/model.js','model.js'],['/style.css','style.css'],['/logo.svg','logo.svg'],['/scanner.js','scanner.js'],['/omr.js','omr.js'],['/sw.js','sw.js'],['/manifest.webmanifest','manifest.webmanifest'],['/icon-192.png','icon-192.png'],['/icon-512.png','icon-512.png'],['/icon-maskable.png','icon-maskable.png']]);
const types = { html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8', svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json' };
const port = Number(process.env.PORT || 8080);
createServer(async (req,res) => {
  const file = files.get(new URL(req.url,'http://localhost').pathname);
  if (!file || !['GET','HEAD'].includes(req.method)) {res.writeHead(404); return res.end('Não encontrado');}
  try {
    const data = await readFile(new URL('./web/'+file,import.meta.url));
    res.writeHead(200, {'Content-Type':types[file.split('.').pop()],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'Cache-Control':'no-store'});
    return res.end(req.method==='HEAD'?undefined:data);
  } catch {res.writeHead(500); res.end('Erro ao carregar a página');}
}).listen(port,'127.0.0.1',()=>console.log('GNOSIA • http://localhost:'+port));
