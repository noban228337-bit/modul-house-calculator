export const MODULES = [
  {
    id: 's24',
    code: 'MOD-S24',
    short: 'S · 1 модуль',
    title: 'Студия 24 м²',
    area: 24,
    widthMm: 6000,
    depthMm: 4000,
    basePrice: 1650000,
    baseDays: 28,
    rooms: 'Гостиная-студия · Санузел · Прихожая',
    layout: 'single',
  },
  {
    id: 'm48',
    code: 'MOD-M48',
    short: 'M · 2 модуля',
    title: 'Семейный 48 м²',
    area: 48,
    widthMm: 8000,
    depthMm: 6000,
    basePrice: 2890000,
    baseDays: 38,
    rooms: 'Кухня-гостиная · Спальня · Санузел · Прихожая',
    layout: 'double',
  },
  {
    id: 'l72',
    code: 'MOD-L72',
    short: 'L · 3 модуля',
    title: 'Просторный 72 м²',
    area: 72,
    widthMm: 12000,
    depthMm: 6000,
    basePrice: 4150000,
    baseDays: 48,
    rooms: 'Кухня-гостиная · 2 спальни · Санузел · Гардеробная',
    layout: 'triple',
  },
  {
    id: 'xl96',
    code: 'MOD-XL96',
    short: 'XL · Г-образный',
    title: 'Резиденция 96 м²',
    area: 96,
    widthMm: 12000,
    depthMm: 9000,
    basePrice: 5490000,
    baseDays: 58,
    rooms: 'Кухня-гостиная · 2 спальни · Кабинет · 2 санузла',
    layout: 'lshape',
  },
];

export const FACADES = [
  {
    id: 'cedar',
    name: 'Обожжённый кедр',
    price: 160000,
    daysDelta: 3,
    swatch: '#4a3529',
    wallColor: '#4a3529',
    grainColor: '#36251c',
    trimColor: '#261b15',
  },
  {
    id: 'planken',
    name: 'Светлый планкен',
    price: 0,
    daysDelta: 0,
    swatch: '#c8a378',
    wallColor: '#c8a378',
    grainColor: '#b38c60',
    trimColor: '#3a342e',
  },
  {
    id: 'graphite',
    name: 'Графитовый кликфальц',
    price: 120000,
    daysDelta: 2,
    swatch: '#2d3238',
    wallColor: '#2d3238',
    grainColor: '#21252a',
    trimColor: '#17191c',
  },
  {
    id: 'scandi',
    name: 'Сканди-белый',
    price: 85000,
    daysDelta: 1,
    swatch: '#e8e4dc',
    wallColor: '#e8e4dc',
    grainColor: '#d5cfc4',
    trimColor: '#2c2e33',
  },
];

export const OPTIONS = [
  {
    id: 'glazing',
    title: 'Панорамное остекление в пол',
    sub: 'Энергосберегающие 2-камерные стеклопакеты',
    price: 180000,
    daysDelta: 2,
  },
  {
    id: 'terrace',
    title: 'Терраса из лиственницы 18 м²',
    sub: 'Свайный фундамент, настил и подсветка ступеней',
    price: 240000,
    daysDelta: 4,
  },
  {
    id: 'sauna',
    title: 'Встроенная финская сауна',
    sub: 'Отделка ольхой, электрокаменка 6 кВт, стеклянная дверь',
    price: 310000,
    daysDelta: 5,
  },
  {
    id: 'floorheat',
    title: 'Водяной тёплый пол',
    sub: 'Коллекторная группа и термостаты по зонам',
    price: 145000,
    daysDelta: 2,
  },
  {
    id: 'solar',
    title: 'Солнечные панели 5 кВт',
    sub: 'Гибридный инвертор и кровельное крепление',
    price: 290000,
    daysDelta: 3,
  },
  {
    id: 'smarthome',
    title: 'Умный дом и климат-контроль',
    sub: 'Управление отоплением и светом со смартфона',
    price: 115000,
    daysDelta: 1,
  },
];

