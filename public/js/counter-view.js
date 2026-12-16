import { el } from './dom.js?v=2.0.0';
import { recordTime } from './bean-record.js?v=2.0.0';
import { basketFor } from './brew-setup.js?v=2.0.0';
import { newShotProfile, programmedShotSeconds } from './shot-form-view.js?v=2.0.0';
import { counterHistory, estimateTrial } from './counter.js?v=2.0.0';
import { createCounterScene } from './counter-scene-view.js?v=2.0.0';

const button = (text, action, className = '') => {
    const node = el('button', className, text);
    node.type = 'button';
    node.onclick = action;
    return node;
};
const profileLabel = id => typeof id === 'string' && id ? id.replace('bianca-', '').replaceAll('-', ' ').toUpperCase() : 'Unlabeled';
const shotDate = shot => new Date(recordTime(shot.date)).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'});
const round = value => Math.round(value*10)/10;
const labeled = (node, name) => {
    node.setAttribute('aria-label', name);
    return node;
};

export const renderCounter = ({ panel, bean, machineId, profile, recipe, suggestion, logs, draft, onDraft, firstShot, ready, loading, onRetry, onLog, onSetup, onMachine, onDetail }) => {
    const base = firstShot || recipe?.shot;
    const dose = base?.dose || profile.defaultDose || 18;
    const profileUsed = newShotProfile(machineId, base);
    const seconds = programmedShotSeconds(profileUsed, machineId, profile);
    const basket = basketFor(base?.basketId, machineId);
    const history = counterHistory(bean, logs, machineId, base?.basketId);
    const initial = { grind: base?.grind || (base ? suggestion?.grind ?? '' : ''), dose, yield: base?.yield || round(dose*2) };
    const fields = {};
    const stage = el('div', 'counter-stage');
    const machine = labeled(el('select','machine-switch'), 'Active machine');
    machine.append(new Option('Lelit Elizabeth','elizabeth'),new Option('Lelit Bianca','bianca'));
    machine.value = machineId;
    machine.onchange = async () => {
        machine.disabled = true;
        panel.inert = true;
        status.textContent = 'Switching machine…';
        try { await onMachine(machine.value); }
        catch {
            machine.value = machineId;
            machine.disabled = false;
            status.textContent = 'Machine change failed. Check your connection and retry.';
        } finally { panel.inert = false; }
    };
    const status = el('span','counter-status');
    status.setAttribute('role','status');
    const bar = el('div','counter-bar');
    bar.append(machine,button('Bag details →', () => onDetail(bean.id)));
    const artwork = el('div','counter-art');
    const draw = createCounterScene(artwork, machineId, bean);
    const dial = labeled(el('div','counter-dial'),'Grinder dial • drag horizontally or use arrow keys');
    dial.tabIndex = 0;
    dial.setAttribute('role','slider');
    dial.setAttribute('aria-valuemin', '0');
    dial.setAttribute('aria-valuemax', '9999');
    const readout = el('span','scale-reading');
    const play = button('▶ Preview', () => animate(), 'counter-play');
    const transport = el('div','transport');
    transport.append(play, readout);
    artwork.append(dial);
    stage.append(bar, artwork, transport, status);

    const deck = el('div','counter-deck');
    const tabs = el('div','counter-tabs');
    const next = button('Next shot', () => switchMode(false));
    const past = button('History · ' + history.length, () => switchMode(true));
    tabs.append(next,past);
    const plan = el('div','counter-plan');
    const archive = el('div','counter-history');
    deck.append(tabs,plan,archive);
    panel.append(stage,deck);

    const meta = [basket?.name || 'No basket',profileLabel(profileUsed),seconds && seconds+' s programmed'].filter(Boolean).join(' · ');
    const guidance = el('div','counter-guidance');
    const instruction = firstShot ? 'First shot · start with 16 g on P1.' : recipe?.reason || (base?.grind ? 'Use your recipe settings.' :
        initial.grind !== '' ? 'Based on similar shots.' : 'Enter a grind or open setup to save a recipe.');
    const headline = el('strong','home-setup-next');
    const advice = el('div');
    guidance.append(headline,advice);
    const metrics = el('div','counter-metrics');
    const ratio = el('strong','counter-ratio');
    const estimate = el('div','counter-estimate');
    estimate.setAttribute('role','status');
    const reset = button('Reset', () => {
        for (const key in fields) fields[key].value = initial[key];
        refresh();
    });
    const line = el('div','counter-line');
    line.append(ratio, reset);
    const details = el('details','counter-method');
    details.append(el('summary','','How estimates work'),el('div','',
        'Median of the last 3–8 complete shots with this bag, known roast date, machine, basket, program, dose and grind. Excludes reported channeling. ' +
        (seconds ? 'Matching programmed time estimates yield. Changing the target only changes the comparison.' :
            'Shots within 1 g of your target estimate time.') + ' Assumes the same grinder. The pour is illustrative.'));
    const actions = el('div','home-setup-actions');
    const edit = button(bean.brewSetups?.[machineId] ? 'Edit setup' : 'Set up shot', () => onSetup(bean.id));
    const log = button('Log shot', () => onLog(bean.id, changed() || !recipe ? trial() : null, changed()), 'counter-log');
    actions.append(edit,log);
    plan.append(guidance,el('div','counter-meta',meta),metrics,line,estimate,details,actions);

    let browsing = false;
    let index = history.length - 1;
    let pin = 0;
    let frame = 0;
    const trial = () => ({ ...base, profileUsed, dose:fields.dose.value, grind:fields.grind.value, yield:fields.yield.value, time:'' });
    const changed = () => Object.keys(fields).some(key => fields[key].value !== String(initial[key]));
    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        play.textContent = browsing ? '▶ Replay' : '▶ Preview';
        artwork.classList.remove('pouring');
        status.textContent = browsing ? 'Illustration based on recorded time and yield' : 'Drag the grinder dial or edit the numbers';
    };
    const show = (progress=1, pouring=false) => {
        const shot = browsing ? history[index] : trial();
        draw({ grind: shot.grind, weight: shot.yield || 0, progress, pouring });
        readout.textContent = browsing ? `#${index+1} · ${shot.yield} g in ${shot.time} s` : `Target · ${shot.yield || '—'} g`;
    };
    const animate = () => {
        if (frame) { stop(); show(); return; }
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            show();
            status.textContent = 'Reduced motion · ' + readout.textContent;
            return;
        }
        const start = performance.now();
        const duration = Math.min(12000, browsing ? Number(history[index].time)*200 : (seconds || 30)*160);
        status.textContent = 'Illustrated pour · accelerated';
        artwork.classList.add('pouring');
        play.textContent = '■ Stop';
        const tick = now => {
            const progress = Math.min(1, Math.max(0,(now-start)/duration));
            if (progress === 1 || document.hidden || !panel.isConnected || !artwork.offsetWidth) {
                stop(); show(); return;
            }
            show(progress,true);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
    };
    const refresh = () => {
        stop();
        const valid = Object.values(fields).every(field => field.checkValidity());
        const shot = trial();
        const dirty = changed();
        log.disabled = !valid || !ready;
        play.disabled = !valid;
        headline.textContent = dirty ? (shot.grind ? 'Trial grind '+shot.grind : 'Trial settings')
            : recipe?.reason ? 'Next grind '+initial.grind : 'Starting point';
        advice.textContent = dirty && initial.grind !== '' ? 'Suggested '+initial.grind+' · '+instruction : instruction;
        log.textContent = dirty ? 'Log with trial' : 'Log shot';
        reset.disabled = !dirty;
        dial.setAttribute('aria-valuenow',shot.grind || '0');
        dial.setAttribute('aria-valuetext',shot.grind || 'Unset');
        if (ready) onDraft(dirty ? { grind:shot.grind, dose:shot.dose, yield:shot.yield } : null);
        ratio.textContent = valid ? (dirty ? 'Trial' : 'Target')+' · 1:'+(shot.yield/shot.dose).toFixed(2) : 'Check values';
        const result = estimateTrial(bean, history, machineId, shot, seconds);
        const delta = round(result.median - shot.yield);
        estimate.textContent = !valid ? 'Use positive grams and a nonnegative grind.' :
            !ready ? (loading ? 'Loading shot history…' : 'Shot history unavailable.') :
            !basket || !bean.currentRoastDate ? 'Add a basket and roast date for estimates.' :
            result.count < 3 ? `No estimate · ${result.count} of 3 matches needed.` :
            `Estimate · ${result.median} ${result.unit} (${result.min}–${result.max}, ${result.count} shots)` +
            (seconds ? (delta ? ` · ${Math.abs(delta)} g ${delta>0?'above':'below'} target` : ' · on target') : '');
        show();
    };
    for (const [key,title] of [['grind','Grind'],['dose','Dose · g'],['yield','Target · g']]) {
        const box = el('div','counter-field');
        const input = fields[key] = labeled(el('input'),title);
        input.type = 'number';
        input.inputMode = 'decimal';
        input.min = key==='grind' ? '0' : '0.1';
        input.step = 'any';
        if (key==='grind') input.max = '9999';
        input.required = key!=='grind' || initial.grind!=='';
        input.value = draft?.[key] ?? initial[key];
        input.placeholder = '—';
        input.oninput = refresh;
        const adjust = n => {
            input.value = Math.max(Number(input.min),round(Number(input.value)+n));
            refresh();
        };
        const step = key==='yield' ? 1 : 0.1;
        const controls = el('div','field-steps');
        controls.append(labeled(button('−',()=>adjust(-step)),'Decrease '+title),labeled(button('+',()=>adjust(step)),'Increase '+title));
        box.append(el('span','',title), input, controls);
        metrics.append(box);
    }
    let drag;
    const turn = value => {
        fields.grind.value = Math.min(9999,Math.max(0,round(value)));
        refresh();
    };
    dial.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return;
        dial.setPointerCapture(event.pointerId);
        drag = { id:event.pointerId, x:event.clientX, start:Number(fields.grind.value) };
    };
    dial.onpointermove = event => {
        if (drag?.id === event.pointerId) turn(drag.start + Math.round((event.clientX-drag.x)/12)/10);
    };
    dial.onlostpointercapture = () => { drag = null; };
    dial.onkeydown = event => {
        const value = Number(fields.grind.value);
        const keys = { ArrowRight:value+.1, ArrowUp:value+.1, ArrowLeft:value-.1, ArrowDown:value-.1,
            PageUp:value+1, PageDown:value-1, Home:0, End:9999 };
        if (Object.hasOwn(keys,event.key)) { event.preventDefault(); turn(keys[event.key]); }
    };
    if (!ready) {
        metrics.inert = true;
        play.hidden = true;
        past.disabled = true;
        if (!loading) plan.append(button('Retry history',onRetry));
    }
    const scrub = labeled(el('input','history-scrub'),'Dial-in history, oldest to newest');
    scrub.type = 'range';
    scrub.min = 0;
    scrub.max = Math.max(0,index);
    scrub.disabled = history.length < 2;
    scrub.oninput = () => { index = Number(scrub.value); compare(); };
    const track = el('div','grind-track');
    // Keep the range input as the single accessible control for long histories.
    const chart = el('div','grind-chart');
    chart.setAttribute('aria-hidden','true');
    if (history.length > 90) chart.classList.add('dense');
    const settings = history.map(shot => Number(shot.grind));
    const low = settings.reduce((a,b) => Math.min(a,b),Infinity);
    const high = settings.reduce((a,b) => Math.max(a,b),-Infinity);
    for (const grind of settings) {
        const bar = el('i');
        bar.style.height = (high === low ? 60 : 15 + 85*(grind-low)/(high-low))+'%';
        chart.append(bar);
    }
    track.append(chart,scrub);
    const table = el('table','shot-table');
    table.setAttribute('aria-live','polite');
    const marker = el('strong');
    const prev = labeled(button('←',()=>{ index--; compare(); }),'Previous shot');
    const after = labeled(button('→',()=>{ index++; compare(); }),'Next recorded shot');
    const pinButton = button('Pin for comparison',()=>{ pin=index; compare(); });
    const nav = el('div','history-nav');
    nav.append(prev,marker,after);
    const compare = () => {
        stop();
        show();
        const shot = history[index];
        scrub.value=index;
        chart.querySelector('.selected')?.classList.remove('selected');
        chart.children[index].classList.add('selected');
        chart.querySelector('.pinned')?.classList.remove('pinned');
        chart.children[pin].classList.add('pinned');
        scrub.setAttribute('aria-valuetext',`Shot ${index+1}, ${shotDate(shot)}`);
        marker.textContent = '#' + (index+1) + ' · ' + shotDate(shot);
        prev.disabled = index===0;
        after.disabled = index===history.length-1;
        pinButton.disabled = pin===index;
        pinButton.textContent = pin===index ? 'Pinned · choose another shot' : 'Pin #'+(index+1)+' for comparison';
        const ref = history[pin];
        const header = el('tr');
        header.append(el('th','','Measured'),el('th','','#'+(index+1)),el('th','','Pinned #'+(pin+1)));
        table.replaceChildren(header);
        for (const [title,format] of [['Grind',s=>s.grind],['Dose',s=>s.dose+' g'],['Yield',s=>s.yield+' g'],
            ['Time',s=>s.time+' s'],['Program',s=>profileLabel(s.profileUsed)],['Taste',s=>s.taste||'—']]) {
            const row = el('tr');
            row.append(el('th','',title),el('td','',format(shot)),el('td','',format(ref)));
            table.append(row);
        }
    };
    if (history.length) archive.append(el('div','counter-meta',(basket?.name || 'Basket unrecorded')+' · Grind history'),nav,track,table,pinButton);
    else archive.append(el('p','',ready ? 'No complete shots for this bag, roast, machine and basket yet.' : 'Shot history unavailable.'));
    const switchMode = value => {
        browsing = value;
        plan.hidden = value;
        archive.hidden = !value;
        dial.hidden = value || !ready;
        next.setAttribute('aria-pressed',String(!value));
        past.setAttribute('aria-pressed',String(value));
        play.disabled = !history.length;
        if (!value) refresh();
        else if (history.length) compare();
        else {
            stop();
            draw({ grind:'', weight:0, progress:0 });
            status.textContent = '';
            readout.textContent = 'No replay';
        }
    };
    switchMode(false);
};
