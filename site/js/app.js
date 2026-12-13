// UI層。動的な文字列は必ず textContent で入れる（innerHTML 禁止: scripts/check-static.mjs で検査）。
import { LANGS, itemsFor, ITEM_COUNT, PASSAGES, PATTERNS, OUTPUT_PROMPTS } from './data.js';
import { newCard, review, pickDue, isMastered } from './srs.js';
import { buildMenu, STEP_LABELS, dayKey, streak, estimatedCoverage } from './plan.js';
import { load, save, emptyState } from './store.js';
import { CHARACTERS, CHARACTER_BY_ID, KIND_LABELS, pickVoice } from './characters.js';
import { XP, levelInfo, addXp, todayProgress, weekStrip, drawCharacter, cheer, TICKETS_MAX } from './game.js';
import { avatar } from './avatar.js';

// ---- 保存 ----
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
const today = () => dayKey(new Date());
const rng = Math.random;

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
const root = document.getElementById('app');
function render(...nodes) {
  root.setAttribute('data-ready', '1');
  root.replaceChildren(...nodes.filter(Boolean));
  updateTopbar();
  window.scrollTo(0, 0);
}
const btn = (label, onclick, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, onclick }, label);

// ---- 声（ブラウザ内蔵の音声合成。ページからの外部通信なし） ----
const canSpeak = 'speechSynthesis' in window;
let voices = [];
if (canSpeak) {
  const refresh = () => { voices = window.speechSynthesis.getVoices(); };
  refresh();
  window.speechSynthesis.addEventListener('voiceschanged', refresh);
}
/** キャラの声で話す。カタカナ英語のキャラは kana があればそれを日本語の声で読む */
function speakAs(ch, text, { kana, rate = 1 } = {}) {
  if (!canSpeak) return;
  const say = ch.kind === 'katakana' && kana ? kana : text;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(say);
  const picked = pickVoice(voices, ch.voices) || pickVoice(voices, [LANGS[ch.lang].speech]);
  u.lang = picked ? picked.voice.lang : ch.voices[0];
  if (picked) u.voice = picked.voice;
  u.rate = (ch.rate || 1) * rate;
  u.pitch = ch.pitch || 1;
  synth.speak(u);
}
const partner = () => CHARACTER_BY_ID[state.partner[state.lang]];
const friendsOf = (lang) => CHARACTERS.filter((c) => c.lang === lang && state.unlocked.includes(c.id));
const playBtn = (ch, text, opts = {}, label = '▶') =>
  h('button', { type: 'button', class: 'play', 'aria-label': `${ch.name}の声で再生`, disabled: !canSpeak, onclick: () => speakAs(ch, text, opts) }, label);

/** 「いろんな声で聞く」: 出会ったなかまの声で同じ文を聞き比べる */
function voiceRow(text, opts = {}) {
  const list = friendsOf(state.lang);
  const locked = CHARACTERS.filter((c) => c.lang === state.lang).length - list.length;
  return h('div', { class: 'voices' },
    h('span', { class: 'voices-label' }, 'いろんな声で聞く'),
    h('div', { class: 'voices-list' }, list.map((c) =>
      h('button', { type: 'button', class: 'voice', title: `${c.name}（${c.accent}）`, disabled: !canSpeak, onclick: () => speakAs(c, text, opts) },
        avatar(c, { size: 40 }), h('span', {}, c.accent)))),
    locked > 0 ? h('span', { class: 'hint' }, `くじであと${locked}人の声に出会えます`) : null,
  );
}

