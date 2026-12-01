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

  console.log(`Roulette Workflow Tests: ${passed} passed, ${failed} failed`);
  return { passed, failed };
}

runRouletteWorkflowTests();
