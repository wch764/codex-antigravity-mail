/**
 * Zero-dependency Node.js reverse proxy for MCP Agent Mail (127.0.0.1:8765 -> 127.0.0.1:8766)
 * - Serves /mail/__zh_i18n.js directly from zh_ui_i18n.js (hot-reloadable, syntax-safe).
 * - Exposes local-only /mail/__collab/spaces (GET) & /mail/__collab/finish (POST) for real research hub status & 1-click archival.
 * - Streams /mcp/* JSON-RPC, /mail/api/*, and WebSockets directly at wire speed with zero mutation.
 */
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { root, hub as HUB_ROOT, port as LISTEN_PORT, backend as UPSTREAM_PORT } from '../lib/runtime.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const I18N_JS_PATH = path.join(__dirname, 'zh_ui_i18n.js');
const LISTEN_HOST = '127.0.0.1';
const UPSTREAM_HOST = '127.0.0.1';
const localHosts = new Set(['127.0.0.1:' + LISTEN_PORT, 'localhost:' + LISTEN_PORT]);
function localRequest(req) {
  return localHosts.has(req.headers.host) &&
    (!req.headers.origin || req.headers.origin === 'http://' + req.headers.host) &&
    req.headers['sec-fetch-site'] !== 'cross-site';
}

const ZH_HEAD_STYLE = `
<style id="am-zh-cn-style">
  #am-lang-toggle {
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 99999;
    padding: 6px 12px;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    background: rgba(15, 23, 42, 0.88);
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.4);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
    backdrop-filter: blur(8px);
    transition: transform 0.15s ease, background 0.15s ease;
    user-select: none;
  }
  #am-lang-toggle:hover { transform: translateY(-1px); background: rgba(30, 41, 59, 0.96); }
  .am-collab-badge-completed {
    background: rgba(148, 163, 184, 0.22) !important;
    color: #64748b !important;
    border: 1px solid rgba(148, 163, 184, 0.35) !important;
  }
  .dark .am-collab-badge-completed {
    background: rgba(71, 85, 105, 0.35) !important;
    color: #cbd5e1 !important;
  }
  .am-collab-card-completed {
    opacity: 0.78;
  }
  .am-collab-card-hidden {
    display: none !important;
  }
  .am-finish-btn {
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    background: rgba(239, 68, 68, 0.10);
    color: #dc2626;
    border: 1px solid rgba(239, 68, 68, 0.35);
    transition: background 0.15s ease, color 0.15s ease;
  }
  .am-finish-btn:hover {
    background: #dc2626;
    color: #ffffff;
  }
  .am-finish-btn:disabled {
    opacity: 0.5;
    cursor: wait;
  }
  .dark .am-finish-btn {
    background: rgba(239, 68, 68, 0.16);
    color: #fca5a5;
    border-color: rgba(248, 113, 113, 0.35);
  }
  .dark .am-finish-btn:hover {
    background: #ef4444;
    color: #ffffff;
  }
  .am-hide-toggle-btn {
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    background: #ffffff;
    color: #334155;
    border: 1px solid #cbd5e1;
    white-space: nowrap;
    transition: all 0.15s ease;
  }
  .am-hide-toggle-btn:hover { border-color: #6366f1; color: #4f46e5; }
  .am-hide-toggle-btn.active {
    background: #eef2ff;
    color: #4338ca;
    border-color: #818cf8;
  }
  .dark .am-hide-toggle-btn {
    background: #1e293b;
    color: #e2e8f0;
    border-color: #334155;
  }
  .dark .am-hide-toggle-btn.active {
    background: rgba(99, 102, 241, 0.22);
    color: #c7d2fe;
    border-color: #6366f1;
  }
</style>
<script src="/mail/__zh_i18n.js"></script>
`;

