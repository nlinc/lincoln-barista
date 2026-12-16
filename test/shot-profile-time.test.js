import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import * as form from '../public/js/shot-form-view.js';

const source = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const profile = { b1: { infusion: 4, bloom: 6, brew: 25 }, b2: { infusion: 5, bloom: 7, brew: 31 }, defaultDose: 16,
    startingPoints: { elizabeth: { ownedBasketIds: [] }, bianca: { ownedBasketIds: [] } } };
function controller(t, { machine = 'elizabeth', selected = 'p1' } = {}) {
    const nodes = new Map();
    const document = { getElementById: id => {
        if (!nodes.has(id)) nodes.set(id, { value: '', dataset: {}, hidden: false, placeholder: '', textContent: '',
            classList: { toggle() {}, add() {}, remove() {} },
            options: ['manual', 'p1', 'p2', 'bianca-standard'].map(value => ({ value, hidden: machine === 'bianca' ? value.startsWith('p') : value.startsWith('bianca') })) });
        return nodes.get(id);
    } };
    const previous = globalThis.document;
    globalThis.document = document;
    t.after(() => { globalThis.document = previous; });
    const app = { resetShotErrors() {}, applyMachineUi() {}, renderExtractionPreview() {}, router() {}, updateGrindSuggestion() {}, grindSuggestion() {} };
    const context = { document, app, userProfile: structuredClone(profile), currentActiveBean: { id: 'bag' }, logsCache: [], currentRecipeShot: null, shotGrindPlan: null,
        haptic() {}, activeMachineId: () => machine, activeMachineProfile: () => ({ temperatureUnit: 'F', brewTemperature: 200 }),
        bagBrewSetup: () => null, renderShotBaskets() {}, updateTemperatureUnitLabels() {}, convertTemperature: x => x,
        recipeForNextShot: () => ({ shot: { profileUsed: selected, dose: 16, yield: 32, time: 19, grind: 6 } }),
        recordMachineId: log => log?.machineId || 'elizabeth', ...form };
    const start = source.indexOf('    openLogShot:');
    const end = source.indexOf('    renderExtractionPreview:', start);
    Object.assign(app, vm.runInNewContext('({' + source.slice(start, end) + '})', context));
    return { app, nodes, document, context };
}

test('a new P1 recipe uses current programmed seconds, not the old shot time', t => {
    const { app, document } = controller(t);
    app.openLogShot();
    assert.equal(document.getElementById('input-shot-profile').value, 'p1');
    assert.equal(String(document.getElementById('input-shot-time').value), '35');
    assert.equal(document.getElementById('input-shot-yield').value, '');
});

test('a new shot shows the last complete result for this bag, roast and machine as a reference', t => {
    const { app, document, context } = controller(t);
    context.currentActiveBean.currentRoastDate = '2026-10-01';
    const previous = { beanId: 'bag', machineId: 'elizabeth', roastDate: '10/1/2026',
        grind: 0, dose: 16, yield: 34.5, time: 31, date: '2026-10-03' };
    context.logsCache.push(previous,
        { ...previous, date: '2026-10-04', yield: '' },
        { ...previous, date: '2026-10-05', roastDate: '2026-09-01', grind: 9 },
        { ...previous, date: '2026-10-06', machineId: 'bianca', grind: 10 },
        { ...previous, date: '2026-10-07', beanId: 'other', grind: 11 });

    app.openLogShot();
    assert.equal(document.getElementById('last-logged-shot').hidden, false);
    assert.equal(document.getElementById('last-logged-shot-values').textContent, 'Grind 0 · 16 g in · 34.5 g out · 31 s');
    assert.equal(document.getElementById('input-shot-yield').value, '');
    assert.equal(String(document.getElementById('input-shot-time').value), '35');

    context.currentActiveBean = { id: 'new-bag', currentRoastDate: '2026-10-01' };
    app.openLogShot();
    assert.equal(document.getElementById('last-logged-shot').hidden, true);
    assert.equal(document.getElementById('last-logged-shot-values').textContent, '');
});

test('a new Elizabeth shot defaults to its programmed P1 duration', t => {
    const { app, document, context } = controller(t);
    context.recipeForNextShot = () => null;
    context.userProfile.b1 = { infusion: 3, bloom: 2, brew: 25 };
    app.openLogShot();
    assert.equal(document.getElementById('input-shot-profile').value, 'p1');
    assert.equal(document.getElementById('input-shot-time').value, '30');
});

