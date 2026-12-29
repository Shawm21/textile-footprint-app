// ==========================================================================
// DYEING MACHINERY CALCULATORS (JET DYEING & WINCH DYEING)
// Powers machines.html inside the Textile Footprint Calculator aesthetic
// ==========================================================================

'use strict';

const MACHINE_NAMES = {
    hank: '1. Hank Dyeing Machine',
    package: '2. Package Dyeing Machine',
    beam: '3. Beam Dyeing Machine',
    jet: '4. Jet Dyeing Machine',
    jig: '5. Jig Dyeing Machine',
    paddle: '6. Paddle Dyeing Machine',
    winch: '7. Winch Dyeing Machine',
    sample: '8. Sample Dyeing Machine'
};

const ECO_PALETTE = [
    '#0891b2', '#059669', '#0284c7', '#d97706', '#7c3aed',
    '#e11d48', '#10b981', '#f59e0b', '#3b82f6', '#0d9488',
    '#6366f1', '#db2777'
];

function selectMachine(key) {
    const sel = document.getElementById('machineSelect');
    if (sel) {
        sel.value = key;
        handleMachineSelectChange();
    }
}

function handleMachineSelectChange() {
    const sel = document.getElementById('machineSelect');
    const val = sel ? sel.value : '';

    const badge = document.getElementById('selectedMachineBadge');
    const emptyPrompt = document.getElementById('machineEmptyPrompt');
    const devNotice = document.getElementById('machineDevelopingNotice');
    const devName = document.getElementById('developingMachineName');
    const jetSec = document.getElementById('jetMachineSection');
    const winchSec = document.getElementById('winchMachineSection');

    if (emptyPrompt) emptyPrompt.style.display = 'none';
    if (devNotice) devNotice.style.display = 'none';
    if (jetSec) jetSec.style.display = 'none';
    if (winchSec) winchSec.style.display = 'none';

    if (!val) {
        if (badge) {
            badge.textContent = 'Select Machine';
            badge.className = 'badge-tag badge-blue';
        }
        if (emptyPrompt) emptyPrompt.style.display = 'block';
        return;
    }

    if (badge) {
        badge.textContent = MACHINE_NAMES[val] || val;
        badge.className = (val === 'jet' || val === 'winch') ? 'badge-tag badge-emerald' : 'badge-tag badge-amber';
    }

    if (val === 'jet') {
        if (jetSec) jetSec.style.display = 'block';
        jetCalculateAndRender();
    } else if (val === 'winch') {
        if (winchSec) winchSec.style.display = 'block';
        winchRender();
    } else {
        if (devName) devName.textContent = MACHINE_NAMES[val] || 'Selected Machine';
        if (devNotice) devNotice.style.display = 'block';
    }
}

// ==========================================================================
// 4. JET DYEING MACHINE CALCULATOR (DLS-8800)
// ==========================================================================
const jetChemDatabase = {
    none: { name: 'No Chemical Added', ef: 0.0, unit: '%', defaultDose: 0 },
    scour: { name: 'Scouring Agent / Detergent', ef: 1.80, unit: 'g/L', defaultDose: 1.0 },
    caustic: { name: 'Caustic Soda (NaOH 50%)', ef: 1.20, unit: 'g/L', defaultDose: 3.0 },
    peroxide: { name: 'Hydrogen Peroxide (H2O2 50%)', ef: 1.35, unit: 'g/L', defaultDose: 2.0 },
    stabilizer: { name: 'Peroxide Stabilizer', ef: 1.60, unit: 'g/L', defaultDose: 0.5 },
    sequestering: { name: 'Sequestering Agent', ef: 1.70, unit: 'g/L', defaultDose: 1.0 },
    dye: { name: 'Reactive Dye', ef: 4.50, unit: '%', defaultDose: 2.5 },
    salt: { name: 'Glauber Salt / NaCl', ef: 0.35, unit: 'g/L', defaultDose: 40.0 },
    soda: { name: 'Soda Ash (Na2CO3)', ef: 1.10, unit: 'g/L', defaultDose: 5.0 },
    leveling: { name: 'Leveling Agent', ef: 2.10, unit: 'g/L', defaultDose: 1.0 },
    soap: { name: 'Soaping Agent', ef: 1.60, unit: 'g/L', defaultDose: 1.0 },
    acid: { name: 'Acetic Acid (Neutralizer)', ef: 1.40, unit: 'g/L', defaultDose: 1.0 },
    softener: { name: 'Softener (Cationic/Silicone)', ef: 1.50, unit: '%', defaultDose: 1.5 }
};

const jetDefaultSteps = [
    { mode: 'LOAD', time: 15, temp: 40, rpm: 25, chemType: 'none', chemDose: 0, customEF: 0.0, manualLF: null },
    { mode: 'HOLD', time: 8, temp: 40, rpm: 35, chemType: 'scour', chemDose: 1.0, customEF: 1.80, manualLF: null },
    { mode: 'HEAT', time: 10, temp: 60, rpm: 35, chemType: 'none', chemDose: 0, customEF: 0.0, manualLF: null },
    { mode: 'HOLD', time: 10, temp: 60, rpm: 35, chemType: 'peroxide', chemDose: 2.0, customEF: 1.35, manualLF: null },
    { mode: 'PAUSE', time: 2, temp: 60, rpm: 0, chemType: 'soda', chemDose: 5.0, customEF: 1.10, manualLF: null },
    { mode: 'HEAT', time: 19, temp: 98, rpm: 35, chemType: 'dye', chemDose: 2.5, customEF: 4.50, manualLF: null },
    { mode: 'HOLD', time: 60, temp: 98, rpm: 35, chemType: 'salt', chemDose: 40.0, customEF: 0.35, manualLF: null },
    { mode: 'COOL', time: 9, temp: 80, rpm: 35, chemType: 'none', chemDose: 0, customEF: 0.0, manualLF: null },
    { mode: 'HOLD', time: 13, temp: 50, rpm: 30, chemType: 'soap', chemDose: 1.0, customEF: 1.60, manualLF: null },
    { mode: 'UNLOAD', time: 15, temp: 35, rpm: 25, chemType: 'none', chemDose: 0, customEF: 0.0, manualLF: null }
];

