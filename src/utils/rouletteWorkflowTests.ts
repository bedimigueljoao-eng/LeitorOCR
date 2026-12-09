import assert from 'node:assert/strict';
import { analyzeSpins } from './rouletteEngine';
import { evaluateRouletteMasterBetAccuracy } from '../modules/strategy/masterBetEngine';

export function runRouletteWorkflowTests(): { passed: number; failed: number } {
  let passed = 0;
  let failed = 0;

  const check = (name: string, fn: () => void) => {
    try {
      fn();
      passed++;
    } catch (err) {
      failed++;
      console.error(`[FAIL] ${name}:`, err);
    }
  };

  check('1. Loading 150 prior spins starts session at 0% hits / 0% errors while generating suggestions', () => {
    const prior150 = Array.from({ length: 150 }, (_, i) => (i * 7 + 3) % 37);
    const analysis = analyzeSpins([], 'neighbors', 1000, 10, prior150);

    assert.equal(analysis.totalSpins, 150);
    assert.equal(analysis.lastNumber, prior150[0]);
    assert.equal(analysis.accuracy.evaluatedRounds, 0);
    assert.equal(analysis.accuracy.totalHits, 0);
    assert.equal(analysis.accuracy.totalMisses, 0);
    assert.equal(analysis.accuracy.overallRatePct, 0);
    assert.equal(analysis.accuracy.overallErrorRatePct, 0);
    assert.ok(analysis.suggestedChips.length >= 5);
    assert.ok(analysis.accuracy.tableHistoryRounds > 0);
  });

  check('2. Marking new session spins updates both Hit % and Error % across all 7 markets and Master Bet', () => {
    // 120 prior spins biased to black so Master Bet recommends Red or similar clear signal
    const prior120 = Array.from({ length: 120 }, (_, i) => (i < 6 ? 2 : (i * 5 + 1) % 37));
    const sessionSpins = [1, 14, 2, 19]; // 4 marked spins (newest first)

    const analysis = analyzeSpins(sessionSpins, 'neighbors', 1000, 10, prior120);
    assert.equal(analysis.accuracy.evaluatedRounds, 4);
    assert.equal(analysis.accuracy.totalAttempts, 4 * 7);
    assert.equal(
      analysis.accuracy.totalHits + analysis.accuracy.totalMisses,
      analysis.accuracy.totalAttempts
    );
    assert.ok(
      Math.abs(
        analysis.accuracy.overallRatePct + analysis.accuracy.overallErrorRatePct - 100
      ) < 0.01
    );

    for (const m of analysis.accuracy.byMarket) {
      assert.equal(m.hits + m.misses, m.attempts);
      assert.ok(Math.abs(m.ratePct + m.errorRatePct - 100) < 0.01);
    }

    const masterAcc = evaluateRouletteMasterBetAccuracy(sessionSpins, prior120, {
      initialBalanceAoa: 1000,
      currentBalanceAoa: 1000,
      unitPct: 2,
      dailyStopLossPct: 15,
      dailyStopWinPct: 25,
    });
    assert.equal(masterAcc.totalSessionRounds, 4);
    assert.equal(masterAcc.hits + masterAcc.misses, masterAcc.evaluatedBets);
    if (masterAcc.evaluatedBets > 0) {
      assert.ok(Math.abs(masterAcc.hitRatePct + masterAcc.errorRatePct - 100) < 0.01);
    }
  });

  check('3. Adaptive walk-forward detects wheel jump & exposes confidence metadata + dual coverage', () => {
    // Sequence with repeated clockwise wheel jump (+5) and red/black trend
    const wheelOrder = [
      0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
      5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
    ];
    const chrono: number[] = [];
    let pos = 1;
    for (let i = 0; i < 60; i++) {
      chrono.push(wheelOrder[pos]);
      pos = (pos + 5) % wheelOrder.length;
    }
    const newestFirst = [...chrono].reverse();
    const analysis = analyzeSpins(newestFirst.slice(0, 10), 'neighbors', 1000, 10, newestFirst.slice(10));

    assert.ok(analysis.fieldSuggestions.fieldMeta && analysis.fieldSuggestions.fieldMeta.length === 7);
    assert.ok(analysis.fieldSuggestions.dualDozenLabel?.includes('Dúzia'));
    assert.ok(analysis.fieldSuggestions.dualColumnLabel?.includes('Col'));
    assert.equal(analysis.fieldSuggestions.dominantWheelJump, 5);
  });

  check('4. Full walk-forward evaluation on 150 prior + 60 session spins runs under 150ms', () => {
    const prior150 = Array.from({ length: 150 }, (_, i) => (i * 11 + 2) % 37);
    const sess60 = Array.from({ length: 60 }, (_, i) => (i * 13 + 7) % 37);
    const t0 = Date.now();
    const res = analyzeSpins(sess60, 'neighbors', 1000, 10, prior150);
    const elapsed = Date.now() - t0;
    assert.equal(res.accuracy.evaluatedRounds, 60);
    assert.ok(elapsed < 150, `Expected <150ms, took ${elapsed}ms`);
  });

  console.log(`Roulette Workflow Tests: ${passed} passed, ${failed} failed`);
  return { passed, failed };
}

runRouletteWorkflowTests();