// ---- 上部バー ----
function updateTopbar() {
  document.getElementById('stat-streak').textContent = `${streak(state.days, new Date())}`;
  document.getElementById('stat-level').textContent = `${levelInfo(state.xp).level}`;
  document.getElementById('stat-tickets').textContent = `${state.tickets}`;
  const current = session ? '' : (location.hash || '#/');
  for (const a of document.querySelectorAll('.tabbar a')) {
    if (a.getAttribute('href') === current) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.body.classList.toggle('in-session', !!session);
}

// ---- XP演出 ----
function popXp(n, anchor) {
  if (!n) return;
  const tag = h('span', { class: 'xp-pop', 'aria-hidden': 'true' }, `+${n} XP`);
  (anchor || root).append(tag);
  setTimeout(() => tag.remove(), 1000);
}
/** XPを加え、レベルが上がったら true */
function gain(n, anchor) {
  const before = levelInfo(state.xp).level;
  popXp(addXp(state, n, today()), anchor);
  persist();
  updateTopbar();
  return levelInfo(state.xp).level > before;
}

/**
 * キャラの吹き出し。text は日本語の文、または [易しい英語, 日本語訳]。英語はタップでキャラの声で聞ける。
 * 戻り値の set() で中身を差し替える。
 */
function bubble(ch, text, { size = 56 } = {}) {
  const body = h('div', { class: 'bubble-body' });
  const set = (t) => {
    if (Array.isArray(t)) {
      const [en, ja] = t;
      body.replaceChildren(
        h('button', { type: 'button', class: 'bubble-en', lang: 'en', disabled: !canSpeak, 'aria-label': `${en}（タップで${ch.name}の声）`, onclick: () => speakAs(ch, en) }, en),
        h('span', { class: 'bubble-ja' }, ja));
    } else {
      body.replaceChildren(h('p', { class: 'bubble-text' }, t));
    }
  };
  set(text);
  const node = h('div', { class: 'speaker' }, avatar(ch, { size }), h('div', { class: 'bubble' }, h('span', { class: 'bubble-name' }, ch.name), body));
  return { node, set };
}

// ================= 画面 =================

function greeting() {
  const hr = new Date().getHours();
  const s = streak(state.days, new Date());
  if (state.days.includes(today())) return ['Great work today! One more round?', '今日もおつかれさま！もう1周いく？'];
  if (s > 0) return [`${s}-day streak! Just 5 minutes today?`, `連続${s}日！今日も5分だけやろう。`];
  return hr < 11 ? ["Good morning! Let's start with 5 minutes.", 'おはよう！朝の5分から始めよう。']
    : hr < 18 ? ["Hi! Let's practice a little.", 'こんにちは！ちょっとだけ練習しよう。']
      : ['Good evening! 5 minutes before bed?', 'こんばんは！寝る前の5分、どう？'];
}

function home() {
  const p = partner();
  const prog = todayProgress(state, today());
  const lv = levelInfo(state.xp);
  const cards = state.cards[state.lang];
  const mastered = Object.values(cards).filter(isMastered).length;

  const ring = h('div', { class: `ring ${prog.done ? 'done' : ''}`, role: 'img', 'aria-label': `今日の目標 ${prog.xp} / ${prog.goal} XP` },
    h('strong', {}, `${prog.xp}`), h('small', {}, `/ ${prog.goal} XP`));
  ring.style.setProperty('--p', String(prog.ratio));
  const fill = h('span', { class: 'lvbar-fill' });
  fill.style.setProperty('--w', String(lv.into / lv.need));

  render(
    h('section', { class: 'panel hero' },
      h('div', { class: 'langs', role: 'radiogroup', 'aria-label': '学習する言語' },
        Object.entries(LANGS).map(([code, { label }]) =>
          h('button', { type: 'button', role: 'radio', 'aria-checked': String(state.lang === code), class: 'seg', onclick: () => { state.lang = code; persist(); home(); } }, label))),
      bubble(p, greeting(), { size: 96 }).node,
      h('div', { class: 'hero-meta' },
        h('span', { class: 'chip' }, `${p.city}・${p.accent}`),
        playBtn(p, p.hello, {}, `▶ ${p.name}のあいさつ`),
        h('a', { class: 'link', href: '#/friends' }, '先生を変える')),
    ),
    h('section', { class: 'panel goal' },
      ring,
      h('div', { class: 'goal-body' },
        h('h2', {}, prog.done ? '今日の目標クリア！' : '今日の目標'),
        h('p', { class: 'hint' }, prog.done ? 'このまま続ければ記憶がもっと定着します。' : '15分メニュー1回でだいたい届きます。'),
        h('div', { class: 'lvbar', role: 'img', 'aria-label': `レベル${lv.level}、次のレベルまで${lv.need - lv.into}XP` },
          h('span', { class: 'lvbar-label' }, `Lv.${lv.level}`), h('span', { class: 'lvbar-track' }, fill),
          h('span', { class: 'lvbar-next' }, `あと${lv.need - lv.into}`)),
      ),
    ),
    h('section', { class: 'starts' },
      [[5, '🌱', 'ちょこっと'], [15, '🚶', 'しっかり'], [25, '🏃', 'がっつり']].map(([m, icon, name]) =>
        h('button', { type: 'button', class: `start start-${m}`, onclick: () => startSession(m) },
          h('span', { class: 'start-icon', 'aria-hidden': 'true' }, icon),
          h('strong', {}, `${m}分`), h('span', { class: 'start-name' }, name),
          h('span', { class: 'start-steps' }, buildMenu(m).map((s) => STEP_LABELS[s.kind]).join(' → '))))),
    state.tickets > 0
      ? h('a', { class: 'panel ticket-banner', href: '#/draw' }, h('span', { 'aria-hidden': 'true' }, '🎟️'), h('strong', {}, `くじが${state.tickets}枚！新しいなかまに会いに行こう`), h('span', { 'aria-hidden': 'true' }, '→'))
      : null,
    h('section', { class: 'panel' },
      h('h3', {}, 'スタンプ帳'),
      h('ol', { class: 'week' }, weekStrip(state.days, new Date()).map((d) =>
        h('li', { class: `${d.done ? 'stamped' : ''} ${d.today ? 'today' : ''}`, 'aria-label': `${d.label}曜日${d.done ? ' 学習済み' : ''}` },
          h('span', { class: 'stamp', 'aria-hidden': 'true' }, d.done ? '★' : ''), h('span', {}, d.label)))),
      h('p', { class: 'hint' }, '5分だけでもスタンプがもらえます（最小5分ルール）。'),
    ),
    h('section', { class: 'mini-stats four' },
      stat('覚えた表現', `${Object.keys(cards).length}/${ITEM_COUNT}`),
      stat('定着', `${mastered}`),
      stat('会話カバー率', `${Math.round(estimatedCoverage(mastered) * 1000) / 10}%`),
      stat('なかま', `${state.unlocked.length}/${CHARACTERS.length}`)),
    h('p', { class: 'foot-actions' }, resetButton()),
  );
}
const stat = (label, value) => h('div', { class: 'mini' }, h('strong', {}, value), h('span', {}, label));

function resetButton() {
  const b = h('button', { type: 'button', class: 'btn text' }, 'データを消去');
  b.addEventListener('click', () => {
    if (b.dataset.confirm !== '1') {
      b.dataset.confirm = '1';
      b.textContent = 'もう一度押すと全データを消去します';
      setTimeout(() => { b.dataset.confirm = ''; b.textContent = 'データを消去'; }, 3000);
      return;
    }
    state = emptyState();
    persist();
    home();
  });
  return b;
}

// ---- なかま図鑑 ----
function friends() {
  const sections = [];
  for (const [code, { label }] of Object.entries(LANGS)) {
    const list = CHARACTERS.filter((c) => c.lang === code);
    sections.push(h('h2', { class: 'sec' }, `${label}のなかま`));
    if (code === 'en') {
      sections.push(h('p', { class: 'hint' }, '世界で英語を話す人の多くは、英語が母語ではありません。いろいろな英語に慣れておくと、本番でちゃんと聞き取れます。'));
      for (const g of ['katakana', 'native', 'second']) {
        sections.push(h('h3', { class: 'sub' }, KIND_LABELS[g]));
        sections.push(h('div', { class: 'friends' }, list.filter((c) => c.kind === g).map(friendCard)));
      }
    } else {
      sections.push(h('div', { class: 'friends' }, list.map(friendCard)));
    }
  }
  render(h('section', { class: 'panel' },
    h('h1', { class: 'title' }, 'なかま図鑑'),
    h('p', { class: 'hint' }, `出会ったなかま ${state.unlocked.length} / ${CHARACTERS.length}。学習ループを1周するとくじが1枚もらえます。`),
    ...sections));
}

function friendCard(c) {
  if (!state.unlocked.includes(c.id)) {
    return h('div', { class: 'friend locked' }, avatar(c, { size: 64, locked: true }),
      h('strong', {}, '？？？'), h('span', { class: 'accent' }, c.accent), h('span', { class: 'hint' }, 'くじで出会える'));
  }
  const isPartner = state.partner[c.lang] === c.id;
  return h('div', { class: `friend ${isPartner ? 'is-partner' : ''}` },
    avatar(c, { size: 64 }),
    h('strong', {}, c.name), h('span', { class: 'accent' }, c.accent), h('span', { class: 'city' }, c.city),
    h('p', { class: 'intro' }, c.intro),
    h('div', { class: 'row center-row' },
      playBtn(c, c.hello, {}, '▶ あいさつ'),
      isPartner
        ? h('span', { class: 'chip on' }, 'パートナー')
        : btn('パートナーにする', () => { state.partner[c.lang] = c.id; state.lang = c.lang; persist(); friends(); speakAs(c, c.hello); }, 'small')),
  );
}

// ---- くじ ----
// ホームへ戻る。どちらの経路でも route() を通し、練習中の状態と保留中のタイマー処理を無効にする
const goHome = () => { if (location.hash && location.hash !== '#/') location.hash = '#/'; else route(); };
// 画面遷移のたびに増える番号。遅れて動くタイマー処理が、遷移後の画面を書き換えないようにする
let screenId = 0;

function draw() {
  if (state.tickets <= 0) {
    render(h('section', { class: 'panel center' },
      h('p', { class: 'big-icon', 'aria-hidden': 'true' }, '🎟️'),
      h('h2', {}, 'くじはありません'),
      h('p', {}, '学習ループを1周するとくじが1枚もらえます。'),
      btn('今日の練習へ', goHome, 'big')));
    return;
  }
  const ticket = h('button', { type: 'button', class: 'ticket', 'aria-label': 'くじを引く' },
    h('span', { class: 'ticket-face' }, 'POLYGLOTTERY'), h('span', { class: 'ticket-sub' }, 'タップして引く'));
  ticket.addEventListener('click', () => {
    ticket.disabled = true;
    // くじは押した瞬間に1枚使う（連打・画面移動で二重に引けないように）
    state.tickets -= 1;
    persist();
    updateTopbar();
    ticket.classList.add('shake');
    const id = screenId;
    setTimeout(() => drawResult(id === screenId), 900);
  }, { once: true });
  render(h('section', { class: 'panel center' },
    h('h1', { class: 'title' }, 'なかまくじ'),
    h('p', { class: 'hint' }, `のこり ${state.tickets} 枚`),
    ticket));
}

/** くじの結果を保存し、まだくじ画面にいれば表示する（移動済みなら保存だけ） */
function drawResult(visible) {
  const id = drawCharacter(CHARACTERS.map((c) => c.id), state.unlocked, rng);
  if (!id) {
    gain(50);
    if (!visible) return;
    render(h('section', { class: 'panel center' }, confetti(),
      h('h2', {}, '全員と出会っています！'), h('p', {}, 'ボーナス +50 XP'),
      btn('ホームへ', goHome, 'big')));
    return;
  }
  state.unlocked.push(id);
  persist();
  if (!visible) return;
  const c = CHARACTER_BY_ID[id];
  render(h('section', { class: 'panel center reveal' }, confetti(),
    h('p', { class: 'eyebrow' }, 'NEW なかま！'),
    avatar(c, { size: 160 }),
    h('h2', {}, c.name), h('p', { class: 'chip' }, `${LANGS[c.lang].label}・${c.accent}`), h('p', { class: 'intro' }, c.intro),
    h('div', { class: 'row center-row' },
      playBtn(c, c.hello, {}, '▶ あいさつを聞く'),
      btn(`${c.name}をパートナーにする`, () => { state.partner[c.lang] = c.id; state.lang = c.lang; persist(); goHome(); })),
    state.tickets > 0 ? btn(`もう1枚引く（のこり${state.tickets}）`, draw, 'ghost') : btn('ホームへ', goHome, 'ghost'),
  ));
  setTimeout(() => speakAs(c, c.hello), 400);
}

function confetti() {
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  const colors = ['#ff8a5b', '#4f8cff', '#22b07d', '#9b6bff', '#ffd43b', '#ff5d8f'];
  for (let i = 0; i < 28; i++) {
    const s = h('span');
    s.style.setProperty('--x', `${Math.round(rng() * 100)}%`);
    s.style.setProperty('--d', `${(rng() * 0.6).toFixed(2)}s`);
    s.style.setProperty('--c', colors[i % colors.length]);
    box.append(s);
  }
  return box;
}

// ---- フレーズの型 ----
function phrases() {
  const p = partner();
  render(h('section', { class: 'panel' },
    h('h1', { class: 'title' }, 'フレーズの「型」'),
    h('p', { class: 'hint' }, '単語を差し替えて使い回すと、少ない暗記で言える文がどんどん増えます。'),
    h('ul', { class: 'patterns' }, PATTERNS.map((pt) => {
      const text = pt[state.lang].replace('___', '').replace(/\s+([.?])/, '$1');
      return h('li', {}, h('span', { class: 'ja' }, pt.ja), h('span', { class: 'tl', lang: state.lang }, pt[state.lang]), playBtn(p, text));
    })),
  ));
}

// ================= 練習セッション =================
let session = null;

function startSession(minutes) {
  session = { steps: buildMenu(minutes), index: 0, minutes, xp: state.xp };
  showStep();
}

function sessionFrame(...body) {
  const { steps, index } = session;
  const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-label': '進行状況', 'aria-valuemin': 0, 'aria-valuemax': steps.length, 'aria-valuenow': index },
    steps.map((s, i) => h('span', { class: i < index ? 'done' : i === index ? 'now' : '' })));
  const close = h('button', { type: 'button', class: 'close', 'aria-label': '練習をやめる', onclick: goHome }, '✕');
  return [h('div', { class: 'session-top' }, close, bar, h('span', { class: 'step-name' }, STEP_LABELS[steps[index].kind])), ...body];
}