function slugifyLikeAgentMail(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function scanHubSpaces() {
  const spaces = [];
  if (!fs.existsSync(HUB_ROOT)) return spaces;
  let masters = [];
  try {
    masters = fs.readdirSync(HUB_ROOT, { withFileTypes: true });
  } catch {
    return spaces;
  }
  for (const mEntry of masters) {
    if (!mEntry.isDirectory() || mEntry.name.startsWith('.')) continue;
    const subsRoot = path.join(HUB_ROOT, mEntry.name, 'subprojects');
    if (!fs.existsSync(subsRoot)) continue;
    let subs = [];
    try {
      subs = fs.readdirSync(subsRoot, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const sEntry of subs) {
      if (!sEntry.isDirectory()) continue;
      const subDir = path.join(subsRoot, sEntry.name);
      const metaPath = path.join(subDir, 'SUBPROJECT.json');
      if (!fs.existsSync(metaPath)) continue;
      try {
        const rawJson = fs.readFileSync(metaPath, 'utf8').replace(/^\uFEFF/, '');
        const meta = JSON.parse(rawJson);
        const projectKey = meta.project_key || subDir;
        spaces.push({
          master: meta.master_project || mEntry.name,
          subproject: meta.subproject || sEntry.name,
          status: String(meta.status || 'ACTIVE').toUpperCase(),
          goal: meta.goal || '',
          project_key: projectKey,
          sub_dir: subDir,
          slug_full: slugifyLikeAgentMail(subDir),
          slug_key: meta.mail_slug || slugifyLikeAgentMail(projectKey),
          slug_short: slugifyLikeAgentMail(sEntry.name),
          updated_at: meta.updated_at || ''
        });
      } catch {}
    }
  }
  return spaces;
}

const SAFE_SLUG_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,39}$/;

const server = http.createServer((req, res) => {
  if (!localRequest(req)) { res.writeHead(403).end(); return; }
  if (req.url === '/mail/__collab/identity' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({root, hub: HUB_ROOT, backend: UPSTREAM_PORT}));
    return;
  }
  // 1. Standalone Simplified Chinese + Collab UI enhancement script
  if (req.method === 'GET' && req.url && req.url.startsWith('/mail/__zh_i18n.js')) {
    try {
      const jsBytes = fs.readFileSync(I18N_JS_PATH);
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Content-Length': String(jsBytes.byteLength),
        'Cache-Control': 'no-store'
      });
      res.end(jsBytes);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('// Failed to load zh_ui_i18n.js: ' + err.message);
    }
    return;
  }

  // 2. Local API: real subproject statuses from the research hub
  if (req.method === 'GET' && req.url && req.url.startsWith('/mail/__collab/spaces')) {
    const payload = Buffer.from(JSON.stringify({ spaces: scanHubSpaces() }), 'utf8');
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': String(payload.byteLength),
      'Cache-Control': 'no-store'
    });
    res.end(payload);
    return;
  }

  // 3. Local API: 1-click finish subproject from Web UI
  if (req.method === 'POST' && req.url && req.url.startsWith('/mail/__collab/finish')) {
    if (!req.headers['content-type']?.startsWith('application/json')) { res.writeHead(415).end(); return; }
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size <= 8192) chunks.push(c);
    });
    req.on('end', () => {
      try {
        if (size > 8192) { res.writeHead(413).end(); return; }
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const master = String(body.master || '').trim();
        const subproject = String(body.subproject || '').trim();
        const summaryNote = String(body.summaryNote || '由用户在 Agent Mail 网页端手动结项归档。').trim();

        if (!SAFE_SLUG_RE.test(master) || !SAFE_SLUG_RE.test(subproject)) {
          const errBuf = Buffer.from(JSON.stringify({ ok: false, error: 'Invalid master or subproject slug.' }), 'utf8');
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(errBuf.byteLength) });
          res.end(errBuf);
          return;
        }

        const args = [path.join(root, 'mail.mjs'), 'finish', 'gemini', master + '/' + subproject, '--note', summaryNote];
        execFile(process.execPath, args, { timeout: 60000, windowsHide: true }, (err, stdout, stderr) => {
          const ok = !err;
          const resp = Buffer.from(
            JSON.stringify({
              ok,
              master,
              subproject,
              stdout: String(stdout || '').trim(),
              error: err ? String(stderr || err.message || err).trim() : null
            }),
            'utf8'
          );
          res.writeHead(ok ? 200 : 500, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': String(resp.byteLength),
            'Cache-Control': 'no-store'
          });
          res.end(resp);
        });
      } catch (parseErr) {
        const errBuf = Buffer.from(JSON.stringify({ ok: false, error: parseErr.message }), 'utf8');
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(errBuf.byteLength) });
        res.end(errBuf);
      }
    });
    return;
  }

  const isMailPage =
    req.method === 'GET' &&
    req.url &&
    (req.url === '/' || req.url.startsWith('/mail')) &&
    !req.url.startsWith('/mail/api/') &&
    !req.url.startsWith('/mail/static/') &&
    !req.url.startsWith('/mail/ws');

  const outHeaders = { ...req.headers, host: `${UPSTREAM_HOST}:${UPSTREAM_PORT}` };
  if (isMailPage) {
    outHeaders['accept-encoding'] = 'identity';
  }

  const proxyReq = http.request(
    {
      hostname: UPSTREAM_HOST,
      port: UPSTREAM_PORT,
      path: req.url,
      method: req.method,
      headers: outHeaders
    },
    (proxyRes) => {
      if (proxyRes.headers['location']) {
        proxyRes.headers['location'] = proxyRes.headers['location']
          .replace(`http://${UPSTREAM_HOST}:${UPSTREAM_PORT}`, `http://${LISTEN_HOST}:${LISTEN_PORT}`)
          .replace(`http://localhost:${UPSTREAM_PORT}`, `http://localhost:${LISTEN_PORT}`);
      }
      const ctype = (proxyRes.headers['content-type'] || '').toLowerCase();
      if (isMailPage && ctype.includes('text/html')) {
        const chunks = [];
        proxyRes.on('data', (chunk) => chunks.push(chunk));
        proxyRes.on('end', () => {
          let html = Buffer.concat(chunks).toString('utf8');
          html = html
            .replace(/<html([^>]*)\blang="en"/i, '<html$1lang="zh-CN"')
            .replace('<title>Unified Inbox — Agent Mail</title>', '<title>统一收件箱 — Agent Mail</title>')
            .replace('<title>Projects — Agent Mail</title>', '<title>项目空间 — Agent Mail</title>');
          if (html.includes('</body>')) {
            html = html.replace('</body>', `${ZH_HEAD_STYLE}\n</body>`);
          } else {
            html += ZH_HEAD_STYLE;
          }
          const outBuf = Buffer.from(html, 'utf8');
          const respHeaders = { ...proxyRes.headers };
          respHeaders['content-length'] = String(outBuf.byteLength);
          respHeaders['cache-control'] = 'no-store';
          delete respHeaders['content-encoding'];
          delete respHeaders['transfer-encoding'];
          res.writeHead(proxyRes.statusCode || 200, respHeaders);
          res.end(outBuf);
        });
      } else {
        res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
        proxyRes.pipe(res);
      }
    }
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end(`Agent Mail upstream unavailable (${UPSTREAM_HOST}:${UPSTREAM_PORT}): ${err.message}`);
  });

  req.pipe(proxyReq);
});

server.on('upgrade', (req, socket, head) => {
  if (!localRequest(req)) { socket.destroy(); return; }
  const upstream = net.connect(UPSTREAM_PORT, UPSTREAM_HOST, () => {
    let rawReq = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      rawReq += `${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}\r\n`;
    }
    rawReq += '\r\n';
    upstream.write(rawReq);
    if (head && head.length) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
});

server.listen(LISTEN_PORT, LISTEN_HOST, () => {
  console.log(`[zh-ui-proxy] Listening on http://${LISTEN_HOST}:${LISTEN_PORT} -> upstream http://${UPSTREAM_HOST}:${UPSTREAM_PORT}`);
});
