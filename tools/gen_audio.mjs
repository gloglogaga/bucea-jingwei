// 批量生成讲解音频：读取 web/js/data 下的讲解文案 → 调用本地 VoiceStudio(OmniVoice) 克隆音色 → 输出 MP3
// 用法: node gen_audio.mjs [--force] [--only=parts|steps|pano|tips|intro]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'web');
const API = process.env.VS_API || 'http://127.0.0.1:3900/v1/audio/speech';
const FORCE = process.argv.includes('--force');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);

// 加载数据文件（与网页共用同一份数据，避免文案不一致）
globalThis.window = globalThis;
globalThis.YZ = { data: {} };
for (const f of ['appData.js', 'instrumentData.js', 'stepsData.js', 'panoramaData.js', 'campusData.js']) {
  (0, eval)(fs.readFileSync(path.join(WEB, 'js/data', f), 'utf8'));
}
const D = globalThis.YZ.data;
const V = D.voices;
const INTRO_TEXT = '欢迎来到BUCEA-经纬，测绘仪器虚拟仿真实训平台。我是大黑塔，今天就由我带你逛逛咱们北建大的仿真校园，一起把全站仪练明白。';

const items = [];
function add(group, rel, voice, text) {
  items.push({ group, rel, voice: V[voice].id, voiceName: V[voice].name, text: text.replace(/\s+/g, ' ').trim() });
}
add('intro', 'assets/audio/intro.mp3', 'herta', INTRO_TEXT);
D.instrumentParts.forEach(p => add('parts', p.audio, 'ratio', p.narration));
D.steps.forEach(s => add('steps', s.audio, 'ruanmei', s.narration));
D.panoramas.forEach(s => {
  add('pano', s.audio, 'herta', s.narration);
  (s.hotspots || []).forEach(h => add('pano', h.audio, 'herta', h.narration));
});
D.tips.forEach(t => add('tips', t.audio, 'silver', t.text));

const list = ONLY ? items.filter(i => i.group === ONLY) : items;
console.log(`[gen_audio] 计划生成 ${list.length} 条（共 ${items.length} 条），force=${FORCE}`);

async function synth(item) {
  const body = JSON.stringify({ model: 'tts-1', input: item.text, voice: item.voice, response_format: 'mp3', language: 'zh' });
  let lastErr = '';
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 300000);
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) { lastErr = `HTTP ${res.status} ${(await res.text()).slice(0, 160)}`; throw new Error(lastErr); }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2000) { lastErr = `audio too small (${buf.length}B)`; throw new Error(lastErr); }
      const out = path.join(WEB, item.rel);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      return { ok: true, size: buf.length };
    } catch (e) {
      lastErr = e.name === 'AbortError' ? 'timeout(300s)' : (e.cause && e.cause.code ? e.cause.code : e.message);
      console.log(`  ! [${item.rel}] 第 ${attempt} 次失败: ${lastErr}`);
      await new Promise(r => setTimeout(r, 2500 * attempt));
    }
  }
  return { ok: false, err: lastErr };
}

let ok = 0, skip = 0, fail = 0, totalBytes = 0;
const failed = [];
const t0 = Date.now();
for (let idx = 0; idx < list.length; idx++) {
  const item = list[idx];
  const out = path.join(WEB, item.rel);
  if (!FORCE && fs.existsSync(out) && fs.statSync(out).size > 2000) { skip++; console.log(`[${idx + 1}/${list.length}] 跳过（已存在） ${item.rel}`); continue; }
  const ts = Date.now();
  const r = await synth(item);
  if (r.ok) { ok++; totalBytes += r.size; console.log(`[${idx + 1}/${list.length}] ✓ ${item.rel} (${(r.size / 1024).toFixed(0)} KB, ${((Date.now() - ts) / 1000).toFixed(1)}s, ${item.voiceName})`); }
  else { fail++; failed.push(item); console.log(`[${idx + 1}/${list.length}] ✗ ${item.rel} — ${r.err}`); }
}
console.log(`[gen_audio] 完成：成功 ${ok}，跳过 ${skip}，失败 ${fail}，总大小 ${(totalBytes / 1048576).toFixed(2)} MB，用时 ${((Date.now() - t0) / 1000).toFixed(0)}s`);
if (failed.length) { console.log('失败列表：' + failed.map(f => f.rel).join(', ')); process.exitCode = 1; }