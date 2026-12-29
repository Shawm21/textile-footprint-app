// ==========================================================================
// STATE MANAGEMENT & DYNAMIC ROW CONTROLLERS
// Manages cross-page persistence in localStorage and chemical row UI
// ==========================================================================

const STATE_STORAGE_KEY = 'textile_footprint_project_state';

// Default initial state
function getDefaultState() {
    return {
        // Master Segment On/Off Switches (Toggle any stage)
        includeSpinning: true,
        includeFabrication: true,
        includeWetProcessing: true,
        includePrinting: true,
        includeGarments: true,
        includeEtp: true,
        includePackaging: true,

        // 1. Production Overview (Raw material segment removed)
        fabricType: 'cotton',
        productionWeight: 1000,
        cottonRatio: 60,
        polyRatio: 40,

        // 2. Factory Electricity & Energy Sources (Master Baseline for All Stages)
        // Defaults: 15,000 kWh total -> 80% Grid, 10% Natural Gas, 5% Other Fuel, 5% Renewable
        gridElectricity: 12000,
        gridEF: 0.85,
        natGasKwh: 1500,
        natGasEF: 0.184,
        otherFuelKwh: 750,
        otherFuelEF: 0.32,
        renewableKwh: 750,
        renewableEF: 0.0,
        facilityWaterL: 150000,

        // 2b. Boiler & Process Steam Generation System
        boilerFuelType: 'natural_gas', // 'natural_gas' | 'electricity' | 'other_fuel'
        boilerEF: 0.184,               // kg CO2e/kWh (natural_gas: 0.184, electricity: gridEF, other_fuel: 0.32)
        boilerEfficiency: 85,          // %
        boilerCapacityTph: 5.0,        // Tons steam/hr
        boilerRatedPressureBar: 10,    // Bar

        // 3. Spinning (Percentage of Production Total Electricity/Energy)
        spinElecPct: 18,
        spinWater: 500,
        spinWastePercent: 5.0,

        // 3b. Yarn Dyeing (Optional stage below spinning)
        chkYarnDyeing: false,
        yarnDyeMethod: 'package',
        yarnDyeClass: 'reactive',
        yarnDyeLiquorRatio: 8.0,
        yarnDyeNumWashes: 3,
        yarnDyeElecPct: 8,
        yarnDyeWaterFresh: 25000,
        yarnDyeWaterRecycled: 0,
        yarnDyeChems: [
            { id: 'ydchem_1', key: 'salt_glauber', customName: '', qty: 150, ef: 0.25 },
            { id: 'ydchem_2', key: 'reactive_dye_yarn', customName: '', qty: 25, ef: 3.70 }
        ],

        // 4. Fabric Formation (Weaving / Knitting)
        weaveType: 'weaving', // 'weaving' or 'knitting'
        weaveElecPct: 16,
        weaveWater: 200,
        weaveChems: [
            { id: 'wchem_1', key: 'starch', customName: '', qty: 50, ef: 1.20 }
        ],

        // 5. Pre-treatment (Utilities unified with Dyeing; not counted twice)
        preChems: [
            { id: 'pchem_1', key: 'naoh', customName: '', qty: 30, ef: 1.20 },
            { id: 'pchem_2', key: 'h2o2', customName: '', qty: 25, ef: 0.80 }
        ],
        chkDesizing: true,
        chkScouring: true,
        chkBleaching: true,
        chkMercerizing: false,

        // 6. Dyeing & Wet Preparation Utilities (Single combined energy % & water for Pre-treatment + Dyeing)
        dyeMethod: 'exhaust',
        dyeClass: 'reactive',
        dyeElecPct: 25,
        dyeWaterFresh: 80000,
        dyeWaterRain: 0,
        dyeWaterRecycled: 0,
        dyeLiquorRatio: 8.0,
        dyeNumWashes: 4,
        dyeChems: [
            { id: 'dchem_1', key: 'reactive_dye', customName: '', qty: 40, ef: 3.70 },
            { id: 'dchem_2', key: 'salt', customName: '', qty: 500, ef: 0.23 },
            { id: 'dchem_3', key: 'na2co3', customName: '', qty: 60, ef: 1.05 }
        ],

        // 7. Printing (Dedicated Segment)
        chkPrinting: true,
        printType: 'all',
        printMethod: 'rotary',
        printCoveragePercent: 65,
        printElecPct: 8,
        printWaterFresh: 18000,
        printWaterRecycled: 0,
        printChems: [
            { id: 'prchem_1', key: 'pigment_paste', customName: '', qty: 30, ef: 5.00 },
            { id: 'prchem_2', key: 'binder', customName: '', qty: 20, ef: 3.20 },
            { id: 'prchem_3', key: 'thickener', customName: '', qty: 15, ef: 1.50 }
        ],

        // 8. Finishing (Chemical & Mechanical Finishing)
        finElecPct: 10,
        finWaterFresh: 20000,
        finWaterRain: 0,
        finWaterRecycled: 0,
        finChems: [
            { id: 'fchem_1', key: 'softener', customName: '', qty: 15, ef: 4.00 }
        ],
        chkStentering: true,
        chkCalendering: false,
        chkSanforizing: false,
        chkBrushing: false,

        // 9. Garments (Fabric to Clothing & Washing)
        chkGarments: true,
        garmentCutSewElecPct: 8,
        garmentCuttingLossPercent: 12.0,
        garmentWashElecPct: 6,
        garmentWashWaterFresh: 25000,
        garmentWashWaterRecycled: 0,
        garmentChems: [
            { id: 'gchem_1', key: 'cellulase', customName: '', qty: 15, ef: 2.60 },
            { id: 'gchem_2', key: 'garment_softener', customName: '', qty: 20, ef: 3.80 }
        ],

        // 10. Wastewater Treatment (ETP)
        chkETP: true,
        etpElecPct: 6,
        etpSludgeKg: 100,
        etpSludgeEF: 0.50,
        etpWaterRecovered: 0,
        etpChems: [
            { id: 'echem_1', key: 'pac', customName: '', qty: 45, ef: 0.85 },
            { id: 'echem_2', key: 'poly_flocculant', customName: '', qty: 5, ef: 2.90 }
        ],

        // 11. Packaging Materials & Operations
        packPlasticKg: 20,
        packPlasticEF: 3.10,
        packCardboardKg: 30,
        packCardboardEF: 0.94,
        packPaperTagsKg: 5,
        packPaperTagsEF: 1.10,
        packHangersKg: 8,
        packHangersEF: 2.20,
        packElecPct: 3
    };
}

