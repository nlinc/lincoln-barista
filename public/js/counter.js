import { normalizeRoastDate, recordTime } from './bean-record.js?v=2.0.0';
import { recordMachineId } from './machine-config.js?v=2.0.0';
import { basketFor, profilesFor } from './brew-setup.js?v=2.0.0';
import { validateShot } from './shot-analytics.js?v=2.0.0';

export const counterHistory = (bean, logs, machineId, basketId) => logs.filter(log =>
    log.beanId === bean.id && recordMachineId(log) === machineId &&
    normalizeRoastDate(log.roastDate) === normalizeRoastDate(bean.currentRoastDate) &&
    (log.basketId || '') === (basketId || '') && recordTime(log.date) && validateShot(log).valid
).sort((a,b) => recordTime(a.date) - recordTime(b.date));

// Timed programs fix duration. For manual shots match the intended endpoint instead.
export const estimateTrial = (bean, logs, machineId, trial, seconds) => {
    const { basketId, profileUsed, dose, grind } = trial;
    const timed = ['p1','p2'].includes(profileUsed);
    const unit = timed ? 'g' : 's';
    const unavailable = { count: 0, unit };
    if (!basketFor(basketId, machineId) || !normalizeRoastDate(bean.currentRoastDate) ||
        !profilesFor(machineId).includes(profileUsed) || (timed && !seconds) ||
        !String(grind ?? '').trim() || !(Number(trial.yield) > 0)) return unavailable;
    const matches = counterHistory(bean, logs, machineId, basketId).filter(log =>
        !log.channelingObserved && log.taste !== 'channeling' && log.profileUsed === profileUsed &&
        Number(log.dose) === Number(dose) && Number(log.grind) === Number(grind) &&
        (timed ? Number(log.time) === seconds : Math.abs(Number(log.yield) - Number(trial.yield)) <= 1)
    ).slice(-8);
    const count = matches.length;
    if (count < 3) return { count, unit };
    const values = matches.map(log => Number(timed ? log.yield : log.time)).sort((a,b) => a-b);
    const median = (values[Math.floor(count/2)] + values[Math.floor((count-1)/2)]) / 2;
    return { count, unit, median: Math.round(median * 10) / 10, min: values[0], max: values.at(-1) };
};
