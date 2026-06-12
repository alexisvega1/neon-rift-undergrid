// Unit tests for the pure logic block in index.html (no DOM needed).
'use strict';
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/\/\* ==== PURE BEGIN ==== \*\/([\s\S]*?)\/\* ==== PURE END ==== \*\//);
if (!m) { console.error('FAIL: pure block markers not found'); process.exit(1); }

const exported = {};
// eslint-disable-next-line no-new-func
new Function(`${m[1]}
  Object.assign(arguments[0], {clamp, lerp, xpForLevel, metaCost, coresEarned, defaultSave, mergeSave, fmtTime,
    repTier, sanitizeItem, REP_TIERS, SLOT_NAMES, defaultWorld, sanitizeWorld, composeEnding,
    SAVE_VERSION, MIGRATIONS, migrateSave, genDistricts, districtNeighbors, DISTRICT_COUNT,
    DISTRICT_COLS, DISTRICT_ROWS, LEGACY_DISTRICT_IDS, DISTRICT_IDS, CHASSIS_IDS, TRAIL_IDS,
    sanitizeChassis, sanitizeGarage, sanitizeMaterials, sanitizeConsumables, inventoryCapacity,
    itemScore, applyAutosell, salvageYield, upgradeCost, upgradeItem,
    defaultWorkshop, sanitizeWorkshop, defaultCityStats, sanitizeCityStats,
    rerollAffix, rerollAffixCost, workshopTierCost, createActivity, stepActivity,
    activityReward, activitySpotPos, simulateDraftChoices, ACTIVITY_IDS,
    propertyWorldPos, metroNodePos, metroNodeAt,
    CITIZEN_STYLES, CITIZEN_STYLE_IDS, districtStyleId, pickWeighted, genCitizen,
    genDistrictCrowd, apartmentVisitors, VISITOR_HOMES, VISITOR_LINES,
    ARCHETYPE_LOOKS, CITIZEN_KIT_IDS, archetypeLook,
    FACE_KIT_IDS, ACCESSORY_KIT_IDS, CYBER_KIT_IDS, KIT_GEAR, citizenGear,
    AIRSHIP_CLASSES, AIRSHIP_CLASS_IDS, TRAFFIC_MIX, airTrafficCount, genAirTraffic, airShipPos, AIR_PAD,
    stepBoostEnergy, boostSpeedMul, sanitizeVisualMode, damageVisualTier,
    driveStep, DRIVE3D,
    validateVehicleManifest, vehicleManifestById, vehicleManifestForChassis, chassisVehicleManifestId,
    headingForward, headingToYaw,
    glbVehiclePlanAlign, glbVehicleForwardFlip, r3dVehicleFxLayout,
    VEHICLE_MANIFEST_FIELDS, vehicleDriveMove, chaseCameraPose, chaseCameraBehindDot, chaseCameraFollowStep,
    cockpitCameraPose, levelCameraAngles, cameraHorizonRollRad, cameraUpWorldAlignment, clampChaseCameraY, CHASE_CAM_MAX_PITCH,
    WIN_TIME, defaultShipPerf, sanitizeShipPerf, bossPerfGrant, shipPerfLabel, SHIP_PERF_KEYS,
    overclockHpScale, shouldOfferOverclock, wmdEliteMult,
    VFX_RAIL_CHARGE, railChargeVfx, weaponHudStatus, boltChainPath, mulberry32,
    vehicleSpec, specTris, VEHICLE_SPEC_KINDS, VEHICLE_TRAFFIC_KINDS,
    heroShipVariant, HERO_SHIP_ROLES,
    FOOT_SPEED, FOOT_EMBARK_R, footMoveStep, canDisembark, canEmbark, katanaSwingPhase, footWeaponStep, garageSpotFor,
    chassisIsGroundOnly, canRiftDiveWithChassis,
    genFootPatrols, footHostileStep, footHostileNearPlayer, footRifleStep, footRifleHit,
    FOOT_HOSTILE_ALERT_R, FOOT_RIFLE_RANGE, GROUND_CHASSIS_IDS,
    genStreetTraffic, streetVehiclePos, streetMixFor, STREET_TRAFFIC_MIX,
    CHAOS_CRIME_IDS, CHAOS_CRIME_LABELS, genChaosIncident, stepChaosIncident, chaosIncidentActive,
    chaosDistrictWeight, pickChaosDistrict, chaosSpawnRoll, chaosFleeOffset, chaosDistrictLanes,
    chaosIsCriminalActor, chaosIsThreatCar, chaosActorMarker, chaosCarMarker, chaosAnchorPosSafe,
    chaosResolveIncident, chaosInterventionReward, chaosRepShifts, chaosPlayerStrike,
    chaosFootMeleeHits, chaosFootRifleHits, chaosVehicleRam, chaosVehicleScare, chaosIncidentHud,
    wantedEscalate, wantedTick, wantedLabel,
    buildCityWeaponLoadout, cityWeaponUnlocked, cityWeaponLevel, cityCombatPassives,
    cityHostilePool, cityHostilesNear, cityParkSteer,
    BOOST_MAX, BOOST_DRAIN, BOOST_RECHARGE, BOOST_SPEED_MUL,
    FRONTIER_BIOME_IDS, defaultCityBounds, isInCityBounds, isInFrontier, frontierOutDist,
    frontierBiomeAt, frontierBiomeLabel, frontierBiomeRoadColor, frontierBiomeFog,
    frontierPoi, genFrontierProps, frontierSkyMoons, frontierChunkCoord,
    FACTION_STANDINGS, factionStanding, factionStandingIdx, factionPriceMul, patrolRiskMul,
    businessPermitsNeeded, PROPERTY_IDS, PROPERTY_DEFS, defaultProperties, sanitizeProperties,
    propertyBuyCost, propertyUpgradeCost, propertyPassiveIncome, apartmentStashSlots,
    propertyWorkshopDiscount, districtIsDiscovered, metroTravelCostBase, eliteRaceEntryCost,
    QA_HASHES, isQAHash,
    VEHICLE_CAM_IDS, sanitizeVehicleCam, vehicleCamLabel, diveUsesCockpitSortie, firstPersonCameraPose,
    vehicleCamShowsMesh,
    ckProject, ckSpawnX, ckPickClass, ckAutoTarget, ckApplyHit, CK_ENEMY_STATS, CK_ENEMY_IDS});
`)(exported);
const { clamp, lerp, xpForLevel, metaCost, coresEarned, defaultSave, mergeSave, fmtTime,
  repTier, sanitizeItem, REP_TIERS, SLOT_NAMES, defaultWorld, sanitizeWorld, composeEnding,
  SAVE_VERSION, MIGRATIONS, migrateSave, genDistricts, districtNeighbors, DISTRICT_COUNT,
  DISTRICT_COLS, DISTRICT_ROWS, LEGACY_DISTRICT_IDS, DISTRICT_IDS, CHASSIS_IDS, TRAIL_IDS,
  sanitizeChassis, sanitizeGarage, sanitizeMaterials, sanitizeConsumables, inventoryCapacity,
  itemScore, applyAutosell, salvageYield, upgradeCost, upgradeItem,
  defaultWorkshop, sanitizeWorkshop, defaultCityStats, sanitizeCityStats,
  rerollAffix, rerollAffixCost, workshopTierCost, createActivity, stepActivity,
  activityReward, activitySpotPos, simulateDraftChoices, ACTIVITY_IDS,
  propertyWorldPos, metroNodePos, metroNodeAt,
  CITIZEN_STYLES, CITIZEN_STYLE_IDS, districtStyleId, pickWeighted, genCitizen,
  genDistrictCrowd, apartmentVisitors, VISITOR_HOMES, VISITOR_LINES,
  ARCHETYPE_LOOKS, CITIZEN_KIT_IDS, archetypeLook,
  FACE_KIT_IDS, ACCESSORY_KIT_IDS, CYBER_KIT_IDS, KIT_GEAR, citizenGear,
  AIRSHIP_CLASSES, AIRSHIP_CLASS_IDS, TRAFFIC_MIX, airTrafficCount, genAirTraffic, airShipPos, AIR_PAD,
  stepBoostEnergy, boostSpeedMul, sanitizeVisualMode, damageVisualTier,
  driveStep, DRIVE3D,
  validateVehicleManifest, vehicleManifestById, vehicleManifestForChassis, chassisVehicleManifestId,
  headingForward, headingToYaw,
  glbVehiclePlanAlign, glbVehicleForwardFlip, r3dVehicleFxLayout,
  VEHICLE_MANIFEST_FIELDS, vehicleDriveMove, chaseCameraPose, chaseCameraBehindDot, chaseCameraFollowStep,
  cockpitCameraPose, levelCameraAngles, cameraHorizonRollRad, cameraUpWorldAlignment, clampChaseCameraY, CHASE_CAM_MAX_PITCH,
  WIN_TIME, defaultShipPerf, sanitizeShipPerf, bossPerfGrant, shipPerfLabel, SHIP_PERF_KEYS,
  overclockHpScale, shouldOfferOverclock, wmdEliteMult,
  VFX_RAIL_CHARGE, railChargeVfx, weaponHudStatus, boltChainPath, mulberry32,
  vehicleSpec, specTris, VEHICLE_SPEC_KINDS, VEHICLE_TRAFFIC_KINDS,
  heroShipVariant, HERO_SHIP_ROLES,
  FOOT_SPEED, FOOT_EMBARK_R, footMoveStep, canDisembark, canEmbark, katanaSwingPhase, footWeaponStep, garageSpotFor,
  chassisIsGroundOnly, canRiftDiveWithChassis,
  genFootPatrols, footHostileStep, footHostileNearPlayer, footRifleStep, footRifleHit,
  FOOT_HOSTILE_ALERT_R, FOOT_RIFLE_RANGE, GROUND_CHASSIS_IDS,
  genStreetTraffic, streetVehiclePos, streetMixFor, STREET_TRAFFIC_MIX,
  CHAOS_CRIME_IDS, CHAOS_CRIME_LABELS, genChaosIncident, stepChaosIncident, chaosIncidentActive,
  chaosDistrictWeight, pickChaosDistrict, chaosSpawnRoll, chaosFleeOffset, chaosDistrictLanes,
  chaosIsCriminalActor, chaosIsThreatCar, chaosActorMarker, chaosCarMarker, chaosAnchorPosSafe,
  chaosResolveIncident, chaosInterventionReward, chaosRepShifts, chaosPlayerStrike,
  chaosFootMeleeHits, chaosFootRifleHits, chaosVehicleRam, chaosVehicleScare, chaosIncidentHud,
  wantedEscalate, wantedTick, wantedLabel,
  buildCityWeaponLoadout, cityWeaponUnlocked, cityWeaponLevel, cityCombatPassives,
  cityHostilePool, cityHostilesNear, cityParkSteer,
  BOOST_MAX, BOOST_DRAIN, BOOST_RECHARGE, BOOST_SPEED_MUL,
  FRONTIER_BIOME_IDS, defaultCityBounds, isInCityBounds, isInFrontier, frontierOutDist,
  frontierBiomeAt, frontierBiomeLabel, frontierBiomeRoadColor, frontierBiomeFog,
  frontierPoi, genFrontierProps, frontierSkyMoons, frontierChunkCoord,
  FACTION_STANDINGS, factionStanding, factionStandingIdx, factionPriceMul, patrolRiskMul,
  businessPermitsNeeded, PROPERTY_IDS, PROPERTY_DEFS, defaultProperties, sanitizeProperties,
  propertyBuyCost, propertyUpgradeCost, propertyPassiveIncome, apartmentStashSlots,
  propertyWorkshopDiscount, districtIsDiscovered, metroTravelCostBase, eliteRaceEntryCost,
  VEHICLE_CAM_IDS, sanitizeVehicleCam, vehicleCamLabel, diveUsesCockpitSortie, firstPersonCameraPose,
  vehicleCamShowsMesh } = exported;