/**
 * Helper to parse numeric state field safely with default fallback
 */
function parseNumField(val, fallback = 0) {
    if (val === undefined || val === null || val === '') return fallback;
    const num = parseFloat(val);
    return Number.isFinite(num) ? num : fallback;
}

/**
 * Compute Production Stage Master Electricity & Emissions Baseline
 * Combines National Grid + Natural Gas + Other Fuel + Renewable Energy
 */
function getProductionEnergyBaseline(customState = null) {
    const s = customState || getProjectState();

    const gridElectricity = parseNumField(s.gridElectricity, 0);
    const gridEF = parseNumField(s.gridEF, 0.85);

    const natGasKwh = parseNumField(s.natGasKwh, 0);
    const natGasEF = parseNumField(s.natGasEF !== undefined ? s.natGasEF : s.boilerEF, 0.184);

    const otherFuelKwh = parseNumField(s.otherFuelKwh, 0);
    const otherFuelEF = parseNumField(s.otherFuelEF, 0.32);

    const renewableKwh = parseNumField(s.renewableKwh, 0);
    const renewableEF = parseNumField(s.renewableEF, 0.0);

    const gridEmissions = gridElectricity * gridEF;
    const natGasEmissions = natGasKwh * natGasEF;
    const otherFuelEmissions = otherFuelKwh * otherFuelEF;
    const renewableEmissions = renewableKwh * renewableEF;

    const totalProdElectricity = gridElectricity + natGasKwh + otherFuelKwh + renewableKwh;
    const totalProdEmissions = gridEmissions + natGasEmissions + otherFuelEmissions + renewableEmissions;
    const stageAllocatedEF = totalProdElectricity > 0 ? (totalProdEmissions / totalProdElectricity) : gridEF;

    const gridPct = totalProdElectricity > 0 ? (gridElectricity / totalProdElectricity) * 100 : 0;
    const natGasPct = totalProdElectricity > 0 ? (natGasKwh / totalProdElectricity) * 100 : 0;
    const otherFuelPct = totalProdElectricity > 0 ? (otherFuelKwh / totalProdElectricity) * 100 : 0;
    const renewablePct = totalProdElectricity > 0 ? (renewableKwh / totalProdElectricity) * 100 : 0;

    return {
        gridElectricity,
        gridEF,
        gridEmissions,
        gridPct,
        natGasKwh,
        natGasEF,
        natGasEmissions,
        natGasPct,
        otherFuelKwh,
        otherFuelEF,
        otherFuelEmissions,
        otherFuelPct,
        renewableKwh,
        renewableEF,
        renewableEmissions,
        renewablePct,
        totalProdElectricity,
        totalProdEmissions,
        stageAllocatedEF
    };
}

