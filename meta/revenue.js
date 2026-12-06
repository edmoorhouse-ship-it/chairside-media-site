(() => {
  'use strict';

  const FIRST_MONTH = 850;
  const MONTHLY_FEE = 1850;
  const RETARGETING_FEE = 850;
  const SECOND_DOCTOR_FEE = 950;
  const MIN_PATIENT_VALUE = 1500;
  const MAX_PATIENT_VALUE = 100000;
  const DEFAULT_PATIENT_VALUE = 25000;
  const PRESET_VALUES = new Set([10000, 25000, 35000]);
  const wholeMoney = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0
  });
  const centsMoney = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const formatMoney = value => Math.round(value * 100) % 100 === 0
    ? wholeMoney.format(value) : centsMoney.format(value);

  function modelRevenue({
    scenario = 'steady', months = 6, patientValue = DEFAULT_PATIENT_VALUE,
    retargeting = false, secondDoctor = false
  } = {}) {
    const duration = Number(months) === 12 ? 12 : 6;
    const growth = scenario === 'growth';
    const parsedValue = Number(patientValue);
    const boundedValue = Number.isFinite(parsedValue)
      ? Math.min(MAX_PATIENT_VALUE, Math.max(MIN_PATIENT_VALUE, parsedValue))
      : DEFAULT_PATIENT_VALUE;
    // Currency arithmetic uses cents so cumulative rows and displayed totals agree.
    const valueCents = Math.round(boundedValue * 100);
    const value = valueCents / 100;
    const includeRetargeting = retargeting === true;
    const includeSecondDoctor = secondDoctor === true;
    const ongoingMonthlyFee = MONTHLY_FEE + (includeRetargeting ? RETARGETING_FEE : 0)
      + (includeSecondDoctor ? SECOND_DOCTOR_FEE : 0);
    let patients = 0;
    let totalRevenueCents = 0;
    let totalCost = 0;
    const rows = Array.from({ length: duration }, (_, index) => {
      const newPatients = growth ? Math.floor(index / 3) + 1 : 1;
      const revenueCents = newPatients * valueCents;
      // Optional packs begin in month two; the founding first month stays $850.
      const cost = index === 0 ? FIRST_MONTH : ongoingMonthlyFee;
      patients += newPatients;
      totalRevenueCents += revenueCents;
      totalCost += cost;
      return {
        month: index + 1, patients: newPatients, revenue: revenueCents / 100, cost,
        cumulativePatients: patients,
        cumulativeRevenue: totalRevenueCents / 100,
        cumulativeCost: totalCost
      };
    });
    const totalRevenue = totalRevenueCents / 100;
    return {
      scenario: growth ? 'growth' : 'steady', months: duration,
      patientValue: value, retargeting: includeRetargeting, secondDoctor: includeSecondDoctor,
      ongoingMonthlyFee, breakEvenMonths: value / ongoingMonthlyFee,
      rows, patients, totalRevenue, totalCost,
      revenueMultiple: totalRevenue / totalCost,
      patientsToCoverMonthlyFee: Math.ceil(ongoingMonthlyFee / value)
    };
  }

  // Keep the fee schedule and case model testable without a browser.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      modelRevenue, FIRST_MONTH, MONTHLY_FEE, RETARGETING_FEE, SECOND_DOCTOR_FEE,
      MIN_PATIENT_VALUE, MAX_PATIENT_VALUE, DEFAULT_PATIENT_VALUE
    };
  }
  if (typeof document === 'undefined') return;

  let componentSequence = 0;
  document.querySelectorAll('[data-revenue-calculator]').forEach(root => {
    const find = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const valueInput = find('[data-patient-value]');
    if (!valueInput) return;
    const componentId = `revenue-comparison-${++componentSequence}`;
    let announcementTimer;
    const state = {
      scenario: find('[data-scenario][aria-pressed="true"]')?.dataset.scenario || 'steady',
      months: Number(find('[data-horizon][aria-pressed="true"]')?.dataset.horizon) || 6,
      patientValue: valueInput.value.trim() === '' ? DEFAULT_PATIENT_VALUE : Number(valueInput.value),
      retargeting: find('[data-addon="retargeting"]')?.getAttribute('aria-pressed') === 'true',
      secondDoctor: find('[data-addon="secondDoctor"]')?.getAttribute('aria-pressed') === 'true'
    };

    function write(selector, text) {
      all(selector).forEach(node => { node.textContent = text; });
    }

    function setInputError(invalid) {
      valueInput.setAttribute('aria-invalid', String(invalid));
      const error = find('[data-revenue-input-error]');
      if (!error) return;
      if (!error.id) error.id = `${componentId}-input-error`;
      error.textContent = invalid
        ? `Enter ${wholeMoney.format(MIN_PATIENT_VALUE)} to ${wholeMoney.format(MAX_PATIENT_VALUE)} using dollars and cents (up to 2 decimal places). The comparison keeps your last valid value.`
        : '';
      error.hidden = !invalid;
      const descriptions = (valueInput.getAttribute('aria-describedby') || '')
        .split(/\s+/).filter(id => id && id !== error.id);
      if (invalid) descriptions.push(error.id);
      if (descriptions.length) valueInput.setAttribute('aria-describedby', descriptions.join(' '));
      else valueInput.removeAttribute('aria-describedby');
    }

    function render(announce = false) {
      const model = modelRevenue(state);
      Object.assign(state, {
        scenario: model.scenario, months: model.months, patientValue: model.patientValue,
        retargeting: model.retargeting, secondDoctor: model.secondDoctor
      });
      root.dataset.revenueScenario = state.scenario;
      root.dataset.revenueMonths = String(state.months);
      root.dataset.retargeting = String(state.retargeting);
      root.dataset.secondDoctor = String(state.secondDoctor);
      const revenueLabel = formatMoney(model.totalRevenue);
      root.dataset.longTotal = String(revenueLabel.length > 9);
      all('[data-patient-preset]').forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.patientPreset) === state.patientValue));
      });
      all('[data-horizon]').forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.horizon) === state.months));
      });
      all('[data-scenario]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.scenario === state.scenario));
      });
      all('[data-addon]').forEach(button => {
        const selected = button.dataset.addon === 'retargeting' ? state.retargeting
          : button.dataset.addon === 'secondDoctor' ? state.secondDoctor : false;
        button.setAttribute('aria-pressed', String(selected));
      });

      write('[data-total-revenue]', revenueLabel);
      write('[data-total-cost]', formatMoney(model.totalCost));
      write('[data-bar-revenue]', revenueLabel);
      write('[data-bar-cost]', formatMoney(model.totalCost));
      write('[data-period-label]', `${model.months} months`);
      write('[data-case-count]', String(model.patients));
      write('[data-equation-value]', formatMoney(model.patientValue));
      write('[data-ongoing-fee]', formatMoney(model.ongoingMonthlyFee));
      write('[data-cost-description]', `$850 in month 1; ${formatMoney(model.ongoingMonthlyFee)}/mo from month 2.`);
      write('[data-break-even]', `One ${formatMoney(model.patientValue)} case covers ${model.breakEvenMonths.toFixed(1)} months of Chairside service (before treatment costs).`);
      const scenarioDescription = state.scenario === 'steady'
        ? '1 new patient each month. Each case is counted once.'
        : model.months === 6
          ? '1 new patient/month for months 1–3, then 2/month for months 4–6. Each case is counted once.'
          : '1/month for months 1–3, 2/month for months 4–6, 3/month for months 7–9, then 4/month for months 10–12. Each case is counted once.';
      write('[data-scenario-description]', scenarioDescription);

      // Visual minimum widths are handled by CSS and disclosed beside the bars.
      // These properties retain the true ratios; exact totals are always visible.
      const largest = Math.max(model.totalRevenue, model.totalCost, 1);
      const revenueBar = find('[data-comparison-bar="revenue"]');
      const costBar = find('[data-comparison-bar="cost"]');
      if (revenueBar) revenueBar.style.setProperty('--bar-share', `${model.totalRevenue / largest * 100}%`);
      if (costBar) costBar.style.setProperty('--bar-share', `${model.totalCost / largest * 100}%`);

      const tableBody = find('[data-revenue-rows]');
      if (tableBody) {
        tableBody.replaceChildren(...model.rows.map(row => {
          const tr = document.createElement('tr');
          [row.month, row.patients, formatMoney(row.revenue), formatMoney(row.cost),
            formatMoney(row.cumulativeRevenue), formatMoney(row.cumulativeCost)]
            .forEach((value, index) => {
              const cell = document.createElement(index === 0 ? 'th' : 'td');
              if (index === 0) cell.scope = 'row';
              cell.textContent = String(value);
              tr.append(cell);
            });
          return tr;
        }));
      }
      if (announce) {
        clearTimeout(announcementTimer);
        const scope = ['Core 18 Videos', ...(state.retargeting ? ['5-Mile Retargeting Ads'] : []),
          ...(state.secondDoctor ? ['Second Doctor Pack'] : [])].join(', ');
        announcementTimer = setTimeout(() => {
          write('[data-revenue-status]', `${model.months} months: ${model.patients} cases, ${revenueLabel} modeled gross revenue and ${formatMoney(model.totalCost)} service cost. Selected scope: ${scope}. One case covers ${model.breakEvenMonths.toFixed(1)} months at the active ongoing fee.`);
        }, 180);
      }
    }

    all('[data-patient-preset]').forEach(button => button.addEventListener('click', () => {
      const value = Number(button.dataset.patientPreset);
      if (!PRESET_VALUES.has(value)) return;
      state.patientValue = value;
      valueInput.value = String(value);
      setInputError(false);
      render(true);
    }));
    all('[data-horizon]').forEach(button => button.addEventListener('click', () => {
      state.months = Number(button.dataset.horizon) === 12 ? 12 : 6;
      render(true);
    }));
    all('[data-scenario]').forEach(button => button.addEventListener('click', () => {
      state.scenario = button.dataset.scenario === 'growth' ? 'growth' : 'steady';
      render(true);
    }));
    all('[data-addon]').forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.addon;
      if (key !== 'retargeting' && key !== 'secondDoctor') return;
      state[key] = !state[key];
      render(true);
    }));
    valueInput.min = String(MIN_PATIENT_VALUE);
    valueInput.max = String(MAX_PATIENT_VALUE);
    valueInput.step = '0.01';
    valueInput.addEventListener('input', () => {
      const raw = valueInput.value.trim();
      const number = Number(raw);
      const validPrecision = /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw);
      const valid = raw !== '' && validPrecision && Number.isFinite(number)
        && number >= MIN_PATIENT_VALUE && number <= MAX_PATIENT_VALUE;
      setInputError(!valid);
      if (!valid) return;
      state.patientValue = number;
      render(true);
    });
    valueInput.addEventListener('blur', () => {
      if (valueInput.getAttribute('aria-invalid') === 'true' || valueInput.value.trim() === '') {
        valueInput.value = String(state.patientValue);
      }
      setInputError(false);
    });
    render();
    valueInput.value = String(state.patientValue);
  });
})();
