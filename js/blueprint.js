import { getModuleById, getFacadeById, formatMm } from './data.js';

/**
 * Renders an architectural facade elevation SVG reacting to:
 * - module preset (width, number of bays, L-shape wing)
 * - facade finish (wallColor, grainColor, trimColor)
 * - options (glazing, terrace, sauna, solar, smarthome)
 * - time of day ('day' | 'night')
 */
export function renderFacadeSVG(state) {
  const mod = getModuleById(state.moduleId);
  const facade = getFacadeById(state.facadeId);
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
  const glassFill = isNight ? 'url(#warmGlow)' : 'url(#dayGlass)';
  const glassStroke = isNight ? '#0f172a' : facade.trimColor;

  // House body dimensions in SVG coordinate space (800 x 500)
  const bayCount = mod.id === 's24' ? 1 : mod.id === 'm48' ? 2 : 3;
  const isLShape = mod.id === 'xl96';
  const houseW = bayCount === 1 ? 260 : bayCount === 2 ? 400 : 510;
  const houseH = 152;
  const groundY = 368;
  const terraceH = hasTerrace ? 18 : 0;
  const houseBottomY = groundY - terraceH;
  const houseTopY = houseBottomY - houseH;
  const houseX = Math.round((800 - houseW) / 2);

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
    const padX = hasGlazing ? 14 : 28;
    const winW = bayWidth - padX * 2;
    const winTop = hasGlazing ? houseTopY + 18 : houseTopY + 34;
    const winH = hasGlazing ? houseH - 22 : 76;

    // Entrance door in the rightmost bay for 1/2/3 modules
    if (i === bayCount - 1) {
      const doorW = 46;
      const doorH = 114;
      const doorX = bx + bayWidth - doorW - 22;
      const doorY = houseBottomY - doorH;
      const sideWinW = Math.max(44, doorX - (bx + padX) - 14);

      baysSvg.push(`
        <rect x="${bx + padX}" y="${winTop}" width="${sideWinW}" height="${winH}" fill="${glassFill}" stroke="${glassStroke}" stroke-width="3" />
        ${hasGlazing ? `<line x1="${bx + padX + sideWinW / 2}" y1="${winTop}" x2="${bx + padX + sideWinW / 2}" y2="${winTop + winH}" stroke="${glassStroke}" stroke-width="2" />` : ''}
        <rect x="${doorX}" y="${doorY}" width="${doorW}" height="${doorH}" fill="${facade.trimColor}" stroke="#111111" stroke-width="2" />
        <rect x="${doorX + 10}" y="${doorY + 12}" width="${doorW - 20}" height="46" fill="${glassFill}" stroke="#111111" stroke-width="1.5" />
        <circle cx="${doorX + 8}" cy="${doorY + 66}" r="2.2" fill="#d4af37" />
        ${isNight ? `<circle cx="${doorX - 10}" cy="${doorY + 24}" r="3.5" fill="#fbbf24" /><circle cx="${doorX - 10}" cy="${doorY + 24}" r="14" fill="#fbbf24" fill-opacity="0.22" />` : ''}
      `);
    } else {
      baysSvg.push(`
        <rect x="${bx + padX}" y="${winTop}" width="${winW}" height="${winH}" fill="${glassFill}" stroke="${glassStroke}" stroke-width="3" />
        <line x1="${bx + padX + winW / 2}" y1="${winTop}" x2="${bx + padX + winW / 2}" y2="${winTop + winH}" stroke="${glassStroke}" stroke-width="2.2" />
        ${hasGlazing ? `<line x1="${bx + padX}" y1="${winTop + winH * 0.25}" x2="${bx + padX + winW}" y2="${winTop + winH * 0.25}" stroke="${glassStroke}" stroke-width="1.5" stroke-opacity="0.7" />` : ''}
      `);
    }

    // Module seam divider
    if (i > 0) {
      baysSvg.push(
        `<line x1="${bx}" y1="${houseTopY}" x2="${bx}" y2="${houseBottomY}" stroke="${facade.trimColor}" stroke-width="2.5" stroke-opacity="0.8" />`
      );
    }
  }

  // Optional L-shape recessed rear wing for XL 96
  const lWingSvg = isLShape
    ? `
      <g>
        <rect x="${houseX - 78}" y="${houseTopY + 18}" width="78" height="${houseH - 18}" fill="${facade.wallColor}" stroke="${facade.trimColor}" stroke-width="2" opacity="0.92" />
        <rect x="${houseX - 84}" y="${houseTopY + 10}" width="84" height="10" fill="${facade.trimColor}" />
        <rect x="${houseX - 62}" y="${houseTopY + 42}" width="44" height="${hasGlazing ? houseH - 46 : 64}" fill="${glassFill}" stroke="${glassStroke}" stroke-width="2.5" />
      </g>
    `
    : '';

  // Optional Sauna chimney / steam vent accent
  const saunaSvg = hasSauna
    ? `
      <g>
        <rect x="${houseX + 36}" y="${houseTopY - 46}" width="16" height="36" fill="#2b2d30" stroke="#141517" stroke-width="1.5" />
        <rect x="${houseX + 32}" y="${houseTopY - 50}" width="24" height="5" fill="#171717" />
        <path d="M ${houseX + 44} ${houseTopY - 54} Q ${houseX + 50} ${houseTopY - 68} ${houseX + 42} ${houseTopY - 82}" fill="none" stroke="${isNight ? '#94a3b8' : '#a8a29e'}" stroke-width="2" stroke-linecap="round" stroke-opacity="0.6" />
      </g>
    `
    : '';

  // Optional Solar Panels on roof
  const solarPanels = [];
  if (hasSolar) {
    const panelCount = bayCount === 1 ? 3 : bayCount === 2 ? 5 : 6;
    const totalPW = panelCount * 46;
    const startX = houseX + houseW - totalPW - 26;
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
        <rect x="${houseX - 28}" y="${houseBottomY}" width="${houseW + 56}" height="${terraceH}" fill="#b38252" stroke="#5e4124" stroke-width="1.5" />
        <line x1="${houseX - 28}" y1="${houseBottomY + 6}" x2="${houseX + houseW + 28}" y2="${houseBottomY + 6}" stroke="#7d5832" stroke-width="1" />
        <line x1="${houseX - 28}" y1="${houseBottomY + 12}" x2="${houseX + houseW + 28}" y2="${houseBottomY + 12}" stroke="#7d5832" stroke-width="1" />
        <!-- Steps -->
        <rect x="${houseX + houseW - 84}" y="${houseBottomY + 6}" width="72" height="12" fill="#9e6f42" stroke="#5e4124" stroke-width="1.2" />
        ${isNight ? `
          <rect x="${houseX - 20}" y="${houseBottomY + 2}" width="${houseW + 40}" height="2" fill="#fbbf24" fill-opacity="0.75" />
          <circle cx="${houseX - 18}" cy="${houseBottomY - 2}" r="2.5" fill="#fde68a" />
          <circle cx="${houseX + houseW + 18}" cy="${houseBottomY - 2}" r="2.5" fill="#fde68a" />
        ` : ''}
      </g>
    `
    : `
      <!-- Screw-pile foundation supports -->
      <rect x="${houseX + 20}" y="${houseBottomY}" width="10" height="8" fill="#3a3d42" />
      <rect x="${houseX + houseW / 2 - 5}" y="${houseBottomY}" width="10" height="8" fill="#3a3d42" />
      <rect x="${houseX + houseW - 30}" y="${houseBottomY}" width="10" height="8" fill="#3a3d42" />
    `;

  // Night stars / day architectural sun mark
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

  // Smart home indicator badge on drawing
  const smartBadge = hasSmart
    ? `<text x="768" y="476" text-anchor="end" fill="${lineColor}" font-family="'JetBrains Mono', monospace" font-size="11">SMART CLIMATE: ON</text>`
    : '';

  const dimY = 424;
  const totalWidthLabel = `${formatMm(mod.widthMm)} мм`;

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="Фасад дома ${mod.title}">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}" />
          <stop offset="100%" stop-color="${skyBottom}" />
        </linearGradient>
        <linearGradient id="dayGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#c9d8e4" />
          <stop offset="55%" stop-color="#9cb5c9" />
          <stop offset="100%" stop-color="#7c98ae" />
        </linearGradient>
        <linearGradient id="warmGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="60%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#b45309" />
        </linearGradient>
      </defs>

      <!-- Sky & Ground -->
      <rect width="800" height="500" fill="url(#skyGrad)" />
      ${skyAccent}
      <rect x="0" y="${groundY}" width="800" height="${500 - groundY}" fill="${groundColor}" />
      <line x1="0" y1="${groundY}" x2="800" y2="${groundY}" stroke="${lineColor}" stroke-width="1.2" />

      <!-- Architectural technical border & title tag -->
      <text x="32" y="34" fill="${lineColor}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600">ФАСАД // ${mod.code} · ${facade.name.toUpperCase()}</text>
      <text x="768" y="34" text-anchor="end" fill="${lineColor}" font-family="'JetBrains Mono', monospace" font-size="11">${isNight ? 'РЕЖИМ: ВЕЧЕР' : 'РЕЖИМ: ДЕНЬ'}</text>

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

      <!-- Architectural Dimension Lines (Width) -->
      <g stroke="${lineColor}" stroke-width="1">
        <line x1="${houseX}" y1="${groundY + 18}" x2="${houseX}" y2="${dimY + 8}" stroke-dasharray="3 3" />
        <line x1="${houseX + houseW}" y1="${groundY + 18}" x2="${houseX + houseW}" y2="${dimY + 8}" stroke-dasharray="3 3" />
        <line x1="${houseX}" y1="${dimY}" x2="${houseX + houseW}" y2="${dimY}" />
        <line x1="${houseX - 4}" y1="${dimY + 4}" x2="${houseX + 4}" y2="${dimY - 4}" stroke-width="1.5" />
        <line x1="${houseX + houseW - 4}" y1="${dimY + 4}" x2="${houseX + houseW + 4}" y2="${dimY - 4}" stroke-width="1.5" />
      </g>
      <text x="${houseX + houseW / 2}" y="${dimY - 8}" text-anchor="middle" fill="${textColor}" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="600">${totalWidthLabel}</text>

      <!-- Height Dimension -->
      <g stroke="${lineColor}" stroke-width="1">
        <line x1="${houseX + houseW + 34}" y1="${houseTopY - 12}" x2="${houseX + houseW + 34}" y2="${houseBottomY}" />
        <line x1="${houseX + houseW + 28}" y1="${houseTopY - 12}" x2="${houseX + houseW + 40}" y2="${houseTopY - 12}" />
        <line x1="${houseX + houseW + 28}" y1="${houseBottomY}" x2="${houseX + houseW + 40}" y2="${houseBottomY}" />
      </g>
      <text x="${houseX + houseW + 44}" y="${houseTopY + houseH / 2}" fill="${textColor}" font-family="'JetBrains Mono', monospace" font-size="11">3 100 мм</text>

      <!-- Footer Specs -->
      <text x="32" y="476" fill="${lineColor}" font-family="'JetBrains Mono', monospace" font-size="11">МАСШТАБ 1:100 · ${hasGlazing ? 'ПАНОРАМНОЕ ОСТЕКЛЕНИЕ' : 'СТАНДАРТНЫЕ ОКНА'}${hasTerrace ? ' · ТЕРРАСА 18 М²' : ''}</text>
      ${smartBadge}
    </svg>
  `.trim();
}