/**
 * Full breakdown showing where every percentage of initial electricity is used
 */
function getElectricityAllocationBreakdown(customState = null) {
    const s = customState || getProjectState();
    const baseline = getProductionEnergyBaseline(s);
    const isSpinOn = s.includeSpinning !== false;
    const isFabOn = s.includeFabrication !== false;
    const isWetOn = s.includeWetProcessing !== false;
    const isPrintOn = s.includePrinting !== false && s.chkPrinting !== false;
    const isGarmentOn = s.includeGarments !== false && s.chkGarments !== false;
    const isEtpOn = s.includeEtp !== false && s.chkETP !== false;
    const isPackOn = s.includePackaging !== false;

    const defs = [
        { key: 'spinning', label: 'Spinning', href: 'spinning.html', active: isSpinOn, rawPct: parseNumField(s.spinElecPct, 0), color: '#0891b2' },
        { key: 'yarn_dyeing', label: 'Yarn Dyeing', href: 'spinning.html', active: isSpinOn && !!s.chkYarnDyeing, rawPct: parseNumField(s.yarnDyeElecPct, 0), color: '#0e7490' },
        { key: 'fabrication', label: 'Fabrication', href: 'fabrication.html', active: isFabOn, rawPct: parseNumField(s.weaveElecPct, 0), color: '#0284c7' },
        { key: 'pretreatment_dyeing', label: 'Pre-treat & Dyeing', href: 'wet-processing.html', active: isWetOn, rawPct: parseNumField(s.dyeElecPct, 0), color: '#059669' },
        { key: 'finishing', label: 'Finishing', href: 'wet-processing.html', active: isWetOn, rawPct: parseNumField(s.finElecPct, 0), color: '#10b981' },
        { key: 'printing', label: 'Printing', href: 'printing.html', active: isPrintOn, rawPct: parseNumField(s.printElecPct, 0), color: '#7c3aed' },
        { key: 'garment_cut_sew', label: 'Garments (Cut & Sew)', href: 'garments.html', active: isGarmentOn, rawPct: parseNumField(s.garmentCutSewElecPct, 0), color: '#d97706' },
        { key: 'garment_wash', label: 'Garments (Washing)', href: 'garments.html', active: isGarmentOn, rawPct: parseNumField(s.garmentWashElecPct, 0), color: '#f59e0b' },
        { key: 'etp', label: 'ETP', href: 'etp.html', active: isEtpOn, rawPct: parseNumField(s.etpElecPct, 0), color: '#0d9488' },
        { key: 'packaging', label: 'Packaging', href: 'packaging.html', active: isPackOn, rawPct: parseNumField(s.packElecPct, 0), color: '#e11d48' }
    ];

    let totalAllocatedPct = 0;
    const stages = defs.map(d => {
        const pct = d.active ? Math.max(0, d.rawPct) : 0;
        const ratio = pct / 100;
        totalAllocatedPct += pct;
        return {
            key: d.key,
            label: d.label,
            href: d.href,
            active: d.active,
            pct,
            kwh: baseline.totalProdElectricity * ratio,
            carbon: baseline.totalProdEmissions * ratio,
            color: d.color,
            gridPctOfTotal: baseline.gridPct * ratio,
            natGasPctOfTotal: baseline.natGasPct * ratio,
            otherPctOfTotal: baseline.otherFuelPct * ratio,
            renewPctOfTotal: baseline.renewablePct * ratio,
            gridKwh: baseline.gridElectricity * ratio,
            natGasKwh: baseline.natGasKwh * ratio,
            otherKwh: baseline.otherFuelKwh * ratio,
            renewKwh: baseline.renewableKwh * ratio
        };
    });

    const remainingPct = 100 - totalAllocatedPct;
    return {
        baseline,
        stages,
        totalAllocatedPct,
        remainingPct
    };
}

/**
 * Render source-mix stacked horizontal bar HTML
 */
