export default [
  {
    id: 'connect', icon: 'wifi',
    en: 'From Wi-Fi to the web', bg: 'От Wi-Fi до уебсайта',
    lessons: {
      'wifi-internet': {
        en: {
          title: 'What do the Wi-Fi bars mean?',
          concept: 'A network connects devices so they can exchange information. Wi-Fi uses radio signals to connect your device to a nearby network. The internet connects networks around the world. The bars on your screen show the strength of the local wireless signal.',
          example: 'A tablet can still print a receipt on the shop’s network when the shop loses its link to the internet. It cannot fetch new online orders over that connection.',
          task: 'Imagine the outside connection goes down. The local printer still works. Which can you print now, a receipt already on the tablet or a new order stored only on a website?',
          solution: 'Print the saved receipt. The tablet and printer can communicate locally. Getting the new order requires a working connection to the website.',
          quiz: [
            ['A phone shows full Wi-Fi bars. What have you learned?', 'Its connection to the nearby wireless network has a strong signal', 'Every website is available', 'The internet connection is fast', 'The bars measure the local radio signal. A problem farther along the route can still stop a page loading.'],
            ['Which task requires a working internet connection in this shop?', 'Fetching today’s new orders from the online store', 'Opening a receipt saved on the tablet', 'Sending a saved receipt to the local printer', 'The new orders are stored outside the local network.']
          ]
        },
        bg: {
          title: 'Какво показват чертичките за Wi-Fi?',
          concept: 'Мрежата свързва устройства, за да обменят информация. Чрез радиосигнали Wi-Fi свързва устройството ти с близка мрежа. Интернет свързва мрежи по целия свят. Чертичките на екрана показват силата на местния безжичен сигнал.',
          example: 'Дори когато интернетът в магазина прекъсне, таблетът може да отпечата бележка на принтера в същата мрежа. През тази връзка вече не може да получава нови онлайн поръчки.',
          task: 'Връзката с интернет прекъсва, но местният принтер работи. Какво можеш да отпечаташ сега, записана на таблета бележка или нова поръчка, която е само на сайта?',
          solution: 'Отпечатай запазената бележка. Таблетът и принтерът могат да общуват в местната мрежа. За новата поръчка ти трябва връзка със сайта.',
          quiz: [
            ['Телефонът показва всички чертички за Wi-Fi. Какво знаеш със сигурност?', 'Сигналът от близката безжична мрежа е силен', 'Всички сайтове са достъпни', 'Връзката с интернет е бърза', 'Чертичките показват силата на радиосигнала. Проблем по пътя до сайта пак може да попречи на зареждането.'],
            ['За коя задача в магазина е нужна връзка с интернет?', 'Получаване на новите поръчки от онлайн магазина', 'Отваряне на бележка, запазена на таблета', 'Изпращане на запазена бележка към местния принтер', 'Новите поръчки се пазят извън местната мрежа.']
          ]
        }
      },
      'lan-router': {
        en: {
          title: 'Trace a connection through the shop',
          concept: 'A local area network (LAN) connects devices in a place such as a shop. An access point connects Wi-Fi devices to that network. A switch links devices by cable. A router passes traffic between networks. One box often does all three jobs.',
          example: 'The tablet joins through an access point. The printer plugs into a switch. Both belong to the same LAN. When the tablet visits a supplier’s website, a router sends the request out of the LAN.',
          task: 'Draw a tablet and a wired printer inside one circle. Draw the supplier’s website outside. Which device links the circle to the next network?',
          solution: 'Put the router on the boundary. The printer and tablet exchange local traffic inside the circle. A request going to the supplier crosses the boundary.',
          quiz: [
            ['The shop adds a second Wi-Fi coverage area for the same LAN. Which function does it need?', 'An access point', 'A cable-only switch', 'A printer', 'An access point gives nearby wireless devices a way into the LAN.'],
            ['Which function takes a request from the shop network to another network?', 'Routing', 'Connecting a printer by cable', 'Extending the wireless signal inside the shop', 'The router passes traffic between networks, even when the same box also provides Wi-Fi.']
          ]
        },
        bg: {
          title: 'Проследи връзката в магазина',
          concept: 'Локалната мрежа (LAN) свързва устройствата на едно място, например в магазин. Точката за достъп свързва безжичните устройства с мрежата. Мрежовият комутатор свързва устройства с кабел. Рутерът прехвърля данни между мрежи. Често едно устройство изпълнява и трите функции.',
          example: 'Таблетът се свързва през точка за достъп, а принтерът е включен с кабел в комутатор. И двата са в една и съща локална мрежа. Когато таблетът отвори сайта на доставчик, рутерът изпраща заявката извън мрежата.',
          task: 'Нарисувай в кръг таблет и принтер, свързан с кабел. Постави сайта на доставчика извън кръга. Кое устройство свързва кръга със следващата мрежа?',
          solution: 'Постави рутера на границата. Таблетът и принтерът обменят данни вътре в кръга. Заявката към доставчика пресича границата.',
          quiz: [
            ['Магазинът разширява Wi-Fi покритието на същата локална мрежа. Какво му трябва?', 'Допълнителна точка за достъп', 'Комутатор само за кабелни връзки', 'Принтер', 'Точката за достъп свързва близките безжични устройства с локалната мрежа.'],
            ['Коя функция прехвърля заявка от мрежата на магазина към друга мрежа?', 'Маршрутизиране', 'Свързване на принтер с кабел', 'Усилване на безжичния сигнал в магазина', 'Рутерът прехвърля данни между мрежи дори когато осигурява и Wi-Fi.']
          ]
        }
      },
      'ip-dhcp': {
        en: {
          title: 'Give each device an address',
          concept: 'An Internet Protocol (IP) address tells a network where to deliver data. Two devices on the same local network need distinct addresses to receive their own traffic. Dynamic Host Configuration Protocol (DHCP) can lend an address to a device for a period called a lease. It can also tell the device which router to use to leave the network. That router is the default gateway.',
          example: 'The shop’s gateway is 192.168.1.1. DHCP gives the tablet 192.168.1.20 and the printer 192.168.1.21. Both can use the same gateway.',
          task: 'A second tablet joins. Of the three addresses 192.168.1.1, 192.168.1.20 and 192.168.1.22, only one is unused. Which should DHCP offer?',
          solution: 'Offer 192.168.1.22. The gateway already uses .1 and the first tablet uses .20. Both tablets can still use .1 as the way out.',
          quiz: [
            ['Which setting can two tablets on the shop LAN normally share?', 'Default gateway', 'Their own IP address', 'The printer’s IP address as their own', 'The tablets need different local addresses, but can send traffic to the same router.'],
            ['Why might a device have a different address after it reconnects?', 'DHCP can issue a new lease with another address', 'A new browser tab always changes the address', 'The device visited a different shop page', 'A DHCP address is assigned for a period of time. A later assignment can be different.']
          ]
        },
        bg: {
          title: 'Дай адрес на всяко устройство',
          concept: 'IP адресът показва на мрежата къде да достави данните. IP означава „интернет протокол“. Две устройства в една локална мрежа се нуждаят от различни адреси. Протоколът за автоматична настройка DHCP може да предостави адрес за определен срок. Той може да посочи и през кой рутер се излиза от мрежата. Този рутер е шлюзът по подразбиране.',
          example: 'Шлюзът на магазина има адрес 192.168.1.1. DHCP предоставя 192.168.1.20 на таблета и 192.168.1.21 на принтера. И двете устройства могат да ползват един и същ шлюз.',
          task: 'Включва се втори таблет. От адресите 192.168.1.1, 192.168.1.20 и 192.168.1.22 само един е свободен. Кой адрес да предложи DHCP?',
          solution: 'Свободен е 192.168.1.22. Шлюзът вече използва .1, а първият таблет има адрес с край .20. И двата таблета могат да използват .1 като шлюз.',
          quiz: [
            ['Коя настройка обикновено може да е еднаква на двата таблета в магазина?', 'Шлюзът по подразбиране', 'Собственият им IP адрес', 'IP адресът на принтера като техен собствен', 'Таблетите имат различни местни адреси, но могат да изпращат данни през един и същ рутер.'],
            ['Защо след повторно свързване адресът на устройство може да е различен?', 'DHCP може да предостави друг адрес за нов срок', 'Всеки нов раздел в браузъра сменя адреса', 'Устройството е отворило друга страница на магазина', 'DHCP предоставя адрес за определен срок. При следващо свързване може да предложи друг адрес.']
          ]
        }
      },
      'packets-routes': {
        en: {
          title: 'Follow a photo in pieces',
          concept: 'Computers send data in small pieces called packets. Each IP packet has a destination address. A router checks its routing table, a list of directions for different destinations, and selects the next stop on the journey. Different packets can take different routes.',
          example: 'A product photo travels in many packets. The shop router sends them to the internet provider. Another router chooses the next stop toward the customer. A route can change while the photo is travelling.',
          task: 'Draw two possible routes from the shop to a customer. Cross out a connection on one route. If the routers know the other route, what can they do next?',
          solution: 'They can forward later packets along the working route. The customer’s destination address can stay the same even when the next stop changes.',
          quiz: [
            ['What does a router use to choose the next stop for a packet?', 'The destination address and the routing table', 'The name of the photo', 'The number of photos in the shop', 'The table lists where a packet should go next for its destination.'],
            ['Two packets for the same customer take different paths. What can stay the same?', 'The destination address', 'Every intermediate router', 'The order in which the packets arrive is guaranteed by IP', 'A destination can be reached along several routes. IP alone does not guarantee arrival order.']
          ]
        },
        bg: {
          title: 'Проследи пътя на една снимка',
          concept: 'Компютрите изпращат данните на малки части, наречени пакети. Всеки IP пакет има адрес на получателя. Рутерът проверява таблицата си за маршрутизация, в която са записани посоките към различни адреси, и избира следващата спирка. Пакетите могат да минат по различни маршрути.',
          example: 'Снимката на продукт пътува в много пакети. Рутерът на магазина ги предава към интернет доставчика. Друг рутер избира следващата спирка по пътя към клиента. Маршрутът може да се промени по време на преноса.',
          task: 'Начертай два пътя от магазина до клиента. Задраскай една връзка по първия път. Какво могат да направят рутерите, ако знаят втория път?',
          solution: 'Могат да изпратят следващите пакети по работещия път. Адресът на клиента може да остане същият дори когато следващата спирка се промени.',
          quiz: [
            ['Как рутерът избира следващата спирка за даден пакет?', 'По адреса на получателя и таблицата за маршрутизация', 'По името на снимката', 'По броя на снимките в магазина', 'Таблицата указва накъде да продължи пакетът според адреса на получателя.'],
            ['Два пакета за един и същ клиент минават по различни пътища. Какво може да остане същото?', 'Адресът на получателя', 'Всички междинни рутери', 'IP гарантира същия ред на пристигане', 'Различни маршрути могат да водят до един адрес. Самият IP не гарантира реда на пристигане.']
          ]
        }
      },
      'web-request': {
        en: {
          title: 'Read a website’s reply',
          concept: 'When you open a web address, your browser acts as a client. It asks a server, a computer providing a service, for a resource such as a page or picture. Their shared rules for requests and replies are called HTTP. The reply includes a status code. For a page request, 200 means success and 404 means the requested resource was not found.',
          example: 'The browser asks for /menu and gets 200. It then asks for /cake.jpg and gets 404. The menu text appears, but the photo is missing.',
          task: 'A new menu has moved from /menu to /today. The old address returns 404 and the new one returns 200. Which address should the home page link to?',
          solution: 'Point the link at /today. The browser received a reply at both addresses, and only the new one returned the page.',
          quiz: [
            ['Which part plays the client when you open the menu?', 'Your browser', 'The shop’s web server', 'The shop’s router', 'The client requests the resource. The server replies.'],
            ['The menu loads and its picture returns HTTP 404. What should the shop check first?', 'Whether the file exists at the requested address', 'Whether the whole internet is offline', 'Whether the tablet has enough memory', 'A server replied that it could not find the requested picture. Check its address and filename.']
          ]
        },
        bg: {
          title: 'Разчети отговора на сайта',
          concept: 'Когато отваряш уеб адрес, браузърът ти действа като клиент. Той иска страница или снимка от сървър, тоест компютър, който предоставя услуга. Общите правила за заявките и отговорите се наричат HTTP. В отговора има код за състояние. При заявка за страница 200 означава успех, а 404 означава, че търсеният ресурс не е намерен.',
          example: 'Браузърът иска /menu и получава 200. После иска /cake.jpg и получава 404. Текстът на менюто се вижда, но снимката липсва.',
          task: 'Менюто е преместено от /menu на /today. Старият адрес връща 404, а новият връща 200. Към кой адрес трябва да води връзката от началната страница?',
          solution: 'Промени връзката така, че да води към /today. И в двата случая браузърът получава отговор, но само новият адрес връща страницата.',
          quiz: [
            ['Кой е клиентът при отваряне на менюто?', 'Твоят браузър', 'Уеб сървърът на магазина', 'Рутерът на магазина', 'Клиентът изпраща заявката. Сървърът връща отговор.'],
            ['Менюто се зарежда, но за снимката получаваш HTTP 404. Какво да провери магазинът най-напред?', 'Дали файлът е на посочения адрес', 'Дали целият интернет е спрял', 'Дали таблетът има достатъчно памет', 'Сървърът е отговорил, че не открива снимката. Провери адреса и името на файла.']
          ]
        }
      },
      'diagnose-connection': {
        en: {
          title: 'Narrow down a connection problem',
          concept: 'Change one thing at a time. Try a second website on the same device, then try the original website on a second device using the same Wi-Fi. These comparisons help separate a problem with one site, one device or a shared connection.',
          example: 'Two tablets can print locally. Neither can reach any of three outside websites. A phone using mobile data can reach all three. The shop’s shared path to the internet deserves a closer look.',
          task: 'Tablet A cannot open the shop or a news site. Tablet B opens both on the same Wi-Fi. Which device would you check first and why?',
          solution: 'Start with tablet A. Check whether it joined the intended network and received an address. Tablet B shows the shop’s connection works for at least one device.',
          quiz: [
            ['On the same Wi-Fi, all sites fail on just one laptop. Where would you start?', 'The laptop’s connection settings', 'The shop’s public web page', 'All the external websites at once', 'The other devices show that the shared connection can work. Check what differs on this laptop.'],
            ['Every device can print locally but several outside sites fail for all of them. Which comparison adds useful evidence?', 'Try those sites on a phone using mobile data', 'Send another copy to the same printer', 'Rename a file on one tablet', 'Switching to mobile data tests the same destinations through a different network.']
          ]
        },
        bg: {
          title: 'Открий къде прекъсва връзката',
          concept: 'Променяй по едно условие. Отвори втори сайт на същото устройство. После пробвай първия сайт от друго устройство в същата Wi-Fi мрежа. Така ще прецениш дали проблемът засяга един сайт, едно устройство или общата връзка.',
          example: 'Два таблета могат да печатат в магазина. Нито един не отваря три различни външни сайта. Телефон през мобилни данни отваря и трите. Струва си да провериш общата връзка на магазина с интернет.',
          task: 'Таблет А не отваря нито магазина, нито новинарски сайт. Таблет Б отваря и двата през същата Wi-Fi мрежа. Кое устройство ще провериш първо и защо?',
          solution: 'Започни с таблет А. Провери дали е в правилната мрежа и дали е получил адрес. Таблет Б показва, че общата връзка работи поне за едно устройство.',
          quiz: [
            ['В една Wi-Fi мрежа само един лаптоп не отваря никакви сайтове. Откъде ще започнеш?', 'От настройките на връзката на лаптопа', 'От началната страница на магазина', 'От всички външни сайтове наведнъж', 'Другите устройства показват, че общата връзка може да работи. Провери с какво се различава лаптопът.'],
            ['Всички устройства печатат в магазина, но не отварят няколко външни сайта. Коя проверка ще даде нова информация?', 'Пробвай същите сайтове през мобилните данни на телефон', 'Отпечатай още едно копие на същия принтер', 'Преименувай файл на един таблет', 'През мобилни данни проверяваш същите сайтове по друг мрежов път.']
          ]
        }
      }
    },
    mission: {
      en: ['Find the missing menu', 'The bakery has three reports. Choose the most useful first check for each.',
        ['The menu opens but its picture returns 404.', 'Check the image address', 'The server replied. The picture link points to a missing resource.'],
        ['Only one tablet fails on every site.', 'Check the tablet’s network settings', 'The other tablets can reach the same sites.'],
        ['All tablets print locally, but none opens outside websites.', 'Try the sites over mobile data', 'A separate connection helps test whether the problem is on the shop’s internet path.']],
      bg: ['Открий липсващото меню', 'В пекарната има три сигнала за проблем. Избери първата проверка за всеки.',
        ['Менюто се отваря, но снимката връща 404.', 'Провери адреса на снимката', 'Сървърът е отговорил. На този адрес няма снимка.'],
        ['Само един таблет не отваря нито един сайт.', 'Провери мрежовите настройки на таблета', 'Другите таблети отварят същите сайтове.'],
        ['Всички таблети печатат на място, но не отварят външни сайтове.', 'Пробвай през мобилни данни', 'Отделната връзка помага да провериш дали проблемът е по пътя от магазина до интернет.']]
    }
  },
  {
    id: 'scale', icon: 'scale',
    en: 'Build for busy days', bg: 'Подготви магазина за натоварени дни',
    lessons: {
      'regions-zones': {
        en: {
          title: 'Choose where the app runs',
          concept: 'A cloud region is a geographic area. Within a region, availability zones are separate groups of infrastructure designed to isolate failures. To keep taking orders during a zone outage, the shop needs working copies of its app, access to the data and a way to send traffic to the surviving zone.',
          example: 'Two servers in zone A both go offline when A fails. Moving one server to zone B helps, but checkout still stops if the only orders database is in A.',
          task: 'Draw zones A and B with an app in each. Cross out A. Trace one customer request through B all the way to a working database. Where could it get stuck?',
          solution: 'Check the traffic route to B and the database available from B. Plan how another data copy will take over, then test an order with A unavailable.',
          quiz: [
            ['Which placement can keep an app server running if one zone fails?', 'One server in A and one in B', 'Two servers in A', 'A larger server in A', 'A zone-wide outage can affect every server placed there.'],
            ['The app in B responds, but the only orders database in A is down. Which test exposes the gap?', 'Submit a simulated order that must be saved', 'Open a static logo on the server in B', 'Count the app servers in B', 'A complete order checks the route through the app to the database.']
          ]
        },
        bg: {
          title: 'Избери къде да работи приложението',
          concept: 'Облачният регион е географска област. В него има отделни зони за наличност, изградени така, че повреда в една зона да има ограничено отражение върху другите. За да приема поръчки при отпадане на зона, магазинът се нуждае от работещо копие на приложението, достъп до данните и начин да насочи заявките към другата зона.',
          example: 'При срив на зона А спират и двата сървъра в нея. Преместването на единия в зона Б помага, но поръчките пак ще спрат, ако единствената им база данни е в А.',
          task: 'Начертай зони А и Б с по едно приложение. Задраскай А. Проследи клиентска заявка през Б до работеща база данни. Къде може да спре?',
          solution: 'Провери пътя до Б и достъпа оттам до базата. Планирай как друго копие на данните ще поеме работата. Пробвай с поръчка при изключена зона А.',
          quiz: [
            ['При какво разположение може да остане работещ сървър, ако една зона отпадне?', 'Един сървър в А и един в Б', 'Два сървъра в А', 'По-мощен сървър в А', 'Срив в цялата зона може да засегне всички сървъри в нея.'],
            ['Приложението в Б отговаря, но единствената база за поръчки в А е спряла. Кой тест ще покаже проблема?', 'Пробна поръчка, която трябва да се запише', 'Зареждане на логото от сървъра в Б', 'Преброяване на сървърите в Б', 'Цялата поръчка проверява пътя през приложението до базата данни.']
          ]
        }
      },
      'virtual-machines': {
        en: {
          title: 'Size a virtual machine',
          concept: 'A virtual machine (VM) is a computer created in software on a physical host. It runs its own operating system. Virtual CPUs (vCPUs) provide processing capacity. RAM is working memory. An image is a template for starting a VM. A separate persistent disk can keep shop files when the VM is replaced, if the disk is retained.',
          example: 'The shop starts a VM from an image with its photo editor installed. The team adds 120 photos to a separate persistent disk, then replaces the VM using the original image.',
          task: 'The new VM has the editor but no photos. Which disk should you connect? What would you check before removing the old VM?',
          solution: 'Keep and reconnect the disk containing the 120 photos. Confirm that replacing the VM will retain the disk and that a separate backup works.',
          quiz: [
            ['A photo editor needs 8 GB of working memory. Which specification matters here?', 'RAM', 'Disk capacity', 'Number of VM images', 'RAM holds the data the editor is using while it runs.'],
            ['What starts a fresh VM with the same preinstalled editor?', 'The original machine image', 'An empty persistent disk', 'An extra vCPU', 'An image supplies the initial software. Files created later need their own storage plan.']
          ]
        },
        bg: {
          title: 'Избери виртуална машина',
          concept: 'Виртуалната машина (VM) е компютър, създаден чрез софтуер върху физическа машина. Тя има собствена операционна система. Виртуалните процесори (vCPU) изпълняват изчисленията, а RAM е оперативната памет. За стартиране на машината се използва шаблон, наречен образ. При смяна на машината можеш да запазиш файловете на отделен постоянен диск, ако го оставиш свързан с профила си.',
          example: 'Магазинът стартира машина от образ с инсталиран редактор за снимки. Екипът добавя 120 снимки на отделен постоянен диск. После заменя машината с нова от първоначалния образ.',
          task: 'На новата машина има редактор, но снимките липсват. Кой диск да свържеш? Какво да провериш, преди да премахнеш старата машина?',
          solution: 'Запази и свържи отново диска със 120-те снимки. Увери се, че при смяната дискът ще се запази и че разполагаш с работещо резервно копие.',
          quiz: [
            ['Редакторът за снимки изисква 8 GB оперативна памет. Кой показател да провериш?', 'RAM', 'Капацитета на диска', 'Броя на образите', 'В RAM се намират данните, с които редакторът работи в момента.'],
            ['Какво ще ти помогне да стартираш нова машина със същия предварително инсталиран редактор?', 'Първоначалният образ на машината', 'Празен постоянен диск', 'Допълнителен виртуален процесор', 'Образът осигурява началния софтуер. За файловете, създадени по-късно, предвиди отделно място.']
          ]
        }
      },
      'scaling': {
        en: {
          title: 'Make room for more customers',
          concept: 'Vertical scaling gives one machine more resources. Horizontal scaling adds machines to share requests. For independent requests, divide the expected rate by the tested rate per machine and round up. This simple estimate assumes the database and network can keep up.',
          example: 'During a sale the shop expects 230 requests per second. One server handles 100 per second. Two fall short. Three provide a theoretical capacity of 300 per second.',
          task: 'How many servers would handle 230 requests per second even if one server stopped? Assume equal sharing and the same tested capacity.',
          solution: 'Start with four servers. If one stops, three remain and can handle 300 requests per second. Test that the remaining servers can actually share the work.',
          quiz: [
            ['Replacing one 4 GB server with an 8 GB server is which type of scaling?', 'Vertical', 'Horizontal', 'Both', 'One machine gains resources. Horizontal scaling changes the number of machines.'],
            ['Each server handles 80 requests per second. What is the smallest fleet for 170 per second with all servers working?', 'Three servers', 'Two servers', 'Four servers', 'Two can handle 160. The third brings the capacity to 240.']
          ]
        },
        bg: {
          title: 'Осигури капацитет за повече клиенти',
          concept: 'При вертикално мащабиране увеличаваш ресурсите на една машина. При хоризонтално добавяш машини, за да разпределиш заявките. За независими заявки раздели очаквания брой за секунда на измерения капацитет на една машина и закръгли нагоре. Сметката предполага, че базата данни и мрежата ще поемат товара.',
          example: 'При намаление магазинът очаква 230 заявки в секунда. Един сървър обработва 100. Два не стигат, а три осигуряват теоретичен капацитет от 300 заявки в секунда.',
          task: 'Колко сървъра са нужни за 230 заявки в секунда, ако един от тях може да спре? Приеми, че товарът се разпределя поравно и капацитетът остава същият.',
          solution: 'Започни с четири сървъра. Ако един отпадне, трите останали могат да обработят 300 заявки в секунда. Провери с тест дали товарът действително се разпределя между тях.',
          quiz: [
            ['Заменяш един сървър с 4 GB памет с друг с 8 GB. Какъв вид мащабиране е това?', 'Вертикално', 'Хоризонтално', 'И двата вида', 'Увеличаваш ресурсите на една машина. При хоризонтално мащабиране се променя броят на машините.'],
            ['Всеки сървър обработва 80 заявки в секунда. Колко работещи сървъра най-малко трябват за 170 заявки в секунда?', 'Три', 'Два', 'Четири', 'Два сървъра поемат 160 заявки. С трети капацитетът става 240.']
          ]
        }
      },
      'queues': {
        en: {
          title: 'Keep background jobs moving',
          concept: 'A queue holds jobs until a program called a worker can process them. When jobs arrive faster than workers finish them, a backlog builds up. Some queues can deliver a job more than once. An idempotent operation produces the same result when repeated with the same job ID.',
          example: 'The shop receives 12 photo jobs a minute and completes 9. The backlog grows by 3 each minute. A retry of job 27 should update the same thumbnail instead of creating a second copy.',
          task: 'Starting empty, how many jobs are waiting after five minutes? If workers then finish 15 jobs a minute while 12 keep arriving, how long will it take to catch up?',
          solution: 'Five minutes add 15 jobs. The faster workers clear 3 extra jobs per minute, so they need five more minutes to empty the queue.',
          quiz: [
            ['A queue has 20 jobs. During the next minute 8 arrive and 14 finish. How many remain?', '14', '6', '28', 'Add the 8 arrivals and subtract the 14 completed jobs from the original 20.'],
            ['A worker gets the same photo job twice. Which design keeps just one result?', 'Write both results to the same job-specific destination', 'Give every retry a new filename', 'Add another worker', 'Using a stable destination makes repeating this write safe. More workers alone cannot prevent duplicates.']
          ]
        },
        bg: {
          title: 'Управлявай опашка от задачи',
          concept: 'Опашката пази задачи, докато програма ги вземе за обработка. Ако пристигат повече задачи, отколкото завършват, се натрупва работа. Някои опашки могат да доставят една и съща задача повторно. Операция, която при повторение със същия номер на задачата дава същия краен резултат, се нарича идемпотентна.',
          example: 'Магазинът получава 12 снимки в минута и обработва 9. Всяка минута остават още 3 снимки. При повторно изпълнение на задача 27 програмата трябва да обнови същата миниатюра, вместо да създаде втора.',
          task: 'Започваш с празна опашка. Колко задачи остават след пет минути? Ако след това завършват по 15 задачи в минута, а постъпват по 12, за колко време ще наваксаш?',
          solution: 'За пет минути се натрупват 15 задачи. После всяка минута броят им намалява с 3. След още пет минути опашката ще се изпразни.',
          quiz: [
            ['В опашката има 20 задачи. За минута идват 8 и завършват 14. Колко остават?', '14', '6', '28', 'Към началните 20 добави 8 нови и извади 14 завършени задачи.'],
            ['Програмата получава една и съща снимка два пъти. Как да запази само един резултат?', 'Да записва на едно и също място според номера на задачата', 'Да дава ново име на файла при всеки опит', 'Да се пусне втора програма', 'При повторен запис на същото място остава един файл. Повече програми сами по себе си не предотвратяват дублирането.']
          ]
        }
      },
      'cloud-cost': {
        en: {
          title: 'Estimate the cost of a sale',
          concept: 'Cloud services can charge for machine time, storage and data sent out. Multiply each quantity by its unit price and add the results. Use the same time period for every line. The fictional rates here are for practice.',
          example: 'Two servers run for 10 hours at €0.20 per server-hour. That is 20 server-hours, or €4. Sending 30 GB at €0.10 per GB adds €3. The exercise total is €7.',
          task: 'A third server runs only for the busiest two hours. Recalculate the total with the same data transfer. Which cost stays unchanged?',
          solution: 'The extra server adds 2 × €0.20, or €0.40. Data transfer still costs €3. The total becomes €7.40.',
          quiz: [
            ['Three servers each run for four hours. How many server-hours is that?', '12', '4', '7', 'Each of the three servers contributes four hours.'],
            ['With €4 of machine time and 10 GB sent at €0.10 per GB, what is the total in this exercise?', '€5', '€4.10', '€14', 'The transfer costs 10 × €0.10, which adds €1 to the €4 of machine time.']
          ]
        },
        bg: {
          title: 'Изчисли разходите за промоция',
          concept: 'Облачните услуги могат да се таксуват за време на работа, съхранение и изходящ трафик. Умножи всяко количество по единичната му цена и събери сумите. Използвай един и същ период за всички разходи. Цените тук са измислени за упражнението.',
          example: 'Два сървъра работят по 10 часа при цена 0,20 € на час за всеки. Това са общо 20 сървърни часа, или 4 €. Изпращането на 30 GB по 0,10 € за GB добавя 3 €. Общо се получават 7 €.',
          task: 'Трети сървър работи само през двата най-натоварени часа. Пресметни новата сума при същия трафик. Кой разход остава непроменен?',
          solution: 'Третият сървър добавя 2 × 0,20 €, или 0,40 €. Трафикът все още струва 3 €. Общата сума става 7,40 €.',
          quiz: [
            ['Три сървъра работят по четири часа. Колко сървърни часа са това?', '12', '4', '7', 'Всеки от трите сървъра добавя по четири часа.'],
            ['При 4 € за работа на сървърите и 10 GB трафик по 0,10 € за GB каква е общата сума в упражнението?', '5 €', '4,10 €', '14 €', 'Трафикът струва 10 × 0,10 €, което добавя 1 € към разхода от 4 € за сървърите.']
          ]
        }
      }
    },
    mission: {
      en: ['Prepare for a flash sale', 'Match each risk to the change that addresses it.',
        ['Every copy of the app runs in the same zone.', 'Distribute copies across zones', 'A working zone can still serve traffic if routing and data access are ready.'],
        ['One server handles 100 requests a second and the shop expects 180.', 'Add a second server', 'Two servers can share 180 requests per second under the tested conditions.'],
        ['A retried job creates a second thumbnail.', 'Reuse the job ID as the file key', 'Repeating the same write leaves a single thumbnail.']],
      bg: ['Подготви кратка промоция', 'Свържи всеки риск с подходяща промяна.',
        ['Всички копия на приложението са в една зона.', 'Разпредели копията в различни зони', 'Работещата зона може да поеме заявките при осигурен маршрут и достъп до данните.'],
        ['Един сървър поема 100 заявки в секунда. Очакват се 180.', 'Добави втори сървър', 'При тестваните условия два сървъра могат да си поделят 180 заявки в секунда.'],
        ['При повторен опит се появява втора миниатюра.', 'Използвай номера на задачата като ключ на файла', 'При повторен запис на едно и също място остава една миниатюра.']]
    }
  },
  {
    id:'mlops', icon:'model', en:'Running AI services', bg:'Поддръжка на услуги с ИИ',
    lessons:{
      'model-lifecycle':{
        en:{
          title:'From data to a working model',
          concept:'Machine learning uses examples to learn a prediction rule. Train on one set, tune choices on validation data and measure the final result on untouched test data. MLOps keeps data versions, code, settings and model files together so you can reproduce a release.',
          example:'The shop predicts late deliveries at checkout. Train on earlier orders with known outcomes and test on later orders. Including the actual arrival time leaks the answer.',
          task:'Which features are usable at checkout: destination region, parcel weight already measured, actual delivery date?',
          solution:'Region and known weight are available. The final delivery date belongs in the outcome used to score the prediction.',
          quiz:[
            ['What is the final test set for?', 'Estimate performance on unseen examples', 'Tune every setting repeatedly', 'Store model passwords', 'Repeated tuning against the test set makes its score optimistic.'],
            ['Which record helps reproduce a training run?', 'Versioned data, code and configuration', 'Only the model nickname', 'A screenshot of one result', 'Keep the inputs and settings with the resulting artifact.']
          ]
        },
        bg:{
          title:'От данните до работещ модел',
          concept:'При машинното обучение моделът се учи да предвижда резултат по примери. Обучи го с една група данни, настрой го с друга и измери крайния резултат върху отделен тестов набор. Практиките MLOps свързват версиите на данните, кода, настройките и файла на модела.',
          example:'Магазинът прогнозира закъснения при поръчка. Обучи модела с приключили поръчки и го изпитай с по-късни. Ако включиш реалния час на доставка като вход, подсказваш отговора.',
          task:'Кои данни можеш да използваш при поръчка: област, вече измерено тегло, действителна дата на доставка?',
          solution:'Областта и известното тегло. Реалната дата служи за проверка на прогнозата.',
          quiz:[
            ['За какво е крайният тестов набор?', 'За оценка с невиждани примери', 'За многократна настройка', 'За пароли', 'Ако постоянно настройваш по теста, оценката става прекалено оптимистична.'],
            ['Какво помага да повториш обучението?', 'Версии на данните, кода и настройките', 'Само името на модела', 'Снимка на един резултат', 'Запази входните данни и настройките за съответния модел.']
          ]
        }
      },
      evaluation:{
        en:{
          title:'Measure misses and false alarms',
          concept:'Precision asks how many flagged cases were real. Recall asks how many real cases you caught. A threshold turns scores into decisions. Lowering it can catch more cases at the cost of more false alarms.',
          example:'Of ten alerts, eight are genuine. There were sixteen real incidents. Precision is 8/10 = 80%. Recall is 8/16 = 50%.',
          task:'A detector flags 20 events, 15 correctly. Five more real events were missed. Compute both measures.',
          solution:'Precision is 15/20. Recall is 15/(15 + 5). Both are 75%.',
          quiz:[
            ['Seven of ten alerts are genuine. What is precision?', '70%', '30%', '100%', 'Divide genuine alerts by all alerts.'],
            ['A detector never flags anything and 99% of events are normal. What does 99% accuracy hide?', 'It misses every incident', 'It catches every incident', 'It has no normal examples', 'Recall for the incidents is zero.']
          ]
        },
        bg:{
          title:'Пропуски и фалшиви сигнали',
          concept:'Прецизността (precision) показва каква част от сигналите са верни. Пълнотата (recall) показва каква част от истинските случаи сме открили. Прагът превръща оценката в решение. По-нисък праг може да означава повече открити случаи и повече фалшиви сигнали.',
          example:'От десет сигнала осем са верни. Реалните инциденти са шестнадесет. Прецизността е 8/10 = 80%, а пълнотата е 8/16 = 50%.',
          task:'От 20 сигнала 15 са верни. Пропуснати са още пет инцидента. Пресметни двата показателя.',
          solution:'Прецизността е 15/20. Пълнотата е 15/(15 + 5). И двете са 75%.',
          quiz:[
            ['Седем от десет сигнала са верни. Каква е прецизността?', '70%', '30%', '100%', 'Раздели верните сигнали на всички сигнали.'],
            ['При 99% нормални събития детекторът никога не подава сигнал. Какво крият 99% верни решения?', 'Пропуска всеки инцидент', 'Открива всеки инцидент', 'Няма нормални примери', 'Пълнотата при инцидентите е нула.']
          ]
        }
      },
      drift:{
        en:{
          title:'Spot a change in the data',
          concept:'Input drift means the mix of requests has changed. Concept drift means the relationship between inputs and outcomes has changed. Neither a traffic shift nor a model score alone tells you when to retrain.',
          example:'A new mobile checkout doubles the share of phone orders. Compare errors by device, check the event format, then compare predictions with actual deliveries once they arrive.',
          task:'The share of blank postcodes jumps immediately after an app release. What should you check before retraining?',
          solution:'Compare raw form events and processed records by app version. A renamed field can make a healthy model look broken.',
          quiz:[
            ['What does a larger share of mobile visitors establish?', 'The input mix changed', 'The model definitely failed', 'A retrain must start now', 'Check outcomes before concluding that quality fell.'],
            ['What can confirm falling prediction quality?', 'Predictions matched with later known outcomes', 'The size of the model file', 'The date of the last release alone', 'Compare errors on representative, labeled samples.']
          ]
        },
        bg:{
          title:'Открий промяна в данните',
          concept:'При промяна на входните данни се изменя съставът на заявките. При промяна на зависимостта (concept drift) едни и същи признаци вече водят до други резултати. Само промяната в трафика не е достатъчна причина за ново обучение.',
          example:'След нов мобилен екран делът на поръчките от телефон се удвоява. Сравни грешките по устройства, провери формата на данните и съпостави прогнозите с реалните доставки.',
          task:'След обновяване на приложението рязко нараства делът на празните пощенски кодове. Какво проверяваш първо?',
          solution:'Сравни данните от формуляра с обработените записи по версии. Преименувано поле може да създаде впечатление за повреден модел.',
          quiz:[
            ['Какво доказва нарасналият дял на мобилните посетители?', 'Съставът на входните данни се е променил', 'Моделът непременно греши', 'Нужно е незабавно обучение', 'Провери реалните резултати, преди да съдиш за качеството.'],
            ['Как се потвърждава спад в качеството на прогнозите?', 'Сравнение с вече известните резултати', 'По размера на модела', 'Само по датата на версията', 'Сравни грешките в представителни примери с известни резултати.']
          ]
        }
      },
      'model-serving':{
        en:{
          title:'Serve predictions within a deadline',
          concept:'Inference runs a trained model on new inputs. Batch inference can prepare recommendations overnight. Online inference must fit inside the user request. Set a deadline and use a tested fallback for optional features.',
          example:'Checkout has 500 ms. Other sequential steps use 350 ms. Reserving 50 ms for variation leaves 100 ms for optional suggestions. If they time out, omit them.',
          task:'A page has 800 ms. Rendering and fetching take 600 ms in sequence. Keep 80 ms spare. What is the remaining prediction budget?',
          solution:'800 − 600 − 80 = 120 ms including network time and waiting in the queue.',
          quiz:[
            ['Which job is a natural fit for a nightly batch?', 'Tomorrow’s popular products list', 'Validating this checkout code now', 'Accepting a live button tap', 'A scheduled list can be prepared before it is requested.'],
            ['An optional suggestion service times out. What protects the purchase?', 'Continue safely without suggestions', 'Retry until a suggestion arrives', 'Mark the payment successful without checking', 'Only the optional step may be bypassed.']
          ]
        },
        bg:{
          title:'Прогноза в рамките на срока',
          concept:'При извеждане на прогноза (inference) обучен модел обработва нови данни. Можеш да подготвиш препоръки заедно през нощта. За прогноза в реално време определи краен срок и изпитан резервен вариант за незадължителните функции.',
          example:'За покупка имаш 500 мс. Другите последователни стъпки отнемат 350 мс. Остави 50 мс резерв и до 100 мс за препоръки. При забавяне ги пропусни.',
          task:'Страницата има 800 мс. Зареждането на данните и изобразяването отнемат общо 600 мс. Остави 80 мс резерв. Колко остават за прогнозата?',
          solution:'800 − 600 − 80 = 120 мс заедно с мрежата и чакането на опашка.',
          quiz:[
            ['Кое можеш да подготвиш накуп през нощта?', 'Утрешния списък с популярни стоки', 'Проверката на въведения сега код', 'Реакцията на натискане на бутон', 'Списъкът може да е готов преди заявката.'],
            ['Препоръките закъсняват. Как да запазиш покупката?', 'Продължи без препоръки', 'Повтаряй до получаване на препоръка', 'Обяви плащането за успешно без проверка', 'Можеш да пропуснеш само незадължителната стъпка.']
          ]
        }
      },
      retrieval:{
        en:{
          title:'Ground answers in current documents',
          concept:'Retrieval-augmented generation (RAG) finds relevant passages before drafting an answer. Filter sources by access rights and version. Check retrieval and answer quality separately. A citation is useful only if it supports the claim.',
          example:'An assistant gives a 30-day return window. Its source is an archived policy. The current policy says 14 days. Inspect the retrieved text before editing the prompt.',
          task:'The right policy appears in the retrieved passages, but the reply quotes a different number. Where should you investigate?',
          solution:'Check how the assistant uses the supplied context. Compare the sentence with the current passage and test for unsupported claims.',
          quiz:[
            ['The correct document never appears in search results. What do you inspect?', 'The index, filters and ranking', 'The answer font', 'The checkout image size', 'The answer stage needs a relevant passage first.'],
            ['No permitted source supports an answer. What should the assistant do?', 'State the gap and ask for review', 'Invent a likely policy', 'Quote a restricted document', 'Respect permissions and leave an unsupported question open.']
          ]
        },
        bg:{
          title:'Отговори по актуални документи',
          concept:'При RAG системата намира подходящи откъси, преди да състави отговор. Филтрирай по права за достъп и версия. Провери търсенето и отговора поотделно. Цитатът е полезен само ако подкрепя твърдението.',
          example:'Помощникът дава срок за връщане от 30 дни според архивни условия. Актуалните условия на примерния магазин сочат 14 дни. Прегледай намерените откъси, преди да промениш инструкцията.',
          task:'Правилните условия присъстват в откъсите, но отговорът цитира друго число. Къде търсиш проблема?',
          solution:'Провери как помощникът използва подадения текст. Сравни изречението с актуалния откъс и потърси неподкрепени твърдения.',
          quiz:[
            ['Верният документ липсва в резултатите. Какво проверяваш?', 'Индекса, филтрите и подреждането', 'Шрифта на отговора', 'Размерите на снимката', 'Първо е нужен подходящ откъс.'],
            ['Никой разрешен източник не подкрепя отговора. Как да постъпи помощникът?', 'Да посочи липсата и да поиска проверка', 'Да измисли вероятно правило', 'Да цитира документ с ограничен достъп', 'Спазвай правата и остави въпроса отворен.']
          ]
        }
      },
      'model-rollout':{
        en:{
          title:'Release a model in stages',
          concept:'A canary release sends a small share of traffic to a candidate while the stable version serves the rest. Compare rates over the same period for comparable users. Decide in advance when to pause, roll back or expand.',
          example:'The candidate fails on 10 of 100 requests. The stable version fails on 20 of 2,000. The candidate has fewer failures but a tenfold failure rate. Pause the rollout.',
          task:'The limit is 2% errors. The candidate has 8 errors in 200 requests. What do you do and what do you check afterward?',
          solution:'4% exceeds the limit. Stop expansion, follow the approved rollback plan and verify checkout success and latency after recovery.',
          quiz:[
            ['How many of 4,000 requests reach a 5% canary on average?', '200', '20', '2,000', 'Multiply 4,000 by 0.05.'],
            ['One candidate request succeeds. Is that enough to expand?', 'No, collect a representative sample against the control', 'Yes, success is guaranteed', 'Yes, delete the prior version', 'A tiny sample cannot rule out failures affecting a subset of users.']
          ]
        },
        bg:{
          title:'Внедри модел на етапи',
          concept:'При поетапно внедряване (canary) малка част от трафика отива към новата версия. Останалата остава при стабилната. Сравнявай дяловете на грешките за един и същи период при сходни потребители. Реши предварително кога да спреш, да върнеш версията или да разшириш обхвата.',
          example:'Новият модел греши при 10 от 100 заявки, а стабилният при 20 от 2000. Новият има по-малък брой грешки, но десет пъти по-висок дял. Спри разширяването.',
          task:'Лимитът е 2% грешки. Новият модел има 8 грешки от 200 заявки. Как ще реагираш и какво ще провериш после?',
          solution:'4% надхвърлят лимита. Спри разширяването, следвай одобрения план за връщане и провери успешните покупки и времето за отговор.',
          quiz:[
            ['Средно колко от 4000 заявки ще получи новият модел при дял 5%?', '200', '20', '2000', 'Умножи 4000 по 0,05.'],
            ['Една заявка е успешна. Достатъчно ли е за разширяване?', 'Не, сравни представителна извадка със стабилната версия', 'Да, успехът е гарантиран', 'Да, изтрий старата версия', 'Един пример не изключва проблем при част от потребителите.']
          ]
        }
      }
    },
    mission:{
      en:['Approve a release','Choose the control that fits each risk.',
        ['The training data includes future outcomes as inputs.', 'Remove the leaking feature', 'Use only inputs available when the prediction runs.'],
        ['A new answer cites an obsolete policy.', 'Check retrieved versions', 'Compare the passages with approved sources.'],
        ['The new model exceeds the agreed failure limit.', 'Halt the rollout', 'Use the recovery plan and verify customer outcomes.']],
      bg:['Одобри нова версия','Избери мярка за всеки риск.',
        ['Входните данни за обучение съдържат бъдещия резултат.', 'Премахни издаващия отговора признак', 'Използвай само данни, достъпни в момента на прогнозата.'],
        ['Нов отговор цитира остарели условия.', 'Провери версиите на откъсите', 'Сравни ги с одобрените източници.'],
        ['Новият модел надвишава допустимия дял грешки.', 'Спри внедряването', 'Следвай плана за възстановяване и провери резултата за клиентите.']]
    }
  }
];
