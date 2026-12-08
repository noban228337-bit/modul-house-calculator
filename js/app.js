import {
  MODULES,
  FACADES,
  OPTIONS,
  DELIVERY_CONFIG,
  DEFAULT_STATE,
  formatRub,
  formatMeters,
  getModuleById,
  clampDimensions,
  calculateEstimate,
} from './data.js';
import { renderFacadeSVG, renderFloorplanSVG } from './blueprint.js';

const state = loadStateFromUrl();
let displayedTotal = 0;
let priceAnimFrame = null;
let toastTimer = null;

// DOM references
const stageEl = document.getElementById('blueprint-stage');
const timeToggleWrap = document.getElementById('time-toggle-wrap');
const specAreaEl = document.getElementById('spec-area');
const specDimsEl = document.getElementById('spec-dims');
const specDaysEl = document.getElementById('spec-days');
const specEnergyEl = document.getElementById('spec-energy');
const totalPriceEl = document.getElementById('total-price');
const monthlyPriceEl = document.getElementById('monthly-price');
const estimateCodeEl = document.getElementById('estimate-code');
const breakdownListEl = document.getElementById('breakdown-list');
const moduleContainer = document.getElementById('module-options');
const facadeContainer = document.getElementById('facade-options');
const addonContainer = document.getElementById('addon-options');
const widthSlider = document.getElementById('width-slider');
const widthValueEl = document.getElementById('width-value');
const depthSlider = document.getElementById('depth-slider');
const depthValueEl = document.getElementById('depth-value');
const resetDimsBtn = document.getElementById('btn-reset-dims');
const distanceSlider = document.getElementById('distance-slider');
const distanceValueEl = document.getElementById('distance-value');
const timelineGrid = document.getElementById('timeline-grid');
const formSummaryText = document.getElementById('form-summary-text');
const previewTelegram = document.getElementById('preview-telegram');
const previewJson = document.getElementById('preview-json');
const orderForm = document.getElementById('order-form');
const phoneInput = document.getElementById('client-phone');
const nameInput = document.getElementById('client-name');
const commentInput = document.getElementById('client-region');
const errName = document.getElementById('err-name');
const errPhone = document.getElementById('err-phone');
const formSuccess = document.getElementById('form-success');
const formSuccessDetails = document.getElementById('form-success-details');
const toastEl = document.getElementById('toast');
const printDateEl = document.getElementById('print-date');

function loadStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const validModuleIds = new Set(MODULES.map((m) => m.id));
  const validFacadeIds = new Set(FACADES.map((f) => f.id));
  const validOptionIds = new Set(OPTIONS.map((o) => o.id));

  const m = params.get('m');
  const w = params.get('w');
  const d = params.get('d');
  const f = params.get('f');
  const o = params.get('o');
  const km = params.get('km');
  const v = params.get('v');
  const t = params.get('t');

  const moduleId = m && validModuleIds.has(m) ? m : DEFAULT_STATE.moduleId;
  const mod = getModuleById(moduleId);
  const dims = clampDimensions(w !== null ? Number(w) : mod.widthMm, d !== null ? Number(d) : mod.depthMm, mod);

  return {
    moduleId,
    widthMm: dims.widthMm,
    depthMm: dims.depthMm,
    facadeId: f && validFacadeIds.has(f) ? f : DEFAULT_STATE.facadeId,
    options:
      o !== null
        ? o
            .split(',')
            .map((s) => s.trim())
            .filter((id) => validOptionIds.has(id))
        : [...DEFAULT_STATE.options],
    distanceKm:
      km !== null && !Number.isNaN(Number(km))
        ? Math.max(DELIVERY_CONFIG.minKm, Math.min(DELIVERY_CONFIG.maxKm, Number(km)))
        : DEFAULT_STATE.distanceKm,
    view: v === 'floorplan' || v === 'facade' ? v : DEFAULT_STATE.view,
    time: t === 'night' || t === 'day' ? t : DEFAULT_STATE.time,
  };
}

function syncStateToUrl() {
  const params = new URLSearchParams();
  params.set('m', state.moduleId);
  params.set('w', String(state.widthMm));
  params.set('d', String(state.depthMm));
  params.set('f', state.facadeId);
  params.set('o', state.options.join(','));
  params.set('km', String(state.distanceKm));
  params.set('v', state.view);
  params.set('t', state.time);
  const newUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
  window.history.replaceState(null, '', newUrl);
}

