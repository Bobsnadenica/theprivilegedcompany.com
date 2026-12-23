export default [
  {
    id: 'start', icon: 'screen', en: 'Using a computer', bg: 'Работа с компютър',
    lessons: {
      'meet-computer': {
        en: {
          title: 'Meet your first computer',
          concept: 'A computer is a device that follows instructions. A phone, a laptop and the till in a shop can all be computers. What you give the device is input. The work it does is processing. The result you see on a screen or hear through a speaker is output.',
          example: 'You help at a small shop. A customer buys two notebooks at €3 each. You enter 2 × 3 on the till. The till multiplies the numbers and the screen shows €6.',
          task: 'Imagine using a calculator on a phone. You touch the buttons for 4 + 1 and then =. What did you give the phone? What did it do? What should you see?',
          solution: 'The numbers and your choice to add them are the input. The phone adds them. The 5 on the screen is the output. The same screen can sense your touch and show the result.',
          quiz: [
            ['A cashier enters a quantity of 3. The till calculates the total and displays €9. Which part is processing?', 'Calculating the total', 'Entering 3', 'Showing €9 on the screen', 'Processing is the work the computer does with the numbers it receives.'],
            ['Which action gives a phone input?', 'Touching a number on its screen', 'The screen showing the total', 'The speaker playing a sound', 'Your touch sends information to the phone. The displayed total and the sound are results.']
          ]
        },
        bg: {
          title: 'Какво прави компютърът?',
          concept: 'Компютърът е устройство, което изпълнява инструкции. Телефонът, лаптопът и касата в магазина могат да бъдат компютри. Това, което въвеждаш, са входни данни. Устройството ги обработва. Резултатът, който виждаш на екрана или чуваш от високоговорителя, са изходните данни.',
          example: 'Помагаш в малък магазин. Клиент купува две тетрадки по 3 € всяка. Въвеждаш 2 × 3 на касата. Тя умножава числата и на екрана се появява сумата от 6 €.',
          task: 'Представи си калкулатора на телефона. Докосваш бутоните за 4 + 1 и после =. Какво въвеждаш? Какво прави телефонът? Какво очакваш да видиш?',
          solution: 'Въвеждаш числата и избираш събиране. Телефонът ги събира. Числото 5 на екрана е резултатът. Един и същ екран може да отчита докосванията ти и да показва отговора.',
          quiz: [
            ['Въвеждаш количество 3. Касата изчислява сумата и показва 9 €. Коя стъпка е обработката?', 'Изчисляването на сумата', 'Въвеждането на 3', 'Показването на 9 € на екрана', 'При обработката компютърът извършва действие с въведените числа.'],
            ['Кое действие подава входни данни към телефона?', 'Докосваш цифра на екрана', 'Екранът показва сумата', 'Високоговорителят издава звук', 'С докосването изпращаш информация към телефона. Сумата и звукът са резултати.']
          ]
        }
      },
      'mouse-keyboard': {
        en: {
          title: 'Point, tap and type',
          concept: 'Moving a mouse moves a pointer on the screen. To click, point at a button and press and release the main mouse button once. On a touchscreen, tap it with your finger. Click or tap a text box to put the typing cursor there. This little line marks where letters from a physical or on-screen keyboard will appear.',
          example: 'A form has boxes for Item and Quantity. Choose Item and type Pen. Choose Quantity and type 3. If you type 33 by mistake, the Backspace key removes the character just before the cursor.',
          task: 'The cursor is blinking after Pen in the Item box. How would you enter 2 in Quantity without changing the item name?',
          solution: 'Click or tap inside Quantity. Check that the cursor moved there, then type 2. The box with the cursor has focus, which means it receives your typing.',
          quiz: [
            ['A blinking line appears after Pen. You type s without moving it. What do you expect?', 'The item becomes Pens', 'The next box receives s', 'Pen is replaced by s', 'Typing adds a character where the cursor is. Here it comes straight after Pen.'],
            ['You want 4, but the box contains 44 with the cursor at the end. How can you fix it?', 'Press Backspace once', 'Tap the next box', 'Type another 4', 'Backspace removes the character immediately before the cursor, leaving one 4.']
          ]
        },
        bg: {
          title: 'Мишка, докосване и писане',
          concept: 'Когато движиш мишката, местиш показалеца на екрана. За да щракнеш върху бутон, посочи го и натисни и отпусни основния бутон на мишката веднъж. На сензорен екран докосни бутона с пръст. Щракни в поле за текст или го докосни. Чертичката в полето се нарича курсор и показва къде ще се появи следващият знак от физическата или екранната клавиатура.',
          example: 'Виждаш две полета. Избери „Стока“ и напиши „Молив“. Избери „Количество“ и напиши 3. Ако по грешка напишеш 33, клавишът Backspace изтрива знака точно преди курсора.',
          task: 'Курсорът мига след „Молив“ в полето „Стока“. Как ще въведеш 2 в „Количество“, без да промениш името на стоката?',
          solution: 'Щракни в „Количество“ или докосни полето. Провери дали курсорът се е преместил там и напиши 2. Казваме, че полето е на фокус, когато в него се появява това, което пишеш.',
          quiz: [
            ['Чертичката мига след „Молив“. Написваш „и“, без да я местиш. Какво ще се случи?', 'Името става „Моливи“', 'В следващото поле се появява „и“', '„Молив“ се заменя с „и“', 'Новият знак се появява на мястото на курсора, точно след „Молив“.'],
            ['Искаш да въведеш 4, но в полето пише 44 и курсорът е накрая. Как ще поправиш грешката?', 'Натискам Backspace веднъж', 'Докосвам следващото поле', 'Пиша още едно 4', 'Backspace изтрива знака точно преди курсора. Остава една четворка.']
          ]
        }
      },
      'desktop-apps': {
        en: {
          title: 'Open and switch between apps',
          concept: 'An application, or app, is a program for a task. An icon is a small picture that helps you recognise it. Open an app by choosing its icon from your device’s list of apps. On a computer, an app usually appears in a window. On a phone, it may fill the screen.',
          example: 'Open Notes for a shopping list. To add up the prices, open Calculator. To get back to Notes, choose its window or select it from the phone’s recent apps. Switching lets you move between tasks. Closing a window removes it from view and may ask you to save your work.',
          task: 'Imagine your price list is in Notes and Calculator covers it. How would you check a price and get back to the calculation?',
          solution: 'Switch to Notes and read the price. Switch back to Calculator. You can leave both apps open while you work.',
          quiz: [
            ['Which app would you choose to add six prices?', 'Calculator', 'Notes', 'The list of recent apps', 'Calculator performs arithmetic. The recent apps list helps you switch between programs.'],
            ['You need to refer to Notes several times while using Calculator. What would let you move between them?', 'Switch between the two open apps', 'Close the Notes window every time', 'Close both apps after reading each price', 'Use the open windows or recent apps to return to the task you need.']
          ]
        },
        bg: {
          title: 'Отвори приложение и премини към друго',
          concept: 'Приложението е програма за определена задача. Иконата е малка картинка, по която го разпознаваш. За да отвориш приложение, избери иконата му от списъка с приложения. На компютъра то обикновено се показва в прозорец. На телефона може да заеме целия екран.',
          example: 'Отвори „Бележки“ за списъка с покупки. За да събереш цените, отвори „Калкулатор“. Върни се в „Бележки“ през прозореца на приложението или списъка с последно използвани приложения на телефона. Така превключваш между задачи. Ако затвориш прозорец, той изчезва от екрана и може да се появи въпрос дали да запазиш работата си.',
          task: 'Представи си, че цените са в „Бележки“, но „Калкулатор“ ги закрива. Как ще провериш една цена и ще се върнеш към сметката?',
          solution: 'Превключи към „Бележки“ и виж цената. После се върни в „Калкулатор“. Можеш да оставиш и двете приложения отворени.',
          quiz: [
            ['Какво ще избереш, за да събереш шест цени?', '„Калкулатор“', '„Бележки“', 'Списъка с последно използвани приложения', '„Калкулатор“ извършва пресмятания. Списъкът с приложения помага да превключваш между тях.'],
            ['Докато смяташ, трябва няколко пъти да погледнеш в „Бележки“. Как ще работиш и с двете приложения?', 'Ще превключвам между отворените приложения', 'Ще затварям „Бележки“ след всяка справка', 'Ще затварям и двете приложения след всяка цена', 'Избери отворения прозорец или използвай списъка с последно използвани приложения.']
          ]
        }
      },
      'files-folders': {
        en: {
          title: 'Give files a home',
          concept: 'A file is one named item, such as a photo or a document. The ending of its name often tells you its type. For example, .jpg usually means a photo and .txt means plain text. A folder groups files and can contain more folders. A file manager is the app you use to browse and organise them.',
          example: 'In the file manager, open the Shop folder and choose New folder. Name it Products. Open Products and create a folder called Photos inside it. The path Shop / Products / Photos tells you which folders to open in order.',
          task: 'You have a photo named pen.jpg and a price list named prices.txt. Plan where to keep them so only photos go in the Photos folder.',
          solution: 'Keep prices.txt in Shop / Products. Put pen.jpg in Shop / Products / Photos. You can use Move to choose a new folder for an existing file.',
          quiz: [
            ['You are in Shop. Which folder do you open next to follow Shop / Products / Photos?', 'Products', 'Photos', 'pen.jpg', 'Read a path one folder at a time. Photos is inside Products.'],
            ['Which action puts pen.jpg inside an existing Photos folder?', 'Move the file to Photos', 'Rename the file Photos.jpg', 'Create another folder called pen.jpg', 'Moving changes the file’s location. Renaming changes its name.']
          ]
        },
        bg: {
          title: 'Подреди файловете в папки',
          concept: 'Файлът е отделен елемент с име, например снимка или документ. Окончанието на името често подсказва вида на файла. Например .jpg обикновено е снимка, а .txt е обикновен текст. В папка можеш да събираш файлове и други папки. Приложението, с което ги разглеждаш и подреждаш, се нарича файлов мениджър.',
          example: 'Във файловия мениджър отвори папката „Магазин“ и избери „Нова папка“. Наречи я „Стоки“. Влез в „Стоки“ и създай там папка „Снимки“. Пътят Магазин / Стоки / Снимки показва в какъв ред да отвориш папките.',
          task: 'Имаш снимка moliv.jpg и ценова листа ceni.txt. Избери място за всеки файл така, че в „Снимки“ да има само снимки.',
          solution: 'Остави ceni.txt в Магазин / Стоки. Постави moliv.jpg в Магазин / Стоки / Снимки. С командата „Премести“ можеш да избереш нова папка за съществуващ файл.',
          quiz: [
            ['Сега си в „Магазин“. Коя папка ще отвориш след това по пътя Магазин / Стоки / Снимки?', 'Стоки', 'Снимки', 'moliv.jpg', 'Следвай пътя папка по папка. „Снимки“ се намира в „Стоки“.'],
            ['Как ще поставиш moliv.jpg в съществуващата папка „Снимки“?', 'Ще преместя файла в „Снимки“', 'Ще преименувам файла на Снимки.jpg', 'Ще създам още една папка с име moliv.jpg', 'Преместването променя местоположението на файла. Преименуването променя името му.']
          ]
        }
      },
      'save-copy': {
        en: {
          title: 'Save, copy and undo',
          concept: 'Saving writes your work to a file so you can open it later. Some apps save automatically. To keep the original while making changes, create a copy with a different name and edit that copy. Undo reverses the most recent edit in apps that support it.',
          example: 'The shop has a price list called March.txt. Make a copy named April.txt and open the copy. Change a price. If you accidentally remove the next line, use Undo straight away, then save April.txt.',
          task: 'You need a weekend price list with one special offer. How will you keep the usual prices available for Monday?',
          solution: 'Make a copy of the usual list. Name the copy Weekend.txt, open it, change the offer and save. Check the original file still has the usual prices.',
          quiz: [
            ['You want two different price lists at the end. What should you do before editing?', 'Make a copy under a new name', 'Rename the only price list', 'Open the same file a second time', 'A copy gives you a second file. You can change one while keeping the other.'],
            ['Your last edit removed the wrong line. The editor offers Undo. Which action restores that line?', 'Choose Undo now', 'Save the shorter list', 'Make a copy of the shorter list', 'Undo reverses the last edit. Saving or copying the shorter version keeps the deletion.']
          ]
        },
        bg: {
          title: 'Запазване, копиране и отмяна',
          concept: 'Когато запазваш работата си, тя се записва във файл и можеш да я отвориш по-късно. Някои приложения записват автоматично. Ако искаш да запазиш оригинала, направи копие с друго име и редактирай него. В приложенията с команда „Отмени“ можеш да върнеш последната промяна.',
          example: 'Магазинът има ценова листа mart.txt. Създай копие с име april.txt и го отвори. Промени една цена. Ако по грешка изтриеш следващия ред, веднага избери „Отмени“ и после запази april.txt.',
          task: 'Трябва ти ценова листа с една промоция за почивните дни. Как да запазиш и обичайните цени за понеделник?',
          solution: 'Направи копие на обичайната листа. Наречи го weekend.txt, отвори го, промени цената и запази файла. Провери дали оригиналът все още съдържа обичайните цени.',
          quiz: [
            ['Накрая искаш да имаш две различни ценови листи. Какво ще направиш преди редакцията?', 'Ще създам копие с ново име', 'Ще преименувам единствената листа', 'Ще отворя същия файл втори път', 'Копирането създава втори файл. Така променяш единия, а другият остава същият.'],
            ['Току-що изтри грешния ред. В приложението има команда „Отмени“. Как ще върнеш реда?', 'Веднага избирам „Отмени“', 'Запазвам съкратения списък', 'Правя копие на съкратения списък', '„Отмени“ връща последната промяна. При записване или копиране на съкратения списък редът остава изтрит.']
          ]
        }
      },
      hardware: {
        en: {
          title: 'What’s inside the device?',
          concept: 'The physical parts of a device are its hardware. The processor (CPU) carries out instructions. Working memory (RAM) holds what open apps are using right now. Storage, such as a drive, keeps saved files when the power is off. Both storage and RAM can be measured in gigabytes (GB).',
          example: 'When you open a photo, the device reads it from storage into memory. The processor does the work of resizing the photo. Saving the smaller version writes it to storage.',
          task: 'A computer has 8 GB of RAM and 256 GB of storage. Which number describes space for saved files? Which part performs the calculations?',
          solution: 'The 256 GB describes storage capacity. Some of it may already be in use. The CPU performs calculations while the running apps use RAM.',
          quiz: [
            ['After you save a file and turn the computer off, where does the saved file remain?', 'Storage', 'Working memory (RAM)', 'The processor (CPU)', 'Storage keeps saved files when the computer is off. RAM holds temporary working data.'],
            ['Your device has room for more photos, but its warning says open apps are using almost all the working memory. Which resource is nearly full?', 'RAM', 'The drive', 'The CPU', 'The warning is about the temporary space used by running apps. Room for saved photos refers to storage.']
          ]
        },
        bg: {
          title: 'Какво има в устройството?',
          concept: 'Физическите части на устройството се наричат хардуер. Процесорът (CPU) изпълнява инструкции. Оперативната памет (RAM) съдържа данните, с които отворените приложения работят в момента. Хранилището, например дискът, пази записаните файлове и при изключено захранване. И двата вида памет могат да се измерват в гигабайти (GB).',
          example: 'Когато отваряш снимка, устройството я зарежда от хранилището в оперативната памет. Процесорът извършва изчисленията за намаляване на размера ѝ. Когато запазиш новата версия, тя се записва в хранилището.',
          task: 'Компютърът има 8 GB оперативна памет и 256 GB място за съхранение. Кое число показва мястото за файлове? Коя част извършва изчисленията?',
          solution: 'Хранилището е с обем 256 GB. Част от мястото може вече да е заето. Процесорът извършва изчисленията, докато работещите приложения използват оперативната памет.',
          quiz: [
            ['Къде остава файлът, след като го запазиш и изключиш компютъра?', 'В хранилището', 'В оперативната памет (RAM)', 'В процесора (CPU)', 'Хранилището пази файловете и при изключен компютър. В оперативната памет данните са временни.'],
            ['Има място за още снимки, но устройството предупреждава, че отворените приложения използват почти цялата оперативна памет. Кое е почти запълнено?', 'RAM', 'Дисковото пространство', 'Процесорът', 'Съобщението се отнася до временната памет за работещите приложения. Мястото за снимки е в хранилището.']
          ]
        }
      }
    },
    mission: {
      en: ['Prepare a sale sign', 'The shop has a sign saved as Today.txt. Prepare a different version for the sale and keep the original.',
        ['Make a second file and name it Sale.txt.', 'Make a copy', 'Today.txt is intact. You open Sale.txt and type the reduced price.'],
        ['You just erased the shop name by mistake. Bring it back.', 'Undo', 'The shop name is back and the new price is still there.'],
        ['Keep your edits to Sale.txt so you can open it tomorrow.', 'Save', 'The sale sign is ready. Both versions are available.']],
      bg: ['Подготви табела за намаление', 'Магазинът има табела във файл dnes.txt. Подготви нова версия за намалението и запази оригинала.',
        ['Създай втори файл и му дай име promo.txt.', 'Направи копие', 'Оригиналът dnes.txt е запазен. Отваряш promo.txt и въвеждаш намалената цена.'],
        ['Току-що изтри името на магазина по грешка. Върни го.', 'Отмени', 'Името е отново на мястото си, а новата цена е запазена в текста.'],
        ['Запиши промените в promo.txt, за да го отвориш утре.', 'Запази', 'Табелата за намалението е готова. Имаш и двете версии.']]
    }
  },
  {
    id: 'everyday', icon: 'folder', en: 'Everyday online skills', bg: 'Първи стъпки онлайн',
    lessons: {
      'browser-tabs': {
        en: {
          title: 'Find your way around a browser',
          concept: 'The internet connects devices. A browser is an app that opens pages on the web. A website is a collection of pages, each with a web address called a URL. In most browsers, you can enter a full address in the address bar to go there or type a few words to search for pages.',
          example: 'Imagine the shop’s website has a page for prices and one for opening hours. A tab holds a page inside your browser. Open the hours in a second tab to keep the price list available. On a phone, the tabs button shows your open tabs.',
          task: 'You know the web address of the shop’s price list. You want to read it and then look up another shop without losing the first page. Plan the steps.',
          solution: 'Enter the address in the address bar and choose Go or press Enter. Open a new tab, type the second shop’s name and town, then search. Switch between the two tabs to compare.',
          quiz: [
            ['You know the exact URL of a page. How can you open it directly?', 'Enter the URL in the browser’s address bar', 'Search for the name of the town', 'Choose the browser’s list of recent downloads', 'The URL is the address of the page you want to open.'],
            ['The price list is open. How can you keep it open while looking at the shop’s hours?', 'Open the hours in another tab', 'Close the price list first', 'Replace the price list in the same tab', 'A second tab keeps the first page available so you can switch back to it.']
          ]
        },
        bg: {
          title: 'Как се работи с браузър?',
          concept: 'Интернет свързва устройства. Браузърът е приложение, с което отваряш уеб страници. Сайтът е съвкупност от страници, всяка със свой уеб адрес, наричан още URL. В повечето браузъри можеш да въведеш точния адрес в адресната лента или да напишеш няколко думи, за да потърсиш страници.',
          example: 'Представи си, че сайтът на магазина има страница с цени и друга с работно време. В браузъра всяка страница може да стои в отделен раздел. Отвори работното време във втори раздел, за да остане отворена и ценовата листа. На телефона бутонът за разделите показва отворените страници.',
          task: 'Знаеш уеб адреса на ценовата листа. Искаш да я прочетеш и да потърсиш друг магазин, без да затваряш първата страница. В какъв ред ще действаш?',
          solution: 'Въведи адреса в адресната лента и натисни „Към“ или Enter. Отвори нов раздел и потърси другия магазин по име и град. Превключвай между двата раздела, за да сравниш цените.',
          quiz: [
            ['Знаеш точния URL на страницата. Как да я отвориш направо?', 'Въвеждам URL в адресната лента на браузъра', 'Търся по името на града', 'Отварям списъка с последните изтегляния', 'URL е адресът на страницата, която искаш да отвориш.'],
            ['Как да погледнеш работното време, като оставиш ценовата листа отворена?', 'Отварям работното време в друг раздел', 'Първо затварям ценовата листа', 'Отварям работното време на мястото на ценовата листа в същия раздел', 'Вторият раздел позволява първата страница да остане отворена. Можеш да се върнеш към нея по всяко време.']
          ]
        }
      },
      'search-sources': {
        en: {
          title: 'Check a search result',
          concept: 'A search engine finds pages that match the words you enter. Include a name, place or date to narrow the results. Each result usually shows a title, an address and a short preview. Open the page and check who published it, when it was updated and which location it covers.',
          example: 'The first result is a two-year-old review saying a shop closes at six. The shop’s own notice for this Saturday says the same branch closes at four. The dated notice from the shop is better evidence for this Saturday.',
          task: 'A customer asks if the Riverside branch opens on a holiday. A preview says “Open daily”. What would you look for before giving them a time?',
          solution: 'Search for the shop’s name, Riverside and the holiday date. Look for an announcement from that branch about that day. If the results disagree and you cannot settle it, say the hours are uncertain.',
          quiz: [
            ['Which search is most specific for a shop called Blue Pen in Riverside on 1 May?', 'Blue Pen Riverside 1 May hours', 'Shop open today', 'Blue Pen products', 'The name, branch, date and topic narrow the search to the question you need to answer.'],
            ['Which source best answers a question about this Saturday at Riverside?', 'The shop’s notice for Riverside dated this Saturday', 'A review of Riverside from two years ago', 'Today’s opening hours for a different branch', 'The shop’s notice covers the correct branch and date. The other results each miss one of those details.']
          ]
        },
        bg: {
          title: 'Провери резултат от търсене',
          concept: 'Търсачката намира страници по думите, които въвеждаш. Добави име, място или дата, за да получиш по-точни резултати. Обикновено виждаш заглавие, адрес и кратък откъс. Отвори страницата и провери кой я е публикувал, кога е обновена и за кой обект се отнася.',
          example: 'Първият резултат е отзив отпреди две години. Според него магазинът затваря в 18 ч. В съобщение на магазина за тази събота пише, че същият обект затваря в 16 ч. За тази събота по-надеждният източник е съобщението с конкретната дата.',
          task: 'Клиент пита дали обектът в квартал „Изток“ работи на празника. В откъса пише „Отворено всеки ден“. Какво ще провериш, преди да посочиш час?',
          solution: 'Потърси името на магазина, квартал „Изток“ и датата на празника. Провери дали самият обект е обявил работно време за деня. Ако сведенията си противоречат и не можеш да ги потвърдиш, кажи, че часовете са несигурни.',
          quiz: [
            ['Как най-точно ще потърсиш работното време на „Син молив“ в квартал „Изток“ за 1 май?', 'Син молив Изток 1 май работно време', 'Отворен магазин днес', 'Син молив стоки', 'Името, мястото, датата и темата насочват търсенето към конкретния въпрос.'],
            ['Кой източник е най-подходящ за тази събота в „Изток“?', 'Съобщение на магазина за тази събота в „Изток“', 'Отзив за обекта в „Изток“ отпреди две години', 'Днешното работно време на друг обект', 'Съобщението се отнася за точния обект и ден. При останалите резултати едно от двете не съвпада.']
          ]
        }
      },
      downloads: {
        en: {
          title: 'Download and upload a file',
          concept: 'Downloading brings a file from a website to your device. Your browser may ask where to save it or put it in a Downloads folder. Uploading sends a file from your device to an online service. Opening a preview in a browser does not guarantee you have a saved copy you can find later.',
          example: 'A supplier offers a catalogue named Paper.pdf. A PDF is a document that keeps its page layout. Choose Download and check the browser’s downloads list for the saved file. To send your own photo to the shop’s website, choose Upload, select the photo and check the filename before confirming.',
          task: 'A colleague says the price list was downloaded, but the browser tab is now closed. Where would you look for the file?',
          solution: 'Check the browser’s downloads list for the filename and location. Then open the Downloads folder in the file manager, or the folder chosen when saving.',
          quiz: [
            ['The shop’s website needs a photo that is on your phone. Which action sends it there?', 'Upload the photo', 'Download the website’s catalogue', 'Move the photo to the phone’s Downloads folder', 'Uploading transfers the file from the phone to the website. Moving it between local folders leaves it on the phone.'],
            ['You need to read a catalogue on a journey without internet access. What gives you the best evidence it is available?', 'The download finished and you can open the saved file from your device', 'You saw the first page on the website', 'You copied the website address', 'Opening the saved document confirms you have a usable copy on the device.']
          ]
        },
        bg: {
          title: 'Изтегляне и качване на файл',
          concept: 'При изтегляне файлът идва от сайт на твоето устройство. Браузърът може да попита къде да го запази или да го постави в папка „Изтегляния“. При качване изпращаш файл от устройството към онлайн услуга. Ако само разгледаш документ в браузъра, няма гаранция, че после ще намериш запазено копие.',
          example: 'Доставчик предлага каталог с име Paper.pdf. PDF е вид документ, който запазва подредбата на страниците. Избери „Изтегли“ и провери списъка с изтегляния на браузъра. За да изпратиш своя снимка към сайта на магазина, избери „Качи“, посочи снимката и провери името ѝ преди потвърждение.',
          task: 'Колега е изтеглил ценовата листа, но разделът в браузъра вече е затворен. Къде ще потърсиш файла?',
          solution: 'Провери името и местоположението в списъка с изтегляния на браузъра. После отвори във файловия мениджър папка „Изтегляния“ или папката, избрана при записването.',
          quiz: [
            ['Снимката е на телефона ти и трябва да стигне до сайта на магазина. Как ще я изпратиш?', 'Ще кача снимката', 'Ще изтегля каталога от сайта', 'Ще преместя снимката в папка „Изтегляния“ на телефона', 'При качване файлът преминава от телефона към сайта. При местене между папки остава на телефона.'],
            ['Искаш да четеш каталог по време на път без интернет. Как най-добре да провериш дали ще е достъпен?', 'Изтеглянето е приключило и мога да отворя запазения файл от устройството', 'Видях първата страница на сайта', 'Копирах адреса на сайта', 'Когато отвориш запазения документ, проверяваш дали имаш работещо копие на устройството.']
          ]
        }
      },
      'email-sharing': {
        en: {
          title: 'Share the right document',
          concept: 'Email is a way to send messages over the internet. The To box holds the recipient’s address and the subject tells them what the message is about. An attachment sends a copy of a file. A shared link points to an online document, where permissions decide who can view or edit it.',
          example: 'A customer needs today’s fixed quote. Attach a copy of Quote.pdf. A colleague needs the latest stock list every morning. Share a link to the live list with viewing permission. Changes you make to the list will appear when the colleague opens that link.',
          task: 'Plan an email to a colleague who only needs to read a changing schedule. What will you put in the message? No account or real address is needed.',
          solution: 'Check the colleague’s address in To. Use a clear subject such as “Shop schedule”. Include a link with view access for that colleague and check that it opens the right schedule.',
          quiz: [
            ['Which option gives a colleague the updated price list through the same message each week?', 'A link to the online list with permission to view it', 'An attached copy of last week’s list', 'A subject line containing the filename', 'The link opens the current online document. A previously attached copy stays as it was when sent.'],
            ['A colleague should read the schedule while only you make changes. Which permission fits?', 'View', 'Edit', 'No access', 'View allows reading. Edit also permits changes, and no access prevents reading.']
          ]
        },
        bg: {
          title: 'Сподели правилния документ',
          concept: 'С електронна поща изпращаш съобщения през интернет. В полето „До“ въвеждаш адреса на получателя, а в „Тема“ описваш за какво пишеш. Когато прикачиш файл, изпращаш копие. Споделената връзка води към онлайн документ. Правата за достъп определят кой може да го чете или редактира.',
          example: 'Клиент иска днешната оферта с точно определени цени. Прикачи копие на Oferta.pdf. Колега трябва всяка сутрин да вижда текущите наличности. Сподели с него връзка към онлайн списъка с право на преглед. Когато отвори връзката, ще види последните промени.',
          task: 'Подготви наум писмо до колега, който само ще преглежда често променян график. Какво ще включиш? Не ти трябват профил или истински адрес.',
          solution: 'Провери адреса на колегата в полето „До“. Напиши ясна тема, например „График на магазина“. Добави връзка с право на преглед за този колега и провери дали води към правилния график.',
          quiz: [
            ['Как колега ще вижда актуалната ценова листа всяка седмица от едно и също писмо?', 'Чрез връзка към онлайн листата с право на преглед', 'Чрез прикачено копие от миналата седмица', 'Чрез името на файла в полето „Тема“', 'Връзката отваря текущия онлайн документ. Прикаченият файл остава такъв, какъвто е бил при изпращането.'],
            ['Колегата трябва да чете графика, а само ти да го променяш. Какво право да му дадеш?', 'Преглед', 'Редактиране', 'Без достъп', 'Прегледът позволява четене. Редактирането позволява и промени, а без достъп колегата няма да може да чете.']
          ]
        }
      },
      'accounts-backups': {
        en: {
          title: 'Accounts, sync and backups',
          concept: 'An account is your identity in a service. Signing in lets the service recognise you and show your files. Sync keeps changes in step across devices, including some deletions. A backup is a separate saved copy from which you can recover earlier work. Restoring means bringing that work back.',
          example: 'The shop’s laptop and phone show the same synced folder. If you delete a photo on the laptop, the deletion can reach the phone. A separate backup from yesterday may still contain the photo as it looked yesterday.',
          task: 'The shop changed a price list at noon. Its most recent separate backup was at 09:00. If you restore that backup, what should you check before using the list?',
          solution: 'Open the restored file and compare the prices with the changes made at noon. The morning backup can only contain work saved by 09:00. Later changes may need to be entered again.',
          quiz: [
            ['Your synced list vanished on both devices after a deletion. Where would you look for a recoverable copy?', 'A separate backup made before the deletion', 'The same synced folder on a third device after it updates', 'The sign-in screen', 'Sync can repeat a deletion on every connected device. An earlier separate copy can preserve the file.'],
            ['You need the prices from 11:00. The list changed at 10:00 and again at 12:00. Which backup contains the desired version?', 'The 11:30 backup', 'The 09:00 backup', 'The 12:30 backup', 'The 11:30 copy includes the 10:00 change and precedes the 12:00 change.']
          ]
        },
        bg: {
          title: 'Профили, синхронизация и резервни копия',
          concept: 'Профилът е начинът, по който една услуга те разпознава. Когато влезеш в него, виждаш своите файлове. Синхронизацията пренася промени между устройства, понякога и изтривания. Резервното копие пази отделно по-ранно състояние на данните. Връщането на данни от него се нарича възстановяване.',
          example: 'Лаптопът и телефонът на магазина показват една и съща синхронизирана папка. Ако изтриеш снимка на лаптопа, тя може да изчезне и от телефона. В отделно резервно копие от вчера може да има вчерашната версия на снимката.',
          task: 'В 12:00 магазинът променя ценова листа. Последното отделно резервно копие е от 09:00. Какво трябва да провериш, ако възстановиш листата от него?',
          solution: 'Отвори възстановения файл и сравни цените с промените от обяд. Сутрешното копие съдържа само записаното до 09:00. Може да се наложи да въведеш отново по-късните промени.',
          quiz: [
            ['След изтриване списъкът изчезва и от двете синхронизирани устройства. Къде ще потърсиш копие за възстановяване?', 'В отделно резервно копие отпреди изтриването', 'В същата синхронизирана папка на трето устройство след обновяване', 'На екрана за вход', 'Синхронизацията може да пренесе изтриването на всички свързани устройства. Отделно по-ранно копие може да е запазило файла.'],
            ['Трябват ти цените от 11:00. Листата е променена в 10:00 и отново в 12:00. Кое резервно копие съдържа търсената версия?', 'Копието от 11:30', 'Копието от 09:00', 'Копието от 12:30', 'Копието от 11:30 включва промяната от 10:00 и е направено преди тази от 12:00.']
          ]
        }
      }
    },
    mission: {
      en: ['Send the new catalogue', 'The supplier has a catalogue online. A customer wants a copy of the current edition by email.',
        ['Keep a local copy of the catalogue from the supplier’s website.', 'Download', 'The new catalogue is in your Downloads folder.'],
        ['Check which customer will receive the message.', 'To', 'The recipient’s address matches the request.'],
        ['Add the saved catalogue as a copy in the email.', 'Attach file', 'The message includes the current catalogue. No real email was sent.']],
      bg: ['Изпрати новия каталог', 'Доставчикът има каталог онлайн. Клиент иска копие от текущото издание по имейл.',
        ['Запази на устройството копие от каталога на сайта на доставчика.', 'Изтегли', 'Новият каталог е в папка „Изтегляния“.'],
        ['Провери кой клиент ще получи писмото.', 'До', 'Адресът на получателя съвпада с този в заявката.'],
        ['Добави копие от запазения каталог към писмото.', 'Прикачи файл', 'Писмото съдържа актуалния каталог. Упражнението не изпраща истински имейл.']]
    }
  }
];