let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { failed++; console.error('FAIL  ' + name + ' — ' + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

t('clamp bounds values', () => {
  assert(clamp(5, 0, 10) === 5 && clamp(-1, 0, 10) === 0 && clamp(99, 0, 10) === 10);
});
t('lerp interpolates', () => {
  assert(lerp(0, 10, 0.5) === 5 && lerp(2, 2, 0.9) === 2);
});
t('xp curve is positive and strictly increasing', () => {
  let prev = 0;
  for (let l = 1; l <= 1420; l++) {
    const v = xpForLevel(l);
    assert(Number.isInteger(v) && v > 0 && Number.isFinite(v), `level ${l} gave ${v}`);
    assert(v >= prev, `not monotonic at level ${l}`);
    prev = v;
  }
});
t('meta costs grow with level', () => {
  for (let l = 0; l < 5; l++) assert(metaCost(40, l + 1) > metaCost(40, l));
  assert(metaCost(30, 0) === 30);
});
t('cores: greed increases payout, win pays bonus, floor of 1', () => {
  const base = coresEarned(100, 300, 1, 0, false);
  assert(coresEarned(100, 300, 1, 5, false) > base, 'greed had no effect');
  assert(coresEarned(100, 300, 1, 0, true) > base, 'win bonus missing');
  assert(coresEarned(0, 0, 0, 0, false) === 1, 'minimum payout violated');
});
t('mergeSave: round-trips a valid save', () => {
  const s = defaultSave();
  s.cores = 123; s.meta.vit = 3; s.stats.best = 245; s.settings.sound = false;
  const r = mergeSave(JSON.parse(JSON.stringify(s)));
  assert(r.cores === 123 && r.meta.vit === 3 && r.stats.best === 245 && r.settings.sound === false);
});
t('mergeSave: rejects garbage without throwing', () => {
  for (const raw of [null, undefined, 'hi', 42, [], { cores: 'NaN', meta: 7, stats: 'x', settings: 3 },
    { cores: Infinity, meta: { vit: 'lots' }, stats: { best: -5 } }]) {
    const r = mergeSave(raw);
    assert(r.cores === 0 && Object.keys(r.meta).length === 0, 'garbage leaked into save');
    assert(r.stats.best === 0 && r.settings.sound === true, 'defaults not applied');
  }
});
t('mergeSave: clamps negative cores and floors floats', () => {
  assert(mergeSave({ cores: -50 }).cores === 0);
  assert(mergeSave({ cores: 12.9 }).cores === 12);
  assert(mergeSave({ meta: { pow: 2.7 } }).meta.pow === 2);
});
t('fmtTime formats minutes:seconds', () => {
  assert(fmtTime(0) === '0:00' && fmtTime(65) === '1:05' && fmtTime(600) === '10:00');
});
t('repTier maps reputation to tiers monotonically', () => {
  assert(repTier(0) === 0 && repTier(59) === 0 && repTier(60) === 1);
  assert(repTier(REP_TIERS[REP_TIERS.length - 1].at + 999) === REP_TIERS.length - 1);
});
t('sanitizeItem accepts a valid item and rounds mods', () => {
  const it = sanitizeItem({ uid: 3, name: 'Lethal Chip', slot: 'chip', rarity: 'rare',
    mods: { dmg: 11.91, hp: 20 }, price: 99.7, lvl: 4 });
  assert(it && it.mods.dmg === 11.9 && it.mods.hp === 20 && it.price === 100 && it.uid === 3 && it.lvl === 4);
});
t('sanitizeItem rejects garbage', () => {
  for (const raw of [null, 7, 'x', {}, { name: 'a', slot: 'hat', rarity: 'rare', mods: { dmg: 5 } },
    { name: 'a', slot: 'chip', rarity: 'mythic', mods: { dmg: 5 } },
    { name: 'a', slot: 'chip', rarity: 'rare', mods: {} },
    { name: 'a', slot: 'chip', rarity: 'rare', mods: { dmg: -5, evil: 99 } },
    { name: 'a'.repeat(99), slot: 'chip', rarity: 'rare', mods: { dmg: 5 } }]) {
    assert(sanitizeItem(raw) === null, 'accepted: ' + JSON.stringify(raw));
  }
});
t('sanitizeItem strips unknown mod keys', () => {
  const it = sanitizeItem({ name: 'a', slot: 'shell', rarity: 'common', mods: { hp: 10, hax: 999 } });
  assert(it && it.mods.hp === 10 && !('hax' in it.mods));
});
t('mergeSave v2: round-trips inventory, equip, rep, quests', () => {
  const s = defaultSave();
  s.cores = 50; s.citySeed = 1234; s.rep.kessler = 80;
  s.inventory.push({ uid: 1, name: 'Bulwark Shell', slot: 'shell', rarity: 'epic', mods: { hp: 40 }, price: 200 });
  s.equip.chip = { uid: 2, name: 'Sage Chip', slot: 'chip', rarity: 'rare', mods: { xp: 15 }, price: 120 };
  s.quests.active.k1 = { p: 30 };
  s.quests.done.push('a1');
  s.quests.bounties.forge = 2;
  const r = mergeSave(JSON.parse(JSON.stringify(s)));
  assert(r.citySeed === 1234 && r.rep.kessler === 80);
  assert(r.inventory.length === 1 && r.inventory[0].mods.hp === 40);
  assert(r.equip.chip && r.equip.chip.mods.xp === 15);
  assert(r.quests.active.k1.p === 30 && r.quests.done[0] === 'a1' && r.quests.bounties.forge === 2);
});
t('mergeSave v2: filters corrupt items, wrong-slot equips, junk quests', () => {
  const r = mergeSave({
    inventory: [{ name: 'ok', slot: 'chip', rarity: 'rare', mods: { dmg: 5 } }, { slot: 'hat' }, 42],
    equip: { shell: { name: 'wrong', slot: 'chip', rarity: 'rare', mods: { dmg: 5 } } },
    rep: { kessler: -10, aurora: 'lots' },
    quests: { active: { k1: { p: 'NaN' }, a1: { p: 5 } }, done: ['k1', 'k1', 42] },
  });
  assert(r.inventory.length === 1, 'corrupt items leaked');
  assert(r.equip.shell === null, 'wrong-slot equip leaked');
  assert(r.rep.kessler === -10 && r.rep.aurora === 0);
  assert(!r.quests.active.k1 && r.quests.active.a1.p === 5);
  assert(r.quests.done.length === 1, 'done dedupe/filter failed: ' + JSON.stringify(r.quests.done));
});
t('mergeSave clamps squad size to 1-4 and defaults to solo', () => {
  assert(defaultSave().settings.party === 1);
  assert(mergeSave({ settings: { party: 3 } }).settings.party === 3);
  assert(mergeSave({ settings: { party: 99 } }).settings.party === 4);
  assert(mergeSave({ settings: { party: -2 } }).settings.party === 1);
  assert(mergeSave({ settings: { party: 'four' } }).settings.party === 1);
});
t('mergeSave v6: garage, materials, consumables, and capacity sanitize safely', () => {
  const r = mergeSave({ garage: { chassis: 'bogus', owned: ['hypercar', 'nope'], trail: 'gold', trails: ['gold'] },
    materials: { scrap: 12.8, circuit: -5, prism: 2 }, consumables: { eliteBait: 3.7, bossBait: 200 },
    meta: { cargo: 2 } });
  assert(r.v === SAVE_VERSION && r.garage.chassis === 'skiff', 'invalid chassis not defaulted');
  assert(r.garage.owned.includes('skiff') && r.garage.owned.includes('hypercar'), 'garage ownership sanitized badly');
  assert(r.garage.trail === 'gold', 'valid trail not preserved');
  assert(r.materials.scrap === 12 && r.materials.circuit === 0 && r.materials.prism === 2, 'materials bad');
  assert(r.consumables.eliteBait === 3 && r.consumables.bossBait === 99, 'consumables bad');
  assert(inventoryCapacity(r.meta) === 36, 'capacity upgrade math bad');
});
t('chassis and trail sanitizers default invalid ids', () => {
  assert(sanitizeChassis('lightcycle') === 'lightcycle' && sanitizeChassis('x') === 'skiff');
  assert(TRAIL_IDS.includes('cyan') && CHASSIS_IDS.length === 13);
});
t('mergeSave migrates a v1 save, preserving cores/meta/stats', () => {
  const v1 = { v: 1, cores: 321, meta: { vit: 2 }, stats: { best: 100, kills: 50, runs: 3, wins: 1 },
    settings: { sound: false } };
  const r = mergeSave(migrateSave(v1));
  assert(r.v === SAVE_VERSION && r.cores === 321 && r.meta.vit === 2 && r.stats.best === 100);
  assert(r.inventory.length === 0 && r.quests.done.length === 0 && r.rep.kessler === 0);
});
t('migration chain is contiguous from v1 to current', () => {
  for (let v = 1; v < SAVE_VERSION; v++)
    assert(typeof MIGRATIONS[v] === 'function', 'missing migration step for v' + v);
  assert(!MIGRATIONS[SAVE_VERSION], 'migration step registered beyond current version');
});
t('migrateSave walks every step and stamps the current version', () => {
  const out = migrateSave({ v: 1, cores: 50 });
  assert(out.v === SAVE_VERSION && out.cores === 50, 'chain did not complete: v' + out.v);
});
t('migrateSave v5 adds v6 economy fields without losing progress', () => {
  const out = mergeSave(migrateSave({ v: 5, cores: 88, inventory: [{ name: 'Old Chip', slot: 'chip', rarity: 'common', mods: { dmg: 5 } }] }));
  assert(out.v === SAVE_VERSION && out.cores === 88 && out.inventory.length === 1, 'progress lost');
  assert(out.garage.chassis === 'skiff' && out.materials.scrap === 0 && out.consumables.eliteBait === 0, 'v6 defaults missing');
});
t('mergeSave v7: workshop, cityStats, and permits sanitize safely', () => {
  const out = mergeSave(migrateSave({ v: 6, cores: 200, workshop: { tier: 9 }, cityStats: { race: 3, hack: -1 },
    meta: { permits: 12 } }));
  assert(out.v === SAVE_VERSION && out.workshop.tier === 5, 'workshop tier not clamped');
  assert(out.cityStats.race === 3 && out.cityStats.hack === 0, 'cityStats bad');
  assert(out.meta.permits === 12, 'permits not preserved');
});
t('mergeSave v8: properties sanitize and default safely', () => {
  const out = mergeSave(migrateSave({ v: 7, cores: 500, properties: { apartment: { owned: true, level: 9, d: 99 },
    black_market: { owned: 'yes', level: -2, d: 1 } } }));
  assert(out.v === SAVE_VERSION && out.properties.apartment.level === 5, 'apartment level clamped');
  assert(out.properties.apartment.owned && out.properties.apartment.d === 19, 'district clamped');
  assert(out.properties.garage.owned === false, 'garage default preserved');
});
t('mergeSave v9: 930 Turbo chassis id is valid but not auto-granted', () => {
  const out = mergeSave(migrateSave({ v: 8, cores: 500, garage: { chassis: 'hypercar', owned: ['skiff', 'hypercar'], trail: 'cyan', trails: ['cyan'] } }));
  assert(out.v === SAVE_VERSION, 'v8 did not migrate to v9');
  assert(!out.garage.owned.includes('porsche930'), '930 must be purchased, not granted');
  assert(sanitizeChassis('porsche930') === 'porsche930', '930 id must sanitize');
});
t('mergeSave v10: luxury ground cars valid but not auto-granted', () => {
  const out = mergeSave(migrateSave({ v: 9, cores: 8000, garage: { chassis: 'rx7', owned: ['skiff', 'rx7'], trail: 'cyan', trails: ['cyan'] } }));
  assert(out.v === SAVE_VERSION, 'v9 did not migrate to v10');
  assert(!out.garage.owned.includes('ferr488'), '488 must be purchased');
  assert(chassisIsGroundOnly('lapd') && !canRiftDiveWithChassis('lapd'));
});

t('mergeSave v11: ship performance upgrades sanitize safely', () => {
  const out = mergeSave({ v: 10, cores: 50, shipPerf: { dmg: 3, hull: 99, spd: -2, junk: 5 } });
  assert(out.v === SAVE_VERSION, 'v10 did not migrate to v11');
  assert(out.shipPerf.dmg === 3 && out.shipPerf.hull === 99 && out.shipPerf.spd === 0);
  assert(typeof out.stats.overclockBest === 'number' && typeof out.stats.overclockKills === 'number');
});

t('boss performance grants cycle permanent upgrade keys', () => {
  const g1 = bossPerfGrant(1), g2 = bossPerfGrant(2), g3 = bossPerfGrant(3);
  assert(g1.key === 'dmg' && g1.levels === 1);
  assert(g2.key === 'hull' && g2.levels === 1);
  assert(g3.key === 'spd' && g3.levels === 2);
  assert(shipPerfLabel(g1.key).indexOf('Reactor') >= 0);
});

t('overclock scaling rises after the 10:00 seal window', () => {
  assert(overclockHpScale(600, 600) === 1);
  assert(overclockHpScale(720, 600) > 1.4);
  assert(shouldOfferOverclock(600, false, false, 600));
  assert(!shouldOfferOverclock(599, false, false, 600));
  assert(!shouldOfferOverclock(700, true, false, 600));
});

t('WMD weapons hit elites and bosses harder', () => {
  assert(wmdEliteMult(false, false) === 1);
  assert(wmdEliteMult(true, false) === 1.65);
  assert(wmdEliteMult(false, true) === 2.4);
  assert(wmdEliteMult(true, true, 2) === 4.8);
});

t('foot patrol hostiles chase and rifle hits', () => {
  const ps = genFootPatrols(42, { id: 'undergrid', x0: 0, y0: 0, x1: 400, cy: 200, danger: 5 }, 2);
  assert(ps.length === 2 && ps[0].role, 'patrols spawn');
  const h0 = footHostileStep(ps[0], ps[0].x + 50, ps[0].y, 0.2);
  assert(h0.alert > ps[0].alert, 'hostile alerts when player near');
  const hits = footRifleHit([{ x: 100, y: 100, hp: 100 }], 0, 100, 0, 200);
  assert(hits.length === 1, 'rifle hit in forward cone');
  let w = footRifleStep({ cd: 0, burst: 0, flash: 0 }, true, 0);
  assert(w.burst > 0 && w.flash > 0, 'rifle burst starts');
});
t('930 Turbo is ground-only and cannot breach rift gates', () => {
  assert(chassisIsGroundOnly('porsche930') && !chassisIsGroundOnly('skiff'));
  assert(chassisIsGroundOnly('p911turbo77') && chassisIsGroundOnly('rx7') && GROUND_CHASSIS_IDS.length === 8);
  assert(chassisIsGroundOnly('laferrari') && chassisIsGroundOnly('ferr296gt3') && chassisIsGroundOnly('p918spyder'));
  assert(!canRiftDiveWithChassis('porsche930') && !canRiftDiveWithChassis('p911turbo77') && canRiftDiveWithChassis('hypercar'));
  assert(vehicleSpec('porsche930', 0).sig !== vehicleSpec('retro88', 0).sig, '930 procedural sig distinct');
  assert(vehicleSpec('p911turbo77', 0).sig !== vehicleSpec('porsche930', 0).sig, '77 turbo procedural sig distinct');
});
t('faction standing tiers and price multipliers are monotonic', () => {
  assert(factionStanding(-50).id === 'hated' && factionStanding(-10).id === 'hostile');
  assert(factionStanding(0).id === 'neutral' && factionStanding(80).id === 'trusted');
  assert(factionStanding(200).id === 'allied');
  assert(factionPriceMul(200) < factionPriceMul(80) && factionPriceMul(80) < factionPriceMul(0));
  assert(patrolRiskMul(0, { kessler: 10 }, () => 'kessler') > patrolRiskMul(0, { kessler: 200 }, () => 'kessler'));
  assert(propertyPassiveIncome({ race_circuit: { owned: true, level: 2 } }) === 16);
  assert(apartmentStashSlots({ apartment: { owned: true, level: 3 } }) === 10);
  assert(!districtIsDiscovered(['downtown'], 'market'));
  assert(metroTravelCostBase(2, true) < metroTravelCostBase(0, false));
});
t('rerollAffix changes one mod and workshop costs scale', () => {
  const it = { name: 'Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 10, xp: 5 }, price: 120, lvl: 2 };
  const before = JSON.stringify(it.mods);
  const next = rerollAffix(it, () => 0.99, 2);
  assert(next && JSON.stringify(next.mods) !== before, 'reroll did not change mods');
  assert(rerollAffixCost(it, 2).cores > rerollAffixCost(it, 0).cores, 'tier cost bad');
  assert(workshopTierCost(1).cores > workshopTierCost(0).cores, 'workshop tier cost bad');
});
t('city activity helpers are seeded and stepActivity completes races', () => {
  assert(ACTIVITY_IDS.length === 6, 'activity catalog bad');
  const act = createActivity('race', 42, 2);
  assert(act.rings.length === 5 && act.type === 'race', 'race not created');
  act.idx = 0;
  for (let i = 0; i < act.rings.length; i++) {
    const ring = act.rings[i];
    stepActivity(act, 0.1, { x: ring.x, y: ring.y, vx: 200, vy: 0 });
  }
  assert(act.done, 'race did not complete after all rings');
  const rw = activityReward('courier', 42, 2);
  assert(rw.cores > 0 && rw.rep > 0, 'courier reward bad');
  for (const lvl of [100, 500, 1420]) {
    const cs = simulateDraftChoices(lvl, () => 0.5);
    assert(cs.length === 3 && cs.every(c => c && c.kind), 'draft fallback bad at ' + lvl);
  }
});
t('migrateSave treats a missing version as v1', () => {
  const out = migrateSave({ cores: 9 });
  assert(out.v === SAVE_VERSION && out.cores === 9);
});
t('a future-version save loads without data loss on known fields', () => {
  const future = defaultSave();
  future.v = 99; future.cores = 1234; future.someFutureField = { huge: true };
  const r = mergeSave(migrateSave(JSON.parse(JSON.stringify(future))));
  assert(r.cores === 1234 && r.v === SAVE_VERSION, 'future save mangled known fields');
});
t('migrateSave passes garbage through for mergeSave to default', () => {
  assert(migrateSave(null) === null);
  const r = mergeSave(migrateSave(null));
  assert(r.v === SAVE_VERSION && r.cores === 0);
});

t('autosell keeps the highest-value items and sells weakest first', () => {
  const weak = { name: 'Weak Chip', slot: 'chip', rarity: 'common', mods: { dmg: 1 }, price: 10, lvl: 1 };
  const mid = { name: 'Mid Shell', slot: 'shell', rarity: 'rare', mods: { hp: 20 }, price: 100, lvl: 1 };
  const best = { name: 'Best Augment', slot: 'augment', rarity: 'epic', mods: { dmg: 20, cores: 10 }, price: 300, lvl: 3 };
  const res = applyAutosell([weak], [mid, best], 2, 0.4);
  assert(res.kept.includes(best) && res.kept.includes(mid), 'best items not retained');
  assert(res.sold.includes(weak) && res.cores === 4, 'weak item not sold first');
  assert(itemScore(best) > itemScore(mid) && itemScore(mid) > itemScore(weak), 'score ordering bad');
});

t('salvage yields materials and upgrade raises item stats', () => {
  const it = { name: 'Rare Chip', slot: 'chip', rarity: 'rare', mods: { dmg: 10, xp: 5 }, price: 120, lvl: 2 };
  const y = salvageYield(it);
  assert(y.scrap > 0 && y.circuit > 0 && y.prism === 0, 'rare salvage yield bad');
  const cost = upgradeCost(it);
  assert(cost.cores > 0 && cost.materials.scrap > 0, 'upgrade cost bad');
  const up = upgradeItem(it);
  assert(up.lvl === 3 && up.mods.dmg > it.mods.dmg && up.mods.xp > it.mods.xp && up.name === it.name, 'upgrade did not preserve and improve');
});

t('genDistricts is deterministic for a seed', () => {
  const a = genDistricts(42), b = genDistricts(42);
  assert(a.length === DISTRICT_COUNT && DISTRICT_COUNT === 20, 'wrong district count');
  assert(JSON.stringify(a) === JSON.stringify(b), 'same seed differs');
});

t('genDistricts changes procedural districts across seeds', () => {
  const a = genDistricts(42), b = genDistricts(43);
  assert(JSON.stringify(a.slice(5)) !== JSON.stringify(b.slice(5)), 'different seeds identical');
});

t('genDistricts keeps ids, names, and grid coords unique', () => {
  const ds = genDistricts(77);
  assert(new Set(ds.map(d => d.id)).size === DISTRICT_COUNT, 'duplicate ids');
  assert(new Set(ds.map(d => d.name)).size === DISTRICT_COUNT, 'duplicate names');
  assert(new Set(ds.map(d => d.row + ',' + d.col)).size === DISTRICT_COUNT, 'duplicate grid coords');
  for (const d of ds)
    assert(d.row >= 0 && d.row < DISTRICT_ROWS && d.col >= 0 && d.col < DISTRICT_COLS,
      'coord out of bounds: ' + d.id);
});

t('genDistricts keeps authored districts stable at indices 0-4', () => {
  const ds = genDistricts(123);
  for (let i = 0; i < LEGACY_DISTRICT_IDS.length; i++) {
    assert(ds[i].id === LEGACY_DISTRICT_IDS[i], 'legacy id moved at ' + i + ': ' + ds[i].id);
    assert(ds[i].i === i && ds[i].row === 1 && ds[i].col === i, 'legacy grid/index drifted');
  }
  assert(ds[4].mod.hp === 1.25 && ds[4].mod.cores === 1.4, 'undergrid modifier changed');
});

t('districtNeighbors connects the full grid', () => {
  const ds = genDistricts(5);
  const seen = new Set([ds[0].id]);
  const q = [ds[0]];
  while (q.length) {
    for (const n of districtNeighbors(q.shift(), ds)) {
      if (!seen.has(n.id)) { seen.add(n.id); q.push(n); }
    }
  }
  assert(seen.size === DISTRICT_COUNT, 'BFS reached ' + seen.size + ' districts');
});

t('district modifiers stay within sane data bounds', () => {
  for (const d of genDistricts(999)) {
    assert(Number.isInteger(d.hue) && d.hue >= 0 && d.hue < 360, 'bad hue: ' + d.id);
    assert(Number.isInteger(d.danger) && d.danger >= 1 && d.danger <= 5, 'bad danger: ' + d.id);
    assert(Number.isInteger(d.vendorTier) && d.vendorTier >= 0 && d.vendorTier <= 2, 'bad vendor tier: ' + d.id);
    assert(typeof d.flavor === 'string' && d.flavor.length > 10, 'bad flavor: ' + d.id);
    assert(d.mod && typeof d.mod.label === 'string' && typeof d.mod.desc === 'string', 'bad mod text: ' + d.id);
    for (const k in d.mod) if (typeof d.mod[k] === 'number')
      assert(d.mod[k] > 0 && d.mod[k] <= 2, 'bad mod value ' + k + '=' + d.mod[k] + ' in ' + d.id);
  }
});

t('defaultSave starts with only downtown discovered', () => {
  const s = defaultSave();
  assert(s.discovered.length === 1 && s.discovered[0] === 'downtown', 'default discovery wrong');
});

t('mergeSave v5: migrates expanded city data without losing progress', () => {
  const v4 = { v: 4, cores: 88, rep: { kessler: 70, aurora: 5, forge: 0 },
    quests: { active: { k2: { p: 4 } }, done: ['k1'], bounties: { kessler: 1 } },
    world: { control: { market: 'forge', stacks: 'aurora', downtown: null, forgeworks: 'forge', undergrid: null },
      npcs: { vex: { status: 'active', d: 4 } }, events: [{ id: 'blackout', d: 4, ttl: 2 }] } };
  const r = mergeSave(migrateSave(JSON.parse(JSON.stringify(v4))));
  assert(r.v === SAVE_VERSION && r.cores === 88 && r.rep.kessler === 70, 'top-level progress lost');
  assert(r.quests.active.k2.p === 4 && r.quests.done[0] === 'k1' && r.quests.bounties.kessler === 1,
    'quest progress lost');
  assert(r.world.control.market === 'forge' && r.world.control.stacks === 'aurora', 'legacy control not copied');
  assert(Object.keys(r.world.control).length === DISTRICT_COUNT && r.world.control.d_0_0 === null,
    'expanded control not seeded');
  assert(LEGACY_DISTRICT_IDS.every(id => r.discovered.includes(id)), 'legacy discovery not seeded');
});

t('defaultWorld has sane initial state', () => {
  const w = defaultWorld();
  assert(w.tick === 0 && w.stability === 60, 'bad initial tick/stability');
  assert(w.power.kessler === 50 && w.control.market === 'kessler' && w.control.downtown === null);
  assert(Object.keys(w.control).length === DISTRICT_COUNT && w.control.d_0_0 === null, 'expanded control defaults missing');
  assert(Array.isArray(w.events) && Array.isArray(w.log) && w.ending === null);
});
t('sanitizeWorld rejects garbage field-by-field', () => {
  const w = sanitizeWorld({
    tick: 'never', stability: 999,
    power: { kessler: 'lots', aurora: 150, forge: -7 },
    control: { market: 'zaibatsu', stacks: 'forge', undergrid: null, fake: 'kessler' },
    npcs: { vex: { status: 'ascended', d: 99, met: 'many', flags: { saved: 'yes', evil: true } },
      ['x'.repeat(50)]: { status: 'dead' }, mama: 7 },
    events: [{ id: 'alien_invasion', d: 0, ttl: 1 }, { id: 'crash', d: 99, ttl: 99 }, 'junk'],
    log: ['plain string', { t: 1, msg: 'ok entry' }, { t: 2, msg: 'x'.repeat(500) }],
    choices: { spoils: 'pirates' },
    ending: { title: 'T', lines: 'not-an-array' },
  });
  assert(w.tick === 0 && w.stability === 100, 'numeric clamps failed');
  assert(w.power.kessler === 50 && w.power.aurora === 100 && w.power.forge === 0, 'power sanitize failed');
  assert(w.control.market === 'kessler' && w.control.stacks === 'forge' && !('fake' in w.control), 'control sanitize failed');
  assert(w.npcs.vex.status === 'active' && w.npcs.vex.d === DISTRICT_COUNT - 1 && w.npcs.vex.met === 0, 'npc sanitize failed');
  assert(w.npcs.vex.flags.saved === undefined, 'non-boolean flag leaked');
  assert(w.npcs.mama === undefined && Object.keys(w.npcs).length === 1, 'junk npc entries leaked');
  assert(w.events.length === 1 && w.events[0].id === 'crash' && w.events[0].d === DISTRICT_COUNT - 1 && w.events[0].ttl === 5, 'event sanitize failed');
  assert(w.log.length === 1 && w.log[0].msg === 'ok entry', 'log sanitize failed');
  assert(!w.choices.spoils && w.ending === null, 'choices/ending leaked');
});
t('world state round-trips through mergeSave', () => {
  const s = defaultSave();
  s.world.tick = 12; s.world.stability = 33;
  s.world.power.forge = 88; s.world.control.stacks = 'forge';
  s.world.npcs.echo = { status: 'relocated', d: 3, met: 5, quests: 2, refused: 1, flags: { saved: true } };
  s.world.events.push({ id: 'gangwar', d: 1, ttl: 2, n: 3, qid: 'ev_war_1_3' });
  s.world.log.push({ t: 11, msg: 'The Stacks fell.' });
  s.world.choices.spoils = 'self';
  s.world.ending = { title: 'THE LONG BURN', lines: ['line one', 'line two'] };
  const r = mergeSave(JSON.parse(JSON.stringify(s)));
  const w = r.world;
  assert(w.tick === 12 && w.stability === 33 && w.power.forge === 88 && w.control.stacks === 'forge');
  assert(w.npcs.echo.status === 'relocated' && w.npcs.echo.d === 3 && w.npcs.echo.flags.saved === true);
  assert(w.events[0].qid === 'ev_war_1_3' && w.log[0].msg === 'The Stacks fell.');
  assert(w.choices.spoils === 'self' && w.ending.title === 'THE LONG BURN' && w.ending.lines.length === 2);
});
t('composeEnding: dominant faction city, rich, claimed, deterministic', () => {
  const s = { power: { kessler: 80, aurora: 30, forge: 40 },
    control: { market: 'kessler', stacks: 'kessler', downtown: 'kessler', forgeworks: 'forge', undergrid: null },
    stability: 75, cores: 2500, rep: { kessler: 400, aurora: 0, forge: 10 },
    choices: { spoils: 'self' }, dead: ['Patch'], saved: ['Mama Static'],
    log: ['You sealed the rift.'] };
  const e = composeEnding(s);
  assert(e.title === 'THE SYNDICATE CITY', 'title: ' + e.title);
  const all = e.lines.join(' ');
  assert(all.includes('sleeps without sirens'), 'stability line missing');
  assert(all.includes('rift-rich'), 'wealth line missing');
  assert(all.includes('names you one of their own'), 'rep line missing');
  assert(all.includes('spoils never reached'), 'spoils line missing');
  assert(all.includes('Patch') && all.includes('Mama Static'), 'dead/saved lines missing');
  assert(JSON.stringify(e) === JSON.stringify(composeEnding(s)), 'not deterministic');
});
t('composeEnding: burning city, broke ghost', () => {
  const e = composeEnding({ power: { kessler: 40, aurora: 38, forge: 30 },
    control: { market: null, stacks: null, downtown: null, forgeworks: null, undergrid: null },
    stability: 20, cores: 80, rep: { kessler: 0, aurora: 0, forge: 0 },
    choices: {}, dead: [], saved: [], log: [] });
  assert(e.title === 'THE LONG BURN', 'title: ' + e.title);
  const all = e.lines.join(' ');
  assert(all.includes('still burn'), 'burn line missing');
  assert(all.includes('spent everything'), 'broke line missing');
  assert(all.includes('No faction claims you'), 'ghost line missing');
});
t('mergeSave v4: sanitizes cyberware collections', () => {
  const r = mergeSave(migrateSave({ v: 3,
    cyberOwned: ['rift_parasite', 'fake_chip', 'rift_parasite', 'glass_array'],
    cyberEquipped: ['glass_array', 'rift_parasite', 'vampiric_shunt', 'mirror_rig', 7] }));
  assert(r.v === SAVE_VERSION, 'v3 did not migrate');
  assert(r.cyberOwned.length === 2 && r.cyberOwned.includes('rift_parasite') && r.cyberOwned.includes('glass_array'),
    'owned sanitize failed: ' + JSON.stringify(r.cyberOwned));
  assert(r.cyberEquipped.length === 2 && !r.cyberEquipped.includes('vampiric_shunt'),
    'equipped must be a subset of owned: ' + JSON.stringify(r.cyberEquipped));
});
t('mergeSave v4: equip cap of 3 enforced on load', () => {
  const ids = ['rift_parasite', 'glass_array', 'vampiric_shunt', 'mirror_rig', 'null_anchor'];
  const r = mergeSave(migrateSave({ v: 3, cyberOwned: ids, cyberEquipped: ids }));
  assert(r.cyberOwned.length === 5 && r.cyberEquipped.length === 3, 'cap not enforced');
});
t('composeEnding: uneasy peace middle path', () => {
  const e = composeEnding({ power: { kessler: 55, aurora: 50, forge: 45 },
    control: { market: 'kessler', stacks: 'aurora', downtown: null, forgeworks: 'forge', undergrid: null },
    stability: 50, cores: 900, rep: { kessler: 70, aurora: 0, forge: 0 },
    choices: { spoils: 'forge' }, dead: [], saved: [], log: [] });
  assert(e.title === 'AN UNEASY PEACE', 'title: ' + e.title);
  assert(e.lines.join(' ').includes('the Forge Union'), 'spoils recipient missing');
});
t('boost drains energy while active', () => {
  let e = BOOST_MAX;
  e = stepBoostEnergy(e, true, 0.5);
  assert(e < BOOST_MAX, 'energy did not drain: ' + e);
});
t('boost recharges when idle', () => {
  let e = 40;
  e = stepBoostEnergy(e, false, 1);
  assert(e > 40, 'energy did not recharge: ' + e);
});
t('boost increases movement speed multiplier', () => {
  assert(boostSpeedMul(true, 50) === BOOST_SPEED_MUL, 'active boost mul wrong');
  assert(boostSpeedMul(false, 50) === 1, 'idle mul wrong');
  assert(boostSpeedMul(true, 0) === 1, 'empty tank should not boost');
});
t('invalid visualMode sanitizes to classic', () => {
  assert(sanitizeVisualMode('garbage') === 'classic');
  assert(sanitizeVisualMode('2.5d-demo') === '2.5d-demo');
  const r = mergeSave(JSON.parse(JSON.stringify({ ...defaultSave(), settings: { visualMode: 'hack', sound: true, party: 1 } })));
  assert(r.settings.visualMode === 'classic');
});
t('3d visualMode is a legal persisted setting', () => {
  assert(sanitizeVisualMode('3d') === '3d', '3d should survive sanitize');
  const r = mergeSave(JSON.parse(JSON.stringify({ ...defaultSave(), settings: { visualMode: '3d', sound: true, party: 1 } })));
  assert(r.settings.visualMode === '3d', '3d should round-trip through mergeSave');
});
t('damageVisualTier tracks hull thresholds', () => {
  assert(damageVisualTier(1) === 0);
  assert(damageVisualTier(0.55) === 2);
  assert(damageVisualTier(0.3) === 3);
  assert(damageVisualTier(0.15) === 4);
});

t('cockpit depth projection: monotonic, bounded, sane at extremes', () => {
  const { ckProject } = exported;
  assert(ckProject(0) === 1, 'z=0 must project to scale 1');
  let prev = 1;
  for (let z = 100; z <= 3000; z += 100) {
    const s = ckProject(z);
    assert(s > 0 && s < prev, 'not monotonically shrinking at z=' + z);
    prev = s;
  }
  assert(ckProject(-50) === 1, 'negative depth must clamp');
});
t('cockpit spawn lanes stay inside the corridor; classes are weighted', () => {
  const { ckSpawnX, ckPickClass, CK_ENEMY_STATS, CK_ENEMY_IDS } = exported;
  for (const u of [0, 0.25, 0.5, 0.75, 1, -3, 9])
    assert(Math.abs(ckSpawnX(u)) <= 0.85, 'spawn outside corridor for u=' + u);
  assert(ckPickClass(0.1) === 'drone' && ckPickClass(0.6) === 'interceptor');
  assert(ckPickClass(0.8) === 'bomber' && ckPickClass(0.99) === 'ace');
  for (const id of CK_ENEMY_IDS) {
    const s = CK_ENEMY_STATS[id];
    assert(s && s.hp > 0 && s.spd > 0 && s.ram > 0 && s.rad > 0 && s.size > 0, id + ' stats incomplete');
  }
});
t('cockpit auto-target picks the nearest threat inside the cone', () => {
  const { ckAutoTarget } = exported;
  const list = [
    { x: 0.1, y: 0, z: 1500, hp: 10 },          // in cone, far
    { x: -0.05, y: 0.1, z: 600, hp: 10 },       // in cone, nearest -> winner
    { x: 0.9, y: 0, z: 300, hp: 10 },           // outside cone laterally
    { x: 0, y: 0, z: 30, hp: 10 },              // too close (passing)
    { x: 0, y: 0, z: 400, hp: 0 },              // dead
  ];
  assert(ckAutoTarget(list, 0, 0) === 1, 'wrong target picked');
  assert(ckAutoTarget([], 0, 0) === -1, 'empty list must return -1');
  assert(ckAutoTarget([{ x: 0.9, y: 0, z: 500, hp: 5 }], 0.9, 0) === 0,
    'cone must follow the player\'s evasion position');
});
t('cockpit hit math: shield absorbs first, hull never negative', () => {
  const { ckApplyHit } = exported;
  let r = ckApplyHit(100, 50, 30);
  assert(r.hull === 100 && r.shield === 20 && r.absorbed === 30, 'full absorb wrong');
  r = ckApplyHit(100, 10, 30);
  assert(r.hull === 80 && r.shield === 0 && r.absorbed === 10, 'overflow wrong');
  r = ckApplyHit(5, 0, 30);
  assert(r.hull === 0 && r.shield === 0, 'hull went negative');
});
t('isQAHash recognizes all QA hashes and rejects everything else', () => {
  const m2 = html.match(/const QA_HASHES=\[([\s\S]*?)\];/);
  assert(m2, 'QA_HASHES list not found');
  const list = m2[1].match(/'#[a-z0-9]+'/g).map(s => s.slice(1, -1));
  assert(list.length >= 20, 'QA hash list suspiciously short');
  for (const h of list) assert(exported.isQAHash(h), h + ' not recognized');
  for (const bad of ['', '#', '#notahash', 'demo', null, 7])
    assert(!exported.isQAHash(bad), 'accepted: ' + bad);
});
t('propertyWorldPos is deterministic and inside the district bounds', () => {
  const a = propertyWorldPos(42, 'apartment', 2);
  const b = propertyWorldPos(42, 'apartment', 2);
  const c = propertyWorldPos(43, 'apartment', 2);
  assert(a.x === b.x && a.y === b.y, 'not deterministic');
  assert(a.x !== c.x || a.y !== c.y, 'seed had no effect');
  const roster = genDistricts(42);
  for (let i = 0; i < DISTRICT_COUNT; i++) {
    const p = propertyWorldPos(42, 'apartment', i), d = roster[i];
    const cx = d.col * 980 + 490;
    assert(Math.abs(p.x - cx) < 490, 'x outside district ' + i);
  }
});
t('metroNodeAt maps canvas clicks to district indices', () => {
  const n = metroNodeAt(metroNodePos(2, 1).x, metroNodePos(2, 1).y);
  assert(n === 2 + 1 * DISTRICT_COLS, 'node index wrong: ' + n);
});
t('pickWeighted honors population mix boundaries', () => {
  const mix = [['a', 40], ['b', 35], ['c', 25]];
  assert(pickWeighted(0, mix) === 'a');
  assert(pickWeighted(0.399, mix) === 'a');
  assert(pickWeighted(0.401, mix) === 'b');
  assert(pickWeighted(0.749, mix) === 'b');
  assert(pickWeighted(0.751, mix) === 'c');
  assert(pickWeighted(1, mix) === 'c');
});
t('genCitizen is deterministic and stays inside its district schema', () => {
  const d = { id: 'undergrid' };
  const a = genCitizen(1234, d), b = genCitizen(1234, d);
  assert(JSON.stringify(a) === JSON.stringify(b), 'not deterministic');
  const style = CITIZEN_STYLES.undergrid;
  assert(style.hair.includes(a.hair.color), 'hair off-palette');
  assert(style.mix.some(m => m[0] === a.archetype), 'archetype not in district mix');
  assert(style.primary.includes(a.fashion.primary) && style.accent.includes(a.fashion.accent), 'fashion off-palette');
  const p = a.personality;
  assert(p.aggression >= 0 && p.aggression <= 1 && p.trust >= 0 && p.trust <= 1 && p.charisma >= 0 && p.charisma <= 1);
});
t('every district resolves to a valid subculture style', () => {
  const roster = genDistricts(42);
  for (const d of roster) {
    const sid = districtStyleId(d);
    assert(CITIZEN_STYLE_IDS.includes(sid), d.id + ' -> bad style ' + sid);
    if (CITIZEN_STYLES[d.id]) assert(sid === d.id, 'authored district lost its own subculture');
  }
});
t('district crowds follow their population mix', () => {
  const crowd = genDistrictCrowd(42, { id: 'market' }, 60);
  assert(crowd.length === 60);
  const counts = {};
  for (const c of crowd) counts[c.archetype] = (counts[c.archetype] || 0) + 1;
  assert((counts.courier || 0) > (counts.tourist || 0), 'couriers should dominate Neon Market');
  for (const c of crowd) assert(c.styleId === 'market');
});
t('every population archetype has a silhouette kit and a flavor line', () => {
  for (const sid of CITIZEN_STYLE_IDS) {
    for (const m of CITIZEN_STYLES[sid].mix) {
      const arch = m[0];
      assert(ARCHETYPE_LOOKS[arch], arch + ' has no ARCHETYPE_LOOK');
      assert(CITIZEN_KIT_IDS.includes(ARCHETYPE_LOOKS[arch].kit), arch + ' kit invalid');
      assert(VISITOR_LINES[arch], arch + ' has no flavor line');
    }
  }
  const fb = archetypeLook('nonexistent');
  assert(fb && CITIZEN_KIT_IDS.includes(fb.kit), 'fallback look missing');
});
t('genCitizen carries the visual fields the sprite renderer needs', () => {
  const c = genCitizen(777, { id: 'market' });
  assert(c.look && typeof c.look.jacket === 'string', 'look.jacket missing');
  assert(typeof c.look.visor === 'boolean' && typeof c.look.shoesGlow === 'boolean', 'look flags missing');
  assert(typeof c.look.glyph === 'string' && c.look.glyph.length >= 1, 'glyph missing');
  assert(c.hair.color && c.hair.style && c.fashion.primary && c.fashion.accent && c.glow, 'palette fields missing');
});
t('apartment visitors are posed at real penthouse spots', () => {
  const vs = apartmentVisitors(42, 3);
  for (const v of vs) {
    assert(['sit', 'stand', 'lean'].includes(v.pose), 'bad pose ' + v.pose);
    assert(typeof v.spot === 'string' && v.spot.length, 'spot missing');
  }
  assert(vs.some(v => v.pose === 'sit'), 'no seated guest at tier 3');
});
t('apartment visitors scale with tier and come from real subcultures', () => {
  assert(apartmentVisitors(42, 0).length === 0);
  assert(apartmentVisitors(42, 1).length === 1);
  assert(apartmentVisitors(42, 3).length === 3);
  const a = apartmentVisitors(42, 3), b = apartmentVisitors(42, 3);
  assert(JSON.stringify(a) === JSON.stringify(b), 'visitors not deterministic');
  for (const v of a) {
    assert(CITIZEN_STYLE_IDS.includes(v.citizen.styleId), 'bad visitor style');
    assert(VISITOR_LINES[v.citizen.archetype], 'visitor archetype has no flavor line: ' + v.citizen.archetype);
  }
});

/* ---- citizen identity gear kits ---- */

t('citizen gear is deterministic and uses only valid kit ids', () => {
  const districts = genDistricts(7);
  for (let i = 0; i < 60; i++) {
    const d = districts[i % districts.length];
    const a = genCitizen(5000 + i * 31, d), b = genCitizen(5000 + i * 31, d);
    assert(JSON.stringify(a.gear) === JSON.stringify(b.gear), 'gear not deterministic');
    assert(FACE_KIT_IDS.includes(a.gear.face), 'bad face kit ' + a.gear.face);
    assert(ACCESSORY_KIT_IDS.includes(a.gear.accessory), 'bad accessory kit ' + a.gear.accessory);
    assert(CYBER_KIT_IDS.includes(a.gear.cyber), 'bad cyber kit ' + a.gear.cyber);
  }
});

t('every subculture kit has a gear table with valid weighted entries', () => {
  for (const kit of CITIZEN_KIT_IDS) {
    const g = KIT_GEAR[kit];
    assert(g && g.face && g.acc && g.cyb, 'kit ' + kit + ' missing gear table');
    for (const [id] of g.face) assert(FACE_KIT_IDS.includes(id), kit + ' bad face entry ' + id);
    for (const [id] of g.acc) assert(ACCESSORY_KIT_IDS.includes(id), kit + ' bad acc entry ' + id);
    for (const [id] of g.cyb) assert(CYBER_KIT_IDS.includes(id), kit + ' bad cyber entry ' + id);
  }
});

t('district culture biases gear: forge crews carry tools, velvet does not', () => {
  const count = (dId, acc) => {
    let n = 0;
    for (let i = 0; i < 300; i++)
      if (genCitizen(9000 + i * 17, { id: dId }).gear.accessory === acc) n++;
    return n;
  };
  const forgeTools = count('forgeworks', 'tool-belt');
  const velvetTools = count('velvet', 'tool-belt');
  assert(forgeTools > 60, 'forgeworks should be full of tool belts: ' + forgeTools);
  assert(forgeTools > velvetTools * 3, 'tool belts not biased to forgeworks');
  const gridCables = count('undergrid', 'katana') + count('undergrid', 'shoulder-rig');
  assert(gridCables > 30, 'undergrid should carry blades and rigs: ' + gridCables);
});

/* ---- ambient air traffic ---- */

t('air traffic is deterministic per seed and district', () => {
  const d = { id: 'market', vendorTier: 2, danger: 2 };
  const a = genAirTraffic(1234, d, 12), b = genAirTraffic(1234, d, 12);
  assert(JSON.stringify(a) === JSON.stringify(b), 'traffic not deterministic');
  const c = genAirTraffic(1235, d, 12);
  assert(JSON.stringify(a) !== JSON.stringify(c), 'different seeds must differ');
  for (const ship of a) {
    assert(AIRSHIP_CLASS_IDS.includes(ship.cls), 'unknown ship class ' + ship.cls);
    assert(ship.alt >= 18 && ship.alt <= 48, 'altitude out of band: ' + ship.alt);
    assert(Math.abs(ship.spd) > 0, 'ship with no speed');
  }
});

t('district culture shapes the traffic mix', () => {
  const countCls = (dId, cls) => {
    let n = 0;
    const ships = genAirTraffic(777, { id: dId }, 400);
    for (const s of ships) if (s.cls === cls) n++;
    return n;
  };
  assert(countCls('forgeworks', 'cargo') > 100, 'forgeworks skies need cargo haulers');
  assert(countCls('stacks', 'luxury') + countCls('stacks', 'limo') > 180, 'stacks skies need luxury craft');
  assert(countCls('undergrid', 'junker') > 90, 'undergrid skies need junkers');
  assert(countCls('undergrid', 'luxury') === 0, 'no luxury shuttles over the undergrid');
  assert(countCls('market', 'courierbike') > 80, 'market skies need courier bikes');
});

t('air ship paths stay bounded to the district apron forever', () => {
  const rect = { x0: 1000, x1: 1980, y0: -575, y1: 575 };
  const ships = genAirTraffic(42, { id: 'downtown' }, 16);
  for (const ship of ships) {
    for (let t = 0; t < 600; t += 7.3) {
      const p = airShipPos(ship, rect, t);
      assert(p.x >= rect.x0 - AIR_PAD - 1 && p.x <= rect.x1 + AIR_PAD + 1, 'x escaped: ' + p.x);
      assert(p.y >= rect.y0 - AIR_PAD - 1 && p.y <= rect.y1 + AIR_PAD + 1, 'y escaped: ' + p.y);
      assert(isFinite(p.dir), 'bad direction');
    }
  }
});

t('perf tiers shrink the traffic count monotonically', () => {
  const d = { id: 'downtown', vendorTier: 2, danger: 3 };
  const t0 = airTrafficCount(d, 0), t1 = airTrafficCount(d, 1), t2 = airTrafficCount(d, 2);
  assert(t0 >= 8 && t0 <= 24, 'tier0 count out of spec: ' + t0);
  assert(t0 > t1 && t1 > t2, 'tiers must reduce traffic: ' + [t0, t1, t2]);
  assert(t2 >= 3, 'always keep a few ships airborne');
});

/* ---- 3D vehicle-relative driving model ---- */

t('driveStep accelerates forward along the heading and respects the cap', () => {
  let st = { spd: 0, aim: 1.2 };
  for (let i = 0; i < 600; i++) st = driveStep(st, { throttle: 1, steer: 0 }, 1 / 60);
  assert(st.spd > DRIVE3D.maxFwd * 0.9 && st.spd <= DRIVE3D.maxFwd + 1, 'cruise speed off: ' + st.spd);
  assert(Math.abs(st.aim - 1.2) < 1e-9, 'heading drifted with no steering');
});

t('driveStep boost raises the cap and bleeds off after release', () => {
  let st = { spd: 0, aim: 0 };
  for (let i = 0; i < 600; i++) st = driveStep(st, { throttle: 1, steer: 0, boost: true }, 1 / 60);
  assert(st.spd > DRIVE3D.maxFwd + 50, 'boost did not exceed cruise cap: ' + st.spd);
  const peak = st.spd;
  st = driveStep(st, { throttle: 1, steer: 0, boost: false }, 1 / 60);
  assert(st.spd < peak && st.spd >= DRIVE3D.maxFwd, 'over-cap speed must bleed off gradually');
});

t('driveStep brakes to a stop, then reverses while S is held', () => {
  let st = { spd: 300, aim: 0 };
  for (let i = 0; i < 240; i++) st = driveStep(st, { throttle: -1, steer: 0 }, 1 / 60);
  assert(st.spd < 0, 'holding S never reversed: ' + st.spd);
  assert(st.spd >= -DRIVE3D.maxRev - 1, 'reverse exceeded cap');
});

t('driveStep coasts to a stop with no input', () => {
  let st = { spd: 250, aim: 0.4 };
  for (let i = 0; i < 600; i++) st = driveStep(st, { throttle: 0, steer: 0 }, 1 / 60);
  assert(st.spd === 0, 'vehicle never coasted to a stop: ' + st.spd);
});

t('driveStep steering scales with speed and does nothing at standstill', () => {
  const still = driveStep({ spd: 0, aim: 0 }, { throttle: 0, steer: 1 }, 1 / 60);
  assert(still.aim === 0, 'steered while parked');
  let slow = { spd: 80, aim: 0 }, fast = { spd: 420, aim: 0 };
  for (let i = 0; i < 60; i++) {
    slow = driveStep({ spd: 80, aim: slow.aim }, { throttle: 0, steer: 1 }, 1 / 60);
    fast = driveStep({ spd: 420, aim: fast.aim }, { throttle: 0, steer: 1 }, 1 / 60);
  }
  assert(slow.aim > fast.aim, 'steering must be tighter at low speed');
  assert(fast.aim > 0, 'no steering authority at speed');
});

t('driveStep inverts steering in reverse and wraps the heading', () => {
  const rev = driveStep({ spd: -60, aim: 0 }, { throttle: 0, steer: 1 }, 1 / 60);
  assert(rev.aim < 0, 'reverse steering not inverted');
  const wrapped = driveStep({ spd: 100, aim: Math.PI - 0.001 }, { throttle: 0, steer: 1 }, 0.5);
  assert(wrapped.aim <= Math.PI && wrapped.aim >= -Math.PI, 'heading did not wrap');
});

/* ---------- combat VFX state math ---------- */

t('railChargeVfx builds glow, compresses the reticle, and flags fire at 100%', () => {
  const a = railChargeVfx(0), b = railChargeVfx(0.5), c = railChargeVfx(1);
  assert(a.glow === 0 && a.reticle === 1 && !a.fire, 'idle state wrong');
  assert(b.glow > a.glow && b.glow < c.glow, 'glow must build monotonically');
  assert(b.reticle < a.reticle && b.reticle > c.reticle, 'reticle must compress inward');
  assert(c.fire && !b.fire, 'fire flag must trip exactly at full charge');
  const over = railChargeVfx(3.7);
  assert(over.glow === 1 && over.reticle === c.reticle, 'inputs past 1 must clamp');
});

t('weaponHudStatus reports CHARGING, CYCLING, READY, IN FLIGHT and ACTIVE', () => {
  assert(weaponHudStatus({ id: 'rail', charge: VFX_RAIL_CHARGE / 2 }).label === 'CHARGING');
  const ch = weaponHudStatus({ id: 'rail', charge: VFX_RAIL_CHARGE / 2 });
  assert(Math.abs(ch.frac - 0.5) < 1e-9, 'charge fraction wrong: ' + ch.frac);
  const cy = weaponHudStatus({ id: 'blaster', cd: 0.3, cdMax: 0.6 });
  assert(cy.label === 'CYCLING' && Math.abs(cy.frac - 0.5) < 1e-9, 'cooldown fraction wrong');
  assert(weaponHudStatus({ id: 'blaster', cd: 0, cdMax: 0.6 }).label === 'READY');
  assert(weaponHudStatus({ id: 'seeker', cd: 1, cdMax: 2 }, 3).label === '3 IN FLIGHT');
  assert(weaponHudStatus({ id: 'orbit' }).label === 'ACTIVE');
  assert(weaponHudStatus({ id: 'rail', cd: 0 }).label === 'READY', 'rail at rest must be READY');
});

t('boltChainPath is deterministic per seed and spans every chain hop', () => {
  const pts = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 90 }];
  const a = boltChainPath(pts, mulberry32(7)), b = boltChainPath(pts, mulberry32(7));
  assert(JSON.stringify(a) === JSON.stringify(b), 'same seed must give identical geometry');
  const c = boltChainPath(pts, mulberry32(8));
  assert(JSON.stringify(a) !== JSON.stringify(c), 'different seeds must differ');
  assert(a.segs.length === pts.length - 1, 'one jagged segment per chain hop');
  for (let i = 0; i < a.segs.length; i++) {
    const seg = a.segs[i], first = seg[0], last = seg[seg.length - 1];
    assert(first.x === pts[i].x && first.y === pts[i].y, 'segment must start at hop ' + i);
    assert(last.x === pts[i + 1].x && last.y === pts[i + 1].y, 'segment must end at hop ' + (i + 1));
    for (const p of seg) {
      assert(Math.abs(p.x) <= 120 && Math.abs(p.y) <= 110, 'jitter escaped the corridor');
    }
  }
  for (const br of c.branches) assert(br.length === 3, 'branches are 3-point forks');
});

/* ---------- procedural vehicle specs ---------- */

t('vehicleSpec is deterministic per kind+seed and varies across seeds', () => {
  for (const kind of VEHICLE_SPEC_KINDS) {
    const a = vehicleSpec(kind, 42), b = vehicleSpec(kind, 42);
    assert(JSON.stringify(a) === JSON.stringify(b), kind + ' not deterministic');
    const c = vehicleSpec(kind, 43);
    assert(JSON.stringify(a.parts) !== JSON.stringify(c.parts), kind + ' ignores its seed');
    assert(a.kind === kind && a.parts.length > 6, kind + ' spec too sparse');
  }
  assert(vehicleSpec('not-a-kind', 1).kind === 'skiff', 'unknown kinds must fall back to skiff');
});

t('every vehicle spec stays inside the low-poly triangle budget', () => {
  for (const kind of VEHICLE_SPEC_KINDS) {
    for (const seed of [0, 7, 1234]) {
      const s = vehicleSpec(kind, seed);
      let sum = 0;
      for (const p of s.parts) sum += specTris(p.shape, 12);
      assert(s.tris === sum, kind + ' tri count does not match its parts');
      assert(s.tris > 0 && s.tris <= 1200, kind + ' busts the 1200-tri budget: ' + s.tris);
    }
  }
});

t('all chassis and traffic kinds produce distinct silhouettes', () => {
  const sigs = VEHICLE_SPEC_KINDS.map(k => vehicleSpec(k, 0).sig);
  assert(new Set(sigs).size === sigs.length, 'silhouette collision: ' + sigs.join(' | '));
  /* signature cues: every ground car carries the wedge essentials */
  for (const kind of VEHICLE_SPEC_KINDS) {
    const s = vehicleSpec(kind, 0);
    assert(s.parts.some(p => p.mat === 'tail'), kind + ' missing the red tail light bar');
    assert(s.parts.some(p => p.mat === 'glow'), kind + ' missing emissive glow parts');
    if (kind !== 'drone') {
      assert(s.parts.some(p => p.mat === 'glass'), kind + ' missing canopy glass');
      assert(s.parts.some(p => p.shape === 'disc'), kind + ' missing wheel discs');
    }
  }
});

/* ---------- street traffic ---------- */

t('genStreetTraffic is deterministic and obeys the district mix', () => {
  const a = genStreetTraffic(99, 'forgeworks', 40), b = genStreetTraffic(99, 'forgeworks', 40);
  assert(JSON.stringify(a) === JSON.stringify(b), 'same seed differs');
  for (const car of a)
    assert(VEHICLE_TRAFFIC_KINDS.includes(car.kind), 'unknown traffic kind ' + car.kind);
  const vans = a.filter(c => c.kind === 'cargovan').length;
  const taxis = a.filter(c => c.kind === 'taxi').length;
  assert(vans > taxis, 'forgeworks should be van-heavy: ' + vans + ' vans vs ' + taxis + ' taxis');
  assert(streetMixFor('nonsense') === STREET_TRAFFIC_MIX.default, 'unknown culture must use default mix');
  for (const car of a) assert(car.kind !== 'drone' || car.alt > 0, 'drones must fly');
});

t('streetVehiclePos loops cars along their lane and stays in bounds', () => {
  const lane = { axis: 'x', x0: 100, x1: 900, y: 500 };
  const car = { kind: 'taxi', off: 0.2, spd: 120, dir: 1, side: 1, alt: 0 };
  let prev = null;
  for (let t2 = 0; t2 < 60; t2 += 0.5) {
    const p = streetVehiclePos(car, lane, t2);
    assert(p.x >= 100 && p.x <= 900, 'car escaped its lane: ' + p.x);
    assert(p.y === 530, 'car drifted off the lane side offset');
    prev = p;
  }
  const rev = streetVehiclePos({ ...car, dir: -1 }, lane, 1);
  const fwd = streetVehiclePos(car, lane, 1);
  assert(rev.dir !== fwd.dir, 'direction must flip the heading');
  const vlane = { axis: 'y', y0: 0, y1: 400, x: 50 };
  const pv = streetVehiclePos({ ...car, side: -1 }, vlane, 3);
  assert(pv.x === 20 && pv.y >= 0 && pv.y <= 400, 'vertical lane math broken');
});

/* ---------- on-foot presence + katana ---------- */

t('footMoveStep walks, turns, and respects blockers', () => {
  const block = (x, y) => x > 50;
  const a = footMoveStep(0, 0, 0, 1, 0, 0.1, FOOT_SPEED, block);
  assert(a.moving && a.x > 0 && a.y === 0, 'should walk east');
  assert(Math.abs(a.aim) < 0.01, 'aim should face east');
  const b = footMoveStep(60, 0, 0, 1, 0, 0.1, FOOT_SPEED, block);
  assert(b.x === 60, 'blocker should stop horizontal motion');
});

t('canDisembark and canEmbark gate vehicle ↔ foot transitions', () => {
  assert(canDisembark('vehicle', 10), 'slow enough to exit');
  assert(!canDisembark('vehicle', 80), 'too fast to exit');
  assert(!canEmbark('vehicle', { x: 0, y: 0 }, 5, 5), 'must be on foot');
  assert(canEmbark('foot', { x: 0, y: 0 }, 20, 0), 'close enough to board');
  assert(!canEmbark('foot', { x: 0, y: 0 }, 200, 0), 'too far to board');
});

t('katanaSwingPhase and footWeaponStep drive melee timing', () => {
  const mid = katanaSwingPhase(0.45);
  assert(mid.hit, 'mid-swing should be in the hit window');
  assert(mid.glow > 0, 'glow peaks during swing');
  let w = footWeaponStep({ cd: 0.3, swing: 0 }, false, 0.1);
  assert(w.cd < 0.3, 'cooldown ticks down');
  w = footWeaponStep({ cd: 0, swing: 0 }, true, 0);
  assert(w.swing > 0 && w.active, 'attack starts a swing');
});

t('garageSpotFor places the bay beside each district metro', () => {
  const d = { i: 2, station: { x: 100, y: 200 } };
  const g = garageSpotFor(d);
  assert(g.x === 230 && g.y === 200 && g.d === 2, 'garage offset wrong: ' + JSON.stringify(g));
});

/* ---------- vehicle manifest + 3D driving polish ---------- */

t('vehicle manifest validates required fields', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'vehicles', 'manifest.json'), 'utf8'));
  const val = validateVehicleManifest(manifest);
  assert(val.ok, val.err || 'manifest invalid');
  assert(val.count >= 10, 'expected at least ten imported vehicles');
  assert(chassisVehicleManifestId('hypercar') === 'space_fighter');
  assert(chassisVehicleManifestId('porsche930') === 'porsche_930');
  assert(chassisVehicleManifestId('p911turbo77') === 'car_p911turbo77');
  assert(chassisVehicleManifestId('laferrari') === 'car_laferrari');
  assert(chassisVehicleManifestId('ferr296gt3') === 'car_ferr296gt3');
  assert(chassisVehicleManifestId('p918spyder') === 'car_p918spyder');
  const entry = vehicleManifestById(manifest, 'space_fighter');
  assert(entry && entry.path.indexOf('space_fighter.glb') >= 0, 'hero path missing');
});

