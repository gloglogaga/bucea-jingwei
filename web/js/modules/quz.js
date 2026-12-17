/* ============================================================
 * 模块：知识自测（7 题单选 + 即时解析 + 成绩记录）
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.quiz = (function () {
  const util = YZ.util;

  function mount(view) {
    const questions = YZ.data.campus.quiz;
    let i = 0, score = 0, answered = false;
    let results = []; // {chosen, right}

    function render() {
      const q = questions[i];
      const dots = questions.map(function (_, k) {
        let c = '';
        if (k < results.length) c = results[k].right ? 'ok' : 'no';
        else if (k === i) c = 'on';
        return `<i class="${c}"></i>`;
      }).join('');
      view.innerHTML = `
        <div class="page-head">
          <div>
            <div class="eyebrow">SELF TEST · 知识自测</div>
            <h1>实训要点自测 <small>7 道单选 · 紧扣全站仪认知与操作流程</small></h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <span class="chip amber">历史最佳：<b id="bestChip" class="mono">—</b></span>
          </div>
        </div>
        <div class="quiz-wrap">
          <div class="quiz-progress">${dots}</div>
          <div class="panel quiz-card">
            <div class="eyebrow" style="margin-bottom:8px">第 ${i + 1} 题 / 共 ${questions.length} 题　·　当前得分 ${score}</div>
            <h2>${q.q}</h2>
            <div class="quiz-opts" id="quizOpts">
              ${q.opts.map(function (o, k) {
                return `<button class="quiz-opt" data-k="${k}"><i>${'ABCD'[k]}</i><span>${o}</span></button>`;
              }).join('')}
            </div>
            <div id="quizFeedback" style="display:none;margin-top:16px">
              <div class="quiz-tip" id="quizTip"></div>
              <div style="display:flex;justify-content:flex-end;margin-top:14px">
                <button class="btn btn-primary" id="btnQuizNext">${i === questions.length - 1 ? '查看成绩 →' : '下一题 →'}</button>
              </div>
            </div>
          </div>
        </div>`;
      const best = YZ.store.get('quizBest', null);
      view.querySelector('#bestChip').textContent = best === null ? '—' : best + '%';

      const optEls = Array.from(view.querySelectorAll('.quiz-opt'));
      optEls.forEach(function (el) {
        el.addEventListener('click', function () {
          if (answered) return;
          answered = true;
          const k = parseInt(el.dataset.k, 10);
          const right = k === q.ans;
          if (right) score++;
          results.push({ chosen: k, right: right });
          optEls[q.ans].classList.add('right');
          if (!right) optEls[k].classList.add('wrong');
          optEls.forEach(function (x) { x.disabled = true; });
          const fb = view.querySelector('#quizFeedback');
          fb.style.display = 'block';
          view.querySelector('#quizTip').innerHTML = (right ? '✅ <b>回答正确！</b> ' : '❌ <b>回答错误，正确答案是 ' + 'ABCD'[q.ans] + '。</b> ') + q.tip;
        });
      });
      const nextBtn = view.querySelector('#btnQuizNext');
      if (nextBtn) nextBtn.addEventListener('click', function () {
        if (i === questions.length - 1) finish();
        else { i++; answered = false; render(); }
      });
    }

    function finish() {
      const pct = Math.round(score / questions.length * 100);
      const best = YZ.store.get('quizBest', null);
      const newBest = best === null || pct > best;
      if (newBest) YZ.store.set('quizBest', pct);
      const level = pct === 100 ? '满分！可以独立上岗实训啦 🎉' : pct >= 85 ? '掌握扎实，再巩固一下错题即可。' : pct >= 60 ? '基本掌握，建议回看对应的步骤与部件讲解。' : '建议重新学习“全站仪认知”和“实操训练”后再测一次。';
      view.innerHTML = `
        <div class="page-head">
          <div>
            <div class="eyebrow">SELF TEST · 成绩单</div>
            <h1>知识自测成绩 <small>7 道单选 · 即时解析</small></h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <span class="chip amber">历史最佳：<b class="mono">${newBest ? pct : best}%</b></span>
            ${newBest ? '<span class="chip green">🎉 新纪录</span>' : ''}
          </div>
        </div>
        <div class="quiz-wrap">
          <div class="quiz-progress">${results.map(function (r) { return `<i class="${r.right ? 'ok' : 'no'}"></i>`; }).join('')}</div>
          <div class="panel quiz-card quiz-result">
            <div class="score">${pct}%</div>
            <h2>答对 ${score} / ${questions.length} 题</h2>
            <p class="muted" style="margin:0 0 20px">${level}</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              <button class="btn btn-primary" id="btnRetry">🔄 再测一次</button>
              <a class="btn btn-ghost" href="#/steps">回到实操训练</a>
              <a class="btn btn-ghost" href="#/instrument">复习仪器部件</a>
            </div>
          </div>
          <div class="panel" style="padding:20px 24px;margin-top:16px">
            <h3 style="margin:0 0 12px;font-size:16px">错题回顾</h3>
            ${results.some(function (r) { return !r.right; }) ? results.map(function (r, k) {
              if (r.right) return '';
              const q = questions[k];
              return `<div style="padding:12px 0;border-top:1px solid var(--line)">
                <div style="font-size:14px;margin-bottom:6px"><b>${k + 1}.</b> ${q.q}</div>
                <div style="font-size:13px" class="bad">你的选择：${'ABCD'[r.chosen]}. ${q.opts[r.chosen]}</div>
                <div style="font-size:13px" class="good">正确答案：${'ABCD'[q.ans]}. ${q.opts[q.ans]}</div>
                <div class="quiz-tip" style="margin-top:8px">💡 ${q.tip}</div>
              </div>`;
            }).join('') : '<div class="muted" style="font-size:13.5px">本次全部答对，没有错题。</div>'}
          </div>
        </div>`;
      view.querySelector('#btnRetry').addEventListener('click', function () {
        i = 0; score = 0; answered = false; results = []; render();
      });
      util.toast(newBest ? '新纪录：' + pct + '%！' : '本次得分：' + pct + '%', pct >= 60 ? 'good' : '');
    }

    render();
  }

  function unmount() { YZ.audio.stop(true); }
  return { mount: mount, unmount: unmount };
})();