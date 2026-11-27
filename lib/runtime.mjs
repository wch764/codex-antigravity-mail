import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

export const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const settingsFile = path.join(root, '.local', 'settings.json');
export const settings = fs.existsSync(settingsFile) ? JSON.parse(fs.readFileSync(settingsFile, 'utf8')) : {};
export const hub = path.resolve(process.env.MAIL_HUB || settings.hub || path.join(os.homedir(), 'am-hub'));
export const stateDir = path.join(hub, '.runtime');
export const port = Number(process.env.MAIL_PORT || settings.port || 8765);
export const backend = Number(process.env.MAIL_BACKEND_PORT || settings.backend || 8766);
for (const p of [port, backend]) {
  if (!Number.isInteger(p) || p < 1 || p > 65535 || port === backend) throw Error('Choose two distinct TCP ports (1..65535).');
}
export const base = 'http://127.0.0.1:' + port;
export const names = { gemini: 'agy-theory', codex: 'codex-exec' };
export const peer = role => role === 'gemini' ? 'codex' : 'gemini';
export function slug(value) {
  if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,39}$/.test(value || '') || /\.$|^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(value)) {
    throw Error('Use 1–40 letters, digits, underscores, dots or dashes for a project name: ' + value);
  }
  return value;
}
export const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
export function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    fs.renameSync(tmp, file);
  } finally { fs.rmSync(tmp, { force: true }); }
}
export function session(role) {
  const file = path.join(stateDir, role + '.json');
  return fs.existsSync(file) ? read(file) : { active: false, cursor: 0 };
}
export const saveSession = (role, s) => write(path.join(stateDir, role + '.json'), s);

// Serialize metadata, indexes and cursor edits across the two clients.
export async function locked(fn) {
  fs.mkdirSync(stateDir, { recursive: true });
  const lock = path.join(stateDir, 'workspace.lock');
  let fd;
  const until = Date.now() + 30000;
  while (fd === undefined) {
    try { fd = fs.openSync(lock, 'wx'); }
    catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (Date.now() > until) throw Error('Workspace busy. If the recorded process has exited, remove ' + lock);
      await sleep(150);
    }
  }
  try { fs.writeFileSync(fd, String(process.pid)); return await fn(); }
  finally { fs.closeSync(fd); fs.unlinkSync(lock); }
}

function rpcBody(raw) {
  const events = raw.split(/\r?\n/).filter(line => line.startsWith('data:'));
  return JSON.parse(events.length ? events.at(-1).slice(5).trim() : raw);
}
export async function connect() {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  let seq = 0;
  async function request(method, params, notification = false) {
    const payload = { jsonrpc: '2.0', method, params };
    if (!notification) payload.id = ++seq;
    const response = await fetch(base + '/mcp/', { method: 'POST', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
    const raw = await response.text();
    if (!response.ok) throw Error('MCP HTTP ' + response.status + ': ' + raw.slice(0, 450));
    if (method === 'initialize' && response.headers.get('mcp-session-id')) headers['mcp-session-id'] = response.headers.get('mcp-session-id');
    if (notification) return;
    const obj = rpcBody(raw);
    if (obj.error) throw Error(method + ': ' + obj.error.message);
    return obj.result;
  }
  const init = await request('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'research-mail', version: '1' } });
  headers['mcp-protocol-version'] = init.protocolVersion;
  await request('notifications/initialized', {}, true);
  return async (name, args) => {
    const result = await request('tools/call', { name, arguments: args });
    const message = result.content?.map(x => x.text).filter(Boolean).join('\n');
    if (result.isError) throw Error(name + ': ' + message);
    if (result.structuredContent != null) return result.structuredContent;
    try { return JSON.parse(message); } catch { return message; }
  };
}
