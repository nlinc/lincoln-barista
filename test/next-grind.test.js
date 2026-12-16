import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bestShotFor, nextGrindFor, recipeForNextShot } from '../public/js/best-shot.js';
import { getBrewAdvice } from '../public/js/brew-advice.js';

const setup = { basketId: 'pullman-15', dose: 16, ratio: 2, grind: '6.5', profileUsed: 'p1', temperatureUnit: 'F' };
const bean = { id: 'bag', currentRoastDate: '2026-12-01', roastLevel: 'Medium', brewSetups: { elizabeth: setup } };
const shot = (n, grind, weight, overrides = {}) => ({
    id: String(n), date: { seconds: 1796400000 + n }, beanId: bean.id, roastDate: bean.currentRoastDate,
    machineId: 'elizabeth', profileUsed: 'p1', basketId: setup.basketId, dose: '16', time: '30',
    grind: String(grind), yield: String(weight), ...overrides
});
const next = (logs, direction) => nextGrindFor(bean, logs, 'elizabeth', direction);

describe('next grind', () => {
    it('follows the latest P1 result independently of the historical best and input order', () => {
        const logs = [];
        const steps = [
            [6.5, 30, '6.5', /keep/i],
            [6.5, 41.4, '6.4', /finer/i],
            [6.4, 24.8, '6.4', /repeat.*once/i],
            [6.3, 41.7, '6.2', /finer/i],
            [6.2, 32.6, '6.2', /keep/i]
        ];
        for (const [grind, weight, expected, reason] of steps) {
            const latest = Object.freeze(shot(logs.length, grind, weight));
            logs.push(latest);
            for (const order of [logs.slice(), logs.slice().reverse(), [...logs.slice(1), logs[0]]]) {
                const result = next(Object.freeze(order));
                assert.equal(result.shot, latest);
                assert.equal(result.grind, expected);
                assert.match(result.reason, reason);
            }
        }
        const balanced = { ...logs[0], taste: 'balanced' };
        const history = [balanced, ...logs.slice(1)];
        assert.equal(bestShotFor(bean, history, 'elizabeth').shot, balanced);
        assert.equal(next(history).shot, logs.at(-1));
        assert.equal(setup.grind, '6.5');
    });

    it('confirms a reversal once, then moves after a repeated miss in either direction', () => {
        for (const direction of ['lower', 'higher']) {
            const finer = direction === 'lower' ? 6.4 : 6.6;
            const fast = shot(1, 6.5, 42), slow = shot(2, finer, 25);
            assert.equal(next([fast], direction).grind, String(finer));
            assert.equal(next([slow, fast], direction).grind, String(finer));
            assert.equal(next([slow, shot(3, finer, 25), fast], direction).grind, '6.5');
            assert.equal(next([slow, shot(3, 6.5, 42)], direction).grind, '6.5');
            assert.equal(next([slow, shot(3, 6.5, 42), shot(4, 6.5, 42)], direction).grind, String(finer));
        }
    });

    it('does not revive old conflicts after a success or an unrelated grind change', () => {
        const fast = shot(1, 6.5, 42), slow = shot(3, 6.4, 25);
        for (const middle of [shot(2, 6.4, 32), shot(2, 6.8, 42), shot(2, 6.5, 42, { channelingObserved: true })]) {
            assert.equal(next([fast, slow, middle]).grind, '6.5');
        }
    });

    it('compares reversals only within the same program, basket and measured dose', () => {
        const slow = shot(2, 6.4, 25);
        for (const change of [{ profileUsed: 'p2' }, { profileUsed: '' }, { dose: 16.5 }, { basketId: 'stock-elizabeth' }]) {
            const fast = shot(1, 6.5, 42, change);
            assert.equal(nextGrindFor({ ...bean, brewSetups: {} }, [fast, slow], 'elizabeth').grind, '6.5');
        }
        const fast = shot(1, 6.5, 42, { dose: 16 });
        assert.equal(next([fast, shot(1.5, 6.3, 32, { profileUsed: 'p2' }), slow]).grind, '6.4');
    });

    it('scopes complete records as for best shot, including legacy dates and machine labels', () => {
        const valid = shot(1, 6.2, 32, { roastDate: '12/1/26', machineId: undefined, dose: '17' });
        const invalid = [{ beanId: 'other' }, { roastDate: '' }, { machineId: 'bianca' }, { basketId: '' },
            { dose: 17.1 }, { dose: 0 }, { grind: '' }, { time: '' }, { yield: '' }, { date: 'unknown' }];
        const ignored = invalid.map((change, index) => shot(index + 2, 7, 45, change));
        assert.equal(next(ignored), null);
        assert.equal(next([]), null);
        assert.equal(nextGrindFor(null, [valid], 'elizabeth'), null);
        assert.equal(next([...ignored, valid]).shot, valid);
        const bianca = shot(3, 5.7, 41, { machineId: 'bianca', profileUsed: 'bianca-standard' });
        assert.equal(nextGrindFor(bean, [valid, bianca], 'bianca').shot, bianca);
    });

    it('holds for both kinds of recorded channeling before considering a move', () => {
        for (const flags of [{ channelingObserved: true }, { taste: 'channeling' }]) {
            const result = next([shot(1, 6.4, 45, flags)]);
            assert.equal(result.grind, '6.4');
            assert.match(result.reason, /prep/i);
        }
    });

    it('uses flow, roast and resolved advice even when yield points the other way', () => {
        for (const [weight, time, status, movement, expected] of [
            [32, 20, 'fast', /finer/i, '6.4'], [32, 45, 'slow', /coarser/i, '6.6'],
            [40, 50, 'slow', /coarser/i, '6.6'], [25, 15, 'fast', /finer/i, '6.4'],
            [36, 45, 'slow', /coarser/i, '6.6']
        ]) {
            const log = shot(1, 6.5, weight, { time });
            const advice = getBrewAdvice(log, bean.roastLevel);
            assert.match(advice.text, movement);
            assert.equal(advice.status, status);
            assert.equal(next([log]).grind, expected);
            assert.match(next([log]).reason, movement);
        }
        const dark = { ...bean, roastLevel: 'Dark' };
        assert.equal(nextGrindFor(dark, [shot(1, 6.5, 35)], 'elizabeth').grind, '6.4');
    });

    it('keeps zero valid and avoids negative or floating point artifacts', () => {
        for (const [setting, weight, expected] of [[0, 42, '0'], [0, 25, '0.1'], [0.3, 42, '0.2'], [6.9, 25, '7']]) {
            assert.equal(next([shot(1, setting, weight)]).grind, expected);
        }
        assert.doesNotMatch(next([shot(1, 0, 42)]).reason, /try one step finer/i);
    });
});

it('keeps an unsaved bag’s measured yield and time out of the next recipe', () => {
    const last = shot(1, 6.5, 41.4);
    const recipe = recipeForNextShot({ ...bean, brewSetups: {} }, [last], 'elizabeth', null, 'higher');
    assert.equal(recipe.shot.grind, '6.6');
    assert.equal(recipe.action, 'Finer');
    assert.equal(recipe.shot.yield, '32');
    assert.equal(recipe.shot.time, '');
    assert.equal(recipe.bestGrind, null);
    assert.equal(last.yield, '41.4');
    assert.equal(next([shot(2, 6.45, 32)]).grind, '6.5');
});
