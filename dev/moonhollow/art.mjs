import { profile } from './game.mjs';
export const colors = ['#9670f0', '#369b9b', '#d6637e', '#4282d4', '#da8745', '#76a35c'];
const fur = ['#ed8744', '#9586ce', '#f0c798', '#797b9c', '#ceb6d9', '#c98658'];
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const spark = 'M0-9Q1-1 6 0Q1 1 0 9Q-1 1-6 0Q-1-1 0-9';
export function avatar(person) {
  const { mask: m, coat, hat } = profile(person),
    color = colors[coat],
    face = fur[m];
  const mirror = (fn) =>
    [1, -1].map((n) => '<g transform="translate(100 0) scale(' + n + ' 1)">' + fn(n) + '</g>').join('');
  const ear = [
    'M34 57Q59 20 73 18Q82 22 71 83',
    'M35 55Q59 29 69 36Q75 40 66 72',
    'M40 60C68-16 104 73 61 74',
    'M36 58Q65 9 73 25L75 79',
    'M22 54C12-17 73-16 50 61',
    'M38 61C34 15 91 23 63 75',
  ][m];
  const trims = [
    '<path fill="#ffc85b" d="M92 44L99 26L114 42L102 55Z"/><path fill="#fff5c3" d="M92 44L99 26L102 55Z"/>',
    '<path d="M65 47L59 13L82 26L100 6L115 27L140 13L133 48Q103 36 65 47Z" fill="#ffbf52"/><path fill="#ffe69d" d="M66 39Q98 31 133 39L133 47Q102 38 66 47Z"/><path d="M100 18L106 28L100 36L94 28Z" fill="#c14d64"/>',
    '<path fill="' +
      color +
      '" d="M34 55Q42 35 64 28L90 4L144 26L107 23L145 47Q178 44 182 56Q116 44 34 66Z"/><path d="M52 39Q103 27 143 37L155 47Q98 38 39 54Z" fill="#45334c"/><path d="' +
      spark +
      '" transform="translate(130 20)" fill="#ffdf93"/>',
    '<path d="M69 51Q36 35 23 13Q52 12 74 28Q66 10 92 3L94 36Z" fill="#79cdb0"/><circle cx="75" cy="36" r="13" fill="#ffb5b4"/><circle cx="81" cy="43" r="9" fill="#f07777"/><circle cx="73" cy="38" r="5" fill="#ffebae"/>',
    '<g fill="#e1a150"><rect x="48" y="36" width="104" height="13" rx="6"/><circle cx="75" cy="39" r="19"/><circle cx="125" cy="39" r="19"/></g><g fill="#386e8e"><circle cx="75" cy="39" r="14"/><circle cx="125" cy="39" r="14"/></g><path d="M66 40L77 29M116 40L127 29" stroke="#a9f7fe" stroke-width="4"/>',
  ];
  return `<svg class="avatar" viewBox="0 0 200 200" aria-hidden="true">
    <g stroke="#211733" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    ${mirror(() => '<ellipse cx="22" cy="181" rx="18" ry="11" fill="#4a3451"/>')}
    <path d="M53 120L146 115Q163 144 178 170Q125 190 96 181L55 186L24 171Q45 143 53 120Z" fill="${color}"/>
    <path d="M64 122L138 122L158 175L114 169L93 184L45 172Z" fill="#191133" opacity=".45" stroke="none"/>
    <path d="M117 147L98 180L112 178M64 143L45 175M140 141L154 170" fill="none" stroke="#fff1d2" stroke-width="2" opacity=".65"/>
    ${mirror(() => '<ellipse cx="46" cy="156" rx="12" ry="14" fill="' + face + '"/>')}
    <path d="M42 117Q5 93 37 53Q63 16 104 24Q147 16 172 64Q192 98 157 128L110 149L53 135Z" fill="${color}"/>
    <path d="M31 85Q30 49 75 32M116 28Q151 30 167 68" stroke="#ffffff" opacity=".27" fill="none"/>
    ${mirror(() => '<path d="' + ear + 'Z" fill="' + face + '"/><path transform="translate(17 19) scale(.7)" d="' + ear + 'Z" fill="#854258" stroke="none"/>')}
    <path d="M34 94Q35 42 100 44Q165 42 166 94L176 107L160 113L164 119Q134 145 100 140Q66 144 36 119L40 113L24 107Z" fill="${face}"/>
    <g stroke="none" fill="#fff0d4">
    ${mirror(() => '<path d="M0 112Q19 89 63 92L72 106L53 111L59 118Q31 140 0 138Z"/>')}
    ${m === 1 || m === 2 ? '<circle cx="69" cy="91" r="29"/><circle cx="131" cy="91" r="29"/>' : ''}
    ${m === 0 || m === 3 ? '<path d="M89 47L100 76L111 47Q99 45 89 47"/>' : ''}
    ${m === 3 ? '<path fill="#3c354e" d="M37 73Q83 65 100 99Q119 66 164 73L152 112L100 101L48 112Z"/>' : ''}
    ${m === 5 ? '<path fill="#834c3a" d="M77 50L83 75L89 48M96 46L101 71L106 46M112 48L117 75L124 50"/>' : ''}
    </g>
    ${mirror(() => '<g class="eyes"><ellipse cx="32" cy="94" rx="10" ry="14" fill="#251931" stroke="none"/><circle cx="35" cy="89" r="4" stroke="none" fill="white"/><circle cx="29" cy="101" r="2" fill="#ffcb91" stroke="none"/></g><ellipse cx="48" cy="111" rx="9" ry="4" fill="#ed867d" stroke="none" opacity=".65"/>')}
    <path d="M93 107Q100 104 107 107L100 113Z" fill="${m === 1 ? '#ffc454' : '#211732'}" stroke-width="3"/>
    <path d="M100 112Q99 121 90 117M100 112Q101 121 110 117" stroke-width="2.7" fill="none"/>
    <path d="M48 125Q98 153 151 126L144 143Q100 162 55 142Z" fill="${color}"/>
    <circle cx="100" cy="147" r="13" fill="#ffda88"/><path transform="translate(100 147)" d="${spark}" fill="#9d593c" stroke="none"/>
    ${trims[hat]}</g></svg>`;
}

