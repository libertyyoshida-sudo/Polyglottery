import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANS, PLAN_BY_ID, WORKERS_AI, neuronsPerTurn, usdOf, freeTrialCapacity, trialLeft, useTrial, priceLabel } from '../site/js/plans.js';
import { SCENARIOS, nextNode } from '../site/js/aidemo.js';

test('プランは 無料 < 機械音声 < AI会話 < リアル会話 の順に高くなる', () => {
  assert.deepEqual(PLANS.map((p) => p.id), ['free', 'voice', 'ai', 'live']);
  for (let i = 1; i < PLANS.length; i++) assert.ok(PLANS[i].priceJpy > PLANS[i - 1].priceJpy);
  assert.equal(PLAN_BY_ID.free.priceJpy, 0);
  assert.ok(PLAN_BY_ID.free.aiTurnsPerDay > 0, '無料でもAI会話をお試しできる');
  assert.ok(PLAN_BY_ID.live.liveSessionsPerMonth > 0 && PLAN_BY_ID.live.login, 'リアル会話はログイン必須');
  assert.equal(priceLabel(PLAN_BY_ID.free), '無料');
  assert.equal(priceLabel(PLAN_BY_ID.ai), '1,480円/月');
});

test('コスト: 1往復は数十 neurons 未満、無料枠で100人以上が5往復お試しできる', () => {
  const text = neuronsPerTurn();
  const voice = neuronsPerTurn({ sttSec: 8, ttsSec: 5 });
  assert.ok(text > 4 && text < 7, `text ${text}`);
  assert.ok(voice > text && voice < 20, `voice ${voice}`);
  const cap = freeTrialCapacity({ perTurn: voice, turnsPerUser: PLAN_BY_ID.free.aiTurnsPerDay });
  assert.ok(cap.users >= 100, `users ${cap.users}`);
  assert.ok(cap.turns * voice <= WORKERS_AI.freeNeuronsPerDay * 0.8 + 1e-9, '無料枠の8割を超えない');
  // AI会話プランを毎日上限まで使っても、AIの原価は月に数十円
  const monthlyUsd = usdOf(voice * PLAN_BY_ID.ai.aiTurnsPerDay * 30);
  assert.ok(monthlyUsd < 1, `monthly ${monthlyUsd}`);
  assert.throws(() => neuronsPerTurn({ model: 'melotts' }));
});

test('お試し回数: 日付が変わると戻り、上限で止まる', () => {
  const L = 5;
  assert.equal(trialLeft(null, '2026-12-13', L), 5);
  let t = null;
  for (let i = 0; i < L; i++) t = useTrial(t, '2026-12-13', L);
  assert.deepEqual(t, { day: '2026-12-13', used: 5 });
  assert.equal(trialLeft(t, '2026-12-13', L), 0);
  assert.equal(useTrial(t, '2026-12-13', L), null);
  assert.equal(trialLeft(t, '2026-12-14', L), 5);
  assert.deepEqual(useTrial(t, '2026-12-14', L), { day: '2026-12-14', used: 1 });
});

test('台本: どの選択肢も存在する場面につながり、すべて終わりにたどり着く', () => {
  for (const sc of SCENARIOS) {
    assert.ok(sc.nodes[sc.start], sc.id);
    for (const [id, n] of Object.entries(sc.nodes)) {
      assert.equal(n.ai.length, 2, `${sc.id}.${id}`);
      if (n.end) { assert.equal(n.choices.length, 0); continue; }
      assert.ok(n.choices.length >= 2, `${sc.id}.${id} は2択以上`);
      n.choices.forEach((c, i) => assert.equal(nextNode(sc, id, i), c.next));
    }
    // 終わりにたどり着けない場面がない
    const reach = (id, seen = new Set()) => sc.nodes[id].end || (!seen.has(id) && sc.nodes[id].choices.some((c) => reach(c.next, new Set([...seen, id]))));
    for (const id of Object.keys(sc.nodes)) assert.ok(reach(id), `${sc.id}.${id}`);
  }
  assert.equal(nextNode(SCENARIOS[0], 'q1', 99), null);
});