function nextStep() {
  gain(XP.step);
  session.index += 1;
  if (session.index >= session.steps.length) finish();
  else showStep();
}
const showStep = () => ({ srs: srsStep, input: inputStep, shadow: shadowStep, output: outputStep })[session.steps[session.index].kind]();

function srsStep() {
  const items = itemsFor(state.lang);
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const cards = state.cards[state.lang];
  const queue = pickDue(items.map((i) => i.id), cards, Date.now());
  const p = partner();
  let pos = 0;
  const mine = session;

  const showCard = () => {
    if (session !== mine) return; // 練習をやめた・別の練習を始めた後の遅延呼び出しは無視
    if (pos >= queue.length) {
      const b = bubble(p, queue.length ? cheer(p, 'good', rng) : '今日の復習はもう終わってるよ！次に進もう。');
      render(...sessionFrame(h('section', { class: 'panel center' }, b.node, btn('つづける', nextStep, 'big'))));
      return;
    }
    const item = byId[queue[pos]];
    const isNew = !cards[item.id];
    const sp = bubble(p, isNew ? ['New phrase! Listen first.', '新しい表現！まず聞いてみて。'] : ['Do you remember this one?', '覚えてるかな？聞いて意味を思い出そう。']);
    const tl = h('p', { class: 'card-text tl', lang: state.lang, hidden: true }, item.text);
    const kana = p.kind === 'katakana' && item.kana ? h('p', { class: 'kana', hidden: true }, item.kana) : null;
    const ja = h('p', { class: 'card-ja', hidden: true }, item.ja);
    const more = h('div', { class: 'reveal-area', hidden: true }, voiceRow(item.text, { kana: item.kana }));
    const card = h('div', { class: 'flash' },
      h('span', { class: 'tag' }, isNew ? 'NEW' : '復習'),
      h('button', { type: 'button', class: 'listen', disabled: !canSpeak, onclick: () => speakAs(p, item.text, { kana: item.kana }) },
        h('span', { 'aria-hidden': 'true' }, '🔊'), h('span', {}, 'もう一度聞く')),
      tl, kana, ja);
    const ratings = h('div', { class: 'ratings', hidden: true });
    const rate = (r) => {
      const now = Date.now();
      cards[item.id] = review(cards[item.id] || newCard(now), r, now);
      sp.set(gain(XP[r], card) ? ['Level up! Congratulations!', 'レベルアップ！おめでとう！'] : cheer(p, r, rng));
      if (r === 'again') queue.push(item.id);
      pos += 1;
      for (const b of ratings.querySelectorAll('button')) b.disabled = true;
      setTimeout(showCard, 650);
    };
    ratings.append(...[['again', 'もう一回', '10分後'], ['hard', 'むずかしい', ''], ['good', 'わかった', ''], ['easy', 'かんたん', '']].map(([r, label, sub]) =>
      h('button', { type: 'button', class: `rate ${r}`, onclick: () => rate(r) }, h('strong', {}, label), sub ? h('small', {}, sub) : null)));
    const show = h('div', { class: 'row center-row' },
      btn('文字だけ見る', () => { tl.hidden = false; if (kana) kana.hidden = false; }, 'ghost'),
      btn('答えを見る', () => { tl.hidden = false; if (kana) kana.hidden = false; ja.hidden = false; ratings.hidden = false; more.hidden = false; show.hidden = true; }, 'big'));
    render(...sessionFrame(
      h('p', { class: 'counter' }, `${pos + 1} / ${queue.length}`),
      sp.node, card, show, ratings, more));
    speakAs(p, item.text, { kana: item.kana });
  };
  showCard();
}

