// ==========================================================================
// TEXTILE FOOTPRINT CALCULATION ENGINE
// Executes the complete lifecycle assessment using Percentage-Based
// Electricity & Energy Allocation from the Production Stage Baseline
// ==========================================================================

const RESULTS_STORAGE_KEY = 'textile_footprint_last_results';

/**
 * Perform complete footprint calculation using stored state
 */
function calculateProjectFootprint(customState = null) {
    const s = customState || getProjectState();
    const prodWeight = parseNumField(s.productionWeight, 1) || 1;

    // ============ PRODUCTION STAGE FACILITY BASELINE & ALLOCATION ============
    // Total Electricity = National Grid + Natural Gas + Other Fuel + Renewable
    // Total Emissions (Total EF) = (Grid * GridEF) + (NatGas * NatGasEF) + (Other * OtherEF) + (Renew * RenewEF)
    const baseline = getProductionEnergyBaseline(s);
    const {
        gridElectricity,
        gridEF,
        gridEmissions,
        natGasKwh,
        natGasEF,
        natGasEmissions,
        otherFuelKwh,
        otherFuelEF,
        otherFuelEmissions,
        renewableKwh,
        renewableEF,
        renewableEmissions,
        gridPct,
        natGasPct,
        otherFuelPct,
        renewablePct,
        totalProdElectricity,
        totalProdEmissions,
        stageAllocatedEF
    } = baseline;

    const boilerFuelType = s.boilerFuelType || 'natural_gas';
    const boilerEF = parseNumField(s.boilerEF, natGasEF);

    // Helper: compute stage electricity kWh and carbon emissions from % share
    function calcFromPct(pct) {
        return getStageEnergyFromPct(pct, baseline);
    }

    const stages = [];

    // --- 1. Spinning (Mechanical Fiber to Yarn) ---
    const isSpinningOn = s.includeSpinning !== false;
    let spinCarbon = 0, spinWater = 0, spinPct = 0, spinKwh = 0;

    if (isSpinningOn) {
        const em = calcFromPct(s.spinElecPct);
        spinPct = em.pct;
        spinKwh = em.kwh;
        spinCarbon = em.carbon;
        spinWater = parseNumField(s.spinWater, 0);
    }

    stages.push({
        name: isSpinningOn ? 'Spinning (Opening, Carding, Ring Frame)' : 'Spinning (Switched OFF)',
        stageKey: 'spinning',
        carbon: spinCarbon,
        water: spinWater,
        freshWater: spinWater,
        rainWater: 0,
        recycledWater: 0,
        elecPct: spinPct,
        allocatedKwh: spinKwh,
        details: isSpinningOn ? `${spinPct.toFixed(1)}% of Total Energy (${spinKwh.toFixed(0)} kWh)` : 'Switched OFF (Excluded)'
    });

    // --- 1b. Yarn Dyeing (Optional Stage below Spinning) ---
    const isYarnDyeOn = isSpinningOn && !!s.chkYarnDyeing;
    let yarnDyeCarbon = 0, yarnDyeWater = 0, yarnDyeFresh = 0, yarnDyeRecycled = 0;
    let yarnDyePct = 0, yarnDyeKwh = 0, yarnDyeChemCarbon = 0;

    if (isYarnDyeOn) {
        const em = calcFromPct(s.yarnDyeElecPct);
        yarnDyePct = em.pct;
        yarnDyeKwh = em.kwh;
        yarnDyeFresh = parseNumField(s.yarnDyeWaterFresh, 0);
        yarnDyeRecycled = parseNumField(s.yarnDyeWaterRecycled, 0);
        yarnDyeWater = yarnDyeFresh + yarnDyeRecycled;

        (s.yarnDyeChems || []).forEach(c => {
            yarnDyeChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        yarnDyeCarbon = em.carbon + yarnDyeChemCarbon;
    }

    stages.push({
        name: isYarnDyeOn ? `Yarn Dyeing (${s.yarnDyeMethod || 'package'}, ${s.yarnDyeClass || 'reactive'})` : 'Yarn Dyeing (Optional)',
        stageKey: 'yarn_dyeing',
        carbon: yarnDyeCarbon,
        water: yarnDyeWater,
        freshWater: yarnDyeFresh,
        rainWater: 0,
        recycledWater: yarnDyeRecycled,
        elecPct: yarnDyePct,
        allocatedKwh: yarnDyeKwh,
        details: isYarnDyeOn ? `${yarnDyePct.toFixed(1)}% Energy (${yarnDyeKwh.toFixed(0)} kWh), ${(s.yarnDyeChems || []).length} chemical(s)` : (isSpinningOn ? 'Switched OFF / Not Applied' : 'Spinning stage switched OFF')
    });

    // --- 2. Fabric Formation (Weaving / Knitting) ---
    const isFabOn = s.includeFabrication !== false;
    const isWeaving = (s.weaveType || 'weaving') === 'weaving';
    let weaveCarbon = 0, weaveWater = 0;
    let weavePct = 0, weaveKwh = 0, weaveChemCarbon = 0;
    let weaveSummary = 'Switched OFF (Excluded)';

    if (isFabOn) {
        const em = calcFromPct(s.weaveElecPct);
        weavePct = em.pct;
        weaveKwh = em.kwh;
        weaveWater = parseNumField(s.weaveWater, 0);

        if (isWeaving) {
            const weaveChems = s.weaveChems || [];
            weaveChems.forEach(c => {
                weaveChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
            });
            weaveSummary = `${weavePct.toFixed(1)}% Energy (${weaveKwh.toFixed(0)} kWh), ${weaveChems.length} sizing chemical(s)`;
        } else {
            weaveSummary = `${weavePct.toFixed(1)}% Energy (${weaveKwh.toFixed(0)} kWh), Knitting (No sizing chemicals)`;
        }

        weaveCarbon = em.carbon + weaveChemCarbon;
    }

    stages.push({
        name: isFabOn ? (isWeaving ? 'Fabric Formation (Weaving)' : 'Fabric Formation (Knitting)') : 'Fabric Formation (Switched OFF)',
        stageKey: 'fabrication',
        carbon: weaveCarbon,
        water: weaveWater,
        freshWater: weaveWater,
        rainWater: 0,
        recycledWater: 0,
        elecPct: weavePct,
        allocatedKwh: weaveKwh,
        details: weaveSummary
    });

    // --- 3. Pre-treatment & Dyeing (Unified Energy % & Water: Calculated Only Once) ---
    const isWetProcessOn = s.includeWetProcessing !== false;
    let preDyeCarbon = 0, preDyeWater = 0, preDyeFresh = 0, preDyeRain = 0, preDyeRecycled = 0;
    let preDyePct = 0, preDyeKwh = 0;

    if (isWetProcessOn) {
        const em = calcFromPct(s.dyeElecPct);
        preDyePct = em.pct;
        preDyeKwh = em.kwh;

        let preChemCarbon = 0;
        (s.preChems || []).forEach(c => {
            preChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        let dyeChemCarbon = 0;
        (s.dyeChems || []).forEach(c => {
            dyeChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        preDyeCarbon = em.carbon + preChemCarbon + dyeChemCarbon;
        preDyeFresh = parseNumField(s.dyeWaterFresh, 0);
        preDyeRain = parseNumField(s.dyeWaterRain, 0);
        preDyeRecycled = parseNumField(s.dyeWaterRecycled, 0);
        preDyeWater = preDyeFresh + preDyeRain + preDyeRecycled;
    }

    stages.push({
        name: isWetProcessOn ? `Pre-treatment & Dyeing (${s.dyeMethod || 'exhaust'}, ${s.dyeClass || 'reactive'})` : 'Pre-treatment & Dyeing (Switched OFF)',
        stageKey: 'pretreatment_dyeing',
        carbon: preDyeCarbon,
        water: preDyeWater,
        freshWater: preDyeFresh,
        rainWater: preDyeRain,
        recycledWater: preDyeRecycled,
        elecPct: preDyePct,
        allocatedKwh: preDyeKwh,
        details: isWetProcessOn ? `${preDyePct.toFixed(1)}% Energy (${preDyeKwh.toFixed(0)} kWh), ${(s.preChems || []).length} prep + ${(s.dyeChems || []).length} dye chem(s)` : 'Wet Processing switched OFF'
    });

    // --- 4. Chemical & Mechanical Finishing ---
    let finCarbon = 0, finWater = 0, finFresh = 0, finRain = 0, finRecycled = 0;
    let finPct = 0, finKwh = 0;

    if (isWetProcessOn) {
        const em = calcFromPct(s.finElecPct);
        finPct = em.pct;
        finKwh = em.kwh;

        let finChemCarbon = 0;
        (s.finChems || []).forEach(c => {
            finChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        finCarbon = em.carbon + finChemCarbon;
        finFresh = parseNumField(s.finWaterFresh, 0);
        finRain = parseNumField(s.finWaterRain, 0);
        finRecycled = parseNumField(s.finWaterRecycled, 0);
        finWater = finFresh + finRain + finRecycled;
    }

    stages.push({
        name: isWetProcessOn ? 'Chemical & Mechanical Finishing' : 'Finishing (Switched OFF)',
        stageKey: 'finishing',
        carbon: finCarbon,
        water: finWater,
        freshWater: finFresh,
        rainWater: finRain,
        recycledWater: finRecycled,
        elecPct: finPct,
        allocatedKwh: finKwh,
        details: isWetProcessOn ? `${finPct.toFixed(1)}% Energy (${finKwh.toFixed(0)} kWh), ${(s.finChems || []).length} finish(es) applied` : 'Wet Processing switched OFF'
    });

    // --- 5. Printing ---
    const isPrintingOn = s.includePrinting !== false && s.chkPrinting !== false;
    let printCarbon = 0, printWater = 0, printFresh = 0, printRecycled = 0;
    let printPct = 0, printKwh = 0;

    if (isPrintingOn) {
        const em = calcFromPct(s.printElecPct);
        printPct = em.pct;
        printKwh = em.kwh;

        let printChemCarbon = 0;
        (s.printChems || []).forEach(c => {
            printChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        printCarbon = em.carbon + printChemCarbon;
        printFresh = parseNumField(s.printWaterFresh, 0);
        printRecycled = parseNumField(s.printWaterRecycled, 0);
        printWater = printFresh + printRecycled;
    }

    stages.push({
        name: isPrintingOn ? `Textile Printing (${s.printMethod ? s.printMethod.toUpperCase() : 'Screen / Digital'})` : 'Printing (Switched OFF)',
        stageKey: 'printing',
        carbon: printCarbon,
        water: printWater,
        freshWater: printFresh,
        rainWater: 0,
        recycledWater: printRecycled,
        elecPct: printPct,
        allocatedKwh: printKwh,
        details: isPrintingOn ? `${printPct.toFixed(1)}% Energy (${printKwh.toFixed(0)} kWh), ${(s.printChems || []).length} ink(s)/binder(s)` : 'Switched OFF (Excluded)'
    });

    // --- 6. Garments (Cutting, Sewing & Apparel Washing) ---
    const isGarmentsOn = s.includeGarments !== false && s.chkGarments !== false;
    let garmentCarbon = 0, garmentWater = 0, garmentFresh = 0, garmentRecycled = 0;
    let garmentPct = 0, garmentKwh = 0;

    if (isGarmentsOn) {
        const cutSewEm = calcFromPct(s.garmentCutSewElecPct);
        const washEm = calcFromPct(s.garmentWashElecPct);
        garmentPct = cutSewEm.pct + washEm.pct;
        garmentKwh = cutSewEm.kwh + washEm.kwh;

        let washChemCarbon = 0;
        (s.garmentChems || []).forEach(c => {
            washChemCarbon += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        garmentCarbon = cutSewEm.carbon + washEm.carbon + washChemCarbon;
        garmentFresh = parseNumField(s.garmentWashWaterFresh, 0);
        garmentRecycled = parseNumField(s.garmentWashWaterRecycled, 0);
        garmentWater = garmentFresh + garmentRecycled;
    }

    stages.push({
        name: isGarmentsOn ? 'Garment Manufacturing (Cutting, Sewing & Washing)' : 'Garments (Switched OFF)',
        stageKey: 'garments',
        carbon: garmentCarbon,
        water: garmentWater,
        freshWater: garmentFresh,
        rainWater: 0,
        recycledWater: garmentRecycled,
        elecPct: garmentPct,
        allocatedKwh: garmentKwh,
        details: isGarmentsOn ? `${garmentPct.toFixed(1)}% Energy (${garmentKwh.toFixed(0)} kWh), ${(s.garmentChems || []).length} wash chemical(s)` : 'Switched OFF (Excluded)'
    });

    // --- 7. Wastewater Treatment (ETP) ---
    const isEtpOn = s.includeEtp !== false && s.chkETP !== false;
    let etpCarbon = 0, etpPct = 0, etpKwh = 0;
    let etpChemC = 0, etpSludgeC = 0;

    if (isEtpOn) {
        const em = calcFromPct(s.etpElecPct);
        etpPct = em.pct;
        etpKwh = em.kwh;

        (s.etpChems || []).forEach(c => {
            etpChemC += parseNumField(c.qty, 0) * parseNumField(c.ef, 0);
        });

        const sludgeKg = parseNumField(s.etpSludgeKg, 0);
        const sludgeEF = parseNumField(s.etpSludgeEF, 0);
        etpSludgeC = sludgeKg * sludgeEF;

        etpCarbon = em.carbon + etpChemC + etpSludgeC;
    }

    stages.push({
        name: isEtpOn ? 'Wastewater Treatment (ETP / ZLD)' : 'Wastewater Treatment (Switched OFF)',
        stageKey: 'etp',
        carbon: etpCarbon,
        water: 0,
        freshWater: 0,
        rainWater: 0,
        recycledWater: 0,
        elecPct: etpPct,
        allocatedKwh: etpKwh,
        details: isEtpOn ? `${etpPct.toFixed(1)}% Energy (${etpKwh.toFixed(0)} kWh), ${(s.etpChems || []).length} chemical(s), sludge` : 'Switched OFF (Excluded)'
    });

    // --- 8. Packaging Materials & Operations ---
    const isPackOn = s.includePackaging !== false;
    let packCarbon = 0, packPct = 0, packKwh = 0;
    let packPlasticKg = 0, packPlasticEF = 0, packCardboardKg = 0, packCardboardEF = 0;
    let packPaperTagsKg = 0, packPaperTagsEF = 0, packHangersKg = 0, packHangersEF = 0;

    if (isPackOn) {
        packPlasticKg = parseNumField(s.packPlasticKg, 0);
        packPlasticEF = parseNumField(s.packPlasticEF, 0);
        packCardboardKg = parseNumField(s.packCardboardKg, 0);
        packCardboardEF = parseNumField(s.packCardboardEF, 0);
        packPaperTagsKg = parseNumField(s.packPaperTagsKg, 0);
        packPaperTagsEF = parseNumField(s.packPaperTagsEF, 1.10);
        packHangersKg = parseNumField(s.packHangersKg, 0);
        packHangersEF = parseNumField(s.packHangersEF, 2.20);

        const em = calcFromPct(s.packElecPct);
        packPct = em.pct;
        packKwh = em.kwh;

        packCarbon = (packPlasticKg * packPlasticEF) +
                     (packCardboardKg * packCardboardEF) +
                     (packPaperTagsKg * packPaperTagsEF) +
                     (packHangersKg * packHangersEF) +
                     em.carbon;
    }

    stages.push({
        name: isPackOn ? 'Packaging Materials & Box Packing' : 'Packaging (Switched OFF)',
        stageKey: 'packaging',
        carbon: packCarbon,
        water: 0,
        freshWater: 0,
        rainWater: 0,
        recycledWater: 0,
        elecPct: packPct,
        allocatedKwh: packKwh,
        details: isPackOn ? `${packPct.toFixed(1)}% Energy (${packKwh.toFixed(0)} kWh), ${packPlasticKg}kg Plastic, ${packCardboardKg}kg Cartons` : 'Switched OFF (Excluded)'
    });

    // ============ TOTALS & AGGREGATIONS ============
    let totalCarbon = 0, totalWater = 0, totalFreshWater = 0, totalRainWater = 0, totalRecycledWater = 0;
    let totalAllocatedPct = 0, totalAllocatedKwh = 0;

    stages.forEach(st => {
        totalCarbon += st.carbon;
        totalWater += st.water;
        totalFreshWater += st.freshWater;
        totalRainWater += st.rainWater;
        totalRecycledWater += st.recycledWater;
        totalAllocatedPct += (st.elecPct || 0);
        totalAllocatedKwh += (st.allocatedKwh || 0);
    });

    const carbonSavedRenew = renewableKwh * Math.max(0, (gridEF - renewableEF));
    const totalSavedWater = totalRainWater + totalRecycledWater;
    const etpRecovered = (s.includeEtp !== false && s.chkETP !== false) ? parseNumField(s.etpWaterRecovered, 0) : 0;

    // Net Carbon Footprint (Total Gross Footprint - Carbon Avoided through Renewables)
    const netCarbon = Math.max(0, totalCarbon - carbonSavedRenew);
    const netCarbonPerKg = prodWeight > 0 ? (netCarbon / prodWeight) : 0;

    // Production Stage Energy Source Breakdown
    const energySources = [
        { name: 'National Grid Electricity', kwh: gridElectricity, pct: gridPct, carbon: gridEmissions, ef: gridEF },
        { name: 'Natural Gas Electricity / Captive Power', kwh: natGasKwh, pct: natGasPct, carbon: natGasEmissions, ef: natGasEF },
        { name: 'Other Fuel Electricity (Diesel / Biomass / Coal)', kwh: otherFuelKwh, pct: otherFuelPct, carbon: otherFuelEmissions, ef: otherFuelEF },
        { name: 'On-site Renewable Electricity (Solar / Wind)', kwh: renewableKwh, pct: renewablePct, carbon: renewableEmissions, ef: renewableEF }
    ];

    // Water Sources Breakdown
    const waterSources = [
        { name: 'Freshwater (Municipal / Borewell)', vol: totalFreshWater },
        { name: 'Harvested Rainwater', vol: totalRainWater },
        { name: 'Process Recycled Water', vol: totalRecycledWater },
        { name: 'ETP Recovered Water Reused', vol: etpRecovered }
    ];

    const results = {
        calcDate: new Date().toISOString(),
        prodWeight: prodWeight,
        fabricType: s.fabricType || 'cotton',
        weaveType: s.weaveType || 'weaving',
        totalCarbon: totalCarbon,
        totalWater: totalWater,
        carbonPerKg: prodWeight > 0 ? (totalCarbon / prodWeight) : 0,
        waterPerKg: prodWeight > 0 ? (totalWater / prodWeight) : 0,
        netCarbon: netCarbon,
        netCarbonPerKg: netCarbonPerKg,
        totalFreshWater: totalFreshWater,
        totalRainWater: totalRainWater,
        totalRecycledWater: totalRecycledWater,
        totalSavedWater: totalSavedWater,
        carbonSavedRenew: carbonSavedRenew,
        boilerFuelType: boilerFuelType,
        boilerEF: boilerEF,
        stages: stages,
        energySources: energySources,
        waterSources: waterSources,
        totalProdElectricity: totalProdElectricity,
        totalProdEF: totalProdEmissions,
        totalProdEmissions: totalProdEmissions,
        stageAllocatedEF: stageAllocatedEF,
        totalAllocatedPct: totalAllocatedPct,
        totalAllocatedKwh: totalAllocatedKwh,
        gridEF: gridEF,
        natGasEF: natGasEF,
        gasEF: natGasEF,
        renewEF: renewableEF,
        otherFuelEF: otherFuelEF
    };

    try {
        localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(results));
    } catch (e) {
        console.error('Error caching calculation results', e);
    }

    return results;
}

/**
 * Get cached results
 */
function getLastCalculationResults() {
    try {
        const stored = localStorage.getItem(RESULTS_STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    } catch (e) {
        return null;
    }
}
