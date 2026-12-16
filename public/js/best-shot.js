import { normalizeRoastDate, recordTime } from "./bean-record.js?v=1.18.14";
import { bagBrewSetup, profilesFor } from "./brew-setup.js?v=1.18.14";
import { getBrewAdvice } from "./brew-advice.js?v=1.18.14";
import { recordMachineId } from "./machine-config.js?v=1.18.14";
import { validateShot } from "./shot-analytics.js?v=1.18.14";

export const chooseBestShot = (logs, roastLevel, targetRatio = 2) => {
    const complete = logs.filter(log => validateShot(log).valid)
        .sort((a, b) => recordTime(b.date) - recordTime(a.date));
    if (!complete.length) return null;
    const successful = complete.filter(log => !log.channelingObserved &&
        (log.taste === 'balanced' || (!log.taste && getBrewAdvice(log, roastLevel).status === 'good')));
    const ratioDistance = shot => Math.abs(Number(shot.yield) / Number(shot.dose) - targetRatio);
    successful.sort((a, b) => Number(b.taste === 'balanced') - Number(a.taste === 'balanced') ||
        Number(getBrewAdvice(b, roastLevel).status === 'good') - Number(getBrewAdvice(a, roastLevel).status === 'good') ||
        ratioDistance(a) - ratioDistance(b) || recordTime(b.date) - recordTime(a.date));
    return { shot: successful[0] || complete[0], status: successful.length ? 'Best' : 'Resume' };
};

const scopedShots = (bean, logs, machineId, setup) => logs.filter(shot =>
    shot.beanId === bean.id && recordMachineId(shot) === machineId &&
    normalizeRoastDate(shot.roastDate) === normalizeRoastDate(bean.currentRoastDate) &&
    (!setup || (shot.basketId === setup.basketId && Math.abs(Number(shot.dose) - setup.dose) <= 1)));

export const bestShotFor = (bean, logs, machineId) => {
    if (!bean) return null;
    const setup = bagBrewSetup(bean, machineId);
    return chooseBestShot(scopedShots(bean, logs, machineId, setup), bean.roastLevel, setup?.ratio || 2);
};

const channeling = shot => shot.channelingObserved || shot.taste === 'channeling';

export const nextGrindFor = (bean, logs, machineId, finerDirection = 'lower') => {
    if (!bean) return null;
    const complete = scopedShots(bean, logs, machineId, bagBrewSetup(bean, machineId))
        .filter(log => recordTime(log.date) && validateShot(log).valid)
        .sort((a, b) => recordTime(b.date) - recordTime(a.date));
    const shot = complete[0];
    if (!shot) return null;

    const setting = Math.max(0, Math.round(Number(shot.grind) * 10) / 10);
    const hold = reason => ({ shot, grind: String(setting), action: 'Repeat', reason });
    if (channeling(shot)) return hold(`Check puck prep for channeling and repeat at ${setting}.`);
    const { status } = getBrewAdvice(shot, bean.roastLevel);
    if (status === 'good') return hold(`In recipe range. Keep ${setting} and confirm by taste.`);

    const finer = status === 'fast';
    const step = finer === (finerDirection === 'higher') ? 1 : -1;
    const target = Math.max(0, Math.round(setting * 10) + step) / 10;
    if (target === setting) return hold('Already at zero. Check puck prep and repeat at zero.');

    // Only the previous comparable attempt can trigger a repeat. A second miss releases the hold.
    const previous = complete.find(log => log !== shot && log.profileUsed === shot.profileUsed &&
        log.basketId === shot.basketId && Number(log.dose) === Number(shot.dose));
    if (previous && Number(previous.grind) === target && !channeling(previous) &&
        getBrewAdvice(previous, bean.roastLevel).status === (finer ? 'slow' : 'fast')) {
        return hold(`${target} ran ${finer ? 'slow' : 'fast'} and ${setting} ran ${status}. Repeat ${setting} once.`);
    }
    const reason = `${setting} ran ${status}. Try ${target}, one step ${finer ? 'finer' : 'coarser'}.`;
    return { shot, grind: String(target), action: finer ? 'Finer' : 'Coarser', reason };
};

export const recipeWithBestGrind = (bean, logs, machineId, recipe) => {
    const best = bestShotFor(bean, logs, machineId);
    if (!best) return recipe;
    if (recipe?.status !== 'Saved') return { ...best, bestShotId: best.status === 'Best' ? best.shot.id : null };
    if (best.status !== 'Best' && recipe.shot.grind !== '') return recipe;
    const profileUsed = profilesFor(machineId).includes(best.shot.profileUsed) ? best.shot.profileUsed : recipe.shot.profileUsed;
    return { ...recipe, bestShotId: best.status === 'Best' ? best.shot.id : null,
        shot: { ...recipe.shot, profileUsed, grind: String(best.shot.grind) } };
};

// Predictions are transient. Only a measured shot can become the saved best.
export const recipeForNextShot = (bean, logs, machineId, recipe, finerDirection) => {
    const historical = recipeWithBestGrind(bean, logs, machineId, recipe);
    const next = nextGrindFor(bean, logs, machineId, finerDirection);
    if (!next) return historical;

    const latest = next.shot;
    // With no setup, show the default 1:2 target instead of the last measured yield.
    const targets = recipe?.status === 'Saved' ? recipe.shot : {
        basketId: latest.basketId, dose: latest.dose, yield: String(Math.round(Number(latest.dose) * 20) / 10),
        time: '', tampForceLb: latest.tampForceLb, brewTemperature: latest.brewTemperature,
        temperatureUnit: latest.temperatureUnit
    };
    const profileUsed = profilesFor(machineId).includes(latest.profileUsed) ? latest.profileUsed : targets.profileUsed;
    return {
        status: 'Next',
        action: next.action,
        bestGrind: historical?.bestShotId ? String(historical.shot.grind) : null,
        reason: next.reason,
        shot: { ...targets, profileUsed, grind: next.grind }
    };
};
