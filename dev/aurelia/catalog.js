// Title, Bulgarian title, illustration, price, foil layout, palette, landscape
export const catalog = [
  ['Cherry Royale','Кралски череши','cherry',10,'grid','f03c56 970d35 380722','leaf'],
  ['Pineapple Isle','Златен ананас','pine',20,'hive','04b998 00615b 032d34','palm'],
  ['Midnight Magic','Полунощ','moon',50,'arch','9857e2 4b2196 190d49','spire'],
  ['Café Doré','Златно кафе','cup',50,'round','ed8634 9e421f 431720','city'],
  ['Golden Goal','Златен гол','ball',100,'goal','20b36c 08663e 012731','city'],
  ['Desert Star','Пустинна звезда','star',100,'round','f2853b 94253c 370e3d','dune'],
  ['Ocean Pearl','Морска перла','pearl',200,'hive','15b9f4 07569e 061a50','wave'],
  ['Jade Temple','Нефритен храм','temple',200,'pyramid','59c087 167564 093240','spire'],
  ['Royal Flush','Роял флъш','spade',500,'arch','e45061 9a163a 32082e','city'],
  ['Honey Gold','Златен мед','bee',500,'hive','e9a225 a05210 412411','leaf'],
  ['Crimson Nile','Червен Нил','eye',1000,'pyramid','e65c24 a7241e 441025','dune'],
  ['Polar Night','Полярна нощ','snow',1000,'round','2aabc9 2956a1 121845','spire'],
  ['Crown Jewels','Кралска корона','crown',2000,'goal','ab71ec 53257b 260f42','city'],
  ['Lucky Seven','Седмица','seven',2000,'grid','d93458 921d43 320623','city'],
  ['Blue Diamond','Син диамант','diamond',5000,'hive','0ecfdd 075ea7 111751','wave'],
  ['Solar Eclipse','Затъмнение','sun',5000,'arch','ef8330 63356c 211139','dune']
].map(([en,bg,id,price,layout,palette,scene])=>({
  en,bg,id,price,layout,scene,palette:palette.split(' ').map(v=>'#'+v),
  size:({grid:9,hive:7,arch:7,round:8,goal:6,pyramid:10})[layout]
}));
export const groups=[
  ['Pocket change','Джобни пари'],
  ['The classics','Класически'],
  ['Special edition','Специална серия'],
  ['High stakes','Високи залози']
];

// Slot order corresponds to the payout tiers, independent of the artwork.
const themes={
  cherry:'lemon grape melon cherry ruby crown', pine:'melon lemon cherry pine pearl crown',
  cup:'heart lemon grape cup cherry crown', moon:'star snow clover moon ruby sun',
  ball:'clover star bell ball ruby crown',star:'sun eye bell star ruby crown',
  pearl:'star snow moon pearl diamond crown',temple:'clover sun star temple ruby crown',
  spade:'heart clover star spade ruby crown',bee:'lemon clover sun bee ruby crown',
  eye:'heart sun moon eye ruby crown',snow:'star moon pearl snow diamond crown',
  crown:'heart spade star bell ruby crown',seven:'heart clover star bell ruby crown',
  diamond:'snow pearl star moon diamond crown',sun:'star moon eye sun ruby crown'
};
export const symbols={
  none:['No match','Без съвпадение'],seven:['Seven','Седмица'],lemon:['Lemon','Лимон'],
  grape:['Grapes','Грозде'],melon:['Melon','Диня'],cherry:['Cherries','Череши'],
  pine:['Pineapple','Ананас'],pearl:['Pearl','Перла'],cup:['Coffee','Кафе'],
  heart:['Heart','Сърце'],clover:['Clover','Детелина'],ruby:['Ruby','Рубин'],
  star:['Star','Звезда'],moon:['Moon','Луна'],sun:['Sun','Слънце'],snow:['Snowflake','Снежинка'],
  spade:['Spade','Пика'],temple:['Temple','Храм'],bee:['Bee','Пчела'],ball:['Ball','Топка'],
  eye:['Eye','Око'],diamond:['Diamond','Диамант'],bell:['Bell','Камбанка'],crown:['Crown','Корона']
};
export function faces(game){
  return ['none',...themes[game.id].split(' '),'seven'];
}
