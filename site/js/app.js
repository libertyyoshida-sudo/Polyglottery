// UI層。動的な文字列は必ず textContent で挿入する（innerHTML 禁止: scripts/check-static.mjs で検査）。
import { LANGS, itemsFor, ITEM_COUNT, PASSAGES, PATTERNS, OUTPUT_PROMPTS } from './data.js';
import { newCard, review, pickDue, isMastered } from './srs.js';
import { buildMenu, STEP_LABELS, dayKey, streak, estimatedCoverage } from './plan.js';
import { load, save, emptyState } from './store.js';

const root = document.getElementById('app');
// localStorage へのアクセス自体が例外になる環境（ストレージ拒否設定など）ではメモリ上で動かす
function getStorage() {
  try {
    return window.localStorage;
  } catch {
    const mem = new Map();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  }
}
const storage = getStorage();
let state = load(storage);
const persist = () => save(storage, state);

// ---- DOM helper ----
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const render = (...nodes) => {
  root.replaceChildren(...nodes);
  root.focus();
};

// ---- 音声（ブラウザ内蔵の音声合成。外部通信なし） ----
const canSpeak = 'speechSynthesis' in window;
function speak(text, rate = 1) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS[state.lang].speech;
  u.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(u.lang.slice(0, 2)));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}
const playBtn = (text, rate = 1, label = '▶ 聞く') =>
  h('button', { class: 'btn ghost', type: 'button', onclick: () => speak(text, rate), disabled: !canSpeak }, label);

// ---- 集計 ----
function stats() {
  const cards = state.cards[state.lang];
  const learned = Object.keys(cards).length;
  const mastered = Object.values(cards).filter(isMastered).length;
  return { learned, mastered, streak: streak(state.days, new Date()) };
}

// ---- 画面: ホーム ----
function home() {
  const s = stats();
  const langPicker = h(
    'div',
    { class: 'langs', role: 'radiogroup', 'aria-label': '学習する言語' },
    Object.entries(LANGS).map(([code, { label }]) =>
      h(
        'button',
        {
          type: 'button',
          role: 'radio',
          'aria-checked': String(state.lang === code),
          class: `chip ${state.lang === code ? 'on' : ''}`,
          onclick: () => {
            state.lang = code;
            persist();
            home();
          },
        },
        label,
      ),
    ),
  );
  const coverage = Math.round(estimatedCoverage(s.mastered) * 1000) / 10;
  render(
    h('section', { class: 'card hero' },
      h('p', { class: 'eyebrow' }, '今日のメニュー'),
      h('h2', {}, '時間を選ぶだけ。迷う時間はゼロ。'),
      langPicker,
      h('div', { class: 'menu' },
        [5, 15, 25].map((m) =>
          h('button', { type: 'button', class: 'btn menu-btn', onclick: () => startSession(m) },
            h('strong', {}, `${m}分`),
            h('span', {}, buildMenu(m).map((st) => STEP_LABELS[st.kind]).join(' → ')),
          ),
        ),
      ),
      h('p', { class: 'hint' }, '5分だけでも連続日数は途切れません（最小5分ルール）。'),
    ),
    h('section', { class: 'grid' },
      stat('連続日数', `${s.streak}日`),
      stat('学習中', `${s.learned} / ${ITEM_COUNT}`),
      stat('定着（21日以上）', `${s.mastered}`),
      stat('推定カバー率', `${coverage}%`, '習得語数からの目安'),
    ),
    h('section', { class: 'card' },
      h('h3', {}, 'フレーズの「型」'),
      h('p', { class: 'hint' }, '単語を差し替えて使い回すと、少ない暗記で言える文が増えます。'),
      h('ul', { class: 'patterns' },
        PATTERNS.map((p) => h('li', {}, h('span', { class: 'ja' }, p.ja), h('span', { class: 'tl', lang: state.lang }, p[state.lang]), playBtn(p[state.lang].replace('___', ''), 0.9, '▶'))),
      ),
    ),
  );
}
const stat = (label, value, note) =>
  h('div', { class: 'card stat' }, h('span', { class: 'label' }, label), h('strong', {}, value), note ? h('small', {}, note) : null);

// ---- セッション ----
let session = null;

function startSession(minutes) {
  session = { steps: buildMenu(minutes), index: 0, minutes };
  showStep();
}

function nextStep() {
  session.index += 1;
  if (session.index >= session.steps.length) finish();
  else showStep();
}

function stepHeader() {
  const { steps, index } = session;
  return h('div', { class: 'steps', 'aria-label': '進行状況' },
    steps.map((s, i) =>
      h('span', { class: `step ${i < index ? 'done' : i === index ? 'now' : ''}`, 'aria-current': i === index ? 'step' : false },
        `${i + 1}. ${STEP_LABELS[s.kind]}（${s.minutes}分）`),
    ),
  );
}

function showStep() {
  const step = session.steps[session.index];
  ({ srs: srsStep, input: inputStep, shadow: shadowStep, output: outputStep })[step.kind]();
}

