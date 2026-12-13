// UI層。動的な文字列は必ず textContent で入れる（innerHTML 禁止: scripts/check-static.mjs で検査）。
import { LANGS, PASSAGES, OUTPUT_PROMPTS } from './data.js';
import { PHRASES, PHRASE_BY_ID, ASKED_BY, textOf, chunksOf, buildUp, linked } from './phrases.js';
import { PROFILES, diagnose, nextPhrases, stageProgress, langProgress, recommendLanguages } from './recommend.js';
import { LANG_BY_CODE, FOCUSES, rankLanguages, speakersLabel } from './languages.js';
import { newCard, review, isMastered } from './srs.js';
import { buildMenu, STEP_LABELS, dayKey, streak, estimatedCoverage } from './plan.js';
import { load, save, emptyState } from './store.js';
import { CHARACTERS, CHARACTER_BY_ID, KIND_LABELS, pickVoice, listeningLevel, speechRate, speechPitch } from './characters.js';
import { XP, levelInfo, addXp, todayProgress, weekStrip, drawCharacter, cheer, TICKETS_MAX } from './game.js';
import { avatar } from './avatar.js';
import { PLANS, PLAN_BY_ID, priceLabel, trialLeft, useTrial } from './plans.js';
import { SCENARIOS, SCENARIO_BY_ID, nextNode } from './aidemo.js';
import { SCENE_PACKS, SCENE_LANGS, findScene, sceneLang } from './scenes.js';
import { SCRIPTS, findLetter, startOf, strokeTimeline, fitBox, overlapsEarlier } from './scripts.js';
import { TIPS, BUILD, composeHangul, hangulLayout } from './letter-tips.js';
import { WORDS, SIGNS, SIGN_KINDS, buildSteps } from './words.js';
import { NUMBER_LANGS, MAX_NUMBER, numberWords, yenWords, mathWords, fractionWords, decimalWords, percentWords, parseAmount, formatNumber } from './numbers.js';
import { readingOf, READING_LANGS } from './reading.js';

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
/** 読み方（英語の発音記号とカタカナ、韓国語・中国語・ヒンディー語などの読み方）。なければ null */
const readingEl = (text, lang = state.lang, attrs = {}) => {
  const r = readingOf(text, lang);
  if (!r) return null;
  if (lang === 'en') { // 英語は「発音記号」と「カタカナ」の2行
    const [ipa, kana] = r.split('\n');
    return h('span', { class: 'reading two', ...attrs }, h('span', { class: 'ipa', lang: 'en-fonipa' }, ipa), h('span', { lang: 'ja' }, kana));
  }
  return h('span', { class: 'reading', lang: lang === 'zh' ? 'zh-Latn' : 'ja', ...attrs }, r);
};
/** 読み方の表示・非表示（慣れたら消せる）。body のクラスで一括で切り替える */
const applyReading = () => {
  document.body.classList.toggle('hide-reading', !state.showReading);
  for (const b of document.querySelectorAll('.reading-toggle, #reading-pill')) b.setAttribute('aria-pressed', String(state.showReading));
  for (const b of document.querySelectorAll('.reading-toggle')) b.textContent = readingLabel();
  const pl = document.getElementById('reading-pill-label');
  if (pl) pl.textContent = state.showReading ? '読み方 ON' : '読み方 OFF';
};
const flipReading = () => { state.showReading = !state.showReading; persist(); applyReading(); };
const readingToggle = (lang = state.lang) => (READING_LANGS[lang]
  ? h('button', { type: 'button', class: 'btn small reading-toggle', 'aria-pressed': String(state.showReading), onclick: flipReading }, readingLabel())
  : null);
const readingLabel = () => (state.showReading ? '🔤 読み方をかくす' : '🔤 読み方を表示');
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
  u.rate = speechRate(ch) * rate;
  u.pitch = speechPitch(ch);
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
  document.body.classList.toggle('in-session', !!session || !!lesson);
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

/** ホームに出す言語: 英語・いま選んでいる言語・練習したことのある言語 */
function myLangs() {
  return Object.keys(LANGS).filter((code) => code === 'en' || code === state.lang || Object.keys(state.cards[code] || {}).length > 0);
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
        myLangs().map((code) =>
          h('button', { type: 'button', role: 'radio', 'aria-checked': String(state.lang === code), class: 'seg', onclick: () => { state.lang = code; persist(); home(); } }, LANGS[code].label)),
        h('a', { class: 'seg seg-add', href: '#/phrases', 'aria-label': '言語をふやす（おすすめの順番を見る）' }, '＋言語')),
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
    scenesBanner(),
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
      stat('フレーズ', `${langProgress(cards).learned}/${PHRASES.length}`),
      stat('定着', `${mastered}`),
      stat('会話カバー率', `${Math.round(estimatedCoverage(mastered) * 1000) / 10}%`),
      stat('なかま', `${state.unlocked.length}/${CHARACTERS.length}`)),
    h('p', { class: 'foot-actions' }, h('a', { class: 'link', href: '#/plans' }, 'プランを見る'), ' ', resetButton()),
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
      sections.push(h('p', { class: 'hint' }, '訛り（教科書の英語からの離れ具合）とつながり（音の省略・速さ）が強いほど、聞き取りチャレンジです。同じ国でも地域や年代で変わります。各グループは聞き取りやすい順です。'));
      for (const g of ['katakana', 'official', 'native', 'second']) {
        sections.push(h('h3', { class: 'sub' }, KIND_LABELS[g]));
        const group = list.filter((c) => c.kind === g).sort((a, b) => listeningLevel(a) - listeningLevel(b));
        sections.push(h('div', { class: 'friends' }, group.map(friendCard)));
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

/** 年代・訛りの強さ・音のつながりを ●○ で見せる */
function accentMeter(c) {
  const dots = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
  return h('dl', { class: 'meter', 'aria-label': `${c.age}代、訛り${c.strength}/3、つながり${c.linking}/3` },
    h('dt', {}, '年代'), h('dd', {}, `${c.age}代`),
    h('dt', {}, '訛り'), h('dd', {}, dots(c.strength)),
    h('dt', {}, 'つながり'), h('dd', {}, dots(c.linking)));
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
    c.strength ? accentMeter(c) : null,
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

// ---- 99フレーズ: 診断・おすすめ・ロードマップ ----

/** フレーズを、いまの言語で練習する形にまとめる */
function phraseItem(ph) {
  const en = state.lang === 'en';
  const text = textOf(ph, state.lang);
  return {
    id: ph.id, ja: ph.ja, text,
    linkedText: en ? ph.chunks.map(linked).join(' ') : text,
    kana: en ? ph.sound : undefined,
    tip: en ? ph.tip : '',
    grammar: en ? ph.grammar : '',
    chunks: chunksOf(ph, state.lang),
  };
}

function diagnosisScreen() {
  const answers = { years: null, read: null, speak: null };
  const q = (key, title, opts) => {
    const group = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': title }, opts.map(([v, label]) =>
      h('button', { type: 'button', role: 'radio', class: 'choice', 'aria-checked': 'false', onclick: (e) => {
        answers[key] = v;
        for (const b of group.children) b.setAttribute('aria-checked', 'false');
        e.currentTarget.setAttribute('aria-checked', 'true');
        go.disabled = Object.values(answers).some((x) => x === null);
      } }, label)));
    return h('div', { class: 'question' }, h('h3', {}, title), group);
  };
  const go = btn('おすすめを見る', () => { state.profile = diagnose(answers); persist(); phrases(); }, 'big');
  go.disabled = true;
  render(h('section', { class: 'panel' },
    h('h1', { class: 'title' }, 'かんたん診断（3問）'),
    h('p', { class: 'hint' }, 'あなたに合った順番で99フレーズを並べます。'),
    q('years', '1. 英語はどのくらい勉強しましたか？', [['none', 'ほとんどしていない'], ['school', '中学・高校で勉強した'], ['long', '今も仕事などで使う']]),
    h('div', { class: 'question' }, h('p', { class: 'sample', lang: 'en' }, 'How was your weekend?')),
    q('read', '2. 上の英文を見て、意味がすぐわかりますか？', [[true, 'わかる'], [false, 'わからない']]),
    q('speak', '3. その質問に、その場で英語で答えられますか？', [[true, '答えられる'], [false, '頭ではわかるけど口から出ない']]),
    go,
  ));
}