let jetSteps = JSON.parse(JSON.stringify(jetDefaultSteps));
let jetDonutInstance = null;

function jetResetToScreenProgram() {
    jetSteps = JSON.parse(JSON.stringify(jetDefaultSteps));
    document.getElementById('jetInitialTemp').value = 40;
    document.getElementById('jetTotalKWh').value = 120.0;
    document.getElementById('jetPumpKW').value = 30.0;
    document.getElementById('jetReelKW').value = 5.5;
    document.getElementById('jetMaxRPM').value = 50;
    document.getElementById('jetFabricWeight').value = 300;
    document.getElementById('jetLiquorRatio').value = 8;
    document.getElementById('jetElecEF').value = 0.75;
    document.getElementById('jetSteamEF').value = 0.25;
    jetCalculateAndRender();
}

function jetAddStageRow() {
    const lastTemp = jetSteps.length > 0 ? jetSteps[jetSteps.length - 1].temp : 40;
    jetSteps.push({
        mode: 'HOLD',
        time: 10,
        temp: lastTemp,
        rpm: 35,
        chemType: 'none',
        chemDose: 0,
        customEF: 0.0,
        manualLF: null
    });
    jetCalculateAndRender();
}

function jetRemoveStage(idx) {
    if (jetSteps.length <= 1) return;
    jetSteps.splice(idx, 1);
    jetCalculateAndRender();
}

function jetUpdateStep(idx, field, value) {
    if (field === 'time' || field === 'temp' || field === 'rpm' || field === 'chemDose' || field === 'customEF') {
        jetSteps[idx][field] = parseFloat(value) || 0;
    } else if (field === 'manualLF') {
        jetSteps[idx][field] = value === '' ? null : parseFloat(value);
    } else if (field === 'mode') {
        jetSteps[idx].mode = value;
        if (value === 'LOAD' || value === 'UNLOAD') jetSteps[idx].rpm = 25;
        else if (value === 'PAUSE') jetSteps[idx].rpm = 0;
    } else if (field === 'chemType') {
        jetSteps[idx].chemType = value;
        const meta = jetChemDatabase[value] || jetChemDatabase.none;
        jetSteps[idx].chemDose = meta.defaultDose;
        jetSteps[idx].customEF = meta.ef;
    } else {
        jetSteps[idx][field] = value;
    }
    jetCalculateAndRender();
}

