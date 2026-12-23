import basics from './basics.js';
import systems from './systems.js';
import aiops from './aiops.js';
import {incident} from './incident.js';
import foundations from './foundations.js';
import infra from './infra.js';
import shipping from './shipping.js';
import practice from './practice.js';

const content = {...foundations, ...infra, ...shipping, ...practice};
const guide = slug => slug.endsWith('/') ? slug : slug + '.html';

// At each checkpoint the player has three jobs and three tools. Each
// completed job uses one tool. The order of the buttons is shuffled.
const original = [
  {
    icon: 'terminal', en: 'Your first commands', bg: 'Първи команди',
    lessons: ['First_setup','linux-commands','mac-commands','how_to','scripts','git'],
    mission: {
      en: ['Find the price list', 'You are in the folder above shop. Read the price list using the terminal.',
        ['Enter the shop folder.', 'cd shop', 'The current folder is now shop.'],
        ['Check which files are in the folder.', 'ls', 'The listing shows prices.txt and logo.png.'],
        ['Read the contents of the price list.', 'cat prices.txt', 'The file says “Notebook €4”.']],
      bg: ['Намери ценовата листа', 'Намираш се в папката над shop. Прочети ценовата листа през терминала.',
        ['Влез в папката shop.', 'cd shop', 'Вече си в папката shop.'],
        ['Провери какви файлове има вътре.', 'ls', 'Виждаш prices.txt и logo.png.'],
        ['Прочети съдържанието на ценовата листа.', 'cat prices.txt', 'Във файла пише „Тетрадка 4 €“.']]
    }
  },
  {
    icon: 'globe', en: 'How the web works', bg: 'Как работи интернет',
    lessons: ['network_layers','dns','udp_tcp','api-server','rest-api','graphql'],
    mission: {
      en: ['Trace an order lookup', 'A customer wants to read order 7. Build the route from the browser to the shop’s REST API.',
        ['Look up the address of the shop’s server.', 'DNS', 'The browser now has an IP address.'],
        ['Choose an ordered, reliable transport for this connection.', 'TCP', 'The connection can deliver bytes in order.'],
        ['Request the existing order.', 'GET /orders/7', 'The server returns order 7.']],
      bg: ['Проследи заявка за поръчка', 'Клиент иска да види поръчка 7. Проследи пътя от браузъра до REST API на магазина.',
        ['Намери адреса на сървъра на магазина.', 'DNS', 'Браузърът вече има IP адрес.'],
        ['Избери надежден пренос със запазване на реда.', 'TCP', 'Байтовете могат да пристигнат в правилния ред.'],
        ['Поискай съществуващата поръчка.', 'GET /orders/7', 'Сървърът връща поръчка 7.']]
    }
  },
  {
    icon: 'cloud', en: 'Cloud networks', bg: 'Облачни мрежи',
    lessons: ['cloud-models','vpc','subnets','nat','security-groups','load-balancing'],
    mission: {
      en: ['Connect the shop', 'Three network components are missing. Match each one to its job.',
        ['Distribute incoming visits among healthy servers.', 'Load balancer', 'Customers can reach an available server.'],
        ['Filter which connections can reach the database.', 'Security group', 'Only allowed connections get through.'],
        ['Share a public address for outgoing updates.', 'NAT gateway', 'Replies can find the computer that asked for them.']],
      bg: ['Свържи магазина', 'Липсват три мрежови компонента. Избери подходящия за всяка задача.',
        ['Разпредели заявките между работещите сървъри.', 'Балансьор на натоварването', 'Клиентите стигат до работещ сървър.'],
        ['Ограничи връзките до базата данни.', 'Група за сигурност', 'Преминават само разрешените връзки.'],
        ['Осигури общ публичен адрес за изтегляне на обновления.', 'NAT шлюз', 'Отговорите стигат до съответния компютър.']]
    }
  },
  {
    icon: 'data', en: 'Data, storage & AI', bg: 'Данни, съхранение и ИИ',
    lessons: ['storage-types','database-types','caching','llm'],
    mission: {
      en: ['Stock the catalogue', 'The shop has new photos, orders and a popular product page. Decide where to put each one.',
        ['Save each photo as a file with its own key.', 'Object storage', 'Each image has a key for retrieval.'],
        ['Link customers and orders in tables.', 'Relational database', 'Each order can refer to a customer by ID.'],
        ['Serve a temporary copy of a popular page.', 'Cache', 'Repeat visits can reuse the saved page.']],
      bg: ['Попълни каталога', 'Магазинът има нови снимки, поръчки и популярна продуктова страница. Избери къде да ги пазиш.',
        ['Запази всяка снимка като файл със собствен ключ.', 'Обектно хранилище', 'Всяка снимка се намира по ключ.'],
        ['Свържи клиентите и поръчките в таблици.', 'Релационна база данни', 'Всяка поръчка може да сочи към номер на клиент.'],
        ['Запази временно копие на популярната страница.', 'Кеш', 'При следващо посещение може да се използва копието.']]
    }
  },
  {
    icon: 'key', en: 'Access & automation', bg: 'Достъп и автоматизация',
    lessons: ['iam','saml2aws','resource-groups','iac','terraform','cloudformation'],
    mission: {
      en: ['Preview a change', 'An engineer needs to review proposed changes to the test environment.',
        ['Choose the tool for signing in to AWS through a work account.', 'saml2aws', 'The engineer has temporary credentials.'],
        ['Find the resources grouped by environment.', 'Resource groups', 'The engineer identifies the test resources.'],
        ['Preview the infrastructure changes without applying them.', 'Terraform plan', 'The engineer can review what would be created or removed.']],
      bg: ['Прегледай промяна', 'Инженер трябва да провери предложени промени в тестовата среда.',
        ['Избери инструмент за достъп до AWS със служебен профил.', 'saml2aws', 'Инженерът получава временни данни за достъп.'],
        ['Намери ресурсите, групирани по среда.', 'Групи ресурси', 'Инженерът разпознава тестовите ресурси.'],
        ['Виж предстоящите промени, без да ги прилагаш.', 'Terraform plan', 'Виждаш какво ще се създаде или премахне.']]
    }
  },
  {
    icon: 'box', en: 'Running applications', bg: 'Стартиране на приложения',
    lessons: ['containers','kubernetes','helm','openshift','serverless','labs'],
    mission: {
      en: ['Run three copies', 'Get a containerised shop running on Kubernetes.',
        ['Package the app with its dependencies.', 'Container image', 'Each copy can use the same package.'],
        ['Keep three copies of the Pod running.', 'Deployment', 'The controller will replace missing copies.'],
        ['Give the copies a stable address inside the cluster.', 'Service', 'Other apps can now reach the shop by one name.']],
      bg: ['Пусни три копия', 'Стартирай магазина в контейнери с Kubernetes.',
        ['Опаковай приложението със зависимостите му.', 'Контейнерен образ', 'Всяко копие може да използва същия пакет.'],
        ['Поддържай три работещи копия на Pod.', 'Deployment', 'Контролерът ще възстановява липсващите копия.'],
        ['Дай на копията постоянен адрес в клъстера.', 'Service', 'Другите приложения достигат магазина чрез едно име.']]
    }
  },
  {
    icon: 'activity', en: 'Releases & recovery', bg: 'Внедряване и възстановяване',
    lessons: ['cicd','monitoring','itsm','disaster-recovery','well-architected'],
    mission: {
      en: ['Review an outage', 'The shop stopped at 14:00, came back at 14:25 and recovered orders through 13:55.',
        ['Record how long the shop was offline.', '25 min', 'It took 25 minutes to get back online.'],
        ['Record how much recent work might be lost.', '5 min', 'The latest usable copy was five minutes old at 14:00.'],
        ['Pick the tool for showing the incident on a dashboard.', 'Grafana', 'The team can now compare the measurements over time.']],
      bg: ['Анализирай прекъсването', 'Магазинът спира в 14:00 и заработва в 14:25. Възстановени са поръчките до 13:55.',
        ['Колко дълго не работи магазинът?', '25 мин', 'Възстановяването отнема 25 минути.'],
        ['За какъв период може да липсват поръчки?', '5 мин', 'В 14:00 последното годно копие е на пет минути.'],
        ['Избери инструмент за показване на инцидента на табло.', 'Grafana', 'Екипът може да сравни стойностите във времето.']]
    }
  },
  {
    icon: 'shop', en: 'An online business', bg: 'Онлайн бизнес',
    lessons: ['google-business/','my-business-payments/'],
    mission: {
      en: ['Help a local bakery', 'The owner has three questions about the bakery’s online presence.',
        ['Which listing can customers see on Maps?', 'Business Profile', 'Customers see the bakery’s public information.'],
        ['Where do I check an interrupted checkout?', 'Order history', 'Find the original order by its ID.'],
        ['What shows when a confirmed plan expires?', 'Access end date', 'You have checked the listing, the order and the plan.']],
      bg: ['Помогни на квартална пекарна', 'Собственикът има три въпроса за присъствието на пекарната онлайн.',
        ['Какво виждат клиентите в Карти?', 'Бизнес профил', 'Клиентите виждат публичната информация за пекарната.'],
        ['Къде да проверя прекъснато плащане?', 'История на поръчките', 'Намери първоначалната поръчка по номера ѝ.'],
        ['Как да разбера докога важи потвърден план?', 'Крайна дата на достъпа', 'Провери профила, поръчката и срока на плана.']]
    }
  }
];

