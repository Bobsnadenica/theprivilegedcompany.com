// Match complete table talk, never a phrase embedded in another person's story.
// The host still validates the sender, phase, available roles and target.
const titles = {
  oracle: 'seer|oracle|провидец|провидецът|пророк',
  aura: 'aura|aura seer|auraseer|аура|провидец на аури|провидецът на аури',
  guard: 'doc|doctor|лекар|лекарят|доктор|док',
  bodyguard: 'bodyguard|body guard|bg|телохранител|телохранителят|бодигард',
  tracker: 'sheriff|шериф|шерифът',
  medium: 'medium|med|медиум|медиумът',
  loud: 'loudmouth|loud|lm|бъбривец|бъбривецът',
  twin: 'villager|villi|селянин|селянинът',
  bell: 'mayor|кмет|кметът',
  briar: 'tough guy|toughguy|tg|корав тип|коравият тип',
  alpha: 'alpha|alpha wolf|alpha ww|alpha werewolf|алфа|алфа вълк|алфа върколак',
  wolfseer: 'wolf seer|wolfseer|ww seer|wws|вълк провидец|вълк-провидец',
  junior: 'junior|junior werewolf|junior wolf|jww|млад върколак|млад вълк',
  wolf: 'werewolf|върколак|върколакът',
  fool: 'fool|jester|шут|шутът',
  headhunter: 'headhunter|head hunter|hh|ловец на глави|ловецът на глави',
  killer: 'serial killer|sk|killer|сериен убиец|серийният убиец|убиец',
  arsonist: 'arsonist|arso|подпалвач|подпалвачът',
};
const teams = {
  pack: 'pack|wolf pack|wolf|ww|evil|bad|вълк|глутница|глутницата|зъл|лош|лоша',
  village: 'village|vill|town|good|innocent|село|селото|добър|добра|невинен|невинна',
  solo: 'solo|самотник|самотникът|соло',
};
const aliases = (entries) =>
  new Map(Object.entries(entries).flatMap(([key, names]) => names.split('|').map((name) => [name, key])));
const roles = aliases(titles);
const sides = aliases(teams);

function claim(phrase) {
  const title = phrase
    .replace(
      /^(?:i am|i'm|im|i claim|claim|claiming|my role is|my role|i got|(?:аз )?съм|моята роля е|ролята ми е|падна ми се|играя като) (?:(?:a|an|the) )?/,
      '',
    )
    .replace(/ (?:here|съм)$/, '');
  // "I'm a wolf" is a role claim. "5 wolf" implicates the team generally.
  return roles.get(title) || (['wolf', 'ww', 'вълк'].includes(title) ? 'wolf' : undefined);
}

function addressed(before, after, target, question) {
  // A name can come first or last in a direct question ("role 4", "4 role").
  const direct = (before && after ? '' : before || after).replace(
    /^(?:please|pls|моля) | (?:please|pls|моля)$/g,
    '',
  );
  if (
    (before === 'who did' && /^(?:check|see|scan)(?: last night)?$/.test(after)) ||
    /^(?:who did (?:you|u) (?:check|see|scan)(?: last night)?|what did you find|checks|results?)$/.test(
      direct,
    ) ||
    /^(?:кого провери|кого видя|какво видя|проверки|резултат)(?: снощи)?$/.test(direct)
  )
    return { kind: 'askCheck', target };
  if (
    /^(?:role|claim|your role|what's your role|what is your role|what are you|what role are you|who are you)$/.test(
      direct,
    ) ||
    /^(?:роля|ролята|каква ти е ролята|каква е ролята ти|каква роля имаш|каква е ролята на|кой си|коя си|какъв си|каква си|какъв|каква)$/.test(
      direct,
    ) ||
    (before === 'can' && after === 'claim') ||
    (["what's", 'what is'].includes(before) && after === "'s role")
  )
    return { kind: 'ask', target };
  if (question) return null;
  if (
    (!after &&
      /^(?:i suspect|i accuse|vote|vote for|sus|подозирам|обвинявам|гласувайте за|гласувам за)$/.test(
        before,
      )) ||
    (!before &&
      /^(?:(?:is )?(?:sus|suspicious|lying)|(?:е )?(?:подозрителен|подозрителна)|лъже)$/.test(after))
  )
    return { kind: 'accuse', target };

  const speaker = before
    .replace(
      /(?:^| )(?:(?:and|и) )?(?:(?:i )?(?:checked|scanned|saw|found)|(?:аз )?(?:проверих|видях|разследвах))(?: that| че)?$/,
      '',
    )
    .trim();
  const role = claim(speaker);
  if (speaker && !role) return null;
  const result = after
    .replace(
      /^(?:and |и )?(?:(?:(?:he|she|they|той|тя) )?(?:is|are|was|е|беше|се оказа)|he's|she's|they're) /,
      '',
    )
    .replace(/^(?:a|an|the|от) /, '');
  const finding = roles.get(result);
  const side = sides.get(result);
  if (!finding && !side) return null;
  return { kind: 'report', target, ...(role && { role }), ...(finding ? { finding } : { side }) };
}

export function parseChat(text, players = []) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const normalized = text.normalize('NFKC').toLowerCase().replaceAll('’', "'");
  const question = normalized.includes('?');
  const line = normalized
    .replace(/[.,!?;:–—]+|\s+-\s+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // A nickname like "Maybe" must not turn a guess into a report. @Maybe is explicit.
  if (/(?:^| )(?:not|never|no|maybe|perhaps|probably|не|може би|мисля|май|вероятно)(?: |$)/.test(line))
    return null;
  const role = claim(line);
  if (role && !question) return { kind: 'claim', role };

  // Match complete seat references and names, including multiword nicknames.
  // Never treat player text as a regular expression or inspect their secret role.
  const padded = ' ' + line.replace(/'s role$/, " 's role") + ' ';
  let match = null;
  for (const { id, name } of players) {
    const seat = String(id + 1);
    const nick = name.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
    const labels = [seat, '#' + seat, '@' + seat, '@' + nick, '#' + seat + ' ' + nick];
    if (!/^\d+$/.test(nick)) labels.push(nick);
    for (const label of labels) {
      const start = padded.indexOf(' ' + label + ' ');
      if (start < 0) continue;
      const before = padded.slice(0, start).trim();
      const after = padded.slice(start + label.length + 2).trim();
      const intent = addressed(before, after, id, question);
      if (!intent) continue;
      if (match && match.target !== id) return null;
      match = intent;
    }
  }
  return match;
}