function phrases() {
  if (!state.profile) { diagnosisScreen(); return; }
  const prof = PROFILES[state.profile];
  const cards = state.cards[state.lang];
  const today_ = nextPhrases(cards, state.profile, Date.now()).slice(0, 6);
  const recs = recommendLanguages(state.cards, state.langFocus);
  const ROLE = { main: 'メイン', keep: '維持', next: '次に始める' };
  render(
    h('section', { class: 'panel' },
      h('p', { class: 'eyebrow' }, 'あなたのタイプ'),
      h('h2', {}, prof.label),
      h('p', { class: 'hint' }, prof.summary),
      h('p', {}, prof.plan),
      h('button', { type: 'button', class: 'btn text', onclick: () => { state.profile = null; persist(); phrases(); } }, '診断をやり直す'),
    ),
    scenesBanner(),
    h('section', { class: 'panel' },
      h('h3', {}, 'おすすめの言語の順番'),
      h('ul', { class: 'lang-plan' }, recs.map((r) =>
        h('li', { class: `role-${r.role}` },
          h('span', { class: 'chip' }, ROLE[r.role]),
          h('strong', {}, LANGS[r.lang].label),
          h('span', { class: 'hint' }, r.reason),
          r.lang !== state.lang && r.role !== 'next' ? btn('この言語にする', () => { state.lang = r.lang; persist(); phrases(); }, 'small ghost') : null))),
    ),
    langOrderPanel(),
    h('section', { class: 'panel' },
      h('h3', {}, `今日のおすすめ（${LANGS[state.lang].label}）`),
      readingToggle(),
      h('p', { class: 'hint' }, '復習が先、そのあと新しいフレーズ。質問と答えはセットで覚えます。'),
      h('ol', { class: 'phrase-list' }, today_.map((id) => phraseRow(PHRASE_BY_ID[id], cards))),
      today_.length ? btn('この順で練習する', () => startLesson(today_), 'big') : h('p', {}, '今日のおすすめは終わりました！'),
    ),
    h('section', { class: 'panel' },
      h('h3', {}, '99フレーズのロードマップ'),
      ...stageProgress(cards).map((st) => {
        const bar = h('span', { class: 'lvbar-fill' });
        bar.style.setProperty('--w', String(st.learned / st.total));
        return h('details', { class: 'stage', open: st.learned < st.total && st.learned > 0 },
          h('summary', {},
            h('strong', {}, `ステージ${st.n}　${st.title}`),
            h('span', { class: 'hint' }, `${st.goal}（${st.learned}/${st.total}）`),
            h('span', { class: 'lvbar-track' }, bar)),
          h('ol', { class: 'phrase-list' }, PHRASES.filter((ph) => ph.stage === st.n).map((ph) => phraseRow(ph, cards))));
      }),
    ),
  );
}

/** 英語のあとの言語の順番。観点を切り替えると並びが変わる */
function langOrderPanel() {
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  return h('section', { class: 'panel' },
    h('h3', {}, '英語のあと、どの言語にする？'),
    h('p', { class: 'hint' }, '英語で土台を作ったら、99の「言いたいこと」を別の言語に入れ替えていきます。何を重視するかで順番が変わります。'),
    h('div', { class: 'langs focus', role: 'radiogroup', 'aria-label': '順番の観点' },
      Object.entries(FOCUSES).map(([key, f]) =>
        h('button', { type: 'button', role: 'radio', 'aria-checked': String(state.langFocus === key), class: 'seg', title: f.hint,
          onclick: () => { state.langFocus = key; persist(); phrases(); } }, f.label))),
    h('p', { class: 'hint' }, FOCUSES[state.langFocus].hint),
    h('ol', { class: 'lang-rank' }, rankLanguages(state.langFocus).map(({ code }, i) => {
      const l = LANG_BY_CODE[code];
      const n = langProgress(state.cards[code] || {}).learned;
      return h('li', { class: state.lang === code ? 'current' : '' },
        h('span', { class: 'rank' }, `${i + 1}`),
        h('div', { class: 'lang-body' },
          h('strong', {}, l.label), h('span', { class: 'hint' }, ` 話者${speakersLabel(l.speakers)}${n ? `・${n}/99` : ''}`),
          h('p', { class: 'fit' }, h('span', { class: 'stars', 'aria-label': `日本語との近さ ${l.ja}/3` }, `日本語に近い ${stars(l.ja)}`), ' ', l.jaWhy),
          h('p', { class: 'fit' }, h('span', { class: 'stars', 'aria-label': `英語へのプラス ${l.en}/3` }, `英語にプラス ${stars(l.en)}`), ' ', l.enWhy),
          l.note ? h('p', { class: 'hint' }, l.note) : null,
          state.lang === code ? h('span', { class: 'chip' }, '練習中') : btn('ためしてみる', () => { state.lang = code; persist(); phrases(); }, 'small ghost')));
    })),
    h('p', { class: 'hint' }, '話者数は Ethnologue 2025 前後の公開値（母語＋第二言語）の目安です。訳はモック用で、ネイティブの監修前です。'),
  );
}

function phraseRow(ph, cards) {
  const st = cards[ph.id];
  const badge = isMastered(st) ? '定着' : st ? '練習中' : '';
  return h('li', {},
    h('button', { type: 'button', class: 'phrase-row', onclick: () => startLesson([ph.id]) },
      h('span', { class: 'tl', lang: state.lang }, textOf(ph, state.lang)),
      readingEl(textOf(ph, state.lang)),
      h('span', { class: 'ja' }, ph.ja),
      badge ? h('span', { class: `badge ${isMastered(st) ? 'ok' : ''}` }, badge) : null));
}

// ---- 赤ちゃん方式のフレーズ練習 ----
// 1) 同じ音を3回聞く → 2) 音のつながり → 3) うしろから積み上げ → 4) キャッチボール → 5) 3回言えたら覚えた
let lesson = null;

function startLesson(ids) {
  lesson = { ids, pos: 0, step: 0, said: 0, xp: state.xp };
  showLesson();
}

