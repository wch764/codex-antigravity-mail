import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { am } from './install.mjs';
import { root, hub, stateDir, port, backend, base, write, read, locked } from './runtime.mjs';

async function checkPort(p) {
  const socket = net.createServer();
  await new Promise((ok, fail) => {
    socket.once('error', () => fail(Error('Port ' + p + ' is in use. Stop the existing service or choose another pair.')));
    socket.listen(p, '127.0.0.1', () => socket.close(ok));
  });
}
export async function ready() {
  try {
    const response = await fetch(base + '/mail/__collab/identity', { signal: AbortSignal.timeout(1200) });
    const id = await response.json();
    if (id.root !== root || id.hub !== hub || id.backend !== backend) return false;
    const health = await fetch(base + '/healthz', { signal: AbortSignal.timeout(1500) });
    return health.ok;
  } catch { return false; }
}
async function waitReady(proc, cancelled = () => false) {
  for (let i = 0; i < 90; i++) {
    if (cancelled()) return;
    if (proc?.exitCode != null || proc?.signalCode != null) throw Error('Service exited. Check ' + path.join(stateDir, 'service.log'));
    if (await ready()) return;
    await sleep(400);
  }
  throw Error('Service startup timed out. Check the service terminal or ' + path.join(stateDir, 'service.log'));
}
export async function ensure() {
  if (await ready()) return;
  return locked(startDetached);
}
async function startDetached() {
  if (await ready()) return;
  if (!fs.existsSync(am)) throw Error('First run: node mail.mjs setup');
  await checkPort(port);
  await checkPort(backend);
  fs.mkdirSync(stateDir, { recursive: true });
  const fd = fs.openSync(path.join(stateDir, 'service.log'), 'a');
  let proc;
  try {
    proc = spawn(process.execPath, [path.join(root, 'mail.mjs'), 'serve'], {
      cwd: root, detached: true, windowsHide: true, stdio: ['ignore', fd, fd]
    });
    proc.unref();
  } finally { fs.closeSync(fd); }
  await waitReady(proc);
}
const ownerFile = path.join(stateDir, 'service-' + port + '-' + backend + '.json');
function stopFile(token) { return path.join(stateDir, 'stop-' + token); }
export async function down() {
  if (!fs.existsSync(ownerFile)) { console.log('No managed service for these ports.'); return; }
  const owner = read(ownerFile);
  if (owner.root !== root || !/^[a-f0-9-]{36}$/.test(owner.token)) throw Error('Service belongs to a different checkout.');
  const request = stopFile(owner.token);
  write(request, 'stop');
  for (let i = 0; i < 100; i++) {
    if (!fs.existsSync(ownerFile) || read(ownerFile).token !== owner.token) { console.log('Service stopped.'); return; }
    await sleep(150);
  }
  throw Error('Supervisor did not acknowledge shutdown. Inspect its terminal or service.log.');
}
export async function serve(open) {
  if (!fs.existsSync(am)) throw Error('First run: node mail.mjs setup');
  await checkPort(port);
  await checkPort(backend);
  const dataDir = path.join(hub, '.am');
  fs.mkdirSync(dataDir, { recursive: true });
  function git(args) {
    const r = spawnSync('git', ['-C', dataDir, ...args], { windowsHide: true, encoding: 'utf8' });
    if (r.status !== 0) throw Error(r.error?.message || r.stderr);
  }
  if (!fs.existsSync(path.join(dataDir, '.git'))) git(['init', '-q']);
  if (process.platform === 'win32') git(['config', 'core.longpaths', 'true']);
  const env = { ...process.env, STORAGE_ROOT: dataDir, HTTP_HOST: '127.0.0.1', HTTP_PORT: String(backend),
    HTTP_PATH: '/mcp/', HTTP_ALLOWED_HOSTS: '127.0.0.1:' + backend + ',127.0.0.1:' + port,
    WORKTREES_ENABLED: 'true', GIT_IDENTITY_ENABLED: 'true', TUI_ENABLED: 'false' };
  delete env.DATABASE_URL;
  delete env.HTTP_BEARER_TOKEN;
  const children = [];
  let stopping = false;
  let settle;
  const done = new Promise(resolve => { settle = resolve; });
  function stop() {
    stopping = true;
    for (const proc of children) if (proc.exitCode == null && !proc.killed) proc.kill();
    settle();
  }
  function child(command, args) {
    const proc = spawn(command, args, { cwd: dataDir, windowsHide: true, stdio: 'inherit', env });
    children.push(proc);
    proc.once('error', e => { console.error(e.message); process.exitCode = 1; stop(); });
    proc.once('exit', (code, signal) => {
      if (!stopping) { console.error(path.basename(command) + ' exited (' + (code ?? signal) + ')'); process.exitCode = 1; stop(); }
    });
    return proc;
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  const token = randomUUID();
  const request = stopFile(token);
  write(ownerFile, {root, token, pid: process.pid});
  const stopTimer = setInterval(() => { if (fs.existsSync(request)) stop(); }, 250);
  try {
    const rust = child(am, ['serve-http', '--host', '127.0.0.1', '--port', String(backend), '--no-auth', '--no-tui']);
    child(process.execPath, [path.join(root, 'ui', 'zh_ui_proxy.mjs')]);
    await waitReady(rust, () => stopping);
    if (stopping) return;
    console.log('Web UI ' + base + '/mail/   MCP ' + base + '/mcp/   Ctrl+C to stop');
    if (open) {
      const opener = process.platform === 'darwin' ? ['open', [base + '/mail/']] :
        process.platform === 'win32' ? ['rundll32.exe', ['url.dll,FileProtocolHandler', base + '/mail/']] : ['xdg-open', [base + '/mail/']];
      spawn(opener[0], opener[1], { stdio: 'ignore', windowsHide: true }).on('error', e => console.error(e.message)).unref();
    }
    await done;
  } finally {
    clearInterval(stopTimer);
    stop();
    await Promise.all(children.map(proc => proc.exitCode != null || proc.signalCode != null ? null :
      new Promise(resolve => proc.once('close', resolve))));
    if (fs.existsSync(ownerFile) && read(ownerFile).token === token) fs.rmSync(ownerFile);
    fs.rmSync(request, { force: true });
  }
}