function srsStep() {
  const items = itemsFor(state.lang);
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const cards = state.cards[state.lang];
  const queue = pickDue(items.map((i) => i.id), cards, Date.now());
  let pos = 0;

  const showCard = () => {
    if (pos >= queue.length) {
      render(stepHeader(), h('section', { class: 'card center' },
        h('h2', {}, '復習はここまで'), h('p', {}, `${queue.length}枚を復習しました。`),
        h('button', { type: 'button', class: 'btn', onclick: nextStep }, '次へ')));
      return;
    }
    const item = byId[queue[pos]];
    const tl = h('p', { class: 'big tl', lang: state.lang, hidden: true }, item.text);
    const ja = h('p', { class: 'ja', hidden: true }, item.ja);
    const rate = (r) => {
      const now = Date.now();
      cards[item.id] = review(cards[item.id] || newCard(now), r, now);
      persist();
      if (r === 'again') queue.push(item.id); // その場でもう一度
      pos += 1;
      showCard();
    };
    const ratings = h('div', { class: 'ratings', hidden: true },
      [['again', 'もう一度'], ['hard', '難しい'], ['good', 'できた'], ['easy', '簡単']].map(([r, label]) =>
        h('button', { type: 'button', class: `btn rate ${r}`, onclick: () => rate(r) }, label)),
    );
    render(stepHeader(), h('section', { class: 'card center' },
      h('p', { class: 'eyebrow' }, `${pos + 1} / ${queue.length}　${cards[item.id] ? '復習' : '新しいカード'}`),
      h('p', { class: 'hint' }, 'まず聞いて、意味がわかるか確かめよう。'),
      playBtn(item.text, 1), tl, ja,
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { tl.hidden = false; } }, '文字を見る'),
        h('button', { type: 'button', class: 'btn', onclick: (e) => { tl.hidden = false; ja.hidden = false; ratings.hidden = false; e.currentTarget.hidden = true; } }, '答えを見る'),
      ),
      ratings,
    ));
    if (!cards[item.id] || pos === 0) speak(item.text);
  };
  showCard();
}

function inputStep() {
  const lines = PASSAGES[state.lang];
  const jaLines = lines.map((_, i) => h('span', { class: 'ja small', hidden: true }, PASSAGES.ja[i]));
  render(stepHeader(), h('section', { class: 'card' },
    h('h2', {}, '理解できるインプット'),
    h('p', { class: 'hint' }, '知っている語が95%以上の短文です。まず全体を聞き、次に1文ずつ。'),
    h('div', { class: 'row' },
      playBtn(lines.join(' '), 0.9, '▶ 全文を聞く'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => jaLines.forEach((el) => { el.hidden = !el.hidden; }) }, '日本語訳の表示切替'),
    ),
    h('ol', { class: 'passage' }, lines.map((l, i) => h('li', {}, h('span', { class: 'tl', lang: state.lang }, l), playBtn(l, 0.9, '▶'), jaLines[i]))),
    h('button', { type: 'button', class: 'btn', onclick: nextStep }, '次へ'),
  ));
}

function shadowStep() {
  const lines = PASSAGES[state.lang].slice(1, 5);
  let ok = 0;
  const counter = h('p', { class: 'hint' }, '');
  const update = () => { counter.textContent = `言えた文: ${ok} / ${lines.length}`; };
  update();
  render(stepHeader(), h('section', { class: 'card' },
    h('h2', {}, 'シャドーイング'),
    h('p', { class: 'hint' }, '0.8倍速で聞きながら重ねて声に出し、慣れたら等速で。モックでは自己評価です（本番は音声認識で採点）。'),
    h('ul', { class: 'shadow' }, lines.map((l) => {
      const mark = h('button', { type: 'button', class: 'btn ghost', 'aria-pressed': 'false', onclick: (e) => {
        const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
        e.currentTarget.setAttribute('aria-pressed', String(on));
        ok += on ? 1 : -1;
        update();
      } }, '言えた');
      return h('li', {}, h('span', { class: 'tl', lang: state.lang }, l), h('span', { class: 'row' }, playBtn(l, 0.8, '▶ 0.8倍'), playBtn(l, 1, '▶ 等速'), mark));
    })),
    counter,
    h('button', { type: 'button', class: 'btn', onclick: nextStep }, '次へ'),
  ));
}

function outputStep() {
  const prompt = OUTPUT_PROMPTS[new Date().getDate() % OUTPUT_PROMPTS.length];
  const area = h('textarea', { rows: 4, maxlength: 2000, 'aria-label': 'メモ（任意）', placeholder: `${LANGS[state.lang].label}で書いてもOK（任意・この端末にだけ保存）` });
  render(stepHeader(), h('section', { class: 'card' },
    h('h2', {}, 'アウトプット（独り言）'),
    h('p', { class: 'big' }, prompt),
    h('p', { class: 'hint' }, '間違えてOK。まず声に出すことが目的です。言えなかった表現はメモしておこう。'),
    area,
    h('button', { type: 'button', class: 'btn', onclick: () => {
      const text = area.value.trim();
      if (text) state.notes.push({ day: dayKey(new Date()), lang: state.lang, text: text.slice(0, 2000) });
      nextStep();
    } }, '保存して終える'),
  ));
}

function finish() {
  const today = dayKey(new Date());
  if (!state.days.includes(today)) state.days.push(today);
  persist();
  const s = stats();
  render(h('section', { class: 'card center' },
    h('p', { class: 'eyebrow' }, '今日のループ完了'),
    h('h2', {}, `連続 ${s.streak} 日`),
    h('p', {}, `${session.minutes}分メニューを完了しました。明日も同じ時間に。`),
    h('button', { type: 'button', class: 'btn', onclick: home }, 'ホームへ'),
  ));
  session = null;
}

// ---- ナビ ----
document.getElementById('nav-home').addEventListener('click', () => { session = null; home(); });
document.getElementById('nav-reset').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  if (btn.dataset.confirm !== '1') {
    btn.dataset.confirm = '1';
    btn.textContent = 'もう一度押すと消去';
    setTimeout(() => { btn.dataset.confirm = ''; btn.textContent = 'データ消去'; }, 3000);
    return;
  }
  state = emptyState();
  persist();
  btn.dataset.confirm = '';
  btn.textContent = 'データ消去';
  home();
});
if (!canSpeak) document.getElementById('no-speech').hidden = false;
home();
