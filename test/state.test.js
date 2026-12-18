const env = require('./_env');
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const S = require('../src/main/state');

test('a 0.1 desk.json moves its layout into window 1 and keeps the preferences', () => {
  fs.writeFileSync(S.FILE, JSON.stringify({ sessions: [], ui: { theme: 'light', current: 'pc:F:\a', views: { 'pc:F:\a': { n: 2, slots: ['x', 'y'] } }, nav: 'projects', sidebar: { w: 280 }, termFont: 15 } }));
  const s = S.load();
  assert.deepStrictEqual(Object.keys(s.ui).sort(), ['termFont', 'theme']);
  assert.strictEqual(s.windows.length, 1);
  assert.strictEqual(s.windows[0].wid, 1);
  assert.strictEqual(s.windows[0].current, 'pc:F:\a');
  assert.deepStrictEqual(s.windows[0].views['pc:F:\a'].slots, ['x', 'y']);
  assert.strictEqual(s.windows[0].sidebar.w, 280);
});

test('an empty state still gets one window', () => {
  try { fs.unlinkSync(S.FILE); } catch { /* none */ }
  const s = S.load();
  assert.strictEqual(s.windows.length, 1);
  assert.deepStrictEqual(s.windows[0].views, {});
});

test('saved windows are renumbered from 1 in order', () => {
  const s = S.migrate({ ui: {}, windows: [{ wid: 4, current: 'a' }, { wid: 9, current: 'b' }] });
  assert.deepStrictEqual(s.windows.map(w => [w.wid, w.current]), [[1, 'a'], [2, 'b']]);
});

test('a window saving its ui splits layout from preferences', () => {
  const s = S.migrate({ ui: { theme: 'dark' }, windows: [{ wid: 1, current: 'a' }, { wid: 2, current: 'b' }] });
  const changed = S.mergeUi(s, 2, { theme: 'dark', current: 'c', views: { c: { n: 1 } } });
  assert.strictEqual(changed, false);
  assert.strictEqual(s.windows[0].current, 'a');
  assert.strictEqual(s.windows[1].current, 'c');
  assert.strictEqual(s.ui.current, undefined);
  assert.strictEqual(S.mergeUi(s, 1, { theme: 'light', current: 'a' }), true);
  assert.strictEqual(s.ui.theme, 'light');
});

test('each window starts from the shared preferences and its own layout', () => {
  const s = S.migrate({ ui: { theme: 'light' }, windows: [{ wid: 1, current: 'a' }, { wid: 2, current: 'b', nav: 'home' }] });
  assert.deepStrictEqual(S.uiFor(s, 2), { theme: 'light', current: 'b', nav: 'home', views: {} });
  assert.strictEqual(S.uiFor(s, 1).current, 'a');
});

test('the save carries the windows', async () => {
  const s = S.migrate({ ui: {}, sessions: [], extraProjects: [], windows: [{ wid: 1, current: 'a', bounds: { x: 1, y: 2, width: 900, height: 600 } }] });
  S.saveNow(s);
  const back = JSON.parse(fs.readFileSync(S.FILE, 'utf8'));
  assert.strictEqual(back.windows[0].bounds.width, 900);
});

test('a new project name is one plain folder that does not exist yet', () => {
  const root = path.join(env.root, 'projects');
  fs.mkdirSync(path.join(root, 'taken'), { recursive: true });
  assert.strictEqual(S.checkProjectName('my-app', root), null);
  for (const bad of ['', '  ', '..', '..\\x', 'a/b', 'con', 'COM1', 'nul.txt', 'x.', 'a:b', 'taken']) assert.ok(S.checkProjectName(bad, root), bad);
  assert.match(S.checkProjectName('ok', null), /projects folder/);
});

test('a rename is one trimmed line of at most 40 characters', () => {
  assert.strictEqual(S.cleanTitle('  webhook\nretries\t ', 'api-1a'), 'webhook retries');
  assert.strictEqual(S.cleanTitle('x'.repeat(60), 'api-1a').length, 40);
  assert.strictEqual(S.cleanTitle('', 'api-1a'), '');
  assert.strictEqual(S.cleanTitle(null, 'api-1a'), '');
});

test('renaming to the real name clears the label', () => {
  assert.strictEqual(S.cleanTitle(' api-1a ', 'api-1a'), '');
});

test('a renamed session keeps its real name on disk next to the label', async () => {
  const s = S.migrate({ ui: {}, extraProjects: [], sessions: [{ id: 'i', machine: 'pc', project: 'F:\\a', account: 1, kind: 'claude', name: 'a-1a', sid: 's', cwd: 'F:\\a', tag: 't', order: 1, title: 'webhook retries' }] });
  S.saveNow(s);
  const back = JSON.parse(fs.readFileSync(S.FILE, 'utf8')).sessions[0];
  assert.strictEqual(back.name, 'a-1a');
  assert.strictEqual(back.title, 'webhook retries');
});

test('a new window opens on the same project with as many panes, all empty', () => {
  const sizes = { 8: { r: [0.6, 0.4], c: [[0.25, 0.25, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25]] }, 2: { r: [1], c: [[0.5, 0.5]] } };
  const from = { wid: 1, current: 'pc:F:\\a', nav: 'projects', stack: false, views: { 'pc:F:\\a': { n: 8, slots: ['1', '2', '3', '4', '5', '6', '7', '8'], focus: 5, sizes }, 'pc:F:\\b': { n: 2, slots: ['9'] } } };
  const o = S.freshWindow(from);
  assert.strictEqual(o.current, 'pc:F:\\a');
  assert.strictEqual(o.nav, 'projects');
  assert.deepStrictEqual(Object.keys(o.views), ['pc:F:\\a']);
  const v = o.views['pc:F:\\a'];
  assert.strictEqual(v.n, 8);
  assert.deepStrictEqual(v.slots, Array(8).fill(null));
  assert.strictEqual(v.focus, 0);
  assert.deepStrictEqual(v.sizes, { 8: sizes[8] });
  v.sizes[8].r[0] = 0.9;
  assert.strictEqual(from.views['pc:F:\\a'].sizes[8].r[0], 0.6, 'the old window keeps its own sizes');
  assert.deepStrictEqual(from.views['pc:F:\\a'].slots, ['1', '2', '3', '4', '5', '6', '7', '8'], 'nothing leaves the old window');
});

test('a new window counts the panes a maximised layout will come back to', () => {
  const o = S.freshWindow({ current: 'k', views: { k: { n: 1, slots: ['x'], restore: { n: 6, slots: ['x', 'y'], focus: 1 } } } });
  assert.strictEqual(o.views.k.n, 6);
  assert.strictEqual(o.views.k.restore, undefined);
});

test('a new window takes the project it is asked for, else Home', () => {
  assert.deepStrictEqual(S.freshWindow({ current: 'a', views: { b: { n: 3 } } }, 'b').views.b.n, 3);
  assert.deepStrictEqual(S.freshWindow({ current: 'a', views: {} }, 'c').views.c.n, 1);
  assert.deepStrictEqual(S.freshWindow({ nav: 'home', views: {} }), { nav: 'home' });
  assert.deepStrictEqual(S.freshWindow(null), { nav: 'home' });
  assert.strictEqual(S.freshWindow({ current: 'k', views: { k: { n: 40 } } }).views.k.n, 8);
});
