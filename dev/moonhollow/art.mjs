import { profile } from './game.mjs?v=7';
export const colors = ['#9670f0', '#369b9b', '#d6637e', '#4282d4', '#da8745', '#76a35c'];
export const hairColors = [
  '#e05a35',
  '#292544',
  '#784128',
  '#f8c052',
  '#884dd0',
  '#e4daf6',
  '#197981',
  '#d9306e',
];
export const complexions = ['#ffc998', '#d38859', '#733d34', '#ffe0c4', '#aa5c3c', '#e6aa73'];
export const irisColors = ['#ab6938', '#48c8a9', '#50b7f4', '#ffc64a', '#b48cff', '#8ca4bc'];
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const spark = 'M0-9Q1-1 6 0Q1 1 0 9Q-1 1-6 0Q-1-1 0-9';
// Each silhouette has its own fringe, profile, expression and detailing.
// The match deck is independent of every portrait choice.
const fringes = [
  'M39 106Q17 62 45 38L29 37Q64 9 104 18Q145 5 163 47L177 45Q160 58 168 79L154 109Q142 85 140 56Q116 85 84 80Q102 72 106 54Q89 77 58 83L55 120Z',
  'M36 94L16 77L38 75L24 40L53 52L46 19L77 33L99 6L110 27L148 13L143 36L180 29L158 62L176 70L148 102L141 65L115 77L125 57L85 81L90 61L50 76L49 108Z',
  'M35 100C9 64 42 17 95 19Q157 12 162 62L171 93L144 113L135 75L111 73L103 51L100 76L54 75L45 114Z',
  'M36 102Q12 92 25 64Q17 43 40 36Q43 10 69 21Q84 0 102 17Q138 3 143 26Q173 22 169 55Q189 69 161 100L150 76Q135 85 121 63Q103 83 92 65Q74 81 63 65Q57 78 46 79L44 110Z',
  'M43 112C3 23 71 10 99 32C135 0 193 38 155 116L144 82Q113 78 99 50Q89 70 55 79L61 124Z',
  'M39 106Q9 64 52 41Q75 6 144 11L125 24Q164 15 166 48Q182 74 152 108L146 77L134 53C123 78 69 95 36 70L58 65L47 63Z',
  'M31 133Q10 32 68 33Q91 13 130 25Q175 34 162 146L144 136L144 79Q113 70 88 47Q94 64 105 75L73 62L51 84L51 128Z',
  'M39 109Q31 72 38 45Q64 9 116 25Q145 19 166 61L156 100L145 88L132 60L121 72L103 57L77 73L66 59L51 73L49 105Z',
  'M36 128Q0 68 49 37L41 26Q70 29 99 14Q163 25 169 88L155 133L145 95Q149 63 125 55L133 80L110 60C110 75 82 100 53 89Q72 81 71 66L48 87L53 113Z',
  'M39 101Q21 77 49 50Q67 17 96 24Q143 11 163 56L154 110L140 73L128 60Q109 73 84 74L96 58Q76 70 59 63L47 100Z',
  'M36 122C4 70 37 19 95 26Q179 4 161 121L145 130L141 77L130 49L127 78L121 57L108 76L105 52L84 77L76 54L62 76L56 61L50 118Z',
  'M34 99C4 57 42 24 83 24L120 7L114 25Q170 13 179 41L156 43Q178 63 151 107L142 81L126 59Q109 84 100 86L104 65Q78 86 55 76L50 107Z',
  'M30 111Q13 61 47 47Q46 18 98 18Q181 23 166 100L157 133L146 85Q123 77 117 44Q94 75 50 79L47 129Z',
  'M35 104Q24 78 42 53Q59 13 127 26L149 19L144 32Q179 44 157 101L144 91L140 62Q105 80 66 64L46 84L46 103Z',
  'M37 110Q8 52 61 32L43 22Q89 1 122 22L148 14L145 32Q174 49 159 101L152 115L142 80L102 52Q92 76 48 90L58 69L48 83L46 119Z',
  'M36 118Q12 77 44 43L63 19L72 34Q118 7 162 32L155 40L177 52L160 65L171 90L149 108L138 78L113 59L117 83L85 58L75 76L68 62L47 83L51 115Z',
];
// Left eye in face coordinates. Brows stay still when the lids blink.
const eyes = [
  {
    brow: 'M57 83Q70 72 87 81Q70 77 57 83Z',
    lens: 'M57 100C57 79 87 78 88 100Q87 114 72 114Q58 113 57 100Z',
    lid: 'M58 102Q62 80 87 95Q76 78 60 88L53 86Z',
    radius: 12,
  },
  {
    brow: 'M54 82Q65 71 87 80L85 82Q66 76 54 82Z',
    lens: 'M55 96Q67 80 89 98Q82 109 71 109Q60 109 55 96Z',
    lid: 'M54 97Q69 83 89 99Q78 83 58 91L50 90Z',
    radius: 10,
  },
  {
    brow: 'M53 79L62 76L90 85L89 90L62 82Z',
    lens: 'M56 93Q71 90 89 97L86 103Q80 108 68 107Q59 106 56 93Z',
    lid: 'M55 95L56 91Q72 89 89 97L87 98Q70 92 55 95Z',
    radius: 8,
  },
  {
    brow: 'M55 85L60 79L86 80L88 85L64 84Z',
    lens: 'M57 93Q66 88 87 92L88 102Q82 109 69 108Q58 107 57 93Z',
    lid: 'M56 94L57 91Q67 87 87 91V93Q68 90 56 94Z',
    radius: 9,
  },
  {
    brow: 'M53 73L65 77L91 87L90 93L65 85Z',
    lens: 'M55 90L89 99L84 106L70 107Q59 106 55 90Z',
    lid: 'M55 92L54 88L90 99L88 101Z',
    radius: 8,
  },
  {
    brow: 'M54 86Q65 77 86 76L85 80Q66 81 54 86Z',
    lens: 'M56 97L87 94Q89 105 75 107Q61 108 56 97Z',
    lid: 'M56 98L54 95L87 93L88 95Z',
    radius: 8,
  },
];