t('heading contract: headingToYaw and headingForward are locked together', () => {
  for (const aim of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2, 3 * Math.PI / 2]) {
    const f = headingForward(aim);
    const yaw = headingToYaw(aim);
    // a +Z-forward mesh under rotation.y=yaw points along (sin yaw, cos yaw)
    assert(Math.abs(Math.sin(yaw) - f.x) < 1e-12, 'forward x must match mesh yaw at aim ' + aim);
    assert(Math.abs(Math.cos(yaw) - f.z) < 1e-12, 'forward z must match mesh yaw at aim ' + aim);
  }
});

t('glbVehiclePlanAlign maps wide exports to local +Z forward', () => {
  const wide = glbVehiclePlanAlign(5.8, 2.2);
  assert(wide.extraRotY < 0, 'widebody GLB should spin −π/2 so +X nose becomes +Z');
  assert(Math.abs(wide.halfLen - 2.9) < 0.01, 'length half preserved');
  const forced = glbVehiclePlanAlign(2.1, 5.6, { planForward: 'x' });
  assert(forced.extraRotY < 0, 'planForward x escape hatch should force −π/2');
  const long = glbVehiclePlanAlign(2.1, 5.6);
  assert(long.extraRotY === 0, 'already Z-long cars need no spin');
});

t('glbVehicleForwardFlip derives nose from roof geometry, flags are escape hatches', () => {
  assert(glbVehicleForwardFlip(null, 0.12), 'roof mass at +Z means nose at −Z: flip');
  assert(!glbVehicleForwardFlip(null, -0.12), 'roof mass at −Z means nose already +Z');
  assert(!glbVehicleForwardFlip({}, -0.2), 'no flags + roof toward −Z: stay');
  assert(!glbVehicleForwardFlip({ forward: '+z' }, 0.5), 'explicit +z overrides geometry');
  assert(glbVehicleForwardFlip({ forward: '-z' }, -0.5), 'explicit -z overrides geometry');
});

