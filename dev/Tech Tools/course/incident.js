// A simulated canary rollout. Both groups are measured over the same window.
export const incident = {
  en: {
    title: 'Rescue the checkout',
    brief: 'A new recommendation model is handling 5% of checkout requests. Customers report timeouts. You are on call. Use the evidence at each step to restore service.',
    jobs: [
      ['Which signal deserves immediate investigation?', 'Checkout errors after the rollout', 'A shrinking image cache', 'The number of visits alone', 'Customers are seeing errors. The failure count rises after the release while traffic stays steady.'],
      ['Your target is 99.9% successful checkouts in this window. How many failures exceed the allowance?', '15 failures', '10 failures', '25 failures', 'The allowance is 0.1% of 10,000, or 10 failures. There were 25, which is 15 over the allowance.'],
      ['Which comparison gives the strongest lead?', '4% errors on v2 versus about 0.05% on v1', 'v1 has more requests, so it must be the cause', 'The two groups are the same size', 'The new version failed 20 of 500 times. The old version failed 5 of 9,500 times. Compare rates as well as counts.'],
      ['An AI summary blames DNS. What evidence should you use before acting?', 'Compare the slow model traces with the healthy DNS checks', 'Accept the summary and change DNS', 'Use the first alert as proof of the cause', 'The traces show time spent waiting on v2. DNS is healthy. The AI suggestion is a hypothesis to test.'],
      ['The incident lead approves your rollback plan. Which change limits the impact?', 'Route the 5% back to healthy v1 and watch the results', 'Expand v2 to every checkout', 'Mute all checkout alerts for an hour', 'Reverting the small rollout changes one variable and preserves the evidence. Verify it in the next window.'],
      ['What should the team do with the new measurements?', 'Confirm recovery, keep monitoring and document a rollout guardrail', 'Erase the earlier failures from the report', 'Release v2 again without changing it', 'The next window is within target. Record the impact and add a release check for model latency and checkout errors.']
    ],
    evidence: [
      ['Checkout · five samples', 'Failures per 2,000 requests', 'v2 starts at the third sample.'],
      ['Window A · checkout', '10,000 requests · 25 failures', 'Target 99.9% · observed 99.75%'],
      ['Window A · split by version', 'v1    5 / 9,500 failed', 'v2   20 / 500 failed'],
      ['Matched request traces', 'DNS 8 ms · v1 90 ms · v2 2,400 ms', 'Model timeout 2,000 ms · DNS checks passing'],
      ['Release controller', 'v1 95% · v2 5% · rollback approved', 'v1 has capacity for all requests.'],
      ['Window B · after rollback', '10,000 requests · 4 failures · 99.96% success', 'v2 0% · model latency back within baseline']
    ]
  },
  bg: {
    title: 'Възстанови поръчките',
    brief: 'Нов модел за препоръки обслужва 5% от заявките при поръчка. Клиентите съобщават за изтекло време за отговор. Ти си на смяна. Използвай данните, за да възстановиш услугата.',
    jobs: [
      ['Кой сигнал изисква незабавна проверка?', 'Грешките при поръчка след внедряването', 'Намаляването на кеша за снимки', 'Само броят посещения', 'Клиентите получават грешки. След внедряването броят им расте при непроменен трафик.'],
      ['Целта е 99,9% успешни поръчки за този период. С колко грешки е надвишен лимитът?', '15 грешки', '10 грешки', '25 грешки', 'Допустими са 0,1% от 10 000, или 10 грешки. Отчетени са 25, с 15 над лимита.'],
      ['Кое сравнение дава най-добра следа?', '4% грешки при v2 спрямо около 0,05% при v1', 'v1 има повече заявки, значи причината е там', 'Групите са с еднакъв размер', 'При новата версия има 20 грешки от 500 заявки. При старата са 5 от 9500. Сравнявай и дела на грешките.'],
      ['Обобщението от ИИ сочи DNS. Как ще го провериш?', 'Ще сравня забавянето при модела с успешните DNS проверки', 'Ще приема извода и ще променя DNS', 'Ще приема първия сигнал за доказателство', 'Проследените заявки чакат отговор от v2. DNS работи нормално. Предложението на ИИ е хипотеза за проверка.'],
      ['Отговорникът одобрява връщането към старата версия. Как ще ограничиш въздействието?', 'Връщам тези 5% към работещата v1 и следя резултата', 'Насочвам всички поръчки към v2', 'Заглушавам сигналите за поръчки за час', 'Връщането променя един фактор и запазва данните за анализ. Провери резултата в следващия период.'],
      ['Какво следва според новите измервания?', 'Потвърждаваме възстановяването, следим услугата и описваме защитна проверка', 'Изтриваме предишните грешки от отчета', 'Пускаме v2 отново без промени', 'Новите резултати покриват целта. Опиши последствията и добави проверка за времето за отговор на модела и грешките при поръчка.']
    ],
    evidence: [
      ['Поръчки · пет измервания', 'Грешки на 2000 заявки', 'v2 влиза в действие при третото измерване.'],
      ['Период А · поръчки', '10 000 заявки · 25 грешки', 'Цел 99,9% · измерени 99,75%'],
      ['Период А · по версии', 'v1    5 грешки от 9500', 'v2   20 грешки от 500'],
      ['Проследени сходни заявки', 'DNS 8 ms · v1 90 ms · v2 2400 ms', 'Лимит за модела 2000 ms · DNS работи'],
      ['Управление на версиите', 'v1 95% · v2 5% · одобрено връщане', 'v1 има капацитет за всички заявки.'],
      ['Период Б · след връщането', '10 000 заявки · 4 грешки · 99,96% успех', 'v2 0% · времето за отговор отново е в нормата']
    ]
  }
};

export function panel(lang,step) {
  const [name, first, second] = incident[lang].evidence[step];
  const chart = step === 0 || step === 5;
  const samples = step===0 ? [1,1,6,8,9] : [1,0,1,1,1];
  return `<section class="evidence ${step===5?'recovered':''}">
    <h3>${name}</h3>
    ${chart ? `<div class="bars">${samples.map(n=>`<div><span>${n}</span><b style="height:${n*6+2}px"></b></div>`).join('')}</div>` : ''}
    <strong>${first}</strong><p>${second}</p></section>`;
}
