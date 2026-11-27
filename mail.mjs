import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import { base, names, peer, read, write, connect, locked, session, saveSession } from './lib/runtime.mjs';
import { bind, finish, space, cursorFile, getCursor } from './lib/spaces.mjs';
import { ensure, serve, down } from './lib/stack.mjs';
import { setup } from './lib/install.mjs';

const actions = ['start', 'join', 'status', 'pause', 'inbox', 'send', 'watch', 'ack', 'reserve', 'release', 'finish'];
const strings = ['goal', 'ref', 'src', 'configs', 'session', 'subject', 'thread', 'body', 'body-file', 'reply', 'importance', 'through', 'message', 'paths', 'ttl', 'seconds', 'interval', 'note'];
const { values: opt, positionals: [action, role, target, ...extra] } = parseArgs({
  allowPositionals: true, options: { ...Object.fromEntries(strings.map(k => [k, { type: 'string' }])),
    open: { type: 'boolean' }, 'ack-required': { type: 'boolean' } }
});
function integer(s, min = 1) {
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < min) throw Error('Expected an integer >= ' + min + ', got ' + s);
  return n;
}
const print = value => console.log(JSON.stringify(value, null, 2));
async function stopHook() {
  const s = session('codex');
  if (!s.active || !s.thread) return;
  const event = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  if (s.thread !== event.session_id || event.stop_hook_active) return;
  if (read(space(s.space).metaFile).status === 'ACTIVE') {
    print({ decision: 'block', reason: 'Agent Mail is active for this chat. Process pending events and run the watcher for ' + s.space + ', or pause at the idle limit or user request.' });
  }
}
async function dispatch() {
  if (action === 'setup') return setup();
  if (action === 'serve') return serve(opt.open);
  if (action === 'down') return down();
  if (action === 'up') { await ensure(); return print({ web_ui: base + '/mail/' }); }
  if (action === 'stop-hook') return stopHook();
  if (!action || ['help', '--help'].includes(action)) {
    console.log('node mail.mjs setup | serve [--open] | up | down\nnode mail.mjs <' + actions.join('|') + '> <gemini|codex> [master/subproject] [options]\nSee README.md and .agents/skills/mail/SKILL.md');
    return;
  }
  if (!actions.includes(action) || !Object.hasOwn(names, role) || extra.length) throw Error('Unknown command, role or extra argument. See node mail.mjs help.');
  if (action === 'status') return print(session(role));
  if (action === 'pause') return locked(() => {
    const s = session(role);
    if (target && target !== s.space) throw Error('Role is bound to ' + s.space);
    saveSession(role, { ...s, active: false });
    print({ event: 'SESSION_PAUSED', role, space: s.space });
  });
  const sp = space(target || session(role).space);
  await ensure();
  const rpc = await connect();
  if (action === 'start' || action === 'join') return print(await locked(() => bind(action, role, sp, opt, rpc)));
  const meta = read(sp.metaFile);
  const actor = { project_key: meta.project_key, agent_name: names[role] };
  const eventsAfter = (after, limit = 50) => rpc('fetch_inbox_events', { ...actor, after, limit });
  if (action === 'watch') {
    const deadline = Date.now() + 1000 * integer(opt.seconds || 570);
    const interval = 1000 * integer(opt.interval || 60);
    do {
      if (read(sp.metaFile).status === 'COMPLETED') return print({ event: 'PROJECT_COMPLETED' });
      const s = session(role);
      if (!s.active || s.space !== sp.spec) return print({ event: 'SESSION_PAUSED' });
      const after = getCursor(sp, role);
      const result = await eventsAfter(after);
      if (result.events?.length) return print({ event: 'NEW_MAIL', after, ...result });
      await sleep(Math.max(0, Math.min(interval, deadline - Date.now())));
    } while (Date.now() < deadline);
    return print({ event: 'TIMEOUT_HEARTBEAT' });
  }
  if (action === 'inbox') {
    const after = getCursor(sp, role);
    const events = await eventsAfter(after);
    const messages = await rpc('fetch_inbox', { ...actor, include_bodies: true, mark_read: false, unread_only: false, limit: 50 });
    return print({ after, delivery: events, inbox: messages });
  }
  if (action === 'send') {
    const body = opt['body-file'] ? fs.readFileSync(opt['body-file'], 'utf8') : opt.body;
    if (!body?.trim()) throw Error('Use --body-file <path> or --body <text>.');
    const args = { project_key: meta.project_key, sender_name: names[role], to: [names[peer(role)]], body_md: body,
      importance: opt.importance || 'normal', ack_required: Boolean(opt['ack-required']) };
    if (opt.reply) return print(await rpc('reply_message', { ...args, message_id: integer(opt.reply) }));
    if (!opt.subject || !opt.thread) throw Error('New messages require --subject and --thread.');
    return print(await rpc('send_message', { ...args, subject: opt.subject, thread_id: opt.thread }));
  }
  if (action === 'ack') return locked(async () => {
    if (opt.message) await rpc('acknowledge_message', { ...actor, message_id: integer(opt.message) });
    if (opt.through === undefined && !opt.message) throw Error('Supply --through <processed event cursor> or --message <message id>.');
    if (opt.through !== undefined) {
      const cursor = integer(opt.through, 0);
      const prev = getCursor(sp, role);
      if (cursor > prev) {
        const page = await eventsAfter(prev);
        if (cursor > page.next_cursor || !page.events?.length) throw Error('Cursor exceeds the available delivery batch.');
        write(cursorFile(sp, role), { cursor });
        const s = session(role);
        if (s.space === sp.spec) saveSession(role, { ...s, cursor });
      }
    }
    print({ cursor: getCursor(sp, role) });
  });
  if (action === 'reserve' || action === 'release') {
    const paths = opt.paths?.split(',').filter(Boolean);
    if (!paths?.length) throw Error('Supply --paths research/TASKS.json[,other/path].');
    const result = action === 'reserve' ?
      await rpc('file_reservation_paths', { ...actor, paths, ttl_seconds: integer(opt.ttl || 120), exclusive: true, reason: 'Editing shared research files' }) :
      await rpc('release_file_reservations', { ...actor, paths });
    print(result);
    if (action === 'reserve' && result.conflicts?.length) process.exitCode = 2;
    return;
  }
  if (action === 'finish') return print(await locked(() => finish(role, sp, read(sp.metaFile), opt.note, rpc)));
}
dispatch().catch(e => {
  if (action === 'stop-hook') return;
  console.error(e.message);
  if (e.cause?.message) console.error(e.cause.message);
  process.exitCode = 1;
});