const LESSON_STEPS = ['3回聞く', '音のつながり', 'うしろから', 'キャッチボール', '言ってみる'];

function lessonFrame(...body) {
  const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'フレーズの進み具合', 'aria-valuemin': 0, 'aria-valuemax': lesson.ids.length, 'aria-valuenow': lesson.pos },
    lesson.ids.map((_, i) => h('span', { class: i < lesson.pos ? 'done' : i === lesson.pos ? 'now' : '' })));
  const steps = h('ol', { class: 'lesson-steps' }, LESSON_STEPS.map((label, i) =>
    h('li', { class: i < lesson.step ? 'done' : i === lesson.step ? 'now' : '' }, label)));
  const close = h('button', { type: 'button', class: 'close', 'aria-label': '練習をやめる', onclick: () => { lesson = null; route(); } }, '✕');
  return [h('div', { class: 'session-top' }, close, bar, h('span', { class: 'step-name' }, `${lesson.pos + 1}/${lesson.ids.length}`)), steps, ...body];
}

/** 同じ文を n 回くり返して再生する（赤ちゃんが同じ言葉を何度も聞くように） */
function speakRepeat(ch, text, n, opts = {}) {
  if (!canSpeak) return;
  speakAs(ch, text, opts);
  for (let i = 1; i < n; i++) {
    const say = ch.kind === 'katakana' && opts.kana ? opts.kana : text;
    const u = new SpeechSynthesisUtterance(say);
    const picked = pickVoice(voices, ch.voices) || pickVoice(voices, [LANGS[ch.lang].speech]);
    u.lang = picked ? picked.voice.lang : ch.voices[0];
    if (picked) u.voice = picked.voice;
    u.rate = speechRate(ch) * (opts.rate || 1);
    u.pitch = speechPitch(ch);
    window.speechSynthesis.speak(u);
  }
}

function showLesson() {
  if (!lesson) return;
  document.body.classList.add('in-session');
  const ph = PHRASE_BY_ID[lesson.ids[lesson.pos]];
  const it = phraseItem(ph);
  const p = partner();
  const next = () => { lesson.step += 1; showLesson(); };
  const opts = { kana: it.kana };
  const head = h('div', { class: 'flash lesson-card' },
    h('p', { class: 'card-text tl', lang: state.lang }, lesson.step >= 1 ? it.linkedText : it.text),
    readingEl(it.text),
    readingToggle(),
    p.kind === 'katakana' && it.kana && !readingOf(it.text, state.lang) ? h('p', { class: 'kana' }, it.kana) : null, // 読み方があれば重ねない
    h('p', { class: 'card-ja' }, it.ja),
    it.grammar ? h('span', { class: 'school' }, `📘 学校で習った形: ${it.grammar}`) : null);

  let body;
  switch (lesson.step) {
    case 0: // 3回聞く
      body = [
        bubble(p, ['Listen three times. Just like a baby!', '同じ音を3回聞こう。赤ちゃんみたいに、まずは耳から。']).node,
        head,
        h('div', { class: 'row center-row' },
          btn('🔊 3回聞く', () => speakRepeat(p, it.text, 3, opts)),
          btn('🐢 ゆっくり', () => speakAs(p, it.text, { ...opts, rate: 0.75 }), 'ghost')),
        btn('つぎへ', next, 'big'),
      ];
      setTimeout(() => { if (lesson && lesson.step === 0) speakRepeat(p, it.text, 3, opts); }, 300);
      break;
    case 1: // 音のつながり
      if (state.lang !== 'en') { lesson.step = 2; showLesson(); return; }
      body = [
        bubble(p, ['Words connect. Listen to the sounds!', '単語は1つずつではなく、つながって1つの音になるよ。']).node,
        head,
        h('ul', { class: 'chunks' }, ph.chunks.map((c) => h('li', {},
          h('span', { class: 'tl', lang: 'en' }, linked(c)), playBtn(p, c, { rate: 0.8 }, '▶')))),
        h('p', { class: 'sound' }, `実際の音: ${ph.sound}`),
        ph.tip ? h('p', { class: 'tip' }, `🔗 ${ph.tip}`) : null,
        btn('つぎへ', next, 'big'),
      ];
      break;
    case 2: { // うしろから積み上げ
      const steps = buildUp(it.chunks);
      body = [
        bubble(p, ['Build it from the end. Say each one!', 'うしろから少しずつ足して、1つずつ声に出そう。']).node,
        h('ol', { class: 'buildup' }, steps.map((line, i) => h('li', {},
          h('span', { class: 'tl', lang: state.lang }, line),
          readingEl(line),
          playBtn(p, line, { rate: 0.85, kana: i === steps.length - 1 ? it.kana : undefined }, '▶')))),
        btn('つぎへ', next, 'big'),
      ];
      break;
    }
    case 3: { // キャッチボール
      const askers = (ASKED_BY[ph.id] || []).filter((id) => id !== ph.id);
      const answers = ph.replies.filter((id) => id !== ph.id);
      const line = (who, text, kana, mine) => h('div', { class: `turn ${mine ? 'me' : 'them'}` },
        mine ? h('span', { class: 'who' }, 'あなた') : avatar(who, { size: 40 }),
        h('span', { class: 'tl', lang: state.lang }, text, readingEl(text)),
        playBtn(mine ? p : who, text, { kana }, '▶'));
      let turns;
      let say;
      if (askers.length) {
        const q = phraseItem(PHRASE_BY_ID[askers[0]]);
        turns = [line(p, q.text, q.kana, false), line(p, it.text, it.kana, true)];
        say = [`${p.name} asks you. Answer!`, `${p.name}が質問するよ。このフレーズで答えよう。`];
        setTimeout(() => { if (lesson && lesson.step === 3) speakAs(p, q.text, { kana: q.kana }); }, 300);
      } else if (answers.length) {
        const a = phraseItem(PHRASE_BY_ID[answers[0]]);
        turns = [line(p, it.text, it.kana, true), line(p, a.text, a.kana, false)];
        say = ['You ask me. I will answer!', 'あなたが聞いてね。わたしが答えるよ。'];
      } else {
        turns = [line(p, it.text, it.kana, false), line(p, it.text, it.kana, true)];
        say = ['I say it, you say it back!', 'わたしが言ったら、まねして返してね。'];
        setTimeout(() => { if (lesson && lesson.step === 3) speakAs(p, it.text, { kana: it.kana }); }, 300);
      }
      body = [bubble(p, say).node, h('section', { class: 'panel catch' }, turns), btn('つぎへ', next, 'big')];
      break;
    }
    default: { // 言ってみる（3回）
      const counter = h('p', { class: 'said' }, '');
      const update = () => { counter.textContent = `言えた回数: ${lesson.said} / 3`; };
      update();
      const done = (rating) => {
        const now = Date.now();
        const cards = state.cards[state.lang];
        cards[ph.id] = review(cards[ph.id] || newCard(now), rating, now);
        gain(rating === 'good' ? XP.good : XP.hard);
        lesson.pos += 1;
        lesson.step = 0;
        lesson.said = 0;
        if (lesson.pos >= lesson.ids.length) finishLesson();
        else showLesson();
      };
      const sayBtn = btn('🗣️ 言えた！', () => {
        lesson.said += 1;
        update();
        gain(2, sayBtn);
        if (lesson.said >= 3) done('good');
      }, 'big');
      body = [
        bubble(p, ['Now you! Say it three times.', 'こんどはあなたの番。何も見ずに3回言ってみよう。']).node,
        h('div', { class: 'flash' }, h('p', { class: 'card-ja big-ja' }, it.ja), h('button', { type: 'button', class: 'btn text', onclick: (e) => { e.currentTarget.replaceWith(h('div', {}, h('p', { class: 'card-text tl', lang: state.lang }, it.text), readingEl(it.text))); } }, 'ヒントを見る')),
        counter,
        sayBtn,
        btn('まだむずかしい（あとでもう一度）', () => done('hard'), 'ghost'),
      ];
    }
  }
  render(...lessonFrame(...body));
}