function jetCalculateAndRender() {
    const totalKWhEl = document.getElementById('jetTotalKWh');
    if (!totalKWhEl) return;

    const totalKWh = parseFloat(totalKWhEl.value) || 100.0;
    const initialTemp = parseFloat(document.getElementById('jetInitialTemp').value) || 40.0;
    const pumpKW = parseFloat(document.getElementById('jetPumpKW').value) || 30.0;
    const reelKW = parseFloat(document.getElementById('jetReelKW').value) || 5.5;
    const maxRPM = parseFloat(document.getElementById('jetMaxRPM').value) || 50.0;
    const fabricKg = parseFloat(document.getElementById('jetFabricWeight').value) || 300.0;
    const liquorRatio = parseFloat(document.getElementById('jetLiquorRatio').value) || 8.0;
    const elecEF = parseFloat(document.getElementById('jetElecEF').value) || 0.75;
    const steamEF = parseFloat(document.getElementById('jetSteamEF').value) || 0.25;

    const liquorVolumeLiters = fabricKg * liquorRatio;
    const totalInstalledPower = pumpKW + reelKW + 1.0;

    let currentBathTemp = initialTemp;
    let totalTime = 0;
    const calculatedSteps = [];

    for (let i = 0; i < jetSteps.length; i++) {
        const s = jetSteps[i];
        const stepStartTemp = currentBathTemp;
        let stepEndTemp = s.temp;
        let gradient = 0;

        if (s.mode === 'HOLD' || s.mode === 'PAUSE' || s.mode === 'LOAD' || s.mode === 'UNLOAD') {
            stepEndTemp = stepStartTemp;
            s.temp = stepStartTemp;
        }

        if (s.time > 0 && (s.mode === 'HEAT' || s.mode === 'COOL')) {
            gradient = (stepEndTemp - stepStartTemp) / s.time;
        }

        currentBathTemp = stepEndTemp;
        totalTime += s.time;

        let reelPower = 0;
        if (s.mode !== 'PAUSE' && maxRPM > 0) {
            reelPower = reelKW * (Math.min(s.rpm, maxRPM) / maxRPM);
        }

        let pumpPower = 0;
        if (s.mode === 'LOAD' || s.mode === 'UNLOAD') {
            pumpPower = 0.0;
        } else if (s.mode === 'PAUSE') {
            pumpPower = pumpKW * 0.15;
        } else if (s.mode === 'HEAT' || s.mode === 'COOL') {
            const absGrad = Math.abs(gradient);
            if (absGrad >= 1.5) pumpPower = pumpKW * 0.92;
            else if (absGrad >= 0.5) pumpPower = pumpKW * 0.85;
            else pumpPower = pumpKW * 0.75;
        } else {
            const speedRatio = 0.60 + 0.35 * (Math.min(s.rpm, maxRPM) / maxRPM);
            pumpPower = pumpKW * Math.pow(speedRatio, 3);
        }

        const auxPower = s.mode === 'PAUSE' ? 0.5 : 1.0;
        const totalStepActiveKW = pumpPower + reelPower + auxPower;
        const calcLF = totalStepActiveKW / totalInstalledPower;

        const effectiveLF = s.manualLF !== null && !isNaN(s.manualLF) ? s.manualLF : calcLF;
        const weight = (totalInstalledPower * effectiveLF) * (s.time / 60.0);

        let steamKg = 0;
        if (s.mode === 'HEAT' && stepEndTemp > stepStartTemp) {
            const deltaT = stepEndTemp - stepStartTemp;
            const thermalKcal = liquorVolumeLiters * deltaT * 1.15;
            steamKg = thermalKcal / 540.0;
        }

        let chemKg = 0;
        const chemMeta = jetChemDatabase[s.chemType] || jetChemDatabase.none;
        const activeEF = s.customEF !== undefined ? s.customEF : chemMeta.ef;

        if (s.chemDose > 0 && activeEF > 0) {
            if (chemMeta.unit === 'g/L') {
                chemKg = (s.chemDose * liquorVolumeLiters) / 1000.0;
            } else if (chemMeta.unit === '%') {
                chemKg = (s.chemDose / 100.0) * fabricKg;
            }
        }
        const chemCO2 = chemKg * activeEF;

        calculatedSteps.push({
            ...s,
            stepStartTemp,
            stepEndTemp,
            gradient,
            totalStepActiveKW,
            calcLF,
            effectiveLF,
            weight,
            steamKg,
            chemKg,
            activeEF,
            chemCO2,
            chemUnit: chemMeta.unit
        });
    }

    const totalWeight = calculatedSteps.reduce((acc, cur) => acc + cur.weight, 0);
    let totalSteam = 0;
    let totalCO2 = 0;

    calculatedSteps.forEach(s => {
        s.allocatedKWh = totalWeight > 0 ? totalKWh * (s.weight / totalWeight) : 0;
        s.percentShare = totalKWh > 0 ? (s.allocatedKWh / totalKWh) * 100 : 0;

        s.elecCO2 = s.allocatedKWh * elecEF;
        s.steamCO2 = s.steamKg * steamEF;
        s.stepCO2 = s.elecCO2 + s.steamCO2 + s.chemCO2;

        totalSteam += s.steamKg;
        totalCO2 += s.stepCO2;
    });

    document.getElementById('jetKpiDuration').innerText = `${totalTime} min`;
    document.getElementById('jetKpiDurationHours').innerText = `${(totalTime / 60).toFixed(2)} hours`;
    document.getElementById('jetKpiKWh').innerText = `${totalKWh.toFixed(2)} kWh`;
    document.getElementById('jetKpiSteam').innerText = `${totalSteam.toFixed(0)} kg`;
    document.getElementById('jetKpiCO2').innerText = `${totalCO2.toFixed(1)} kg`;
    document.getElementById('jetKpiCO2PerKg').innerText = `${(totalCO2 / fabricKg).toFixed(2)} kg CO₂e / kg fabric`;

    document.getElementById('jetFootTotalTime').innerText = `${totalTime} min`;
    document.getElementById('jetFootTotalKWh').innerText = `${totalKWh.toFixed(2)} kWh`;
    document.getElementById('jetFootTotalSteam').innerText = `${totalSteam.toFixed(0)} kg`;
    document.getElementById('jetFootTotalCO2').innerText = `${totalCO2.toFixed(1)} kg`;

    const tbody = document.getElementById('jetRecipeTableBody');
    tbody.innerHTML = '';

    calculatedSteps.forEach((s, idx) => {
        const tr = document.createElement('tr');

        let gradBadge = `<span class="m-mono" style="color: #64748b;">0.00</span>`;
        if (s.gradient > 0) gradBadge = `<span class="badge-tag badge-rose m-mono">+${s.gradient.toFixed(2)}&deg;C/m</span>`;
        if (s.gradient < 0) gradBadge = `<span class="badge-tag badge-blue m-mono">${s.gradient.toFixed(2)}&deg;C/m</span>`;

        const isRamp = s.mode === 'HEAT' || s.mode === 'COOL';
        const chemOptionsHtml = Object.keys(jetChemDatabase).map(k =>
            `<option value="${k}" ${s.chemType === k ? 'selected' : ''}>${jetChemDatabase[k].name}</option>`
        ).join('');

        tr.innerHTML = `
            <td><span class="m-stage-pill">Stage ${idx + 1}</span></td>
            <td>
                <select onchange="jetUpdateStep(${idx}, 'mode', this.value)" class="m-select">
                    <option value="LOAD" ${s.mode === 'LOAD' ? 'selected' : ''}>LOAD</option>
                    <option value="HOLD" ${s.mode === 'HOLD' ? 'selected' : ''}>KEEP (HOLD)</option>
                    <option value="HEAT" ${s.mode === 'HEAT' ? 'selected' : ''}>HEAT (RAMP)</option>
                    <option value="COOL" ${s.mode === 'COOL' ? 'selected' : ''}>COOL (RAMP)</option>
                    <option value="PAUSE" ${s.mode === 'PAUSE' ? 'selected' : ''}>KEEP.AL</option>
                    <option value="UNLOAD" ${s.mode === 'UNLOAD' ? 'selected' : ''}>UNLOAD</option>
                </select>
            </td>
            <td><input type="number" value="${s.time}" min="1" step="1" onchange="jetUpdateStep(${idx}, 'time', this.value)" class="m-input m-mono" style="width: 58px;"></td>
            <td><input type="number" value="${s.temp}" step="1" ${!isRamp ? 'disabled' : ''} onchange="jetUpdateStep(${idx}, 'temp', this.value)" class="m-input m-mono" style="width: 58px;"></td>
            <td style="white-space: nowrap;">${gradBadge}</td>
            <td><input type="number" value="${s.rpm}" min="0" max="${maxRPM}" step="1" onchange="jetUpdateStep(${idx}, 'rpm', this.value)" class="m-input m-mono" style="width: 54px;"></td>
            <td><input type="number" value="${s.manualLF !== null ? s.manualLF : s.calcLF.toFixed(3)}" step="0.01" min="0" max="1" placeholder="${s.calcLF.toFixed(3)}" title="Editable Load Factor (0.0 to 1.0)" onchange="jetUpdateStep(${idx}, 'manualLF', this.value)" class="m-input m-mono" style="width: 68px; ${s.manualLF !== null ? 'background: #fef3c7; color: #92400e; font-weight: 700;' : ''}"></td>
            <td>
                <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
                    <select onchange="jetUpdateStep(${idx}, 'chemType', this.value)" class="m-select" style="min-width: 170px; flex: 1;">
                        ${chemOptionsHtml}
                    </select>
                    ${s.chemType !== 'none' ? `
                        <div style="display: inline-flex; align-items: center; gap: 0.28rem; background: #f0fdfa; border: 1px solid #99f6e4; padding: 0.2rem 0.4rem; border-radius: 5px; font-size: 0.76rem;">
                            <span style="color: #0f766e; font-weight: 600;">Dose:</span>
                            <input type="number" value="${s.chemDose}" step="0.1" onchange="jetUpdateStep(${idx}, 'chemDose', this.value)" class="m-input m-mono" style="width: 50px; padding: 0.18rem 0.28rem;">
                            <span style="color: #64748b;">${s.chemUnit}</span>
                            <span style="color: #cbd5e1;">|</span>
                            <span style="color: #0f766e; font-weight: 600;">EF:</span>
                            <input type="number" value="${s.activeEF}" step="0.05" onchange="jetUpdateStep(${idx}, 'customEF', this.value)" class="m-input m-mono" style="width: 54px; padding: 0.18rem 0.28rem; color: #059669; font-weight: 700;">
                        </div>
                    ` : ''}
                </div>
            </td>
            <td class="m-mono" style="text-align: right; font-weight: 700; color: #059669;">${s.allocatedKWh.toFixed(2)}</td>
            <td class="m-mono" style="text-align: right; color: #d97706;">${s.steamKg.toFixed(0)}</td>
            <td class="m-mono" style="text-align: right; font-weight: 700; color: #be123c;">${s.stepCO2.toFixed(1)}</td>
            <td style="text-align: center;"><button type="button" class="btn-m-danger" onclick="jetRemoveStage(${idx})" title="Remove stage">&times;</button></td>
        `;
        tbody.appendChild(tr);
    });

    jetRenderVisuals(calculatedSteps);
}

