import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { careChecklist, homeCareSummary, latestCareRecords } from "../public/js/care-status.js";

describe("machine care checklist", () => {
    it("uses the newest same-day record even when fetch order is arbitrary", () => {
        const older = { type: "Machine clean", completedDate: "2026-09-21", nextDueDate: "2026-09-25", createdAt: { seconds: 10 } };
        const newer = { type: "Machine clean", completedDate: "2026-09-21", nextDueDate: "2026-09-30", createdAt: { seconds: 20 } };
        assert.equal(latestCareRecords([older, newer]).get("Machine clean"), newer);
        assert.equal(careChecklist("elizabeth", [older, newer], "2026-09-28").find(item => item.preset.type === "Machine clean").state, "upcoming");
    });

    it("separates never-logged scheduled work from due cleaning and respects saved due dates", () => {
        const fresh = careChecklist("elizabeth", [], "2026-09-28");
        assert.equal(fresh.find(item => item.preset.type === "Steam wand clean").state, "due");
        assert.equal(fresh.find(item => item.preset.type === "Backflush").state, "untracked");
        const records = [{ type: "Backflush", completedDate: "2026-09-01", nextDueDate: "2026-10-15" }];
        assert.equal(careChecklist("elizabeth", records, "2026-09-28").find(item => item.preset.type === "Backflush").state, "upcoming");
    });

    it("marks completed daily care done only on the local date key", () => {
        const records = [{ type: "Daily group and tray care", completedDate: "2026-09-28" }];
        assert.equal(careChecklist("bianca", records, "2026-09-28").find(item => item.preset.type === "Daily group and tray care").state, "done");
        assert.equal(careChecklist("bianca", records, "2026-09-29").find(item => item.preset.type === "Daily group and tray care").state, "due");
    });

    it('prioritizes overdue scheduled work, tracks completion, and shows the next scheduled task', () => {
        const records = [
            { type: 'Backflush', completedDate: '2026-08-01', nextDueDate: '2026-09-01' },
            { type: 'Machine clean', completedDate: '2026-10-07', nextDueDate: '2026-10-14' },
            { type: 'Steam wand clean', completedDate: '2026-10-09' }
        ];
        const summary = homeCareSummary('elizabeth', records, '2026-10-09');
        assert.equal(summary.visible[0].preset.type, 'Backflush');
        assert.equal(summary.done, 1);
        assert.equal(summary.next.preset.type, 'Machine clean');
        assert.equal(summary.next.nextDueDate, '2026-10-14');
        assert.ok(!summary.visible.some(task => task.preset.type === 'Steam wand clean'));
    });
});

it('lists every overdue preset by date, excluding due today, untracked and superseded reminders', () => {
    const records = [
        { type: 'Detergent backflush', completedDate: '2026-09-01', nextDueDate: '2026-09-08' },
        { type: 'Detergent backflush', completedDate: '2026-09-21', nextDueDate: '2026-09-28' },
        { type: 'Water filter', completedDate: '2026-05-01', nextDueDate: '2026-09-01' },
        { type: 'Portafilter and basket soak', completedDate: '2026-09-15' },
        { type: 'Steam wand deep clean', completedDate: '2026-09-10' },
        { type: 'Professional annual service', completedDate: '2025-01-01' }
    ];
    const summary = homeCareSummary('bianca', records, '2026-09-28');
    assert.deepEqual(summary.overdue.map(task => task.preset.title),
        ['Professional service', 'Water filter', 'Wand deep clean', 'Metal parts soak']);
    assert.deepEqual(summary.visible, summary.overdue);
    assert.equal(summary.due.length, 7);
    assert.deepEqual(homeCareSummary('elizabeth', [], '2026-09-28').overdue, []);
});

it('starts compact on short screens, keeps user toggles and clears stale overdue text', async t => {
    const { renderCareHome } = await import('../public/js/maintenance-view.js');
    const { localDateKey, maintenancePresetsFor } = await import('../public/js/machine-config.js');
    const nodes = new Map();
    const node = () => ({ dataset: {}, classList: { toggle() {} }, append() {}, replaceChildren() {}, setAttribute() {}, addEventListener() {} });
    const get = id => {
        if (!nodes.has(id)) nodes.set(id, node());
        return nodes.get(id);
    };
    const original = { window: globalThis.window, document: globalThis.document };
    t.after(() => Object.assign(globalThis, original));
    let height = 667;
    globalThis.window = { matchMedia: query => ({ matches: height <= Number(query.match(/\d+/)[0]) }) };
    globalThis.document = { getElementById: get, createElement: node };
    const details = get('care-home-details');
    const reminder = get('care-home-overdue');
    const records = [{ type: 'Backflush', completedDate: '2020-01-01' }];
    const render = changes => renderCareHome({ machineId: 'elizabeth', records, loaded: true, ...changes });
    render({});
    assert.equal(details.open, false);
    assert.match(reminder.textContent, /1 overdue.*Backflush/);
    assert.match(get('care-home-summary').textContent, /4 to do/);
    details.open = true;
    render({ pending: new Set(['Backflush']) });
    assert.equal(details.open, true);
    render({ records: maintenancePresetsFor('elizabeth').map(({ type }) => ({ type, completedDate: localDateKey() })) });
    assert.equal(reminder.textContent, '');
    assert.match(get('care-home-summary').textContent, /5 done today/);
    render({ compact: true });
    assert.equal(details.open, false);
    height = 844;
    render({});
    assert.equal(details.open, true);
    details.open = false;
    render({ error: true });
    assert.equal(reminder.textContent, '');
    render({});
    assert.equal(details.open, false);
    render({ loaded: false });
    assert.equal(reminder.textContent, '');
});