// Layered paper-cut landscape. Generate once, using a fixed seed so hills and homes stay put.
export function landscape() {
  let seed = 812;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function trees(count, y, height, color, edge) {
    return repeat(count, (i) => {
      const x = (i * 1650) / count + random() * 15;
      const size =
        (0.32 + random() * 0.8) * height * (edge ? 0.24 + Math.pow(Math.abs(x - 800) / 800, 4) * 2.1 : 1);
      return `<use href="#pine" fill="${color}" transform="translate(${x} ${y + random() * 25}) scale(${size / 100})"/>`;
    });
  }
  function house(x, y, size, i) {
    const roof = i % 3 === 0 ? '#512f57' : '#302858';
    return `<g transform="translate(${x} ${y}) scale(${size})">
        <path d="M-50 0V-69L-6-94L50-72V0" fill="#292043"/><path d="M-8 0V-65L20-111L50-65V0" fill="#534167"/>
        <path d="M-40-72V-112H-30V-72" fill="#231f46"/><path d="M-62-61L-30-110H24L-7-61Z" fill="${roof}"/>
        <path d="M-62-61L-30-110H24L58-60L47-62L21-100L-6-59Z" fill="#181935"/><path d="M-59-62L-29-108H23L56-62" stroke="#ad82ab" fill="none" stroke-width="3"/>
        <g fill="#ffbb66"><circle cx="21" cy="-66" r="6"/><path d="M10-10V-43H29V-10M-41-25V-47H-28V-25M-21-25V-47H-13V-25"/></g>
        <circle cx="20" cy="-29" r="52" fill="url(#lamp)"/><path d="M9-28H29M20-43V-10M-42-37H-10" stroke="#5d3548" stroke-width="3"/></g>`;
  }
  return `<svg aria-hidden="true" viewBox="0 0 1600 960" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#101231"/><stop offset=".38" stop-color="#3d3476"/><stop offset=".68" stop-color="#bf779b"/><stop offset="1" stop-color="#f8a473"/></linearGradient>
      <radialGradient id="lamp"><stop stop-color="#ffb862" stop-opacity=".57"/><stop offset="1" stop-color="#fa8254" stop-opacity="0"/></radialGradient>
      <radialGradient id="glow"><stop stop-color="#f9d1c1" stop-opacity=".55"/><stop offset=".36" stop-color="#c196ef" stop-opacity=".2"/><stop offset="1" stop-color="#a781e8" stop-opacity="0"/></radialGradient>
      <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#302352" stop-opacity=".12"/><stop offset="1" stop-color="#15142c"/></linearGradient>
      <path id="pine" d="M0-100L-12-72L-6-74L-18-51L-10-54L-24-29L-12-32L-27-7L-3-13V4H3V-13L26-7L14-31L23-27L10-55L19-52L6-74L12-72Z"/>
    </defs>
    <path fill="url(#sky)" d="M0 0H1600V960H0Z"/>
    ${repeat(220, (i) => `<circle fill="#ffe9d0" cx="${random() * 1600}" cy="${random() * 520}" r="${random() * 1.7 + 0.3}" opacity="${0.25 + random() * 0.6}"/>`)}
    <g class="stars">${repeat(22, () => `<path fill="#ffeec9" d="${spark}" transform="translate(${random() * 1600} ${random() * 460}) scale(${random() * 0.86 + 0.28})"/>`)}</g>
    <circle cx="1268" cy="241" r="370" fill="url(#glow)"/>
    <circle cx="1268" cy="241" r="96" fill="#fff2ca"/>
    <g fill="#f5d6b1" opacity=".48"><circle cx="1221" cy="208" r="22"/><circle cx="1242" cy="174" r="10"/><circle cx="1299" cy="272" r="29"/><circle cx="1326" cy="239" r="9"/></g>
    <g class="wisps" fill="#c19ed1" opacity=".43"><path d="M1010 236Q1056 219 1115 220Q1158 183 1197 222L1266 237Z"/><path d="M1202 301Q1287 284 1325 285Q1367 248 1406 269Q1458 218 1504 284L1591 298Z"/><path d="M13 321Q93 278 145 307Q221 243 275 324L449 345Z"/></g>
    <path fill="#77619d" d="M0 414L234 267L404 452L461 416L684 573L943 383L1000 401L1051 368L1321 535L1527 348L1600 431V850H0Z"/>
    <path fill="#a882b1" d="M133 330L234 267L323 364L232 315L211 335L214 308ZM960 421L1051 368L1167 442L1056 402L1030 428L1033 404Z"/>
    <path fill="#4d437c" d="M0 336L131 427L196 394L433 554L600 479L756 589L1030 532L1190 417L1256 452L1416 349L1600 418V850H0Z"/>
    ${trees(100, 652, 104, '#41376a', true)}
    <path fill="#2b2551" d="M0 519Q280 547 548 680Q912 748 1200 600Q1360 519 1600 473V960H0Z"/>
    ${trees(96, 735, 140, '#302657', false)}
    ${repeat(26, (i) => house(i * 65, 753 - 118 * Math.pow(Math.abs(i - 12) / 12, 2), 0.34 + random() * 0.48, i))}
    <path fill="#261f48" d="M0 606Q800 899 1600 585V960H0Z"/>
    ${repeat(11, (i) => house(i * 171 - 37, 800 - 93 * Math.pow(Math.abs(i - 5) / 5, 2), 0.78 + random() * 0.64, i))}
    ${trees(86, 863, 167, '#191933', true)}
    <path fill="url(#mist)" d="M0 745Q412 836 845 816T1600 674V960H0Z"/>
    <path fill="#10132b" d="M0 755Q191 741 450 863Q900 958 1240 831Q1400 744 1600 771V960H0Z"/>
    ${[
      [-20, 860, 7.5],
      [84, 903, 5.1],
      [167, 813, 2.1],
      [1440, 859, 2.3],
      [1543, 863, 5.1],
      [1620, 876, 7.6],
    ]
      .map(([x, y, s]) => `<use href="#pine" fill="#0c1027" transform="translate(${x} ${y}) scale(${s})"/>`)
      .join('')}
    ${repeat(32, () => `<circle class="firefly" style="animation-delay:-${random() * 8}s" cx="${random() * 1600}" cy="${770 + random() * 184}" r="${1 + random() * 2.2}" fill="#ffda8c"/>`)}
    </svg>`;
}