function buildSourceMixBarHtml(baseline) {
    const sources = [
        { label: 'National Grid', pct: baseline.gridPct, kwh: baseline.gridElectricity, em: baseline.gridEmissions, color: '#0284c7' },
        { label: 'Natural Gas', pct: baseline.natGasPct, kwh: baseline.natGasKwh, em: baseline.natGasEmissions, color: '#f59e0b' },
        { label: 'Other Fuel', pct: baseline.otherFuelPct, kwh: baseline.otherFuelKwh, em: baseline.otherFuelEmissions, color: '#e11d48' },
        { label: 'Renewable', pct: baseline.renewablePct, kwh: baseline.renewableKwh, em: baseline.renewableEmissions, color: '#10b981' }
    ];
    const segs = sources.filter(src => src.pct > 0).map(src =>
        `<div class="pct-seg" style="width:${src.pct.toFixed(2)}%;background:${src.color};" title="${src.label}: ${src.pct.toFixed(1)}% (${src.kwh.toLocaleString('en-US', { maximumFractionDigits: 0 })} kWh | ${src.em.toLocaleString('en-US', { maximumFractionDigits: 1 })} kg CO₂e)"></div>`
    ).join('');
    const pills = sources.map(src =>
        `<span class="source-mix-pill"><span class="machine-swatch" style="background:${src.color};"></span><strong>${src.label}:</strong> ${src.pct.toFixed(1)}% <span style="color:#64748b;">(${src.kwh.toLocaleString('en-US', { maximumFractionDigits: 0 })} kWh)</span></span>`
    ).join('');
    return `
        <div class="pct-stacked-bar">${segs || '<div class="pct-seg" style="width:100%;background:#e2e8f0;"></div>'}</div>
        <div class="source-mix-row">${pills}</div>
    `;
}

/**
 * Compute total allocated electricity percentage across all active stages
 */
function getTotalAllocatedElectricityPct(customState = null) {
    return getElectricityAllocationBreakdown(customState).totalAllocatedPct;
}

/**
 * Compute kWh, kg CO2e, and per-source breakdown for a given percentage share of Production total
 */
function getStageEnergyFromPct(pct, baseline = null) {
    const b = baseline || getProductionEnergyBaseline();
    const p = Math.max(0, parseNumField(pct, 0));
    const ratio = p / 100;
    return {
        pct: p,
        kwh: b.totalProdElectricity * ratio,
        carbon: b.totalProdEmissions * ratio,
        gridPctOfTotal: b.gridPct * ratio,
        natGasPctOfTotal: b.natGasPct * ratio,
        otherPctOfTotal: b.otherFuelPct * ratio,
        renewPctOfTotal: b.renewablePct * ratio,
        gridKwh: b.gridElectricity * ratio,
        natGasKwh: b.natGasKwh * ratio,
        otherKwh: b.otherFuelKwh * ratio,
        renewKwh: b.renewableKwh * ratio
    };
}

/**
 * Render live energy allocation preview box on stage pages (including exact source share breakdown)
 */
function updateStageEnergyPreview(pctInputId, previewElId) {
    const el = document.getElementById(previewElId);
    const input = document.getElementById(pctInputId);
    if (!el || !input) return;

    const state = getProjectState();
    const baseline = getProductionEnergyBaseline(state);
    const pct = parseNumField(input.value, 0);
    const m = getStageEnergyFromPct(pct, baseline);

    const fmtK = v => v.toLocaleString('en-US', { maximumFractionDigits: 0 });
    const fmtE = v => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const parts = [];
    if (baseline.gridPct > 0) parts.push(`National Grid: <strong>${m.gridPctOfTotal.toFixed(1)}%</strong> (${fmtK(m.gridKwh)} kWh)`);
    if (baseline.natGasPct > 0) parts.push(`Natural Gas: <strong>${m.natGasPctOfTotal.toFixed(1)}%</strong> (${fmtK(m.natGasKwh)} kWh)`);
    if (baseline.otherFuelPct > 0) parts.push(`Other Fuel: <strong>${m.otherPctOfTotal.toFixed(1)}%</strong> (${fmtK(m.otherKwh)} kWh)`);
    if (baseline.renewablePct > 0) parts.push(`Renewable: <strong>${m.renewPctOfTotal.toFixed(1)}%</strong> (${fmtK(m.renewKwh)} kWh)`);

    el.innerHTML = `
        <div><strong>${m.pct.toFixed(1)}%</strong> of ${fmtK(baseline.totalProdElectricity)} kWh = <strong>${fmtK(m.kwh)} kWh</strong> &bull; <strong>${fmtE(m.carbon)} kg CO₂e</strong></div>
        ${parts.length ? `<div class="alloc-source-split">Share of initial electricity mix: ${parts.join(' &middot; ')}</div>` : ''}
    `;
}

/**
 * Render page-level Production Allocation Status Banner showing Source Mix + Where Every % Is Used
 */