// IDs from the original course are retained so adding a prerequisite does
// not move someone's credit to another subject.
const legacyIds=[];
for (const [i,ch] of original.entries()){
  ch.id=String(i+1);
  legacyIds.push(...ch.lessons.map(slug=>slug.toLowerCase().replace(/\/$/,'')), 'mission-'+ch.id);
}
const [connect,scale,mlops]=systems;
export const tracks=[
  {en:'Computer essentials',bg:'Основи на компютрите',chapters:[...basics,original[0]]},
  {en:'Networks & cloud',bg:'Мрежи и облачни услуги',chapters:[connect,original[1],original[2],original[3],scale]},
  {en:'Build & operate',bg:'Разработка и поддръжка',chapters:original.slice(4)},
  {en:'AI operations',bg:'ИТ операции с ИИ',chapters:[...aiops,mlops]}
];
export const chapters=tracks.flatMap(track=>track.chapters);
export const stops=[];
let lessonNumber=0;
for (const [index,ch] of chapters.entries()){
  ch.start=stops.length;
  const legacy=Array.isArray(ch.lessons);
  const keys=legacy?ch.lessons:Object.keys(ch.lessons);
  for (const slug of keys) {
    const file=legacy?guide(slug):null;
    const topic=legacy?content[file]:ch.lessons[slug];
    stops.push({id:slug.toLowerCase().replace(/\/$/,''),file,chapter:index,limit:3,...topic,number:++lessonNumber});
  }
  ch.lessons=keys;
  ch.end=stops.length;
  stops.push({id:'mission-'+ch.id,chapter:index,mission:ch.mission,limit:3});
}
export const lessonCount=lessonNumber;
export const finalIndex=stops.length;
stops.push({id:'incident',final:true,limit:incident.en.jobs.length});
export const total=stops.reduce((sum,s)=>sum+s.limit,0);
export const key='techbuddy.path.v2';
export const legacyKey='techbuddy.path.v1';