function finishLesson() {
  const n = lesson.ids.length;
  const earned = state.xp - lesson.xp;
  const first = !state.days.includes(today());
  if (first) state.days.push(today());
  persist();
  lesson = null;
  document.body.classList.remove('in-session');
  const p = partner();
  render(h('section', { class: 'panel center finish' }, confetti(),
    h('p', { class: 'eyebrow' }, `${n}フレーズ完了`),
    bubble(p, cheer(p, 'done', rng), { size: 112 }).node,
    h('div', { class: 'mini-stats' }, stat('獲得XP', `+${earned}`), stat('覚えたフレーズ', `${langProgress(state.cards[state.lang]).learned}/${PHRASES.length}`)),
    btn('フレーズ一覧へ', () => { route(); }, 'big'),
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
  const cards = state.cards[state.lang];
  const queue = nextPhrases(cards, state.profile || 'school', Date.now());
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
    const item = phraseItem(PHRASE_BY_ID[queue[pos]]);
    const isNew = !cards[item.id];
    const sp = bubble(p, isNew ? ['New phrase! Listen first.', '新しい表現！まず聞いてみて。'] : ['Do you remember this one?', '覚えてるかな？聞いて意味を思い出そう。']);
    const tl = h('p', { class: 'card-text tl', lang: state.lang, hidden: true }, item.linkedText);
    const kana = readingEl(item.text, state.lang, { hidden: true }) || (p.kind === 'katakana' && item.kana ? h('p', { class: 'kana', hidden: true }, item.kana) : null);
    const ja = h('div', { class: 'card-ja', hidden: true }, h('p', {}, item.ja), item.tip ? h('p', { class: 'tip' }, `🔗 ${item.tip}`) : null);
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
        kanaLines ? h('span', { class: 'kana small' }, kanaLines[i]) : readingEl(l),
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
        return h('li', {}, h('span', { class: 'tl', lang: state.lang }, l), readingEl(l),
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


// ---- 料金プラン（モック: 表示だけ。購入・ログインはフェーズ2） ----
function plans() {
  render(
    h('section', { class: 'panel' },
      h('h1', { class: 'title' }, 'プラン'),
      h('p', { class: 'hint' }, '練習の中心（99フレーズ・なかま・復習）はずっと無料です。声と会話の相手で、プランを選べます。価格は予定です。'),
    ),
    ...PLANS.map((p) => h('section', { class: `panel plan plan-${p.id}` },
      h('div', { class: 'plan-head' },
        h('h2', {}, p.name),
        h('strong', { class: 'plan-price' }, priceLabel(p))),
      h('p', { class: 'plan-tag' }, p.tagline),
      h('p', { class: 'hint' }, `声: ${p.voice}`),
      h('ul', { class: 'plan-features' }, p.features.map((f) => h('li', {}, f))),
      p.id === 'free'
        ? h('a', { class: 'btn ghost', href: '#/ai' }, 'AI会話をお試しする')
        : h('button', { type: 'button', class: 'btn', disabled: true }, 'ログイン後に選べます（準備中）'))),
    h('p', { class: 'hint center' }, 'AI会話のお試しは、無料枠の範囲で1日の回数を決めています。混み合う日は早めに終わることがあります。'),
  );
}

// ---- AI会話のお試し（モック: 台本で動くデモ。外部通信はしない） ----
let chat = null; // { scenario, node, log: [{ who: 'ai'|'me', en, ja }] }
const TRIAL_LIMIT = PLAN_BY_ID.free.aiTurnsPerDay;

function aiChat() {
  const p = CHARACTER_BY_ID[state.partner.en];
  const left = trialLeft(state.trial, today(), TRIAL_LIMIT);
  const head = h('section', { class: 'panel' },
    h('h1', { class: 'title' }, 'AI会話（お試し）'),
    h('p', { class: 'demo-note' }, 'モックの間は台本で動くデモです。本番ではAIがその場で返事をして、あなたが話した英語も聞き取ります。'),
    h('p', { class: 'trial-left', 'aria-live': 'polite' }, `今日のお試し あと ${left} / ${TRIAL_LIMIT} 往復`),
    state.lang !== 'en' ? h('p', { class: 'hint' }, 'お試しデモは英語だけです。') : null,
  );
  if (!chat) {
    render(head,
      h('section', { class: 'panel' },
        h('h3', {}, 'どの話をする？'),
        h('div', { class: 'scenario-list' }, SCENARIOS.map((sc) =>
          h('button', { type: 'button', class: 'scenario', onclick: () => {
            chat = { scenario: sc, node: sc.start, log: [] };
            const n = sc.nodes[sc.start];
            chat.log.push({ who: 'ai', en: n.ai[0], ja: n.ai[1] });
            aiChat();
            speakAs(p, n.ai[0]);
          } },
          h('strong', {}, sc.title), h('span', { class: 'hint' }, `ねらい: ${sc.goal}`))))),
      h('p', { class: 'center' }, h('a', { class: 'link', href: '#/plans' }, 'プランを見る')),
    );
    return;
  }
  const node = chat.scenario.nodes[chat.node];
  const log = h('ol', { class: 'chat-log' }, chat.log.map((m) => m.who === 'ai'
    ? h('li', { class: 'msg ai' }, avatar(p, { size: 40 }),
      h('div', { class: 'msg-body' },
        h('p', { class: 'msg-en', lang: 'en' }, m.en), h('p', { class: 'msg-ja' }, m.ja), playBtn(p, m.en)))
    : h('li', { class: 'msg me' }, h('div', { class: 'msg-body' }, h('p', { class: 'msg-en', lang: 'en' }, m.en), h('p', { class: 'msg-ja' }, m.ja)))));
  let foot;
  if (node.end) {
    foot = h('section', { class: 'panel center' },
      h('p', {}, 'おつかれさま！最後まで話せました。'),
      btn('別の話をする', () => { chat = null; aiChat(); }, 'big'),
      h('a', { class: 'link', href: '#/plans' }, 'もっと話したいときは「AI会話」プラン'));
  } else if (left <= 0) {
    foot = h('section', { class: 'panel center' },
      h('p', {}, '今日のお試しはここまで。明日また話そう！'),
      h('a', { class: 'btn', href: '#/plans' }, 'プランを見る'));
  } else {
    foot = h('section', { class: 'panel' },
      h('p', { class: 'hint' }, '返事を選んで、声に出して言ってから押そう。'),
      h('div', { class: 'choices' }, node.choices.map((c, i) =>
        h('button', { type: 'button', class: 'choice', onclick: (e) => {
          const t = useTrial(state.trial, today(), TRIAL_LIMIT);
          if (!t) { aiChat(); return; }
          e.currentTarget.disabled = true;
          state.trial = t;
          persist();
          chat.log.push({ who: 'me', en: c.en, ja: c.ja });
          const next = nextNode(chat.scenario, chat.node, i);
          const id = screenId;
          aiChat();
          setTimeout(() => {
            if (id !== screenId || !chat || !next) return;
            chat.node = next;
            const n = chat.scenario.nodes[next];
            chat.log.push({ who: 'ai', en: n.ai[0], ja: n.ai[1] });
            aiChat();
            speakAs(p, n.ai[0]);
          }, 700);
        } }, h('span', { lang: 'en' }, c.en), h('small', {}, c.ja)))));
  }
  render(head, h('section', { class: 'panel chat' }, log), foot);
  const last = root.querySelector('.chat-log li:last-child');
  if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest' });
}


// ---- シーン別の会話集（日常編・旅行編・バイト編） ----
function scenesBanner() {
  return h('section', { class: 'panel scenes-banner' },
    h('h3', {}, 'シーン別の会話集'),
    h('div', { class: 'pack-links' }, SCENE_PACKS.map((pk) =>
      h('a', { class: 'pack-link', href: `#/scenes/${pk.id}` },
        h('span', { 'aria-hidden': 'true' }, pk.icon), h('strong', {}, pk.title), h('small', {}, pk.role)))),
    h('h3', {}, '文字の書き方'),
    h('div', { class: 'pack-links' },
      h('a', { class: 'pack-link', href: '#/letters' },
        h('span', { 'aria-hidden': 'true' }, '✍️'), h('strong', {}, '書き順と読み方'), h('small', {}, 'ハングル・タイ文字・アラビア文字など')),
      h('a', { class: 'pack-link', href: '#/numbers' },
        h('span', { 'aria-hidden': 'true' }, '🔢'), h('strong', {}, '数字とお金'), h('small', {}, '値段・計算・分数・小数・％'))));
}

let sceneLangPick = null; // 会話集で選んでいる言語（保存しない）
let hideTl = false; // 外国語をかくして自分でテストする

function scenesIndex(packId) {
  const packs = packId ? SCENE_PACKS.filter((p) => p.id === packId) : SCENE_PACKS;
  render(
    h('section', { class: 'panel' },
      h('h1', { class: 'title' }, 'シーン別の会話集'),
      h('p', { class: 'hint' }, 'ふだんの会話（自己紹介・世間話・道案内）、旅行で使う言葉、日本のお店や宿で海外のお客さんを迎える言葉。英語・韓国語・中国語で練習できます。訳はモック用で未監修です。')),
    ...packs.map((pk) => h('section', { class: 'panel' },
      h('h2', {}, `${pk.icon} ${pk.title}`),
      h('p', { class: 'hint' }, pk.role),
      h('ul', { class: 'scene-list' }, pk.scenes.map((sc) =>
        h('li', {}, h('a', { class: 'scene-link', href: `#/scenes/${pk.id}/${sc.id}` },
          h('strong', {}, sc.title), h('small', {}, `${sc.phrases.length}フレーズ・${LANGS[sc.lang].label}から`))))))),
    packId ? h('p', { class: 'center' }, h('a', { class: 'link', href: '#/scenes' }, 'ほかの会話集も見る')) : null,
  );
}

function sceneScreen(pack, scene) {
  const lang = sceneLang(scene, sceneLangPick);
  const ch = CHARACTER_BY_ID[state.partner[lang]];
  const langTabs = h('div', { class: 'langs', role: 'radiogroup', 'aria-label': '練習する言語' },
    SCENE_LANGS.map((code) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(lang === code), class: 'seg',
      onclick: () => { sceneLangPick = code; sceneScreen(pack, scene); } }, LANGS[code].label)));
  const hideBtn = h('button', { type: 'button', class: 'btn small ghost', 'aria-pressed': String(hideTl),
    onclick: () => { hideTl = !hideTl; sceneScreen(pack, scene); } }, hideTl ? '外国語を見せる' : '外国語をかくしてテスト');
  const row = (ph) => {
    const tl = h('p', { class: 'scene-tl', lang, hidden: hideTl }, ph[lang]);
    const rd = readingEl(ph[lang], lang, { hidden: hideTl });
    const reveal = hideTl ? h('button', { type: 'button', class: 'btn text', onclick: (e) => { tl.hidden = false; if (rd) rd.hidden = false; e.currentTarget.remove(); } }, '答えを見る') : null;
    return h('li', { class: `scene-phrase who-${ph.who}` },
      h('span', { class: 'who' }, ph.who === 'me' ? '言う' : '聞く'),
      h('div', { class: 'scene-body' }, h('p', { class: 'scene-ja' }, ph.ja), tl, rd, reveal),
      h('div', { class: 'scene-actions' },
        playBtn(ch, ph[lang], {}, '▶'),
        h('button', { type: 'button', class: 'play', 'aria-label': '3回聞く', disabled: !canSpeak, onclick: () => speakRepeat(ch, ph[lang], 3) }, '×3')));
  };
  render(
    h('section', { class: 'panel' },
      h('p', { class: 'eyebrow' }, `${pack.icon} ${pack.title}・${pack.role}`),
      h('h1', { class: 'title' }, scene.title),
      langTabs,
      bubble(ch, ['Listen, then say it out loud!', '聞いたら、声に出して言ってみよう！'], { size: 64 }).node,
      h('p', { class: 'hint' }, scene.tip),
      h('p', { class: 'hint' }, '「言う」は自分が話す文、「聞く」は相手から聞く文です。'),
      h('div', { class: 'row' }, hideBtn, readingToggle(lang))),
    h('section', { class: 'panel' }, h('ol', { class: 'scene-phrases' }, scene.phrases.map(row))),
    h('p', { class: 'center' }, h('a', { class: 'link', href: `#/scenes/${pack.id}` }, `${pack.title}の一覧へ`)),
  );
}

// ---- ルーティング ----
// ---- 文字の書き方（書き順アニメーション） ----
const SVG_NS = 'http://www.w3.org/2000/svg';
/** SVG の要素を作る（文字列は textContent で入れる） */
function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text != null) el.textContent = text;
  return el;
}
let animSeq = 0;
/**
 * 書き順アニメーション。筆の通り道（マスク）に沿って、端末のフォントの文字を少しずつ見せる。
 * 書きはじめに番号を置く。終わったら文字全体を表示する。
 */
