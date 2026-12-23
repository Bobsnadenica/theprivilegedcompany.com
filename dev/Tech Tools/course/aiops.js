export default [
  {
    id: 'signals', icon: 'signal', en: 'Measure service reliability', bg: 'Надеждност на услугите',
    lessons: {
      telemetry: {
        en: {
          title: 'Follow a failed checkout',
          concept: 'Telemetry is evidence software sends about its work. A metric is a number measured over time. A log records an event. A trace follows a request across services. Each timed part of the trace is called a span. A trace ID can link the request to its log entries.',
          example: 'At noon the shop records 12 failed checkouts in a minute. Trace T7 shows that a request spent 1.8 seconds asking the stock service about a product. A log with the same ID says the wait exceeded the time limit.',
          task: 'You have a graph of failed orders, trace T7 and a log about a timeout. Which evidence shows the scale, the slow step and the recorded event?',
          solution: 'Read the graph to count failures. Open the trace to compare the duration of each step. Match the log by trace ID to read the event. One example cannot tell you whether all 12 failures had the same cause.',
          quiz: [
            ['How would you check whether failures grew from 12 to 40 per minute?', 'Compare the failure metric over time', 'Read the longest span in T7', 'Count the services listed in T7', 'A rate describes many requests. A trace describes the path taken by one request.'],
            ['Two services recorded timeouts at noon. Which detail best links a log entry to the specific checkout you are tracing?', 'The same trace ID', 'The same minute', 'A similar error message', 'Events can share a time or message. The trace ID connects events belonging to this particular request.']
          ]
        },
        bg: {
          title: 'Проследи неуспешна поръчка',
          concept: 'Телеметрията е информацията, която програмите изпращат за работата си. Метриката е числова величина, измервана във времето. В дневника се записват събития. Трасето показва пътя на една заявка през различни услуги. Всеки измерен участък се нарича span. Идентификаторът на трасето свързва заявката със записите в дневника.',
          example: 'По обяд магазинът отчита 12 неуспешни поръчки за минута. Трасе T7 показва, че проверката на наличността е отнела 1,8 секунди. Запис със същия идентификатор съобщава, че времето за изчакване е изтекло.',
          task: 'Имаш графика на неуспешните поръчки, трасе T7 и запис за изтекло време. Къде ще видиш мащаба на проблема, бавната стъпка и описанието на събитието?',
          solution: 'На графиката виждаш броя на грешките. В трасето сравняваш колко трае всяка стъпка. По идентификатора намираш събитието в дневника. Един пример не доказва, че и 12-те поръчки са се провалили по една и съща причина.',
          quiz: [
            ['Как ще провериш дали неуспешните поръчки са се увеличили от 12 на 40 в минута?', 'Сравнявам метриката за грешките във времето', 'Преглеждам най-дългия участък в T7', 'Броя услугите в T7', 'Броят грешки за минута обобщава много заявки. Трасето показва пътя на една заявка.'],
            ['Две услуги отчитат изтекло време по обяд. Как най-надеждно ще свържеш запис с конкретната заявка?', 'По същия идентификатор на трасето', 'По същата минута', 'По подобно съобщение за грешка', 'Времето и съобщенията може да съвпадат за много събития. Идентификаторът свързва записите за конкретната заявка.']
          ]
        }
      },
      'sli-slo': {
        en: {
          title: 'Define a promise you can measure',
          concept: 'A service level indicator (SLI) measures an outcome customers care about. For checkout success, divide confirmed attempts by all eligible attempts and multiply by 100. A service level objective (SLO) sets a target for that indicator over a specific period. Decide which attempts count before you look at results.',
          example: 'The shop counts valid checkout requests, including timeouts, and excludes staff tests. The target is at least 99.9% confirmed over 30 days. With 9,988 confirmations from 10,000 eligible attempts, the measured rate is 99.88%.',
          task: 'For another 30-day period, 19,980 of 20,000 eligible attempts succeeded. There were 100 extra staff tests. Check whether the shop met its objective.',
          solution: 'Exclude the staff tests as agreed. Divide 19,980 by 20,000 and multiply by 100. The result is 99.9%, exactly on target.',
          quiz: [
            ['Which statement is an objective for customer checkout success?', 'At least 99.9% of eligible attempts confirmed over 30 days', '9,988 confirmed requests in the last report', 'A chart of server memory use', 'An objective names the outcome, target and period. A count alone does not establish a success rate.'],
            ['The checkout accepted a valid request but never replied. Where does it count under this policy?', 'In eligible attempts only', 'In both attempts and confirmations', 'Outside both counts', 'A timeout is an eligible failure. Removing it would hide a problem the customer experienced.']
          ]
        },
        bg: {
          title: 'Постави измерима цел',
          concept: 'Показателят за ниво на услугата (SLI) измерва резултат, важен за клиента. За да получиш процента успешни поръчки, раздели потвърдените опити на всички отчетени опити и умножи по 100. Целта за ниво на услугата (SLO) задава желана стойност за определен период. Уточни предварително кои опити участват.',
          example: 'Магазинът брои валидните заявки, включително тези без отговор в срок. Изключва тестовете на екипа. Целта е поне 99,9% потвърдени заявки за 30 дни. При 9988 потвърждения от 10 000 опита резултатът е 99,88%.',
          task: 'За други 30 дни успешните опити са 19 980 от 20 000. Отделно екипът е направил 100 теста. Постигната ли е целта?',
          solution: 'Изключи тестовете според предварителното правило. Раздели 19 980 на 20 000 и умножи по 100. Резултатът е 99,9%, точно колкото е целта.',
          quiz: [
            ['Кое е цел за успешно завършване на поръчки?', 'Поне 99,9% потвърдени заявки от отчетените за 30 дни', '9988 потвърдени заявки в последния отчет', 'Графика на използваната памет', 'Целта посочва резултат, желана стойност и период. Само броят потвърждения не дава процент.'],
            ['Магазинът приема валидна заявка, но не отговаря в срок. Къде я броим според правилото?', 'Само в общия брой опити', 'И в опитите, и в потвържденията', 'Никъде', 'Заявката е неуспешен опит. Ако я пропуснем, ще скрием проблем, който клиентът е изпитал.']
          ]
        }
      },
      'error-budget': {
        en: {
          title: 'Calculate the error budget',
          concept: 'An error budget is the amount of failure a service can have while still meeting its objective. For a success target of 99.9%, the allowed failure rate is 0.1%. Divide the observed failure rate by the allowed rate to get the burn rate, a measure of how quickly errors consume that allowance.',
          example: 'With exactly 10,000 eligible requests in a period, the budget is 10 failures. Seven failures use 70% of it. In a separate short window, 5 failures in 1,000 requests give a 0.5% error rate. That burns the allowance at 5 times the target rate.',
          task: 'A trial includes 20,000 requests and 15 failures. With the same target, how many failures remain in the budget? Would a brief burst at 5 times the target mean the entire period already failed?',
          solution: 'The allowance is 20 and 15 have been used, leaving 5. A high short-term rate warns about risk. Check the longer period before deciding whether the objective was missed.',
          quiz: [
            ['With 10 failures allowed and 7 recorded, what fraction of the budget remains?', '30%', '70%', '0.1%', 'Three of the ten allowed failures remain. The 0.1% figure is the allowed failure rate across requests.'],
            ['The error rate is 0.4% in the last hour against an allowance of 0.1%. What is the hourly burn rate relative to the target?', '4 times', '0.4 times', '40 times', 'Divide 0.4% by 0.1%. The result compares rates and does not tell you how many requests were made.']
          ]
        },
        bg: {
          title: 'Изчисли бюджета за грешки',
          concept: 'Бюджетът за грешки показва колко неуспешни опита допуска целта за услугата. При цел 99,9% успех допустимият дял на грешките е 0,1%. Раздели наблюдавания дял на грешките на допустимия, за да получиш относителната скорост на изчерпване на бюджета (burn rate).',
          example: 'При точно 10 000 заявки за периода бюджетът е 10 грешки. Седем грешки изчерпват 70% от него. В отделен кратък период има 5 грешки от 1000 заявки, или 0,5%. Това е пет пъти над допустимия дял.',
          task: 'В пробна серия има 20 000 заявки и 15 грешки. При същата цел колко грешки остават в бюджета? Ако за кратко делът е пет пъти над допустимия, означава ли това, че целта за целия период вече е пропусната?',
          solution: 'Разполагаш с 20 грешки, а са отчетени 15. Остават 5. Рязкото покачване за кратко предупреждава за риск. Провери резултата за целия период, преди да правиш извод.',
          quiz: [
            ['При 10 допустими и 7 отчетени грешки каква част от бюджета остава?', '30%', '70%', '0,1%', 'Остават три от десет допустими грешки. Стойността 0,1% е допустимият дял на грешките от всички заявки.'],
            ['През последния час грешките са 0,4% при допустими 0,1%. Колко пъти по-бързо се изчерпва бюджетът спрямо целта?', '4 пъти', '0,4 пъти', '40 пъти', 'Раздели 0,4% на 0,1%. Резултатът сравнява два дяла и не показва общия брой заявки.']
          ]
        }
      },
      latency: {
        en: {
          title: 'Find the slowest customers',
          concept: 'Latency is the time a request takes. A percentile shows how long a fraction of requests took at most. In our exercise, sort 100 times from quickest to slowest. The 50th value is p50, the 95th is p95 and the 99th is p99. This lets you inspect the slower end of the distribution.',
          example: 'Of 100 orders, 96 finish in 120 milliseconds (ms) and 4 need 2,000 ms. The 95th request still takes 120 ms. The 99th takes 2,000 ms. A fast p95 can hide a painful delay for a smaller group.',
          task: 'In a new batch, 90 requests take 100 ms, 8 take 400 ms and 2 take 3,000 ms. Find p95 and p99 using the sorted positions.',
          solution: 'Positions 91 through 98 take 400 ms, so p95 is 400 ms. The final two take 3,000 ms, so p99 is 3,000 ms. Check the traces of those last two requests.',
          quiz: [
            ['In the first batch, which measurement picks up the four slow orders?', 'p99', 'p95', 'p50', 'The four slow orders occupy positions 97 through 100. Only p99 reaches them among these choices.'],
            ['Two shops have the same p50. What can you conclude about their p99?', 'It could be different for each shop', 'Their p99 must match', 'Both shops have the same maximum wait', 'The middle of the distribution cannot tell us how far the slowest requests extend.']
          ]
        },
        bg: {
          title: 'Открий най-бавните заявки',
          concept: 'Времето от изпращането на заявката до получаването на отговор се нарича латентност. Персентилът показва за колко време най-много приключва даден дял от заявките. В упражнението подреди 100 времена от най-краткото към най-дългото. Стойността на 50-о място е p50, на 95-о е p95, а на 99-о е p99.',
          example: 'От 100 поръчки 96 приключват за 120 милисекунди (ms), а 4 за 2000 ms. На 95-о място времето още е 120 ms. На 99-о вече е 2000 ms. Добрият резултат при p95 може да скрие дълго чакане за малка група клиенти.',
          task: 'В нова серия 90 заявки отнемат 100 ms, 8 отнемат 400 ms, а 2 отнемат 3000 ms. Намери p95 и p99 по местата им в подредения списък.',
          solution: 'От 91-во до 98-о място стойността е 400 ms. Следователно p95 е 400 ms. Последните две заявки отнемат 3000 ms и p99 е 3000 ms. Прегледай трасетата им.',
          quiz: [
            ['Коя стойност улавя четирите бавни поръчки в първата серия?', 'p99', 'p95', 'p50', 'Бавните поръчки са на места от 97 до 100. От тези три показателя само p99 достига до тях.'],
            ['Два магазина имат еднакъв p50. Какво следва за p99?', 'Може да е различен за двата магазина', 'Задължително е еднакъв', 'И двата имат еднакво максимално време за чакане', 'Средата на подредения списък не показва колко време отнемат най-бавните заявки.']
          ]
        }
      },
      baselines: {
        en: {
          title: 'Build a fair comparison',
          concept: 'A baseline describes typical behaviour under comparable conditions. Seasonality is a pattern that repeats, such as a Friday rush. Compare the same service, time, unit and type of traffic. Mark known outages separately so the system can learn what healthy operation looks like.',
          example: 'The shop usually sees 30 to 50 visits per minute on weekday mornings and 200 to 260 on Friday evenings. At 19:00 on Friday, 230 visits fit the evening pattern. A fixed alarm at 100 would interrupt the team every week.',
          task: 'An upcoming campaign will double Friday traffic. Decide what to record so the team can compare future campaign evenings fairly.',
          solution: 'Label the campaign dates and hours, record visits per minute, and measure successful orders and latency. Compare future campaigns with healthy campaigns and keep ordinary Fridays as a separate reference.',
          quiz: [
            ['Which history best describes a normal Friday at 19:00?', 'Healthy Friday evenings at the same hour', 'All weekday mornings together', 'Only the last outage at 19:00', 'Matching the hour and day accounts for a weekly rush. A known outage is a poor example of healthy traffic.'],
            ['Friday traffic is normal, but half of checkouts fail. What did the traffic comparison establish?', 'Visitor volume looks typical while checkout still needs investigation', 'The checkout failure report must be wrong', 'Normal traffic guarantees healthy orders', 'A baseline describes one measurement. Other signals can reveal a problem even when visitor counts look normal.']
          ]
        },
        bg: {
          title: 'Сравнявай сходни периоди',
          concept: 'Базовата линия описва обичайното поведение при сходни условия. Сезонност означава повтарящ се модел, например наплив в петък вечер. Сравнявай една и съща услуга, час, мерна единица и вид трафик. Отбелязвай отделно известните сривове, за да може системата да разпознае нормалната работа.',
          example: 'В делнични сутрини магазинът обикновено има от 30 до 50 посещения в минута, а в петък вечер от 200 до 260. В петък в 19:00 стойност 230 е обичайна. Фиксиран праг от 100 би тревожил екипа всяка седмица.',
          task: 'Предстои кампания, която ще удвои трафика в петък. Какво ще запишеш, за да сравниш следващите кампании при сходни условия?',
          solution: 'Отбележи датите и часовете на кампанията. Запиши посещенията в минута, успешните поръчки и времето за отговор. Сравнявай с други кампании без проблеми и пази обикновените петъци отделно.',
          quiz: [
            ['Кои данни най-добре описват обичаен петък в 19:00?', 'Други петъчни вечери без проблеми в същия час', 'Всички делнични сутрини заедно', 'Само последния срив в 19:00', 'Съвпадението по час и ден отчита седмичния наплив. Сривът е лош пример за нормален трафик.'],
            ['Трафикът в петък е обичаен, но половината поръчки се провалят. Какво показа сравнението?', 'Броят посетители е типичен, а поръчките изискват проверка', 'Отчетът за неуспешните поръчки със сигурност е грешен', 'Обичайният трафик гарантира успешни поръчки', 'Базовата линия описва едно измерване. Други показатели могат да разкрият проблем дори при обичаен брой посетители.']
          ]
        }
      },
      'alert-quality': {
        en: {
          title: 'Count false alarms and missed incidents',
          concept: 'In this exercise each time window has at most one incident and one alert. A false positive is an alert without an incident. A false negative is a missed incident. Precision is the share of alerts that correctly identified incidents. Recall is the share of real incidents the system detected.',
          example: 'A review finds 8 correct alerts, 2 false alarms and 2 missed incidents. Precision is 8 out of 10 alerts, or 80%. Recall is 8 out of 10 incidents, also 80%. Raising the threshold can reduce alarms while missing more incidents.',
          task: 'A stricter rule on the same history gives 6 correct alerts, no false alarms and 4 misses. Calculate precision and recall. Would you adopt it solely because it is quieter?',
          solution: 'Precision is 6 out of 6, or 100%. Recall is 6 out of 10, or 60%. Compare the harm from the four misses with the time saved by removing two false alarms before choosing a rule.',
          quiz: [
            ['Checkout failed for customers and the detector stayed silent. How should the team label this window?', 'False negative', 'False positive', 'Correct alert', 'An incident occurred and was missed. A false positive would have sounded an alarm during healthy operation.'],
            ['Which measurement answers “What fraction of real incidents did we catch?”', 'Recall', 'Precision', 'Total alerts per day', 'Recall uses all real incidents as its denominator, including incidents no alert found.']
          ]
        },
        bg: {
          title: 'Преброй грешните сигнали и пропуските',
          concept: 'В примера за всеки интервал е възможен най-много един инцидент и един сигнал. Сигнал без инцидент е фалшива тревога. Инцидент без сигнал е пропуск. Точността (precision) показва каква част от сигналите са верни. Пълнотата (recall) показва каква част от реалните инциденти сме открили.',
          example: 'При преглед намираш 8 верни сигнала, 2 фалшиви тревоги и 2 пропуска. Точността е 8 от 10 сигнала, или 80%. Пълнотата е 8 от 10 инцидента, също 80%. По-висок праг може да намали тревогите и да увеличи пропуските.',
          task: 'По-строго правило върху същите данни дава 6 верни сигнала, нито една фалшива тревога и 4 пропуска. Изчисли точността и пълнотата. Достатъчно ли е правилото да подава по-малко сигнали?',
          solution: 'Точността е 6 от 6, или 100%. Пълнотата е 6 от 10, или 60%. Сравни вредата от четирите пропуска с времето, което спестяваш от двете фалшиви тревоги.',
          quiz: [
            ['Клиентите не могат да поръчват, а системата мълчи. Как ще отбележиш този интервал?', 'Пропуск', 'Фалшива тревога', 'Верен сигнал', 'Има инцидент, който системата е пропуснала. При фалшива тревога сигналът идва при нормална работа.'],
            ['Кой показател отговаря на въпроса „Каква част от реалните инциденти открихме?“', 'Пълнота', 'Точност', 'Общ брой сигнали на ден', 'При пълнотата делим на всички реални инциденти, включително тези, за които не е имало сигнал.']
          ]
        }
      },
      'incident-response': {
        en: {
          title: 'Coordinate an incident',
          concept: 'An incident disrupts a service. The incident lead coordinates the response, an operator applies an agreed change, and a communicator shares verified updates. Mitigation means reducing the immediate impact. A rollback restores a previous version. Verify recovery with customer outcomes while the investigation continues.',
          example: 'At 12:05, 40 of 200 valid checkouts fail. A lead assigns one operator to roll back a recent, reversible release. Another person records decisions and posts the impact and next update time. The team watches successful orders during recovery.',
          task: 'Write a two-sentence status update for 12:06. The team has started a rollback, the cause is unknown and the next update is due at 12:15.',
          solution: '“At 12:05, 20% of checkout attempts failed in our sample. We are restoring the previous version and investigating the cause, with another update due at 12:15.”',
          quiz: [
            ['Two engineers want to make different changes at once. How can the lead keep results interpretable?', 'Assign one operator to make the agreed change and record its time', 'Let each engineer change a different setting in parallel', 'Wait for a complete explanation before reducing the impact', 'Coordinating changes makes the result easier to interpret and reduces the chance of conflicting actions.'],
            ['Which evidence best confirms that checkout recovered?', 'New orders succeed at the usual rate over a representative interval', 'The rollback command finished', 'The alert was acknowledged', 'A completed operation shows an action ran. Successful orders show whether the service works for customers.']
          ]
        },
        bg: {
          title: 'Координирай реакцията при инцидент',
          concept: 'Инцидентът нарушава работата на услуга. Ръководителят координира екипа, операторът изпълнява договорената промяна, а отговорникът за комуникацията споделя проверени данни. Първата цел е да ограничите последиците. Може да върнете предишна версия и да проследите дали клиентите отново успяват да поръчват.',
          example: 'В 12:05 се провалят 40 от 200 валидни опита. Ръководителят възлага на един оператор да върне предишната версия, след като екипът потвърждава, че промяната е обратима. Друг записва решенията и съобщава какъв е проблемът и кога ще има нова информация.',
          task: 'Подготви съобщение от две изречения за 12:06. Връщането на версията е започнало, причината е неизвестна, а следващата информация се очаква в 12:15.',
          solution: '„В 12:05 в проверената извадка се провалиха 20% от опитите за поръчка. Връщаме предишната версия и проучваме причината, а в 12:15 ще дадем нова информация.“',
          quiz: [
            ['Двама инженери искат едновременно да правят различни промени. Как ръководителят да улесни оценката на резултата?', 'Възлага договорената промяна на един оператор и записва часа', 'Оставя всеки да променя различна настройка едновременно', 'Изчаква пълно обяснение, преди да ограничи последиците', 'Координацията улеснява оценката на ефекта и намалява риска от противоречиви действия.'],
            ['Кое най-добре показва, че поръчките отново работят?', 'В достатъчно дълъг период новите поръчки успяват с обичайния дял', 'Командата за връщане е приключила', 'Някой е потвърдил, че е видял сигнала', 'Приключилата команда показва, че е извършено действие. Успешните поръчки показват дали услугата работи за клиентите.']
          ]
        }
      }
    },
    mission: {
      en: ['Read the shift report', 'Of 10,000 attempts, 9,992 succeeded. The target is 99.9%. Of 100 sorted durations, 96 are 100 ms and the last 4 are 900 ms.',
        ['Report the measured success rate.', '99.92%', 'Divide 9,992 by 10,000 and multiply by 100.'],
        ['Find the remaining error budget for this fixed sample.', '2 failures', 'The target allows 10 failures. Eight have already occurred.'],
        ['Report the time in position 99.', '900 ms', 'The slower group occupies positions 97 through 100.']],
      bg: ['Разчети отчета от смяната', 'От 10 000 опита са успешни 9992. Целта е 99,9%. От 100 подредени времена 96 са по 100 ms, а последните 4 са по 900 ms.',
        ['Отчети измерения процент успех.', '99,92%', 'Раздели 9992 на 10 000 и умножи по 100.'],
        ['Намери оставащия бюджет за грешки в тази извадка.', '2 грешки', 'Целта допуска 10 грешки, а вече има осем.'],
        ['Отчети времето на 99-о място.', '900 ms', 'По-бавната група заема места от 97 до 100.']]
    }
  },
  {
    id: 'aiops', icon: 'bot', en: 'AI for IT operations', bg: 'Изкуствен интелект в ИТ операциите',
    lessons: {
      'aiops-loop': {
        en: {
          title: 'Design an AIOps workflow',
          concept: 'AIOps uses artificial intelligence to help teams run IT services. Start with a decision, such as which incident needs attention first. Collect relevant signals, let a model rank the cases, have a person check the evidence and record what happened. That feedback lets the team measure whether the ranking helps.',
          example: 'A model groups 60 alerts into 4 suspected incidents. In shadow mode it only records suggestions. The on-call team responds as usual. Later, reviewers compare its groups with the incident records and find one missed checkout failure.',
          task: 'A manager wants to enable automated changes because 60 alerts became 4 groups. Propose two checks before giving the model more responsibility.',
          solution: 'Compare the groups with independently reviewed incidents, including the missed failure. Measure how long it takes people to identify real problems with and without suggestions. Keep proposed actions under human review.',
          quiz: [
            ['What should the model do during a shadow trial?', 'Record its ranking while the normal response continues', 'Automatically close all alerts it grouped', 'Replace the on-call team’s current queue', 'Shadow mode gives the team evidence about recommendations without changing the live response.'],
            ['Which result would reveal a weakness hidden by a smaller alert count?', 'A real checkout incident was missing from every group', 'Several alerts appeared under one heading', 'The model generated the list in two seconds', 'A quiet queue can conceal missed incidents. Compare it with independently verified outcomes.']
          ]
        },
        bg: {
          title: 'Организирай работата с AIOps',
          concept: 'AIOps е използване на изкуствен интелект за поддръжка на ИТ услуги. Започни с конкретно решение, например кой инцидент е най-спешен. Събери нужните сигнали, подреди случаите с помощта на модел и помоли човек да провери доказателствата. Запиши резултата, за да оцениш дали подреждането помага.',
          example: 'Модел обединява 60 сигнала в 4 предполагаеми инцидента. В наблюдателен режим той само записва предложения. Дежурните работят както обикновено. По-късно екипът сравнява групите с отчетените инциденти и открива един пропуснат проблем с поръчките.',
          task: 'Ръководител предлага да се включат автоматични промени, защото 60 сигнала са станали 4 групи. Какви две проверки ще предложиш преди това?',
          solution: 'Сравни групите с независимо проверен списък на инцидентите, включително пропуснатия случай. Измери за колко време екипът открива реален проблем със и без предложения. Остави одобрението на действията на човек.',
          quiz: [
            ['Какво прави моделът в наблюдателен режим?', 'Записва предложенията си, докато екипът реагира по обичайния начин', 'Приключва автоматично групираните сигнали', 'Заменя списъка със задачи на дежурните', 'Така екипът може да оцени препоръките, без да променя текущата реакция.'],
            ['Кой резултат разкрива проблем, който по-малкият брой сигнали може да скрие?', 'Реален инцидент с поръчките липсва във всички групи', 'Под едно заглавие се появяват няколко сигнала', 'Моделът съставя списъка за две секунди', 'Малкото сигнали могат да прикрият пропуснати инциденти. Сравнявай с независимо проверени резултати.']
          ]
        }
      },
      'anomaly-detection': {
        en: {
          title: 'Test an anomaly detector',
          concept: 'An anomaly is a reading outside an expected pattern. A model can learn a range for each hour from historical measurements. Wider ranges generally flag fewer readings and can miss smaller problems. Train on earlier data and test on later, unseen periods to see how the detector performs when the future is unknown.',
          example: 'For Tuesday mornings the model expects checkout p95 between 100 and 180 ms. Today it reads 230 ms, 50 ms above the upper limit. A missing measurement is a separate issue. Treating missing data as zero would invent an unusually fast response.',
          task: 'Choose between upper limits of 180 and 250 ms for the 230 ms reading. Which flags it? What extra evidence would help you decide whether an incident occurred?',
          solution: 'Only the 180 ms limit flags the reading. Inspect request volume, failed orders and slow traces. Evaluate both limits over a later period with known incidents and compare false alarms with misses.',
          quiz: [
            ['The detector expects 100 to 180 ms. No latency samples arrive for five minutes. What should the dashboard show?', 'Missing data, with a check on collection', 'A healthy average of zero ms', 'A confirmed checkout outage', 'The missing samples could reflect broken monitoring or no requests. Check collection and traffic before diagnosing the service.'],
            ['Which trial best resembles a detector working on future traffic?', 'Learn from weeks 1–3 and test on week 4 kept aside', 'Fit to all four weeks and score those same weeks', 'Remove every past incident from the test week', 'A later, unseen week tests performance on new observations. Keep known incidents in that evaluation to measure missed detections.']
          ]
        },
        bg: {
          title: 'Изпробвай модел за откриване на отклонения',
          concept: 'Аномалията е отклонение от очакваното поведение. Моделът може да научи обичаен диапазон за всеки час от минали измервания. По-широкият диапазон обикновено води до по-малко сигнали и може да пропусне по-слаби отклонения. Обучи модела с по-стари данни и го провери с по-нови, които не е виждал.',
          example: 'Във вторник сутринта моделът очаква p95 за поръчките между 100 и 180 ms. Днес стойността е 230 ms, с 50 ms над горната граница. Липсващото измерване е отделен случай. Ако го замениш с нула, ще отчетеш несъществуващ бърз отговор.',
          task: 'Сравни горни граници 180 и 250 ms при измерени 230 ms. Коя ще задейства сигнал? Какви още данни ще ти помогнат да разбереш дали има инцидент?',
          solution: 'Само границата от 180 ms задейства сигнал. Провери броя заявки, неуспешните поръчки и бавните трасета. Изпитай двете граници върху по-късен период с известни инциденти и сравни фалшивите тревоги с пропуските.',
          quiz: [
            ['Очакваният диапазон е от 100 до 180 ms. Пет минути не пристигат измервания. Какво да показва таблото?', 'Липсващи данни и нужда от проверка на събирането им', 'Нормална средна стойност от нула ms', 'Потвърден срив на поръчките', 'Възможно е да има проблем със събирането на данни или да няма заявки. Провери и двете, преди да правиш извод.'],
            ['Коя проверка най-добре наподобява работа с бъдещ трафик?', 'Обучение със седмици 1–3 и проверка с отделената седмица 4', 'Обучение и оценяване с едни и същи четири седмици', 'Премахване на всички инциденти от тестовата седмица', 'Новата седмица проверява как моделът работи с невиждани данни. Запази известните инциденти в нея, за да измериш пропуските.']
          ]
        }
      },
      'alert-correlation': {
        en: {
          title: 'Group alerts without losing evidence',
          concept: 'Deduplication combines repeated notices about the same condition. Correlation groups different symptoms that may share a cause. Check the affected service, location and time, then follow dependencies between services. Preserve each original alert and make it possible to separate an unrelated event.',
          example: 'At 12:02 a stock service slows down in zone A. Three copies of the same alert arrive. At 12:03 checkout traces in A show waits on stock. An unrelated image upload fails in zone B at 12:03.',
          task: 'Turn the five notices into a review queue. Identify which ones are duplicates, which symptoms belong together for investigation and which should remain separate.',
          solution: 'Combine the three stock notices while retaining their count and timestamps. Group stock and checkout for investigation because the traces connect them. Keep the upload separate until there is evidence of a shared dependency.',
          quiz: [
            ['What gives the strongest reason to group the stock and checkout symptoms?', 'The checkout traces show a wait on the slow stock service', 'Both titles contain the word “slow”', 'Both arrived during the same hour', 'A dependency observed in a trace gives a concrete link. A shared time or word alone is weak evidence.'],
            ['Why retain the original alerts after grouping?', 'Reviewers can inspect the timeline and split a mistaken group', 'A larger raw count proves more incidents happened', 'Every duplicate needs its own incident lead', 'Grouping is a proposal. Keeping the evidence lets the team correct a bad grouping.']
          ]
        },
        bg: {
          title: 'Групирай сигнали без загуба на данни',
          concept: 'Премахването на дубликати обединява повтарящи се известия за едно състояние. При корелация групираш различни симптоми с възможна обща причина. Провери услугата, мястото и часа, после проследи зависимостите между услугите. Запази оригиналните сигнали, за да можеш да отделиш погрешно включен случай.',
          example: 'В 12:02 услугата за наличности се забавя в зона А. Получаваш три копия на един сигнал. В 12:03 трасетата на поръчките в А показват изчакване на наличностите. В същата минута в зона Б се проваля качване на снимка.',
          task: 'Подреди петте известия за преглед. Кои се дублират, кои симптоми ще провериш заедно и кое известие ще оставиш отделно?',
          solution: 'Обедини трите известия за наличностите и запази броя и времето им. Провери заедно наличностите и поръчките, защото трасетата ги свързват. Остави снимката отделно, докато се появят данни за обща зависимост.',
          quiz: [
            ['Кое е най-силното основание да провериш заедно наличностите и поръчките?', 'Трасетата на поръчките показват изчакване на бавната услуга за наличности', 'И в двете заглавия се среща думата „бавно“', 'И двата сигнала са от един и същи час', 'Зависимостта в трасето показва конкретна връзка. Съвпадение само по време или дума е слабо доказателство.'],
            ['Защо да запазиш първоначалните сигнали след групиране?', 'Можеш да провериш хронологията и да разделиш погрешна група', 'Повече известия доказват повече инциденти', 'Всеки дубликат изисква отделен ръководител', 'Групирането е предположение. Запазените данни позволяват на екипа да поправи грешката.']
          ]
        }
      },
      'root-cause': {
        en: {
          title: 'Test a suspected cause',
          concept: 'Correlation means two observations vary together. To test causation, state an explanation and predict what you would see if it were true. Compare similar groups that differ in the suspected factor. Look for evidence that could disprove your idea and check whether other changes could explain the result.',
          example: 'A model blames a new checkout version because errors started near its release. On similar requests in the same zone, the new version fails 30 times out of 1,000 and the old one fails 3 times out of 1,000. The team still needs to check whether the two groups use the same stock service.',
          task: 'Compute the two rates. If both versions fail equally often only when using stock server S2, which explanation would you test next?',
          solution: 'The first rates are 3% and 0.3%. If failures follow S2 across both versions, investigate S2 and its dependencies. Check whether the new version happened to send more requests to S2.',
          quiz: [
            ['What is the most useful comparison when testing a release as the cause?', 'Similar requests to old and new versions in the same zone and time window', 'New-version failures today versus all visits last month', 'The two version names and their release notes alone', 'Matched groups reduce differences in region, workload and time that could distort the comparison.'],
            ['Both versions fail on S2 and work on S1. How should the team describe the likely cause?', 'The S2 path is a stronger lead that needs further checks', 'The new version is proven to be the only cause', 'The stock service has been ruled out', 'The observed pattern follows the stock path. Something else on that path may still be responsible.']
          ]
        },
        bg: {
          title: 'Провери предполагаемата причина',
          concept: 'Корелация означава, че две наблюдавани величини се променят заедно. За да провериш причинна връзка, предложи обяснение и предвиди какво ще видиш, ако е вярно. Сравни сходни групи, които се различават по предполагаемия фактор. Потърси данни, които могат да опровергаят обяснението ти.',
          example: 'Модел свързва грешките с нова версия, защото започват около внедряването ѝ. При сходни заявки в една зона новата версия дава 30 грешки от 1000, а старата дава 3 от 1000. Екипът още трябва да провери дали двете групи използват една и съща услуга за наличности.',
          task: 'Изчисли двата процента. Ако и двете версии дават еднакво често грешки само при сървър S2 за наличности, какво ще провериш след това?',
          solution: 'Първоначалните резултати са 3% и 0,3%. Ако грешките следват S2 и при двете версии, провери S2 и неговите зависимости. Виж дали новата версия случайно не е изпращала повече заявки към S2.',
          quiz: [
            ['Кое сравнение е най-полезно, когато проверяваш дали внедряването е причина за проблема?', 'Сходни заявки към старата и новата версия в една зона и един период', 'Грешките на новата версия днес спрямо всички посещения миналия месец', 'Само имената на двете версии и бележките за тях', 'Сходните групи намаляват влиянието на разликите в местоположението, натоварването и времето.'],
            ['И двете версии дават грешки със S2 и работят със S1. Как да опишем вероятната причина?', 'Пътят през S2 е по-вероятна следа и изисква още проверки', 'Новата версия е доказана като единствена причина', 'Услугата за наличности е изключена като причина', 'Грешките следват пътя през S2. Възможно е причината да е друг компонент по този път.']
          ]
        }
      },
      'ai-triage': {
        en: {
          title: 'Review an AI incident summary',
          concept: 'Triage means deciding what needs attention first. Give an approved assistant only the permitted, redacted observations. Ask it to separate impact, evidence and hypotheses. Verify each claim against the original timeline.',
          example: 'A summary blames the 14:08 release. The first failed payment was at 14:02. The release might have made things worse, but cannot explain the start.',
          task: 'Rewrite “The database failed at 09:00” when the only evidence is a wave of checkout timeouts at 09:00.',
          solution: 'Checkout timed out at 09:00. The cause is unknown. Compare checkout traces with database response times.',
          quiz: [
            ['What belongs in a triage prompt?', 'Redacted timings and counts', 'A customer access token', 'Full private messages', 'A minimal evidence set reduces exposure and keeps the task focused.'],
            ['An assistant cites a chart that nobody can find. What do you do?', 'Check the underlying measurements', 'Publish the summary unchanged', 'Restart the database', 'Treat a claim as a hypothesis until you can trace it to evidence.']
          ]
        },
        bg: {
          title: 'Провери обобщение от ИИ',
          concept: 'При инцидент първо реши кое е спешно. Подай на одобрен помощник само разрешени данни без лични сведения и тайни. Поискай отделно описание на засегнатите услуги, наблюденията и хипотезите. Свери всяко твърдение с хронологията.',
          example: 'ИИ обвинява версията от 14:08. Първото неуспешно плащане е в 14:02. Версията може да е влошила проблема, но той вече е съществувал.',
          task: 'Поправи „Базата данни спря в 09:00“, ако знаеш само, че в 09:00 много заявки за плащане са изтекли без отговор.',
          solution: 'В 09:00 плащанията не получават отговор навреме. Причината е неизвестна. Сравни проследените заявки с времето за отговор на базата.',
          quiz: [
            ['Какво да подадеш на помощника?', 'Часове и бройки без лични данни', 'Ключ за достъп на клиент', 'Цялата лична кореспонденция', 'Дай само нужните за анализа наблюдения.'],
            ['ИИ цитира графика, която никой не намира. Как постъпваш?', 'Проверявам първичните измервания', 'Публикувам обобщението веднага', 'Рестартирам базата', 'Нужни са проверими данни, за да приемеш твърдението за факт.']
          ]
        }
      },
      'safe-automation': {
        en: {
          title: 'Set limits on automation',
          concept: 'A runbook is a tested procedure with entry conditions, an owner and a way back. Automate observations first. For changes, restrict permissions, scope and retries. Require approval when impact is high.',
          example: 'An approved rule can withdraw one unhealthy replica only when two healthy copies remain. If the error rate rises, it stops, restores the prior state if safe and pages the owner.',
          task: 'There are three copies, one healthy and two failing. Should the rule run? Write the next step.',
          solution: 'No. The healthy minimum would be missed. Alert the owner with the counts and collect diagnostics without changing traffic.',
          quiz: [
            ['Which task is the best first automation?', 'Collect a read-only health snapshot', 'Delete the suspect database', 'Restart every region at once', 'Start with bounded actions that preserve service and evidence.'],
            ['The first automated change increases failures. What next?', 'Stop, apply the recovery plan and alert the owner', 'Retry forever', 'Silence the alert', 'An explicit stop condition limits the damage.']
          ]
        },
        bg: {
          title: 'Ограничи автоматичните действия',
          concept: 'Процедурата за реакция описва кога да започнеш, кой отговаря и как да върнеш предишното състояние. Първо автоматизирай наблюдението. Ограничи правата, обхвата и повторенията. При висок риск изисквай одобрение.',
          example: 'Правило извежда едно повредено копие от работа само ако остават две здрави. При повече грешки спира, връща предишното състояние, ако е безопасно, и уведомява дежурния.',
          task: 'От три копия едно е здраво, а две дават грешки. Да се задейства ли правилото? Какво следва?',
          solution: 'Не. Няма две здрави копия. Уведоми дежурния и събери данни, без да променяш трафика.',
          quiz: [
            ['Коя задача е подходяща за първа автоматизация?', 'Справка за състоянието без промени', 'Изтриване на базата', 'Рестарт на всички региони', 'Започни с ограничено действие, което запазва услугата и данните.'],
            ['След автоматична промяна грешките нарастват. Какво следва?', 'Спиране, план за възстановяване и сигнал до дежурния', 'Безкрайни повторения', 'Спиране на известията', 'Предварително определена граница ограничава щетите.']
          ]
        }
      },
      postmortem: {
        en: {
          title: 'Learn from an outage',
          concept: 'After recovery, document customer impact, the timeline, contributing conditions and what worked. Assign each improvement an owner, a deadline and a way to test it. Focus on the system so people can report mistakes safely.',
          example: 'A retry loop doubled traffic during a slowdown. The checkout team will cap retries by Friday and replay the slowdown in a test environment to verify the cap.',
          task: 'Turn “watch releases more closely” into a measurable follow-up.',
          solution: 'By Friday the release team will test a rule that pauses rollout above 2% checkout failures for five minutes. Replay a known failure in staging.',
          quiz: [
            ['What makes a follow-up verifiable?', 'An owner, date and acceptance test', 'A longer report', 'A list of people to blame', 'A repeatable test can show whether the risk fell.'],
            ['What best confirms service recovery?', 'Successful customer journeys over a representative window', 'The rollback command exited', 'The team closed the chat', 'Measure user outcomes after the intervention.']
          ]
        },
        bg: {
          title: 'Изводи след инцидент',
          concept: 'След възстановяването опиши последиците за клиентите, хронологията, допринеслите фактори и успешните действия. За всяка промяна посочи отговорник, срок и проверка. Анализирай системата, за да могат хората спокойно да съобщават за грешки.',
          example: 'Повторните опити удвояват трафика при забавяне. До петък екипът по плащанията ще ги ограничи и ще повтори сценария в тестова среда.',
          task: 'Превърни „да следим новите версии по-внимателно“ в измерима задача.',
          solution: 'До петък екипът ще провери в тестова среда дали внедряването спира при над 2% неуспешни плащания за пет минути.',
          quiz: [
            ['Как да проверим дали мярката работи?', 'С отговорник, срок и конкретен тест', 'С по-дълъг доклад', 'Със списък на виновните', 'Повторяемият тест показва дали рискът е намалял.'],
            ['Кое показва най-добре, че услугата е възстановена?', 'Успешни покупки през представителен период', 'Командата е приключила', 'Чатът е затворен', 'След промяната измери реалния резултат за потребителя.']
          ]
        }
      }
    },
    mission: {
      en: ['Lead the response', 'Choose the next safe action at each stage.',
        ['The assistant blames a release made after the first error.', 'Correct the timeline', 'Mark the cause as unknown and compare earlier signals.'],
        ['A proposed automatic fix exceeds its approved scope.', 'Escalate to the owner', 'Do not expand permissions during a failure.'],
        ['The service has recovered. How will you prevent a repeat?', 'Assign a regression test', 'Give the test an owner and a due date.']],
      bg: ['Ръководи реакцията', 'Избери безопасно действие за всеки етап.',
        ['ИИ обвинява версия, пусната след първата грешка.', 'Поправи хронологията', 'Отбележи, че причината е неизвестна, и сравни по-ранните сигнали.'],
        ['Автоматичната поправка надхвърля разрешения обхват.', 'Уведоми отговорника', 'Не разширявай правата по време на авария.'],
        ['Услугата е възстановена. Как ще предотвратиш повторение?', 'Възложи тест за регресия', 'Определи отговорник и срок за теста.']]
    }
  }
];
