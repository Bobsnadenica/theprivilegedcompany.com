import { avatar, colors, complexions, hairColors, irisColors } from './art.mjs?v=7';
import { profile } from './game.mjs?v=7';
import { clean } from './copy.mjs?v=7';

// A preset chooses a complete look. The game supplies each face's defaults.
const heroes = [
  [0, 0, 0, 0],
  [1, 1, 5, 3],
  [7, 2, 1, 1],
  [2, 4, 0, 4],
  [5, 3, 3, 2],
  [6, 0, 0, 5],
  [1, 5, 4, 2],
  [3, 4, 0, 3],
  [4, 2, 2, 0],
  [2, 0, 1, 2],
  [6, 3, 3, 4],
  [5, 4, 0, 1],
  [3, 5, 0, 5],
  [1, 2, 4, 3],
  [7, 3, 5, 0],
  [0, 1, 2, 1],
].map(([hair, skin, hat, coat], mask) => profile({ mask, hair, skin, hat, coat }));

const palettes = { iris: irisColors, hair: hairColors, skin: complexions, coat: colors };
const shuffle =
  '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q1-3 4-3h2m-3-3 3 3-3 3"/></svg>';
const reset =
  '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M4 4v6h6M4 10a8 8 0 1 1 2 8"/></svg>';