function strokeAnim(script, letter, slow = false) {
  const id = `stroke-mask-${++animSeq}`;
  const times = strokeTimeline(letter.strokes.length, slow);
  const mask = svgEl('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100 });
  const brushes = svgEl('g');
  const measure = svgEl('g', { class: 'measure' });
  const nums = svgEl('g', { class: 'nums', 'aria-hidden': 'true' });
  const marks = [];
  const starts = letter.strokes.map(startOf);
  letter.strokes.forEach((d, i) => {
    const t = times[i];
    const brush = svgEl('path', { d, pathLength: 1, class: 'brush' });
    brush.style.setProperty('--delay', `${t.delay}s`);
    brush.style.setProperty('--dur', `${t.dur}s`);
    brushes.append(brush);
    const mp = svgEl('path', { d });
    measure.append(mp);
    const p = starts[i];
    if (p) {
      const g = svgEl('g', { class: 'num' });
      g.style.setProperty('--delay', `${t.delay}s`);
      const c = svgEl('circle', { cx: p.x, cy: p.y, r: 4.5 });
      const n = svgEl('text', { x: p.x, y: p.y }, String(i + 1));
      g.append(c, n);
      nums.append(g);
      marks.push({ p, c, n, mp, nudge: overlapsEarlier(starts, i) });
    }
  });
  mask.append(brushes);
  const ghost = svgEl('text', { x: 50, y: 52, class: 'glyph ghost', lang: script.lang }, letter.ch);
  const ink = svgEl('text', { x: 50, y: 52, class: 'glyph ink', lang: script.lang, mask: `url(#${id})` }, letter.ch);
  const svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'stroke-svg', role: 'img', 'aria-label': `${letter.ch}（${letter.name}）の書き順。${letter.strokes.length}画` });
  const defs = svgEl('defs');
  defs.append(mask);
  svg.append(defs, svgEl('path', { d: 'M50 0 V100 M0 50 H100', class: 'grid' }), ghost, ink, measure, nums);
  // 通り道を、実際に表示された文字の形（インクの範囲）に合わせる
  requestAnimationFrame(() => {
    const inkBox = glyphInkBox(letter.ch, ghost);
    if (!inkBox || !svg.isConnected) return;
    const f = fitBox(measure.getBBox(), inkBox);
    brushes.setAttribute('transform', `matrix(${f.sx} 0 0 ${f.sy} ${f.tx} ${f.ty})`);
    for (const b of brushes.children) b.style.setProperty('--w', String(16 / ((f.sx + f.sy) / 2)));
    for (const m of marks) {
      // 前の番号と同じ場所から書きはじめる画は、番号を通り道の少し先に置く
      const q = m.nudge ? m.mp.getPointAtLength(Math.min(14, m.mp.getTotalLength() / 2)) : m.p;
      const x = q.x * f.sx + f.tx, y = q.y * f.sy + f.ty;
      m.c.setAttribute('cx', String(x)); m.c.setAttribute('cy', String(y));
      m.n.setAttribute('x', String(x)); m.n.setAttribute('y', String(y));
    }
  });
  const last = times[times.length - 1];
  const sid = screenId;
  setTimeout(() => { if (sid === screenId) ink.removeAttribute('mask'); }, (last.delay + last.dur) * 1000 + 300);
  return svg;
}
/** 文字のインクの範囲（SVG の座標）。canvas の measureText で、フォントの実際の形から測る */
function glyphInkBox(ch, textEl) {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  const cs = getComputedStyle(textEl);
  const size = parseFloat(cs.fontSize) || 70;
  ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const m = ctx.measureText(ch);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const hgt = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  if (!(w > 0) || !(hgt > 0)) return null;
  return { x: 50 - m.actualBoundingBoxLeft, y: 52 - m.actualBoundingBoxAscent, width: w, height: hgt };
}
function speakLetter(script, letter) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(letter.say);
  const picked = pickVoice(voices, [script.speech]);
  u.lang = picked ? picked.voice.lang : script.speech;
  if (picked) u.voice = picked.voice;
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
}

