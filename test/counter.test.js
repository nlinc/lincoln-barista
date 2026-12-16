import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counterHistory, estimateTrial } from '../public/js/counter.js';

const bean = { id:'a', currentRoastDate:'2026-12-01' };
const trial = { dose:'16', grind:'6.5', yield:'32', basketId:'pullman-15', profileUsed:'p1' };
const shot = (day, changes={}) => ({ ...trial, machineId:'elizabeth', beanId:'a',
    roastDate:bean.currentRoastDate, date:'2026-12-'+String(day).padStart(2,'0'), time:'30', ...changes });
const history = [shot(6,{yield:34}),shot(4,{yield:31}),shot(5)];

test('counter orders only dated complete measurements for this bag, roast, machine and exact basket', () => {
    const extras = [{beanId:'b'},{machineId:'bianca'},{basketId:''},{basketId:'pullman-17'},
        {roastDate:'2026-11-01'},{roastDate:''},{date:''},{grind:''},{yield:0},{time:null}];
    const logs = [...history,...extras.map(change=>shot(7,change))];
    assert.deepEqual(counterHistory(bean,logs,'elizabeth','pullman-15'), [history[1],history[2],history[0]]);
    assert.deepEqual(counterHistory(bean,logs,'elizabeth',''), [shot(7,{basketId:''})]);
    assert.equal(estimateTrial(bean,logs,'elizabeth',trial,30).count,3);
});

test('programmed time estimates yield at matching settings only, never copies targets', () => {
    const noise = [{profileUsed:'p2'},{dose:16.1},{grind:6.4},{time:28},{taste:'channeling'},
        {channelingObserved:true},{profileUsed:''}].map(change=>shot(9,change));
    const logs = [...history,...noise];
    const copy = structuredClone(logs);
    assert.deepEqual(estimateTrial(bean,logs,'elizabeth',{...trial,yield:42},30),
        {count:3,unit:'g',median:32,min:31,max:34});
    assert.deepEqual(logs,copy);
    assert.deepEqual(estimateTrial(bean,logs,'elizabeth',trial,28),{count:1,unit:'g'});
    assert.equal(estimateTrial(bean,logs,'elizabeth',trial,null).median,undefined);
});

test('manual estimates use only close endpoints and the newest eight valid records', () => {
    const manual = {...trial,profileUsed:'bianca-paddle'};
    const logs = Array.from({length:10},(_,i)=>shot(3+i,{...manual,machineId:'bianca',time:20+i,yield:31+i%3}));
    assert.deepEqual(estimateTrial(bean,logs,'bianca',manual,null),{count:8,unit:'s',min:22,max:29,median:25.5});
    assert.deepEqual(estimateTrial(bean,logs,'bianca',{...manual,yield:'35'},null),{count:0,unit:'s'});
});

test('unknown dates, missing settings and insufficient matches have no estimate, grind zero is valid', () => {
    const zeros=history.map(log=>({...log,grind:0}));
    assert.equal(estimateTrial(bean,zeros,'elizabeth',{...trial,grind:'0'},30).median,32);
    for (const changes of [{grind:''},{grind:' '},{profileUsed:''},{basketId:''},{yield:''}]) {
        assert.equal(estimateTrial(bean,zeros,'elizabeth',{...trial,...changes},30).median,undefined);
    }
    const unknown=history.map(log=>({...log,roastDate:''}));
    assert.equal(estimateTrial({...bean,currentRoastDate:''},unknown,'elizabeth',trial,30).median,undefined);
    assert.deepEqual(estimateTrial(bean,history.slice(1),'elizabeth',trial,30),{count:2,unit:'g'});
});