t('vehicle manifest carries NO per-model orientation patches', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'vehicles', 'manifest.json'), 'utf8'));
  for (const v of manifest.vehicles) {
    assert(v.forward == null, v.id + ' must not declare forward — geometry decides (COORDINATES.md)');
    assert(v.planForward == null, v.id + ' must not declare planForward — geometry decides');
    if (v.id !== 'space_fighter')
      assert(v.rotation === 0, v.id + ' load rotation must be 0 — normalization owns orientation');
  }
});

t('r3dVehicleFxLayout places GLB headlights at the bbox nose', () => {
  const g = { userData: { glbAligned: true, vNoseZ: 2.6, vTailZ: -2.4, vHalfW: 1.1, vHeadY: 0.62 } };
  const fx = r3dVehicleFxLayout(g, { bodyL: 5.6, bodyW: 2.3 }, { ground: true, isGlb: true, isHero: false });
  assert(fx.headZ > fx.tailZ, 'headlights must sit ahead of exhaust');
  assert(fx.groundFx, 'ground GLB uses car FX layout');
  assert(fx.headLightX > 0.15, 'dual headlights spaced across the nose');
});

t('vehicleDriveMove advances along heading with collider slide', () => {
  const open = () => false;
  const m = vehicleDriveMove(100, 100, Math.PI / 2, 200, 0.1, 0, open);
  assert(m.moved && Math.abs(m.y - 100) > Math.abs(m.x - 100), 'W should move along nose (+y)');
  const block = (x, y, r) => x > 105;
  const hit = vehicleDriveMove(100, 100, 0, 200, 0.1, 0, block);
  assert(hit.blocked || hit.x <= 105, 'wall should block or slide');
});

