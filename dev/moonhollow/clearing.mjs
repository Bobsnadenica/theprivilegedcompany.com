// The horizon has a minimum width, so portrait views crop the distant hills
// without squeezing the houses. The meadow and foreground fill the viewport.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const use = (id, x, y, scale = 1) =>
  `<use href="#glade-${id}" transform="translate(${x} ${y}) scale(${scale})"/>`;

const sky = `<svg class="glade-sky" viewBox="0 0 1600 350" preserveAspectRatio="none">
  <defs>
    <g id="glade-cloud" fill="var(--cloud)">
      <path d="M0 0Q17-17 62-18Q80-53 121-47C151-116 250-92 255-44Q293-45 301-21Q352-27 393 0Z"/>
      <path opacity=".6" d="M0 0H393L341 6H252L263 12H115L142 6H66ZM46-29H4Q25-43 46-29Z"/>
    </g>
    <path id="glade-star" d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8"/>
  </defs>
  <g class="glade-stars" fill="#fff7d4">
    ${repeat(58, (i) => `<circle cx="${(i * 197) % 1600}" cy="${(i * 71) % 203}" r="${[1, 1.8, 1.25][i % 3]}"/>`)}
    <g class="glade-twinkle">${repeat(12, (i) => use('star', 56 + i * 136, 25 + ((i * 97) % 125), i % 2 ? 0.6 : 1))}</g>
  </g>
</svg>
<div class="glade-orb"></div>
<svg class="glade-sky" viewBox="0 0 1600 350" preserveAspectRatio="none">
  <g class="glade-clouds">
    ${use('cloud', -155, 151, 0.91)}${use('cloud', 270, 99, 0.32)}
    ${use('cloud', 470, 158, 0.57)}${use('cloud', 891, 115, 0.9)}
    ${use('cloud', 1303, 82, 0.33)}${use('cloud', 1450, 152, 0.82)}
  </g>
</svg>`;

