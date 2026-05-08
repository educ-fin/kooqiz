/**
 * server.js — Serveur de développement local pour Kooqiz SPA
 *
 * Usage :
 *   node server.js
 *   node server.js --port 3000
 *
 * Toutes les routes non-fichier renvoient index.html
 * (nécessaire pour que la History API fonctionne au reload)
 */

const http = require('http');
const fs   = require('fs');
const path = require('path');
const url  = require('url');

// ---- Config ----
const args = process.argv.slice(2);
const portArg = args.find(a => a.startsWith('--port=') || a === '--port');
let PORT = 8080;
if (portArg) {
  const val = portArg.includes('=') ? portArg.split('=')[1] : args[args.indexOf('--port') + 1];
  if (val && !isNaN(val)) PORT = parseInt(val);
}

const ROOT = __dirname;

// ---- MIME types ----
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.otf':  'font/otf',
  '.map':  'application/json',
};

// ---- Couleurs console ----
const C = {
  reset:  '\x1b[0m',
  gold:   '\x1b[33m',
  green:  '\x1b[32m',
  red:    '\x1b[31m',
  grey:   '\x1b[90m',
  cyan:   '\x1b[36m',
  bold:   '\x1b[1m',
};

function log(method, status, filePath, ms) {
  const statusColor = status < 300 ? C.green : status < 400 ? C.gold : C.red;
  const time = ms !== undefined ? `${C.grey} ${ms}ms${C.reset}` : '';
  console.log(
    `  ${C.grey}${new Date().toLocaleTimeString('fr-FR')}${C.reset}` +
    `  ${C.bold}${method.padEnd(4)}${C.reset}` +
    `  ${statusColor}${status}${C.reset}` +
    `  ${C.cyan}${filePath}${C.reset}${time}`
  );
}

// ---- Serveur ----
const server = http.createServer((req, res) => {
  const t0       = Date.now();
  const parsed   = url.parse(req.url);
  let   pathname = decodeURIComponent(parsed.pathname);

  // Supprimer trailing slash sauf racine
  if (pathname !== '/' && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  // Chercher d'abord un fichier statique
  const ext      = path.extname(pathname);
  const filePath = path.join(ROOT, pathname);

  function serveIndex() {
    const indexPath = path.join(ROOT, 'index.html');
    fs.readFile(indexPath, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error');
        log(req.method, 500, pathname, Date.now() - t0);
        return;
      }
      res.writeHead(200, {
        'Content-Type':  'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(data);
      log(req.method, 200, pathname + ' → index.html', Date.now() - t0);
    });
  }

  // Si l'URL n'a pas d'extension ou est une route SPA → servir index.html
  if (!ext || ext === '.html' && pathname !== '/index.html') {
    // Vérifier si c'est vraiment un fichier HTML physique
    if (pathname === '/' || pathname === '/index.html') {
      serveIndex();
      return;
    }
    // Routes SPA → index.html
    const physical = path.join(ROOT, pathname + '.html');
    fs.access(physical, fs.constants.F_OK, (err) => {
      if (!err) {
        // Fichier HTML physique trouvé
        fs.readFile(physical, (e, d) => {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(d);
          log(req.method, 200, pathname, Date.now() - t0);
        });
      } else {
        serveIndex();
      }
    });
    return;
  }

  // Servir fichier statique
  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        log(req.method, 404, pathname, Date.now() - t0);
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Server Error');
        log(req.method, 500, pathname, Date.now() - t0);
      }
      return;
    }

    const mime = MIME[ext] || 'application/octet-stream';
    const isImmutable = ['.woff', '.woff2', '.ttf', '.otf'].includes(ext);
    res.writeHead(200, {
      'Content-Type':  mime,
      'Cache-Control': isImmutable ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    });
    res.end(data);
    log(req.method, 200, pathname, Date.now() - t0);
  });
});

server.listen(PORT, () => {
  console.log('');
  console.log(`  ${C.gold}${C.bold}✦ Kooqiz Dev Server${C.reset}`);
  console.log(`  ${C.grey}─────────────────────────────────${C.reset}`);
  console.log(`  ${C.green}●${C.reset} Serveur démarré`);
  console.log(`  ${C.cyan}${C.bold}http://localhost:${PORT}${C.reset}`);
  console.log(`  ${C.grey}─────────────────────────────────${C.reset}`);
  console.log(`  ${C.grey}Ctrl+C pour arrêter${C.reset}`);
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  ${C.red}✖ Port ${PORT} déjà utilisé. Essayez :`);
    console.error(`    node server.js --port=${PORT + 1}${C.reset}\n`);
  } else {
    console.error(`\n  ${C.red}✖ Erreur serveur : ${err.message}${C.reset}\n`);
  }
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log(`\n  ${C.gold}Arrêt du serveur Kooqiz. À bientôt !${C.reset}\n`);
  process.exit(0);
});
