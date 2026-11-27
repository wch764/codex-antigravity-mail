import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { base, hub, slug, read, write, names, peer, session, saveSession } from './runtime.mjs';

export function space(spec) {
  const parts = String(spec || '').split('/');
  if (parts.length !== 2) throw Error('Specify master/subproject, for example demo/first.');
  const [master, sub] = parts.map(slug);
  const dir = path.join(hub, master, 'subprojects', sub);
  return { master, sub, dir, spec, metaFile: path.join(dir, 'SUBPROJECT.json') };
}
function newFile(file, contents) { if (!fs.existsSync(file)) write(file, contents); }
function updateIndex(sp, meta) {
  const file = path.join(hub, sp.master, 'SUBPROJECTS_INDEX.md');
  const rowStart = '| `' + sp.sub + '` |';
  const cell = value => String(value).replace(/[\r\n|]/g, ' ');
  const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/) :
    ['# ' + sp.master, '', '| Subproject | Status | References | Goal | Summary |', '|---|---|---|---|---|'];
  const row = [rowStart, meta.status, '|', meta.refs.join(', ') || '—', '|', cell(meta.goal), '|',
    '[SUMMARY.md](./subprojects/' + sp.sub + '/SUMMARY.md) |'].join(' ');
  const index = lines.findIndex(x => x.startsWith(rowStart));
  if (index < 0) lines.push(row); else lines[index] = row;
  write(file, lines.join('\n') + '\n');
}
function linkDirectory(link, target) {
  if (!fs.statSync(target).isDirectory()) throw Error('Expected directory: ' + target);
  if (!fs.lstatSync(link, { throwIfNoEntry: false })) {
    fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
  } else if (fs.realpathSync(link) !== fs.realpathSync(target)) {
    throw Error('Existing path points elsewhere: ' + link);
  }
}
const summaryPlaceholder = sub => '# ' + sub + '\n\n结项时记录结论、证据路径、尚待验证的问题和可复用的参数。\n';
function scaffold(sp, meta) {
  const r = path.join(sp.dir, 'research');
  fs.mkdirSync(r, { recursive: true });
  fs.mkdirSync(path.join(sp.dir, 'results'), { recursive: true });
  newFile(path.join(sp.dir, 'AGENTS.md'), '# ' + sp.spec + '\n\nGemini (agy-theory) 负责提出假设、综合审查与制定计划。Codex (codex-exec) 负责独立审查、获批计划的实现与正式实验。探针由提出方执行。共享编辑前申请文件租约。每个议题最多三轮，实验后先交换客观证据，再交换独立解释。\n');
  newFile(path.join(r, 'CONTEXT.md'), '# ' + sp.sub + '\n\n' + meta.goal + '\n\n## 假设、约束与验收指标\n');
  newFile(path.join(r, 'HYPOTHESES.md'), '# 假设\n\n记录预测、检验方法以及支持或证伪的证据。\n');
  newFile(path.join(r, 'DECISIONS.md'), '# 决策\n\n记录方案、用户批准事项与对应讨论线程。\n');
  newFile(path.join(r, 'EXPERIMENTS.md'), '# 实验记录\n\n| 实验 | 假设 | 配置与随机种子 | 客观结果 | 证据路径 |\n|---|---|---|---|---|\n');
  newFile(path.join(r, 'TASKS.json'), { master_project: sp.master, subproject: sp.sub, project_status: 'ACTIVE', active_topic_id: '', tasks: [] });
  newFile(path.join(sp.dir, 'SUMMARY.md'), summaryPlaceholder(sp.sub));
}
export function cursorFile(sp, role) { return path.join(sp.dir, '.session', role + '.json'); }
export function getCursor(sp, role) {
  const f = cursorFile(sp, role);
  return fs.existsSync(f) ? read(f).cursor : 0;
}
export async function bind(action, role, sp, opts, rpc) {
  const exists = fs.existsSync(sp.metaFile);
  if (!exists && action === 'join') throw Error('Start this subproject first: ' + sp.spec);
  const meta = exists ? read(sp.metaFile) : {
    master_project: sp.master, subproject: sp.sub, goal: opts.goal || sp.sub, refs: [], status: 'ACTIVE',
    created_at: new Date().toISOString(), agents: { gemini: { mail_name: names.gemini }, codex: { mail_name: names.codex } },
    web_ui_url: base + '/mail/'
  };
  if (action === 'join' && meta.status === 'COMPLETED') throw Error('This subproject is archived. Start explicitly to reopen it.');
  if (action === 'start') {
    if (opts.goal) meta.goal = opts.goal;
    if (opts.ref) meta.refs = opts.ref.split(',').map(slug);
    for (const ref of meta.refs) {
      if (ref === sp.sub || !fs.existsSync(path.join(hub, sp.master, 'subprojects', ref, 'SUMMARY.md'))) throw Error('Invalid reference: ' + ref);
    }
  }
  fs.mkdirSync(sp.dir, { recursive: true });
  const keyDir = path.join(hub, '.k');
  fs.mkdirSync(keyDir, { recursive: true });
  const key = path.join(keyDir, createHash('sha256').update(sp.spec).digest('hex').slice(0, 14));
  linkDirectory(key, sp.dir);
  for (const field of ['src', 'configs']) {
    const link = path.join(sp.dir, field);
    if (opts[field]) linkDirectory(link, fs.realpathSync(opts[field]));
    else if (!fs.existsSync(link)) fs.mkdirSync(link);
  }
  const proj = await rpc('ensure_project', { human_key: key });
  for (const [r, name] of Object.entries(names)) {
    const program = r === 'gemini' ? 'antigravity' : 'codex-app';
    const result = await rpc('register_agent', { project_key: key, program, model: r === 'gemini' ? 'gemini' : 'gpt', name,
      task_description: r === 'gemini' ? 'Research planning and interpretation' : 'Independent review and formal execution' });
    if (result.name && result.name !== name) throw Error('Server returned unexpected identity ' + result.name);
  }
  await rpc('ensure_product', { product_key: sp.master, name: sp.master });
  await rpc('products_link', { product_key: sp.master, project_key: key });
  Object.assign(meta, { status: 'ACTIVE', project_key: key, mail_slug: proj.slug, updated_at: new Date().toISOString() });
  scaffold(sp, meta);
  const taskFile = path.join(sp.dir, 'research', 'TASKS.json');
  const tasks = read(taskFile);
  if (tasks.project_status !== 'ACTIVE') write(taskFile, { ...tasks, project_status: 'ACTIVE' });
  write(sp.metaFile, meta);
  updateIndex(sp, meta);
  const cursor = getCursor(sp, role);
  saveSession(role, { active: true, space: sp.spec, cursor, thread: opts.session || process.env.CODEX_THREAD_ID || null });
  return { event: 'SPACE_READY', role, space: sp.spec, project_key: key, cursor, directory: sp.dir,
    master_index: path.join(hub, sp.master, 'SUBPROJECTS_INDEX.md'), ref_summaries: meta.refs.map(r => path.join(hub, sp.master, 'subprojects', r, 'SUMMARY.md')) };
}
export async function finish(role, sp, meta, note, rpc) {
  if (meta.status !== 'COMPLETED') {
    const sum = path.join(sp.dir, 'SUMMARY.md');
    const current = fs.readFileSync(sum, 'utf8');
    if (current.trim() === summaryPlaceholder(sp.sub).trim()) {
      write(sum, '# ' + sp.sub + '\n\n' + (note || '已结项。详见 [决策记录](research/DECISIONS.md) 和 [实验记录](research/EXPERIMENTS.md)。') + '\n');
    } else if (note && !current.includes(note)) { write(sum, current.trimEnd() + '\n\n' + note + '\n'); }
    for (const agent of Object.values(names)) await rpc('release_file_reservations', { project_key: meta.project_key, agent_name: agent });
    const body = ['---', 'project: ' + sp.sub, 'topic_id: PROJECT-CLOSE', 'round: 1', 'max_rounds: 3',
      'sender_role: ' + (role === 'gemini' ? 'GEMINI_THEORY' : 'CODEX_EXEC'), 'intent: PROJECT_COMPLETED',
      'risk_tier: TIER_1_REPORT', 'convergence: AGREED', 'task_ref: CLOSE', '---', 'Archived ' + sp.spec + '. See SUMMARY.md.'].join('\n');
    await rpc('send_message', { project_key: meta.project_key, sender_name: names[role], to: [names[peer(role)]],
      subject: 'Project completed', body_md: body, thread_id: 'PROJECT-CLOSE', importance: 'high' });
    meta.status = 'COMPLETED';
    meta.updated_at = new Date().toISOString();
    write(sp.metaFile, meta);
  }
  const file = path.join(sp.dir, 'research', 'TASKS.json');
  write(file, { ...read(file), project_status: 'COMPLETED' });
  updateIndex(sp, meta);
  for (const r of Object.keys(names)) {
    const s = session(r);
    if (s.space === sp.spec) saveSession(r, { ...s, active: false });
  }
  return { event: 'PROJECT_COMPLETED', space: sp.spec, summary: path.join(sp.dir, 'SUMMARY.md') };
}