function lettersIndex() {
  const card = (sc) => h('li', {}, h('a', { class: 'scene-link', href: `#/letters/${sc.id}/0` },
    h('strong', {}, sc.name),
    h('span', { class: 'letter-sample', lang: sc.lang }, sc.letters.slice(0, 6).map((l) => l.ch).join(' ')),
    h('small', {}, `${sc.letters.length}文字`)));
  render(
    h('section', { class: 'panel' },
      h('h1', { class: 'title' }, '文字の書き方'),
      h('p', { class: 'hint' }, '書き順を動きで見て、読み方と音を確かめます。形はあなたの端末のフォントで表示します。書き順と説明はモック用で未監修です。'),
      h('a', { class: 'pack-link', href: '#/letters/hangul/tips' }, '💡 ハングルの覚え方と読み方のコツ'),
      h('a', { class: 'pack-link', href: '#/letters/hangul/words' }, '🪧 ハングルの単語と看板を読む')),
    h('section', { class: 'panel' },
      h('h2', {}, 'このアプリで学べる言語の文字'),
      h('ul', { class: 'scene-list' }, SCRIPTS.filter((s) => s.inApp).map(card))),
    h('section', { class: 'panel' },
      h('h2', {}, '文字だけ（ロシア語・ギリシャ語・タイ語・アラビア語・ヘブライ語・シンハラ語）'),
      h('p', { class: 'hint' }, 'まずは文字の形と音から。会話のレッスンは今後の候補です。'),
      h('ul', { class: 'scene-list' }, SCRIPTS.filter((s) => !s.inApp).map(card))),
  );
}

function letterScreen(script, index, slow = false) {
  const letter = script.letters[index];
  const stage = h('div', { class: 'stroke-stage' }, strokeAnim(script, letter, slow));
  const replay = (sl) => { stage.replaceChildren(strokeAnim(script, letter, sl)); };
  const go = (i) => { location.hash = `#/letters/${script.id}/${(i + script.letters.length) % script.letters.length}`; };
  render(
    h('section', { class: 'panel' },
      h('p', { class: 'eyebrow' }, '✍️ 文字の書き方'),
      h('h1', { class: 'title' }, script.name),
      h('p', { class: 'hint' }, script.intro),
      TIPS[script.id] ? h('a', { class: 'pack-link', href: `#/letters/${script.id}/tips` }, `💡 ${script.name}の覚え方と読み方のコツ`) : null,
      WORDS[script.id] ? h('a', { class: 'pack-link', href: `#/letters/${script.id}/words` }, '🪧 単語の書き方と看板を読む') : null),
    h('section', { class: 'panel letter-card' },
      stage,
      h('div', { class: 'row center' },
        btn('もう一度', () => replay(false), 'small'),
        btn('🐢 ゆっくり', () => replay(true), 'small ghost'),
        h('button', { type: 'button', class: 'btn small ghost', disabled: !canSpeak, onclick: () => speakLetter(script, letter) }, '🔊 音を聞く')),
      h('dl', { class: 'letter-info' },
        h('dt', {}, '名前'), h('dd', {}, letter.name),
        h('dt', {}, '音'), h('dd', {}, `${letter.kana}（${letter.sound}）`),
        h('dt', {}, '画数'), h('dd', {}, `${letter.strokes.length}画`)),
      h('p', { class: 'tip' }, letter.note),
      h('div', { class: 'row center' }, btn('← まえ', () => go(index - 1), 'small ghost'), btn('つぎ →', () => go(index + 1), 'small'))),
    h('section', { class: 'panel' },
      h('h3', {}, 'ほかの文字'),
      h('div', { class: 'letter-grid' }, script.letters.map((l, i) =>
        h('a', { class: 'letter-cell', href: `#/letters/${script.id}/${i}`, lang: script.lang, 'aria-current': i === index ? 'true' : false, 'aria-label': `${l.ch} ${l.name}` }, l.ch))),
      h('p', { class: 'center' }, h('a', { class: 'link', href: '#/letters' }, 'ほかの文字を見る'))),
  );
}