t('chase and cockpit camera offsets stay finite', () => {
  const chase = chaseCameraPose(10, 20, 0.5, 0.8, 0.1, true, { back: 11, height: 5.2, fovBase: 58, fovBoost: 14 });
  for (const k of ['camX', 'camY', 'camZ', 'lookX', 'lookY', 'lookZ', 'fov', 'bankRoll'])
    assert(Number.isFinite(chase[k]), 'chase.' + k + ' not finite');
  assert(chase.fov > 58, 'boost should raise chase FOV');
  assert(chase.bankRoll === 0, 'chase cam must never roll the world');
  const calm = chaseCameraPose(10, 20, 0.5, 0.8, 0.1, false, { back: 11, fovBase: 58, fovBoost: 14 });
  assert(calm.fov === 58, 'FOV kick only while boosting');
  assert(calm.bankRoll === 0, 'chase cam stays level while coasting');
  const cock = cockpitCameraPose(10, 20, 0.5, 0.4, 0.08, { forward: 0.9, height: 2.05 });
  assert(Number.isFinite(cock.camX) && Number.isFinite(cock.lookZ), 'cockpit pose must be finite');
  assert(cock.bankRoll === 0, 'cockpit camera stays upright');
});

t('chase camera stays behind the nose at cardinal headings', () => {
  for (const aim of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const px = Math.cos(aim) * 20, pz = Math.sin(aim) * 20;
    const p = chaseCameraPose(px, pz, aim, 0, 0, false, { back: 11, lookAhead: 14 });
    const dx = Math.cos(aim), dz = Math.sin(aim);
    const behind = (p.camX - px) * dx + (p.camZ - pz) * dz;
    assert(behind < -5, 'camera must sit behind the vehicle at aim ' + aim);
    assert(p.bankRoll === 0, 'no roll at aim ' + aim);
    const ang = levelCameraAngles(p.camX, p.camY, p.camZ, p.lookX, p.lookY, p.lookZ);
    assert(Math.abs(ang.roll) < 1e-9, 'level angles roll at aim ' + aim);
    assert(Math.abs(cameraHorizonRollRad(ang.pitch, ang.yaw)) < 0.001, 'horizon roll at aim ' + aim);
    assert(cameraUpWorldAlignment(ang.pitch, ang.yaw) < 0.001, 'world-up alignment at aim ' + aim);
  }
});