const village = `<svg class="glade-village" viewBox="0 0 1600 350" preserveAspectRatio="none">
  <defs>
    <g id="glade-fir">
      <path d="M-5 0L-3-31H4L6 0Z" fill="var(--pine)"/>
      <path d="M0-161Q-8-134-24-115L-13-117Q-25-94-35-85L-19-88Q-29-69-41-57L-25-60Q-35-39-51-26Q-11-15 0-19Q19-17 49-27Q37-40 24-60L41-56Q29-72 19-89L34-86Q24-99 14-118L24-114Q6-139 0-161Z"/>
      <path fill="#141638" opacity=".21" d="M0-161L-4-109L7-115L-4-79L8-83L-5-49L10-53L-7-18Q19-17 49-27Q37-40 24-60L41-56Q29-72 19-89L34-86Q24-99 14-118L24-114Q6-139 0-161Z"/>
    </g>
    <radialGradient id="glade-windowlight">
      <stop stop-color="#ffad52" stop-opacity=".5"/><stop offset="1" stop-color="#ffad52" stop-opacity="0"/>
    </radialGradient>
    <g id="glade-house">
      <path fill="var(--wall)" d="M-59 0V-67L-23-110L58-61V0Z"/>
      <path fill="#211538" opacity=".26" d="M12-63H58V0H12ZM-58-54L-23-94L12-54V-69L-23-109L-58-70Z"/>
      <path fill="var(--beam)" d="M29-87V-119H45V-87ZM26-125H48V-117H26ZM-59-52H58V-47H-59ZM-36 0V-24Q-36-46-13-35Q-9-33-9-24V0ZM-59-46H-54V0H-59ZM9-46H14V0H9Z"/>
      <path fill="var(--shingle,var(--roof))" d="M-71-62L-25-118H31L72-62H13L-24-105L-60-62Z"/>
      <path fill="#fff2b0" opacity=".39" d="M-71-62L-25-118H31L34-114H-23L-65-62Z"/>
      <path fill="var(--beam)" d="M-69-62L-24-115L20-64H71V-58H16L-24-105L-62-58Z"/>
      <g fill="var(--window)">
        <circle cx="-24" cy="-72" r="8"/>
        <path d="M-50-35H-40V-17H-50ZM-4-35H5V-17H-4ZM21-35H33V-17H21ZM40-35H52V-17H40Z"/>
      </g>
      <ellipse class="glade-glow" cx="30" cy="-27" rx="50" ry="43" fill="url(#glade-windowlight)"/>
      <path stroke="var(--beam)" stroke-width="2.5" d="M-24-80V-64M-32-72H-16M-51-28H7M20-28H53"/>
    </g>
    <g id="glade-tower">
      <path fill="var(--wall)" d="M-22 0V-144H22V0Z"/>
      <path fill="var(--beam)" d="M-25-80H25V-73H-25ZM-25-144H25V-135H-25ZM-10-19V-52Q0-72 10-52V-19Z"/>
      <path fill="var(--roof)" d="M0-215Q-9-170-33-141H33Q9-169 0-215"/>
      <path fill="#13163f" opacity=".23" d="M5-213L5-145H15V0H22V-141H33Q9-169 5-213"/>
      <path fill="var(--pennant)" d="M0-209V-236Q12-242 31-231L19-227L28-219Q12-226 3-221V-209Z"/>
      <circle cy="-107" r="18" fill="#ffe5a0" stroke="var(--beam)" stroke-width="4"/>
      <path class="glade-dial" d="M0-119V-107L8-103" fill="none" stroke="var(--beam)" stroke-width="3"/>
    </g>
  </defs>
  <path fill="var(--peak)" d="M0 211L115 136L171 158L287 48L314 61L419 174L482 120L538 130L646 196L776 141L812 165L961 66L1095 160L1151 120L1197 135L1328 29L1356 38L1489 159L1600 87V350H0Z"/>
  <path fill="var(--ridge)" opacity=".55" d="M287 48L314 61L419 174L466 191L425 237L301 141L323 154ZM961 66L1095 160L1126 167L1046 200L980 140L992 145ZM1328 29L1356 38L1489 159L1402 166L1352 98L1377 111Z"/>
  <path fill="var(--snow)" d="M190 140L287 48L314 61L383 135L306 88L302 115L270 90ZM885 117L961 66L1031 115L968 90L952 107L940 99ZM1242 99L1328 29L1356 38L1450 124L1361 78L1332 96L1317 69Z"/>
  <path fill="var(--ridge)" d="M0 95L78 153L125 145L235 204L314 162L439 223L536 179L675 220L798 187L907 230L1076 180L1177 218L1292 147L1386 178L1490 129L1600 155V350H0Z"/>
  <g fill="var(--forest)">${repeat(55, (i) => use('fir', i * 30, 308 - 17 * Math.cos(i * 0.72), 0.48 + ((i * 51) % 37) / 100))}</g>
  <path fill="var(--forest)" d="M0 245Q193 232 368 264T732 272T1105 273T1600 247V350H0Z"/>
  ${use('tower', 553, 310, 0.83)}${use('tower', 1410, 296, 0.76)}
  ${[
    [95, 292, 0.82],
    [165, 294, 0.55],
    [209, 305, 0.4],
    [426, 303, 0.57],
    [500, 311, 0.75],
    [609, 305, 0.58],
    [678, 313, 0.46],
    [904, 307, 0.51],
    [968, 316, 0.7],
    [1060, 302, 0.53],
    [1113, 293, 0.38],
    [1324, 291, 0.56],
    [1367, 297, 0.42],
    [1477, 304, 0.78],
    [1532, 296, 0.52],
  ]
    .map(([x, y, s], i) =>
      i % 3 === 1
        ? `<g transform="translate(${x} ${y}) scale(-1 1)" style="--shingle:var(--slate)">${use('house', 0, 0, s)}</g>`
        : use('house', x, y, s),
    )
    .join('')}
  <g fill="var(--pine)">${[
    [0, 307, 1.3],
    [46, 309, 0.85],
    [246, 306, 0.5],
    [296, 301, 0.96],
    [347, 316, 0.68],
    [386, 312, 0.44],
    [466, 318, 0.46],
    [734, 323, 0.53],
    [795, 329, 0.82],
    [840, 316, 0.62],
    [1008, 329, 0.42],
    [1170, 308, 0.6],
    [1226, 305, 1.04],
    [1262, 302, 0.73],
    [1300, 300, 0.54],
    [1574, 317, 1.1],
    [1600, 320, 1.4],
  ]
    .map(([x, y, s]) => use('fir', x, y, s))
    .join('')}</g>
  <path fill="var(--hedge)" d="M0 263Q122 264 265 292T582 301T884 301T1115 296T1600 254V350H0Z"/>
  <path fill="var(--lawn)" d="M0 320Q190 276 392 306T765 316T1104 309T1600 298V350H0Z"/>
</svg>`;