/**
 * Renders a crisp 2D architectural floorplan blueprint SVG with millimeter dimensions,
 * rooms, doors, optional sauna room, optional terrace decking, and panoramic glass wall markers.
 */
export function renderFloorplanSVG(state) {
  const mod = getModuleById(state.moduleId);
  const hasGlazing = state.options.includes('glazing');
  const hasTerrace = state.options.includes('terrace');
  const hasSauna = state.options.includes('sauna');
  const hasFloorHeat = state.options.includes('floorheat');

  const ink = '#1e293b';
  const accent = '#b85d38';
  const muted = '#64748b';
  const glass = '#0284c7';

  // Plan geometry in SVG space (800 x 500)
  let planW = 360;
  let planH = 220;
  if (mod.id === 's24') {
    planW = 320;
    planH = 210;
  } else if (mod.id === 'm48') {
    planW = 420;
    planH = 240;
  } else if (mod.id === 'l72') {
    planW = 540;
    planH = 230;
  } else if (mod.id === 'xl96') {
    planW = 540;
    planH = 210;
  }

  const x0 = Math.round((800 - planW) / 2);
  const y0 = mod.id === 'xl96' ? 92 : hasTerrace ? 92 : 126;

  // Room partitions per layout
  let roomsSvg = '';
  if (mod.id === 's24') {
    const splitX = x0 + Math.round(planW * 0.64);
    const bathY = y0 + Math.round(planH * 0.56);
    roomsSvg = `
      <line x1="${splitX}" y1="${y0}" x2="${splitX}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${splitX}" y1="${bathY}" x2="${x0 + planW}" y2="${bathY}" stroke="${ink}" stroke-width="3" />
      <text x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Гостиная-студия</text>
      <text x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">16.2 м²</text>
      <text x="${splitX + (x0 + planW - splitX) / 2}" y="${y0 + (bathY - y0) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">${hasSauna ? 'С/У + Сауна' : 'Санузел'}</text>
      <text x="${splitX + (x0 + planW - splitX) / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">Прихожая</text>
    `;
  } else if (mod.id === 'm48') {
    const splitX = x0 + Math.round(planW * 0.55);
    const bathY = y0 + Math.round(planH * 0.52);
    roomsSvg = `
      <line x1="${splitX}" y1="${y0}" x2="${splitX}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${splitX}" y1="${bathY}" x2="${x0 + planW}" y2="${bathY}" stroke="${ink}" stroke-width="3" />
      <text x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="14" font-weight="700">Кухня-гостиная</text>
      <text x="${x0 + (splitX - x0) / 2}" y="${y0 + planH / 2 + 15}" text-anchor="middle" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">24.8 м²</text>
      <text x="${splitX + (x0 + planW - splitX) / 2}" y="${y0 + (bathY - y0) / 2 - 2}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Спальня</text>
      <text x="${splitX + (x0 + planW - splitX) / 2}" y="${y0 + (bathY - y0) / 2 + 15}" text-anchor="middle" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">13.4 м²</text>
      ${hasSauna
        ? `<line x1="${splitX + 86}" y1="${bathY}" x2="${splitX + 86}" y2="${y0 + planH}" stroke="${accent}" stroke-width="2.5" />
           <rect x="${splitX + 2}" y="${bathY + 2}" width="82" height="${y0 + planH - bathY - 4}" fill="${accent}" fill-opacity="0.12" />
           <text x="${splitX + 43}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${accent}" font-size="12" font-weight="700">Сауна</text>
           <text x="${splitX + 86 + (x0 + planW - splitX - 86) / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">С/У</text>`
        : `<text x="${splitX + (x0 + planW - splitX) / 2}" y="${bathY + (y0 + planH - bathY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">Санузел и холл</text>`}
    `;
  } else if (mod.id === 'l72') {
    const x1 = x0 + 180;
    const x2 = x0 + 370;
    const midY = y0 + Math.round(planH * 0.52);
    roomsSvg = `
      <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${x2}" y1="${y0}" x2="${x2}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${x2}" y1="${midY}" x2="${x0 + planW}" y2="${midY}" stroke="${ink}" stroke-width="3" />
      <text x="${x0 + 90}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Спальня 1</text>
      <text x="${x0 + 90}" y="${y0 + planH / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">16.5 м²</text>
      <text x="${x1 + 95}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="14" font-weight="700">Кухня-гостиная</text>
      <text x="${x1 + 95}" y="${y0 + planH / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">28.0 м²</text>
      <text x="${x2 + 85}" y="${y0 + (midY - y0) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Спальня 2</text>
      ${hasSauna
        ? `<rect x="${x2 + 2}" y="${midY + 2}" width="82" height="${y0 + planH - midY - 4}" fill="${accent}" fill-opacity="0.12" />
           <line x1="${x2 + 84}" y1="${midY}" x2="${x2 + 84}" y2="${y0 + planH}" stroke="${accent}" stroke-width="2.5" />
           <text x="${x2 + 43}" y="${midY + (y0 + planH - midY) / 2 + 4}" text-anchor="middle" fill="${accent}" font-size="12" font-weight="700">Сауна</text>
           <text x="${x2 + 126}" y="${midY + (y0 + planH - midY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">С/У</text>`
        : `<text x="${x2 + 85}" y="${midY + (y0 + planH - midY) / 2 + 4}" text-anchor="middle" fill="${ink}" font-size="12" font-weight="600">Санузел · Холл</text>`}
    `;
  } else {
    // XL96 L-shape
    const x1 = x0 + 185;
    const x2 = x0 + 375;
    const wingW = 185;
    const wingH = 104;
    roomsSvg = `
      <rect x="${x0}" y="${y0 + planH}" width="${wingW}" height="${wingH}" fill="#ffffff" stroke="${ink}" stroke-width="5" />
      <line x1="${x0 + 3}" y1="${y0 + planH}" x2="${x0 + wingW - 3}" y2="${y0 + planH}" stroke="#ffffff" stroke-width="6" />
      <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <line x1="${x2}" y1="${y0}" x2="${x2}" y2="${y0 + planH}" stroke="${ink}" stroke-width="3" />
      <text x="${x0 + 92}" y="${y0 + planH / 2}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Мастер-спальня</text>
      <text x="${x0 + 92}" y="${y0 + planH + wingH / 2 + 4}" text-anchor="middle" fill="${hasSauna ? accent : ink}" font-size="13" font-weight="700">${hasSauna ? 'SPA-зона + Сауна' : 'Кабинет / Гостевая'}</text>
      <text x="${x1 + 95}" y="${y0 + planH / 2 - 4}" text-anchor="middle" fill="${ink}" font-size="14" font-weight="700">Кухня-гостиная</text>
      <text x="${x1 + 95}" y="${y0 + planH / 2 + 14}" text-anchor="middle" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">34.0 м²</text>
      <text x="${x2 + 82}" y="${y0 + planH / 2}" text-anchor="middle" fill="${ink}" font-size="13" font-weight="700">Спальня 2 + С/У</text>
    `;
  }

  // Optional Terrace extension below main block
  const terraceX = mod.id === 'xl96' ? x0 + 190 : x0;
  const terraceW = mod.id === 'xl96' ? planW - 190 : planW;
  const terraceY = y0 + planH + 4;
  const terraceH = 74;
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
        <text x="${terraceX + terraceW / 2}" y="${terraceY + terraceH / 2 + 5}" text-anchor="middle" fill="#6b4d2e" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="700">ТЕРРАСА ИЗ ЛИСТВЕННИЦЫ · 18 м²</text>
      </g>
    `
    : '';

  // Panoramic glazing markers along bottom wall
  const glazingSvg = hasGlazing
    ? `<line x1="${x0 + 24}" y1="${y0 + planH}" x2="${x0 + planW - 24}" y2="${y0 + planH}" stroke="${glass}" stroke-width="7" />`
    : '';

  // Radiant floor heating subtle wave overlay
  const floorHeatSvg = hasFloorHeat
    ? `<path d="M ${x0 + 26} ${y0 + 26} h 54 v 14 h -54 v 14 h 54" fill="none" stroke="${accent}" stroke-width="1.4" stroke-opacity="0.45" />`
    : '';

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="2D-планировка ${mod.title}">
      <defs>
        <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#d9d2c5" stroke-width="0.7" />
        </pattern>
      </defs>

      <!-- Architectural Blueprint Paper -->
      <rect width="800" height="500" fill="#faf8f3" />
      <rect width="800" height="500" fill="url(#bpGrid)" />

      <!-- Header -->
      <text x="32" y="34" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600">ПЛАНИРОВКА 2D // ${mod.code} · ${mod.area} М²${hasTerrace ? ' + 18 М² ТЕРРАСА' : ''}</text>
      <text x="768" y="34" text-anchor="end" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">РАЗМЕРЫ В ММ</text>

      <!-- Main Outer Walls -->
      <rect x="${x0}" y="${y0}" width="${planW}" height="${planH}" fill="#ffffff" stroke="${ink}" stroke-width="5" />

      <!-- Rooms & Partitions -->
      ${roomsSvg}
      ${floorHeatSvg}
      ${glazingSvg}
      ${terraceSvg}

      <!-- Top Width Dimension -->
      <g stroke="${muted}" stroke-width="1">
        <line x1="${x0}" y1="${y0 - 30}" x2="${x0 + planW}" y2="${y0 - 30}" />
        <line x1="${x0}" y1="${y0 - 38}" x2="${x0}" y2="${y0 - 10}" />
        <line x1="${x0 + planW}" y1="${y0 - 38}" x2="${x0 + planW}" y2="${y0 - 10}" />
      </g>
      <text x="${x0 + planW / 2}" y="${y0 - 36}" text-anchor="middle" fill="${ink}" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="600">${formatMm(mod.widthMm)} мм</text>

      <!-- Left Depth Dimension -->
      <g stroke="${muted}" stroke-width="1">
        <line x1="${x0 - 32}" y1="${y0}" x2="${x0 - 32}" y2="${y0 + planH}" />
        <line x1="${x0 - 40}" y1="${y0}" x2="${x0 - 12}" y2="${y0}" />
        <line x1="${x0 - 40}" y1="${y0 + planH}" x2="${x0 - 12}" y2="${y0 + planH}" />
      </g>
      <text x="${x0 - 42}" y="${y0 + planH / 2}" text-anchor="end" fill="${ink}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600">${formatMm(mod.depthMm)} мм</text>

      <!-- Legend -->
      <text x="32" y="476" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="11">
        ${hasGlazing ? '■ СИНИЙ КОНТУР: ПАНОРАМНОЕ ОСТЕКЛЕНИЕ  ' : ''}${hasFloorHeat ? '■ ТЁПЛЫЙ ПОЛ: АКТИВЕН  ' : ''}${hasSauna ? '■ САУНА: ВКЛЮЧЕНА' : ''}
      </text>
    </svg>
  `.trim();
}
