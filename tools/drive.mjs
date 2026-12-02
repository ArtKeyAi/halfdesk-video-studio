// Drives a Dashagent test instance over DevTools, for the import and onboarding checks.
// node tools/drive.mjs <port> targets
// node tools/drive.mjs <port> eval <target-url-part> <js>
// node tools/drive.mjs <port> click <target-url-part> <visible text>     (clicks the smallest element with that text)
// node tools/drive.mjs <port> type <target-url-part> <text>
// node tools/drive.mjs <port> key <target-url-part> <key> [ctrl|shift|alt]
// node tools/drive.mjs <port> shot <target-url-part> <file.png>
import { writeFileSync } from 'node:fs';

const [port, command, part = '', ...rest] = process.argv.slice(2);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
if (command === 'targets') {
  for (const t of list) console.log(`${t.type}\t${t.url.slice(0, 120)}\t${t.title.slice(0, 60)}`);
  process.exit(0);
}
const target = list.find((t) => t.url.includes(part) && t.webSocketDebuggerUrl) ?? null;
if (!target) {
  console.error(`No target with "${part}" in its URL.`);
  process.exit(2);
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let id = 0;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const n = ++id;
    pending.set(n, resolve);
    socket.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const KEYS = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowDown: 40, ArrowUp: 38 };
try {
  if (command === 'eval') {
    console.log(JSON.stringify(await evaluate(rest.join(' ')), null, 1));
  } else if (command === 'click') {
    const text = rest.join(' ');
    const result = await evaluate(`(() => {
      const want = ${JSON.stringify(text)}.toLowerCase();
      const all = [...document.querySelectorAll('button, a, [role=button], [role=menuitem], [role=tab], [role=option], label, li, span, div')];
      const hits = all.filter((el) => el.offsetParent !== null && (el.innerText || el.getAttribute('aria-label') || '').trim().toLowerCase() === want);
      const pick = hits.sort((a, b) => a.innerText.length - b.innerText.length)[0];
      if (!pick) return 'not found';
      const clickable = pick.closest('button, a, [role=button], [role=menuitem], [role=tab], [role=option]') ?? pick;
      clickable.click();
      return 'clicked ' + clickable.tagName + ' ' + (clickable.innerText || '').slice(0, 40);
    })()`);
    console.log(result);
  } else if (command === 'type') {
    await send('Input.insertText', { text: rest.join(' ') });
    console.log('typed');
  } else if (command === 'key') {
    const [key, modifier] = rest;
    const modifiers = modifier === 'ctrl' ? 2 : modifier === 'shift' ? 8 : modifier === 'alt' ? 1 : 0;
    const code = KEYS[key] ?? key.toUpperCase().charCodeAt(0);
    const base = { key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers };
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    if (key.length === 1 && !modifiers) await send('Input.dispatchKeyEvent', { type: 'char', text: key, ...base });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    console.log('pressed', key, modifier ?? '');
  } else if (command === 'shot') {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(rest[0], Buffer.from(r.result.data, 'base64'));
    console.log('saved', rest[0]);
  }
} finally {
  socket.close();
}