test('a recipe keeps its program even when a newer incomplete shot has another button', t => {
    for (const selected of ['manual', 'p1', 'p2']) {
        const { app, document, context } = controller(t, { selected });
        context.currentActiveBean.currentRoastDate = '2026-10-01';
        context.logsCache.push(
            { beanId: 'bag', machineId: 'elizabeth', roastDate: '2026-10-01', profileUsed: 'p2', time: '47', date: '2026-10-03' },
            { beanId: 'bag', machineId: 'elizabeth', roastDate: '2026-10-01', profileUsed: 'p1', date: '2026-10-02' },
            { beanId: 'other', machineId: 'elizabeth', roastDate: '2026-10-01', profileUsed: 'p1', date: '2026-10-05' },
            { beanId: 'bag', machineId: 'bianca', roastDate: '2026-10-01', profileUsed: 'manual', date: '2026-10-06' },
            { beanId: 'bag', machineId: 'elizabeth', roastDate: '2026-09-01', profileUsed: 'manual', date: '2026-10-07' });
        app.openLogShot();
        assert.equal(document.getElementById('input-shot-profile').value, selected);
        assert.equal(document.getElementById('input-shot-time').value, { manual: '', p1: '35', p2: '43' }[selected]);
        assert.equal(document.getElementById('input-shot-yield').value, '');
    }
});

test('an explicitly manual recipe stays manual on the next shot', t => {
    const { app, document, context } = controller(t, { selected: 'manual' });
    context.logsCache.push({ beanId: 'bag', machineId: 'elizabeth', profileUsed: 'manual', time: '31', date: '2026-10-03' });
    app.openLogShot();
    assert.equal(document.getElementById('input-shot-profile').value, 'manual');
    assert.equal(document.getElementById('input-shot-time').value, '');
});

test('P2 selection and quick buttons read the current settings each time', t => {
    const { app, document, context } = controller(t, { selected: 'p2' });
    app.openLogShot();
    assert.equal(document.getElementById('input-shot-time').value, '43');
    app.setTimeFromProfile(1);
    assert.equal(document.getElementById('input-shot-time').value, '35');
    context.userProfile.b2.brew = 40;
    document.getElementById('input-shot-profile').value = 'p2';
    app.syncTimeFromProfile();
    assert.equal(document.getElementById('input-shot-time').value, '52');
});

test('manual and Bianca logging do not reuse a historical or Elizabeth time', t => {
    for (const options of [{ selected: 'manual' }, { machine: 'bianca', selected: 'bianca-standard' }, { machine: 'bianca', selected: 'p1' }]) {
        const { app, document } = controller(t, options);
        app.openLogShot();
        assert.equal(document.getElementById('input-shot-time').value, '');
        assert.equal(document.getElementById('shot-time-hint').hidden, true);
    }
});

test('switching to Manual clears an automatic time but preserves a typed override', t => {
    const { app, document } = controller(t);
    app.openLogShot();
    document.getElementById('input-shot-profile').value = 'manual';
    app.syncTimeFromProfile();
    assert.equal(document.getElementById('input-shot-time').value, '');
    app.setTimeFromProfile(1);
    document.getElementById('input-shot-time').value = '32';
    form.clearProgrammedShotTime();
    document.getElementById('input-shot-profile').value = 'manual';
    app.syncTimeFromProfile();
    assert.equal(document.getElementById('input-shot-time').value, '32');
    assert.equal(document.getElementById('shot-time-hint').hidden, true);
});

test('editing a saved shot retains its recorded time even if the program changed', t => {
    const { app, document, context } = controller(t);
    const log = { id: 'old-shot', beanId: 'bag', machineId: 'elizabeth', profileUsed: 'p1', time: '27', dose: '16', yield: '32', grind: '6', roastDate: '2026-10-01' };
    context.logsCache.push(log);
    context.userProfile.b1.brew = 40;
    const start = source.indexOf('    openEditShot:');
    const end = source.indexOf('    deleteShot:', start);
    app.openEditShot = vm.runInNewContext('({' + source.slice(start, end) + '})', context).openEditShot;
    app.openLogShot();
    app.openEditShot(log.id);
    assert.equal(document.getElementById('input-shot-time').value, '27');
    assert.equal(document.getElementById('input-shot-profile').value, 'p1');
    assert.equal(document.getElementById('shot-time-hint').hidden, true);
    assert.equal(log.time, '27');
});

