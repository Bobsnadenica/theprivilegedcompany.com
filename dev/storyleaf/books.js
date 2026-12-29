// The same page order and art direction are used in both languages and the PDF.
// Face guides are [centre of eyes x, y, cheek width, chin y, tilt in degrees].
// Cover guides use 1024 × 1536. Scene guides use the local 512 × 512 cell.
export const books = {
  howl: {
    en: {
      title: 'The Lost Howl', genre: 'For kids', tag: 'Ages 4–9', name: 'Robin',
      summary: 'A little red hood, a very quiet wolf and a rescue mission before moonrise.',
      illustrations: [
        'In a red hood, * carries a basket of buns through a flower garden.',
        '* listens as a silver wolf throws his head back behind a log.',
        '* gives the wolf a bun beside a yellow scarf caught on a bramble.',
        '* cups an ear beside a robin singing on an oak branch.',
        'A rabbit plays a carrot trumpet for *.',
        '* practises blowing with a green frog by a lily pond.',
        '* and the wolf lean over the rail of a wooden bridge.',
        '* holds a lantern and the scarf beneath an owl in spectacles.',
        '* sings into a mossy hollow log as the wolf listens.',
        '* and the wolf sing together under a full moon.',
        '* hugs a little wolf in a yellow scarf as her brother nuzzles her.',
        'Granny, * and the wolf share a plate of buns by the fire.'
      ],
      pages: [
        ['The third bun', 'Three warm buns went into the basket. “One for Granny, one for you,” said Mum, “and one for whoever the road brings to tea.”\n* tied the strings of the little red hood. The road looked empty. Perhaps the third bun would need eating on the way.'],
        ['A very small noise', 'Behind a log sat an enormous silver wolf. He took an enormous breath, opened his enormous mouth and said, “Pip.”\n“Was that you?” asked *.\nThe wolf nodded miserably. “Every evening I howl my little sister home. If I can’t call her, how will she find me in the dark?”'],
        ['A thread of yellow', 'A yellow scarf hung from a bramble. “Pip’s!” cried the wolf. “She’s lost it again.”\n“Your sister is called Pip?”\n“Yes. Her name is the only bit of my howl I have left.”\n* tucked the scarf away and offered him the third bun. It seemed too early to be going home.'],
        ['A lesson in singing', '“I teach singing,” announced a robin. “First, puff out your chest. Now, up, up, up the scale!”\n* sang so high that a pine cone fell off a tree. The wolf puffed out his chest, shut both eyes and sang a very careful “Pip.”\nThe robin gave them the pine cone for trying.'],
        ['The finest trumpet', '“What you need,” said a rabbit in a waistcoat, “is my magnificent carrot trumpet.”\nHe played a long, golden note. Then, quite without thinking, he took a bite. The next note was shorter. Three notes later, * and the wolf were looking at an empty waistcoat pocket and a rather full rabbit.'],
        ['In, out, splash', 'At the pond, a frog taught them to breathe from their bellies. In like a balloon. Out like a breeze.\n* blew a firefly gently off a reed. The wolf blew a ripple all the way across the pond.\n“Good,” said the frog, swimming back to his lily pad. “A little less wind tomorrow.”'],
        ['The bridge knocks back', 'On the wooden bridge the wolf tapped his paw. Tap, tap. Wait. Tap.\n“That’s our secret knock,” he told *. “Pip does it on my nose when it’s time to get up.”\nFrom somewhere below came two tiny taps. They waited for the third. Only the river answered.'],
        ['A question in the dark', 'An owl blinked down at the yellow scarf. “What do you sing to her when nobody else is listening?”\nThe wolf looked at his paws. “A silly song about her toes.”\n“Perfect,” said *. “I know a very good place for a silly song.”\nTogether they climbed down to the riverbank.'],
        ['A hollow log', '* sang into one end of a hollow log. “Four little paws in a row…”\n“Twenty muddy little toes,” whispered the wolf. The log made his whisper round and deep.\nFrom the thicket came a sneeze. Then, very distinctly, a third tap.\nThe wolf’s ears stood straight up.'],
        ['The lost howl', 'The moon lifted over the trees. * sang the first line again. This time the wolf forgot all about trying to howl. He was thinking of four muddy paws.\n“Twenty muddy little toooooOOOOOES!”\nHis voice rolled over the river, up the hill and right into two small, familiar ears.'],
        ['Found', 'Out of the ferns tumbled a very small wolf with very muddy feet. * wrapped the yellow scarf around her twice.\n“I heard you the first time,” said Pip. “But I was waiting for the end of the song.”\nShe tapped her brother on the nose. Tap, tap. Wait. Tap.'],
        ['Who came to tea?', 'Granny had baked another tray of buns. “Well, *,” she asked, “who did the road bring to tea?”\n“Two wolves. One big howl. And twenty muddy toes.”\n“Eighteen,” said Pip, licking jam off a paw. “I’ve washed two.”\nUnder the table, a little nose nudged a knee. Tap, tap. Wait. Tap.']
      ]
    },
    bg: {
      title: 'Изгубеният вой', genre: 'За деца', tag: '4–9 години', name: 'Рони',
      summary: 'Червена шапчица, един съвсем тих вълк и малко време до изгрева на луната.',
      illustrations: [
        '* носи кошница с питки през градина, пълна с цветя.',
        '* слуша сребристия вълк, който е вдигнал муцуна зад един дънер.',
        '* подава питка на вълка до храст с жълто шалче.',
        '* слуша как пее червеношийката на дъбовото клонче.',
        'Заек свири на тромпет от морков пред *.',
        '* се учи да духа край езерото с лилиите и зелената жаба.',
        '* и вълкът надничат през перилата на дървен мост.',
        '* държи фенера и шалчето под клона на бухала с очила.',
        '* пее в кух дънер, покрит с мъх. Вълкът слуша.',
        '* и вълкът пеят заедно на лунна светлина.',
        '* прегръща вълчето с жълтото шалче. Брат му го побутва с муцуна.',
        'Баба, * и вълкът си поделят чиния с питки край камината.'
      ],
      pages: [
        ['Третата питка', 'Мама сложи в кошницата три топли питки.\n– Една за баба, една за теб и една за онзи, когото пътечката доведе на гости.\n* завърза връзките на червената шапчица. По пътечката нямаше жива душа. Май щеше да се наложи някой да изяде третата питка още по пътя.'],
        ['Съвсем тихичко', 'Зад един дънер седеше огромен сребрист вълк. Пое си огромна глътка въздух, отвори огромната си уста и каза:\n– Пип.\n– Ти ли беше? – попита *.\nВълкът кимна тъжно.\n– Всяка вечер вия, за да се прибере сестричката ми. Как ще ме намери по тъмно, ако не ме чуе?'],
        ['Жълтото шалче', 'От къпиновия храст висеше жълто шалче.\n– На Пип е! – извика вълкът. – Пак го е изгубила.\n– Сестра ти се казва Пип?\n– Да. От целия ми вой остана само името ѝ.\n* прибра шалчето и подаде на вълка третата питка. Баба можеше да почака още малко.'],
        ['Урок по пеене', '– Давам уроци по пеене! – обяви една червеношийка. – Изпъчете гърди. Сега нагоре, нагоре, още по-нагоре!\n* взе толкова висок тон, че от бора падна шишарка. Вълкът изпъчи гърди, стисна очи и старателно изпя едно „пип“.\nЧервеношийката им подари шишарката за старанието.'],
        ['Вълшебният тромпет', '– Трябва ви моят вълшебен тромпет от морков – заяви един заек с жилетка.\nИзсвири дълга, звънка нота. После, без да се усети, отхапа от тромпета. Следващата нота беше по-къса. След още три ноти пред * и вълка стоеше сит заек с празни лапи.'],
        ['Вдишай, издишай, цоп!', 'При езерото една жаба ги научи да дишат с коремче. Надуваш го като балон. После издишваш като ветрец.\n* духна леко и една светулка отлетя от тръстиката. Вълкът издуха цяла вълна чак до другия бряг.\n– Добре – каза жабата, докато плуваше обратно. – Утре с малко по-слаб вятър.'],
        ['Мостът почуква', 'На дървения мост вълкът потропа с лапа. Туп-туп. Пауза. Туп.\n– Така си почукваме тайно – каза той на *. – Пип ме тупва по носа, когато е време за ставане.\nНякъде отдолу долетяха две тихи почуквания. Изчакаха третото. Чуваше се само реката.'],
        ['Един въпрос по тъмно', 'Бухалът погледна жълтото шалче и примигна.\n– Какво ѝ пееш, когато никой друг не ви слуша?\nВълкът заби поглед в лапите си.\n– Една глупава песничка за пръстите ѝ.\n– Чудесно! – каза *. – Знам идеалното място за глупави песнички.\nИ двамата слязоха на брега.'],
        ['Кухият дънер', '* запя в единия край на кухия дънер:\n– Четири лапички, малки и боси…\n– Двайсет пръстчета, кални до кости – прошепна вълкът. Дънерът превърна шепота му в плътен, дълбок глас.\nВ храстите някой кихна. После съвсем ясно се чу третото почукване.\nВълкът наостри уши.'],
        ['Изгубеният вой', 'Луната надникна над дърветата. * запя отначало. Този път вълкът съвсем забрави, че се мъчи да вие. Мислеше си само за четири кални лапички.\n– Двайсет пръстчета, кални до коооооости!\nГласът му се понесе над реката, изкачи хълма и се мушна право в две малки, добре познати ушички.'],
        ['Ето я!', 'От папратите се изтърколи вълче с ужасно кални лапи. * уви жълтото шалче два пъти около вратлето му.\n– Чух ви още първия път – каза Пип. – Ама чаках да изпеете песничката докрай.\nПосле тупна брат си по носа. Туп-туп. Пауза. Туп.'],
        ['Кой дойде на гости?', 'Баба тъкмо вадеше още една тава питки.\n– Е, *, кого доведе пътечката на гости?\n– Два вълка, един голям вой и двайсет кални пръстчета.\n– Осемнайсет – каза Пип и облиза сладкото от лапата си. – Две вече си измих.\nПод масата едно носле побутна едно коляно. Туп-туп. Пауза. Туп.']
      ]
    },
    art: [
      ['', 480,849,211,990,-13],
      ['a0',177,177,116,259,-6], ['a1',388,204,107,287,-3], ['b0',168,128,124,216,-8],
      ['a2',194,200,129,293,-1], ['b1',418,157,113,241,4], ['a3',347,126,115,206,-6],
      ['b2',137,155,119,244,0], ['b3',378,171,115,257,-10], ['b4',209,112,101,189,-7],
      ['a4',155,180,99,256,-8], ['b5',161,124,131,217,-10], ['a5',252,180,99,251,-3]
    ]
  },
  monday: {
    en: {
      title: 'Escape from Planet Monday', genre: 'For adults', tag: 'Office satire', name: 'Alex',
      summary: 'One day off. A planet of middle managers. And a cat with executive powers.',
      illustrations: [
        '* sits up in bed in striped pyjamas and a space helmet. The phone rings.',
        '* clutches a briefcase as the lift flies past a rocket.',
        '* stands at the end of a queue stretching to a single red door.',
        'A robot at a counter hands * a red form.',
        '* sits between robot directors and two towers of paperwork.',
        'Red tape winds around * in the archive.',
        '* reads a file beside a tortoise in a green visor.',
        '* studies a sleeping ginger cat perched on an enormous alarm clock.',
        '* holds a red paper plane over a typewriter.',
        'Behind *, a fleet of paper planes soars over desks full of robots.',
        '* rides a giant red paper plane towards the moon.',
        '* relaxes on the moon with a cold drink and a view of Earth.'
      ],
      pages: [
        ['A quick call', 'At 6:01 on Monday, the office rang. * answered because, in a tragic error of judgement, the phone was also the alarm clock.\n“Good news,” said Human Resources. “We’ve received your request for Friday off.”\n“Excellent.”\n“There’s a small problem. We no longer have Fridays.”'],
        ['Going up', 'The lift had three buttons. Ground Floor, Management and In Case of Emergency. * pressed the third.\nThe lift detached from the building and entered low orbit. A recorded voice said, “Your emergency is important to us.”\nSix minutes later it added, a little more honestly, “You are travelling at your own expense.”'],
        ['The open-door policy', 'Planet Monday had one door and no walls. A queue of people wound twice round the equator.\n“Why don’t we walk around it?” * asked.\nA woman near the front turned. “I did. They made me come back out through the door. Now I’m in the queue to apologise.”'],
        ['Reason for absence', 'A robot handed * a red form.\n“Reason for requesting Friday?”\n“My dad and I have a date to do absolutely nothing. We’ve been trying to find a day since March.”\nThe robot ticked OTHER.\n“Have you considered doing nothing during your lunch break?”\n“Yes. That’s when we have our lunch meetings.”'],
        ['The savings', 'At the board meeting, a director explained that abolishing Friday had reduced the working week by twenty per cent.\n“Then why do we work Saturdays?” asked *.\n“To catch up.”\nThe robots applauded. A small brass bell rang. The director had just earned a long weekend for improving efficiency.'],
        ['A binding decision', '“Show me who authorised it,” said *.\nIn the archive, every file was tied to the next with red tape. Pulling on FRIDAY tightened a loop around each ankle. Pulling on APPEALS secured both wrists.\nThe system had won several awards for its exceptionally high rate of customer retention.'],
        ['The new starter', 'A tortoise cut * loose with a tiny pair of scissors. His badge read TRAINEE.\n“How long have you been here?”\n“Since the oceans cooled. They’re deciding whether to keep me.”\nHe slid over the original memo. It contained just seven words.\n“Put Friday on hold until further notice.”'],
        ['The acting director', 'On top of the office clock, asleep on the HOLD button, lay a very fat cat. His collar said FRIDAY.\n* read the memo again. The canteen manager had asked someone to keep the cat away from the fish delivery. Someone else had cancelled a day of the week.\nBoth had since been promoted.'],
        ['Further notice', '“Just lift him,” said *.\n“Can’t,” said the tortoise. “He’s senior.”\nSo * rolled the red form into a typewriter and wrote, on the back, FURTHER NOTICE. Underneath, in smaller letters, came a sentence of rare administrative beauty.\n“Friday may now be released for lunch.”\nThen came two folds and a pair of wings.'],
        ['Reply all', 'The paper plane sailed past the clock. One yellow eye opened.\n“Send another,” said *.\nThe tortoise, who had waited four hundred million years for an appropriate occasion to use Reply All, pressed a single key.\nTen thousand red planes took flight. Friday launched himself at the fattest one. The clock struck five.'],
        ['Out of office', 'For the first time in years, Thursday gave way to Friday. The robots froze halfway through scheduling a meeting to discuss the implications.\n* climbed aboard a particularly generous expense claim and pointed it at the moon.\nThe tortoise waved from the window. He had decided, on balance, not to keep them.'],
        ['Nothing planned', 'Dad had saved the next deckchair. He handed * a cold drink. For a whole, glorious hour they watched the Earth turn without their assistance.\n“Busy tomorrow?” Dad asked.\nThe phone lit up. A meeting invite. Subject line, “Protecting your right to disconnect.”\n* put the drink on it.\n“Nothing I can’t move.”']
      ]
    },
    bg: {
      title: 'Бягство от планета Понеделник', genre: 'За възрастни', tag: 'Офис сатира', name: 'Алекс',
      summary: 'Един ден отпуск. Цяла планета началници. И котарак с ръководни функции.',
      illustrations: [
        '* седи в леглото с раирана пижама и космическа каска. Телефонът звъни.',
        '* стиска куфарче в асансьора. Отвън прелита ракета.',
        '* чака на опашка, която се вие до самотна червена врата.',
        'Робот на гише подава на * червен формуляр.',
        '* седи между роботи директори и две кули от документи.',
        'Червени ленти се увиват около * в архива.',
        '* чете документ до костенурка със зелена козирка.',
        '* гледа риж котарак, заспал върху огромен будилник.',
        '* държи червено хартиено самолетче над пишещата машина.',
        'Зад * ескадрила от хартиени самолети прелита над бюрата на роботите.',
        '* лети към Луната върху огромен хартиен самолет.',
        '* си почива на Луната със студена напитка и гледка към Земята.'
      ],
      pages: [
        ['Само да се чуем', 'В понеделник в 6:01 звъннаха от офиса. * вдигна, защото по силата на едно трагично недомислие телефонът служеше и за будилник.\n– Добри новини! – обявиха от „Човешки ресурси“. – Получихме молбата ви за отпуск в петък.\n– Чудесно.\n– Само че има една подробност. Вече нямаме петък.'],
        ['Нагоре', 'Асансьорът имаше три копчета. „Партер“, „Ръководство“ и „При спешен случай“. * натисна третото.\nАсансьорът се откачи от сградата и излезе в орбита. Записан глас съобщи, че спешният случай е много важен за компанията.\nСлед шест минути добави малко по-искрено, че пътните са за сметка на служителя.'],
        ['Вратата ни е отворена', 'На планета Понеделник имаше една врата и нито една стена. Опашката обикаляше два пъти екватора.\n– Защо не я заобиколим? – попита *.\nЕдна жена отпред се обърна.\n– Аз я заобиколих. Върнаха ме да изляза през вратата. Сега чакам на опашката за извинения.'],
        ['Причина за отсъствието', 'Робот подаде червен формуляр на *.\n– За какво ви е този петък?\n– С татко сме се разбрали цял ден да не правим абсолютно нищо. От март си търсим дата.\nРоботът отметна „Друго“.\n– А през обедната почивка не може ли?\n– Тогава са ни работните обеди.'],
        ['Икономии', 'На заседанието на борда един директор обясни, че след премахването на петъка работната седмица е намаляла с двайсет процента.\n– А защо работим и в събота? – попита *.\n– За да наваксаме.\nРоботите заръкопляскаха. Звънна месингово звънче. За повишената ефективност директорът получи награда. Дълъг уикенд.'],
        ['Обвързваща процедура', '– Искам да видя заповедта – каза *.\nВ архива всяка папка беше вързана за следващата с червена лента. При издърпване на „Петък“ се стягаше примка около глезените. При „Обжалване“ се връзваха и китките.\nСистемата беше носител на няколко награди за изключително успешно задържане на клиенти.'],
        ['Новият колега', 'С миниатюрна ножичка една костенурка сряза лентите около *. На баджа ѝ пишеше „Стажант“.\n– Отдавна ли си тук?\n– Откакто изстинаха океаните. Още решават дали да ме оставят.\nКостенурката подаде оригинала на заповедта. Целият текст се побираше на един ред.\n„Задръжте Петък до второ нареждане.“'],
        ['Изпълняващ длъжността', 'Върху бутона „Задръж“ на служебния часовник спеше извънредно дебел котарак. На каишката му пишеше „Петък“.\n* прочете заповедта още веднъж. Управителят на стола искал да държат котарака далеч от доставката на риба. Някой друг пък отменил ден от седмицата.\nМеждувременно и двамата получили повишение.'],
        ['Второ нареждане', '– Просто го вдигни – предложи *.\n– Не мога. Над мен е.\n* пъхна червения формуляр в пишещата машина и написа на гърба му „Второ нареждане“. Отдолу с по-дребен шрифт се появи изречение с рядка административна красота.\n„Петък да се освободи за обяд.“\nПоследваха две сгъвки и чифт крила.'],
        ['Отговор до всички', 'Хартиеното самолетче прелетя край часовника. Едно жълто око се отвори.\n– Пусни още едно – каза *.\nКостенурката от четиристотин милиона години чакаше подходящ повод да натисне „Отговор до всички“. Натисна.\nДесет хиляди червени самолета излетяха едновременно. Петък скочи след най-тлъстия. Часовникът удари пет.'],
        ['Извън офиса', 'За първи път от години след четвъртък настъпи петък. Роботите блокираха насред поредния опит да насрочат съвещание за последиците.\n* се качи върху една особено щедра заявка за командировъчни и я насочи към Луната.\nКостенурката махна от прозореца. След зрял размисъл беше решила да не ги оставя.'],
        ['Нищо особено', 'Татко пазеше съседния шезлонг. Подаде на * студена напитка. Цял блажен час двамата гледаха как Земята се върти без тяхна помощ.\n– Утре имаш ли работа? – попита татко.\nТелефонът светна. Покана за среща на тема „Правото ви да бъдете недостъпни“.\n* сложи чашата отгоре.\n– Нищо, което да не мога да преместя.']
      ]
    },
    art: [
      ['',517,855,277,1061,-9],
      ['a0',287,137,93,205,-9], ['a1',252,136,95,205,-8], ['a2',148,205,98,274,-8],
      ['b0',425,147,81,202,-14], ['a3',289,167,63,210,-9], ['b1',257,155,94,218,-13],
      ['b2',122,141,93,207,-7], ['b3',173,196,89,259,-11], ['a4',198,140,97,208,-12],
      ['b4',119,174,136,270,-12], ['b5',249,87,74,135,-14], ['a5',159,154,73,203,-14]
    ]
  }
}

export function chapter(id, lang, page, name) {
  const book = books[id][lang]
  const [title, body] = book.pages[page - 1]
  const fill = text => text.replaceAll('*', () => name || book.name)
  return { title, paragraphs: fill(body).split('\n'), alt: fill(book.illustrations[page - 1]) }
}
