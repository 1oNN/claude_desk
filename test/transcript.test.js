const env = require('./_env');
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const alliance = require('../src/main/alliance');

const sid = '0f3c2a9e-1111-4c4c-8888-123456789abc';
const cwd = path.join(env.root, 'proj');
const day = new Date(2026, 11, 13, 19, 30);
function seed(id = sid) {
  const file = alliance.transcriptPath(0, cwd, id), dir = file.slice(0, -6);
  fs.mkdirSync(path.join(dir, 'subagents'), { recursive: true });
  fs.writeFileSync(file, '{"type":"user"}\n');
  fs.writeFileSync(path.join(dir, 'subagents', 'a.jsonl'), '{}\n');
  return { file, dir, arch: path.join(path.dirname(file), '_archive') };
}

test('archiveTranscript moves the transcript and its folder into _archive beside them, nothing else', () => {
  const { file, dir, arch } = seed();
  const other = path.join(path.dirname(file), 'other.jsonl'); fs.writeFileSync(other, '{}\n');
  const r = alliance.archiveTranscript(0, cwd, sid, 'web-3a', { now: day });
  const stem = `2026-12-13_web-3a_${sid}_closed`;
  assert.strictEqual(r.error, undefined);
  assert.deepStrictEqual(r.moved, [path.join(arch, stem + '.jsonl'), path.join(arch, stem)]);
  assert.ok(!fs.existsSync(file) && !fs.existsSync(dir));
  assert.strictEqual(fs.readFileSync(path.join(arch, stem + '.jsonl'), 'utf8'), '{"type":"user"}\n');
  assert.ok(fs.existsSync(path.join(arch, stem, 'subagents', 'a.jsonl')));
  assert.ok(fs.existsSync(other));
});

test('a second archive under the same name gets a number and overwrites nothing', () => {
  const id = '1f3c2a9e-2222-4c4c-8888-123456789abc';
  const { arch } = seed(id);
  const first = alliance.archiveTranscript(0, cwd, id, 'web-3a', { now: day });
  seed(id);
  const r = alliance.archiveTranscript(0, cwd, id, 'web-3a', { now: day });
  assert.strictEqual(r.error, undefined);
  assert.strictEqual(r.moved[0], path.join(arch, `2026-12-13_web-3a_${id}_closed-2.jsonl`));
  assert.ok(fs.existsSync(first.moved[0]) && fs.existsSync(r.moved[0]));
});

test('a retry with the stem it was given finishes a half-done move under the same name', () => {
  const id = '2f3c2a9e-3333-4c4c-8888-123456789abc';
  const { file, dir, arch } = seed(id);
  const stem = `2026-12-13_web-3a_${id}_closed`;
  fs.mkdirSync(arch, { recursive: true });
  fs.renameSync(file, path.join(arch, stem + '.jsonl'));
  const r = alliance.archiveTranscript(0, cwd, id, 'web-3a', { now: day, stem });
  assert.strictEqual(r.error, undefined);
  assert.deepStrictEqual(r.moved, [path.join(arch, stem)]);
  assert.ok(!fs.existsSync(dir));
});

test('a link inside the folder moves as a link, and its target stays where it was', () => {
  const id = '3f3c2a9e-4444-4c4c-8888-123456789abc';
  const { dir, arch } = seed(id);
  const outside = path.join(env.root, 'keep'); fs.mkdirSync(outside, { recursive: true }); fs.writeFileSync(path.join(outside, 'x'), 'x');
  fs.symlinkSync(outside, path.join(dir, 'subagents', 'j'), 'junction');
  const r = alliance.archiveTranscript(0, cwd, id, 'web-3a', { now: day });
  assert.strictEqual(r.error, undefined);
  const moved = path.join(arch, `2026-12-13_web-3a_${id}_closed`, 'subagents', 'j');
  assert.ok(fs.lstatSync(moved).isSymbolicLink());
  assert.ok(fs.existsSync(path.join(outside, 'x')));
});

test('an _archive that is a link is refused and the transcript stays in place', () => {
  const sub = path.join(env.root, 'proj2');
  const id = '4f3c2a9e-5555-4c4c-8888-123456789abc';
  const file = alliance.transcriptPath(0, sub, id);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{}\n');
  const elsewhere = path.join(env.root, 'elsewhere'); fs.mkdirSync(elsewhere, { recursive: true });
  fs.symlinkSync(elsewhere, path.join(path.dirname(file), '_archive'), 'junction');
  const r = alliance.archiveTranscript(0, sub, id, 'web-3a', { now: day });
  assert.match(r.error, /not a plain folder/);
  assert.deepStrictEqual(r.moved, []);
  assert.ok(fs.existsSync(file));
  assert.deepStrictEqual(fs.readdirSync(elsewhere), []);
});

test('no transcript on disk moves nothing and is not an error', () => {
  const r = alliance.archiveTranscript(0, cwd, '5f3c2a9e-6666-4c4c-8888-123456789abc', 'web-3a', { now: day });
  assert.deepStrictEqual(r, { moved: [] });
});

test('a missing or odd session id, or an odd name, cannot lead outside the archive', () => {
  assert.deepStrictEqual(alliance.archiveTranscript(0, cwd, '../..', 'x').moved, []);
  assert.deepStrictEqual(alliance.archiveTranscript(0, cwd, '', 'x').moved, []);
  const id = '6f3c2a9e-7777-4c4c-8888-123456789abc';
  const { arch } = seed(id);
  const r = alliance.archiveTranscript(0, cwd, id, '..\\..\\evil/name', { now: day });
  assert.strictEqual(path.dirname(r.moved[0]), arch);
  assert.strictEqual(path.basename(r.moved[0]), `2026-12-13_....evilname_${id}_closed.jsonl`);
});

test('nothing in Desk can erase a transcript any more', () => {
  assert.strictEqual(alliance.deleteTranscript, undefined);
  const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main', 'main.js'), 'utf8');
  const al = fs.readFileSync(path.join(__dirname, '..', 'src', 'main', 'alliance.js'), 'utf8');
  assert.doesNotMatch(main, /deleteTranscript/);
  assert.doesNotMatch(al, /rmSync|unlinkSync/);
});