const both = (mark) => mark + '<g transform="translate(200) scale(-1 1)">' + mark + '</g>';
function faceDetail(details, gem) {
  switch (details) {
    case 1:
      return both(
        '<path d="M56 116h.2M62 112h.2M66 118h.2M73 114h.2M81 116h.2" opacity=".62" stroke-width="3"/>',
      );
    case 2:
      return both('<ellipse cx="63" cy="117" rx="13" ry="6" fill="#ed475e" opacity=".45" stroke="none"/>');
    case 3:
      return both(
        `<g stroke-width="2.5"><circle fill="#ffd26b" cx="39" cy="121" r="5"/><path d="M39 124L45 132L39 139L33 132Z" fill="${gem}"/></g>`,
      );
    case 4:
      return '<path d="M56 105L62 120L60 118L68 133L66 119L68 121Z" fill="#8c3a3b" stroke="none"/><path d="M56 114L63 112M60 125L68 122" stroke="#ffd2ab" stroke-width="2.2"/>';
    case 5:
      return both(`<path d="M48 109L74 113L51 116ZM53 119L75 117L58 125Z" fill="${gem}" stroke-width="1"/>`);
    default:
      return '';
  }
}

function facialHair(beard, hair) {
  switch (beard) {
    case 1:
      return `<path d="M46 107L63 127Q100 139 137 127L154 107L151 127L122 146L100 151L78 146L49 127Z" fill="#2b1c32" opacity=".24" stroke="none"/>
        ${both('<path d="M55 121l1 5M63 128l1 4M73 132l1 6M82 138l1 4M92 138l1 6" fill="none" stroke-width="2.8" opacity=".68"/>')}`;
    case 2:
      return `<g fill="${hair}" stroke-width="3">${both('<path d="M100 121C89 109 78 133 65 119Q70 140 100 126Z"/>')}</g>`;
    case 3:
      return `<path fill="${hair}" d="M100 120Q84 113 78 128L82 140L78 138Q80 151 100 162Q120 151 122 138L118 140L122 128Q116 113 100 120Z" stroke-width="3"/>
        <path d="M87 128Q100 121 113 128Q112 137 100 137Q88 137 87 128Z" fill="#382436" stroke="none"/>
        <path d="M93 131H107" stroke="#ffd9ad" stroke-width="2.3"/>`;
    case 4:
    case 5: {
      const long = beard === 5;
      const chin = long
        ? 'L145 146L133 142Q126 161 100 179Q74 161 67 142L55 146Z'
        : 'L149 134L122 153L100 159L78 153L51 134Z';
      return `<path fill="${hair}" d="M46 106L74 129Q87 112 100 120Q113 112 126 129L154 106${chin}"/>
        <path d="M86 129Q100 124 114 129Q112 138 100 138Q88 138 86 129Z" fill="#352438" stroke="none"/>
        <path d="M92 131Q100 133 108 131" stroke="#ffe0bd" stroke-width="2.7" fill="none"/>
        ${both('<path d="M63 129L78 141" stroke="#fff9dc" opacity=".37" stroke-width="3"/>')}
        ${long ? '<path d="M81 143L95 161L91 143M120 144L107 158L110 149" opacity=".38" stroke-width="2"/>' : ''}`;
    }
    default:
      return '';
  }
}