function updateAllocationStatusBanner(bannerId, highlightKeys = []) {
    const el = document.getElementById(bannerId);
    if (!el) return;

    const state = getProjectState();
    const data = getElectricityAllocationBreakdown(state);
    const { baseline, stages, totalAllocatedPct, remainingPct } = data;
    const isOver = totalAllocatedPct > 100.01;
    const isExact = Math.abs(totalAllocatedPct - 100) <= 0.01;
    const pctColor = isOver ? '#dc2626' : (isExact ? '#059669' : '#0284c7');
    const hlSet = new Set(Array.isArray(highlightKeys) ? highlightKeys : [highlightKeys]);

    // Stacked stage allocation bar (scaled against max(100, totalAllocatedPct) so over-allocation is visible)
    const barDenom = Math.max(100, totalAllocatedPct);
    const stageSegs = stages.filter(st => st.active && st.pct > 0).map(st => {
        const w = (st.pct / barDenom) * 100;
        const isHl = hlSet.has(st.key);
        return `<div class="pct-seg ${isHl ? 'pct-seg-hl' : ''}" style="width:${w.toFixed(2)}%;background:${st.color};" title="${st.label}: ${st.pct.toFixed(1)}% (${st.kwh.toLocaleString('en-US', { maximumFractionDigits: 0 })} kWh | ${st.carbon.toLocaleString('en-US', { maximumFractionDigits: 1 })} kg CO₂e)"></div>`;
    }).join('');
    const remSeg = remainingPct > 0.05
        ? `<div class="pct-seg pct-seg-rem" style="width:${((remainingPct / barDenom) * 100).toFixed(2)}%;" title="Unallocated Remaining: ${remainingPct.toFixed(1)}%"></div>`
        : '';

    const chips = stages.filter(st => st.active || hlSet.has(st.key)).map(st => {
        const isHl = hlSet.has(st.key);
        return `<a href="${st.href}" class="alloc-stage-chip ${isHl ? 'current' : ''} ${!st.active ? 'off' : ''}">
            <span class="machine-swatch" style="background:${st.active ? st.color : '#cbd5e1'};"></span>
            <span>${st.label}: <strong>${st.pct.toFixed(1)}%</strong></span>
        </a>`;
    }).join('');

    const remChip = remainingPct > 0.05
        ? `<span class="alloc-stage-chip remaining">Unallocated: <strong>${remainingPct.toFixed(1)}%</strong></span>`
        : (isOver ? `<span class="alloc-stage-chip over">Over by: <strong>${(totalAllocatedPct - 100).toFixed(1)}%</strong></span>` : '');

    el.innerHTML = `
        <div class="alloc-banner-grid">
            <div class="alloc-banner-item">
                <span class="alloc-banner-label">Initial Electricity Total</span>
                <span class="alloc-banner-val">${baseline.totalProdElectricity.toLocaleString('en-US', { maximumFractionDigits: 0 })} kWh (100%)</span>
            </div>
            <div class="alloc-banner-item">
                <span class="alloc-banner-label">Total Emissions (All Sources)</span>
                <span class="alloc-banner-val" style="color: #059669;">${baseline.totalProdEmissions.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg CO₂e</span>
            </div>
            <div class="alloc-banner-item">
                <span class="alloc-banner-label">Composite EF</span>
                <span class="alloc-banner-val" style="color: #0f766e;">${baseline.stageAllocatedEF.toFixed(3)} kg CO₂e/kWh</span>
            </div>
            <div class="alloc-banner-item">
                <span class="alloc-banner-label">Allocated Across Stages</span>
                <span class="alloc-banner-val" style="color: ${pctColor};">${totalAllocatedPct.toFixed(1)}%${isOver ? ' (Exceeds 100%)' : (remainingPct > 0.05 ? ` (${remainingPct.toFixed(1)}% left)` : ' (Complete)')}</span>
            </div>
        </div>
        <div class="alloc-sub-section">
            <div class="alloc-sub-title">Initial Electricity Sources (%)</div>
            ${buildSourceMixBarHtml(baseline)}
        </div>
        <div class="alloc-sub-section">
            <div class="alloc-sub-title">Where Every % of Initial Electricity Is Used ${hlSet.size ? '(Current stage highlighted)' : ''}</div>
            <div class="pct-stacked-bar">${stageSegs}${remSeg}</div>
            <div class="alloc-chips-row">${chips}${remChip}</div>
        </div>
    `;
}

/**
 * Render complete "Where Every % of Initial Electricity Is Used" table & visual map
 */
