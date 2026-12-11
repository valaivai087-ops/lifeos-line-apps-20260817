(() => {
  const section = document.getElementById('lifeos-extra-quiz');
  const questions = JSON.parse(section.querySelector('script').textContent);
  const start = section.querySelector('button');
  const form = section.querySelector('form');
  const result = section.querySelector('output');
  const shuffle = values => {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  let attemptId;
  start.onclick = () => {
    if (!window.LifeOSGrades) {
      result.textContent = '成績功能尚未載入，請重新整理頁面再試。';
      return;
    }
    if (!LifeOSGrades.require()) return;
    attemptId = LifeOSGrades.newId();
    result.replaceChildren();
    result.removeAttribute('data-lg-score');
    form.replaceChildren();
    for (const [index, [prompt, ...choices]] of questions.entries()) {
      const field = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = (index + 1) + '. ' + prompt;
      field.append(legend);
      for (const value of shuffle(choices.slice(0, 3))) {
        const label = document.createElement('label');
        const option = document.createElement('input');
        Object.assign(option, {type: 'radio', name: 'q' + index, value, required: true});
        label.append(option, document.createTextNode(' ' + value));
        field.append(label);
      }
      form.append(field);
    }
    const submit = document.createElement('button');
    submit.textContent = '交卷並查看解析';
    form.append(submit);
    form.hidden = false;
    start.hidden = true;
    form.querySelector('input').focus();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (!attemptId || !LifeOSGrades.require()) return;
    const answers = new FormData(form);
    if (questions.some((_, i) => !answers.has('q' + i))) return;
    const id = attemptId;
    attemptId = null;
    let correct = 0;
    questions.forEach(([, answer, , , explanation], i) => {
      const right = answers.get('q' + i) === answer;
      if (right) correct++;
      const note = document.createElement('p');
      note.textContent = (right ? '答對。' : '答錯。') + '正解 ' + answer + '。' + explanation;
      form.children[i].append(note);
      form.children[i].disabled = true;
    });
    form.querySelector('button').disabled = true;
    result.textContent = '本次得分 ' + correct + ' / ' + questions.length;
    result.setAttribute('data-lg-score', '');
    LifeOSGrades.stamp();
    start.textContent = '再做一次';
    start.hidden = false;
    LifeOSGrades.record({id, unit: section.dataset.unit, correct, total: questions.length});
  };
  if (location.hash === '#lifeos-extra-quiz') section.scrollIntoView();
})();