function inputStep() {
  const p = partner();
  const lines = PASSAGES[state.lang];
  const kanaLines = p.kind === 'katakana' ? PASSAGES.enKana : null;
  const jaLines = lines.map((_, i) => h('span', { class: 'card-ja small', hidden: true }, PASSAGES.ja[i]));
  render(...sessionFrame(
    bubble(p, ['Listen to the whole story first.', '知ってる表現だけの短いお話。まず全部聞いてみて！']).node,
    h('section', { class: 'panel' },
      h('div', { class: 'row' },
        btn('🔊 全部聞く', () => speakAs(p, lines.join(' '), { kana: kanaLines && kanaLines.join(' '), rate: 0.9 })),
        btn('日本語訳', () => jaLines.forEach((el) => { el.hidden = !el.hidden; }), 'ghost')),
      h('ol', { class: 'passage' }, lines.map((l, i) => h('li', {},
        h('span', { class: 'tl', lang: state.lang }, l),
        kanaLines ? h('span', { class: 'kana small' }, kanaLines[i]) : null,
        playBtn(p, l, { kana: kanaLines && kanaLines[i], rate: 0.9 }), jaLines[i]))),
    ),
    btn('つづける', nextStep, 'big'),
  ));
}

function shadowStep() {
  const lines = PASSAGES[state.lang].slice(1, 5);
  const kanaLines = state.lang === 'en' ? PASSAGES.enKana.slice(1, 5) : [];
  let voice = partner();
  let ok = 0;
  const counter = h('p', { class: 'hint' });
  const update = () => { counter.textContent = `言えた文: ${ok} / ${lines.length}`; };
  update();
  const chooser = h('div', { class: 'voices-list', role: 'radiogroup', 'aria-label': 'お手本の声' }, friendsOf(state.lang).map((c) =>
    h('button', { type: 'button', role: 'radio', class: 'voice', 'aria-checked': String(c.id === voice.id), onclick: (e) => {
      voice = c;
      for (const b of chooser.children) b.setAttribute('aria-checked', 'false');
      e.currentTarget.setAttribute('aria-checked', 'true');
      speakAs(c, lines[0], { kana: kanaLines[0], rate: 0.8 });
    } }, avatar(c, { size: 40 }), h('span', {}, c.accent))));
  render(...sessionFrame(
    bubble(voice, ['Listen and say it with me!', '0.8倍で聞きながら、すぐ後ろについて声に出そう。お手本の声を変えると耳が鍛えられるよ。']).node,
    h('section', { class: 'panel' },
      h('h3', {}, 'お手本の声'), chooser,
      h('ul', { class: 'shadow' }, lines.map((l, i) => {
        const opt = (rate) => ({ kana: kanaLines[i], rate });
        const mark = h('button', { type: 'button', class: 'got', 'aria-pressed': 'false', onclick: (e) => {
          const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
          e.currentTarget.setAttribute('aria-pressed', String(on));
          ok += on ? 1 : -1;
          if (on) gain(3, e.currentTarget.parentElement);
          update();
        } }, '言えた！');
        return h('li', {}, h('span', { class: 'tl', lang: state.lang }, l),
          h('span', { class: 'row' },
            h('button', { type: 'button', class: 'play', disabled: !canSpeak, onclick: () => speakAs(voice, l, opt(0.8)) }, '🐢 0.8倍'),
            h('button', { type: 'button', class: 'play', disabled: !canSpeak, onclick: () => speakAs(voice, l, opt(1)) }, '▶ 等速'),
            mark));
      })),
      counter,
      h('p', { class: 'hint' }, 'モックでは自己評価です（本番は音声認識で採点）。')),
    btn('つづける', nextStep, 'big'),
  ));
}