function jetRenderVisuals(calculatedSteps) {
    const timelineBar = document.getElementById('jetTimelineBar');
    const legendContainer = document.getElementById('jetLegendContainer');
    if (timelineBar) timelineBar.innerHTML = '';
    if (legendContainer) legendContainer.innerHTML = '';

    calculatedSteps.forEach((s, idx) => {
        const color = ECO_PALETTE[idx % ECO_PALETTE.length];
        if (timelineBar) {
            const seg = document.createElement('div');
            seg.style.width = `${Math.max(s.percentShare, 1)}%`;
            seg.style.backgroundColor = color;
            seg.title = `Stage ${idx + 1} (${s.mode}): ${s.allocatedKWh.toFixed(2)} kWh (${s.percentShare.toFixed(1)}%)`;
            timelineBar.appendChild(seg);
        }
        if (legendContainer && idx < 10) {
            const leg = document.createElement('div');
            leg.className = 'machine-legend-item';
            leg.innerHTML = `<span class="machine-swatch" style="background:${color};"></span><span><strong>S${idx + 1}:</strong> ${s.percentShare.toFixed(1)}%</span>`;
            legendContainer.appendChild(leg);
        }
    });

    const canvas = document.getElementById('jetEnergyDonutChart');
    if (!canvas || typeof Chart === 'undefined') return;

    const labels = calculatedSteps.map((s, idx) => `Stage ${idx + 1}`);
    const data = calculatedSteps.map(s => s.allocatedKWh.toFixed(2));
    const bgColors = calculatedSteps.map((_, i) => ECO_PALETTE[i % ECO_PALETTE.length]);

    if (jetDonutInstance) {
        jetDonutInstance.destroy();
    }

    jetDonutInstance = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: bgColors,
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return ` ${context.label}: ${context.raw} kWh`;
                        }
                    }
                }
            },
            cutout: '70%'
        }
    });
}