let serial = 0;
export function avatar(person, standing = false) {
  const { mask: m, skin, hair, coat, hat, eyes: style, beard, iris, details } = profile(person);
  const key = 'portrait' + ++serial;
  const fill = (n) => 'url(#' + key + n + ')';
  const gradient = (
    n,
    base,
    shade,
    light,
  ) => `<linearGradient id="${key + n}" x1=".26" y1="0" x2=".63" y2="1">
 <stop stop-color="${light}"/><stop offset=".24" stop-color="${base}"/><stop offset=".82" stop-color="${base}"/><stop offset="1" stop-color="${shade}"/></linearGradient>`;
  const h = fill('h'),
    c = fill('c'),
    f = fill('f');
  const dark = '#211831',
    gem = ['#77f5df', '#f3ac4a', '#66d8ff', '#b1ee68', '#f27faa', '#aab0ff'][coat];
  const skinBase = complexions[skin],
    hairBase = hairColors[hair];
  const long = [0, 2, 4, 6, 8, 10, 12, 14].includes(m);
  const back = long
    ? 'M102 25Q27 18 33 104Q37 126 14 150L42 146L30 165Q51 176 96 151Q129 168 184 154Q156 133 165 82Q164 22 102 25Z'
    : 'M33 95Q27 22 107 29Q176 26 162 119L177 133L152 131L161 148L48 145L48 134L24 139Q41 117 33 95Z';
  const extra =
    {
      2: both(
        '<circle cx="45" cy="39" r="29"/><path d="M25 42Q22 21 46 19" fill="none" stroke="#fff" opacity=".34"/>',
      ),
      4: both('<path d="M32 63Q-4 74 22 121Q33 135 12 146Q67 150 56 85Z"/>'),
      6: '<path d="M67 49C33 10 135 -21 135 43Z"/><path d="M66 33Q97 22 136 34" stroke="#ffcb68" stroke-width="8"/>',
      8: both('<path d="M33 53Q-5 72 23 103L12 117L29 123L18 163Q72 159 51 84Z"/>'),
      9: '<path d="M66 51Q41 8 108 11L140 8L125 44Z"/>',
      12: both(repeat(4, (i) => `<circle cx="${30 + i * 3}" cy="${81 + i * 22}" r="16"/>`)),
      14: '<path d="M78 42C42 -18 13 22 12 61L24 48L19 89Q59 87 78 42Z"/>',
    }[m] || '';
  const eye = eyes[style];
  const jaw =
    beard || m % 2 ? 'L151 128L123 146L100 152L77 146L49 128L46 108' : 'Q151 138 100 151Q49 138 46 108';
  const mouth = [
    'M90 123Q100 135 111 122',
    'M92 124Q101 128 110 122',
    'M93 125Q102 120 108 125',
    'M88 121Q103 145 113 121Z',
  ][m % 4];
  const accessories = [
    '',
    '<path fill="#ffc859" d="M60 59L50 23L80 40L99 10L119 39L149 22L139 58Q100 46 60 59Z"/><path d="M99 24L109 38L99 50L90 38Z"/>',
    `<path fill="${c}" d="M22 66Q55 40 73 10L142 4L157 31L126 23L145 58Q177 66 196 85Q91 50 5 87Z"/><path d="M52 48Q99 30 142 44L148 58Q109 44 40 63Z" fill="#ffb751"/><path d="M94 42L103 30L113 42L103 54Z"/>`,
    `<g transform="translate(49 61)">${repeat(5, (i) => `<ellipse fill="#ff9bb5" cy="-13" rx="9" ry="13" transform="rotate(${72 * i})"/>`)}<circle r="10" fill="#ffd871"/></g>`,
    `<path d="M89 97Q99 92 111 97" fill="none"/>${both('<circle cx="70" cy="99" r="21" fill="#a0eaff" fill-opacity=".12"/><path d="M49 97L37 92M55 97Q57 86 67 85" fill="none" stroke="#fdd181"/>')}`,
    '<path d="M37 70L158 107" fill="none"/><path d="M104 87Q126 84 145 94Q141 119 121 113Q110 111 104 87Z" fill="#332544"/><path d="M126 91L129 99L135 101L127 104L125 111L122 103L116 99L123 98Z" fill="#ffcb69" stroke="none"/>',
    `<path fill="#317c66" d="M27 67Q16 30 88 20Q137 10 182 54L139 52L143 67Q84 50 27 67Z"/>
     <path fill="#79bd79" d="M23 60Q91 32 156 59L147 72Q92 48 32 73Z"/>
     <path fill="#ffdc9b" d="M52 54Q46 17 96 4L88 18L100 13Q85 42 52 54Z"/>
     <path d="M52 53L77 24" fill="none" stroke="#a46342" stroke-width="2.5"/><circle cx="52" cy="57" r="8"/>`,
    `<path fill="${c}" d="M32 52Q92 66 164 49L161 68Q97 84 35 71Z"/>
     <path fill="#ffcf71" d="M81 72L100 57L119 70L100 81Z"/><path d="M91 70L100 62L109 69L100 76Z" stroke-width="2"/>
     <path fill="${c}" d="M157 61Q180 42 193 64L171 68Q186 75 182 103L173 94L169 99Q169 77 157 70Z"/>`,
    `<path d="M28 66Q30 19 96 13Q169 13 171 66L151 91L143 65H57L49 91Z" fill="#838aa8"/>
     ${both('<path d="M43 69C11 63 3 35 16 6Q20 36 51 39Z" fill="#fff1d2"/><path d="M19 48L42 52L39 63Z" stroke="none" fill="#d99665"/>')}
     <path d="M30 56Q100 36 170 56V70Q100 51 30 70Z" fill="#ffd47a"/>
     <path d="M89 13H111L118 57L100 76L82 57Z" fill="#dce8f6"/><path d="M91 52L100 34L109 52L100 64Z"/>`,
    `<path d="M29 36Q52 55 100 56Q148 55 171 36Q158 67 100 68Q42 67 29 36Z" fill="#ffdb88"/>
     <path d="M103 51Q76 34 95 14Q67 17 69 44Q71 70 103 69Q135 70 137 44Q139 17 111 14Q130 34 103 51Z" fill="#fff2b0" transform="translate(-3)"/>
     <path d="M100 48L112 62L100 80L88 62Z"/>`,
  ];
  const outfits = [
    both(
      `<path fill="${c}" d="M94 187Q73 163 49 163L30 133Q60 121 92 145Z"/><path d="M23 178Q48 183 83 189L43 146" stroke="#ffda86" stroke-width="3" fill="none"/>`,
    ),
    both(
      `<path fill="#8589ae" d="M11 174L28 146L63 137L79 167L48 188Z"/><path fill="#d2ddfa" d="M12 175L35 155L68 151L54 140L24 148Z"/><circle cx="49" cy="170" r="6" fill="#fed077"/>`,
    ),
    `<path fill="${c}" d="M49 129Q100 154 148 129Q169 147 142 165Q98 190 57 164Q31 153 49 129Z"/><path d="M49 146Q79 169 126 158" fill="none" stroke="#ffe0a6" stroke-width="3"/>`,
    both(
      `<path fill="#fff3d4" d="M96 167L73 185L62 174L43 179L45 168L20 165L29 155L15 147L42 143L44 133L68 138Z"/>`,
    ),
    both(
      `<path fill="${c}" d="M72 144L97 188L22 169L41 150Z"/><path d="M31 158L65 166L54 151" fill="none" stroke="#ffe0a6"/>`,
    ),
  ];
  // The field and wardrobe use the complete figure. Tiny portraits stay shoulders-up.
  const boots = both(`<path fill="#3c2951" d="M56 207H98L93 254Q68 260 40 251Q39 231 55 232Z"/>
    <path fill="#885044" d="M54 223H96L94 236H54Z"/><path d="M68 226H80V232H68Z" fill="#ffc16b" stroke-width="2"/>
    <path d="M43 248Q55 243 91 247" fill="none" stroke="#fdc278" stroke-width="3"/>`);
  const body = standing
    ? `<path fill="${c}" d="M59 140Q24 159 14 223L32 215L23 231Q90 249 179 226L164 215L189 218Q170 153 140 140Z"/>
    <path d="M22 218Q103 246 179 218" stroke="#ffda86" stroke-width="4" fill="none"/>
    ${boots}
    <path fill="${c}" d="M60 148H140L155 217Q100 232 45 217Z"/>
    <path fill="#412f5c" d="M50 192Q100 207 150 192L152 204Q100 216 48 204Z"/>
    <path fill="#ffca66" d="M89 196H111V209H89Z" stroke-width="3"/>
    <path fill="${gem}" d="M100 196L107 202L100 209L93 202Z" stroke-width="2"/>
    ${both(`<path fill="${f}" d="M30 185Q13 190 22 206Q32 218 46 206Q55 201 49 181Z"/>
      <path d="M47 196L42 201" fill="none" stroke-width="3"/>
      <path fill="${c}" d="M54 144Q20 147 16 186L50 197L66 169Z"/>
      <path d="M21 179L49 188" fill="none" stroke="#ffe096"/>`)}
  `
    : '';
  return `<svg class="avatar" viewBox="0 0 200 ${standing ? 262 : 200}" aria-hidden="true">
 <defs>
 ${gradient('h', hairBase, '#412248', ['#ffbd68', '#675789', '#d4894f', '#fff2ab', '#dfbaff', '#fffbee', '#76ece0', '#ffaa91'][hair])}
 ${gradient('f', skinBase, ['#e8826c', '#aa5141', '#462436', '#efa881', '#7d3634', '#bf6957'][skin], skinBase)}
 ${gradient('c', colors[coat], '#242341', '#dfceff')}
 <clipPath id="${key}eye"><path d="${eye.lens}"/></clipPath>
 </defs>
 <g stroke="${dark}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
 ${body}
 <g fill="${h}">${extra}<path d="${back}"/></g>
 <path fill="${c}" d="M13 180Q21 152 67 142L84 133H116L137 142Q175 147 187 180Q101 211 13 180Z"/>
 <path fill="${f}" d="M82 130H118V155L100 172L82 155Z"/>
 ${outfits[m % 5]}
 ${both(`<path fill="${f}" d="M53 98C13 66 21 133 55 122"/>`)}
 <path fill="${f}" d="M43 76Q47 27 100 31Q155 31 157 81L154 109${jaw}Z"/>
 <path fill="#8f344a" opacity=".19" stroke="none" d="M42 84Q101 100 142 67L152 104L158 66L118 41L43 55Z"/>
 ${faceDetail(details, gem)}
 ${both(`<path d="${eye.brow}" fill="${dark}" stroke-width="1.8"/>`)}
 <g class="eyes">
 ${both(`<path fill="#fff7ec" stroke-width="2.5" d="${eye.lens}"/>
 <g clip-path="${fill('eye')}">
 <circle cx="75" cy="99" r="${eye.radius}" fill="${irisColors[iris]}" stroke-width="2"/>
 <circle cx="75" cy="97" r="${eye.radius * 0.62}" fill="${dark}" stroke="none"/>
 <circle cx="72" cy="96" r="${style <= 1 ? 3.8 : 2}" fill="white" stroke="none"/>
 ${style <= 1 ? '<circle cx="79" cy="104" r="1.8" fill="white" stroke="none"/>' : ''}
 </g>
 <path fill="${dark}" stroke-width="1.5" d="${eye.lid}"/>`)}
 </g>
 <path d="M100 107L96 113L101 115" stroke="#88393b" opacity=".56" stroke-width="2.7" fill="none"/>
 ${beard <= 1 ? `<path d="${mouth}" fill="${m % 4 === 3 ? '#ae4856' : 'none'}" stroke-width="3"/>` : ''}
 <path fill="${h}" d="${fringes[m]}"/>
 <path d="M51 53Q66 34 89 35L75 44L81 44Q65 44 51 53" fill="#fffadc" opacity=".33" stroke="none"/>
 <path d="M127 33Q150 37 153 60" fill="none" stroke="#ffeabe" opacity=".3" stroke-width="4"/>
 <path d="M100 156L116 173L100 191L84 173Z" fill="#ffd070"/>
 <path d="M100 164L107 173L100 181L93 173Z" fill="${gem}" stroke-width="2"/>
 ${facialHair(beard, h)}
 <g fill="${gem}" stroke-width="3.6">${accessories[hat]}</g>
 </g></svg>`;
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
