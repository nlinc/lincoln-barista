import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as form from '../public/js/shot-form-view.js';

const shot = { grind: '0', time: '30', dose: '16', yield: '32' };

test('blank measurements explain what to enter and zero retains its own meaning', () => {
    const valid = { checkValidity: () => true };
    assert.deepEqual(form.shotFormErrors(shot, valid), {});
    assert.deepEqual(form.shotFormErrors({ grind: '', time: '', dose: '', yield: '' }, valid), {
        grind: 'Enter a valid grind setting.', time: 'Enter the shot time in seconds.',
        dose: 'Enter the dose in grams.', yield: 'Enter the actual yield in grams.'
    });
    assert.deepEqual(form.shotFormErrors({ ...shot, yield: '0' }, valid), { yield: 'Yield must be greater than zero.' });
    assert.deepEqual(form.shotFormErrors(shot, { checkValidity: () => false }), { tamp: 'Use 5–100 lb in half-pound steps, or leave blank.' });
});

function fixture(t) {
    const nodes = {}, events = [], details = { open: false };
    const original = { document: globalThis.document, window: globalThis.window };
    t.after(() => Object.assign(globalThis, original));
    globalThis.document = {
        getElementById: id => nodes[id] ||= {
            id, hidden: true, textContent: '', attrs: {},
            setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; },
            getAttribute(k) { return this.attrs[k]; },
            focus() { document.activeElement = this; },
            closest: () => details,
            getBoundingClientRect() { return this.rect; }
        },
        querySelector: () => footer
    };
    globalThis.window = { innerHeight: 667, getComputedStyle: () => ({ position: 'fixed' }),
        requestAnimationFrame: fn => events.push(fn), scrollBy: ({ top }) => { events.push(top); } };
    const footer = document.getElementById('footer');
    footer.rect = { top: 590 };
    document.getElementById('top-bar').rect = { bottom: 0 };
    return { details, footer, events, node: document.getElementById };
}

test('failed save focuses the first error and moves the whole message above the actual footer', t => {
    const { node, events, footer } = fixture(t);
    const input = node('input-shot-yield'), error = node('shot-yield-error');
    input.rect = { top: 602, bottom: 650 };
    error.rect = { bottom: 692 };
    form.renderShotFieldErrors({ yield: 'Enter grams.' }, true);
    assert.equal(document.activeElement, input);
    assert.equal(input.attrs['aria-invalid'], 'true');
    assert.equal(error.hidden, false);
    assert.equal(error.textContent, 'Enter grams.');
    events.shift()();
    const scroll = events.shift();
    assert.ok(602 - scroll >= 0 && 692 - scroll < footer.rect.top);
    input.rect.top = 250;
    error.rect.bottom = 350;
    form.revealShotError();
    assert.equal(events.length, 0);
    window.visualViewport = { height: 275, offsetTop: 10 };
    form.revealShotError();
    assert.ok(events.shift() > 65);
    form.renderShotFieldErrors();
    assert.equal(error.hidden, true);
    assert.equal(input.attrs['aria-invalid'], undefined);
    form.revealShotError();
    assert.equal(events.length, 0);
});

test('measurement order wins and invalid optional tamp opens its disclosure only when focused', t => {
    const { details, node } = fixture(t);
    form.renderShotFieldErrors({ tamp: 'Range', dose: 'Grams', grind: 'Grind' }, true);
    assert.equal(document.activeElement, node('input-shot-grind'));
    assert.equal(details.open, false);
    form.renderShotFieldErrors({ tamp: 'Range' }, true);
    assert.equal(details.open, true);
    assert.equal(document.activeElement, node('input-shot-tamp'));
    assert.equal(node('shot-tamp-error').hidden, false);
});
