// Bridge to an alliance root's desk-prompt.ps1, so terminal sessions and Desk sessions share one startup prompt.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const C = require('./consts');
const accounts = require('./accounts');

function getPrompt({ account, name, project, peers }) {
  if (!C.ALLIANCE) {
    if (C.CONTEXT === 'off') return Promise.resolve(null);
    const others = (peers || []).filter(x => x !== name);
    const line = `You are ${name} in Claude Desk, working in ${path.basename(project)}.`;
    return Promise.resolve(C.CONTEXT === 'team' && others.length ? `${line} Other Desk sessions in this project: ${others.join(', ')}.` : line);
  }
  return new Promise((resolve, reject) => {
    const args = ['-NoProfile', '-NonInteractive', '-File', C.DESK_PROMPT, '-N', String(account), '-Name', name, '-Project', project, '-Peers', (peers || []).join(',')];
    execFile(C.PWSH, args, { windowsHide: true, timeout: 30000, maxBuffer: 1 << 20 }, (err, so, se) => {
      if (err) return reject(new Error(`desk-prompt.ps1 failed: ${err.message} ${se}`));
      const text = so.replace(/\r?\n$/, '').trim();
      if (!text.startsWith('You are ')) return reject(new Error(`desk-prompt.ps1 printed something odd: ${text.slice(0, 120)}`));
      resolve(text);
    });
  });
}

function configDir(account) { return accounts.configDir(account); }

function transcriptPath(account, cwd, sid) {
  const slug = cwd.replace(/[^A-Za-z0-9]/g, '-');
  return path.join(configDir(account), 'projects', slug, `${sid}.jsonl`);
}

// Port of Test-AllianceInterrupted: was the last turn cut off? Reads the tail of the transcript only.
function isInterrupted(account, cwd, sid) {
  const p = transcriptPath(account, cwd, sid);
  let buf;
  try {
    const fd = fs.openSync(p, 'r');
    try {
      const size = fs.fstatSync(fd).size;
      const n = Math.min(size, 2 * 1024 * 1024);
      buf = Buffer.alloc(n);
      fs.readSync(fd, buf, 0, n, size - n);
    } finally { fs.closeSync(fd); }
  } catch { return false; }
  const lines = buf.toString('utf8').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!/"type":"(user|assistant)"/.test(lines[i])) continue;
    let r;
    try { r = JSON.parse(lines[i]); } catch { continue; }
    if (r.isSidechain || r.isMeta) continue;
    if (r.type === 'assistant') return !!(r.message && r.message.stop_reason !== 'end_turn');
    if (r.type === 'user') {
      const c = r.message && r.message.content;
      if (typeof c === 'string' && /^\s*<(command|local-command)/.test(c)) return false;
      return true;
    }
  }
  return false;
}

function transcriptExists(account, cwd, sid) {
  try { return fs.statSync(transcriptPath(account, cwd, sid)).size > 0; } catch { return false; }
}

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const there = p => { try { fs.lstatSync(p); return true; } catch { return false; } };

// Moves a closed session's transcript and the folder Claude Code keeps beside it (subagents, tool output) into _archive in
// the same project folder, as YYYY-MM-DD_<name>_<sid>_closed. Never erases: a rename carries a link inside as a link.
// A retry passes back the stem it got, so a half-done move finishes under the same name.
function archiveTranscript(account, cwd, sid, name, opts = {}) {
  if (!/^[0-9a-f-]{8,}$/i.test(String(sid || ''))) return { moved: [], error: 'no session id' };
  const file = transcriptPath(account, cwd, sid), dir = file.slice(0, -'.jsonl'.length);
  const todo = [file, dir].filter(there);
  if (!todo.length) return { moved: [] };
  const arch = path.join(path.dirname(file), '_archive');
  try {
    fs.mkdirSync(arch, { recursive: true });
    const st = fs.lstatSync(arch);
    if (st.isSymbolicLink() || !st.isDirectory()) return { moved: [], error: `${arch} is not a plain folder, transcript left in place` };
  } catch (e) { return { moved: [], error: e.message }; }
  const base = [ymd(opts.now || new Date()), String(name || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 64), sid, 'closed'].filter(Boolean).join('_');
  let stem = opts.stem || base;
  for (let i = 2; !opts.stem && (there(path.join(arch, stem + '.jsonl')) || there(path.join(arch, stem))); i++) stem = `${base}-${i}`;
  const moved = [];
  for (const from of todo) {
    const to = path.join(arch, from === file ? stem + '.jsonl' : stem);
    if (there(to)) return { moved, stem, error: `${to} already exists, ${from} left in place` };
    try { fs.renameSync(from, to); moved.push(to); } catch (e) { return { moved, stem, error: e.message }; }
  }
  return { moved, stem };
}

module.exports = { getPrompt, configDir, transcriptPath, isInterrupted, transcriptExists, archiveTranscript };
