export default {
  'First_setup.html': {
    en: {
      title: 'Get to know your computer',
      concept: 'An operating system, such as macOS, runs your apps and manages the computer. Many apps need a minimum system version and a certain amount of memory (RAM), the space programs use while running. Start by checking what you have. Terminal is an app where you can type commands to ask the computer for information.',
      example: 'Try the simulated Mac below on any device. The sw_vers command shows the system version. The command system_profiler SPHardwareDataType lists hardware details, including memory. Both commands just report information.',
      task: 'A drawing app needs at least macOS 14 and 8 GB of memory. Imagine your Mac reports macOS 13 and 16 GB. Decide which requirement it misses.',
      solution: 'The Mac needs a newer operating system because 13 is below 14. Its 16 GB of memory already exceeds the 8 GB minimum.',
      quiz: [
        ['The app needs macOS 14 and 8 GB of memory. Your Mac has macOS 13 and 16 GB. What falls short?', 'The operating system version', 'The amount of memory', 'Both requirements', 'The Mac has twice the required memory, but version 13 is below 14.'],
        ['A colleague already knows the macOS version. Which check would show how much memory the Mac has?', 'system_profiler SPHardwareDataType', 'sw_vers', 'The app’s minimum requirements', 'The hardware report shows the memory installed in this Mac. The app’s requirements describe what it needs.']
      ]
    },
    bg: {
      title: 'Опознай компютъра си',
      concept: 'Операционната система, например macOS, управлява компютъра и изпълнява приложенията. Много приложения изискват определена версия на системата и достатъчно оперативна памет (RAM), която използват, докато работят. Първо провери с какво разполагаш. В приложението Terminal можеш да въвеждаш команди и да получаваш информация за компютъра.',
      example: 'Изпробвай симулацията по-долу на всяко устройство. На Mac командата sw_vers показва версията на системата. Със system_profiler SPHardwareDataType виждаш данни за хардуера, включително паметта. И двете команди служат само за справка.',
      task: 'Приложение за рисуване изисква поне macOS 14 и 8 GB оперативна памет. Представи си, че твоят Mac е с macOS 13 и 16 GB. Кое изискване остава непокрито?',
      solution: 'Mac е с версия 13 на операционната система, а приложението изисква поне 14. Наличните 16 GB памет са повече от необходимите 8 GB.',
      quiz: [
        ['Приложението изисква macOS 14 и 8 GB памет. Твоят Mac е с macOS 13 и 16 GB. Кое не достига?', 'Версията на операционната система е твърде стара', 'Оперативната памет е твърде малко', 'И двете изисквания остават непокрити', 'Паметта е два пъти повече от необходимото, но версия 13 е по-стара от 14.'],
        ['Колега вече знае версията на macOS. Откъде може да разбере с колко памет разполага компютърът?', 'От system_profiler SPHardwareDataType', 'От sw_vers', 'От минималните изисквания на приложението', 'Справката за хардуера показва колко памет има на този Mac. В изискванията пише колко памет е нужна на приложението.']
      ]
    }
  },

  'linux-commands.html': {
    en: {
      title: 'Find files in Linux',
      concept: 'In a Linux terminal, each command starts in a particular folder, called the current directory. Use ls to list the names inside it and cd followed by a folder name to move into that folder. The command cat displays the contents of a text file.',
      example: 'You type ls and see a folder called shop. You enter cd shop and then ls again. Now you see prices.txt, so cat prices.txt displays the price list.',
      task: 'Picture a folder called photos that contains a text file called credits.txt. Say the commands you would use to enter the folder, check the filename and read it.',
      solution: 'Enter cd photos, then use ls to check that credits.txt is there. Read it with cat credits.txt.',
      quiz: [
        ['You are one folder above shop. How do you list what is inside shop using two commands?', 'cd shop, then ls', 'ls, then cd shop', 'cat shop, then ls', 'Enter the shop folder first. The next ls will list its contents.'],
        ['You can see prices.txt in the current folder. How do you read the prices?', 'cat prices.txt', 'cd prices.txt', 'ls', 'The file contains the prices. Use cat to display its text.']
      ]
    },
    bg: {
      title: 'Намиране на файлове в Linux',
      concept: 'В терминала на Linux всяка команда се изпълнява от определена папка, наречена текуща директория. С ls виждаш имената на файловете и папките в нея. С cd и името на папката влизаш в нея. Командата cat показва съдържанието на текстов файл.',
      example: 'Въвеждаш ls и виждаш папка shop. Изпълняваш cd shop и отново ls. Появява се prices.txt и с cat prices.txt прочиташ цените.',
      task: 'Представи си папка photos с текстов файл credits.txt. Изброй командите, с които ще влезеш в папката, ще провериш името на файла и ще го прочетеш.',
      solution: 'Влез в папката с cd photos и провери с ls дали виждаш credits.txt. Прочети файла с cat credits.txt.',
      quiz: [
        ['Папката shop е в текущата директория. С кои две команди ще видиш какво има в shop?', 'cd shop, после ls', 'ls, после cd shop', 'cat shop, после ls', 'Първо влез в shop. След това ls ще покаже съдържанието на папката.'],
        ['В текущата папка виждаш prices.txt. Как ще прочетеш цените?', 'cat prices.txt', 'cd prices.txt', 'ls', 'Цените са записани във файла. С cat можеш да прочетеш текста му.']
      ]
    }
  },

  'mac-commands.html': {
    en: {
      title: 'Move between Terminal and Finder',
      concept: 'On a Mac, Terminal and Finder give you two ways to work with the same files. In Terminal, pwd prints the full path, or location, of your current folder. A single dot means “this folder”, so open . shows it in Finder, where you can see files as icons.',
      example: 'Your shop has two folders named photos. The output of pwd is /Projects/shop/photos. Entering open . brings up that exact folder in Finder so you can preview the pictures.',
      task: 'Imagine pwd shows /Projects/shop. Predict which folder Finder will show if you enter cd photos and then open .',
      solution: 'Finder opens /Projects/shop/photos. The command cd photos moves you into that folder, so the dot in open . refers to it.',
      quiz: [
        ['Two folders have the same name. Which command shows exactly where you are?', 'pwd', 'ls', 'cd photos', 'A full path includes the parent folders, which distinguish the two locations.'],
        ['You run cd photos from /Projects/shop, then open . What does Finder show?', '/Projects/shop/photos', '/Projects/shop', '/Projects', 'After cd photos, the dot refers to the photos folder.']
      ]
    },
    bg: {
      title: 'От Terminal към Finder',
      concept: 'На Mac можеш да работиш с едни и същи файлове в Terminal и във Finder. В Terminal командата pwd изписва пълния път до текущата папка, тоест нейното местоположение. Една точка означава „тази папка“, затова с open . я отваряш във Finder, където виждаш файловете като икони.',
      example: 'Имаш две папки с име photos. Командата pwd показва /Projects/shop/photos. С open . отваряш точно тази папка във Finder и можеш да разгледаш снимките.',
      task: 'Представи си, че pwd показва /Projects/shop. Въвеждаш cd photos и после командата „open .“. Коя папка ще видиш във Finder?',
      solution: 'Finder отваря /Projects/shop/photos. С cd photos влизаш в тази папка, затова точката в „open .“ вече сочи към нея.',
      quiz: [
        ['Две папки имат едно и също име. Коя команда показва точно къде се намираш?', 'pwd', 'ls', 'cd photos', 'Пълният път включва и имената на папките по-нагоре, по които можеш да различиш двете места.'],
        ['От /Projects/shop изпълняваш cd photos и след това open . Коя папка показва Finder?', '/Projects/shop/photos', '/Projects/shop', '/Projects', 'След cd photos точката означава текущата папка photos.']
      ]
    }
  },

  'how_to.html': {
    en: {
      title: 'Find the cause of a slowdown',
      concept: 'A slow computer can be short of disk space or running low on memory. Disk space holds saved files. Memory holds what running programs need right now. In Linux, df -h shows how much disk space is in use, while free -h reports memory use. The -h option makes the sizes easier to read.',
      example: 'A shop’s computer cannot save another product photo. The sample df -h result shows 99% under Use% for the disk where the photos go. This gives you a reason to check how much space the new photo needs.',
      task: 'On this Linux computer, df -h shows 1.2 GB of disk space left and free -h shows 1.8 GiB of available memory. Which value tells you if you can save a 2 GB photo?',
      solution: 'Check the Avail column in df -h. Only 1.2 GB is free on the disk, so the 2 GB file will not fit. The memory reading describes space for running programs.',
      quiz: [
        ['A photo fails to save. Which result points most directly to a possible storage problem?', 'df -h shows the photo disk is 99% full', 'free -h shows little memory available', 'The prices folder has many filenames', 'The disk stores the photo. A nearly full disk may have less free space than the file requires.'],
        ['There is plenty of disk space, but opening several apps slows the machine. Which command checks available memory?', 'free -h', 'df -h', 'ls', 'Running apps use memory. The available figure in free -h helps you check whether there is enough left.']
      ]
    },
    bg: {
      title: 'Защо компютърът се бави?',
      concept: 'Компютърът може да се бави, когато не достига място на диска или оперативна памет. Дискът съхранява записаните файлове, а оперативната памет пази данните, с които програмите работят в момента. В Linux с df -h виждаш колко място е заето на диска, а с free -h проверяваш паметта. Опцията -h показва размерите в удобни за четене мерни единици.',
      example: 'Компютърът в магазина не успява да запише нова снимка. В примерния резултат от df -h срещу диска със снимките пише 99% в колоната Use%. Струва си да провериш колко място изисква новият файл.',
      task: 'В примера с Linux командата df -h показва 1,2 GB свободно място на диска, а free -h показва 1,8 GiB налична оперативна памет. Коя стойност ще провериш, за да запишеш снимка с размер 2 GB?',
      solution: 'Провери колоната Avail в df -h. Свободни са само 1,2 GB на диска и файлът с размер 2 GB няма да се побере. Оперативната памет служи за работещите програми.',
      quiz: [
        ['Снимката не се записва. Кой резултат най-пряко насочва към недостиг на място за файлове?', 'Според df -h дискът със снимките е запълнен на 99%', 'Според free -h остава малко оперативна памет', 'В папката с цените има много файлове', 'Снимката се записва на диска. Ако той е почти пълен, свободното място може да е по-малко от размера на файла.'],
        ['На диска има място, но при отваряне на няколко приложения компютърът се бави. С какво ще провериш наличната оперативна памет?', 'free -h', 'df -h', 'ls', 'Отворените приложения използват оперативна памет. В резултата от free -h можеш да видиш колко остава на разположение.']
      ]
    }
  },

  'scripts.html': {
    en: {
      title: 'Filter a log with two commands',
      concept: 'A script is a sequence of instructions you can save and run again. In a terminal, a pipe (|) sends the output of one command into the next. A log is a file of recorded events. The command tail -f shows recent lines and keeps watching for new ones, while grep selects lines containing a given pattern.',
      example: 'The shop records each order in shop.log. In tail -f shop.log | grep "ERROR", the first command supplies lines as they arrive. The second keeps just the ones containing the uppercase text ERROR.',
      task: 'Imagine the next three entries are ORDER 12, ERROR 13 and ORDER 14. Which line would you see? Decide what you would change to watch for ORDER instead.',
      solution: 'Only ERROR 13 matches the original filter. Change it to tail -f shop.log | grep "ORDER" to show ORDER 12 and ORDER 14 from the same three lines.',
      quiz: [
        ['What is the job of the pipe in tail -f shop.log | grep "ERROR"?', 'Pass the lines from tail to grep', 'Save the matching lines to shop.log', 'Restart tail whenever an error occurs', 'The pipe supplies the first command’s output as input to the second.'],
        ['You want to follow new entries containing ORDER. Which command does that?', 'tail -f shop.log | grep "ORDER"', 'tail -f shop.log | grep "ERROR"', 'tail -f shop.log', 'The -f option follows new entries. The pattern given to grep decides which entries appear.']
      ]
    },
    bg: {
      title: 'Филтрирай дневник с две команди',
      concept: 'Скриптът е поредица от инструкции, които можеш да запишеш и използваш отново. В терминала знакът | подава резултата от едната команда към следващата. Дневникът е файл със записи за събития. Командата tail -f показва последните редове и следи за нови, а grep избира редовете, които съдържат търсения текст.',
      example: 'Магазинът записва всяка поръчка в shop.log. В израза tail -f shop.log | grep "ERROR" първата команда подава редовете при появата им. Втората показва само редовете, в които пише ERROR с главни букви.',
      task: 'Представи си, че следващите три записа са ORDER 12, ERROR 13 и ORDER 14. Кой ред ще видиш? Какво ще промениш, за да следиш записите с ORDER?',
      solution: 'Само ERROR 13 отговаря на първоначалното условие. С командата tail -f shop.log | grep "ORDER" от същите три реда ще видиш ORDER 12 и ORDER 14.',
      quiz: [
        ['Каква е ролята на знака | в tail -f shop.log | grep "ERROR"?', 'Подава редовете от tail към grep', 'Записва намерените редове в shop.log', 'Стартира tail отново при всяка грешка', 'Резултатът от първата команда става вход за втората.'],
        ['Как ще проследиш само новите записи, които съдържат ORDER?', 'tail -f shop.log | grep "ORDER"', 'tail -f shop.log | grep "ERROR"', 'tail -f shop.log', 'Опцията -f следи за нови записи. С текста след grep избираш кои от тях да се показват.']
      ]
    }
  },

  'git.html': {
    en: {
      title: 'Save a version with Git',
      concept: 'Git tracks changes to a project over time. Use git add to select the changes for your next saved version, called a commit. Then git commit records those selected changes in the history on your computer. When the project has a shared copy online, git push sends your commits to it.',
      example: 'You edited prices.txt and hours.txt, but the new opening hours still need approval. Starting with nothing selected, you use git add prices.txt and then git commit -m "Update prices". Only the price change goes into that version.',
      task: 'Imagine the new hours are approved tomorrow. Plan the steps to select the hours change, record a new version and share it with the team.',
      solution: 'Select the change with git add hours.txt. Record it with git commit -m "Update opening hours", then share the new commit with git push.',
      quiz: [
        ['Both files changed. Only prices.txt was selected with git add. What will a plain git commit record?', 'The selected change to prices.txt', 'The changes to both files', 'Only the last file you edited', 'A plain commit records what you selected. The hours change stays on your computer for later.'],
        ['The new version is in your local Git history. How do you send it to the shared copy?', 'git push', 'git add', 'git commit', 'Once a version is recorded locally, git push sends it to the shared project.']
      ]
    },
    bg: {
      title: 'Запази версия с Git',
      concept: 'Git следи промените в даден проект. С git add избираш кои промени да влязат в следващата версия, наречена commit. След това git commit ги записва в историята на проекта на твоя компютър. Ако проектът има споделено копие онлайн, с git push изпращаш записаните версии към него.',
      example: 'Променяш prices.txt и hours.txt, но новото работно време още чака одобрение. Първоначално няма избрани промени. Изпълняваш git add prices.txt и после git commit -m "Update prices". В тази версия влизат само новите цени.',
      task: 'Утре одобряват работното време. Помисли как ще избереш промяната, ще запишеш нова версия и ще я споделиш с екипа.',
      solution: 'Избери промяната с git add hours.txt. Запиши я с git commit -m "Update opening hours" и изпрати новата версия към споделеното копие с git push.',
      quiz: [
        ['И двата файла са променени. С git add избираш само prices.txt. Какво записва git commit без допълнителни опции?', 'Избраната промяна в prices.txt', 'Промените и в двата файла', 'Само последния редактиран файл', 'Командата записва избраните промени. Новото работно време остава на компютъра ти за по-късно.'],
        ['Вече виждаш новата версия в историята на своя компютър. Как ще я изпратиш към споделеното копие?', 'git push', 'git add', 'git commit', 'След като запишеш версията на компютъра си, можеш да я изпратиш към споделения проект с git push.']
      ]
    }
  },

  'network_layers.html': {
    en: {
      title: 'Follow a request across a network',
      concept: 'Engineers use the seven layers of the Open Systems Interconnection (OSI) model to separate networking tasks. The application layer handles requests such as opening a page. The network layer uses Internet Protocol (IP) addresses to route small units of data called packets between networks. The physical layer carries signals over cables or radio.',
      example: 'A customer opens the shop’s menu. The browser asks for the page, the network uses an IP address to choose where to send the packets, and a Wi-Fi radio carries signals to a nearby router.',
      task: 'Imagine the shop computer loses its cable connection. Decide which layer to check first. Then consider a working cable with packets taking the wrong route.',
      solution: 'Check the physical layer first by making sure both ends of the cable are connected. If packets take the wrong route, check the network layer, which handles IP addresses and routing.',
      quiz: [
        ['The cable connecting a computer to the network is unplugged. Which layer should you check first?', 'Physical', 'Network', 'Application', 'The cable carries signals. Reconnecting it restores the physical link.'],
        ['A router reads a destination IP address to choose a path between networks. Which layer describes this job?', 'Network', 'Application', 'Physical', 'Routing packets between networks by their IP addresses is a network-layer task.']
      ]
    },
    bg: {
      title: 'Проследи заявка през мрежата',
      concept: 'Моделът OSI (Open Systems Interconnection) разделя работата на мрежата на седем слоя. Приложният слой обработва заявки като отварянето на страница. Мрежовият слой пренася малки порции данни (пакети) между мрежите според адресите им по интернет протокола (IP). Физическият слой пренася сигнали по кабел или чрез радиовълни.',
      example: 'Клиент отваря менюто на магазина. Браузърът заявява страницата, мрежата използва IP адреса, за да насочи пакетите, а по Wi-Fi сигналите стигат до близкия рутер.',
      task: 'Представи си, че мрежовият кабел на компютъра в магазина се е откачил. Кой слой ще провериш първо? А ако кабелът работи, но пакетите тръгват в грешна посока?',
      solution: 'Първо провери физическия слой, като огледаш дали двата края на кабела са свързани. При грешен маршрут провери мрежовия слой, който отговаря за IP адресите и насочването на пакетите.',
      quiz: [
        ['Мрежовият кабел на компютъра се е откачил. Кой слой ще провериш първо?', 'Физическия', 'Мрежовия', 'Приложния', 'Кабелът пренася сигнали. Когато го включиш отново, възстановяваш физическата връзка.'],
        ['Рутерът избира път между мрежи според IP адреса на получателя. Кой слой отговаря за това?', 'Мрежовият', 'Приложният', 'Физическият', 'Мрежовият слой насочва пакетите между мрежите според техните IP адреси.']
      ]
    }
  },

  'dns.html': {
    en: {
      title: 'How a browser finds a site',
      concept: 'The Domain Name System (DNS) helps turn a site name into an IP address. Your device asks a service called a resolver to find the answer. The authoritative server holds the official records for the name. A resolver can keep a temporary copy, called a cache, for the number of seconds set by the record’s time to live (TTL).',
      example: 'A resolver saves the address of shop.example for 300 seconds. One minute later the shop changes its official record. That resolver may still use the old address for the four minutes left on its copy.',
      task: 'Imagine a second resolver with no saved answer looks up the shop after the move. Decide why the two resolvers could give different addresses.',
      solution: 'The first resolver can keep using its cached address for another four minutes. The second has no saved answer, so it can get the new address from the authoritative server immediately.',
      quiz: [
        ['Which server holds the official address record for shop.example?', 'The authoritative DNS server', 'A resolver that kept a copy', 'The customer’s Wi-Fi router', 'The authoritative server supplies the official record. A resolver may be using a temporary copy.'],
        ['A resolver cached an address for 300 seconds. After 120 seconds, the official address changes. How much time remains on the original copy?', '180 seconds', '300 seconds', '120 seconds', 'The timer started when the resolver saved the answer. Subtract the 120 seconds already used from 300.']
      ]
    },
    bg: {
      title: 'Как браузърът намира сайта',
      concept: 'Системата за имена на домейни (DNS) помага да намерим IP адреса на даден сайт по името му. Устройството ти изпраща запитване до услуга, наречена DNS резолвер. Авторитетният DNS сървър пази официалните записи за името. Резолверът може временно да съхрани отговора в памет, наречена кеш, за броя секунди, зададен в записа като TTL (срок на валидност).',
      example: 'Резолвер запазва адреса на shop.example за 300 секунди. Минута по-късно магазинът променя официалния запис. През оставащите четири минути този резолвер може все още да връща стария адрес.',
      task: 'Представи си, че втори резолвер без запазен отговор проверява адреса след промяната. Защо двата резолвера могат да върнат различни адреси?',
      solution: 'Първият резолвер може да използва стария адрес от кеша още четири минути. Вторият няма запазен отговор и може веднага да получи новия адрес от авторитетния сървър.',
      quiz: [
        ['Кой сървър пази официалния запис за адреса на shop.example?', 'Авторитетният DNS сървър', 'Резолвер със запазено копие', 'Wi-Fi рутерът на клиента', 'Официалният запис се пази на авторитетния сървър. Резолверът може да използва временно копие.'],
        ['Резолвер запазва адрес за 300 секунди. След 120 секунди официалният адрес се променя. Колко време остава до изтичането на срока на копието?', '180 секунди', '300 секунди', '120 секунди', 'Срокът започва да тече при запазването на отговора. От 300 секунди изваждаш изминалите 120.']
      ]
    }
  },

  'udp_tcp.html': {
    en: {
      title: 'Choose how data travels',
      concept: 'A transport protocol sets rules for moving data between programs. Transmission Control Protocol (TCP) retries missing data and delivers bytes in order, or reports a connection failure. User Datagram Protocol (UDP) sends individual messages without built-in retries or ordering. An app using UDP can decide how to handle a missing message.',
      example: 'A receipt download needs every byte in order. A live map gets a fresh delivery location every second, so it can skip an old update when a newer one arrives.',
      task: 'Consider a photo file and a live position marker. For each one, decide whether waiting for missing data is worth the delay.',
      solution: 'Wait for the missing bytes of the photo so the file is complete. For the map, use the newest position as soon as it arrives because an earlier location is already out of date.',
      quiz: [
        ['A receipt must arrive complete and in order. Which option gives the app built-in retries and ordering?', 'TCP', 'UDP on its own', 'Either protocol on its own', 'TCP handles missing data and restores the correct order before the app reads those bytes.'],
        ['A delivery map uses UDP alone. Update 8 arrives before update 7. What can the app do to keep the newest position?', 'Compare the update numbers and ignore older ones', 'Assume the most recent arrival is always the newest', 'Wait for UDP to restore the original order', 'UDP can deliver messages out of order. The app can use update numbers to keep the latest position.']
      ]
    },
    bg: {
      title: 'Как се пренасят данните',
      concept: 'Транспортният протокол определя как програмите си изпращат данни. TCP (Transmission Control Protocol) изпраща повторно липсващите данни и подава байтовете в правилния ред или съобщава за прекъсната връзка. UDP (User Datagram Protocol) изпраща отделни съобщения без вградено повторно изпращане или подреждане. Приложението, което използва UDP, решава как да постъпи при липсващо съобщение.',
      example: 'Когато изтегляш касова бележка, ти трябва всеки байт в правилния ред. На картата за доставки местоположението се обновява всяка секунда и старите координати могат да се пропуснат, ако вече има по-нови.',
      task: 'Помисли за файл със снимка и за движеща се точка на карта. В кой случай си струва да изчакаш липсващите данни?',
      solution: 'При снимката изчакай липсващите байтове, за да получиш целия файл. На картата покажи най-новата позиция веднага щом пристигне, защото предишната вече е остаряла.',
      quiz: [
        ['Касовата бележка трябва да пристигне цяла и в правилния ред. Кой протокол има вградено повторно изпращане и подреждане?', 'TCP', 'Само UDP', 'И двата поотделно', 'TCP изпраща отново липсващите данни и подрежда байтовете, преди приложението да ги прочете.'],
        ['Карта за доставки използва само UDP. Обновяване 8 пристига преди 7. Как приложението да запази най-новата позиция?', 'Да сравнява номерата и да пропуска по-старите данни', 'Да приема последното пристигнало съобщение за най-ново', 'Да изчака UDP да подреди съобщенията', 'При UDP съобщенията могат да пристигнат в различен ред. Номерата им помагат на приложението да избере най-новата позиция.']
      ]
    }
  },

  'api-server.html': {
    en: {
      title: 'What happens on the server?',
      concept: 'An application programming interface (API) defines what one program can ask another to do and what it can expect in response. An API server listens for requests on a numbered port. Code called middleware can check a request before it reaches the handler, the part that does the requested work and returns a result.',
      example: 'A cashier asks for order 17. The server receives the request on port 3000. Middleware checks that the cashier has signed in, then the handler looks up order 17 and returns its details.',
      task: 'Imagine the sign-in check fails. Which step should the server skip? Trace the same request for a signed-in cashier.',
      solution: 'If the check fails, the middleware stops the request before the order lookup. For a signed-in cashier, the server receives the request on port 3000, the middleware accepts it and the handler returns order 17.',
      quiz: [
        ['The shop wants to check sign-in before looking up any orders. Where does this check belong in the example?', 'In middleware before the handler', 'In the port number', 'After the handler returns the order', 'Middleware can stop a request before the handler reads any order details.'],
        ['The sign-in check passes. Which part looks up the requested order?', 'The order handler', 'The port that received the request', 'The sign-in check', 'The handler does the work for this request, which here means finding and returning the order.']
      ]
    },
    bg: {
      title: 'Какво прави сървърът?',
      concept: 'Приложно-програмният интерфейс (API) определя какво може да поиска една програма от друга и какъв отговор да очаква. API сървърът приема заявки на порт с определен номер. Междинен код (middleware) може да провери заявката, преди тя да стигне до обработчика. Обработчикът изпълнява задачата и връща резултат.',
      example: 'Касиер иска да види поръчка 17. Сървърът получава заявката на порт 3000. Междинният код проверява дали касиерът е влязъл в профила си, след което обработчикът намира поръчка 17 и връща данните за нея.',
      task: 'Представи си, че проверката за вход е неуспешна. Коя стъпка трябва да пропусне сървърът? Проследи същата заявка, когато касиерът е влязъл в профила си.',
      solution: 'При неуспешна проверка междинният код спира заявката преди справката за поръчката. Когато касиерът е влязъл в профила си, сървърът получава заявката на порт 3000, междинният код я пропуска и обработчикът връща данните за поръчка 17.',
      quiz: [
        ['Магазинът иска да проверява дали касиерът е влязъл в профила си преди всяка справка. Къде е мястото на проверката в примера?', 'В междинния код преди обработчика', 'В номера на порта', 'След като обработчикът върне поръчката', 'Междинният код може да спре заявката, преди обработчикът да прочете данните за поръчката.'],
        ['Проверката за вход е успешна. Кой намира търсената поръчка?', 'Обработчикът на заявки за поръчки', 'Портът, приел заявката', 'Кодът за проверка на входа', 'Обработчикът изпълнява конкретната задача. В случая той намира поръчката и връща данните за нея.']
      ]
    }
  },

  'rest-api.html': {
    en: {
      title: 'Read and change data with REST',
      concept: 'REST (Representational State Transfer) is a way to design a web API around resources such as orders. A path identifies the resource, and a method tells the server what to do. In our shop, GET reads a resource, POST creates one in a collection, PATCH changes selected fields and DELETE removes a resource.',
      example: 'GET /orders/17 reads order 17. The shop uses POST /orders to create a new order. To update just the delivery date on order 17, it sends PATCH /orders/17 with the new date.',
      task: 'Write down two requests in order. First, look up order 31. Then change just its delivery date. You can do this on paper.',
      solution: 'Read the order with GET /orders/31. Then send PATCH /orders/31 with just the new delivery date so the other fields stay the same.',
      quiz: [
        ['A customer wants to see order 31 without changing it. Which request fits?', 'GET /orders/31', 'GET /orders/17', 'PATCH /orders/31', 'GET reads the resource. The number in the path chooses the order.'],
        ['Order 31 already exists. Which request changes only its delivery date?', 'PATCH /orders/31 with the new date', 'POST /orders with the new date', 'GET /orders/31 with the new date', 'PATCH targets selected fields of the existing order. POST /orders would create a new one in this shop.']
      ]
    },
    bg: {
      title: 'Четене и промяна на данни с REST',
      concept: 'REST (Representational State Transfer) е подход за проектиране на уеб API, при който работим с ресурси като поръчките. Пътят посочва ресурса, а методът казва на сървъра какво да направи. В нашия магазин GET чете ресурс, POST добавя нов към колекцията, PATCH променя избрани полета, а DELETE премахва ресурс.',
      example: 'С GET /orders/17 преглеждаме поръчка 17. С POST /orders създаваме нова поръчка. За да променим само датата на доставка на поръчка 17, изпращаме PATCH /orders/17 с новата дата.',
      task: 'Запиши на лист две последователни заявки. Първо прегледай поръчка 31. След това промени само датата на доставката ѝ.',
      solution: 'Прегледай поръчката с GET /orders/31. След това изпрати PATCH /orders/31 само с новата дата на доставка, за да запазиш останалите полета без промяна.',
      quiz: [
        ['Клиент иска да види поръчка 31 без промени. Коя заявка е подходяща?', 'GET /orders/31', 'GET /orders/17', 'PATCH /orders/31', 'GET чете ресурса. Номерът в пътя определя коя поръчка ще видиш.'],
        ['Поръчка 31 вече съществува. Как ще промениш само датата на доставка?', 'PATCH /orders/31 с новата дата', 'POST /orders с новата дата', 'GET /orders/31 с новата дата', 'PATCH променя избрани полета в съществуващата поръчка. В този магазин POST /orders ще създаде нова.']
      ]
    }
  },

  'graphql.html': {
    en: {
      title: 'Choose fields with GraphQL',
      concept: 'GraphQL is a language for asking an API for specific data. A query describes what you want to read. In this practice API, user(id: 1) picks a sample user by number. Inside the braces you choose fields, such as name or age, and the response includes the fields you requested.',
      example: 'The query { user(id: 1) { name age } } asks for the name and age. To show just the name on a welcome screen, shorten it to { user(id: 1) { name } }.',
      task: 'Write a query for just the age of user 1. Predict what will be missing from the response, then try it in the guide’s local playground if you like.',
      solution: 'Use { user(id: 1) { age } }. The number selects the user, and only age is requested, so the response omits the name.',
      quiz: [
        ['Which query requests just the age of user 1?', '{ user(id: 1) { age } }', '{ user(id: 1) { name age } }', '{ user(id: 1) { name } }', 'The fields in the inner braces set the shape of the result. Only age belongs there for this request.'],
        ['A screen already shows the name of user 1. How do you add their age and keep the same user?', 'Keep id: 1 and select name age', 'Keep id: 1 and select only age', 'Change the user number and keep only name', 'The number chooses the user. Adding age alongside name asks for both fields.']
      ]
    },
    bg: {
      title: 'Избери полета с GraphQL',
      concept: 'GraphQL е език, с който заявяваш конкретни данни от API. Чрез заявката описваш какво искаш да прочетеш. В учебния пример user(id: 1) избира потребител по неговия номер. Във фигурните скоби изброяваш полета като name (име) или age (възраст) и получаваш заявените полета в отговора.',
      example: 'Заявката { user(id: 1) { name age } } връща името и възрастта. Ако за поздрав на екрана ти трябва само името, съкрати заявката до { user(id: 1) { name } }.',
      task: 'Напиши заявка само за възрастта на потребител 1. Помисли какво ще липсва в отговора. По желание изпробвай заявката в симулатора от ръководството.',
      solution: 'Заявката е { user(id: 1) { age } }. Номерът избира потребителя, а във вътрешните скоби е посочено само полето age, затова в отговора няма име.',
      quiz: [
        ['Коя заявка изисква само възрастта на потребител 1?', '{ user(id: 1) { age } }', '{ user(id: 1) { name age } }', '{ user(id: 1) { name } }', 'Полетата във вътрешните скоби определят какво ще съдържа резултатът. Тук ти трябва само age.'],
        ['На екрана вече се вижда името на потребител 1. Как да добавиш възрастта на същия потребител?', 'Запазваш id: 1 и избираш name age', 'Запазваш id: 1 и избираш само age', 'Сменяш номера и оставяш само name', 'Номерът определя потребителя. Като добавиш age до name, заявяваш и двете полета.']
      ]
    }
  }
};