function renderElectricityMapCard(containerId, customState = null) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const data = getElectricityAllocationBreakdown(customState);
    const { baseline, stages, totalAllocatedPct, remainingPct } = data;
    const isOver = totalAllocatedPct > 100.01;
    const fmtK = v => v.toLocaleString('en-US', { maximumFractionDigits: 0 });
    const fmtE = v => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const barDenom = Math.max(100, totalAllocatedPct);
    const stageSegs = stages.filter(st => st.active && st.pct > 0).map(st =>
        `<div class="pct-seg" style="width:${((st.pct / barDenom) * 100).toFixed(2)}%;background:${st.color};" title="${st.label}: ${st.pct.toFixed(1)}% (${fmtK(st.kwh)} kWh)"></div>`
    ).join('');
    const remSeg = remainingPct > 0.05
        ? `<div class="pct-seg pct-seg-rem" style="width:${((remainingPct / barDenom) * 100).toFixed(2)}%;" title="Unallocated: ${remainingPct.toFixed(1)}%"></div>`
        : '';

    const rowsHtml = stages.map(st => `
        <tr class="${st.active ? '' : 'row-muted'}">
            <td><a href="${st.href}" style="color: var(--primary-deep); font-weight: 600; text-decoration: none;"><span class="machine-swatch" style="background:${st.active ? st.color : '#cbd5e1'}; margin-right: 0.4rem;"></span>${st.label}${!st.active ? ' <small style="color:#94a3b8;">(OFF)</small>' : ''}</a></td>
            <td><span class="badge-tag ${st.active ? 'badge-blue' : ''}">${st.pct.toFixed(1)}%</span></td>
            <td>${fmtK(st.kwh)} kWh</td>
            <td>${st.gridPctOfTotal.toFixed(1)}% <small style="color:#64748b;">(${fmtK(st.gridKwh)})</small></td>
            <td>${st.natGasPctOfTotal.toFixed(1)}% <small style="color:#64748b;">(${fmtK(st.natGasKwh)})</small></td>
            <td>${st.otherPctOfTotal.toFixed(1)}% <small style="color:#64748b;">(${fmtK(st.otherKwh)})</small></td>
            <td>${st.renewPctOfTotal.toFixed(1)}% <small style="color:#64748b;">(${fmtK(st.renewKwh)})</small></td>
            <td><strong>${fmtE(st.carbon)}</strong></td>
        </tr>
    `).join('');

    const remRow = remainingPct > 0.05 ? `
        <tr style="background: #fffbeb;">
            <td><strong>Unallocated / Remaining</strong></td>
            <td><span class="badge-tag badge-amber">${remainingPct.toFixed(1)}%</span></td>
            <td>${fmtK(baseline.totalProdElectricity * remainingPct / 100)} kWh</td>
            <td>${(baseline.gridPct * remainingPct / 100).toFixed(1)}%</td>
            <td>${(baseline.natGasPct * remainingPct / 100).toFixed(1)}%</td>
            <td>${(baseline.otherFuelPct * remainingPct / 100).toFixed(1)}%</td>
            <td>${(baseline.renewablePct * remainingPct / 100).toFixed(1)}%</td>
            <td>${fmtE(baseline.totalProdEmissions * remainingPct / 100)}</td>
        </tr>
    ` : '';

    container.innerHTML = `
        <div class="alloc-sub-section" style="margin-top: 0;">
            <div class="alloc-sub-title">Initial Electricity Source Mix (100% = ${fmtK(baseline.totalProdElectricity)} kWh)</div>
            ${buildSourceMixBarHtml(baseline)}
        </div>
        <div class="alloc-sub-section">
            <div class="alloc-sub-title">Stage-by-Stage Usage of Initial Electricity (${totalAllocatedPct.toFixed(1)}% allocated${isOver ? ' &mdash; exceeds 100%!' : ''})</div>
            <div class="pct-stacked-bar">${stageSegs}${remSeg}</div>
        </div>
        <div class="machine-table-wrap" style="margin-top: 0.9rem;">
            <table class="data-table" style="margin: 0; font-size: 0.83rem;">
                <thead>
                    <tr>
                        <th>Stage</th>
                        <th>Share (%)</th>
                        <th>Energy (kWh)</th>
                        <th>Grid (% / kWh)</th>
                        <th>Nat. Gas (% / kWh)</th>
                        <th>Other (% / kWh)</th>
                        <th>Renew (% / kWh)</th>
                        <th>Emissions (kg CO₂e)</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                    ${remRow}
                </tbody>
                <tfoot>
                    <tr class="total-row">
                        <td><strong>TOTAL ALLOCATED</strong></td>
                        <td><strong style="color:${isOver ? '#dc2626' : '#059669'};">${totalAllocatedPct.toFixed(1)}%</strong></td>
                        <td><strong>${fmtK(baseline.totalProdElectricity * totalAllocatedPct / 100)} kWh</strong></td>
                        <td><strong>${(baseline.gridPct * totalAllocatedPct / 100).toFixed(1)}%</strong></td>
                        <td><strong>${(baseline.natGasPct * totalAllocatedPct / 100).toFixed(1)}%</strong></td>
                        <td><strong>${(baseline.otherFuelPct * totalAllocatedPct / 100).toFixed(1)}%</strong></td>
                        <td><strong>${(baseline.renewablePct * totalAllocatedPct / 100).toFixed(1)}%</strong></td>
                        <td><strong>${fmtE(baseline.totalProdEmissions * totalAllocatedPct / 100)}</strong></td>
                    </tr>
                </tfoot>
            </table>
        </div>
    `;
}