export const DELIVERY_CONFIG = {
  baseMountCost: 95000,
  costPerKm: 650,
  minKm: 0,
  maxKm: 500,
};

export const DIMENSION_LIMITS = {
  minWidthMm: 5000,
  maxWidthMm: 15000,
  minDepthMm: 4000,
  maxDepthMm: 10000,
  stepMm: 500,
  pricePerM2: 56000,
};

export const DEFAULT_STATE = {
  moduleId: 'm48',
  widthMm: 8000,
  depthMm: 6000,
  facadeId: 'cedar',
  options: ['glazing', 'terrace'],
  distanceKm: 60,
  view: 'facade',
  time: 'day',
};

export function formatRub(amount) {
  return `${Math.round(amount).toLocaleString('ru-RU')}\u00a0₽`;
}

export function formatMm(value) {
  return value.toLocaleString('ru-RU');
}

export function formatMeters(mm) {
  return (mm / 1000).toFixed(1).replace('.', ',');
}

export function getModuleById(id) {
  return MODULES.find((m) => m.id === id) || MODULES[1];
}

export function getFacadeById(id) {
  return FACADES.find((f) => f.id === id) || FACADES[0];
}

export function clampDimensions(widthMm, depthMm, fallbackMod) {
  const { minWidthMm, maxWidthMm, minDepthMm, maxDepthMm, stepMm } = DIMENSION_LIMITS;
  const rawW = Number(widthMm);
  const rawD = Number(depthMm);
  const baseW = Number.isFinite(rawW) && rawW > 0 ? rawW : fallbackMod.widthMm;
  const baseD = Number.isFinite(rawD) && rawD > 0 ? rawD : fallbackMod.depthMm;

  const snap = (val, min, max) => {
    const snapped = Math.round(val / stepMm) * stepMm;
    return Math.max(min, Math.min(max, snapped));
  };

  return {
    widthMm: snap(baseW, minWidthMm, maxWidthMm),
    depthMm: snap(baseD, minDepthMm, maxDepthMm),
  };
}

export function computeHouseArea(widthMm, depthMm, layout) {
  const rectArea = (widthMm / 1000) * (depthMm / 1000);
  return layout === 'lshape' ? Math.round(rectArea * 0.89) : Math.round(rectArea);
}

