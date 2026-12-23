export default {
  'disaster-recovery.html': {
    en: {
      title: 'Recover a shop after an outage',
      concept: 'A backup is a saved copy. A recovery plan describes how to put that copy back to work. Agree on two limits. The recovery time objective (RTO) is how long the service can be unavailable. The recovery point objective (RPO) is how much recent work you can afford to lose, measured in time.',
      example: 'At 10:00 the shop goes offline. The newest usable backup is from 09:55. Customers can order again at 10:20. The outage lasted 20 minutes, but only 5 minutes of orders may be missing.',
      task: 'Imagine your shop allows 30 minutes offline and 2 minutes of lost orders. Compare each limit separately with the example.',
      solution: 'Restoring in 20 minutes meets the 30-minute target. Losing five minutes of orders exceeds the two-minute limit.',
      quiz: [
        ['Which target did the shop miss?', 'The 2-minute recovery point target', 'The 30-minute recovery time target', 'Both targets', 'Five minutes of orders could be missing. Service returned in 20 minutes, within the 30-minute target.'],
        ['The outage still starts at 10:00. Which backup meets the 2-minute recovery point target?', '09:59', '09:55', '09:30', 'A copy from 09:59 leaves a one-minute gap. The time it takes to restore that copy is a separate measurement.']
      ]
    },
    bg: {
      title: 'Възстанови магазина след срив',
      concept: 'Резервното копие пази данните. Планът за възстановяване описва как да върнеш услугата в действие. Определи две граници. RTO е допустимото време без услуга. RPO показва за колко време назад можеш да си позволиш да загубиш данни.',
      example: 'В 10:00 магазинът спира. Последното годно копие е от 09:55. Клиентите отново могат да поръчват в 10:20. Прекъсването трае 20 минути, но може да липсват поръчки само за 5 минути.',
      task: 'Магазинът може да спре за най-много 30 минути и да загуби до 2 минути поръчки. Сравни всяка граница с примера.',
      solution: 'Престоят е 20 минути при допустими 30. Рискът от загуба на пет минути поръчки надхвърля допустимите две.',
      quiz: [
        ['Коя граница е надвишена?', 'Двете минути допустима загуба на данни', 'Трийсетте минути допустим престой', 'И двете', 'Може да липсват поръчки за пет минути. Услугата е възстановена за 20 минути, в рамките на допустимите 30.'],
        ['При срив в 10:00 кое копие покрива целта за най-много 2 минути загубени данни?', '09:59', '09:55', '09:30', 'Копието от 09:59 оставя разлика от една минута. Времето за възстановяване се измерва отделно.']
      ]
    }
  },
  'well-architected.html': {
    en: {
      title: 'Weigh an architecture decision',
      concept: 'Architecture is how the parts of a system work together. The Well-Architected framework asks you to review six areas. Can the team operate the system, protect it and recover from failures? Is it responsive, affordable and efficient in its use of resources?',
      example: 'A second server in a separate location can keep a shop open during an outage if traffic can switch to it. It also adds cost. A team can test that switch with a practice outage before relying on it.',
      task: 'A shop loses orders every time a server restarts. Explain what benefit a second server could bring and what you would measure to justify paying for it.',
      solution: 'Send test orders while the first server restarts. Compare successful orders and downtime with and without the second server, then weigh that difference against its cost.',
      quiz: [
        ['Which observation gives the best evidence that the extra server improves reliability?', 'A test order succeeds when the first server stops', 'The monthly bill increases', 'Both servers have matching names', 'A successful order tests what customers depend on during a failure.'],
        ['Which trade-off should the team discuss?', 'Less downtime versus higher running costs', 'Lower cost versus fewer backups, automatically', 'More storage versus a shorter web address', 'Keeping another server available has a cost. Compare that with the value of keeping the service online.']
      ]
    },
    bg: {
      title: 'Прецени решение за архитектурата',
      concept: 'Архитектурата описва как частите на една система работят заедно. Моделът Well-Architected разглежда шест области. Може ли екипът да поддържа и защитава системата и да я възстанови при срив? Достатъчно бърза ли е тя, колко струва и използва ли разумно ресурсите?',
      example: 'Втори сървър на друго място може да поеме заявките при срив, ако трафикът се пренасочи към него. Това струва пари. Екипът може да провери пренасочването при пробно прекъсване.',
      task: 'Магазин губи поръчки при всяко рестартиране на сървъра. Как би помогнал втори сървър и какво би измерил, за да прецениш дали си струва?',
      solution: 'Изпрати пробни поръчки по време на рестартиране. Сравни успешните поръчки и времето без услуга със и без втори сървър. Прецени дали разликата оправдава разхода.',
      quiz: [
        ['Кое показва най-убедително, че вторият сървър подобрява надеждността?', 'Пробна поръчка минава успешно при спрян първи сървър', 'Месечният разход се увеличава', 'Двата сървъра имат еднакви имена', 'Успешната поръчка проверява дали клиентите могат да използват услугата при срив.'],
        ['Какво трябва да съпостави екипът?', 'По-краткия престой и по-високите разходи', 'По-ниската цена и автоматичното намаляване на резервните копия', 'Повече място и по-кратък уеб адрес', 'Поддръжката на втори сървър струва пари. Сравни разхода с ползата от непрекъснатата работа.']
      ]
    }
  },
  'google-business/': {
    en: {
      title: 'Find the right business listing',
      concept: 'A Google Account is a private sign-in. A Business Profile is the public listing customers can see in Search and Maps. Look for an existing listing by name and location before adding one. If it belongs to your shop, claim it or request access.',
      example: 'A local bakery moves to a new street. The owner finds a Maps listing at the old address with the bakery’s phone and website. The owner can request access, then update the existing listing.',
      task: 'Imagine there are two bakeries with the same name. Pick two details you can compare before you request access. No sign-in is needed for this exercise.',
      solution: 'Match the phone number and website with the bakery’s own records. A shared name alone could lead you to the other bakery.',
      quiz: [
        ['Which information helps identify the right bakery when names match?', 'Its phone number and website', 'The colour of the map pin', 'The number of photos alone', 'Compare contact details with the business you actually manage.'],
        ['The right listing exists, but another account manages it. What is the next step?', 'Request access to the existing profile', 'Create another profile for the same bakery', 'Rename your private account after the bakery', 'A request goes to the existing manager. A second listing would split the information customers find.']
      ]
    },
    bg: {
      title: 'Намери правилния бизнес профил',
      concept: 'С личния си профил в Google влизаш в системата. Бизнес профилът е публичната информация, която клиентите виждат в Търсене и Карти. Преди да създадеш нов профил, потърси обекта по име и място. Ако вече го има, заяви собственост или поискай достъп.',
      example: 'Пекарна се мести на нова улица. Собственикът намира в Карти стария адрес с телефона и сайта на пекарната. Може да поиска достъп и след това да обнови адреса.',
      task: 'Представи си две пекарни с еднакво име. Избери две неща, които можеш да сравниш, преди да поискаш достъп. За упражнението не е нужно да влизаш в профил.',
      solution: 'Сравни телефона и сайта с данните на пекарната. Само по името може да объркаш двата обекта.',
      quiz: [
        ['Кои данни помагат да разпознаеш пекарната, когато имената съвпадат?', 'Телефонът и сайтът', 'Цветът на маркера на картата', 'Само броят на снимките', 'Сравни данните за контакт с тези на обекта, който управляваш.'],
        ['Профилът е правилният, но друг човек го управлява. Как постъпваш?', 'Искам достъп до съществуващия профил', 'Създавам втори профил за същата пекарна', 'Преименувам личния си профил на пекарната', 'Искането стига до сегашния администратор. При два профила клиентите могат да попаднат на различна информация.']
      ]
    }
  },
  'my-business-payments/': {
    en: {
      title: 'Read an order status',
      concept: 'A checkout page can close while the shop is still waiting for a result. In this practice shop, every order has an ID. “Processing” means the result is pending. “Confirmed” means the shop recorded success. The access period tells you when a plan is active.',
      example: 'In the sample dashboard, order 42 still says “Processing”. Use Check status on order 42. A new checkout would create a different order and tell you nothing about the first one.',
      task: 'Use only the fictional dashboard in this example. If the order changes to “Confirmed”, which date would tell you how long you can use the plan?',
      solution: 'Look at the access end date on order 42. The checkout start time cannot tell you when the plan will expire.',
      quiz: [
        ['The tab closed mid-checkout. Where do you look for the result of order 42?', 'The status of order 42 in the order history', 'The button to start order 43', 'The product description', 'The order ID connects a request with its result, even if a browser tab closes.'],
        ['Which details establish both the outcome and the duration in this example?', 'Confirmed status and the access end date', 'A processing label and the product name', 'An open checkout page and a price', 'Confirmation records the outcome. The end date shows how long access lasts.']
      ]
    },
    bg: {
      title: 'Разчети статуса на поръчка',
      concept: 'Страницата за плащане може да се затвори, преди магазинът да получи резултат. В учебния магазин всяка поръчка има номер. „Обработва се“ означава, че се чака резултат. „Потвърдено“ означава, че магазинът е отчел успех. Периодът на достъп показва кога планът е активен.',
      example: 'В примерния панел поръчка 42 още се обработва. Избери „Провери статуса“ срещу нея. Нова поръчка ще има друг номер и няма да ти покаже резултата от първата.',
      task: 'Работи само с измисления пример. Ако статусът се промени на „Потвърдено“, коя дата ще ти покаже докога важи планът?',
      solution: 'Провери крайната дата на достъпа за поръчка 42. Часът на започване на плащането не показва кога изтича планът.',
      quiz: [
        ['Разделът се затваря по време на плащане. Къде ще намериш резултата за поръчка 42?', 'В историята при статуса на поръчка 42', 'На бутона за нова поръчка 43', 'В описанието на продукта', 'Номерът свързва поръчката с нейния резултат дори при затворен раздел.'],
        ['Кои данни показват едновременно резултата и срока в примера?', 'Статус „Потвърдено“ и крайна дата на достъпа', 'Статус „Обработва се“ и име на продукта', 'Отворена страница за плащане и цена', 'Потвърждението показва резултата. Крайната дата показва докога важи достъпът.']
      ]
    }
  }
};
