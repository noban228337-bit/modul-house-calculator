import {
  getModuleById,
  getFacadeById,
  clampDimensions,
  computeHouseArea,
  formatMm,
  DIMENSION_LIMITS,
} from './data.js';

/**
 * Renders an architectural facade elevation SVG reacting to:
 * - live custom widthMm & depthMm (continuously scales width & bay count)
 * - facade finish (wallColor, grainColor, trimColor)
 * - options (glazing, terrace, sauna, solar, smarthome)
 * - time of day ('day' | 'night')
 */
export function renderFacadeSVG(state, { hero = false, compact = false } = {}) {
  // Свои id градиентов: на странице два SVG одновременно
  const uid = hero ? 'hero' : 'cfg';
  const mod = getModuleById(state.moduleId);
  const facade = getFacadeById(state.facadeId);
  const { widthMm, depthMm } = clampDimensions(state.widthMm, state.depthMm, mod);
  const houseArea = computeHouseArea(widthMm, depthMm, mod.layout);

  const isNight = state.time === 'night';
  const hasGlazing = state.options.includes('glazing');
  const hasTerrace = state.options.includes('terrace');
  const hasSauna = state.options.includes('sauna');
  const hasSolar = state.options.includes('solar');
  const hasSmart = state.options.includes('smarthome');

  const skyTop = isNight ? '#101826' : '#ece8df';
  const skyBottom = isNight ? '#1f2d42' : '#f8f6f1';
  const groundColor = isNight ? '#1b222c' : '#e1dbd0';
  const lineColor = isNight ? '#7c8ca3' : '#5c5a54';
  const textColor = isNight ? '#cbd5e1' : '#3d3b36';
  const glassFill = isNight ? `url(#${uid}-glow)` : `url(#${uid}-glass)`;
  const glassStroke = isNight ? '#0f172a' : facade.trimColor;

  // Continuously map widthMm (5000..15000) to SVG houseW (220..560)
  const widthRatio =
    (widthMm - DIMENSION_LIMITS.minWidthMm) /
    (DIMENSION_LIMITS.maxWidthMm - DIMENSION_LIMITS.minWidthMm);
  const isLShape = mod.id === 'xl96';
  const maxW = isLShape ? 500 : 560;
  const houseW = Math.round(220 + widthRatio * (maxW - 220));
  const bayCount = widthMm <= 6500 ? 1 : widthMm <= 9500 ? 2 : widthMm <= 12500 ? 3 : 4;

  const houseH = 152;
  const groundY = 368;
  const terraceH = hasTerrace ? 18 : 0;
  const houseBottomY = groundY - terraceH;
  const houseTopY = houseBottomY - houseH;
  const houseX = Math.round((800 - houseW) / 2) + (isLShape ? 26 : 0);

  // Subtle cladding vertical lines
  const claddingLines = [];
  for (let x = houseX + 12; x < houseX + houseW; x += 12) {
    claddingLines.push(
      `<line x1="${x}" y1="${houseTopY}" x2="${x}" y2="${houseBottomY}" stroke="${facade.grainColor}" stroke-width="1" stroke-opacity="0.55" />`
    );
  }

  // Build bays (windows & entrance)
  const bayWidth = houseW / bayCount;
  const baysSvg = [];
  for (let i = 0; i < bayCount; i++) {
    const bx = houseX + i * bayWidth;
    const padX = hasGlazing ? Math.min(14, bayWidth * 0.1) : Math.min(24, bayWidth * 0.18);
    const winW = Math.max(32, bayWidth - padX * 2);
    const winTop = hasGlazing ? houseTopY + 18 : houseTopY + 34;
    const winH = hasGlazing ? houseH - 22 : 76;

    if (i === bayCount - 1) {
      const doorW = Math.min(44, Math.max(32, bayWidth * 0.28));
      const doorH = 114;
      const doorX = bx + bayWidth - doorW - 14;
      const doorY = houseBottomY - doorH;
      const sideWinW = doorX - (bx + padX) - 10;

      baysSvg.push(`
        ${sideWinW >= 26
          ? `<rect x="${bx + padX}" y="${winTop}" width="${sideWinW}" height="${winH}" fill="${glassFill}" stroke="${glassStroke}" stroke-width="3" />
             ${hasGlazing && sideWinW >= 54 ? `<line x1="${bx + padX + sideWinW / 2}" y1="${winTop}" x2="${bx + padX + sideWinW / 2}" y2="${winTop + winH}" stroke="${glassStroke}" stroke-width="2" />` : ''}`
          : ''}
        <rect x="${doorX}" y="${doorY}" width="${doorW}" height="${doorH}" fill="${facade.trimColor}" stroke="#111111" stroke-width="2" />
        <rect x="${doorX + 8}" y="${doorY + 12}" width="${Math.max(12, doorW - 16)}" height="46" fill="${glassFill}" stroke="#111111" stroke-width="1.5" />
        <circle cx="${doorX + 6}" cy="${doorY + 66}" r="2.2" fill="#d4af37" />
        ${isNight ? `<circle cx="${doorX - 8}" cy="${doorY + 24}" r="3.5" fill="#fbbf24" /><circle cx="${doorX - 8}" cy="${doorY + 24}" r="14" fill="#fbbf24" fill-opacity="0.22" />` : ''}
      `);
    } else {
      baysSvg.push(`
        <rect x="${bx + padX}" y="${winTop}" width="${winW}" height="${winH}" fill="${glassFill}" stroke="${glassStroke}" stroke-width="3" />
        ${winW >= 60 ? `<line x1="${bx + padX + winW / 2}" y1="${winTop}" x2="${bx + padX + winW / 2}" y2="${winTop + winH}" stroke="${glassStroke}" stroke-width="2" />` : ''}
        ${hasGlazing ? `<line x1="${bx + padX}" y1="${winTop + winH * 0.25}" x2="${bx + padX + winW}" y2="${winTop + winH * 0.25}" stroke="${glassStroke}" stroke-width="1.5" stroke-opacity="0.7" />` : ''}
      `);
    }

    if (i > 0) {
      baysSvg.push(
        `<line x1="${bx}" y1="${houseTopY}" x2="${bx}" y2="${houseBottomY}" stroke="${facade.trimColor}" stroke-width="2.5" stroke-opacity="0.8" />`
      );
    }
  }

  // Optional L-shape recessed rear wing for XL 96 (clamped cleanly inside viewBox)
  const wingW = 72;
  const wingX = Math.max(24, houseX - wingW);
  const lWingSvg = isLShape
    ? `
      <g>
        <rect x="${wingX}" y="${houseTopY + 18}" width="${houseX - wingX}" height="${houseH - 18}" fill="${facade.wallColor}" stroke="${facade.trimColor}" stroke-width="2" opacity="0.92" />
        <rect x="${wingX - 6}" y="${houseTopY + 10}" width="${houseX - wingX + 6}" height="10" fill="${facade.trimColor}" />
        <rect x="${wingX + 14}" y="${houseTopY + 42}" width="${Math.max(24, houseX - wingX - 28)}" height="${hasGlazing ? houseH - 46 : 64}" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2.5" />
      </g>
    `
    : '';

  // Optional Sauna chimney / steam vent accent
  const saunaSvg = hasSauna
    ? `
      <g>
        <rect x="${houseX + 32}" y="${houseTopY - 46}" width="16" height="36" fill="#2b2d30" stroke="#141517" stroke-width="1.5" />
        <rect x="${houseX + 28}" y="${houseTopY - 50}" width="24" height="5" fill="#171717" />
        <path d="M ${houseX + 40} ${houseTopY - 54} Q ${houseX + 46} ${houseTopY - 68} ${houseX + 38} ${houseTopY - 82}" fill="none" stroke="${isNight ? '#94a3b8' : '#a8a29e'}" stroke-width="2" stroke-linecap="round" stroke-opacity="0.6" />
      </g>
    `
    : '';

  // Optional Solar Panels on roof (dynamically fitted to houseW)
  const solarPanels = [];
  if (hasSolar) {
    const availableW = Math.max(92, houseW - (hasSauna ? 86 : 44));
    const panelCount = Math.min(8, Math.max(2, Math.floor(availableW / 46)));
    const totalPW = panelCount * 46;
    const startX = houseX + houseW - totalPW - 18;
    for (let p = 0; p < panelCount; p++) {
      const px = startX + p * 46;
      solarPanels.push(`
        <polygon points="${px},${houseTopY - 12} ${px + 38},${houseTopY - 12} ${px + 32},${houseTopY - 30} ${px - 6},${houseTopY - 30}" fill="#1e3a5f" stroke="#0f172a" stroke-width="1.5" />
        <line x1="${px + 14}" y1="${houseTopY - 12}" x2="${px + 10}" y2="${houseTopY - 30}" stroke="#60a5fa" stroke-width="0.7" stroke-opacity="0.55" />
      `);
    }
  }

  // Optional Larch Terrace
  const terraceSvg = hasTerrace
    ? `
      <g>
        <rect x="${houseX - 24}" y="${houseBottomY}" width="${houseW + 48}" height="${terraceH}" fill="#b38252" stroke="#5e4124" stroke-width="1.5" />
        <line x1="${houseX - 24}" y1="${houseBottomY + 6}" x2="${houseX + houseW + 24}" y2="${houseBottomY + 6}" stroke="#7d5832" stroke-width="1" />
        <line x1="${houseX - 24}" y1="${houseBottomY + 12}" x2="${houseX + houseW + 24}" y2="${houseBottomY + 12}" stroke="#7d5832" stroke-width="1" />
        <rect x="${houseX + houseW - 76}" y="${houseBottomY + 6}" width="64" height="12" fill="#9e6f42" stroke="#5e4124" stroke-width="1.2" />
        ${isNight ? `
          <rect x="${houseX - 18}" y="${houseBottomY + 2}" width="${houseW + 36}" height="2" fill="#fbbf24" fill-opacity="0.75" />
          <circle cx="${houseX - 16}" cy="${houseBottomY - 2}" r="2.5" fill="#fde68a" />
          <circle cx="${houseX + houseW + 16}" cy="${houseBottomY - 2}" r="2.5" fill="#fde68a" />
        ` : ''}
      </g>
    `
    : `
      <rect x="${houseX + 20}" y="${houseBottomY}" width="10" height="8" fill="#3a3d42" />
      <rect x="${houseX + houseW / 2 - 5}" y="${houseBottomY}" width="10" height="8" fill="#3a3d42" />
      <rect x="${houseX + houseW - 30}" y="${houseBottomY}" width="10" height="8" fill="#3a3d42" />
    `;

  const skyAccent = isNight
    ? `
      <g fill="#e2e8f0" fill-opacity="0.65">
        <circle cx="110" cy="72" r="1.4" /><circle cx="194" cy="48" r="1.1" />
        <circle cx="640" cy="64" r="1.5" /><circle cx="710" cy="96" r="1.2" />
        <circle cx="520" cy="42" r="1.0" /><circle cx="290" cy="84" r="1.2" />
      </g>
      <circle cx="690" cy="78" r="18" fill="#e2e8f0" fill-opacity="0.16" />
      <circle cx="695" cy="74" r="15" fill="${skyTop}" />
    `
    : `
      <circle cx="695" cy="78" r="24" fill="#d97706" fill-opacity="0.14" />
      <circle cx="695" cy="78" r="13" fill="#d97706" fill-opacity="0.28" />
    `;

  const pine = (x, h) =>
    `<path d="M ${x} ${groundY - h} L ${x + h * 0.24} ${groundY - h * 0.45} L ${x + h * 0.14} ${groundY - h * 0.45} L ${x + h * 0.32} ${groundY - 8} L ${x - h * 0.32} ${groundY - 8} L ${x - h * 0.14} ${groundY - h * 0.45} L ${x - h * 0.24} ${groundY - h * 0.45} Z" fill="#0c121d" />`;
  const pines = hero
    ? [pine(40, 150), pine(96, 196), pine(138, 124), pine(668, 150), pine(710, 214), pine(766, 140)].join('')
    : '';

  const dimY = 424;
  const totalWidthLabel = `${formatMm(widthMm)} мм`;
  const heightDimX = Math.min(736, houseX + houseW + 26);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" class="bp-facade" viewBox="${hero ? '0 130 800 270' : compact ? '80 105 640 365' : '0 0 800 500'}" preserveAspectRatio="xMidY${hero ? 'Max slice' : 'Mid meet'}" role="img" aria-label="${hero ? 'Вечерний фасад модульного дома с террасой и панорамными окнами' : `Фасад: ${mod.title}, ${formatMm(widthMm)} на ${formatMm(depthMm)} мм, отделка «${facade.name}»`}">
      <defs>
        <linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}" />
          <stop offset="100%" stop-color="${skyBottom}" />
        </linearGradient>
        <linearGradient id="${uid}-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#c9d8e4" />
          <stop offset="55%" stop-color="#9cb5c9" />
          <stop offset="100%" stop-color="#7c98ae" />
        </linearGradient>
        <linearGradient id="${uid}-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="60%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#b45309" />
        </linearGradient>
      </defs>

      <!-- Sky & Ground -->
      <rect x="-800" y="-200" width="2400" height="700" fill="url(#${uid}-sky)" />
      ${skyAccent}
      <rect x="-800" y="${groundY}" width="2400" height="${500 - groundY}" fill="${groundColor}" />
      <line x1="-800" y1="${groundY}" x2="1600" y2="${groundY}" stroke="${lineColor}" stroke-width="1.2" />

      ${pines}

      <!-- Rear L-wing if XL -->
      ${lWingSvg}

      <!-- Sauna Chimney -->
      ${saunaSvg}

      <!-- Solar Panels -->
      ${solarPanels.join('')}

      <!-- Main Roof Overhang -->
      <rect x="${houseX - 14}" y="${houseTopY - 12}" width="${houseW + 28}" height="12" fill="${facade.trimColor}" />

      <!-- Main House Body -->
      <rect x="${houseX}" y="${houseTopY}" width="${houseW}" height="${houseH}" fill="${facade.wallColor}" stroke="${facade.trimColor}" stroke-width="2" />
      ${claddingLines.join('')}

      <!-- Windows & Door -->
      ${baysSvg.join('')}

      <!-- Terrace / Foundation -->
      ${terraceSvg}

      ${hero ? '' : `
      <!-- Architectural Dimension Lines (Width) -->
      <g stroke="${lineColor}" stroke-width="1">
        <line x1="${houseX}" y1="${groundY + 18}" x2="${houseX}" y2="${dimY + 8}" stroke-dasharray="3 3" />
        <line x1="${houseX + houseW}" y1="${groundY + 18}" x2="${houseX + houseW}" y2="${dimY + 8}" stroke-dasharray="3 3" />
        <line x1="${houseX}" y1="${dimY}" x2="${houseX + houseW}" y2="${dimY}" />
        <line x1="${houseX - 4}" y1="${dimY + 4}" x2="${houseX + 4}" y2="${dimY - 4}" stroke-width="1.5" />
        <line x1="${houseX + houseW - 4}" y1="${dimY + 4}" x2="${houseX + houseW + 4}" y2="${dimY - 4}" stroke-width="1.5" />
      </g>
      <text x="${houseX + houseW / 2}" y="${dimY - 8}" text-anchor="middle" fill="${textColor}" font-family="Manrope, sans-serif" font-size="13" font-weight="600" class="bp-dim">${totalWidthLabel}</text>

      <!-- Height Dimension -->
      <g stroke="${lineColor}" stroke-width="1">
        <line x1="${heightDimX}" y1="${houseTopY - 12}" x2="${heightDimX}" y2="${houseBottomY}" />
        <line x1="${heightDimX - 5}" y1="${houseTopY - 12}" x2="${heightDimX + 5}" y2="${houseTopY - 12}" />
        <line x1="${heightDimX - 5}" y1="${houseBottomY}" x2="${heightDimX + 5}" y2="${houseBottomY}" />
      </g>
      <text x="${heightDimX + 8}" y="${houseTopY + houseH / 2}" fill="${textColor}" font-family="Manrope, sans-serif" font-size="12" class="bp-dim bp-minor">3 100</text>`}

    </svg>
  `.trim();
}

/**
 * Renders a crisp 2D architectural floorplan blueprint SVG with live widthMm x depthMm scaling,
 * proportional room areas, doors, optional sauna room, optional terrace decking, and glazing markers.
 */
export function renderFloorplanSVG(state, { compact = false } = {}) {
  const mod = getModuleById(state.moduleId);
  const { widthMm, depthMm } = clampDimensions(state.widthMm, state.depthMm, mod);
  const houseArea = computeHouseArea(widthMm, depthMm, mod.layout);

  const hasGlazing = state.options.includes('glazing');
  const hasTerrace = state.options.includes('terrace');
  const hasSauna = state.options.includes('sauna');
  const hasFloorHeat = state.options.includes('floorheat');

  const ink = '#1e293b';
  const accent = '#b85d38';
  const muted = '#556274';
  const glass = '#0284c7';

  // Continuously map widthMm (5000..15000) & depthMm (4000..10000) to SVG canvas
  const wRatio =
    (widthMm - DIMENSION_LIMITS.minWidthMm) /
    (DIMENSION_LIMITS.maxWidthMm - DIMENSION_LIMITS.minWidthMm);
  const dRatio =
    (depthMm - DIMENSION_LIMITS.minDepthMm) /
    (DIMENSION_LIMITS.maxDepthMm - DIMENSION_LIMITS.minDepthMm);

  const planW = Math.round(250 + wRatio * 300); // 250..550
  const maxPlanH = mod.id === 'xl96' ? 190 : hasTerrace ? 210 : 250;
  const minPlanH = 140;
  const planH = Math.round(minPlanH + dRatio * (maxPlanH - minPlanH));

  const x0 = Math.round((800 - planW) / 2) + 18;
  const wingH = mod.id === 'xl96' ? Math.round(74 + dRatio * 26) : 0;
  const extraBottom = mod.id === 'xl96' ? wingH : hasTerrace ? 72 : 0;
  const y0 = Math.max(88, Math.round((460 - (planH + extraBottom)) / 2) + 22);

  const fmtArea = (fraction) => `${(houseArea * fraction).toFixed(1)} м²`;

  let roomsSvg = '';
  if (mod.id === 's24') {
    const splitX = x0 + Math.round(planW * 0.64);
    const bathY = y0 + Math.round(planH * 0.56);
    roomsSvg = `
      <line x1="${splitX}" y1="${y0}" x2="${splitX}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${splitX}" y1="${bathY}" x2="${x0 + planW}" y2="${bathY}" stroke="${ink}" stroke-width="3" />
      <text class="bp-room" x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Гостиная-студия</text>
      <text class="bp-minor" x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="Manrope, sans-serif" font-size="11">${fmtArea(0.66)}</text>
      <text class="bp-room" x="${splitX + (x0 + planW - splitX) / 2}" y="${y0 + (bathY - y0) / 2 + 4}" text-anchor="middle" fill="${hasSauna ? accent : ink}" font-size="11.5" font-weight="600">${hasSauna ? 'С/У + Сауна' : 'Санузел'}</text>
      <text class="bp-room" x="${splitX + (x0 + planW - splitX) / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="600">Прихожая</text>
    `;
  } else if (mod.id === 'm48') {
    const splitX = x0 + Math.round(planW * 0.55);
    const rightW = x0 + planW - splitX;
    const bathY = y0 + Math.round(planH * 0.52);
    const saunaW = Math.round(rightW * 0.48);
    roomsSvg = `
      <line x1="${splitX}" y1="${y0}" x2="${splitX}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${splitX}" y1="${bathY}" x2="${x0 + planW}" y2="${bathY}" stroke="${ink}" stroke-width="3" />
      <text class="bp-room" x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="13.5" font-weight="700">Кухня-гостиная</text>
      <text class="bp-minor" x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="Manrope, sans-serif" font-size="11">${fmtArea(0.52)}</text>
      <text class="bp-room" x="${splitX + rightW / 2}" y="${y0 + (bathY - y0) / 2 - 2}" text-anchor="middle" fill="${ink}" font-size="12.5" font-weight="700">Спальня</text>
      <text class="bp-minor" x="${splitX + rightW / 2}" y="${y0 + (bathY - y0) / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="Manrope, sans-serif" font-size="10.5">${fmtArea(0.28)}</text>
      ${hasSauna
        ? `<line x1="${splitX + saunaW}" y1="${bathY}" x2="${splitX + saunaW}" y2="${y0 + planH}" stroke="${accent}" stroke-width="2.5" />
           <rect x="${splitX + 2}" y="${bathY + 2}" width="${saunaW - 4}" height="${y0 + planH - bathY - 4}" fill="${accent}" fill-opacity="0.12" />
           <text class="bp-room" x="${splitX + saunaW / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${accent}" font-size="11" font-weight="700">Сауна</text>
           <text class="bp-room" x="${splitX + saunaW + (rightW - saunaW) / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="11" font-weight="600">С/У</text>`
        : `<text class="bp-room" x="${splitX + rightW / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="600">Санузел · Холл</text>`}
    `;
  } else if (mod.id === 'l72') {
    const x1 = x0 + Math.round(planW * 0.32);
    const x2 = x0 + Math.round(planW * 0.68);
    const rightW = x0 + planW - x2;
    const midY = y0 + Math.round(planH * 0.52);
    const saunaW = Math.round(rightW * 0.5);
    roomsSvg = `
      <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${x2}" y1="${y0}" x2="${x2}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${x2}" y1="${midY}" x2="${x0 + planW}" y2="${midY}" stroke="${ink}" stroke-width="3" />
      <text class="bp-room" x="${x0 + (x1 - x0) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="700">Спальня 1</text>
      <text class="bp-minor" x="${x0 + (x1 - x0) / 2}" y="${y0 + planH / 2 + 13}" text-anchor="middle" fill="${muted}" font-family="Manrope, sans-serif" font-size="10.5">${fmtArea(0.24)}</text>
      <text class="bp-room" x="${x1 + (x2 - x1) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="12.5" font-weight="700">Гостиная</text>
      <text class="bp-minor" x="${x1 + (x2 - x1) / 2}" y="${y0 + planH / 2 + 13}" text-anchor="middle" fill="${muted}" font-family="Manrope, sans-serif" font-size="10.5">${fmtArea(0.39)}</text>
      <text class="bp-room" x="${x2 + rightW / 2}" y="${y0 + (midY - y0) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="700">Спальня 2</text>
      ${hasSauna
        ? `<rect x="${x2 + 2}" y="${midY + 2}" width="${saunaW - 4}" height="${y0 + planH - midY - 4}" fill="${accent}" fill-opacity="0.12" />
           <line x1="${x2 + saunaW}" y1="${midY}" x2="${x2 + saunaW}" y2="${y0 + planH}" stroke="${accent}" stroke-width="2.5" />
           <text class="bp-room" x="${x2 + saunaW / 2}" y="${midY + (y0 + planH - midY) / 2 + 4}" text-anchor="middle" fill="${accent}" font-size="10.5" font-weight="700">Сауна</text>
           <text class="bp-room" x="${x2 + saunaW + (rightW - saunaW) / 2}" y="${midY + (y0 + planH - midY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="10.5" font-weight="600">С/У</text>`
        : `<text class="bp-room" x="${x2 + rightW / 2}" y="${midY + (y0 + planH - midY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="11" font-weight="600">С/У · Холл</text>`}
    `;
  } else {
    // XL96 L-shape
    const wingW = Math.round(planW * 0.34);
    const x1 = x0 + wingW;
    const x2 = x0 + Math.round(planW * 0.69);
    roomsSvg = `
      <rect x="${x0}" y="${y0 + planH}" width="${wingW}" height="${wingH}" fill="#ffffff" stroke="${ink}" stroke-width="5" />
      <line x1="${x0 + 3}" y1="${y0 + planH}" x2="${x0 + wingW - 3}" y2="${y0 + planH}" stroke="#ffffff" stroke-width="6" />
      <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${x2}" y1="${y0}" x2="${x2}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <text class="bp-room" x="${x0 + wingW / 2}" y="${y0 + planH / 2}" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="700">Мастер-спальня</text>
      <text class="bp-room" x="${x0 + wingW / 2}" y="${y0 + planH + wingH / 2 + 4}" text-anchor="middle" fill="${hasSauna ? accent : ink}" font-size="11" font-weight="700">${hasSauna ? 'SPA + Сауна' : 'Кабинет'}</text>
      <text class="bp-room" x="${x1 + (x2 - x1) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="12.5" font-weight="700">Гостиная</text>
      <text class="bp-minor" x="${x1 + (x2 - x1) / 2}" y="${y0 + planH / 2 + 13}" text-anchor="middle" fill="${muted}" font-family="Manrope, sans-serif" font-size="10.5">${fmtArea(0.36)}</text>
      <text class="bp-room" x="${x2 + (x0 + planW - x2) / 2}" y="${y0 + planH / 2}" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="700">Спальня 2</text>
    `;
  }

  // Optional Terrace extension below main block
  const wingOffset = mod.id === 'xl96' ? Math.round(planW * 0.34) + 5 : 0;
  const terraceX = x0 + wingOffset;
  const terraceW = planW - wingOffset;
  const terraceY = y0 + planH + 4;
  const terraceH = 66;
  const terraceLines = [];
  if (hasTerrace) {
    for (let ty = terraceY + 10; ty < terraceY + terraceH; ty += 10) {
      terraceLines.push(`<line x1="${terraceX}" y1="${ty}" x2="${terraceX + terraceW}" y2="${ty}" stroke="#b89872" stroke-width="1" />`);
    }
  }
  const terraceSvg = hasTerrace
    ? `
      <g>
        <rect x="${terraceX}" y="${terraceY}" width="${terraceW}" height="${terraceH}" fill="#f5ede1" stroke="#8a6845" stroke-width="2" stroke-dasharray="6 3" />
        ${terraceLines.join('')}
        <text x="${terraceX + terraceW / 2}" y="${terraceY + terraceH / 2 + 4}" text-anchor="middle" fill="#6b4d2e" font-family="Manrope, sans-serif" font-size="11" font-weight="700" class="bp-room">ТЕРРАСА · 18 м²</text>
      </g>
    `
    : '';

  const glazingSvg = hasGlazing
    ? `<line x1="${x0 + 20}" y1="${y0 + planH}" x2="${x0 + planW - 20}" y2="${y0 + planH}" stroke="${glass}" stroke-width="7" />`
    : '';

  const floorHeatSvg = hasFloorHeat
    ? `<path d="M ${x0 + 22} ${y0 + 22} h 48 v 12 h -48 v 12 h 48" fill="none" stroke="${accent}" stroke-width="1.4" stroke-opacity="0.45" />`
    : '';

  const totalPlanDepthPx = planH + wingH;
  // На телефоне кадрируем по самому плану, чтобы подписи читались
  const viewBox = compact
    ? `${x0 - 48} ${y0 - 62} ${planW + 66} ${planH + Math.max(wingH, hasTerrace ? 72 : 0) + 80}`
    : '0 0 800 500';

  return `
    <svg xmlns="http://www.w3.org/2000/svg" class="bp-plan" viewBox="${viewBox}" role="img" aria-label="2D-планировка ${mod.title} ${formatMm(widthMm)}x${formatMm(depthMm)} мм">
      <defs>
        <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#d9d2c5" stroke-width="0.7" />
        </pattern>
      </defs>

      <!-- Architectural Blueprint Paper -->
      <rect x="-400" y="-250" width="1600" height="1000" fill="#faf8f3" />
      <rect x="-400" y="-260" width="1600" height="1020" fill="url(#bpGrid)" />

      <!-- Main Outer Walls -->
      <rect x="${x0}" y="${y0}" width="${planW}" height="${planH}" fill="#ffffff" stroke="${ink}" stroke-width="5" />

      <!-- Rooms & Partitions -->
      ${roomsSvg}
      ${floorHeatSvg}
      ${glazingSvg}
      ${terraceSvg}

      <!-- Top Width Dimension -->
      <g stroke="${muted}" stroke-width="1">
        <line x1="${x0}" y1="${y0 - 26}" x2="${x0 + planW}" y2="${y0 - 26}" />
        <line x1="${x0}" y1="${y0 - 34}" x2="${x0}" y2="${y0 - 8}" />
        <line x1="${x0 + planW}" y1="${y0 - 34}" x2="${x0 + planW}" y2="${y0 - 8}" />
      </g>
      <text x="${x0 + planW / 2}" y="${y0 - 32}" text-anchor="middle" fill="${ink}" font-family="Manrope, sans-serif" font-size="13" font-weight="600" class="bp-dim">${formatMm(widthMm)} мм</text>

      <!-- Left Depth Dimension -->
      <g stroke="${muted}" stroke-width="1">
        <line x1="${x0 - 26}" y1="${y0}" x2="${x0 - 26}" y2="${y0 + totalPlanDepthPx}" />
        <line x1="${x0 - 34}" y1="${y0}" x2="${x0 - 10}" y2="${y0}" />
        <line x1="${x0 - 34}" y1="${y0 + totalPlanDepthPx}" x2="${x0 - 10}" y2="${y0 + totalPlanDepthPx}" />
      </g>
      <text x="${x0 - 36}" y="${y0 + totalPlanDepthPx / 2}" text-anchor="end" fill="${ink}" font-family="Manrope, sans-serif" font-size="13" font-weight="600" class="bp-dim bp-minor">${formatMm(depthMm)} мм</text>

      <!-- Legend -->
      <text class="bp-minor" x="32" y="476" fill="${muted}" font-family="Manrope, sans-serif" font-size="11">
        ${hasGlazing ? '■ СИНИЙ КОНТУР: ПАНОРАМНОЕ ОСТЕКЛЕНИЕ  ' : ''}${hasFloorHeat ? '■ ТЁПЛЫЙ ПОЛ: АКТИВЕН  ' : ''}${hasSauna ? '■ САУНА: ВКЛЮЧЕНА' : ''}
      </text>
    </svg>
  `.trim();
}