t('chase camera yaw matches vehicle heading even under hard steer', () => {
  for (const aim of [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4]) {
    const px = Math.cos(aim) * 30, pz = Math.sin(aim) * 30;
    const pose = chaseCameraPose(px, pz, aim, 4.2, 0.3, false,
      { back: 11, lookAhead: 14, turnLead: 0.2 });
    const ang = levelCameraAngles(pose.camX, pose.camY, pose.camZ, pose.lookX, pose.lookY, pose.lookZ);
    // three.js YXZ camera view direction is (-sin yaw, -cos yaw) — NOT (sin, -cos);
    // the mirrored version of this very assertion is how the E/W camera bug shipped green
    const fx = -Math.sin(ang.yaw), fz = -Math.cos(ang.yaw);
    const dx = Math.cos(aim), dz = Math.sin(aim);
    assert(Math.abs(fx - dx) < 0.02 && Math.abs(fz - dz) < 0.02,
      'chase view must face the nose at aim ' + aim + ', not pan with turnLead');
  }
});

t('level chase camera keeps horizon flat through a full 360° turn', () => {
  const px = 120, pz = 80, offsets = { back: 11, lookAhead: 14, height: 5.2 };
  for (let step = 0; step <= 72; step++) {
    const aim = (step / 72) * Math.PI * 2;
    const turnRate = step % 9 === 0 ? 2.8 : 0.4;
    const pose = chaseCameraPose(px, pz, aim, turnRate, 0.25, step % 5 === 0, offsets);
    const ang = levelCameraAngles(pose.camX, pose.camY, pose.camZ, pose.lookX, pose.lookY, pose.lookZ);
    assert(Math.abs(ang.roll) < 1e-9, 'roll must stay zero at step ' + step);
    assert(Math.abs(cameraHorizonRollRad(ang.pitch, ang.yaw)) < 0.001, 'horizon roll at step ' + step);
    assert(Math.abs(ang.pitch) <= CHASE_CAM_MAX_PITCH + 0.001, 'pitch clamp at step ' + step);
  }
});

