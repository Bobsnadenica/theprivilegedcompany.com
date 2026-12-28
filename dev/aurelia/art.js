// Original vector artwork. A single set of dies is used for the lobby and play view.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rotate=(n,shape)=>repeat(n,i=>`<g transform="rotate(${360*i/n} 50 50)">${shape}</g>`);
const shine='<path d="M50 0Q52 44 85 50Q52 55 50 100Q47 55 15 50Q47 44 50 0" fill="#ffffdd"/>';
const gradient=(id,colors,radial=false)=>{
  const tag=radial?'radialGradient':'linearGradient';
  return `<${tag} id="${id}" ${radial?'cx=".32" cy=".2" r=".82"':'x2=".2" y2="1"'}>${colors.split(' ').map((color,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${color}"/>`).join('')}</${tag}>`;
};
const gold='url(#au)', edge='stroke="#742e10" stroke-width="1.8" stroke-linejoin="round"';
const leaf='<path d="M50 19Q66 -1 92 14Q76 36 50 19" fill="url(#green)" stroke="#15472a"/><path d="M54 19L84 14" stroke="#f1fb74" fill="none"/>';
const fruit=`<circle r="21" fill="url(#red)" stroke="#6b001f" stroke-width="1.6"/><ellipse cx="-9" cy="-10" rx="8" ry="4" transform="rotate(-27 -9 -10)" fill="#fff" opacity=".8"/><path d="M-16 7Q-5 24 11 12" fill="none" stroke="#ff394b" stroke-width="2"/>`;
const jewel=`<path d="M4 36L24 12H76L96 36L50 91Z" fill="currentColor" stroke="#fff0b5" stroke-width="3"/><path d="M4 36H96L70 36L50 91L30 36L50 12L70 36L76 12H24L30 36Z" fill="#fff" opacity=".57"/><path d="M4 36L50 91L30 36M70 36L50 91L96 36" opacity=".35"/><path d="M4 36H96M24 12L30 36L50 12L70 36L76 12" fill="none" stroke="white" opacity=".8" stroke-width="2"/>`;
const star=`<path d="M50 4L64 33L97 38L73 61L79 94L50 78L21 94L27 61L3 38L36 33Z" fill="${gold}" ${edge}/><path d="M50 4V53L64 33M97 38L50 53L73 61M79 94L50 53V78M21 94L50 53L27 61M3 38L50 53L36 33" fill="#9d4614" opacity=".57"/>`;
const crown=`<path d="M16 73L6 25L33 48L50 10L67 48L94 25L84 73Z M16 79H84V89H16Z" fill="${gold}" ${edge}/><path d="M20 66L15 44L33 57L50 23L67 57L85 44L80 66Z" fill="#ae531a"/><path d="M50 34L61 51L50 68L39 51Z" fill="url(#red)" stroke="#fff192" stroke-width="2"/>${[6,50,94].map(x=>`<circle cx="${x}" cy="${x===50?10:25}" r="6" fill="${gold}" />`).join('')}`;
const shapes={
  lemon:`<g transform="rotate(-35 50 50)"><path d="M7 40C18 40 22 17 51 20C79 21 80 38 94 42Q101 50 94 57C80 59 81 80 51 80C22 80 20 62 7 59Q0 50 7 40Z" fill="url(#amber)" stroke="#ffed87" stroke-width="3"/><path d="M22 43Q38 16 70 34Q45 27 22 43" fill="#ffffdd"/></g>${leaf}`,
  melon:`<g transform="rotate(-16 50 50)"><path d="M3 32a47 47 0 0 0 94 0Z" fill="url(#green)" stroke="#073b0b" stroke-width="2"/><path d="M10 32a40 40 0 0 0 80 0Z" fill="url(#red)" stroke="#fff4be" stroke-width="4"/><path d="M50 47v9M34 42l-3 6M66 42l3 6" stroke="#351226" stroke-width="5" stroke-linecap="round"/></g>`,
  grape:`<g fill="url(#grape)" stroke="#541277" stroke-width="1.7">${[[49,80],[36,61],[62,61],[21,40],[78,40],[50,39],[50,57],[35,28],[64,28]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="15"/>`).join('')}</g>${leaf}`,
  glint:shine,star,crown,
  cherry:`<path d="M25 67Q51 49 53 9Q56 28 70 60" fill="none" stroke="#552712" stroke-width="7"/><path d="M25 67Q51 49 53 9Q56 28 70 60" fill="none" stroke="#f3cf57" stroke-width="3"/>${leaf}<g transform="translate(96 3) scale(-.87 1)">${leaf}</g><g transform="translate(28 69) scale(1.13)">${fruit}</g><g transform="translate(71 61) scale(1.17)">${fruit}</g>`,
  pine:`<g transform="rotate(12 50 50)">${[-65,-40,-17,9,38,64].map(a=>`<path d="M50 48Q26 26 45 0Q48 23 50 48" transform="rotate(${a} 50 48)" fill="url(#green)" stroke="#065b37"/>`).join('')}<rect x="22" y="33" width="56" height="65" rx="26" fill="url(#amber)" ${edge}/><g clip-path="url(#fruitMask)" stroke="#a2490a" stroke-width="2" opacity=".69">${repeat(8,i=>`<path d="M0 ${i*14-40}l100 100M100 ${i*14-40}l-100 100"/>`)}</g></g>`,
  moon:`<path d="M66 5A46 46 0 1 0 95 69A38 38 0 0 1 66 5Z" fill="${gold}" ${edge}/><path d="M48 13Q-5 61 62 89Q-10 73 24 27Z" fill="#fffbd3" opacity=".8"/><g transform="translate(52 15) scale(.43)">${star}</g><g transform="translate(45 46) scale(.14)">${shine}</g>`,
  cup:`<ellipse cx="49" cy="85" rx="48" ry="10" fill="${gold}" ${edge}/><circle cx="81" cy="57" r="15" fill="none" stroke="${gold}" stroke-width="7"/><path d="M7 39H83Q80 102 25 80Q10 70 7 39" fill="url(#china)" ${edge}/><ellipse cx="45" cy="39" rx="37" ry="11" fill="#632812" stroke="${gold}" stroke-width="4"/><path d="M17 40Q44 26 69 40Q45 33 33 40T51 41" fill="#ffda91"/><path d="M34 30Q44 22 33 15T36 0M51 31Q59 25 51 18T54 4" stroke="#fff8d5" fill="none" stroke-width="3"/><path d="M44 76L30 62A8 8 0 0 1 44 55A8 8 0 0 1 58 62Z" fill="#b41a26"/>`,
  ball:`<circle cx="50" cy="50" r="46" fill="url(#china)" stroke="#20201a" stroke-width="2"/>${rotate(5,'<path d="M50 50L50 14M34 10L50 4L66 10L60 23H40Z" stroke="#171e2b" stroke-width="2" fill="#151929"/>')}<path d="M50 30L70 44L62 67H38L30 44Z" fill="#121721"/>`,
  pearl:`${rotate(12,'<path d="M50 50Q15 6 50 5Q85 6 50 50" fill="url(#au)" stroke="#c3723d"/>')}<circle cx="50" cy="50" r="31" fill="url(#china)" stroke="#fff8da" stroke-width="2"/><circle cx="37" cy="37" r="7" fill="#fff"/>`,
  temple:`<path d="M50 4V88M30 33V86M70 33V86" stroke="#f2bc62" stroke-width="7"/>${repeat(3,i=>`<g transform="translate(50 ${10+i*20}) scale(${.66+i*.16} 1)"><path d="M-45 16Q-20 23 0 0Q20 23 45 16L32 27H-32Z" fill="${gold}" ${edge}/></g>`)}<path d="M10 89H90" stroke="${gold}" stroke-width="8"/>`,
  spade:`<path d="M50 3C28 27 3 35 5 57Q12 91 44 69L32 93H68L56 69Q88 91 95 57C97 35 72 27 50 3" fill="#141027" stroke="${gold}" stroke-width="5"/><g transform="translate(27 24) scale(.46)">${crown}</g>`,
  bee:`<g fill="url(#china)" stroke="#ad6508" stroke-width="2"><ellipse cx="24" cy="43" rx="20" ry="30" transform="rotate(-33 24 43)"/><ellipse cx="76" cy="43" rx="20" ry="30" transform="rotate(33 76 43)"/></g><path d="M31 4L50 29L69 4" fill="none" stroke="#291723" stroke-width="4"/><ellipse cx="50" cy="59" rx="23" ry="35" fill="url(#amber)" stroke="#27121b" stroke-width="3"/><path d="M28 42H72V54H28M28 65H72L67 77H33" fill="#241522"/><circle cx="50" cy="28" r="16" fill="#251624"/>`,
  eye:`<path d="M50 6L97 86H3Z" fill="${gold}" ${edge}/><path d="M50 24L81 79H19Z" fill="#192139"/><path d="M24 61Q50 34 76 61Q50 86 24 61" fill="#fff8db"/><circle cx="50" cy="60" r="12" fill="#0ba1be"/><circle cx="50" cy="60" r="7"/><circle cx="46" cy="55" r="3" fill="white"/>`,
  snow:rotate(6,'<path d="M50 50V4M34 15L50 29L66 15M42 39L50 32L58 39" stroke="#e1fffc" fill="none" stroke-width="5" stroke-linecap="round"/>'),
  seven:`<path d="M10 9H90V29Q56 61 57 93H23Q28 59 63 32H31V43H10Z" fill="url(#red)" stroke="${gold}" stroke-width="6"/><path d="M17 17H80L72 22H17Z" fill="#fff9cd"/>`,
  diamond:`<g color="#12afff">${jewel}</g>`,
  ruby:`<g color="#f40040">${jewel}</g>`,
  sun:`${rotate(14,'<path d="M45 24L50 0L55 24" fill="url(#au)"/>')}<circle cx="50" cy="50" r="29" fill="#130d2d" stroke="url(#au)" stroke-width="5"/><g transform="translate(52 0) scale(.38)">${shine}</g>`,
  heart:`<path d="M50 93Q-13 48 10 20Q30 -3 50 23Q70 -3 90 20Q113 48 50 93Z" fill="url(#red)" stroke="${gold}" stroke-width="3"/><path d="M15 38Q21 12 38 22Q24 22 15 38" fill="#fff7df"/>`,
  clover:`${rotate(4,'<path d="M50 50Q17 26 28 10Q38 0 50 13Q62 0 72 10Q83 26 50 50" fill="url(#green)" stroke="#ffe496" stroke-width="2"/>')}<circle cx="50" cy="50" r="6" fill="${gold}"/>`,
  bell:`<circle cx="50" cy="84" r="11" fill="${gold}"/><path d="M11 80Q23 70 23 45Q23 14 43 15V6H57V15Q77 16 77 45Q77 70 89 80Z" fill="${gold}" ${edge}/><path d="M33 59Q33 28 46 24L42 59Z" fill="#fffedd"/><path d="M20 71H80" stroke="#a34e00" stroke-width="4"/>`
};

function scene(name){
  if(name==='dune')return '<path d="M0 130L42 78L89 140L159 110L205 56L260 132L300 106V200H0"/><path d="M0 148Q58 110 152 160T300 128V200H0Z"/>';
  if(name==='wave')return repeat(3,i=>`<path transform="translate(0 ${i*15})" d="M0 125q18 -17 36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0" fill="none" stroke="currentColor" stroke-width="8"/>`);
  if(name==='leaf'||name==='palm'){
    const plant=name==='leaf'?repeat(9,i=>`<path transform="rotate(${i*12-85} 0 177)" d="M0 177Q-18 126 5 ${65+(i%3)*16}Q29 133 0 177"/>`):
      '<path d="M10 185Q34 138 43 85Q38 143 26 185"/>'+repeat(8,i=>`<path d="M43 85Q65 49 106 86Q76 76 43 85" transform="rotate(${i*44} 43 85)"/>`);
    return plant+`<g transform="translate(300 0) scale(-1 1)">${plant}</g>`;
  }
  return repeat(16,i=>{
    const y=95+((i*37)%57);
    return `<path d="M${i*20-4} 200V${y}l11 -${name==='spire'?44:3}l11 ${name==='spire'?44:3}V200Z"/>`;
  });
}
export function definitions(){
  return `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
    ${gradient('au','fffad0 f4bd52 fff2a3 d68924 ffdf76')}
    ${gradient('red','ffad7c ff3445 d40023 6d0025',true)}
    ${gradient('green','ccff74 4fd22a 009342 024226',true)}
    ${gradient('amber','fff9a4 ffd643 f19a10 c14e07',true)}
    ${gradient('grape','f4b4ff b655e0 6326b5 371056',true)}
    ${gradient('china','fffef6 fffbdb d5bdb3 938097',true)}
    <clipPath id="fruitMask"><rect x="22" y="33" width="56" height="65" rx="26"/></clipPath>
    ${Object.entries(shapes).map(([id,path])=>`<symbol id="art-${id}" viewBox="0 0 100 100">${path}</symbol>`).join('')}
    <symbol id="rays" viewBox="0 0 300 210">${repeat(42,i=>`<path d="M150 103L141 -106H159Z" transform="rotate(${i*360/42} 150 103)" fill="#fff2a1"/>`)}</symbol>
    ${['spire','city','leaf','palm','dune','wave'].map(id=>`<symbol id="bg-${id}" viewBox="0 0 300 200">${scene(id)}</symbol>`).join('')}
  </defs></svg>`;
}
export function art(id){return `<svg aria-hidden="true" viewBox="0 0 100 100"><use href="#art-${id}"/></svg>`;}
export function panorama(game){
  return `<svg class="sky" aria-hidden="true" viewBox="0 0 300 200">
    <use href="#rays" opacity=".095" width="300" height="210"/>
    <use href="#bg-${game.scene}" fill="currentColor" opacity=".69"/>
    <g fill="none" stroke="#ffdc8c"><circle cx="150" cy="103" r="63" opacity=".64"/><circle cx="150" cy="103" r="59" stroke-dasharray="1 4" stroke-width="2"/></g>
    ${repeat(26,i=>`<use href="#art-glint" opacity="${.52+(i%4)*.14}" width="${5+i%5*3}" height="${5+i%5*3}" x="${i%2?184+(i*29)%96:12+(i*27)%79}" y="${40+i*41%111}"/>`)}
  </svg>`;
}