/** 声で読む（文字の画面と同じ声。外部通信なし） */
function speakIn(script, text) { speakLetter(script, { say: text }); }

/** 覚え方と読み方のコツ。ハングルは組み立て体験つき */
function letterTipsScreen(script) {
  const exRow = ([text, kana, meaning]) => h('li', { class: 'tip-ex' },
    h('button', { type: 'button', class: 'tip-ex-text', lang: script.lang, disabled: !canSpeak, 'aria-label': `${text} を聞く`, onclick: () => speakIn(script, text.replace(/[·←→]/g, ' ')) }, text),
    h('span', { class: 'tip-ex-kana', lang: 'ja' }, kana || readingOf(text, script.lang)),
    meaning ? h('small', {}, meaning) : null);
  render(
    h('section', { class: 'panel' },
      h('p', { class: 'eyebrow' }, '💡 覚え方と読み方のコツ'),
      h('h1', { class: 'title' }, script.name),
      h('p', { class: 'hint' }, '例の文字を押すと、端末の声で読みます。読み方のカタカナは目安です（未監修）。'),
      h('a', { class: 'pack-link', href: `#/letters/${script.id}/0` }, '✍️ 書き順を見る'),
      h('a', { class: 'pack-link', href: `#/letters/${script.id}/words` }, '🪧 単語の書き方と看板を読む')),
    ...TIPS[script.id].map((t, i) => [h('section', { class: 'panel' },
      h('h2', {}, `${i + 1}. ${t.title}`),
      h('p', {}, t.text),
      h('ul', { class: 'tip-ex-list' }, t.ex.map(exRow))),
    // ハングルは「組み立て」のコツのすぐ下で試せるようにする
    i === 0 && script.id === 'hangul' ? hangulBuilder(script) : null]).flat(),
    h('p', { class: 'center' }, h('a', { class: 'link', href: '#/letters' }, 'ほかの文字を見る')),
  );
}

const RTL_SCRIPTS = new Set(['arabic', 'hebrew']); // 右から左へ書く文字
/** 単語の組み立てと、看板・標識・メニューを読む練習 */
function lettersWordsScreen(script) {
  const words = WORDS[script.id];
  const readOf = (x) => x.kana || readingOf(x.text, script.lang);
  const stage = h('div', { class: 'word-stage' });
  const show = (w) => {
    const steps = buildSteps(w.text, script.id);
    const list = h('ol', { class: 'word-steps', dir: RTL_SCRIPTS.has(script.id) ? 'rtl' : 'ltr', 'aria-label': `${w.text} を書く順番` }, steps.map((st, i) => {
      const li = h('li', { class: i === steps.length - 1 ? 'word-step last' : 'word-step', lang: script.lang }, st);
      li.style.setProperty('--delay', `${i * 0.6}s`);
      return li;
    }));
    stage.replaceChildren(list,
      h('p', { class: 'word-read' }, h('strong', { lang: script.lang }, w.text), h('span', { class: 'tip-ex-kana', lang: 'ja' }, readOf(w)), h('span', {}, `「${w.meaning}」`)),
      h('p', { class: 'tip' }, w.note),
      h('div', { class: 'row center' },
        btn('もう一度', () => show(w), 'small'),
        h('button', { type: 'button', class: 'btn small ghost', disabled: !canSpeak, onclick: () => speakIn(script, w.text) }, '🔊 音を聞く')));
  };
  const sign = (sg) => h('li', { class: 'sign-item' },
    h('button', { type: 'button', class: `sign sign-${SIGN_KINDS.includes(sg.kind) ? sg.kind : 'info'}`, disabled: !canSpeak, 'aria-label': `${sg.text} を聞く`, onclick: () => speakIn(script, sg.text) },
      h('span', { class: 'sign-text', lang: script.lang }, sg.text),
      sg.sub ? h('span', { class: 'sign-sub', lang: script.lang }, sg.sub) : null),
    h('span', { class: 'tip-ex-kana', lang: 'ja' }, readOf(sg)),
    h('small', {}, sg.meaning));
  render(
    h('section', { class: 'panel' },
      h('p', { class: 'eyebrow' }, '🪧 単語と看板を読む'),
      h('h1', { class: 'title' }, script.name),
      h('p', { class: 'hint' }, '文字を組み合わせた書き方と、街でよく見る表示の読み方。看板は練習用に作ったもので、実在のお店の表示ではありません（未監修）。'),
      h('div', { class: 'row' },
        h('a', { class: 'pack-link', href: `#/letters/${script.id}/0` }, '✍️ 書き順'),
        h('a', { class: 'pack-link', href: `#/letters/${script.id}/tips` }, '💡 コツ'))),
    h('section', { class: 'panel' },
      h('h2', {}, '組み合わせて書く'),
      h('p', { class: 'hint' }, script.id === 'hangul' ? '子音・母音・パッチムの順に、四角の中に組み立てていきます。' : '1文字ずつ足していくと、形がつながったり変わったりする様子がわかります。'),
      h('div', { class: 'row word-picks' }, words.map((w) => h('button', { type: 'button', class: 'btn small ghost', lang: script.lang, onclick: () => show(w) }, w.text))),
      stage),
    h('section', { class: 'panel' },
      h('h2', {}, '看板・表示を読む'),
      h('p', { class: 'hint' }, '出口・トイレ・営業中・メニューなど、旅行や毎日の生活でよく見る表示です。押すと声で読みます。'),
      h('ul', { class: 'sign-list' }, SIGNS[script.id].map(sign))),
    h('p', { class: 'center' }, h('a', { class: 'link', href: '#/letters' }, 'ほかの文字を見る')),
  );
  show(words[0]);
}

/** ハングルの組み立て体験（選んだ部品は保存しない） */
function hangulBuilder(script) {
  const pick = { cho: 'ㅎ', jung: 'ㅏ', jong: 'ㄴ' };
  const big = h('div', { class: 'build-out', lang: 'ko' });
  const formula = h('p', { class: 'build-formula' });
  const kana = h('p', { class: 'build-kana', lang: 'ja' });
  const layout = h('p', { class: 'hint' });
  const groups = {};
  const update = () => {
    const ch = composeHangul(pick.cho, pick.jung, pick.jong);
    big.textContent = ch;
    formula.textContent = `${pick.cho} ＋ ${pick.jung}${pick.jong ? ` ＋ ${pick.jong}` : ''} ＝ ${ch}`;
    kana.textContent = `読み方: ${readingOf(ch, 'ko')}`;
    layout.textContent = hangulLayout(pick.jung, pick.jong);
    for (const [key, btns] of Object.entries(groups)) for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.part === pick[key]));
  };
  const row = (key, label, parts) => {
    groups[key] = parts.map((p) => h('button', { type: 'button', class: 'part-btn', lang: 'ko', 'data-part': p, 'aria-pressed': 'false', onclick: () => { pick[key] = p; update(); } }, p || 'なし'));
    return h('div', { class: 'build-row' }, h('span', { class: 'build-label' }, label), h('div', { class: 'build-parts' }, groups[key]));
  };
  const panel = h('section', { class: 'panel build' },
    h('h2', {}, '組み立ててみよう'),
    h('p', { class: 'hint' }, '子音・母音・パッチムを選ぶと、1文字ができあがります。'),
    h('div', { class: 'build-stage' }, big, h('div', {}, formula, kana, layout,
      h('button', { type: 'button', class: 'btn small ghost', disabled: !canSpeak, onclick: () => speakIn(script, big.textContent) }, '🔊 音を聞く'))),
    row('cho', '子音', BUILD.cho),
    row('jung', '母音', BUILD.jung),
    row('jong', 'パッチム', BUILD.jong));
  update();
  return panel;
}