function animateTotalPrice(targetValue) {
  if (priceAnimFrame) cancelAnimationFrame(priceAnimFrame);
  const startValue = displayedTotal || targetValue;
  const diff = targetValue - startValue;
  if (diff === 0) {
    displayedTotal = targetValue;
    totalPriceEl.textContent = formatRub(targetValue);
    return;
  }

  const duration = 260;
  const startTime = performance.now();

  function step(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(startValue + diff * eased);
    displayedTotal = current;
    totalPriceEl.textContent = formatRub(current);
    if (progress < 1) {
      priceAnimFrame = requestAnimationFrame(step);
    } else {
      displayedTotal = targetValue;
      totalPriceEl.textContent = formatRub(targetValue);
    }
  }

  priceAnimFrame = requestAnimationFrame(step);
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

function buildControls() {
  // 1. Modules
  moduleContainer.innerHTML = MODULES.map(
    (m) => `
      <button type="button" class="module-btn" data-module="${m.id}" role="radio" aria-checked="false">
        <div class="module-top">
          <span class="module-code">${m.short}</span>
          <span class="module-area">${m.area} м²</span>
        </div>
        <span class="module-title">${m.title}</span>
        <span class="module-price">от ${formatRub(m.basePrice)}</span>
      </button>
    `
  ).join('');

  // 2. Facades
  facadeContainer.innerHTML = FACADES.map(
    (f) => `
      <button type="button" class="facade-btn" data-facade="${f.id}" role="radio" aria-checked="false">
        <span class="facade-swatch" style="background:${f.swatch}"></span>
        <span class="facade-meta">
          <span class="facade-name">${f.name}</span>
          <span class="facade-price">${f.price === 0 ? 'В базе' : `+${formatRub(f.price)}`}</span>
        </span>
      </button>
    `
  ).join('');

  // 3. Add-ons
  addonContainer.innerHTML = OPTIONS.map(
    (opt) => `
      <label class="addon-row" data-addon-row="${opt.id}">
        <span class="addon-info">
          <span class="addon-title">${opt.title}</span>
          <span class="addon-sub">${opt.sub}</span>
        </span>
        <span class="addon-right">
          <span class="addon-price">+${formatRub(opt.price)}</span>
          <input type="checkbox" data-addon="${opt.id}" />
        </span>
      </label>
    `
  ).join('');
}

function updateUI() {
  const est = calculateEstimate(state);

  // Render SVG
  stageEl.innerHTML = state.view === 'facade' ? renderFacadeSVG(state) : renderFloorplanSVG(state);

  // Toolbar active states
  document.querySelectorAll('[data-view]').forEach((btn) => {
    const active = btn.dataset.view === state.view;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  timeToggleWrap.classList.toggle('is-hidden', state.view !== 'facade');
  document.querySelectorAll('[data-time]').forEach((btn) => {
    const active = btn.dataset.time === state.time;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  // Spec strip
  specAreaEl.textContent = `${est.totalArea} м²`;
  specDimsEl.textContent = est.dimensionsLabel;
  specDaysEl.textContent = `${est.totalDays} дн.`;
  specEnergyEl.textContent = est.energyClass;

  // Controls active states
  moduleContainer.querySelectorAll('[data-module]').forEach((btn) => {
    const active = btn.dataset.module === state.moduleId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  facadeContainer.querySelectorAll('[data-facade]').forEach((btn) => {
    const active = btn.dataset.facade === state.facadeId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  addonContainer.querySelectorAll('[data-addon]').forEach((input) => {
    const checked = state.options.includes(input.dataset.addon);
    input.checked = checked;
    input.closest('.addon-row').classList.toggle('is-checked', checked);
  });

  distanceSlider.value = String(state.distanceKm);
  distanceValueEl.textContent = state.distanceKm === 0 ? 'Самовывоз' : `${state.distanceKm} км`;

  widthSlider.value = String(est.widthMm);
  widthValueEl.textContent = `${formatMeters(est.widthMm)} м`;
  depthSlider.value = String(est.depthMm);
  depthValueEl.textContent = `${formatMeters(est.depthMm)} м`;
  resetDimsBtn.hidden = !est.isCustomSize;

  // Estimate card
  animateTotalPrice(est.total);
  monthlyPriceEl.textContent = `Ипотека / рассрочка от ${formatRub(est.monthlyPayment)}/мес`;
  estimateCodeEl.textContent = est.mod.code;

  breakdownListEl.innerHTML = est.breakdown
    .map(
      (row) => `
        <div class="breakdown-row">
          <dt>${row.label}</dt>
          <dd>${row.value === 0 ? '0 ₽' : formatRub(row.value)}</dd>
        </div>
      `
    )
    .join('');

  // Dynamic Timeline
  timelineGrid.innerHTML = est.stages
    .map(
      (st) => `
        <article class="stage-tile">
          <div class="stage-tile-top">
            <span class="stage-num mono">ЭТАП ${st.num}</span>
            <span class="stage-days mono">${st.days} дн.</span>
          </div>
          <h3>${st.title}</h3>
          <p>${st.desc}</p>
        </article>
      `
    )
    .join('');

  // Form summary & Developer Payload preview
  const optList = est.selectedOptions.length
    ? est.selectedOptions.map((o) => o.title).join(', ')
    : 'базовая комплектация';
  formSummaryText.textContent = `${est.mod.short} · ${est.houseArea} м² (${est.dimensionsLabel}), фасад «${est.facade.name}», опции: ${optList}, доставка: ${state.distanceKm === 0 ? 'самовывоз' : `${state.distanceKm} км`}. Итого: ${formatRub(est.total)}.`;

  previewTelegram.textContent = est.telegramMessage;
  previewJson.textContent = JSON.stringify(est.payload, null, 2);

  if (printDateEl) {
    printDateEl.textContent = `Сформировано: ${new Date().toLocaleDateString('ru-RU')} · ${est.mod.code}`;
  }

  syncStateToUrl();
}

function formatRussianPhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('8')) digits = '7' + digits.slice(1);
  if (digits.length > 0 && !digits.startsWith('7')) digits = '7' + digits;
  digits = digits.slice(0, 11);

  if (!digits) return '';
  let result = '+7';
  if (digits.length > 1) result += ` (${digits.slice(1, 4)}`;
  if (digits.length >= 4) result += ')';
  if (digits.length > 4) result += ` ${digits.slice(4, 7)}`;
  if (digits.length > 7) result += `-${digits.slice(7, 9)}`;
  if (digits.length > 9) result += `-${digits.slice(9, 11)}`;
  return result;
}

function bindEvents() {
  // View switch
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      updateUI();
    });
  });

  // Time switch
  document.querySelectorAll('[data-time]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.time = btn.dataset.time;
      updateUI();
    });
  });

  // Modules (clicking a preset resets dimensions to preset defaults)
  moduleContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-module]');
    if (!btn) return;
    state.moduleId = btn.dataset.module;
    const mod = getModuleById(state.moduleId);
    state.widthMm = mod.widthMm;
    state.depthMm = mod.depthMm;
    updateUI();
  });

  // Custom dimensions sliders
  widthSlider.addEventListener('input', () => {
    state.widthMm = Number(widthSlider.value);
    updateUI();
  });

  depthSlider.addEventListener('input', () => {
    state.depthMm = Number(depthSlider.value);
    updateUI();
  });

  resetDimsBtn.addEventListener('click', () => {
    const mod = getModuleById(state.moduleId);
    state.widthMm = mod.widthMm;
    state.depthMm = mod.depthMm;
    updateUI();
  });

  // Facades
  facadeContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-facade]');
    if (!btn) return;
    state.facadeId = btn.dataset.facade;
    updateUI();
  });

  // Add-ons
  addonContainer.addEventListener('change', (e) => {
    const input = e.target.closest('[data-addon]');
    if (!input) return;
    const id = input.dataset.addon;
    if (input.checked) {
      if (!state.options.includes(id)) state.options.push(id);
    } else {
      state.options = state.options.filter((x) => x !== id);
    }
    updateUI();
  });

  // Distance slider
  distanceSlider.addEventListener('input', () => {
    state.distanceKm = Number(distanceSlider.value);
    updateUI();
  });

  // Estimate action buttons
  document.getElementById('btn-goto-order').addEventListener('click', () => {
    document.getElementById('order').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => nameInput.focus(), 400);
  });

  document.getElementById('btn-share').addEventListener('click', async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Ссылка на вашу комплектацию скопирована');
    } catch {
      showToast('Скопируйте ссылку из адресной строки браузера');
    }
  });

  document.getElementById('btn-print').addEventListener('click', () => {
    window.print();
  });

  // Phone mask
  phoneInput.addEventListener('input', () => {
    phoneInput.value = formatRussianPhone(phoneInput.value);
    errPhone.textContent = '';
  });

  nameInput.addEventListener('input', () => {
    errName.textContent = '';
  });

  // Form submit validation
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    const nameVal = nameInput.value.trim();
    const phoneDigits = phoneInput.value.replace(/\D/g, '');

    if (nameVal.length < 2) {
      errName.textContent = 'Введите имя (минимум 2 символа)';
      valid = false;
    } else {
      errName.textContent = '';
    }

    if (phoneDigits.length < 11) {
      errPhone.textContent = 'Введите корректный номер телефона РФ';
      valid = false;
    } else {
      errPhone.textContent = '';
    }

    if (!valid) return;

    const est = calculateEstimate(state);
    const enrichedPayload = {
      ...est.payload,
      client: {
        name: nameVal,
        phone: phoneInput.value,
        comment: commentInput.value.trim() || null,
      },
      submitted_at: new Date().toISOString(),
    };
    previewJson.textContent = JSON.stringify(enrichedPayload, null, 2);

    formSuccessDetails.textContent = `${nameVal}, смета ${est.mod.code} на сумму ${formatRub(est.total)} сформирована. JSON-пакет заявки обновлён в блоке предпросмотра слева.`;
    formSuccess.hidden = false;
    showToast('Демо-заявка успешно сформирована');
  });
}

// Init
buildControls();
bindEvents();
updateUI();