test('starting-point and tuning entry keep the selected program time', async t => {
    for (const entry of ['starting', 'tuning']) {
        const { app, document, context } = controller(t, { selected: 'p2' });
        const bean = context.currentActiveBean;
        context.beans = [bean];
        context.allLogsCache = [];
        context.startingPlan = { canLog: true, basket: { id: 'pullman-15', name: 'Pullman' }, dose: 16, yield: 32, time: '25–35s', temperature: 200 };
        context.latestTuningShot = () => null;
        context.diagnoseElizabethShot = () => ({ baseline: { dose: 16, yield: 32 } });
        context.diagnoseBiancaShot = context.diagnoseElizabethShot;
        app.loadBeanDetail = async () => {};
        app.renderStartingPoint = () => {};
        document.getElementById('starting-form').reportValidity = () => true;
        document.getElementById('starting-bean').value = bean.id;
        document.getElementById('tuning-bean').value = bean.id;
        const start = source.indexOf(entry === 'starting' ? '    logStartingShot:' : '    logTuningShot:');
        const end = source.indexOf(entry === 'starting' ? '    openTuning:' : '    renderTuningReference:', start);
        Object.assign(app, vm.runInNewContext('({' + source.slice(start, end) + '})', context));
        if (entry === 'starting') await app.logStartingShot();
        else await app.logTuningShot('tuning');
        assert.equal(document.getElementById('input-shot-time').value, '43', entry);
        assert.equal(document.getElementById('input-shot-yield').value, '', entry);
    }
});

test('invalid or unavailable programmed settings do not invent a duration', () => {
    for (const settings of [{}, { b1: { infusion: 0, bloom: 0, brew: 0 } }, { b1: { infusion: -1, bloom: 2, brew: 25 } }, { b1: { brew: 'not a number' } }, { b1: { brew: true } }, { b1: { infusion: 1e308, bloom: 1e308, brew: 25 } }]) {
        assert.equal(form.programmedShotSeconds('p1', 'elizabeth', settings), null);
    }
    assert.equal(form.programmedShotSeconds('p1', 'bianca', profile), null);
    assert.equal(form.programmedShotSeconds('manual', 'elizabeth', profile), null);
    assert.equal(form.programmedShotSeconds('p1', 'elizabeth', { b1: { infusion: '4', bloom: '6', brew: '25' } }), 35);
});

test('editing a shot retains numeric and string zero observations', t => {
    for (const value of [0, '0']) {
        const { app, document, context } = controller(t);
        const log = { id: 'zero-shot', beanId: 'bag', machineId: 'elizabeth', time: '30', dose: '16', yield: '32', grind: '6.2',
            pressureObserved: value, firstDropSeconds: value };
        context.logsCache.push(log);
        const start = source.indexOf('    openEditShot:');
        const end = source.indexOf('    deleteShot:', start);
        app.openEditShot = vm.runInNewContext('({' + source.slice(start, end) + '})', context).openEditShot;
        app.openEditShot(log.id);
        assert.equal(String(document.getElementById('input-shot-pressure').value), '0');
        assert.equal(String(document.getElementById('input-shot-first-drop').value), '0');
        assert.equal(log.pressureObserved, value);
        assert.equal(log.firstDropSeconds, value);
    }
});

test('editing keeps missing observations blank and recorded positive values intact', t => {
    for (const value of [undefined, null, '', 9, '7.5']) {
        const { app, document, context } = controller(t);
        const log = { id: 'observed-shot', beanId: 'bag', machineId: 'bianca', time: '29', dose: '16', yield: '32', grind: '12',
            pressureObserved: value, firstDropSeconds: value };
        context.logsCache.push(log);
        const start = source.indexOf('    openEditShot:');
        const end = source.indexOf('    deleteShot:', start);
        app.openEditShot = vm.runInNewContext('({' + source.slice(start, end) + '})', context).openEditShot;
        app.openEditShot(log.id);
        const expected = String(value ?? '');
        assert.equal(String(document.getElementById('input-shot-pressure').value), expected);
        assert.equal(String(document.getElementById('input-shot-first-drop').value), expected);
    }
});