/**
 * Simple debounce utility
 */
function debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

/**
 * Load state from localStorage or return default state
 */
function getProjectState() {
    try {
        const stored = localStorage.getItem(STATE_STORAGE_KEY);
        if (!stored) {
            const defaults = getDefaultState();
            localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(defaults));
            return defaults;
        }
        return { ...getDefaultState(), ...JSON.parse(stored) };
    } catch (e) {
        console.error('Error reading project state', e);
        return getDefaultState();
    }
}

/**
 * Update project state in localStorage
 */
function updateProjectState(updates) {
    try {
        const current = getProjectState();
        const merged = { ...current, ...updates };
        localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(merged));
        return merged;
    } catch (e) {
        console.error('Error saving project state', e);
        return null;
    }
}

/**
 * Reset all calculator state
 */
function resetProjectState() {
    const defaults = getDefaultState();
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
}

/**
 * Toast Notification Helper
 */
function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${type === 'success' ? 'OK' : type === 'info' ? 'i' : '!'}</span>
        <span class="toast-msg">${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

/**
 * Global Controller for Sliding Button Stage On/Off Switches (No Checkbox)
 */
function handleSliderButtonClick(stateKey) {
    const state = getProjectState();
    const isCurrentlyActive = state[stateKey] !== false;
    const newActiveState = !isCurrentlyActive;

    const updates = { [stateKey]: newActiveState };
    if (stateKey === 'includeEtp') updates.chkETP = newActiveState;
    if (stateKey === 'includePrinting') updates.chkPrinting = newActiveState;
    if (stateKey === 'includeGarments') updates.chkGarments = newActiveState;

    updateProjectState(updates);

    if (typeof updateSegmentUI === 'function') {
        updateSegmentUI(newActiveState);
    }
    if (typeof refreshEnergyPreviews === 'function') {
        refreshEnergyPreviews();
    }

    const stageTitles = {
        includeSpinning: 'Spinning',
        includeFabrication: 'Fabrication',
        includeWetProcessing: 'Wet Processing',
        includePrinting: 'Printing',
        includeGarments: 'Garments',
        includeEtp: 'ETP',
        includePackaging: 'Packaging'
    };

    showToast(`${stageTitles[stateKey] || 'Stage'} is now switched ${newActiveState ? 'ON' : 'OFF'}.`, newActiveState ? 'success' : 'info');
}

/**
 * Render a dynamic chemical row
 */
function createChemRowHtml(category, chemData) {
    const chemId = chemData.id || (category + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4));
    const selectedKey = chemData.key || 'custom';
    const isCustom = selectedKey === 'custom' || chemData.isCustom || false;
    const customName = chemData.customName || (chemData.name && chemData.name !== 'Other' ? chemData.name : '');
    const qty = chemData.qty !== undefined ? chemData.qty : 0;
    const ef = chemData.ef !== undefined ? chemData.ef : 1.0;

    const options = renderChemicalOptions(category, selectedKey);

    return `
        <div class="chem-row" id="${chemId}" data-category="${category}">
            <div class="chem-select-wrap">
                <label class="compact-label">Chemical Name</label>
                <select class="chem-select" onchange="handleChemSelectChange(this, '${category}')">
                    ${options}
                </select>
                <div class="custom-name-box" style="display: ${isCustom ? 'flex' : 'none'};">
                    <input type="text" class="chem-custom-name" placeholder="Enter chemical name..." value="${customName}">
                    <button type="button" class="btn-save-chem" onclick="saveCustomChemFromRow(this, '${category}')" title="Save this chemical for future use in all dropdowns">
                        Save
                    </button>
                </div>
            </div>
            <div class="chem-input-wrap">
                <label class="compact-label">Qty (kg)</label>
                <input type="number" class="chem-qty" min="0" step="0.1" value="${qty}" oninput="syncChemRowData('${category}')">
            </div>
            <div class="chem-input-wrap">
                <label class="compact-label">EF (kg CO₂e/kg)</label>
                <input type="number" class="chem-ef" min="0" step="0.01" value="${ef}" oninput="syncChemRowData('${category}')">
            </div>
            <button type="button" class="btn-remove-chem" onclick="removeChemRow(this, '${category}')" title="Remove row">&times;</button>
        </div>
    `;
}