export function openWardrobe(player, L, dialog, onSave) {
  let draft = profile(player);
  const tabs = {
    heroes: [L('Heroes', 'Герои'), ['mask']],
    eyes: [L('Eyes', 'Очи'), ['eyes', 'iris']],
    face: [L('Face', 'Лице'), ['beard', 'details', 'skin']],
    style: [L('Style', 'Стил'), ['hat', 'hair', 'coat']],
  };
  const labels = {
    mask: L('Starting look', 'Начална визия'),
    eyes: L('Expression', 'Изражение'),
    iris: L('Eye colour', 'Цвят на очите'),
    beard: L('Facial hair', 'Брада и мустаци'),
    details: L('Details', 'Детайли'),
    skin: L('Skin tone', 'Цвят на кожата'),
    hat: L('Accessory', 'Аксесоар'),
    hair: L('Hair colour', 'Цвят на косата'),
    coat: L('Cloak', 'Пелерина'),
  };
  const choices = {
    mask: heroes.map((_, i) => L('Hero ', 'Герой ') + (i + 1)),
    eyes: L(
      ['Bright', 'Almond', 'Focused', 'Steady', 'Fierce', 'Sleepy'],
      ['Лъчезарно', 'Бадемови очи', 'Съсредоточено', 'Спокойно', 'Сурово', 'Сънено'],
    ),
    beard: L(
      ['None', 'Stubble', 'Moustache', 'Goatee', 'Short beard', 'Long beard'],
      ['Без', 'Набола брада', 'Мустаци', 'Катинарче', 'Къса брада', 'Дълга брада'],
    ),
    details: L(
      ['None', 'Freckles', 'Blush', 'Earrings', 'Scar', 'Face paint'],
      ['Без', 'Лунички', 'Руменина', 'Обеци', 'Белег', 'Рисунка'],
    ),
    hat: L(
      [
        'None',
        'Crown',
        'Wizard hat',
        'Blossom',
        'Glasses',
        'Eye patch',
        'Feather cap',
        'Headband',
        'Horned helm',
        'Moon circlet',
      ],
      [
        'Без',
        'Корона',
        'Магьосническа шапка',
        'Цвете',
        'Очила',
        'Превръзка',
        'Шапка с перо',
        'Лента за глава',
        'Шлем с рога',
        'Лунна диадема',
      ],
    ),
    iris: L(
      ['Brown', 'Green', 'Blue', 'Amber', 'Violet', 'Slate'],
      ['Кафяви', 'Зелени', 'Сини', 'Кехлибарени', 'Виолетови', 'Сиви'],
    ),
    skin: L(
      ['Peach', 'Bronze', 'Deep brown', 'Ivory', 'Chestnut', 'Honey'],
      ['Праскова', 'Бронз', 'Тъмнокафяв', 'Слонова кост', 'Кестен', 'Мед'],
    ),
    hair: L(
      ['Copper', 'Midnight', 'Chestnut', 'Gold', 'Violet', 'Silver', 'Teal', 'Rose'],
      ['Меден', 'Черен', 'Кестеняв', 'Златист', 'Лилав', 'Сребрист', 'Тюркоазен', 'Розов'],
    ),
    coat: L(
      ['Violet', 'Teal', 'Rose', 'Blue', 'Amber', 'Moss'],
      ['Виолетова', 'Тюркоазена', 'Розова', 'Синя', 'Кехлибарена', 'Зелена'],
    ),
  };

  dialog(
    L('Your character', 'Твоят герой'),
    `<form id="avatarForm">
    <div class="wardrobe-portrait">
      <div id="preview"></div>
      <label>${L('Nickname', 'Прякор')}<input id="nickname" required maxlength="14" autocomplete="off" spellcheck="false" value="${clean(draft.name)}"></label>
      <div class="wardrobe-tools">
        <button type="button" data-random>${shuffle}${L('Shuffle', 'Разбъркай')}</button>
        <button type="button" data-reset title="${L('Reset look', 'Върни началната визия')}" aria-label="${L('Reset look', 'Върни началната визия')}">${reset}</button>
      </div>
    </div>
    <div class="wardrobe-controls">
      <div role="tablist" aria-label="${L('Appearance', 'Външен вид')}">
        ${Object.entries(tabs)
          .map(
            ([id, [label]]) =>
              `<button role="tab" id="wardrobe-${id}" type="button" data-tab="${id}" aria-controls="wardrobe-choices">${label}</button>`,
          )
          .join('')}
      </div>
      <div role="tabpanel" id="wardrobe-choices"></div>
    </div>
    <button class="primary" type="submit">${L('Save character', 'Запази героя')}</button>
  </form>`,
  );

  const form = document.getElementById('avatarForm');
  const nickname = form.querySelector('#nickname');
  const preview = form.querySelector('#preview');
  const panel = form.querySelector('#wardrobe-choices');
  const buttons = Array.from(form.querySelectorAll('[data-tab]'));
  let current = 'heroes';

  function group(key) {
    const palette = palettes[key];
    const options = choices[key].map((title, i) => {
      const item = palette
        ? `<i style="background:${palette[i]}"></i>`
        : avatar(key === 'mask' ? heroes[i] : { ...draft, [key]: i });
      return `<button type="button" data-part="${key}" data-id="${i}" aria-label="${title}" title="${title}" aria-pressed="${draft[key] === i}">${item}</button>`;
    });
    return `<fieldset class="options-${key}"><legend>${labels[key]}<span>${choices[key][draft[key]]}</span></legend>${options.join('')}</fieldset>`;
  }
  function showTab(tab) {
    current = tab;
    for (const button of buttons) {
      const selected = tab === button.dataset.tab;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-selected', String(selected));
    }
    panel.setAttribute('aria-labelledby', 'wardrobe-' + tab);
    panel.innerHTML = tabs[tab][1].map(group).join('');
    panel.scrollTop = 0;
  }
  function updateLook(changed) {
    preview.innerHTML = avatar(draft, true);
    // Keep the focused control in place. Only other facial features need new previews.
    for (const key of tabs[current][1]) {
      const field = panel.querySelector('.options-' + key);
      if (!palettes[key] && key !== 'mask' && key !== changed) {
        field.outerHTML = group(key);
      } else {
        field.querySelector('legend span').textContent = choices[key][draft[key]];
        for (const button of field.querySelectorAll('[data-id]')) {
          button.setAttribute('aria-pressed', String(Number(button.dataset.id) === draft[key]));
        }
      }
    }
  }
  form.addEventListener('keydown', (event) => {
    const index = buttons.indexOf(event.target);
    if (index < 0) return;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    const button = buttons[(next + buttons.length) % buttons.length];
    showTab(button.dataset.tab);
    button.focus();
  });
  form.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.type === 'submit') return;
    const { tab, part, id } = button.dataset;
    if (tab) return showTab(tab);
    if (part) {
      if (part === 'mask') draft = { ...heroes[id] };
      else draft[part] = Number(id);
    } else if (button.hasAttribute('data-random')) {
      for (const [key, list] of Object.entries(choices)) draft[key] = Math.floor(Math.random() * list.length);
      if (draft.beard || draft.mask % 2) {
        draft.eyes = 2 + Math.floor(Math.random() * 4);
        draft.details = [0, 1, 4, 5][Math.floor(Math.random() * 4)];
      }
    } else if (button.hasAttribute('data-reset')) draft = profile(player);
    updateLook(part);
  });
  nickname.addEventListener('input', () => nickname.setCustomValidity(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const saved = profile({ ...draft, name: nickname.value });
    if (saved.name !== nickname.value.trim()) {
      nickname.setCustomValidity(
        L(
          'Use letters, numbers, spaces, hyphens or underscores.',
          'Използвай букви, цифри, интервали, тирета или долни черти.',
        ),
      );
      nickname.reportValidity();
      return;
    }
    onSave(saved);
  });
  preview.innerHTML = avatar(draft, true);
  showTab(current);
}