export function calculateEstimate(state) {
  const mod = getModuleById(state.moduleId);
  const facade = getFacadeById(state.facadeId);
  const selectedOptions = OPTIONS.filter((opt) => state.options.includes(opt.id));

  const { widthMm, depthMm } = clampDimensions(state.widthMm, state.depthMm, mod);
  const houseArea = computeHouseArea(widthMm, depthMm, mod.layout);
  const isCustomSize = widthMm !== mod.widthMm || depthMm !== mod.depthMm;

  const areaDelta = houseArea - mod.area;
  const modulePrice = Math.max(
    1200000,
    Math.round(mod.basePrice + areaDelta * DIMENSION_LIMITS.pricePerM2)
  );
  const sizeDaysDelta = Math.max(-4, Math.round(areaDelta / 8));

  const optionsTotal = selectedOptions.reduce((sum, opt) => sum + opt.price, 0);
  const optionsDays = selectedOptions.reduce((sum, opt) => sum + opt.daysDelta, 0);

  const km = Math.max(DELIVERY_CONFIG.minKm, Math.min(DELIVERY_CONFIG.maxKm, Number(state.distanceKm) || 0));
  const deliveryCost = km === 0 ? 0 : DELIVERY_CONFIG.baseMountCost + km * DELIVERY_CONFIG.costPerKm;

  const total = modulePrice + facade.price + optionsTotal + deliveryCost;
  const totalDays = Math.max(24, mod.baseDays + sizeDaysDelta + facade.daysDelta + optionsDays + (km > 250 ? 2 : 0));

  // Representative 15-year mortgage estimate at ~12% APR with 20% down payment
  const principal = total * 0.8;
  const monthlyRate = 0.12 / 12;
  const months = 180;
  const monthlyPayment = Math.round(
    (principal * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
      (Math.pow(1 + monthlyRate, months) - 1)
  );

  const energyClass = state.options.includes('solar') ? 'A++' : 'A+';
  const totalArea = houseArea + (state.options.includes('terrace') ? 18 : 0);
  const dimensionsLabel = `${formatMm(widthMm)} × ${formatMm(depthMm)} мм`;

  const stages = [
    {
      num: '01',
      title: 'Проектирование и смета',
      days: isCustomSize ? 5 : 4,
      desc: isCustomSize
        ? `Индивидуальная привязка габаритов ${dimensionsLabel} к участку и фиксация сметы.`
        : 'Привязка к участку, согласование планировки, фиксация итоговой цены в договоре.',
    },
    {
      num: '02',
      title: 'Сборка на заводе',
      days: Math.max(18, totalDays - (isCustomSize ? 10 : 9)),
      desc: `Каркас ${houseArea} м², утепление, отделка «${facade.name}» и монтаж инженерных систем.`,
    },
    {
      num: '03',
      title: 'Доставка на участок',
      days: km === 0 ? 1 : km > 250 ? 3 : 2,
      desc: km === 0 ? 'Подготовка модулей к самовывозу со склада.' : `Перевозка тралами на ${km} км с контролем маршрута.`,
    },
    {
      num: '04',
      title: 'Монтаж и запуск',
      days: houseArea >= 72 ? 4 : 2,
      desc: 'Установка на фундамент, стыковка коммуникаций, проверка систем и передача ключей.',
    },
  ];

  const breakdown = [
    {
      label: isCustomSize
        ? `Модули: ${mod.short} · ${houseArea} м² (${formatMeters(widthMm)}×${formatMeters(depthMm)} м)`
        : `Модули: ${mod.title} (${mod.short})`,
      value: modulePrice,
    },
    { label: `Фасад: ${facade.name}`, value: facade.price },
    {
      label: selectedOptions.length ? `Опции (${selectedOptions.length} шт.)` : 'Дополнительные опции',
      value: optionsTotal,
    },
    {
      label: km === 0 ? 'Доставка (самовывоз)' : `Доставка (${km} км) и монтаж`,
      value: deliveryCost,
    },
  ];

  const payload = {
    project: 'MODUL.HOUSE',
    code: mod.code,
    module: {
      id: mod.id,
      title: mod.title,
      width_mm: widthMm,
      depth_mm: depthMm,
      is_custom_size: isCustomSize,
      area_m2: houseArea,
      total_area_m2: totalArea,
    },
    facade: { id: facade.id, name: facade.name },
    options: selectedOptions.map((o) => ({ id: o.id, title: o.title, price_rub: o.price })),
    delivery_km: km,
    estimate_rub: total,
    production_days: totalDays,
    energy_class: energyClass,
  };

  const telegramMessage = [
    `🏠 Новая заявка — ${mod.code} (${houseArea} м², ${dimensionsLabel})`,
    `• Фасад: ${facade.name}`,
    `• Опции: ${selectedOptions.length ? selectedOptions.map((o) => o.title).join(', ') : 'базовая комплектация'}`,
    `• Доставка: ${km === 0 ? 'самовывоз' : `${km} км`}`,
    `• Срок производства: ${totalDays} дн.`,
    `• Итого по смете: ${formatRub(total)}`,
  ].join('\n');

  return {
    mod,
    facade,
    selectedOptions,
    widthMm,
    depthMm,
    houseArea,
    isCustomSize,
    modulePrice,
    optionsTotal,
    deliveryCost,
    total,
    monthlyPayment,
    totalDays,
    energyClass,
    totalArea,
    dimensionsLabel,
    breakdown,
    stages,
    payload,
    telegramMessage,
  };
}