const meadow = `<svg class="glade-field" viewBox="0 0 1600 670" preserveAspectRatio="none">
  <defs>
    <linearGradient id="glade-field" x2="0" y2="1">
      <stop stop-color="var(--lawn)"/><stop offset="1" stop-color="var(--grass)"/>
    </linearGradient>
    <g id="glade-grass">
      <path d="M-10-2L-15-13L-4-5L0-17L4-6L14-12L8-2Z"/>
    </g>
    <g id="glade-daisy" fill="var(--petal)">
      <path d="M0-2Q-8-14 1-12Q6-12 3-4Q12-9 12-3Q13 1 5 1Q14 8 7 9Q3 10 1 4Q-2 14-7 9Q-10 5-4 3Q-14 3-12-3Q-11-8 0-2"/>
      <circle r="3" fill="var(--pollen)"/>
    </g>
  </defs>
  <path fill="url(#glade-field)" d="M0 0H1600V670H0Z"/>
  <path fill="var(--grass)" opacity=".34" d="M0 53Q335 187 752 129T1600 80V190Q1403 146 986 206T0 126ZM0 290Q425 405 913 354T1600 324V471Q1221 402 950 463T0 378Z"/>
  <path fill="var(--hedge)" opacity=".36" d="M0 0Q309 43 617 29Q105 64 0 94ZM1600 28Q1311 130 1028 141Q1468 126 1600 207ZM0 670V423Q141 557 982 670ZM1600 670V515Q1455 587 1186 670Z"/>
  <g fill="var(--blade)" opacity=".48">${repeat(68, (i) => use('grass', (i * 421 + 77 + i * i * 41) % 1590, 25 + i * 9, 0.29 + i * 0.012))}</g>
  <g fill="var(--blade)" opacity=".23">${repeat(56, (i) => `<ellipse cx="${(i * 556 + 28 + i * i * 43) % 1590}" cy="${(i * 155 + 78) % 667}" rx="${10 + i * 0.57}" ry="${1 + i * 0.047}"/>`)}</g>
  ${repeat(18, (i) => use('daisy', (i * 247 + 38 + i * i * 137) % 1590, 42 + i * 34, 0.21 + i * 0.027))}
</svg>`;

const edge = `<svg class="glade-edge" viewBox="0 0 188 710" preserveAspectRatio="none">
  <path fill="var(--pine)" d="M0 710V0Q20 114 56 155L37 153Q62 214 94 231L59 229Q77 278 124 302L59 301Q82 371 145 417Q66 412 0 394Z"/>
  <path fill="var(--hedge)" d="M0 185L31 271L19 269L60 367L34 359L80 456L0 451Z"/>
  <path fill="var(--beam)" d="M0 324L17 322L27 547H0Z"/>
  <path fill="var(--pine)" d="M0 464Q27 431 49 478Q93 469 101 531Q112 566 0 600Z"/>
  <path fill="var(--wood)" stroke="var(--beam)" stroke-width="4" d="M-16 617L133 490V520L-16 660ZM-16 528L133 436V458L-16 562Z"/>
  <path fill="var(--wood)" stroke="var(--beam)" stroke-width="4" d="M12 676L2 480L21 458L43 463L52 662ZM94 585L94 405L108 388L128 396V580Z"/>
  <path fill="var(--beam)" opacity=".56" d="M21 458L43 463L52 662L31 671ZM108 388L128 396V580H112Z"/>
  <path fill="var(--hedge)" d="M0 556Q42 533 64 576Q101 533 156 573Q106 598 90 646Q133 626 187 681L121 672L154 710H0Z"/>
  <path fill="var(--pine)" d="M0 642Q27 603 84 599L42 654Q74 637 105 661L64 679Q108 681 132 710H0Z"/>
  ${use('daisy', 51, 593, 0.81)}${use('daisy', 82, 580, 0.5)}${use('daisy', 33, 657, 1.1)}${use('daisy', 74, 672, 0.7)}
</svg>`;

export function clearing() {
  return `<div aria-hidden="true" class="clearing">${sky}${village}${meadow}${edge}${edge}</div>`;
}