function outputStep() {
  const p = partner();
  const prompt = OUTPUT_PROMPTS[new Date().getDate() % OUTPUT_PROMPTS.length];
  const area = h('textarea', { rows: 4, maxlength: 2000, 'aria-label': 'メモ（任意）', placeholder: '言えなかった表現をメモ（任意・この端末にだけ保存）' });
  render(...sessionFrame(
    bubble(p, ["Mistakes are OK. Just say it out loud!", '間違えてOK！声に出すことが目的だよ。']).node,
    h('section', { class: 'panel' }, h('p', { class: 'prompt' }, prompt), area),
    btn('できた！', () => {
      const text = area.value.trim();
      if (text) state.notes.push({ day: today(), lang: state.lang, text: text.slice(0, 2000) });
      nextStep();
    }, 'big'),
  ));
}

function finish() {
  const first = !state.days.includes(today());
  if (first) state.days.push(today());
  state.tickets = Math.min(TICKETS_MAX, state.tickets + 1);
  gain(XP.loop);
  const p = partner();
  const earned = state.xp - session.xp;
  const minutes = session.minutes;
  session = null;
  render(h('section', { class: 'panel center finish' }, confetti(),
    h('p', { class: 'eyebrow' }, `${minutes}分ループ完了`),
    bubble(p, cheer(p, 'done', rng), { size: 112 }).node,
    h('p', { class: 'hint' }, first ? `連続${streak(state.days, new Date())}日！明日も待ってるね。` : 'もう1周したの？すごい！'),
    h('div', { class: 'mini-stats' }, stat('獲得XP', `+${earned}`), stat('レベル', `${levelInfo(state.xp).level}`), stat('くじ', '+1')),
    h('a', { class: 'btn big', href: '#/draw' }, '🎟️ くじを引く'),
    btn('ホームへ', goHome, 'ghost'),
  ));
}

// ---- ルーティング ----
function route() {
  screenId += 1;
  session = null;
  if (canSpeak) window.speechSynthesis.cancel();
  const r = location.hash || '#/';
  if (r === '#/friends') friends();
  else if (r === '#/phrases') phrases();
  else if (r === '#/draw') draw();
  else home();
}
window.addEventListener('hashchange', route);
document.getElementById('nav-home').addEventListener('click', goHome);
if (!canSpeak) document.getElementById('no-speech').hidden = false;
route();
