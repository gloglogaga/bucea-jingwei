// 开发辅助：通过 Chrome DevTools Protocol 检查页面运行时错误 / 控制台输出 / 截图
// 用法: node cdp_probe.mjs <url> [screenshot.png] [waitMs] [--eval=js]
const url = process.argv[2];
const shot = process.argv[3] && process.argv[3] !== '-' ? process.argv[3] : null;
const waitMs = parseInt(process.argv[4] || '4500', 10);
const evalArg = process.argv.find(a => a.startsWith('--eval='));
const PORT = process.env.CDP_PORT || 9333;
import fs from 'node:fs';

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find(t => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map(); const logs = [];
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      logs.push('EXCEPTION: ' + (d.exception && d.exception.description ? d.exception.description : d.text) + ' @' + (d.url || '') + ':' + d.lineNumber);
    }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
      logs.push('CONSOLE.' + m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
    }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('LOG: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: parseInt(process.env.VW || '1680', 10), height: parseInt(process.env.VH || '1050', 10), deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'about:blank' });
  await new Promise(r => setTimeout(r, 250));
  const bust = url.replace('#', (url.includes('?') ? '&' : '?') + '_t=' + Date.now() + '#');
  await send('Page.navigate', { url: bust });
  await new Promise(r => setTimeout(r, waitMs));
  if (evalArg) {
    const expr = decodeURIComponent(evalArg.slice(7));
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    console.log('EVAL:', JSON.stringify(r.result && r.result.value !== undefined ? r.result.value : r.result));
  }
  if (shot) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(shot, Buffer.from(r.data, 'base64'));
    console.log('SHOT:', shot);
  }
  console.log(logs.length ? logs.join('\n') : 'NO_ERRORS');
  ws.close();
}
main().catch(e => { console.error('PROBE_FAIL', e.message); process.exit(1); });