t('W throttle moves along current heading in driveStep + vehicleDriveMove', () => {
  let st = { spd: 0, aim: Math.PI / 4 };
  for (let i = 0; i < 120; i++) st = driveStep(st, { throttle: 1, steer: 0 }, 1 / 60);
  const mv = vehicleDriveMove(50, 50, st.aim, st.spd, 0.05, 0, () => false);
  const dx = mv.x - 50, dy = mv.y - 50;
  const along = dx * Math.cos(st.aim) + dy * Math.sin(st.aim);
  assert(along > 0.5, 'W must advance along the nose');
  assert(Math.abs(dx * Math.sin(st.aim) - dy * Math.cos(st.aim)) < 0.05, 'no lateral drift from throttle');
});

t('A/D steer changes heading without introducing camera roll', () => {
  let st = { spd: 220, aim: 0 };
  const offsets = { back: 11, lookAhead: 14, height: 5.2, turnLead: 0.18 };
  for (let i = 0; i < 90; i++) {
    const aimBefore = st.aim;
    st = driveStep(st, { throttle: 0, steer: 1 }, 1 / 60);
    assert(st.aim !== aimBefore || i === 0, 'D must steer at speed');
    const pose = chaseCameraPose(100, 100, st.aim, 2.5, 0.2, false, offsets);
    const ang = levelCameraAngles(pose.camX, pose.camY, pose.camZ, pose.lookX, pose.lookY, pose.lookZ);
    assert(Math.abs(cameraHorizonRollRad(ang.pitch, ang.yaw)) < 0.001, 'steer step ' + i + ' rolled the horizon');
    assert(cameraUpWorldAlignment(ang.pitch, ang.yaw) < 0.001, 'steer step ' + i + ' tilted world up');
  }
});

t('chase camera follow stays behind vehicle through east/west turns', () => {
  let state = { snap: true };
  const px = 200, pz = 160, offsets = { back: 11, lookAhead: 14, height: 5.2 };
  let prevAim = -Math.PI / 2;
  for (let step = 0; step <= 120; step++) {
    const aim = -Math.PI / 2 + (step / 120) * Math.PI * 2;
    const turnRate = clamp((aim - prevAim) * 30, -6, 6);
    prevAim = aim;
    const f = chaseCameraFollowStep(state, px, pz, aim, turnRate, false, offsets, 1 / 30);
    state = f.state;
    const behind = chaseCameraBehindDot(f.camX, f.camZ, px, pz, aim);
    assert(behind < -2, 'camera drifted in front at step ' + step + ' aim=' + aim + ' behind=' + behind);
    const ang = levelCameraAngles(f.camX, f.camY, f.camZ, f.lookX, f.lookY, f.lookZ);
    assert(Math.abs(ang.roll) < 1e-9, 'roll at step ' + step);
  }
});

