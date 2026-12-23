export default {
  'iac.html': {
    en: {
      title: 'Describe a server in code',
      concept: 'Infrastructure as code (IaC) means keeping the settings for servers and networks in files that a tool can read. A declarative file describes the result you want. The tool can compare that description with what exists and work out which changes are needed.',
      example: 'A shop needs three web servers in total. Two already match the file, so the tool proposes adding one. Later, someone adds a fourth by hand. This gap between the file and reality is called drift.',
      task: 'Imagine the shop needs five servers and already has four. Write down the total that belongs in the file and how many servers the tool should add.',
      solution: 'Set the count to 5. Four servers are already running, so the tool should add one.',
      quiz: [
        ['The shop wants five servers in total and has four. What count goes in the declarative file?', '5', '1', '4', 'The file describes the desired total. The tool works out that one server is missing.'],
        ['The file specifies five servers, but someone manually adds a sixth. What has happened?', 'The actual setup has drifted from the file.', 'The file now requests six servers.', 'The tool must add five more servers.', 'A manual change can leave the live setup different from its saved description. Review the difference before deciding which version to keep.']
      ]
    },
    bg: {
      title: 'Опиши сървър с код',
      concept: 'Инфраструктура като код (IaC) означава да пазиш настройките на сървърите и мрежите във файлове, които програма може да прочете. В декларативен файл описваш желания резултат. Програмата сравнява описанието с наличните ресурси и определя какво трябва да се промени.',
      example: 'Магазинът има нужда от общо три уеб сървъра. Два вече отговарят на описанието и програмата предлага да добави един. По-късно някой добавя ръчно четвърти. Това разминаване между описанието и реалната среда се нарича drift.',
      task: 'Представи си, че магазинът има четири сървъра, а са му нужни пет. Запиши какъв брой ще зададеш във файла и колко сървъра трябва да добави програмата.',
      solution: 'Задай общ брой 5. Четири сървъра вече работят, затова програмата трябва да добави един.',
      quiz: [
        ['Магазинът има четири сървъра, а иска общо пет. Какъв брой задаваш в декларативния файл?', '5', '1', '4', 'Във файла задаваш желания общ брой. Програмата изчислява, че липсва един сървър.'],
        ['Файлът задава пет сървъра, но някой добавя ръчно шести. Какво се е случило?', 'Реалната среда се разминава с описанието.', 'Файлът вече задава шест сървъра.', 'Програмата трябва да добави още пет сървъра.', 'Ръчната промяна може да доведе до разминаване. Прегледай разликата и прецени коя версия да запазиш.']
      ]
    }
  },
  'terraform.html': {
    en: {
      title: 'Read a Terraform plan',
      concept: 'Terraform uses configuration files to manage infrastructure. Its state records which real resource belongs to each entry in your code. The plan previews proposed additions, changes and removals. Applying the plan carries out those changes.',
      example: 'You meant to add one web server. The plan also proposes removing the shop’s database. Stop and investigate the unexpected removal before applying anything.',
      task: 'Read this imaginary plan aloud. It adds two servers, changes one network and removes one database. Which item would you question first if you only requested more servers?',
      solution: 'Investigate the database removal first because it could cost the shop its order history. Check why the network would change too before approving the plan.',
      quiz: [
        ['You only wanted a new server. A plan includes a database removal. What should you do next?', 'Pause and check why the database is listed.', 'Apply the plan to see whether it really removes anything.', 'Approve just because the server is listed too.', 'Applying the plan can remove the database. The preview gives you a chance to investigate first.'],
        ['Two servers look alike. Which record links a particular entry in your code to the right server?', 'Terraform state', 'The total number of planned additions', 'The name of the folder holding the code', 'State tracks the link between the resource in your configuration and its real identifier.']
      ]
    },
    bg: {
      title: 'Разчети план на Terraform',
      concept: 'Terraform управлява инфраструктура чрез конфигурационни файлове. В записа на състоянието (state) се пази връзката между всеки описан ресурс и реалния му идентификатор. Планът (plan) показва какво ще се добави, промени или премахне. При прилагане (apply) Terraform изпълнява промените.',
      example: 'Искаш да добавиш един уеб сървър. Планът предвижда и премахване на базата данни на магазина. Спри и провери причината, преди да приложиш плана.',
      task: 'Представи си план, който добавя два сървъра, променя една мрежа и премахва една база данни. Кое би проверил първо, ако целта е единствено да добавиш сървъри?',
      solution: 'Провери първо защо ще се премахне базата, защото магазинът може да загуби историята на поръчките. Изясни и причината за промяната в мрежата, преди да одобриш плана.',
      quiz: [
        ['Искаш само нов сървър, а планът включва премахване на база данни. Как ще постъпиш?', 'Ще спра и ще проверя защо базата е в плана.', 'Ще приложа плана, за да видя дали наистина трие.', 'Ще одобря плана, защото сървърът също е включен.', 'Прилагането на плана може да премахне базата. Предварителният преглед ти дава време да провериш причината.'],
        ['Два сървъра си приличат. Къде се пази връзката между описанието в кода и конкретния сървър?', 'В записа на състоянието (state)', 'В общия брой планирани добавяния', 'В името на папката с кода', 'Terraform пази в state връзката между ресурса в конфигурацията и неговия реален идентификатор.']
      ]
    }
  },
  'cloudformation.html': {
    en: {
      title: 'Group resources with CloudFormation',
      concept: 'CloudFormation is a tool from Amazon Web Services (AWS). A template is a file describing the cloud resources you want. A stack is a group of resources that CloudFormation creates and manages together from that template.',
      example: 'A template describes one web server and one storage bucket for shop photos. The team uses the file twice, once for testing and once for the live shop. Each stack has its own server and bucket.',
      task: 'Sketch the two groups. Circle the resources you would inspect if only the test shop stopped loading photos.',
      solution: 'Draw a test stack and a live stack, each with a server and a bucket. Circle the test bucket and server, then check whether the photos are there and the server can read them.',
      quiz: [
        ['You have one template and two separate shops built from it. How many stacks are there in the example?', 'Two', 'One', 'Four', 'Each use of the template created a separate group. The two resources inside each group belong to the same stack.'],
        ['A teammate wants to review which resources the next shop will need before creating them. What should you send?', 'The template describing the resources', 'The photos in the live bucket', 'The address of the live server', 'The template shows the intended resources before the team creates a stack.']
      ]
    },
    bg: {
      title: 'Групирай ресурси с CloudFormation',
      concept: 'CloudFormation е инструмент на Amazon Web Services (AWS). Шаблонът (template) е файл, в който описваш необходимите облачни ресурси. По този шаблон CloudFormation създава група ресурси, наречена стек (stack), и ги управлява заедно.',
      example: 'Шаблон описва един уеб сървър и едно хранилище за снимки на продукти. Екипът използва файла веднъж за тестовия магазин и втори път за работещия магазин. Всеки стек има собствен сървър и хранилище.',
      task: 'Нарисувай двете групи. Огради ресурсите, които ще провериш, ако снимките спрат да се зареждат само в тестовия магазин.',
      solution: 'Начертай тестов и работещ стек, всеки със сървър и хранилище. Огради тестовото хранилище и тестовия сървър, после провери дали снимките са там и дали сървърът може да ги прочете.',
      quiz: [
        ['Имаш един шаблон и два отделни магазина, създадени по него. Колко стека има в примера?', 'Два', 'Един', 'Четири', 'При всяко използване на шаблона е създадена отделна група. Двата ресурса във всяка група са част от един стек.'],
        ['Колега иска да прегледа какви ресурси ще трябват за следващия магазин, преди да ги създадете. Какво ще изпратиш?', 'Шаблона с описанието на ресурсите', 'Снимките от хранилището на работещия магазин', 'Адреса на работещия сървър', 'Шаблонът описва необходимите ресурси още преди екипът да създаде стек.']
      ]
    }
  },
  'containers.html': {
    en: {
      title: 'Run an app in a container',
      concept: 'A container image packages an app with the libraries and tools it needs. Docker can start several containers from the same image. Each container runs its own copy of the app. A volume stores files separately so they can survive the removal of a container.',
      example: 'The shop runs two copies of its catalogue from one image. A customer uploads a photo. If it only lives inside one container, removing that container loses the photo. The shop can instead save uploads on a volume it keeps.',
      task: 'Decide where to store the image resizing library and a photo uploaded yesterday. Which one should ship with every copy of the app?',
      solution: 'Package the resizing library in the image so every copy has it. Keep the uploaded photo on a separate volume so it survives a replacement.',
      quiz: [
        ['Two copies of the same catalogue app are running from one image. How many containers are running?', 'Two', 'One', 'Three', 'An image can start many separate containers. Each running copy in the example is a container.'],
        ['The team will remove and replace a container. Where should uploads go so the new copy can use them?', 'On a retained volume attached to the new copy', 'Only inside the old container', 'In a second folder inside the old container', 'A retained volume lives separately. The team can attach it to the replacement container to reuse the files.']
      ]
    },
    bg: {
      title: 'Стартирай приложение в контейнер',
      concept: 'Контейнерният образ (image) съдържа приложението и нужните му библиотеки и инструменти. Docker може да стартира няколко контейнера от един образ. Във всеки работи отделно копие на приложението. Томът (volume) съхранява файловете отделно, за да се запазят при премахване на контейнера.',
      example: 'Магазинът стартира две копия на каталога от един образ. Клиент качва снимка. Ако тя е записана само в единия контейнер, при премахването му ще се изгуби. Магазинът може да пази снимките в отделен том.',
      task: 'Реши къде да поставиш библиотеката за преоразмеряване на снимки и снимката, качена вчера. Коя от двете трябва да присъства във всяко копие на приложението?',
      solution: 'Включи библиотеката в образа, за да я има във всяко копие. Запази качената снимка в отделен том, за да остане достъпна при подмяна на контейнера.',
      quiz: [
        ['От един образ работят две копия на каталога. Колко контейнера работят?', 'Два', 'Един', 'Три', 'От един образ можеш да стартираш много контейнери. В примера всяко работещо копие е отделен контейнер.'],
        ['Екипът ще замени контейнер. Къде да пази качените снимки, за да ги използва новото копие?', 'В запазен том, свързан с новото копие', 'Само вътре в стария контейнер', 'Във втора папка в стария контейнер', 'Томът се пази отделно. Екипът може да го свърже с новия контейнер и да използва същите файлове.']
      ]
    }
  },
  'kubernetes.html': {
    en: {
      title: 'Keep copies running with Kubernetes',
      concept: 'Kubernetes coordinates containers across a group of computers called a cluster. A Pod runs one or more containers together. A Deployment tells Kubernetes how many copies of a Pod to keep running. A Service gives other apps a stable address for reaching those copies.',
      example: 'The catalogue needs three Pods. One fails, leaving two. Kubernetes works to start a replacement. The checkout app keeps using the same Service address even if the new Pod has a different address.',
      task: 'Imagine two of the three Pods fail. How many replacements are needed? Which address should the checkout app keep using?',
      solution: 'One Pod is still running, so two replacements bring the total back to three. Checkout keeps using the same catalogue Service address.',
      quiz: [
        ['The catalogue needs five copies during a sale. Which setting should change?', 'The number of copies in the Deployment', 'The address of the Service', 'The name of a single Pod', 'The Deployment sets how many copies Kubernetes should maintain.'],
        ['A replacement Pod has a new address. What should the checkout app use to reach the catalogue?', 'The catalogue Service address', 'The failed Pod’s old address', 'A list of Pod addresses copied before the sale', 'The Service provides a stable address as individual Pods come and go.']
      ]
    },
    bg: {
      title: 'Поддържай работещи копия с Kubernetes',
      concept: 'Kubernetes управлява контейнери в група компютри, наречена клъстер. В един Pod работят заедно един или повече контейнери. Чрез Deployment задаваш колко копия на Pod да работят. Чрез Service другите приложения достигат тези копия на постоянен адрес.',
      example: 'За каталога трябват три копия. Едното спира и остават две. Kubernetes се опитва да стартира ново копие. Приложението за поръчки продължава да използва адреса на Service, дори новият Pod да има различен адрес.',
      task: 'Представи си, че две от трите копия спрат. Колко нови копия трябват? Кой адрес ще продължи да използва приложението за поръчки?',
      solution: 'Остава едно работещо копие, затова трябват още две, за да станат отново три. Приложението за поръчки продължава да използва същия адрес на Service за каталога.',
      quiz: [
        ['По време на разпродажба за каталога трябват пет копия. Коя настройка ще промениш?', 'Броя копия в Deployment', 'Адреса на Service', 'Името на един Pod', 'Чрез Deployment задаваш колко копия трябва да поддържа Kubernetes.'],
        ['Новият Pod има различен адрес. Как приложението за поръчки да стигне до каталога?', 'Чрез адреса на Service за каталога', 'Чрез стария адрес на спрелия Pod', 'Чрез списък с адреси на копията отпреди разпродажбата', 'Адресът на Service остава постоянен и при подмяна на отделни копия.']
      ]
    }
  },
  'helm.html': {
    en: {
      title: 'Reuse settings with Helm',
      concept: 'Helm packages Kubernetes templates into a chart. Settings called values fill in the parts that vary between installations. Each named installation is a release. Helm records its revisions so you can roll the release back to an earlier configuration.',
      example: 'One chart runs the shop with a single copy for testing and four copies for customers. Only the values differ. When revision 3 points to a missing app image, the team can roll back to the working settings from revision 2.',
      task: 'Write down two values for the number of copies, one for testing and one for the live shop. Which part could both installations share?',
      solution: 'Set the number of copies to 1 for testing and 4 for the live shop. Both releases use the same chart with different values.',
      quiz: [
        ['You need four live copies and one test copy. What can you reuse unchanged?', 'The chart, with different values for each release', 'The same copy count for both installations', 'A single installation with only the test settings', 'Values let each release use its own copy count while sharing the chart.'],
        ['Revision 3 refers to a missing image. Revision 2 worked. How can you restore the earlier configuration?', 'Roll the release back to revision 2.', 'Increase the copy count for revision 3.', 'Install revision 3 again with the same values.', 'A rollback uses the earlier settings. Starting more copies would still request the missing image.']
      ]
    },
    bg: {
      title: 'Използвай шаблони с Helm',
      concept: 'Helm събира шаблони за Kubernetes в пакет, наречен chart. Настройките, наречени values, попълват променливите части на шаблоните. Всяка инсталация със собствено име се нарича release. Helm пази история на версиите, за да можеш да върнеш предишна конфигурация.',
      example: 'Един пакет служи за тестовия магазин с едно копие и за работещия магазин с четири. Различават се само настройките. Ако версия 3 сочи към липсващ образ, екипът може да върне работещите настройки от версия 2.',
      task: 'Запиши броя копия за тестовия и за работещия магазин. Коя част могат да споделят двете инсталации?',
      solution: 'Задай 1 копие за тестове и 4 за работещия магазин. Двете инсталации използват общ пакет с различни настройки.',
      quiz: [
        ['За клиентите трябват четири копия, а за тестове едно. Какво можеш да използваш повторно без промени?', 'Един пакет с различни настройки за всяка инсталация', 'Еднакъв брой копия за двете инсталации', 'Една инсталация само с тестовите настройки', 'Всяка инсталация има собствени стойности за броя копия, а пакетът остава общ.'],
        ['Версия 3 сочи към липсващ образ. Версия 2 е работила. Как ще възстановиш предишната конфигурация?', 'Ще върна настройките от версия 2.', 'Ще увелича броя копия на версия 3.', 'Ще инсталирам версия 3 отново със същите настройки.', 'Връщането към версия 2 възстановява предишните настройки. Допълнителните копия на версия 3 пак ще търсят липсващия образ.']
      ]
    }
  },
  'openshift.html': {
    en: {
      title: 'Connect a web address in OpenShift',
      concept: 'OpenShift builds on Kubernetes and adds tools for developers. Source-to-Image (S2I) turns application code into a container image using a builder for the language. A Service gives the running app an internal address. An OpenShift Route directs requests from a web address to that Service.',
      example: 'The shop has code for a product catalogue. S2I builds its image. Once the catalogue is running, a Route sends visitors from shop.example to the catalogue Service.',
      task: 'Trace a visit from shop.example to the running catalogue. Which two parts pass the request along?',
      solution: 'The Route matches the web address and sends the request to the catalogue Service. The Service directs it to a running copy of the catalogue.',
      quiz: [
        ['You have app code and a suitable builder. What creates the container image?', 'Source-to-Image', 'A Route', 'A Service', 'Source-to-Image combines the code with the builder to produce an image the platform can run.'],
        ['The catalogue works through its internal Service. Which part connects shop.example to that Service?', 'A Route', 'An image builder', 'A second copy of the app', 'The Route maps the web address to the Service that reaches the app.']
      ]
    },
    bg: {
      title: 'Свържи уеб адрес в OpenShift',
      concept: 'OpenShift надгражда Kubernetes с инструменти за разработчици. Source-to-Image (S2I) превръща програмния код в контейнерен образ с помощта на инструмент за съответния език. Service осигурява вътрешен адрес за работещото приложение. В OpenShift маршрутът (Route) насочва заявките от уеб адрес към този Service.',
      example: 'Магазинът разполага с кода на продуктовия каталог. S2I създава образа му. Когато каталогът заработи, Route насочва заявките от shop.example към неговия Service.',
      task: 'Проследи заявка от shop.example до работещия каталог. През кои две части минава тя?',
      solution: 'Route разпознава уеб адреса и насочва заявката към Service за каталога. Service я препраща към работещо копие на каталога.',
      quiz: [
        ['Имаш код и подходящ инструмент за езика. Кое създава контейнерния образ?', 'Source-to-Image', 'Route', 'Service', 'Source-to-Image обработва кода с подходящия инструмент и създава образ, от който платформата може да стартира приложението.'],
        ['Каталогът работи през вътрешния си Service. Кое свързва shop.example с този Service?', 'Route', 'Инструментът за създаване на образи', 'Второ копие на приложението', 'Route свързва уеб адреса със Service, през който се стига до приложението.']
      ]
    }
  },
  'serverless.html': {
    en: {
      title: 'Run code when a file arrives',
      concept: 'A serverless function is a piece of code that a cloud provider runs for you. You choose the event that starts it, such as a file upload. The provider manages the servers. If it needs to prepare a new environment first, the extra wait is called a cold start.',
      example: 'Each time the shop uploads a full-size product photo, a function makes a small preview. The first upload after a quiet night may take longer while the provider prepares the environment.',
      task: 'Name the event, the job and the result in the photo example. What should happen if no new photos arrive?',
      solution: 'A completed upload starts the function. It resizes the photo and saves a preview. With no new uploads, this trigger starts no jobs.',
      quiz: [
        ['Each new photo needs one preview as soon as it arrives. Which event should start the job?', 'An original photo finishes uploading.', 'A customer opens the home page.', 'A preview finishes saving.', 'The original upload signals that a new photo is ready. Using the preview as the trigger could repeat the job.'],
        ['The first preview takes longer because a new environment had to be prepared. What is that delay called?', 'A cold start', 'An upload retry', 'A daily schedule', 'A cold start adds preparation time before the function runs. Later requests may reuse the environment.']
      ]
    },
    bg: {
      title: 'Изпълни код при качване на файл',
      concept: 'При модела serverless облачният доставчик управлява сървърите и изпълнява твоя код под формата на функция. Избираш какво събитие да я стартира, например качване на файл. Понякога доставчикът първо трябва да подготви нова среда. Това допълнително изчакване се нарича студен старт (cold start).',
      example: 'При всяко качване на оригинална продуктова снимка функция създава умалено копие. Първата снимка след спокойна нощ може да отнеме повече време заради подготовката на средата.',
      task: 'Определи кое е събитието, каква е задачата и какъв е резултатът в примера със снимките. Какво трябва да се случи, ако няма нови снимки?',
      solution: 'Приключването на качването стартира функцията. Тя намалява размера на снимката и записва умалено копие. Без нови качвания това събитие не се задейства.',
      quiz: [
        ['Всяка нова снимка трябва веднага да получи умалено копие. Кое събитие да стартира функцията?', 'Качването на оригиналната снимка приключва.', 'Клиент отваря началната страница.', 'Записът на умаленото копие приключва.', 'След качването оригиналът е готов за обработка. Ако записът на копието задейства функцията, задачата може да се повтори.'],
        ['Първото копие отнема повече време заради подготовката на нова среда. Как се нарича това забавяне?', 'Студен старт', 'Повторен опит за качване', 'Дневен график', 'При студен старт средата се подготвя преди изпълнението на кода. Следващите заявки може да използват същата среда.']
      ]
    }
  },
  'labs.html': {
    en: {
      title: 'Find a missing connection',
      concept: 'In Kubernetes, a node is a computer that can run Pods. A Pod may stay Pending, waiting to start, if no node meets its requirements. A running Pod can also be unreachable. A Service selects Pods by matching labels, which are short tags such as app=shop.',
      example: 'Both catalogue Pods are running with the label app=catalogue. The Service looks for app=catalog, so it finds neither Pod. The spellings need to match exactly.',
      task: 'Compare the two labels one character at a time. Write a matching rule for the Service on paper. This exercise needs no downloads.',
      solution: 'Set the Service rule to app=catalogue. Adding the missing letters “ue” makes it match the labels on both Pods.',
      quiz: [
        ['A Service selects app=shop. Two healthy Pods carry app=store. Why does the Service find neither?', 'The selection rule does not match their labels.', 'The Pods are still waiting for a node.', 'The Service needs at least three Pods.', 'The values shop and store differ. A Service needs an exact match for the label in its rule.'],
        ['A new Pod needs a node with a graphics card. No node has one. What explains its Pending status?', 'No available node meets the requirement.', 'Its Service selects the wrong label.', 'The Pod needs a public web address.', 'Kubernetes needs a suitable computer before the Pod can start. The Service determines how requests reach a Pod once it runs.']
      ]
    },
    bg: {
      title: 'Открий защо липсва връзка',
      concept: 'В Kubernetes възел (node) е компютър, на който може да работи Pod. Ако никой възел не покрива изискванията му, Pod може да остане в изчакване (Pending). Понякога и работещ Pod е недостъпен. Service избира към кои копия да препраща заявки по етикети като app=shop.',
      example: 'Двете копия на каталога работят с етикет app=catalogue. Service търси app=catalog и не открива нито едно копие. Изписването трябва да съвпада точно.',
      task: 'Сравни двата етикета знак по знак. Запиши на хартия подходящо правило за избор в Service. За упражнението не е нужно да изтегляш файлове.',
      solution: 'Задай правило app=catalogue за Service. Добавянето на липсващите букви „ue“ осигурява точно съвпадение с етикетите на двете копия.',
      quiz: [
        ['Service търси app=shop. Две работещи копия имат етикет app=store. Защо Service не открива нито едно?', 'Правилото за избор не съвпада с етикетите.', 'Копията все още чакат свободен възел.', 'Service изисква поне три копия.', 'Стойностите shop и store се различават. Правилото на Service изисква точно съвпадение на етикета.'],
        ['Нов Pod изисква възел с видеокарта. Никой възел няма такава. Защо Pod остава в състояние Pending?', 'Няма възел, който отговаря на изискването.', 'Service търси грешен етикет.', 'На Pod му трябва публичен уеб адрес.', 'За да стартира Pod, Kubernetes първо трябва да намери подходящ компютър. Service определя как заявките стигат до работещите копия.']
      ]
    }
  },
  'cicd.html': {
    en: {
      title: 'Test a change before release',
      concept: 'A pipeline is a sequence of steps that a tool such as Jenkins can run automatically. Continuous integration (CI) builds the app from code and runs tests when changes arrive. In continuous deployment (CD), a successful version goes live automatically. A failed required check stops the release.',
      example: 'A developer updates the shop’s discount code. The app builds, but a test finds that a basket worth 100 costs 95 after a 10% discount. The release stops because the expected price is 90.',
      task: 'Write “go live”, “build the app” and “check the price” in the order you would run them. Mark where the failed test should stop the release.',
      solution: 'Build the app, check the price, then go live only if the check passes. The test finds 95 instead of 90, so the pipeline stops before release.',
      quiz: [
        ['The app builds but the price test fails. What should this pipeline do?', 'Keep the current version live and report the failure.', 'Release the new version because the build passed.', 'Publish the new version and run the test later.', 'A working build can still calculate the wrong price. The required test protects customers from that mistake.'],
        ['The team fixes the price and every required check passes. What happens next with continuous deployment?', 'The tested version goes live automatically.', 'A developer must manually copy the files each time.', 'The pipeline returns to the failed version.', 'Continuous deployment automatically releases the version that passed the required checks.']
      ]
    },
    bg: {
      title: 'Провери промяната преди публикуване',
      concept: 'Поредица от стъпки, които инструмент като Jenkins може да изпълнява автоматично, се нарича pipeline. При непрекъсната интеграция (CI) всяка промяна задейства изграждане на приложението от кода и изпълнение на тестове. При непрекъснато внедряване (CD) успешната версия се публикува автоматично. Неуспешна задължителна проверка спира публикуването.',
      example: 'Програмист променя кода за отстъпки. Приложението се изгражда успешно, но тест показва, че покупка за 100 струва 95 след 10% отстъпка. Публикуването спира, защото очакваната цена е 90.',
      task: 'Подреди стъпките „публикуване“, „изграждане“ и „проверка на цената“ в реда на изпълнение. Отбележи къде неуспешният тест трябва да спре процеса.',
      solution: 'Първо изгради приложението, после провери цената и публикувай само при успешна проверка. Тестът отчита 95 вместо 90, затова процесът спира преди публикуването.',
      quiz: [
        ['Приложението се изгражда успешно, но тестът за цената се проваля. Какво трябва да стане?', 'Текущата версия остава достъпна и екипът получава сигнал за грешката.', 'Новата версия се публикува, защото изграждането е успешно.', 'Новата версия се публикува и тестът се изпълнява по-късно.', 'Дори успешно изградено приложение може да изчисли грешна цена. Задължителният тест предпазва клиентите от тази грешка.'],
        ['Екипът поправя цената и всички задължителни проверки минават успешно. Какво следва при непрекъснато внедряване?', 'Проверената версия се публикува автоматично.', 'Програмист трябва всеки път да копира файловете ръчно.', 'Системата се връща към версията с грешката.', 'При непрекъснато внедряване системата автоматично публикува версията, преминала задължителните проверки.']
      ]
    }
  },
  'monitoring.html': {
    en: {
      title: 'Read a monitoring chart',
      concept: 'A metric is a measurement such as the percentage of processor capacity in use. Prometheus stores measurements over time. Grafana can display them on a dashboard. A single reading tells you what happened at one moment, while a chart shows how long it lasted.',
      example: 'The shop’s processor usage reaches 99% at noon. A chart shows it returned to 25% a minute later. The gauge in the full guide uses simulated values for practice.',
      task: 'Sketch a line that goes from 25% to 99% and back to 25%. Draw another that stays near 99% for an hour. What would a single reading at the peak miss?',
      solution: 'Both charts peak at 99%. The first drops to 25% within a minute while the second stays near 99% for an hour. A single reading hides that difference in duration.',
      quiz: [
        ['The gauge reads 99% once. What should you check to see whether the load stayed high?', 'A chart of processor usage over the past hour', 'The highest recorded value for the day', 'The current reading from another server', 'A series of measurements shows the duration of a peak. One reading cannot establish how long it lasted.'],
        ['The practice dashboard briefly shows 99%. What can you conclude about the real shop?', 'Its actual load is unknown because the values are simulated.', 'Its processor has reached 99%.', 'Its processor is overloaded all day.', 'The guide generates example readings. You would need measurements from the shop to judge its actual load.']
      ]
    },
    bg: {
      title: 'Разчети графика на натоварването',
      concept: 'Метриката е измерима величина, например какъв процент от капацитета на процесора се използва. Prometheus пази измерванията във времето. Grafana може да ги показва на табло. Една стойност описва конкретен момент, а графиката показва колко дълго е продължило натоварването.',
      example: 'По обяд натоварването на процесора на магазина достига 99%. Графиката показва, че минута по-късно то отново е 25%. В пълното ръководство уредът показва примерни данни за упражнение.',
      task: 'Начертай линия, която от 25% стига до 99% и се връща до 25%. После начертай друга, която остава близо до 99% цял час. Какво пропускаш, ако видиш само пиковата стойност?',
      solution: 'И двете графики достигат 99%. При първата натоварването спада до 25% за минута, а при втората остава около 99% цял час. Само от пиковата стойност не можеш да разбереш колко е продължило натоварването.',
      quiz: [
        ['Уредът веднъж показва 99%. Как ще провериш дали натоварването се е задържало високо?', 'Ще прегледам графиката на натоварването за последния час.', 'Ще проверя най-високата стойност за деня.', 'Ще проверя моментното натоварване на друг сървър.', 'Поредица от измервания показва колко е продължил пикът. От една стойност не можеш да определиш продължителността му.'],
        ['Учебното табло за кратко показва 99%. Какво научаваш за истинския магазин?', 'Реалното натоварване е неизвестно, защото данните са примерни.', 'Натоварването на процесора му е достигнало 99%.', 'Процесорът му е претоварен през целия ден.', 'Ръководството генерира примерни стойности. За да прецениш истинското натоварване, ти трябват измервания от магазина.']
      ]
    }
  },
  'itsm.html': {
    en: {
      title: 'Decide who reviews a change',
      concept: 'Information technology service management (ITSM) includes deciding how to review changes to a service. A standard change follows a documented, low-risk procedure the team has already approved. A normal change needs a separate review and approval. The team’s policy defines which procedures qualify.',
      example: 'The shop has pre-approved a routine restart of its test server. An upgrade to the live orders database could interrupt sales, so the team needs a separate review and a plan for restoring service if the upgrade fails.',
      task: 'Imagine someone asks to restart the live orders database using the test server procedure. Which part of the approval would you check first?',
      solution: 'Check which system the approval covers. It names only the test server, so request a separate review before restarting the live orders database.',
      quiz: [
        ['The team repeats the documented test server restart exactly as approved. Which category fits?', 'A standard change', 'A normal change requiring a new review each time', 'An undocumented change because it happens often', 'The team has already approved this low-risk procedure for the test server.'],
        ['The only pre-approved procedure covers the test server. A teammate wants to upgrade the live database. What should happen first?', 'Request a separate review of the proposed change.', 'Use the test server approval because both systems belong to the shop.', 'Do the upgrade first and request approval afterwards.', 'The existing approval covers one specific procedure. The live upgrade needs its own review before work begins.']
      ]
    },
    bg: {
      title: 'Кой одобрява промяната?',
      concept: 'Управлението на ИТ услуги (ITSM) включва правила за преглед на промените в дадена услуга. Стандартната промяна следва описана процедура с нисък риск, която екипът вече е одобрил. Нормалната промяна изисква отделен преглед и одобрение. Правилата на екипа определят кои процедури попадат във всяка категория.',
      example: 'Магазинът предварително е одобрил рутинно рестартиране на тестовия сървър. Обновяването на базата с реални поръчки може да прекъсне продажбите. Затова екипът изисква отделен преглед и план за възстановяване на услугата при проблем.',
      task: 'Колега иска да рестартира базата с реални поръчки по процедурата за тестовия сървър. Какво първо ще провериш в одобрението?',
      solution: 'Провери за коя система важи одобрението. То обхваща само тестовия сървър, затова поискай отделен преглед преди рестартиране на базата с реални поръчки.',
      quiz: [
        ['Екипът рестартира тестовия сървър точно според одобрената процедура. В коя категория попада промяната?', 'Стандартна промяна', 'Нормална промяна, която всеки път изисква нов преглед', 'Недокументирана промяна, защото се прави често', 'Екипът вече е одобрил тази процедура с нисък риск за тестовия сървър.'],
        ['Единственото предварително одобрение е за тестовия сървър. Колега иска да обнови базата с реални поръчки. Какво трябва да се направи първо?', 'Да се поиска отделен преглед на предложената промяна.', 'Да се използва одобрението за тестовия сървър, защото и двете системи са на магазина.', 'Да се обнови базата и после да се поиска одобрение.', 'Одобрението е за конкретна процедура. Обновяването на работещата база трябва да се прегледа отделно, преди да започне.']
      ]
    }
  }
};