function jetExportCSV() {
    const headers = ['Stage #', 'Mode', 'Time (min)', 'Stage Temp (C)', 'Gradient (C/min)', 'Reel Speed (RPM)', 'Load Factor', 'Chemical Type', 'Chemical Dose', 'Chemical EF (kg CO2e/kg)', 'Electricity (kWh)', 'Steam (kg)', 'Carbon Footprint (kg CO2e)'];
    const rows = [];
    document.querySelectorAll('#jetRecipeTableBody tr').forEach((tr, idx) => {
        const tds = tr.querySelectorAll('td');
        const mode = tr.querySelector('select').value;
        const inputs = tr.querySelectorAll('input[type="number"]');
        const time = inputs[0] ? inputs[0].value : 0;
        const temp = inputs[1] ? inputs[1].value : 0;
        const rpm = inputs[2] ? inputs[2].value : 0;
        const lf = inputs[3] ? inputs[3].value : 0;
        const chemSelect = tr.querySelectorAll('select')[1];
        const chemType = chemSelect ? chemSelect.value : 'none';
        const chemDose = inputs[4] ? inputs[4].value : 0;
        const customEF = inputs[5] ? inputs[5].value : 0;
        const kwh = tds[8] ? tds[8].innerText : 0;
        const steam = tds[9] ? tds[9].innerText : 0;
        const co2 = tds[10] ? tds[10].innerText : 0;
        rows.push([`Stage ${idx + 1}`, mode, time, temp, '', rpm, lf, chemType, chemDose, customEF, kwh, steam, co2]);
    });

    const csv = 'data:text/csv;charset=utf-8,' + headers.join(',') + '\n' + rows.map(e => e.join(',')).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', 'dyeing_stages_electricity_and_carbon.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ==========================================================================
// 7. WINCH EXHAUST DYEING CALCULATOR
// ==========================================================================
const winchChemicals = {
    none: { name: 'No chemical added', unit: '%', dose: 0, ef: 0 },
    scour: { name: 'Scouring agent / detergent', unit: 'g/L', dose: 1, ef: 1.8 },
    caustic: { name: 'Caustic soda (NaOH 50%)', unit: 'g/L', dose: 3, ef: 1.2 },
    peroxide: { name: 'Hydrogen peroxide (H2O2 50%)', unit: 'g/L', dose: 2, ef: 1.35 },
    stabilizer: { name: 'Peroxide stabilizer', unit: 'g/L', dose: 0.5, ef: 1.6 },
    sequestering: { name: 'Sequestering agent', unit: 'g/L', dose: 1, ef: 1.7 },
    dye: { name: 'Reactive dye', unit: '%', dose: 2.5, ef: 4.5 },
    salt: { name: 'Glauber salt / NaCl', unit: 'g/L', dose: 40, ef: 0.35 },
    soda: { name: 'Soda ash (Na2CO3)', unit: 'g/L', dose: 5, ef: 1.1 },
    leveling: { name: 'Leveling agent', unit: 'g/L', dose: 1, ef: 2.1 },
    soap: { name: 'Soaping agent', unit: 'g/L', dose: 1, ef: 1.6 },
    acid: { name: 'Acetic acid (neutralizer)', unit: 'g/L', dose: 1, ef: 1.4 },
    softener: { name: 'Softener (cationic/silicone)', unit: '%', dose: 1.5, ef: 1.5 }
};

const winchInitialInputs = {
    totalKWh: 45,
    initialTemp: 40,
    motorKW: 7.5,
    ratedRPM: 60,
    efficiency: 0.9,
    pumpKW: 2.2,
    auxKW: 0.5,
    fabricKg: 250,
    liquorRatio: 15,
    elecEF: 0.75,
    steamEF: 0.25,
    steamHeat: 540,
    lossMultiplier: 1.18
};

const winchInitialSteps = [
    { mode: 'LOAD', time: 15, temp: 40, rpm: 30, torque: 0.5, pump: 0, aux: 1, chem: 'none' },
    { mode: 'HOLD', time: 8, temp: 40, rpm: 45, torque: 0.8, pump: 0.75, aux: 1, chem: 'scour' },
    { mode: 'HEAT', time: 10, temp: 60, rpm: 45, torque: 0.8, pump: 0.85, aux: 1, chem: 'none' },
    { mode: 'HOLD', time: 10, temp: 60, rpm: 45, torque: 0.8, pump: 0.75, aux: 1, chem: 'peroxide' },
    { mode: 'PAUSE', time: 2, temp: 60, rpm: 0, torque: 0, pump: 0.5, aux: 0.5, chem: 'soda' },
    { mode: 'HEAT', time: 19, temp: 98, rpm: 45, torque: 0.8, pump: 0.85, aux: 1, chem: 'dye' },
    { mode: 'HOLD', time: 60, temp: 98, rpm: 45, torque: 0.8, pump: 0.75, aux: 1, chem: 'salt' },
    { mode: 'COOL', time: 9, temp: 80, rpm: 45, torque: 0.8, pump: 0.85, aux: 1, chem: 'none' },
    { mode: 'HOLD', time: 13, temp: 80, rpm: 40, torque: 0.8, pump: 0.75, aux: 1, chem: 'soap' },
    { mode: 'UNLOAD', time: 15, temp: 80, rpm: 30, torque: 0.5, pump: 0, aux: 1, chem: 'none' }
].map(s => ({ ...s, dose: winchChemicals[s.chem].dose, chemEF: winchChemicals[s.chem].ef }));

let winchSteps = JSON.parse(JSON.stringify(winchInitialSteps));
let winchLastResult = null;
const winchIds = Object.keys(winchInitialInputs);

const wn = id => {
    const el = document.getElementById('winch_' + id);
    if (!el) return NaN;
    const raw = el.value;
    return raw.trim() === '' ? NaN : Number(raw);
};
const wfmt = (v, digits = 2) => Number.isFinite(v) ? v.toFixed(digits) : '-';
const wCellInput = (idx, field, value, min, max, disabled = false) =>
    `<input type="number" class="m-input m-mono" style="min-width: 58px;" step="any" ${min === null ? '' : `min="${min}"`} ${max === null ? '' : `max="${max}"`} data-index="${idx}" data-field="${field}" value="${Number.isFinite(value) ? value : ''}" ${disabled ? 'disabled' : ''}>`;

function winchUpdateTorqueHelper() {
    const methodEl = document.getElementById('winch_tfMethod');
    if (!methodEl) return;
    const method = methodEl.value;
    const labelA = document.getElementById('winch_tfLabelA');
    const wrapB = document.getElementById('winch_tfWrapB');
    const wrapRPM = document.getElementById('winch_tfWrapRPM');
    const valA = wn('tfInputA');
    const valB = wn('tfInputB');
    const rpm = wn('tfInputRPM');
    const out = document.getElementById('winch_tfResult');

    if (method === 'amps') {
        labelA.textContent = 'Measured VFD Amps (A)';
        wrapB.style.display = 'flex';
        wrapRPM.style.display = 'none';
        if (Number.isFinite(valA) && Number.isFinite(valB) && valB > 0) {
            const rawTf = valA / valB;
            const tf = Math.min(1, Math.max(0, rawTf));
            out.textContent = wfmt(tf, 2);
            out.className = rawTf > 1 ? 'winch-err' : 'winch-ok';
        } else {
            out.textContent = '-';
        }
    } else {
        labelA.textContent = 'Measured Power Input (kW)';
        wrapB.style.display = 'none';
        wrapRPM.style.display = 'flex';
        const motorKW = wn('motorKW');
        const ratedRPM = wn('ratedRPM');
        const eff = wn('efficiency');
        if (Number.isFinite(valA) && Number.isFinite(rpm) && rpm > 0 && motorKW > 0 && ratedRPM > 0 && eff > 0) {
            const tf = (valA * eff) / (motorKW * (rpm / ratedRPM));
            out.textContent = wfmt(tf, 2) + (tf > 1 ? ' (check)' : '');
            out.className = tf > 1 ? 'winch-warn' : 'winch-ok';
        } else {
            out.textContent = '-';
        }
    }
}

function winchCalculate() {
    const p = Object.fromEntries(winchIds.map(id => [id, wn(id)]));
    const errors = [];
    for (const id of winchIds) {
        if (!Number.isFinite(p[id])) {
            errors.push(`Enter a valid number for ${id}.`);
        }
    }
    if (Object.values(p).some(v => !Number.isFinite(v))) return { errors };
    for (const id of ['totalKWh', 'motorKW', 'pumpKW', 'auxKW', 'liquorRatio', 'elecEF', 'steamEF']) {
        if (p[id] < 0) errors.push(`${id} cannot be negative.`);
    }
    if (p.fabricKg <= 0 || p.ratedRPM <= 0 || p.steamHeat <= 0) {
        errors.push('Fabric mass, rated reel RPM, and steam heat delivered must be greater than zero.');
    }
    if (p.efficiency <= 0 || p.efficiency > 1) {
        errors.push('Motor efficiency must be greater than 0 and no more than 1.');
    }
    if (p.lossMultiplier < 1) {
        errors.push('Heating loss multiplier must be at least 1.');
    }

    let temp = p.initialTemp;
    const volume = p.fabricKg * p.liquorRatio;

    const rows = winchSteps.map((s, i) => {
        const k = i + 1;
        for (const key of ['time', 'temp', 'rpm', 'torque', 'pump', 'aux', 'dose', 'chemEF']) {
            if (!Number.isFinite(s[key])) errors.push(`Stage ${k}: enter a valid ${key}.`);
        }
        if (s.time <= 0) errors.push(`Stage ${k}: duration must be greater than zero.`);
        if (s.rpm < 0 || s.rpm > p.ratedRPM) errors.push(`Stage ${k}: RPM must be between 0 and rated reel RPM.`);
        for (const key of ['torque', 'pump', 'aux']) {
            if (s[key] < 0 || s[key] > 1) errors.push(`Stage ${k}: ${key} factor must be between 0 and 1.`);
        }
        if (s.dose < 0 || s.chemEF < 0) errors.push(`Stage ${k}: chemical dose and EF cannot be negative.`);

        const start = temp;
        const end = ['HEAT', 'COOL'].includes(s.mode) ? s.temp : start;
        if (s.mode === 'HEAT' && end < start) errors.push(`Stage ${k}: HEAT end temp is below start temp (${start} C).`);
        if (s.mode === 'COOL' && end > start) errors.push(`Stage ${k}: COOL end temp is above start temp (${start} C).`);
        temp = end;

        const gradient = (end - start) / s.time;
        const motor = p.motorKW * s.torque * (s.rpm / p.ratedRPM) / p.efficiency;
        const pumpPower = p.pumpKW * s.pump;
        const auxPower = p.auxKW * s.aux;
        const weight = (motor + pumpPower + auxPower) * s.time / 60;
        const steam = s.mode === 'HEAT' && end > start ? volume * (end - start) * p.lossMultiplier / p.steamHeat : 0;
        const meta = winchChemicals[s.chem];
        const chemKg = s.chem === 'none' ? 0 : meta.unit === 'g/L' ? s.dose * volume / 1000 : s.dose * p.fabricKg / 100;

        return { ...s, index: k, start, end, gradient, motor, pumpPower, auxPower, weight, steam, chemKg, unit: meta.unit };
    });

    if (errors.length) return { errors };

    const weightTotal = rows.reduce((a, s) => a + s.weight, 0);
    if (weightTotal <= 0 && p.totalKWh > 0) {
        return { errors: ['Positive batch electricity cannot be allocated because all stage weights are zero.'] };
    }

    rows.forEach(s => {
        s.allocated = weightTotal > 0 ? p.totalKWh * s.weight / weightTotal : 0;
        s.share = weightTotal > 0 ? s.weight / weightTotal : 0;
        s.elecCO2 = s.allocated * p.elecEF;
        s.steamCO2 = s.steam * p.steamEF;
        s.chemCO2 = s.chemKg * s.chemEF;
        s.carbon = s.elecCO2 + s.steamCO2 + s.chemCO2;
    });

    const sum = key => rows.reduce((a, s) => a + s[key], 0);
    const carbonTotal = sum('carbon');
    rows.forEach(s => {
        s.carbonShare = carbonTotal > 0 ? s.carbon / carbonTotal : 0;
    });

    return {
        p,
        rows,
        weightTotal,
        time: sum('time'),
        allocated: sum('allocated'),
        steam: sum('steam'),
        elecCO2: sum('elecCO2'),
        steamCO2: sum('steamCO2'),
        chemCO2: sum('chemCO2'),
        carbon: carbonTotal,
        errors: []
    };
}

function winchRender() {
    const tbody = document.getElementById('winch_stages');
    if (!tbody) return;

    winchUpdateTorqueHelper();
    const result = winchCalculate();
    winchLastResult = result.errors.length ? null : result;

    tbody.innerHTML = winchSteps.map((s, i) => {
        const r = result.rows && result.rows[i];
        const ramp = ['HEAT', 'COOL'].includes(s.mode);
        const modeOptions = ['LOAD', 'HOLD', 'HEAT', 'COOL', 'PAUSE', 'UNLOAD']
            .map(m => `<option ${m === s.mode ? 'selected' : ''}>${m}</option>`).join('');
        const chemOptions = Object.entries(winchChemicals)
            .map(([key, v]) => `<option value="${key}" ${key === s.chem ? 'selected' : ''}>${v.name}</option>`).join('');

        return `<tr>
            <td><span class="m-stage-pill">Stage ${i + 1}</span></td>
            <td><select class="m-select" style="min-width: 90px;" data-index="${i}" data-field="mode">${modeOptions}</select></td>
            <td>${wCellInput(i, 'time', s.time, 0, null)}</td>
            <td>${wCellInput(i, 'temp', ramp ? s.temp : (r ? r.end : s.temp), null, null, !ramp)}</td>
            <td class="m-mono" style="text-align: right; color: ${r && r.gradient > 0 ? '#be123c' : r && r.gradient < 0 ? '#0284c7' : '#64748b'};">${r ? wfmt(r.gradient) : '-'}</td>
            <td>${wCellInput(i, 'rpm', s.rpm, 0, null)}</td>
            <td>${wCellInput(i, 'torque', s.torque, 0, 1)}</td>
            <td>${wCellInput(i, 'pump', s.pump, 0, 1)}</td>
            <td>${wCellInput(i, 'aux', s.aux, 0, 1)}</td>
            <td><select class="m-select" style="min-width: 155px;" data-index="${i}" data-field="chem">${chemOptions}</select></td>
            <td><div style="display:flex;align-items:center;gap:0.25rem;">${wCellInput(i, 'dose', s.dose, 0, null)}<small style="color:#64748b;white-space:nowrap;">${winchChemicals[s.chem].unit}</small></div></td>
            <td>${wCellInput(i, 'chemEF', s.chemEF, 0, null)}</td>
            <td class="m-mono" style="text-align: right;">${r ? wfmt(r.motor) : '-'}</td>
            <td class="m-mono" style="text-align: right;">${r ? wfmt(r.weight) : '-'}</td>
            <td class="m-mono" style="text-align: right; color: #059669; font-weight: 700;">${r ? wfmt(r.allocated) : '-'}</td>
            <td class="m-mono" style="text-align: right; color: #d97706;">${r ? wfmt(r.steam) : '-'}</td>
            <td class="m-mono" style="text-align: right; color: #be123c; font-weight: 700;">${r ? wfmt(r.carbon) : '-'}</td>
            <td style="text-align: center;"><button type="button" class="btn-m-danger" data-remove="${i}" aria-label="Remove Stage ${i + 1}">&times;</button></td>
        </tr>`;
    }).join('');

    const tfoot = document.getElementById('winch_totals');
    const message = document.getElementById('winch_messages');
    const summary = document.getElementById('winch_summary');
    const bar = document.getElementById('winch_bar');
    const legend = document.getElementById('winch_legend');
    const carbonBar = document.getElementById('winch_carbonBar');
    const carbonLegend = document.getElementById('winch_carbonLegend');
    const sourceBar = document.getElementById('winch_sourceBar');
    const sourceLegend = document.getElementById('winch_sourceLegend');

    if (result.errors.length) {
        tfoot.innerHTML = '';
        message.className = 'machine-msg-error';
        message.textContent = result.errors.join(' ');
        summary.innerHTML = '';
        bar.innerHTML = '';
        legend.innerHTML = '';
        carbonBar.innerHTML = '';
        carbonLegend.innerHTML = '';
        sourceBar.innerHTML = '';
        sourceLegend.innerHTML = '';
        document.getElementById('winch_elecBarTotal').textContent = '';
        document.getElementById('winch_carbonBarTotal').textContent = '';
        document.getElementById('winch_sourceBarTotal').textContent = '';
        return;
    }

    tfoot.innerHTML = `<tr>
        <td colspan="2">BATCH TOTAL</td>
        <td>${wfmt(result.time, 0)} min</td>
        <td colspan="10"></td>
        <td class="m-mono" style="text-align: right;">${wfmt(result.weightTotal)} kWh</td>
        <td class="m-mono" style="text-align: right; color: #059669;">${wfmt(result.allocated)} kWh</td>
        <td class="m-mono" style="text-align: right; color: #d97706;">${wfmt(result.steam)} kg</td>
        <td class="m-mono" style="text-align: right; color: #be123c;">${wfmt(result.carbon)} kg</td>
        <td></td>
    </tr>`;

    message.className = 'section-desc';
    message.textContent = result.weightTotal === 0
        ? 'All stage weights are zero; measured electricity is also zero.'
        : 'Stage values are model-based allocations, not direct stage-level meter readings.';

    summary.innerHTML = `
        <div class="kpi-card kpi-duration"><div class="kpi-title">Total Duration</div><div class="kpi-value">${wfmt(result.time, 0)} min</div><div class="kpi-unit">${wfmt(result.time / 60, 2)} hours</div></div>
        <div class="kpi-card kpi-energy"><div class="kpi-title">Measured Electricity</div><div class="kpi-value">${wfmt(result.p.totalKWh)} kWh</div><div class="kpi-unit">100.0% Allocated</div></div>
        <div class="kpi-card kpi-steam"><div class="kpi-title">Estimated Steam</div><div class="kpi-value">${wfmt(result.steam)} kg</div><div class="kpi-unit">Heating Enthalpy</div></div>
        <div class="kpi-card kpi-rose"><div class="kpi-title">Partial Carbon Total</div><div class="kpi-value">${wfmt(result.carbon)} kg</div><div class="kpi-unit">kg CO₂e</div></div>
        <div class="kpi-card kpi-carbon"><div class="kpi-title">Carbon per kg Fabric</div><div class="kpi-value">${wfmt(result.carbon / result.p.fabricKg)}</div><div class="kpi-unit">kg CO₂e / kg</div></div>
    `;

    document.getElementById('winch_elecBarTotal').textContent = `${wfmt(result.p.totalKWh)} kWh total`;
    bar.innerHTML = result.rows.map((s, i) =>
        `<div style="width:${100 * s.share}%;background:${ECO_PALETTE[i % ECO_PALETTE.length]}" title="Stage ${s.index}: ${wfmt(s.allocated)} kWh (${wfmt(100 * s.share, 1)}%)"></div>`
    ).join('');
    legend.innerHTML = result.rows.map((s, i) =>
        `<span class="machine-legend-item"><span class="machine-swatch" style="background:${ECO_PALETTE[i % ECO_PALETTE.length]}"></span><strong>S${s.index}:</strong> ${result.weightTotal > 0 ? `${wfmt(s.allocated)} kWh (${wfmt(100 * s.share, 1)}%)` : '-'}</span>`
    ).join('');

    document.getElementById('winch_carbonBarTotal').textContent = `${wfmt(result.carbon)} kg CO₂e total`;
    carbonBar.innerHTML = result.rows.map((s, i) =>
        `<div style="width:${100 * s.carbonShare}%;background:${ECO_PALETTE[i % ECO_PALETTE.length]}" title="Stage ${s.index}: ${wfmt(s.carbon)} kg CO2e (${wfmt(100 * s.carbonShare, 1)}%)"></div>`
    ).join('');
    carbonLegend.innerHTML = result.rows.map((s, i) =>
        `<span class="machine-legend-item"><span class="machine-swatch" style="background:${ECO_PALETTE[i % ECO_PALETTE.length]}"></span><strong>S${s.index}:</strong> ${result.carbon > 0 ? `${wfmt(s.carbon)} kg (${wfmt(100 * s.carbonShare, 1)}%)` : '-'}</span>`
    ).join('');

    const sources = [
        { label: 'Electricity', value: result.elecCO2, color: '#059669' },
        { label: 'Steam', value: result.steamCO2, color: '#d97706' },
        { label: 'Chemicals', value: result.chemCO2, color: '#e11d48' }
    ];
    document.getElementById('winch_sourceBarTotal').textContent = `${wfmt(result.carbon)} kg CO₂e total`;
    sourceBar.innerHTML = sources.map(src => {
        const pct = result.carbon > 0 ? (100 * src.value / result.carbon) : 0;
        return `<div style="width:${pct}%;background:${src.color}" title="${src.label}: ${wfmt(src.value)} kg CO2e (${wfmt(pct, 1)}%)"></div>`;
    }).join('');
    sourceLegend.innerHTML = sources.map(src => {
        const pct = result.carbon > 0 ? (100 * src.value / result.carbon) : 0;
        return `<span class="machine-legend-item"><span class="machine-swatch" style="background:${src.color}"></span><strong>${src.label}:</strong> ${wfmt(src.value)} kg CO₂e (${wfmt(pct, 1)}%)</span>`;
    }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    // Bind Jet Dyeing parameter inputs
    ['jetTotalKWh', 'jetInitialTemp', 'jetPumpKW', 'jetReelKW', 'jetMaxRPM', 'jetFabricWeight', 'jetLiquorRatio', 'jetElecEF', 'jetSteamEF'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', jetCalculateAndRender);
    });

    // Bind Winch Dyeing parameter inputs
    winchIds.forEach(id => {
        const el = document.getElementById('winch_' + id);
        if (el) el.addEventListener('change', winchRender);
    });

    ['tfMethod', 'tfInputA', 'tfInputB', 'tfInputRPM'].forEach(id => {
        const el = document.getElementById('winch_' + id);
        if (el) el.addEventListener('input', winchUpdateTorqueHelper);
    });

    const winchStagesEl = document.getElementById('winch_stages');
    if (winchStagesEl) {
        winchStagesEl.addEventListener('change', e => {
            const el = e.target;
            if (!el.dataset.field) return;
            const i = Number(el.dataset.index);
            const field = el.dataset.field;
            if (field === 'mode' || field === 'chem') {
                winchSteps[i][field] = el.value;
                if (field === 'chem') {
                    winchSteps[i].dose = winchChemicals[el.value].dose;
                    winchSteps[i].chemEF = winchChemicals[el.value].ef;
                }
            } else {
                winchSteps[i][field] = el.value.trim() === '' ? NaN : Number(el.value);
            }
            winchRender();
        });

        winchStagesEl.addEventListener('click', e => {
            const btn = e.target.closest('[data-remove]');
            if (!btn) return;
            if (winchSteps.length > 1) {
                winchSteps.splice(Number(btn.dataset.remove), 1);
                winchRender();
            }
        });
    }

    const winchAddBtn = document.getElementById('winch_addStage');
    if (winchAddBtn) {
        winchAddBtn.addEventListener('click', () => {
            const end = winchLastResult ? winchLastResult.rows[winchLastResult.rows.length - 1].end : wn('initialTemp') || 40;
            winchSteps.push({ mode: 'HOLD', time: 10, temp: end, rpm: 45, torque: 0.8, pump: 0.75, aux: 1, chem: 'none', dose: 0, chemEF: 0 });
            winchRender();
        });
    }

    const winchResetBtn = document.getElementById('winchReset');
    if (winchResetBtn) {
        winchResetBtn.addEventListener('click', () => {
            for (const [id, value] of Object.entries(winchInitialInputs)) {
                const el = document.getElementById('winch_' + id);
                if (el) el.value = value;
            }
            winchSteps = JSON.parse(JSON.stringify(winchInitialSteps));
            winchRender();
        });
    }

    const winchExportBtn = document.getElementById('winchExport');
    if (winchExportBtn) {
        winchExportBtn.addEventListener('click', () => {
            if (!winchLastResult) {
                alert('Correct the input errors before exporting.');
                return;
            }
            const { p, rows, weightTotal } = winchLastResult;
            const headers = [
                'Stage', 'Mode', 'Time (min)', 'Start temp (C)', 'End temp (C)', 'Gradient (C/min)',
                'Reel RPM', 'Torque factor', 'Pump factor', 'Aux factor', 'Chemical', 'Chemical dose',
                'Dose unit', 'Chemical EF (kg CO2e/kg)', 'Chemical mass (kg)', 'Motor input (kW)',
                'Pump input (kW)', 'Aux input (kW)', 'Modeled energy weight (kWh)', 'Electricity share',
                'Allocated electricity (kWh)', 'Steam (kg)', 'Electricity carbon (kg CO2e)',
                'Steam carbon (kg CO2e)', 'Chemical carbon (kg CO2e)', 'Total carbon (kg CO2e)',
                'Carbon share'
            ];
            const data = rows.map(s => [
                `Stage ${s.index}`, s.mode, s.time, s.start, s.end, s.gradient,
                s.rpm, s.torque, s.pump, s.aux, winchChemicals[s.chem].name, s.dose,
                s.unit, s.chemEF, s.chemKg, s.motor, s.pumpPower, s.auxPower,
                s.weight, s.share, s.allocated, s.steam, s.elecCO2, s.steamCO2, s.chemCO2, s.carbon,
                s.carbonShare
            ]);
            const quote = x => '"' + String(x).replaceAll('"', '""') + '"';
            const meta = [['Batch input', 'Value'], ...Object.entries(p), ['Modeled total energy (kWh)', weightTotal], []];
            const csv = '\ufeff' + [...meta, headers, ...data].map(row => row.map(quote).join(',')).join('\r\n');
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = 'winch_dyeing_stage_allocation.csv';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
    }

    // Check URL query param (?machine=jet or ?machine=winch)
    const params = new URLSearchParams(window.location.search);
    const initialMachine = params.get('machine');
    if (initialMachine && MACHINE_NAMES[initialMachine]) {
        selectMachine(initialMachine);
    } else {
        handleMachineSelectChange();
    }
});
