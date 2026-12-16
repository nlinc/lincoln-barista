import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { recommendStartingGrind } from '../public/js/shot-analytics.js';
import { renderGrindSuggestion } from '../public/js/brew-setup-view.js';

const source = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');

for (const { grinds, expected } of [
    { grinds: [6.3, 6.4, 6.5, 6.6], expected: '6.5' },
    { grinds: [8, 8.1, 8.2, 8.3], expected: '8.2' },
    { grinds: [6.4, 6.45, 6.5], expected: '6.5' },
    { grinds: [6.3, 6.4, 6.5], expected: '6.4' },
    { grinds: [6.3, 6.44, 6.5], expected: '6.4' },
    { grinds: [6.3, 6.449, 6.5], expected: '6.4' }
]) {
    test(`Log Shot recommends and applies ${expected} for history ${grinds.join(', ')}`, t => {
        const bean = { id: 'nerve-tonic', name: 'Nerve Tonic Espresso', roaster: 'Anodyne', roastLevel: 'Espresso' };
        const logs = grinds.map(grind => ({ beanId: bean.id, machineId: 'elizabeth', basketId: 'pullman-15',
            date: new Date().toISOString(), grind: String(grind), dose: '16', yield: '32', time: '30', taste: 'balanced' }));
        const original = structuredClone(logs);
        const nodes = new Map();
        const document = { getElementById: id => {
            if (!nodes.has(id)) nodes.set(id, { value: '', textContent: '', hidden: false, focus() { document.activeElement = this; } });
            return nodes.get(id);
        } };
        const previous = globalThis.document;
        globalThis.document = document;
        t.after(() => { globalThis.document = previous; });
        document.getElementById('input-shot-basket').value = 'pullman-15';
        document.getElementById('input-shot-dose').value = '16';
        const input = document.getElementById('input-shot-grind');
        input.value = '7';
        let previews = 0;
        const app = { renderExtractionPreview() { previews++; } };
        const start = source.indexOf('    grindSuggestion:');
        const end = source.indexOf('    saveBagSetup:', start);
        Object.assign(app, vm.runInNewContext('({' + source.slice(start, end) + '})', {
            app, document, recommendStartingGrind, renderGrindSuggestion,
            allLogsLoaded: true, allLogsCache: logs, catalogBeans: [bean], currentActiveBean: bean,
            activeMachineId: () => 'elizabeth', bagBrewSetup: () => ({ ratio: 2 }), currentRecipeShot: null, shotGrindPlan: null
        }));

        app.updateGrindSuggestion('shot');
        assert.ok(document.getElementById('shot-grind-suggestion').textContent.startsWith(`Try grind ${expected} ·`));
        assert.equal(document.getElementById('shot-use-grind').textContent, `Use grind ${expected}`);
        assert.equal(document.getElementById('shot-use-grind').hidden, false);
        assert.equal(input.value, '7');
        app.useSuggestedGrind('shot');
        assert.equal(String(input.value), expected);
        assert.equal(document.activeElement, input);
        assert.equal(previews, 1);
        assert.deepEqual(logs, original);

        document.getElementById('input-log-shot-id').value = 'historical-shot';
        input.value = '6.45';
        app.updateGrindSuggestion('shot');
        assert.equal(document.getElementById('shot-use-grind').hidden, true);
        app.useSuggestedGrind('shot');
        assert.equal(input.value, '6.45');
        assert.deepEqual(logs, original);
    });
}