/**
 * Handle change in chemical dropdown
 */
function handleChemSelectChange(selectEl, category) {
    const row = selectEl.closest('.chem-row');
    const selectedOption = selectEl.options[selectEl.selectedIndex];
    const val = selectEl.value;
    const efInput = row.querySelector('.chem-ef');
    const customBox = row.querySelector('.custom-name-box');
    const customNameInput = row.querySelector('.chem-custom-name');

    if (val === 'custom') {
        customBox.style.display = 'flex';
        customNameInput.focus();
        efInput.value = 1.0;
    } else {
        customBox.style.display = 'none';
        const ef = selectedOption.getAttribute('data-ef');
        if (ef) efInput.value = ef;
    }

    syncChemRowData(category);
}

/**
 * Save custom chemical from row inline into library
 */
function saveCustomChemFromRow(btn, category) {
    const row = btn.closest('.chem-row');
    const nameInput = row.querySelector('.chem-custom-name');
    const efInput = row.querySelector('.chem-ef');
    const chemName = nameInput.value.trim();
    const ef = parseFloat(efInput.value) || 1.0;

    if (!chemName) {
        showToast('Please type a name for your custom chemical.', 'warning');
        nameInput.focus();
        return;
    }

    const saved = saveCustomChemical(category, null, chemName, ef);
    if (saved) {
        showToast(`Saved "${chemName}" (EF: ${ef}) to Chemical Library!`, 'success');

        document.querySelectorAll(`.chem-row[data-category="${category}"]`).forEach(r => {
            const select = r.querySelector('.chem-select');
            const currentVal = select.value === 'custom' ? saved.key : select.value;
            select.innerHTML = renderChemicalOptions(category, currentVal);
            if (r === row) {
                select.value = saved.key;
                r.querySelector('.custom-name-box').style.display = 'none';
            }
        });

        syncChemRowData(category);
    } else {
        showToast('Failed to save chemical to library.', 'warning');
    }
}

/**
 * Add a new chemical row to container
 */
function addChemRowToContainer(containerId, category, chemData = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const rowHtml = createChemRowHtml(category, chemData);
    container.insertAdjacentHTML('beforeend', rowHtml);
    syncChemRowData(category);
}

/**
 * Remove a chemical row
 */
function removeChemRow(btn, category) {
    const row = btn.closest('.chem-row');
    const container = row.parentElement;
    if (container.querySelectorAll('.chem-row').length > 1) {
        row.remove();
        syncChemRowData(category);
    } else {
        showToast('At least one chemical row is required.', 'info');
    }
}

/**
 * Collect all chemical rows in a category and sync to state
 */
function syncChemRowData(category) {
    const containerMap = {
        weaving: { id: 'weaveChemContainer', stateKey: 'weaveChems' },
        preChem: { id: 'preChemContainer', stateKey: 'preChems' },
        dyeChem: { id: 'dyeChemContainer', stateKey: 'dyeChems' },
        printChem: { id: 'printChemContainer', stateKey: 'printChems' },
        finChem: { id: 'finChemContainer', stateKey: 'finChems' },
        garmentChem: { id: 'garmentChemContainer', stateKey: 'garmentChems' },
        garmentPrintChem: { id: 'garmentPrintChemContainer', stateKey: 'garmentPrintChems' },
        yarnDyeChem: { id: 'yarnDyeChemContainer', stateKey: 'yarnDyeChems' },
        etpChem: { id: 'etpChemContainer', stateKey: 'etpChems' }
    };

    const target = containerMap[category];
    if (!target) return;

    const container = document.getElementById(target.id);
    if (!container) return;

    const rows = container.querySelectorAll('.chem-row');
    const chems = [];

    rows.forEach(r => {
        const select = r.querySelector('.chem-select');
        const key = select.value;
        const customName = r.querySelector('.chem-custom-name').value;
        const qty = parseFloat(r.querySelector('.chem-qty').value) || 0;
        const ef = parseFloat(r.querySelector('.chem-ef').value) || 0;
        const opt = select.options[select.selectedIndex];
        const isCustom = key === 'custom' || opt.getAttribute('data-custom') === 'true';

        chems.push({
            id: r.id,
            key: key,
            customName: customName,
            name: key === 'custom' ? (customName || 'Custom Chemical') : opt.text.split(' (')[0],
            qty: qty,
            ef: ef,
            isCustom: isCustom
        });
    });

    const updateObj = {};
    updateObj[target.stateKey] = chems;
    updateProjectState(updateObj);
}
