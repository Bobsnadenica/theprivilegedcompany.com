export default {
  'cloud-models.html': {
    en: {
      title: 'Who runs the software?',
      concept: 'A cloud provider runs computers you can use over a network. With infrastructure as a service (IaaS), you rent a virtual computer and maintain its operating system. With platform as a service (PaaS), the provider maintains that system and you supply the application code. With software as a service (SaaS), you use a ready-made application.',
      example: 'A bakery uses a ready-made email service for orders. For custom cake designs it builds its own app and uploads the code to a managed platform. The same shop uses both SaaS and PaaS.',
      task: 'Imagine taking over the bakery’s app. Who would fix a mistake in the recipe calculator, and who would update the operating system?',
      solution: 'The bakery’s developers fix the calculation in the app code. The PaaS provider updates the operating system.',
      quiz: [
        ['You wrote a booking app and want the provider to update the operating system. Which model fits?', 'PaaS', 'IaaS', 'SaaS', 'With PaaS you supply the app code and the provider maintains the underlying system.'],
        ['A shop needs to install a particular operating system on a rented virtual computer. Which model gives it that control?', 'IaaS', 'PaaS', 'SaaS', 'Renting infrastructure gives the shop control of the operating system and responsibility for its upkeep.']
      ]
    },
    bg: {
      title: 'Кой поддържа софтуера?',
      concept: 'Облачният доставчик поддържа компютри, които можеш да използваш през мрежата. При инфраструктура като услуга (IaaS) наемаш виртуален компютър и поддържаш операционната му система. При платформа като услуга (PaaS) доставчикът поддържа системата, а ти предоставяш кода на приложението. При софтуер като услуга (SaaS) ползваш готово приложение.',
      example: 'Сладкарница приема поръчки чрез готова услуга за електронна поща. За тортите по поръчка екипът разработва приложение и качва кода му на управлявана платформа. Така сладкарницата използва и SaaS, и PaaS.',
      task: 'Представи си, че поемаш приложението на сладкарницата. Кой ще поправи грешка в калкулатора за рецепти и кой ще обнови операционната система?',
      solution: 'Разработчиците на сладкарницата поправят изчислението в кода на приложението. Доставчикът на платформата (PaaS) обновява операционната система.',
      quiz: [
        ['Имаш собствен код за резервации и искаш доставчикът да обновява операционната система. Кой модел е подходящ?', 'PaaS', 'IaaS', 'SaaS', 'При PaaS ти предоставяш кода, а доставчикът поддържа операционната система.'],
        ['Магазин иска да инсталира определена операционна система на нает виртуален компютър. Кой модел го позволява?', 'IaaS', 'PaaS', 'SaaS', 'При IaaS магазинът избира операционната система и отговаря за поддръжката ѝ.']
      ]
    }
  },

  'vpc.html': {
    en: {
      title: 'Plan a private cloud network',
      concept: 'A virtual private cloud (VPC) is an isolated network you define in the cloud. Each computer uses a network address called an IP address. You divide the available addresses into smaller groups called subnets. A route table tells each subnet where to send traffic for a destination, such as a gateway connecting two networks.',
      example: 'The shop has one VPC. Its web server sits in one subnet and its order database in another. A local route keeps communication between them inside the VPC.',
      task: 'Draw a boundary around both computers. Label the two subnets and draw the path of a request from the web server to the database.',
      solution: 'Draw a box marked VPC and two smaller boxes inside it, one for the web server and one for the database. Draw an arrow between the subnets and label it “local route”.',
      quiz: [
        ['The shop wants two address groups inside one isolated network. What should it create?', 'Two subnets in one VPC', 'Two gateways in one subnet', 'Two IP addresses on one server', 'A subnet divides the address space inside a VPC. Each group can have its own routes.'],
        ['Where do you check which gateway a subnet uses for a destination?', 'Its route table', 'Its range of IP addresses', 'The name of its VPC', 'A route table maps destinations to the next place traffic should go.']
      ]
    },
    bg: {
      title: 'Планирай частна мрежа в облака',
      concept: 'Виртуалният частен облак (VPC) е изолирана мрежа, която създаваш в облака. Всеки компютър има мрежов адрес, наречен IP адрес. Можеш да разделиш адресите на по-малки групи, наречени подмрежи. Таблицата за маршрутизация указва накъде да се изпраща трафикът за дадена цел, например към шлюз, който свързва две мрежи.',
      example: 'Магазинът има един VPC. Уеб сървърът е в една подмрежа, а базата данни с поръчките е в друга. Локален маршрут позволява на двата компютъра да общуват в рамките на VPC.',
      task: 'Огради двата компютъра в обща мрежа на лист хартия. Означи подмрежите и начертай пътя на заявката от уеб сървъра до базата данни.',
      solution: 'Начертай правоъгълник с надпис VPC и две подмрежи в него, едната за уеб сървъра, другата за базата данни. Свържи ги със стрелка от сървъра към базата и я означи с „локален маршрут“.',
      quiz: [
        ['Магазинът иска две групи адреси в една изолирана мрежа. Какво трябва да създаде?', 'Две подмрежи в един VPC', 'Два шлюза в една подмрежа', 'Два IP адреса на един сървър', 'Подмрежите разделят адресното пространство на VPC. Всяка група може да има свои маршрути.'],
        ['Къде ще провериш кой шлюз използва подмрежата за дадена цел?', 'В таблицата за маршрутизация', 'В диапазона от IP адреси', 'В името на VPC', 'Таблицата за маршрутизация показва накъде да се изпрати трафикът според местоназначението му.']
      ]
    }
  },

  'subnets.html': {
    en: {
      title: 'Choose a subnet',
      concept: 'In Amazon Web Services (AWS), a public subnet has a direct route to an internet gateway. A private subnet has no such direct route. For direct internet access over IPv4, a common address format, a server also needs a public address and rules that permit the traffic. In the address notation called CIDR, a larger number after the slash means a smaller address range.',
      example: 'The shop places its public website entrance in a public subnet and its internal database in a private one. The range 10.0.2.0/24 contains 256 total IPv4 addresses, while 10.0.2.7/32 specifies just one.',
      task: 'On your network drawing, mark the subnet that needs a direct route to the internet gateway. Which address range would cover several computers?',
      solution: 'Mark the public subnet that receives visitors. Use 10.0.2.0/24 for several computers because it covers 256 addresses in total. The /32 range covers only one.',
      quiz: [
        ['A server in a public subnet has only a private IPv4 address. Its traffic rules allow web requests. What is missing for direct IPv4 access from the internet?', 'A public IPv4 address', 'A larger subnet', 'A second private address', 'The public subnet supplies a route. The server still needs a public address for direct IPv4 access.'],
        ['Which range includes more IPv4 addresses than a /24?', 'A /16', 'A /28', 'A /32', 'A smaller number after the slash leaves more room for addresses. Of these choices, only 16 is smaller than 24.']
      ]
    },
    bg: {
      title: 'Избери подмрежа',
      concept: 'В Amazon Web Services (AWS) публичната подмрежа има пряк маршрут до интернет шлюз. В частната подмрежа такъв пряк маршрут липсва. За пряк достъп през IPv4, широко използвана версия на интернет протокола, сървърът се нуждае и от публичен адрес и правила, които допускат трафика. При записа на адреси във формат CIDR по-голямото число след наклонената черта означава по-малък диапазон.',
      example: 'Магазинът поставя входа към сайта в публична подмрежа, а вътрешната база данни в частна. Диапазонът 10.0.2.0/24 съдържа общо 256 IPv4 адреса, а 10.0.2.7/32 означава само един адрес.',
      task: 'Отбележи на схемата си коя подмрежа има нужда от пряк маршрут до интернет шлюза. Кой диапазон побира няколко компютъра?',
      solution: 'Отбележи публичната подмрежа, към която се свързват посетителите. За няколко компютъра избери 10.0.2.0/24, защото обхваща общо 256 адреса. Диапазонът /32 обхваща само един.',
      quiz: [
        ['Сървър в публична подмрежа има само частен IPv4 адрес. Правилата допускат уеб заявки. Какво липсва за пряк достъп от интернет през IPv4?', 'Публичен IPv4 адрес', 'По-голяма подмрежа', 'Втори частен адрес', 'Публичната подмрежа осигурява маршрут. За пряк достъп през IPv4 сървърът се нуждае и от публичен адрес.'],
        ['Кой диапазон съдържа повече IPv4 адреси от /24?', '/16', '/28', '/32', 'По-малкото число след наклонената черта оставя място за повече адреси. От изброените числа само 16 е по-малко от 24.']
      ]
    }
  },

  'nat.html': {
    en: {
      title: 'Connect out through NAT',
      concept: 'Network address translation (NAT) lets several computers share a public address. For an outgoing internet request, a public NAT gateway replaces the private source address with a public one and records the connection. When the reply arrives, the gateway uses that record to send it to the right computer.',
      example: 'Two stockroom computers request updates at once. The update service sees the same public address for both, and the gateway tracks each request separately.',
      task: 'Draw one arrow from each computer to the gateway. Follow a reply back to its destination and name the information the gateway needs.',
      solution: 'Both arrows meet at the NAT gateway. For each connection it records which private computer sent the request. The gateway matches the reply to that record and forwards it to that computer.',
      quiz: [
        ['Which address does the update service see as the sender?', 'The shared public address', 'The computer’s private address', 'The update service’s own address', 'The public NAT gateway translates the source address before the request reaches the service.'],
        ['Both computers use the same public address. How does a reply reach the right one?', 'The gateway looks up the connection', 'The service sends the reply to both computers', 'Each computer takes a turn owning the public address', 'The gateway keeps a separate record for each connection, even when requests overlap.']
      ]
    },
    bg: {
      title: 'Изходяща връзка през NAT',
      concept: 'Преобразуването на мрежови адреси (NAT) позволява на няколко компютъра да споделят един публичен адрес. При изходяща заявка към интернет публичният NAT шлюз заменя частния адрес на подателя с публичен и записва данните за връзката. По този запис той насочва отговора към правилния компютър.',
      example: 'Два компютъра в склада едновременно заявяват обновления. Услугата за обновления вижда един и същ публичен адрес, а шлюзът следи всяка връзка поотделно.',
      task: 'Начертай по една стрелка от всеки компютър към шлюза. Проследи пътя на един отговор и обясни какво трябва да помни шлюзът.',
      solution: 'Двете стрелки се събират при NAT шлюза. За всяка връзка той записва кой компютър от частната мрежа е изпратил заявката. Когато получи отговор, шлюзът използва съответния запис и препраща отговора към правилния компютър.',
      quiz: [
        ['Кой адрес вижда услугата за обновления като адрес на подателя?', 'Споделения публичен адрес', 'Частния адрес на компютъра', 'Собствения си адрес', 'Публичният NAT шлюз преобразува адреса на подателя, преди заявката да стигне до услугата.'],
        ['Двата компютъра използват един публичен адрес. Как отговорът стига до правилния компютър?', 'Шлюзът проверява записа за връзката', 'Услугата изпраща отговора до двата компютъра', 'Компютрите се редуват да използват публичния адрес', 'Шлюзът пази отделен запис за всяка връзка дори при едновременни заявки.']
      ]
    }
  },

  'security-groups.html': {
    en: {
      title: 'Control which traffic gets through',
      concept: 'An AWS security group filters traffic to and from a server. An inbound rule can allow connections from a specific source to a port, the number that identifies a service. You can name another security group as the source, so the rule follows its members when their addresses change. Replies to allowed connections pass automatically.',
      example: 'Only the shop’s web servers should connect to the database on port 5432. The database group allows that port from the web server group. A replacement web server can use the same rule as soon as it joins the group.',
      task: 'Sketch the path of a database request and its reply. Identify the source group and the service port for the inbound rule.',
      solution: 'Draw an arrow from the web servers to the database. The database’s inbound rule names the web server group as the source and 5432 as the destination port. The reply returns along the allowed connection.',
      quiz: [
        ['Which source keeps access limited to the web servers as their addresses change?', 'The web server security group', 'The current address of one web server', 'Every address in the network', 'Group membership tracks the web servers even when their addresses change.'],
        ['A permitted database request arrives. What extra security group rule is needed for its reply?', 'No extra rule for this reply', 'An inbound rule for every client port', 'A rule allowing every outgoing connection', 'The security group remembers the allowed connection and automatically permits the reply.']
      ]
    },
    bg: {
      title: 'Кой трафик да пропуснеш?',
      concept: 'Групата за сигурност в AWS филтрира трафика към и от даден сървър. Правило за входящ трафик може да разреши връзки от определен източник към порт, тоест номер, който обозначава услуга. Като източник можеш да посочиш друга група за сигурност, така че правилото да важи за членовете ѝ дори при смяна на адрес. Отговорите по разрешени връзки преминават автоматично.',
      example: 'Само уеб сървърите на магазина трябва да се свързват с базата данни през порт 5432. Групата на базата допуска трафик към този порт от групата на уеб сървърите. Правилото важи и за нов сървър веднага щом влезе в групата.',
      task: 'Скицирай пътя на заявка към базата и на нейния отговор. Посочи групата източник и порта на услугата във входящото правило.',
      solution: 'Начертай стрелка от уеб сървърите към базата данни. Входящото правило на базата посочва групата на уеб сървърите като източник и 5432 като порт на местоназначението. Отговорът се връща по разрешената връзка.',
      quiz: [
        ['Кой източник ограничава достъпа до уеб сървърите дори когато адресите им се променят?', 'Групата за сигурност на уеб сървърите', 'Текущият адрес на един уеб сървър', 'Всички адреси в мрежата', 'Правилото следва членството в групата и остава валидно при смяна на адресите.'],
        ['До базата достига разрешена заявка. Какво допълнително правило е нужно за отговора?', 'Не е нужно допълнително правило за този отговор', 'Входящо правило за всеки клиентски порт', 'Правило за всички изходящи връзки', 'Групата за сигурност помни разрешената връзка и автоматично пропуска отговора.']
      ]
    }
  },

  'load-balancing.html': {
    en: {
      title: 'Share requests across servers',
      concept: 'A load balancer gives visitors one address and distributes requests across several servers. Health checks test which servers can respond. Round robin sends requests to healthy servers in turn. Another method, least connections, picks the server with the fewest open connections.',
      example: 'Three servers take turns in the order A, B, C. When B fails its health check, the shop’s load balancer alternates between A and C until B recovers.',
      task: 'Write down the next five destinations starting at A while B is unavailable. How many requests reach C?',
      solution: 'The order is A, C, A, C, A. Server C receives the second and fourth requests, for a total of two.',
      quiz: [
        ['B is still unavailable and A just took a request. Which server gets the next turn in round robin?', 'C', 'B', 'A', 'The load balancer skips B and moves to the next healthy server, C.'],
        ['A has 12 open connections, B has 3 and C has 6. All are healthy. Which server does least connections choose?', 'B', 'C', 'A', 'B has the fewest open connections, so it receives the next one.']
      ]
    },
    bg: {
      title: 'Разпредели заявките между сървъри',
      concept: 'Балансьорът на натоварването дава на посетителите един адрес и разпределя заявките между няколко сървъра. Периодични проверки установяват кои сървъри могат да отговарят. При метода Round Robin работещите сървъри се редуват. Друг метод избира сървъра с най-малко отворени връзки.',
      example: 'Три сървъра се редуват в последователност A, B, C. Когато B не премине проверката, балансьорът на магазина редува A и C, докато B отново заработи.',
      task: 'Запиши кой получава следващите пет заявки, като започнеш от A, докато B е недостъпен. Колко заявки стигат до C?',
      solution: 'Редът е A, C, A, C, A. Сървър C получава втората и четвъртата заявка, общо две.',
      quiz: [
        ['B все още е недостъпен, а A току-що получи заявка. Кой е следващ по ред при Round Robin?', 'C', 'B', 'A', 'Балансьорът пропуска B и преминава към следващия работещ сървър, C.'],
        ['A има 12 отворени връзки, B има 3, а C има 6. И трите работят. Кой сървър ще избере балансьорът, ако търси този с най-малко връзки?', 'B', 'C', 'A', 'B има най-малко отворени връзки и затова получава следващата.']
      ]
    }
  },

  'storage-types.html': {
    en: {
      title: 'Choose where files live',
      concept: 'Block storage acts like a disk attached to a computer and can hold its operating system. File storage gives several computers a shared set of folders. Object storage holds each item under a unique name called a key and lets applications retrieve it with a web request.',
      example: 'The shop starts its server from a block disk. Staff edit price lists in a shared folder. The website fetches each product photo by its key, such as mug-blue.jpg, from object storage.',
      task: 'Choose a home for a shared draft catalog and a collection of finished product photos. Explain how each will be opened.',
      solution: 'Put the draft in a shared folder so editors can open the same file. Store each photo as an object so the website can request it by its key.',
      quiz: [
        ['Two computers need to edit files in the same folder structure. Which storage fits directly?', 'File storage', 'A separate block disk for each computer', 'An object collection accessed by key', 'A shared file system lets both computers work in the same folders.'],
        ['The website asks for each photo by a unique key over the web. Which storage matches that pattern?', 'Object storage', 'The server’s startup disk', 'A shared office folder', 'Object storage lets the site retrieve one named item with a web request.']
      ]
    },
    bg: {
      title: 'Къде да пазиш файловете?',
      concept: 'Блоковото хранилище работи като диск, свързан с компютър, и може да съдържа операционната му система. Файловото хранилище дава на няколко компютъра общи папки. В обектното хранилище всеки обект има уникално име, наречено ключ, и приложенията могат да го извлекат с уеб заявка.',
      example: 'Сървърът на магазина зарежда операционната система от блоков диск. Екипът редактира ценовите листи в споделена папка. Сайтът извлича снимките от обектно хранилище по ключ, например mug-blue.jpg.',
      task: 'Избери къде да запазиш общата чернова на каталога и къде да съхраняваш готовите снимки. Обясни как ще се отварят.',
      solution: 'Запази черновата в споделена папка, за да могат редакторите да отварят един и същ файл. Съхрани всяка снимка като обект, за да може сайтът да я заяви по ключ.',
      quiz: [
        ['Два компютъра трябва да редактират файлове в едни и същи папки. Кое хранилище е подходящо?', 'Файлово хранилище', 'Отделен блоков диск за всеки компютър', 'Колекция от обекти с достъп по ключ', 'Споделената файлова система позволява на двата компютъра да работят в едни и същи папки.'],
        ['Сайтът заявява всяка снимка по уникален ключ през мрежата. Кое хранилище е предназначено за такъв достъп?', 'Обектно хранилище', 'Стартовият диск на сървъра', 'Споделена офис папка', 'Обектното хранилище позволява на сайта да извлече конкретен обект по ключ с уеб заявка.']
      ]
    }
  },

  'database-types.html': {
    en: {
      title: 'Tables or documents?',
      concept: 'A relational database organizes records into tables with named columns. SQL is a language for working with these tables, including joining rows that share an identifier. A document database groups related fields in a single record. When its rules allow, each document can have different fields.',
      example: 'The orders table and the customers table both contain a customer number. Joining on that number shows who placed each order. In a separate product catalog, a mug document might include capacity and a scarf document might include length.',
      task: 'Sketch a customer row and two order rows linked to it. Then choose one field you would add only to mugs.',
      solution: 'Give the customer number 42. Write 42 in the customer column of orders 101 and 102 to link both to the same person. A mug document could include its capacity in milliliters.',
      quiz: [
        ['Two customers share a name but have different customer numbers. Which field should link orders to customers?', 'Customer number', 'Customer name', 'Order date', 'The customer number distinguishes the two people and appears in both tables.'],
        ['Which design lets a scarf record include length and a mug record omit that field?', 'Documents with flexible fields', 'A fixed table requiring length on every row', 'Documents requiring length on every record', 'A flexible document collection can store different fields for different kinds of products.']
      ]
    },
    bg: {
      title: 'Таблици или документи?',
      concept: 'Релационната база данни подрежда записите в таблици с именувани колони. SQL е език за работа с тези таблици, с който можеш да свързваш редове по общ идентификатор. В документната база данни свързаните полета се пазят заедно в един запис. Ако правилата го позволяват, отделните документи могат да имат различни полета.',
      example: 'Таблицата с поръчките и таблицата с клиентите съдържат клиентски номер. По него виждаш кой е направил всяка поръчка. В отделен продуктов каталог документът за чаша може да съдържа вместимост, а този за шал да съдържа дължина.',
      task: 'Начертай един ред за клиент и два свързани с него реда за поръчки. После избери поле, което има смисъл само за чашите.',
      solution: 'Дай на клиента номер 42. В колоната за клиентски номер на поръчки 101 и 102 запиши 42, за да ги свържеш с този клиент. В документа за чаша може да добавиш вместимост в милилитри.',
      quiz: [
        ['Двама клиенти имат еднакви имена и различни клиентски номера. По кое поле ще свържеш поръчките с клиентите?', 'Клиентски номер', 'Име на клиента', 'Дата на поръчката', 'Клиентският номер различава двамата и присъства и в двете таблици.'],
        ['При кой модел записът за шал може да има поле за дължина, а записът за чаша да няма такова поле?', 'Документи с различни полета според продукта', 'Таблица със задължително поле за дължина във всеки ред', 'Документи със задължително поле за дължина във всеки запис', 'Гъвкавата структура позволява на документите да съдържат различни полета според вида на продукта.']
      ]
    }
  },

  'caching.html': {
    en: {
      title: 'Reuse a recent answer',
      concept: 'A cache keeps a temporary copy of data so repeated requests can finish faster. Finding a usable copy is a cache hit. On a miss, the application fetches the data from its source and can save a copy. A time to live (TTL) sets how long that copy stays valid, so a change at the source can take time to appear.',
      example: 'At 10:00 the shop saves a copy of a price for five minutes. If the price changes at 10:02, a visitor at 10:03 can still see the old price unless the shop clears the copy early. A content delivery network (CDN) can also cache the shop’s photos on servers close to visitors so the images load faster.',
      task: 'Imagine the cache starts empty. Mark which visits at 10:00, 10:03 and 10:06 need a database lookup if the copy expires after five minutes.',
      solution: 'The 10:00 visit reads the database and fills the cache. At 10:03 the saved copy still works. It expires at 10:05, so the 10:06 visit reads the database again.',
      quiz: [
        ['The first visitor loads a product and fills the cache. A second visitor gets the saved copy one second later. What happened on the second visit?', 'A cache hit', 'A cache miss', 'The copy expired', 'The application found a usable copy and could reuse it.'],
        ['A price must change on the next visit, but the cached price has three minutes left. What should the shop do when updating the database?', 'Clear the cached price immediately', 'Extend the copy’s TTL', 'Keep the copy until it expires', 'Clearing the old copy forces the next request to fetch the updated price.']
      ]
    },
    bg: {
      title: 'Използвай запазен отговор',
      concept: 'Кешът пази временно копие на данни, за да ускори следващите заявки. Ако има валидно копие, заявката е попадение в кеша. При пропуск приложението взема данните от източника и може да запази копие. Срокът на валидност (TTL) определя колко дълго може да се използва копието, затова промените понякога се виждат със закъснение.',
      example: 'В 10:00 магазинът запазва цена в кеша за пет минути. Ако цената се промени в 10:02 и магазинът не изчисти копието, посетител в 10:03 още може да види старата цена. Мрежа за доставка на съдържание (CDN) може да кешира снимките на магазина на сървъри близо до посетителите, за да се зареждат по-бързо.',
      task: 'Представи си, че кешът е празен в началото. При кои посещения в 10:00, 10:03 и 10:06 ще трябва да се провери базата, ако копието е валидно пет минути?',
      solution: 'В 10:00 приложението чете от базата и запазва копие в кеша. В 10:03 копието все още е валидно. Срокът му изтича в 10:05, затова в 10:06 приложението отново чете от базата.',
      quiz: [
        ['Първият посетител отваря продукт и данните влизат в кеша. След секунда втори посетител получава копието. Какво се случва при второто посещение?', 'Попадение в кеша', 'Пропуск в кеша', 'Изтичане на срока на копието', 'Приложението намира валидно копие и го използва отново.'],
        ['Новата цена трябва да се вижда още при следващото посещение, а копието е валидно още три минути. Какво трябва да направи магазинът при промяна на цената в базата?', 'Да изчисти веднага старата цена от кеша', 'Да удължи срока на копието', 'Да остави копието до изтичане на срока му', 'След изчистването на старото копие следващата заявка ще вземе новата цена от базата.']
      ]
    }
  },

  'llm.html': {
    en: {
      title: 'Check an AI draft',
      concept: 'A large language model (LLM) is a type of artificial intelligence (AI) that generates text by predicting the next token, a piece of text such as a word or part of one. A setting called temperature can make the wording more predictable at lower values or more varied at higher ones. Either way, the model can invent details that sound convincing. Check factual claims against a reliable source.',
      example: 'A model writes that the shop delivers on Sundays. The published delivery schedule only lists weekdays. Remove the Sunday promise before using the draft.',
      task: 'Read the draft “All mugs come in blue and ship tomorrow.” Which two claims would you check against the catalog and delivery schedule?',
      solution: 'Check the catalog for a blue version of every mug. Then check whether the shop can dispatch every one of those mugs tomorrow. Narrow the promise if either check fails.',
      quiz: [
        ['A draft promises free shipping. What would confirm that claim?', 'Checking the shop’s current shipping policy', 'Generating the same sentence twice', 'Choosing a lower temperature', 'Repeated wording can sound consistent even when a claim is wrong. The shipping policy gives the actual terms.'],
        ['You have verified the facts and want more varied headline ideas. How would you adjust the temperature?', 'Raise it', 'Lower it', 'Keep it at the same value', 'A higher temperature gives less predictable wording more chances to appear.']
      ]
    },
    bg: {
      title: 'Провери текст, създаден с ИИ',
      concept: 'Големият езиков модел (LLM) е вид изкуствен интелект (ИИ), който създава текст, като предвижда следващия токен, например дума или част от дума. Настройката „температура“ обикновено прави изказа по-предвидим при ниски стойности и по-разнообразен при високи. И в двата случая моделът може да измисли убедително звучащи подробности. Сверявай фактите с надежден източник.',
      example: 'Моделът пише, че магазинът доставя и в неделя. В публикувания график са посочени само делнични дни. Премахни обещанието за неделна доставка, преди да използваш текста.',
      task: 'Прочети изречението „Всички чаши се предлагат в синьо и ще бъдат изпратени утре.“ Кои две твърдения ще свериш с каталога и графика за доставки?',
      solution: 'Провери в каталога дали всеки модел чаша се предлага в синьо. После провери по графика дали утре магазинът може да изпрати всички тези модели. Ако има изключения, уточни за кои чаши се отнася обещанието.',
      quiz: [
        ['В текста се обещава безплатна доставка. Как ще потвърдиш това?', 'Ще проверя актуалните условия за доставка на магазина', 'Ще генерирам същото изречение два пъти', 'Ще намаля температурата', 'Моделът може да повтори и грешно твърдение. Условията на магазина показват кога доставката е безплатна.'],
        ['Фактите са проверени и искаш по-разнообразни идеи за заглавие. Как ще промениш температурата?', 'Ще я повиша', 'Ще я намаля', 'Ще запазя същата стойност', 'При по-висока температура се увеличава шансът да се появят по-неочаквани формулировки.']
      ]
    }
  },

  'iam.html': {
    en: {
      title: 'Who can do what?',
      concept: 'In AWS, Identity and Access Management (IAM) controls access to resources. Authentication verifies who you are, and authorization checks what you may do. A role is an identity you can use temporarily, with rules called policies that grant or deny actions. An explicit denial overrides an allowance for the same action.',
      example: 'A catalog editor needs to read and upload photos. Granting only those actions follows the principle of least privilege. If a separate rule explicitly denies deletion, even a broader allowance cannot grant it.',
      task: 'List the actions a person who only reviews photos needs. Which permissions could you leave out?',
      solution: 'Allow the reviewer to view the assigned photos. Leave out permissions to upload, replace or delete them.',
      quiz: [
        ['A reviewer signs in successfully but cannot upload a photo. Which check decides whether the upload is allowed?', 'Authorization', 'Authentication', 'Verifying the password again', 'The sign-in established identity. Authorization checks whether that identity can upload photos.'],
        ['One policy allows all actions on a photo. Another explicitly denies deletion of that photo. What happens when the editor tries to delete it?', 'Deletion is denied', 'Deletion succeeds because all actions are allowed', 'The most recent policy wins', 'An explicit denial takes priority over an allowance for the same action.']
      ]
    },
    bg: {
      title: 'Кой какво може да прави?',
      concept: 'В AWS услугата за управление на самоличности и достъп (IAM) контролира достъпа до ресурси. Удостоверяването проверява кой си, а упълномощаването определя какво можеш да правиш. Временно можеш да поемеш роля, чиито правила за достъп разрешават или забраняват действия. Изричната забрана има предимство пред разрешението за същото действие.',
      example: 'Редакторът на каталога трябва да преглежда и качва снимки. Ако получи само тези права, спазваме принципа за минимални права. При изрична забрана за изтриване дори по-широко разрешение няма да позволи това действие.',
      task: 'Изброй действията, нужни на човек, който само преглежда снимки. Кои права можеш да пропуснеш?',
      solution: 'Разреши на проверяващия да преглежда определените за него снимки. Пропусни правата за качване, замяна и изтриване.',
      quiz: [
        ['Човек влиза успешно в системата, но не може да качи снимка. Коя проверка решава дали може да качва?', 'Упълномощаването', 'Удостоверяването на самоличността', 'Повторната проверка на паролата', 'При входа вече е установена самоличността. Упълномощаването проверява правото за качване на снимки.'],
        ['Едно правило разрешава всички действия върху снимка. Друго изрично забранява изтриването ѝ. Какво става при опит за изтриване?', 'Изтриването е забранено', 'Снимката се изтрива, защото всички действия са разрешени', 'Прилага се последното добавено правило', 'Изричната забрана има предимство пред разрешението за същото действие.']
      ]
    }
  },

  'saml2aws.html': {
    en: {
      title: 'Understand a work sign-in',
      concept: 'SAML is a standard for sharing proof of sign-in between systems. In a company that supports this setup, the saml2aws tool exchanges that proof for temporary AWS credentials, which are details that let a tool connect on your behalf. A local AWS profile gives those settings a name. The assigned role determines your permissions.',
      example: 'A company sign-in saves temporary access under a profile called work-dev. An AWS command can use that profile until the credentials expire. Then the employee signs in again to get fresh credentials.',
      task: 'Imagine renaming the profile from work-dev to manager. Explain what would change and what would still depend on the assigned role.',
      solution: 'Commands that select this profile would now use the name manager. The assigned role stays the same, so the user keeps the same permissions.',
      quiz: [
        ['A profile is named admin, but its assigned role only allows reading files. What can the user do with it?', 'Read files', 'Manage every account', 'Change the role by renaming the profile', 'The profile name identifies local settings. The role supplies the permissions.'],
        ['The temporary credentials have expired. What restores access in this example?', 'Sign in again through the company process', 'Rename the existing profile', 'Copy the expired credentials to another profile', 'A fresh sign-in obtains new temporary credentials. The old ones have reached their expiry time.']
      ]
    },
    bg: {
      title: 'Как работи служебният вход?',
      concept: 'SAML е стандарт, чрез който една система потвърждава пред друга успешния ти вход. Ако фирмата поддържа този начин на вход, инструментът saml2aws обменя потвърждението за временни данни за достъп до AWS. Локалният профил в AWS дава име на настройките и данните за достъп. Правата ти зависят от предоставената роля.',
      example: 'След служебния вход временните данни се записват в профил с име work-dev. Командите за AWS могат да използват профила до изтичането на срока на тези данни. След това служителят влиза отново, за да получи нови.',
      task: 'Представи си, че преименуваш профила от work-dev на manager. Обясни какво ще се промени и какво ще зависи от ролята.',
      solution: 'Командите за този профил вече ще използват името manager. Ролята остава същата, затова и правата на потребителя се запазват.',
      quiz: [
        ['Профилът се казва admin, но ролята позволява само четене на файлове. Какво може да прави потребителят?', 'Да чете файлове', 'Да управлява всички акаунти', 'Да смени ролята чрез преименуване на профила', 'Името на профила обозначава локалните настройки. Ролята определя правата.'],
        ['Временните данни за достъп са изтекли. Как ще възстановиш достъпа в този пример?', 'Ще вляза отново през служебната система', 'Ще преименувам текущия профил', 'Ще копирам изтеклите данни в друг профил', 'При нов вход получаваш нови временни данни за достъп. Срокът на старите вече е изтекъл.']
      ]
    }
  },

  'resource-groups.html': {
    en: {
      title: 'Keep test and live resources apart',
      concept: 'A resource is a cloud component such as a server or database. A tag is a label, such as Environment=Test, that helps you find related resources. In Microsoft Azure, deleting a resource group can also delete the resources it contains. In AWS, deleting a tag-based resource group removes the grouping and leaves its members in place.',
      example: 'The shop has a practice site and a live site. Its team puts their servers in separate Azure resource groups so retiring the practice group leaves the live site’s resources outside that group.',
      task: 'On paper, put a test server, a test database and a live database into two groups. Check which resources would be at risk if someone removed the test group in Azure.',
      solution: 'Group the test server and test database together. Put the live database in its own group. Removing the Azure test group puts both test resources at risk and leaves the live database outside the deletion.',
      quiz: [
        ['A live database appears in an Azure group scheduled for removal after testing. What should the team do first?', 'Pause and check which resources belong in the group', 'Rename the group and delete it', 'Add a Live tag and delete the group', 'The database is still a member. Changing a label or group name does not remove that risk.'],
        ['An AWS team removes a tag-based resource group. What happens to the servers it listed?', 'The servers remain in place', 'The servers are deleted with the group', 'The servers are moved to a different account', 'The tag-based group is a way to organize resources. Its removal leaves the listed servers in place.']
      ]
    },
    bg: {
      title: 'Раздели тестовата и работната среда',
      concept: 'Облачният ресурс може да е сървър, база данни или друга част от системата. Етикет като Environment=Test помага да откриеш свързани ресурси. При изтриване на група ресурси в Microsoft Azure може да бъдат изтрити и самите ресурси. В AWS изтриването на група, създадена по етикети, премахва групирането и запазва ресурсите.',
      example: 'Магазинът има тестов сайт и сайт за клиенти. В Azure сървърите им са в отделни групи. Така при премахване на тестовата група сървърите на сайта за клиенти остават на мястото си.',
      task: 'Разпредели на хартия тестов сървър, тестова база и база с реални поръчки в две групи. Провери кои ресурси биха били застрашени при изтриване на тестовата група в Azure.',
      solution: 'Сложи тестовия сървър и тестовата база в една група, а базата с реални поръчки в отделна група. При изтриване на тестовата група в Azure са застрашени и двата тестови ресурса. Базата с реални поръчки остава в другата група.',
      quiz: [
        ['База с реални поръчки е в група в Azure, предвидена за изтриване след тестовете. Какво трябва да направи екипът първо?', 'Да спре изтриването и да провери състава на групата', 'Да преименува групата и да я изтрие', 'Да добави етикет Live и да изтрие групата', 'Базата все още е в групата. Промяната на име или етикет не премахва риска.'],
        ['Екипът премахва група, създадена по етикети в AWS. Какво става със сървърите в нея?', 'Сървърите остават на мястото си', 'Сървърите се изтриват заедно с групата', 'Сървърите се преместват в друг акаунт', 'Групата по етикети служи за организация на ресурсите. При премахването ѝ сървърите остават на мястото си.']
      ]
    }
  }
};