test('a sour P2 does not replace the balanced recipe program and remains a separate choice', async t => {
    const { app, document, context } = controller(t);
    const node = id => document.getElementById(id);
    const { recipeForNextShot } = await import('../public/js/best-shot.js');
    const { bagBrewSetup, setupRecipe } = await import('../public/js/brew-setup.js');
    Object.assign(context, { recipeForNextShot, bagBrewSetup, setupRecipe });
    const setup = { dose: 16, ratio: 2, basketId: 'pullman-15', profileUsed: 'p1', temperatureUnit: 'F', grind: '7' };
    const good = { id: 'good', beanId: 'bag', date: '2026-10-01', grind: 6.2, dose: 16, yield: 32, time: 30,
        basketId: 'pullman-15', profileUsed: 'p1', taste: 'balanced' };
    const previous = { ...good, id: 'bad', date: '2026-10-02', grind: 0, dose: 18, yield: 39, time: 47,
        basketId: 'pullman-17', profileUsed: 'p2', taste: 'sour' };
    const bean = { id: 'bag', brewSetups: { elizabeth: setup } };
    context.logsCache.push(previous, good);
    context.currentActiveBean = bean;
    const values = () => ['grind', 'dose', 'profile', 'time', 'yield'].map(key => String(node('input-shot-' + key).value));
    app.openLogShot();
    assert.deepEqual(values(), ['6.2', '16', 'p1', '35', '']);
    const action = node('btn-last-shot-settings');
    assert.equal(action.hidden, false);
    action.onclick();
    assert.deepEqual(values(), ['0', '18', 'p2', '43', '']);
    assert.equal(node('input-shot-taste').value, '');
    assert.equal(node('input-shot-first-drop').value, '');
    assert.equal(node('input-shot-yield').placeholder, '32');
    node('input-shot-yield').value = '31';
    action.onclick();
    assert.deepEqual(values(), ['6.2', '16', 'p1', '35', '31']);
    context.currentActiveBean = { id: 'other' };
    app.openLogShot();
    assert.equal(action.hidden, true);
    assert.equal(action.onclick, null);
    assert.equal(node('input-shot-grind').value, '');
    context.currentActiveBean = bean;
    app.openLogShot();
    assert.deepEqual(values(), ['6.2', '16', 'p1', '35', '']);
    assert.equal(setup.grind, '7');
    assert.equal(previous.time, 47);
});

test('unrecorded programs remain reference-only and other machines cannot supply a program', t => {
    const { app, document, context } = controller(t, { machine: 'bianca', selected: 'bianca-standard' });
    const previous = { beanId: 'bag', machineId: 'bianca', date: '2026-10-01', grind: '0', dose: 17, yield: 34, time: 30 };
    context.logsCache.push(previous);
    for (const profileUsed of [undefined, '', 'p2']) {
        previous.profileUsed = profileUsed;
        app.openLogShot();
        assert.equal(document.getElementById('btn-last-shot-settings').hidden, true);
        assert.equal(document.getElementById('last-logged-shot').hidden, false);
        assert.equal(document.getElementById('input-shot-profile').value, 'bianca-standard');
    }
    previous.profileUsed = 'manual';
    app.openLogShot();
    document.getElementById('btn-last-shot-settings').onclick();
    assert.equal(document.getElementById('input-shot-profile').value, 'manual');
    assert.equal(document.getElementById('input-shot-time').value, '');
    assert.equal(document.getElementById('input-shot-yield').value, '');
});

test('Log shot follows successive misses, then holds the new success despite an older balanced best', async t => {
    const { app, document, context } = controller(t);
    const { recipeForNextShot } = await import('../public/js/best-shot.js');
    const { bagBrewSetup, setupRecipe } = await import('../public/js/brew-setup.js');
    Object.assign(context, { recipeForNextShot, bagBrewSetup, setupRecipe });
    const setup = { basketId: 'pullman-15', dose: 16, ratio: 2, grind: '6.5', profileUsed: 'p1', temperatureUnit: 'F' };
    context.currentActiveBean.brewSetups = { elizabeth: setup };
    const field = key => document.getElementById('input-shot-' + key);
    const good = { id: 'good', beanId: 'bag', date: '2026-12-01', basketId: setup.basketId,
        profileUsed: 'p1', grind: '6.5', dose: '16', yield: '32', time: '30', taste: 'balanced' };
    context.logsCache.push(good);
    for (const [grind, weight, expected] of [['6.5','41','6.4'], ['6.4','40','6.3'], ['6.3','38','6.2'], ['6.2','33','6.2']]) {
        const day = context.logsCache.length + 1;
        context.logsCache.push({ ...good, id: String(day), date: '2026-12-0' + day, profileUsed: 'p2', grind, yield: weight, taste: '' });
        app.openLogShot();
        assert.equal(field('grind').value, expected);
        assert.equal(field('profile').value, 'p2');
        assert.equal(field('time').value, '43');
        assert.equal(field('yield').value, '');
        assert.equal(field('yield').placeholder, '32');
        assert.equal(context.shotGrindPlan.bestGrind, '6.5');
        assert.equal(setup.grind, '6.5');
    }
});