t('chase follow snaps when a spring would swing through the nose', () => {
  const px = 0, pz = 0, offsets = { back: 11, lookAhead: 14, height: 5.2 };
  const aim = 0; /* facing east — camera should sit west (negative X) */
  const stale = { x: 12, y: 5.2, z: 0, snap: false }; /* stale cam east of vehicle = in front */
  assert(chaseCameraBehindDot(stale.x, stale.z, px, pz, aim) > 0, 'stale rig starts ahead');
  const f = chaseCameraFollowStep(stale, px, pz, aim, 0, false, offsets, 1 / 30);
  assert(chaseCameraBehindDot(f.camX, f.camZ, px, pz, aim) < -5, 'follow must snap behind the nose');
});

t('clampChaseCameraY lifts the rig above buildings and clamps height', () => {
  const open = () => false;
  const blocked = () => true;
  assert(clampChaseCameraY(5, 10, 10, open) === 5, 'open street keeps requested height');
  assert(clampChaseCameraY(5, 10, 10, blocked) >= 9, 'building overlap raises camera');
  assert(clampChaseCameraY(1, 10, 10, open) >= 2.8, 'minimum chase height enforced');
  assert(clampChaseCameraY(99, 10, 10, open) <= 24, 'maximum chase height enforced');
});

t('driveStep boost increases forward speed beyond cruise cap', () => {
  let st = { spd: 0, aim: 0 };
  for (let i = 0; i < 400; i++) st = driveStep(st, { throttle: 1, steer: 0, boost: true }, 1 / 60);
  assert(st.spd > DRIVE3D.maxFwd + 40, 'boost must exceed cruise cap: ' + st.spd);
});

t('chaos incidents spawn with distinct crime archetypes', () => {
  const districts = genDistricts(42);
  const robbery = genChaosIncident(42, 4, districts, 'robbery', 0);
  const shoot = genChaosIncident(42, 4, districts, 'shootout', 1);
  const chase = genChaosIncident(42, 2, districts, 'chase', 2);
  assert(robbery.type === 'robbery' && robbery.actors.length === 2);
  assert(shoot.type === 'shootout' && shoot.actors.length >= 4);
  assert(chase.type === 'chase' && chase.cars.length === 2);
  assert(CHAOS_CRIME_IDS.indexOf('rampage') >= 0);
});

t('chaos step spawns late police and ambulance responders', () => {
  const districts = genDistricts(42);
  const inc = genChaosIncident(42, 4, districts, 'rampage', 0);
  inc.policeEta = 4;
  inc.ambEta = 7;
  for (let i = 0; i < 40; i++) stepChaosIncident(inc, 0.25, { districts });
  assert(inc.policeArrived, 'police must arrive after ETA');
  assert(inc.ambArrived, 'ambulance must arrive after police window');
  assert((inc.bullets.length + inc.flashes.length) > 0 || inc.t > 4, 'rampage produces combat');
});

t('chaos district weight rises during gang war events', () => {
  const war = (i, t) => t === 'gangwar' && i === 4;
  assert(chaosDistrictWeight({ i: 4, danger: 5 }, war) > chaosDistrictWeight({ i: 0, danger: 1 }, () => false));
});

t('chaos flee offset pushes pedestrians away from active incidents', () => {
  const inc = genChaosIncident(99, 2, genDistricts(99), 'rampage', 0);
  const off = chaosFleeOffset(inc.x + 20, inc.y, inc.d, [inc]);
  assert(Math.hypot(off.ox, off.oy) > 5, 'nearby citizens should flee');
});

t('chaos actor markers distinguish victims, criminals, and responders', () => {
  const districts = genDistricts(42);
  const inc = genChaosIncident(42, 4, districts, 'robbery', 0);
  const victim = inc.actors.find(a => a.role === 'victim');
  const criminal = inc.actors.find(a => a.role === 'criminal');
  assert(chaosActorMarker(victim) === 'victim');
  assert(chaosActorMarker(criminal) === 'criminal');
  victim.rescued = true;
  assert(chaosActorMarker(victim) === 'rescued');
  const cop = { role: 'police', side: 'police', alive: true, hp: 90 };
  assert(chaosActorMarker(cop) === 'police');
});

t('chaos intervention resolves player neutralization and pays rewards', () => {
  const districts = genDistricts(42);
  const inc = genChaosIncident(42, 4, districts, 'robbery', 0);
  const crIdx = inc.actors.findIndex(a => a.role === 'criminal');
  chaosPlayerStrike(inc, 'actor', crIdx, 200, 'player');
  inc.phase = 'aftermath';
  const res = chaosResolveIncident(inc);
  assert(res === 'saved_victim' || res === 'player_neutralized', 'player kill should resolve');
  assert(chaosInterventionReward(inc, res) >= 18, 'helping should pay cores');
  const shifts = chaosRepShifts(inc, res, districts[4]);
  assert((shifts.forgeworks || shifts.kessler || shifts.aurora || 0) > 0, 'rep should shift');
});

t('chaos anchor placement avoids building blockers', () => {
  const districts = genDistricts(42);
  const d = districts[4];
  const halfH = 575;
  const x0 = d.x0 || 0, x1 = d.x1 || 400;
  const y0 = d.y0 != null ? d.y0 : (d.cy != null ? d.cy - halfH : 0);
  const y1 = d.y1 != null ? d.y1 : (d.cy != null ? d.cy + halfH : 400);
  const midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
  const block = (x, y, r) => Math.hypot(x - midX, y - midY) > 55;
  const pos = chaosAnchorPosSafe(77, d, block);
  assert(Math.hypot(pos.x - midX, pos.y - midY) <= 55, 'safe anchor should stay in the open pocket');
  const inc = genChaosIncident(42, 4, districts, 'robbery', 0, block);
  assert(Math.hypot(inc.x - midX, inc.y - midY) <= 55, 'spawned incident should respect blockers');
});

t('wanted escalation climbs and decays session-only', () => {
  let w = wantedEscalate({ level: 0, timer: 0, flags: [] }, 'civilian');
  assert(w.level === 2, 'civilian assault should spike wanted');
  w = wantedEscalate(w, 'responder');
  assert(w.level === 5, 'responder assault should max wanted');
  w = wantedTick(w, 200);
  assert(w.level < 5, 'wanted should decay over time');
  assert(wantedLabel(w).indexOf('WANTED') >= 0);
});

t('chaos vehicle ram and scare mark criminal pressure', () => {
  const districts = genDistricts(42);
  const inc = genChaosIncident(42, 4, districts, 'chase', 0);
  const scared = chaosVehicleScare(inc, inc.x, inc.y, 120, true);
  assert(scared >= 1, 'boost proximity should scare chase vehicles');
  const rams = chaosVehicleRam(inc, inc.cars[0].x, inc.cars[0].y, 140, true);
  assert(rams.length >= 1, 'fast ram should connect with chase cars');
});

t('vehicle camera modes sanitize and gate sortie routing', () => {
  assert(sanitizeVehicleCam('first') === 'first');
  assert(sanitizeVehicleCam('nope') === 'chase');
  assert(vehicleCamShowsMesh('chase'));
  assert(!vehicleCamShowsMesh('first'));
  assert(!vehicleCamShowsMesh('cockpit'));
  assert(vehicleCamShowsMesh(undefined));
  assert(diveUsesCockpitSortie('cockpit', 'skiff'));
  assert(!diveUsesCockpitSortie('first', 'skiff'));
  assert(!diveUsesCockpitSortie('cockpit', 'porsche930'));
  const fp = firstPersonCameraPose(10, 20, 0, 0, {});
  assert(fp.camX > 10 && fp.lookX > fp.camX, 'first person looks forward');
});

t('level camera yaw matches vehicle heading at cardinal directions', () => {
  for (const aim of [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4]) {
    const px = Math.cos(aim) * 30, pz = Math.sin(aim) * 30;
    const fp = firstPersonCameraPose(px, pz, aim, 0, { forward: 0.42, lookAhead: 55 });
    const ang = levelCameraAngles(fp.camX, fp.camY, fp.camZ, fp.lookX, fp.lookY, fp.lookZ);
    // three.js YXZ camera view direction is (-sin yaw, -cos yaw)
    const fx = -Math.sin(ang.yaw), fz = -Math.cos(ang.yaw);
    const dx = Math.cos(aim), dz = Math.sin(aim);
    assert(Math.abs(fx - dx) < 0.001 && Math.abs(fz - dz) < 0.001,
      'first-person view must face the nose at aim ' + aim);
    const cp = cockpitCameraPose(px, pz, aim, 0, 0, { forward: 0.9, lookAhead: 50 });
    const ang2 = levelCameraAngles(cp.camX, cp.camY, cp.camZ, cp.lookX, cp.lookY, cp.lookZ);
    const fx2 = -Math.sin(ang2.yaw), fz2 = -Math.cos(ang2.yaw);
    assert(Math.abs(fx2 - dx) < 0.001 && Math.abs(fz2 - dz) < 0.001,
      'cockpit view must face the nose at aim ' + aim);
  }
});

t('cityParkSteer turns the hull while nearly stopped', () => {
  const a0 = cityParkSteer(0.2, 0, 1, 0.1);
  assert(a0 !== 0.2, 'park steer should rotate at standstill');
  const a1 = cityParkSteer(0.2, 120, 1, 0.1);
  assert(Math.abs(a1 - 0.2) < 0.001, 'park steer defers to driveStep at speed');
});

t('frontier biome selection is deterministic from world position', () => {
  const b = defaultCityBounds();
  const x = b.x1 + 600, y = (b.y0 + b.y1) / 2;
  assert(!isInCityBounds(x, y, b), 'outside city bounds');
  assert(isInFrontier(x, y, b), 'within frontier ring');
  const a = frontierBiomeAt(x, y, 42, b);
  const a2 = frontierBiomeAt(x, y, 42, b);
  assert(a && a === a2, 'biome stable for same seed/pos');
  assert(FRONTIER_BIOME_IDS.indexOf(a) >= 0, 'valid biome id');
  assert(frontierBiomeAt(b.x0 + 100, b.y0 + 100, 42, b) === null, 'inside city returns null');
});

t('frontier props and POIs are deterministic per seed', () => {
  const b = defaultCityBounds();
  const p1 = genFrontierProps('forest', 7, 2, -1);
  const p2 = genFrontierProps('forest', 7, 2, -1);
  assert(JSON.stringify(p1) === JSON.stringify(p2), 'props match for same chunk');
  assert(p1.length >= 4, 'forest chunk has props');
  const poi = frontierPoi('beach', 7, b);
  assert(poi && poi.label && isInFrontier(poi.x, poi.y, b), 'POI sits in frontier');
  assert(frontierBiomeLabel('beach').indexOf('COAST') >= 0, 'beach label');
  assert(frontierSkyMoons(7).length === 3, 'three sky bodies');
});

t('city ship weapon loadout respects armory unlocks', () => {
  const base = buildCityWeaponLoadout({});
  assert(base.some(w => w.id === 'blaster'), 'always has blaster');
  assert(base.some(w => w.id === 'bolt'), 'core pool weapons included');
  assert(!base.some(w => w.id === 'rail'), 'rail locked without meta');
  const armed = buildCityWeaponLoadout({ pow: 3, railgun: 1, missiles: 1 });
  assert(armed.some(w => w.id === 'rail'), 'rail when unlocked');
  assert(armed.some(w => w.id === 'seeker'), 'seekers when unlocked');
  assert(armed.find(w => w.id === 'blaster').lvl >= 2, 'pow raises level');
  const ps = genFootPatrols(9, { id: 'undergrid', x0: 0, y0: 0, x1: 400, cy: 200, danger: 5 }, 2);
  const inc = genChaosIncident(9, 4, [{ i: 4, x0: 0, y0: 0, x1: 400, y0: 0, y1: 400, danger: 4 }], 'shootout', 0);
  const pool = cityHostilePool(ps, [inc], 4);
  assert(pool.length >= 2, 'patrols plus chaos criminals count as hostiles');
  assert(cityHostilesNear(100, 100, pool, ps, [inc], 4, 200), 'hostiles near anchor');
});

console.log(`\npure.test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