// ---- 数字とお金の読み方 ----
let numLangPick = null; // 数字の画面で選んでいる言語（保存しない）
/** その言語の標準の声で読む（なかまの声ではなく、数をはっきり聞かせる） */
function speakText(text, lang) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const picked = pickVoice(voices, [LANGS[lang].speech]);
  u.lang = picked ? picked.voice.lang : LANGS[lang].speech;
  if (picked) u.voice = picked.voice;
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

function numbersScreen() {
  const lang = numLangPick && NUMBER_LANGS.includes(numLangPick) ? numLangPick : (NUMBER_LANGS.includes(state.lang) ? state.lang : 'en');
  const tabs = h('div', { class: 'langs', role: 'radiogroup', 'aria-label': '言語' },
    NUMBER_LANGS.map((code) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(lang === code), class: 'seg',
      onclick: () => { numLangPick = code; numbersScreen(); } }, LANGS[code].label)));
  const row = (label, words) => (words ? h('li', { class: 'num-row' },
    h('span', { class: 'num-label' }, label),
    h('div', { class: 'num-body' }, h('p', { class: 'num-words', lang }, words), readingEl(words, lang)),
    h('button', { type: 'button', class: 'play', 'aria-label': `${label} を聞く`, disabled: !canSpeak, onclick: () => speakText(words, lang) }, '▶')) : null);
  const list = (items) => h('ul', { class: 'num-list' }, items);
  // 好きな数・金額を入れて読む（入力は保存しない。数字とカンマだけ受け付ける）
  const out = h('ul', { class: 'num-list' });
  const msg = h('p', { class: 'hint', role: 'status' });
  const input = h('input', { type: 'text', inputmode: 'numeric', maxlength: '7', class: 'num-input', 'aria-label': '読みたい数（0〜99,999）', placeholder: '例: 12800' });
  const read = () => {
    const n = parseAmount(input.value);
    out.replaceChildren();
    if (n == null) { msg.textContent = `0〜${formatNumber(MAX_NUMBER)} の数を入れてください。`; return; }
    msg.textContent = '';
    out.append(row(formatNumber(n), numberWords(n, lang)), row(`${formatNumber(n)}円`, yenWords(n, lang)));
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') read(); });
  render(
    h('section', { class: 'panel' },
      h('h1', { class: 'title' }, '数字とお金の読み方'),
      h('p', { class: 'hint' }, '値段・時間・計算でよく使う数の言い方。▶で聞いて、まねして言ってみましょう。読み方はモック用で未監修です。'),
      tabs),
    h('section', { class: 'panel' },
      h('h2', {}, '数字'),
      list([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 21, 30, 45, 99, 100, 1000, 10000].map((n) => row(formatNumber(n), numberWords(n, lang))))),
    h('section', { class: 'panel' },
      h('h2', {}, 'お金（値段）'),
      list([100, 540, 1980, 3500, 10000, 12800, 19800].map((n) => row(`${formatNumber(n)}円`, yenWords(n, lang)))),
      h('div', { class: 'row' }, input, btn('読む', read, 'small')), msg, out),
    h('section', { class: 'panel' },
      h('h2', {}, '計算（たし算・ひき算・かけ算・わり算）'),
      list([[3, '+', 4], [10, '-', 3], [6, '×', 7], [20, '÷', 4], [1500, '+', 500]].map(([a, op, b]) => {
        const m = mathWords(a, op, b, lang);
        return m ? row(m.expr, m.words) : null;
      }))),
    h('section', { class: 'panel' },
      h('h2', {}, '分数・小数・パーセント'),
      list([
        row('1/2', fractionWords(1, 2, lang)), row('1/3', fractionWords(1, 3, lang)), row('3/4', fractionWords(3, 4, lang)),
        row('0.5', decimalWords('0.5', lang)), row('3.14', decimalWords('3.14', lang)),
        row('10%', percentWords(10, lang)), row('25%', percentWords(25, lang)), row('50%', percentWords(50, lang)), row('100%', percentWords(100, lang)),
      ])),
  );
}

function route() {
  screenId += 1;
  session = null;
  lesson = null;
  chat = null;
  if (canSpeak) window.speechSynthesis.cancel();
  const r = location.hash || '#/';
  if (r === '#/friends') friends();
  else if (r === '#/phrases') phrases();
  else if (r === '#/draw') draw();
  else if (r === '#/plans') plans();
  else if (r === '#/ai') aiChat();
  else if (r === '#/scenes') scenesIndex(null);
  else if (r === '#/letters') lettersIndex();
  else if (r === '#/numbers') numbersScreen();
  else if (r.startsWith('#/letters/')) {
    const [scriptId, idx] = r.slice('#/letters/'.length).split('/');
    const tipsOf = idx === 'tips' ? findLetter(scriptId, 0) : null;
    if (tipsOf && Object.prototype.hasOwnProperty.call(TIPS, tipsOf.script.id)) { letterTipsScreen(tipsOf.script); return; }
    const wordsOf = idx === 'words' ? findLetter(scriptId, 0) : null;
    if (wordsOf && Object.prototype.hasOwnProperty.call(WORDS, wordsOf.script.id)) { lettersWordsScreen(wordsOf.script); return; }
    const found = findLetter(scriptId, idx ?? 0);
    if (found && found.letter) letterScreen(found.script, found.index);
    else lettersIndex();
  }
  else if (r.startsWith('#/scenes/')) {
    const [packId, sceneId] = r.slice('#/scenes/'.length).split('/');
    const found = sceneId ? findScene(packId, sceneId) : null;
    if (found) sceneScreen(found.pack, found.scene);
    else if (!sceneId && SCENE_PACKS.some((p) => p.id === packId)) scenesIndex(packId);
    else scenesIndex(null);
  } else home();
}
window.addEventListener('hashchange', route);
document.getElementById('nav-home').addEventListener('click', goHome);
if (!canSpeak) document.getElementById('no-speech').hidden = false;
// 画面の上の「読み方 ON/OFF」: 読み方のある画面でだけ出す
const readingPill = document.getElementById('reading-pill');
readingPill.addEventListener('click', flipReading);
new MutationObserver(() => { readingPill.hidden = !root.querySelector('.reading'); }).observe(root, { childList: true, subtree: true });
applyReading();
route();