export function readProgress(value,old){
  const progress={levels:{}};
  let saved;
  try { saved=JSON.parse(value); } catch { /* Start from any valid earlier course record. */ }
  for(const s of stops){
    const n=saved?.levels?.[s.id];
    if(Number.isInteger(n) && n>0 && n<=s.limit)progress.levels[s.id]=n;
  }
  const position=Number(old);
  if(Number.isInteger(position) && position>0 && position<=legacyIds.length*3){
    legacyIds.forEach((id,i)=>{
      const level=Math.min(3,position-i*3);
      if(level>0)progress.levels[id]=Math.max(progress.levels[id]||0,level);
    });
  }
  // An old browser, partial record or fabricated finish URL cannot grant
  // a final result without the prerequisite lessons and challenges.
  if(nextIndex(progress)<finalIndex)delete progress.levels.incident;
  if(nextIndex(progress)===stops.length && /^\d{4}-\d\d-\d\d$/.test(saved?.completed) &&
     Number.isFinite(Date.parse(saved.completed)))progress.completed=saved.completed;
  return progress;
}
export function merge(progress,other){
  for(const [id,n] of Object.entries(other.levels))progress.levels[id]=Math.max(n,progress.levels[id]||0);
  if(other.completed)progress.completed=other.completed;
}
export function nextIndex(progress) {
  const index=stops.findIndex(s=>progress.levels[s.id]!==s.limit);
  return index<0?stops.length:index;
}
export function available(progress,index) {
  return index===nextIndex(progress)||Boolean(progress.levels[stops[index]?.id]);
}
export function earn(progress,index,step) {
  const s=stops[index];
  if(!s||!available(progress,index)||step!==(progress.levels[s.id]||0)||step>=s.limit)return;
  progress.levels[s.id]=step+1;
  if (s.final && step+1===s.limit) {
    const today=new Date();
    progress.completed=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  }
}
export function stats(progress){
  let lessons=0,badges=0,steps=0;
  for(const s of stops){
    const n=progress.levels[s.id]||0;
    steps+=n;
    if(n===s.limit && !s.final) s.mission?badges++:lessons++;
  }
  const complete=steps===total;
  return {lessons,badges,steps,complete,xp:lessons*10+badges*30+(complete?100:0)};
}

export function reference(file, lang) {
  if (lang==='bg' && file.endsWith('/')) return '../'+file+'bg.html';
  return '../'+file+(file==='disaster-recovery.html'?'?lang='+lang:'');
}
export function mix(options) {
  const ids = options.map((_,i)=>i);
  for (let i=ids.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids;
}
