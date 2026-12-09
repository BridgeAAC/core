import type { Action, AssetBlob, Button, Page, Vocabulary } from '../model';
import { WORD_CLASS } from './palette';
import { resolveIconForButton } from './icons';
import { symbolIdForWord } from './symbols';
import { mulberryForWord } from './mulberry';
import { normalizeLangCode } from '../i18n';
import { translateVocabularyToLocale } from './multilingual';
import { randomToken } from '../store/secure';

type Kind = keyof typeof WORD_CLASS;

interface Item {
  l: string;
  e?: string;
  k?: Kind;
  m?: string;
  go?: string;
  a?: Action[];
  img?: string;
}

function it(spec: string, defKind: Kind): Item {
  const parts = spec.split('|');
  const l = parts[0];
  const e = parts[1] || undefined;
  if (parts.length === 3 && parts[2] && !(parts[2] in WORD_CLASS)) {
    return { l, e, k: defKind, m: parts[2] };
  }
  const k = (parts[2] as Kind) || defKind;
  const m = parts[3] || undefined;
  return { l, e, k: k in WORD_CLASS ? k : defKind, m };
}

function toButton(pageKey: string, idx: number, item: Item, row: number, col: number, big = false): Button {
  const sw = WORD_CLASS[item.k ?? 'misc'];
  const actions: Action[] = item.a ?? (item.go ? [{ type: 'navigate', pageId: item.go }] : []);
  const sym = symbolIdForWord(item.l);
  const image =
    item.img ?? (sym ? `svg:bs-${sym}` : undefined) ?? (item.e ? `emoji:${item.e}` : undefined) ?? resolveIconForButton(item.l, item.m, actions);
  return {
    id: `${pageKey}-${idx}`,
    label: item.l,
    message: item.m,
    image,
    style: { bg: sw.bg, border: sw.border, bold: true, borderWidth: 2, labelOnTop: false, fontScale: big ? 1.1 : 1 },
    actions,
    row,
    col,
    rowSpan: 1,
    colSpan: 1,
  };
}

const BACK_ITEM: Item = { l: 'Back', img: 'svg:ctrl-back', k: 'control', a: [{ type: 'back' }] };

function grid(key: string, name: string, cols: number, defKind: Kind, specs: (string | Item | null)[], opts: { rows?: number; big?: boolean; back?: boolean } = {}): Page {
  let list = specs;
  if (opts.back) {
    const before = Math.ceil(specs.length / cols);
    list = [BACK_ITEM, ...specs];
    if (!opts.rows && Math.ceil(list.length / cols) > before) cols += 1;
  }
  const rows = opts.rows ?? Math.max(1, Math.ceil(list.length / cols));
  const buttons: Button[] = [];
  list.forEach((s, i) => {
    if (s === null) return;
    const item = typeof s === 'string' ? it(s, defKind) : s;
    buttons.push(toButton(key, i, item, Math.floor(i / cols), i % cols, opts.big));
  });
  return { id: key, name, rows, cols, buttons };
}

function phrase(label: string, emoji: string, text: string, kind: Kind = 'phrase'): Item {
  return { l: label, e: emoji, k: kind, a: [{ type: 'speak', text }] };
}

function folder(label: string, emoji: string, go: string): Item {
  return { l: label, e: emoji, k: 'folder', go };
}

function mul(label: string, name: string, kind: Kind): Item {
  return { l: label, img: `mulberry:${name}`, k: kind };
}

function mulFolder(label: string, name: string, go: string): Item {
  return { l: label, img: `mulberry:${name}`, k: 'folder', go };
}

const MULBERRY_OVERRIDES: Record<string, string> = {
  "how much": "money",
  "what time": "clock",
  "what is that": "what",
  "where is": "where",
  "can i": "ask_,_to",
  "can you": "ask_,_to",
  "do you": "ask_,_to",
  "is it": "ask_,_to",
  "will you": "ask_,_to",
  "are you": "ask_,_to",
  "hi": "hello",
  "bye": "hello",
  "good morning": "morning",
  "good night": "night",
  "how are you": "how",
  "okay": "good",
  "yes": "correct",
  "no": "mistake_no_wrong",
  "i don't know": "confused_man",
  "your turn": "point_,_to",
  "nice to meet you": "shake_hands_,_to",
  "i'm fine": "happy_man",
  "i love you": "heart",
  "congratulations": "clap_hands_,_to",
  "i agree": "nod_,_to",
  "mom": "mum_parent",
  "dad": "dad_parent",
  "grandma": "grandmother",
  "grandpa": "grandfather",
  "friend": "hold_hands_,_to",
  "teacher": "teacher_1a",
  "doctor": "doctor_1a",
  "nurse": "nurse_1a",
  "helper": "care_assistant_1a",
  "boy": "son",
  "girl": "daughter",
  "man": "serene_man",
  "woman": "serene_lady",
  "everybody": "group_work",
  "aunt": "aunt_maternal",
  "uncle": "uncle_maternal",
  "cousin": "family",
  "neighbor": "house",
  "therapist": "speech_language_therapist_1a",
  "driver": "taxi_driver_1a",
  "juice": "orange_juice",
  "soda": "orange_fizzy_drink",
  "smoothie": "milkshake",
  "snack": "crisps",
  "breakfast": "breakfast_1",
  "lunch": "lunch_1",
  "burger": "cheese_burger",
  "fries": "chips",
  "cookie": "biscuit_chocolate_chip",
  "candy": "sweet",
  "cup": "cup_non_spill",
  "napkin": "tissues",
  "all done": "finish",
  "happy": "happy_lady",
  "sad": "sad_lady",
  "angry": "angry_man",
  "scared": "afraid_lady",
  "tired": "yawn_,_to",
  "sick": "vomit_,_to",
  "hurt": "cut",
  "excited": "excited_man",
  "worried": "worried_lady",
  "proud": "medal",
  "silly": "funny_laugh",
  "calm": "serene_lady",
  "frustrated": "angry_lady",
  "confused": "confused_lady",
  "upset": "sad_man",
  "love": "heart",
  "cold": "winter",
  "sleepy": "sleep_female_,_to",
  "need bathroom": "need_toilet",
  "need medicine": "medicine",
  "need a break": "take_a_work_break_,_to",
  "need help": "help_,_to",
  "home": "house",
  "bathroom": "toilet",
  "bedroom": "single_bed",
  "kitchen": "cooker",
  "living room": "arm_chair",
  "playground": "swing",
  "restaurant": "cafe",
  "hospital": "ambulance",
  "library": "bookcase",
  "doctor's office": "doctor_1a",
  "pool": "swim_,_to",
  "zoo": "elephant",
  "movies": "childrens_tv",
  "friend's house": "house",
  "bed": "single_bed",
  "later": "future",
  "soon": "wait_,_to",
  "evening": "dinner_time",
  "always": "every",
  "hour": "one_hour",
  "what time is it?": "clock",
  "today's date": "date",
  "monday": "calendar",
  "tuesday": "calendar",
  "wednesday": "calendar",
  "thursday": "calendar",
  "friday": "calendar",
  "saturday": "calendar",
  "sunday": "calendar",
  "0": "Zero",
  "1": "one",
  "2": "two",
  "3": "three",
  "4": "four",
  "5": "five",
  "6": "six",
  "7": "seven",
  "8": "eight",
  "9": "nine",
  "10": "ten",
  "11": "eleven",
  "12": "twelve",
  "13": "thirteen",
  "14": "fourteen",
  "15": "fifteen",
  "16": "sixteen",
  "17": "seventeen",
  "18": "eighteen",
  "19": "nineteen",
  "20": "twenty",
  "30": "thirty",
  "40": "forty",
  "50": "fifty",
  "60": "sixty",
  "70": "seventy",
  "80": "eighty",
  "90": "ninety",
  "100": "hundred",
  "colors": "colour",
  "gray": "grey_light",
  "gold": "gold_bar",
  "i need help": "help_,_to",
  "i need a break": "take_a_work_break_,_to",
  "i'm hungry": "hungry",
  "i'm thirsty": "thirsty",
  "i don't feel well": "sneeze_cold",
  "i'm in pain": "headache",
  "emergency": "ambulance",
  "please wait": "wait_,_to",
  "say it again": "talk_1_,_to",
  "slow down": "tortoise",
  "i don't understand": "confused_man",
  "my device": "communication_device",
  "my name is…": "personal_passport",
  "i'm done": "finish",
  "yes please": "correct",
  "no thank you": "mistake_no_wrong",
  "look at me": "look_,_to",
  "come here": "come_,_to",
  "turn it up": "loud",
  "turn it down": "quiet",
  "good job": "star",
  "please": "desiring_lady",
  "thank you": "smile_,_to",
  "you're welcome": "smile_,_to",
  "sorry": "sad_man",
  "excuse me": "show_me_,_to",
  "maybe": "which",
  "my turn": "I",
  "bored": "yawn_,_to",
  "lonely": "sad_lady",
  "dizzy": "spin_,_to",
  "never": "mistake_no_wrong",
  "again": "return_,_to",
};

function mulberryFor(label: string): string | undefined {
  const key = label.trim().toLowerCase();
  return MULBERRY_OVERRIDES[key] ?? mulberryForWord(key);
}

function toMulberryPage(page: Page): Page {
  return {
    ...page,
    buttons: page.buttons.map((b) => {
      if (b.actions.some((a) => a.type === 'back')) return { ...b, image: 'mulberry:left' };
      if (b.image?.startsWith('mulberry:')) return b;
      const name = mulberryFor(b.label);
      return { ...b, image: name ? `mulberry:${name}` : undefined };
    }),
  };
}

export type PageSetSize = 42 | 50 | 60 | 84 | 108;

export interface PageSetInfo {
  size: PageSetSize;
  name: string;
  grid: string;
  rows: number;
  cols: number;
  description: string;
  badge?: string;
}

export const PAGE_SETS: PageSetInfo[] = [
  {
    size: 42,
    name: 'BridgeWords 42',
    grid: '6×7',
    rows: 6,
    cols: 7,
    description: 'Bigger buttons and fewer choices. A good place to start.',
  },
  {
    size: 50,
    name: 'Core 50',
    grid: '5×10',
    rows: 5,
    cols: 10,
    description: 'Every button uses a Mulberry Symbol, color-coded by word type.',
    badge: 'Mulberry',
  },
  {
    size: 60,
    name: 'BridgeWords 60',
    grid: '6×10',
    rows: 6,
    cols: 10,
    description: 'The everyday set. Room to grow without crowding the screen.',
  },
  {
    size: 84,
    name: 'BridgeWords 84',
    grid: '7×12',
    rows: 7,
    cols: 12,
    description: 'More words on the home page for confident communicators.',
  },
  {
    size: 108,
    name: 'BridgeWords 108',
    grid: '9×12',
    rows: 9,
    cols: 12,
    description: 'The most words per page. Best on larger tablets.',
  },
];

const CORE_WORD: Partial<Record<string, string>> = { es: 'Núcleo', fr: 'Base', de: 'Kern', pt: 'Núcleo', it: 'Base', ar: 'الأساسية', zh: '核心', hi: 'मूल' };

export function starterName(size: PageSetSize, locale = 'en'): string {
  if (size === 50) return `${CORE_WORD[normalizeLangCode(locale)] ?? 'Core'} 50`;
  return `BridgeWords ${size}`;
}

export function createStarterVocabulary(
  locale = 'en',
  size: PageSetSize = 60,
): { vocab: Vocabulary; assets: AssetBlob[] } {
  const P = (s: string, kind: Kind = 'pronoun') => it(s, kind);

  let home: Page;

  if (size === 50) {
    home = grid(
      'home',
      'Home',
      10,
      'misc',
      [
        mul('I', 'I', 'pronoun'), mul('you', 'point_,_to', 'pronoun'), mul('he', 'serene_man', 'pronoun'), mul('she', 'serene_lady', 'pronoun'), mul('it', 'old_object', 'pronoun'), mul('we', 'group_work', 'pronoun'), mul('they', 'family', 'pronoun'), mul('who', 'who', 'question'), mul('what', 'what', 'question'), mul('where', 'where', 'question'),
        mul('want', 'want_,_to', 'verb'), mul('go', 'go_,_to', 'verb'), mul('like', 'favourite', 'verb'), mul('have', 'hold_,_to', 'verb'), mul('see', 'eyes', 'verb'), mul('help', 'help_,_to', 'verb'), mul('stop', 'traffic_lights', 'negation'), mul('eat', 'eat_,_to', 'verb'), mul('play', 'play_,_to', 'verb'), mul('need', 'reach_for_,_to', 'verb'),
        mul('make', 'make_,_to', 'verb'), mul('do', 'work_2_,_to', 'verb'), mul('look', 'look_,_to', 'verb'), mul('come', 'come_,_to', 'verb'), mul('open', 'open_,_to', 'verb'), mul('close', 'close_,_to', 'verb'), mul('put', 'put_,_to', 'verb'), mul('give', 'give_,_to', 'verb'), mul('turn', 'turn_,_to', 'verb'), mul('say', 'talk_1_,_to', 'verb'),
        mul('more', 'more', 'descriptor'), mul('finished', 'finish', 'descriptor'), mul('good', 'good', 'descriptor'), mul('bad', 'bad', 'descriptor'), mul('big', 'large', 'descriptor'), mul('little', 'little', 'descriptor'), mul('in', 'in', 'preposition'), mul('on', 'on', 'preposition'), mul('yes', 'correct', 'social'), mul('no', 'mistake_no_wrong', 'negation'),
        mulFolder('Questions', 'ask_,_to', 'questions'),
        mulFolder('Social', 'hello', 'social'),
        mulFolder('People', 'family_2', 'people'),
        mulFolder('Food', 'food', 'food'),
        mulFolder('Feelings', 'happy_lady', 'feelings'),
        mulFolder('Places', 'signpost', 'places'),
        mulFolder('Time', 'clock', 'time'),
        mulFolder('Numbers', 'count_,_to', 'numbers'),
        mulFolder('Quick Chat', 'communication_book', 'quick'),
        { l: 'Keyboard', img: 'mulberry:computer_keyboard', k: 'control', a: [{ type: 'keyboard' }] },
      ],
      { rows: 5 },
    );
  } else if (size === 42) {
    home = grid(
      'home',
      'Home',
      7,
      'misc',
      [
        P('I|🙋'), P('you|👉'), P('he'), P('she'), P('it'), P('we'), P('they'),
        P('want|🤲', 'verb'), P('go|🏃', 'verb'), P('like|❤️', 'verb'), P('have', 'verb'), P('see|👁️', 'verb'), P('help|🆘', 'verb'), P('stop|🛑', 'negation'),
        P('eat|🍽️', 'verb'), P('play|🎮', 'verb'), P('need', 'verb'), P('make|🔨', 'verb'), P('do', 'verb'), P('look|👀', 'verb'), P('come|👋', 'verb'),
        P('more|➕', 'descriptor'), P('finished|✅', 'descriptor'), P('good|👍', 'descriptor'), P('bad|👎', 'descriptor'), P('big|🐘', 'descriptor'), P('little|🐭', 'descriptor'), P('happy|😊', 'descriptor'),
        P('in', 'preposition'), P('on', 'preposition'), P('up|⬆️', 'preposition'), P('down|⬇️', 'preposition'), P('yes|👍', 'social'), P('no|🙅', 'negation'), P('not', 'negation'),
        folder('Questions', '❓', 'questions'),
        folder('Social', '💬', 'social'),
        folder('People', '👪', 'people'),
        folder('Food', '🍎', 'food'),
        folder('Feelings', '🙂', 'feelings'),
        folder('Places', '🏠', 'places'),
        { l: 'Keyboard', e: '⌨️', k: 'control', a: [{ type: 'keyboard' }] },
      ],
      { rows: 6 },
    );
  } else if (size === 84) {
    home = grid(
      'home',
      'Home',
      12,
      'misc',
      [
        P('I|🙋'), P('me'), P('my'), P('you|👉'), P('your'), P('he'), P('she'), P('it'), P('we'), P('they'), P('who|🧑', 'question'), P('what|❔', 'question'),
        P('want|🤲', 'verb'), P('go|🏃', 'verb'), P('like|❤️', 'verb'), P('have', 'verb'), P('get', 'verb'), P('make|🔨', 'verb'), P('do', 'verb'), P('can|💪', 'verb'), P('see|👁️', 'verb'), P('help|🆘', 'verb'), P('where|📍', 'question'), P('when|🕒', 'question'),
        P('stop|🛑', 'negation'), P('look|👀', 'verb'), P('eat|🍽️', 'verb'), P('drink|🥤', 'verb'), P('play|🎮', 'verb'), P('put', 'verb'), P('give|🎁', 'verb'), P('come|👋', 'verb'), P('need', 'verb'), P('say|🗣️', 'verb'), P('why|🤔', 'question'), P('how|🛠️', 'question'),
        P('open|📂', 'verb'), P('close|🚪', 'verb'), P('turn|🔄', 'verb'), P('feel|❤️', 'verb'), P('know|🧠', 'verb'), P('think|💭', 'verb'), P('read|📖', 'verb'), P('write|✏️', 'verb'), P('listen|👂', 'verb'), P('wait|✋', 'verb'), P('work|💼', 'verb'), P('find|🔍', 'verb'),
        P('more|➕', 'descriptor'), P('finished|✅', 'descriptor'), P('good|👍', 'descriptor'), P('bad|👎', 'descriptor'), P('big|🐘', 'descriptor'), P('little|🐭', 'descriptor'), P('hot|🔥', 'descriptor'), P('cold|🥶', 'descriptor'), P('happy|😊', 'descriptor'), P('sad|😢', 'descriptor'), P('fast|⚡', 'descriptor'), P('slow|🐢', 'descriptor'),
        P('in', 'preposition'), P('on', 'preposition'), P('up|⬆️', 'preposition'), P('down|⬇️', 'preposition'), P('out', 'preposition'), P('off', 'preposition'), P('to', 'preposition'), P('with', 'preposition'), P('for', 'preposition'), P('at', 'preposition'), P('and', 'misc'), P('but', 'misc'),
        P('yes|👍', 'social'), P('no|🙅', 'negation'), P('not', 'negation'),
        folder('Questions', '❓', 'questions'),
        folder('Social', '💬', 'social'),
        folder('People', '👪', 'people'),
        folder('Food', '🍎', 'food'),
        folder('Feelings', '🙂', 'feelings'),
        folder('Places', '🏠', 'places'),
        folder('Time', '⏰', 'time'),
        folder('Numbers', '🔢', 'numbers'),
        { l: 'Keyboard', e: '⌨️', k: 'control', a: [{ type: 'keyboard' }] },
      ],
      { rows: 7 },
    );
  } else if (size === 108) {
    home = grid(
      'home',
      'Home',
      12,
      'misc',
      [
        P('I|🙋'), P('me'), P('my'), P('mine'), P('you|👉'), P('your'), P('yours'), P('he'), P('she'), P('it'), P('we'), P('they'),
        P('who|🧑', 'question'), P('what|❔', 'question'), P('where|📍', 'question'), P('when|🕒', 'question'), P('why|🤔', 'question'), P('how|🛠️', 'question'), P('which', 'question'), P('is', 'misc'), P('are', 'misc'), P('was', 'misc'), P('were', 'misc'), P('will', 'misc'),
        P('want|🤲', 'verb'), P('go|🏃', 'verb'), P('like|❤️', 'verb'), P('have', 'verb'), P('get', 'verb'), P('make|🔨', 'verb'), P('do', 'verb'), P('can|💪', 'verb'), P('see|👁️', 'verb'), P('help|🆘', 'verb'), P('give|🎁', 'verb'), P('take', 'verb'),
        P('stop|🛑', 'negation'), P('look|👀', 'verb'), P('eat|🍽️', 'verb'), P('drink|🥤', 'verb'), P('play|🎮', 'verb'), P('put', 'verb'), P('come|👋', 'verb'), P('need', 'verb'), P('say|🗣️', 'verb'), P('tell', 'verb'), P('call|📞', 'verb'), P('ask', 'verb'),
        P('open|📂', 'verb'), P('close|🚪', 'verb'), P('turn|🔄', 'verb'), P('feel|❤️', 'verb'), P('know|🧠', 'verb'), P('think|💭', 'verb'), P('read|📖', 'verb'), P('write|✏️', 'verb'), P('listen|👂', 'verb'), P('wait|✋', 'verb'), P('work|💼', 'verb'), P('find|🔍', 'verb'),
        P('more|➕', 'descriptor'), P('finished|✅', 'descriptor'), P('good|👍', 'descriptor'), P('bad|👎', 'descriptor'), P('big|🐘', 'descriptor'), P('little|🐭', 'descriptor'), P('hot|🔥', 'descriptor'), P('cold|🥶', 'descriptor'), P('happy|😊', 'descriptor'), P('sad|😢', 'descriptor'), P('same', 'descriptor'), P('different', 'descriptor'),
        P('fast|⚡', 'descriptor'), P('slow|🐢', 'descriptor'), P('new', 'descriptor'), P('old', 'descriptor'), P('clean', 'descriptor'), P('dirty', 'descriptor'), P('in', 'preposition'), P('on', 'preposition'), P('up|⬆️', 'preposition'), P('down|⬇️', 'preposition'), P('out', 'preposition'), P('off', 'preposition'),
        P('to', 'preposition'), P('from', 'preposition'), P('with', 'preposition'), P('without', 'preposition'), P('for', 'preposition'), P('at', 'preposition'), P('about', 'preposition'), P('and', 'misc'), P('or', 'misc'), P('but', 'misc'), P('yes|👍', 'social'), P('no|🙅', 'negation'),
        P('not', 'negation'), P('please|🙏', 'social'), P('thank you|🙏', 'social'),
        folder('Social', '💬', 'social'),
        folder('People', '👪', 'people'),
        folder('Food', '🍎', 'food'),
        folder('Feelings', '🙂', 'feelings'),
        folder('Places', '🏠', 'places'),
        folder('Time', '⏰', 'time'),
        folder('Numbers', '🔢', 'numbers'),
        folder('Quick Chat', '⚡', 'quick'),
        { l: 'Keyboard', e: '⌨️', k: 'control', a: [{ type: 'keyboard' }] },
      ],
      { rows: 9 },
    );
  } else {
    home = grid(
      'home',
      'Home',
      10,
      'misc',
      [
        P('I|🙋'), P('you|👉'), P('he'), P('she'), P('it'), P('we'), P('they'), P('me'), P('my'), P('your'),
        P('want|🤲', 'verb'), P('go|🏃', 'verb'), P('like|❤️', 'verb'), P('have', 'verb'), P('get', 'verb'), P('make|🔨', 'verb'), P('do', 'verb'), P('can|💪', 'verb'), P('see|👁️', 'verb'), P('help|🆘', 'verb'),
        P('stop|🛑', 'negation'), P('look|👀', 'verb'), P('eat|🍽️', 'verb'), P('play|🎮', 'verb'), P('put', 'verb'), P('give|🎁', 'verb'), P('come|👋', 'verb'), P('need', 'verb'), P('open|📂', 'verb'), P('turn|🔄', 'verb'),
        P('more|➕', 'descriptor'), P('finished|✅', 'descriptor'), P('good|👍', 'descriptor'), P('bad|👎', 'descriptor'), P('big|🐘', 'descriptor'), P('little|🐭', 'descriptor'), P('hot|🔥', 'descriptor'), P('cold|🥶', 'descriptor'), P('happy|😊', 'descriptor'), P('sad|😢', 'descriptor'),
        P('in', 'preposition'), P('on', 'preposition'), P('up|⬆️', 'preposition'), P('down|⬇️', 'preposition'), P('to', 'preposition'), P('with', 'preposition'), P('yes|👍', 'social'), P('no|🙅', 'negation'), P('not', 'negation'), P('here|📍', 'preposition'),
        folder('Questions', '❓', 'questions'),
        folder('Social', '💬', 'social'),
        folder('People', '👪', 'people'),
        folder('Food', '🍎', 'food'),
        folder('Feelings', '🙂', 'feelings'),
        folder('Places', '🏠', 'places'),
        folder('Time', '⏰', 'time'),
        folder('Numbers', '🔢', 'numbers'),
        folder('Quick Chat', '⚡', 'quick'),
        { l: 'Keyboard', e: '⌨️', k: 'control', a: [{ type: 'keyboard' }] },
      ],
      { rows: 6 },
    );
  }

  const questions = grid('questions', 'Questions', 6, 'question', [
    'who|🧑', 'what|❔', 'where|📍', 'when|🕒', 'why|🤔', 'how|🛠️',
    'which', 'how much|💲', 'how many|🔢', 'what time|⏰', 'what is that|👉|what is that?', 'where is|🔎|where is',
    'can I|🙋|can I', 'can you|🫵|can you', 'do you|🫵|do you', 'is it|❓|is it', 'will you|🫵|will you', 'are you|🫵|are you',
  ], { back: true });

  const social = grid('social', 'Social', 6, 'social', [
    'hi|👋', 'hello|👋', 'bye|👋', 'good morning|🌅', 'good night|🌙', 'how are you|🙂|how are you?',
    'please|🙏', 'thank you|🙏', "you're welcome|😊", 'sorry|😔', 'excuse me|🙋', 'okay|👌',
    'yes|👍', 'no|🙅|no', 'maybe|🤷', "I don't know|🤷|I don't know", 'wait|✋', 'my turn|👈|my turn',
    'your turn|👉|your turn', 'nice to meet you|🤝', "I'm fine|🙂|I'm fine", 'I love you|❤️', 'congratulations|🎉', 'I agree|👍',
  ], { back: true });

  const people = grid('people', 'People', 6, 'pronoun', [
    'mom|👩', 'dad|👨', 'brother|👦', 'sister|👧', 'grandma|👵', 'grandpa|👴',
    'baby|👶', 'friend|🧑‍🤝‍🧑', 'teacher|👩‍🏫', 'doctor|🧑‍⚕️', 'nurse|🧑‍⚕️', 'helper|🙋',
    'boy|👦', 'girl|👧', 'man|👨', 'woman|👩', 'family|👪', 'everybody|👥',
    'aunt|👩', 'uncle|👨', 'cousin|🧒', 'neighbor|🏘️', 'therapist|🧑‍⚕️', 'driver|🚌',
  ], { back: true });

  const food = grid('food', 'Food & Drink', 7, 'food', [
    'water|💧', 'juice|🧃', 'milk|🥛', 'coffee|☕', 'tea|🍵', 'soda|🥤', 'smoothie|🥤',
    'snack|🍿', 'breakfast|🥞', 'lunch|🥪', 'dinner|🍽️', 'dessert|🍰', 'hungry|😋|hungry', 'thirsty|🥵|thirsty',
    'apple|🍎', 'banana|🍌', 'grapes|🍇', 'strawberry|🍓', 'orange|🍊', 'carrot|🥕', 'broccoli|🥦',
    'bread|🍞', 'cheese|🧀', 'egg|🥚', 'chicken|🍗', 'pizza|🍕', 'burger|🍔', 'fries|🍟',
    'pasta|🍝', 'rice|🍚', 'soup|🍜', 'cereal|🥣', 'sandwich|🥪', 'salad|🥗', 'fruit|🍇',
    'cookie|🍪', 'ice cream|🍦', 'cake|🍰', 'chocolate|🍫', 'candy|🍬', 'spoon|🥄', 'fork|🍴',
    'cup|🥤', 'plate|🍽️', 'bowl|🥣', 'napkin|🧻', 'more|➕|more', 'all done|✅|all done',
  ], { back: true });

  const feelings = grid('feelings', 'Feelings & Needs', 6, 'feeling', [
    'happy|😊', 'sad|😢', 'angry|😠', 'scared|😨', 'tired|😴', 'sick|🤒',
    'hurt|🤕', 'excited|🤩', 'bored|🥱', 'worried|😟', 'lonely|🥺', 'proud|😌',
    'silly|🤪', 'calm|😌', 'frustrated|😤', 'confused|😕', 'upset|😞', 'love|❤️',
    'hot|🥵', 'cold|🥶', 'hungry|😋', 'thirsty|🥤', 'sleepy|😪', 'dizzy|😵',
    'headache|🤕|my head hurts', 'stomach ache|🤢|my stomach hurts', 'need bathroom|🚽|I need to use the bathroom', 'need medicine|💊|I need my medicine', 'need a break|⏸️|I need a break', 'need help|🆘|I need help',
  ], { back: true });

  const places = grid('places', 'Places', 6, 'place', [
    'home|🏠', 'school|🏫', 'bathroom|🚽', 'bedroom|🛏️', 'kitchen|🍳', 'living room|🛋️',
    'outside|🌳', 'park|🏞️', 'playground|🛝', 'store|🏪', 'restaurant|🍽️', 'hospital|🏥',
    'work|💼', 'church|⛪', 'library|📚', 'beach|🏖️', 'car|🚗', 'bus|🚌',
    "doctor's office|🏥", 'pool|🏊', 'zoo|🦁', 'movies|🎬', "friend's house|🏡", 'bed|🛏️',
  ], { back: true });

  const time = grid('time', 'Time', 6, 'time', [
    'now|⏱️', 'later|🕒', 'soon', 'today|📅', 'tomorrow|➡️', 'yesterday|⬅️',
    'morning|🌅', 'afternoon|☀️', 'evening|🌆', 'night|🌙', 'always', 'never',
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
    'Sunday', 'week|🗓️', 'minute|⏳', 'hour|🕐', 'again|🔁', 'first',
    { l: 'What time is it?', e: '⏰', k: 'control', a: [{ type: 'speakTime' }] },
    { l: "Today's date", e: '📅', k: 'control', a: [{ type: 'speakDate' }] },
  ], { back: true });

  const numbers = grid('numbers', 'Numbers', 7, 'number', [
    ...Array.from({ length: 21 }, (_, i) => `${i}`),
    '30', '40', '50', '60', '70', '80', '90', '100',
    { ...folder('Colors', '🎨', 'colors'), k: 'folder' },
  ], { back: true });

  const colorDefs: [string, string, string][] = [
    ['red', '#ef5350', '#ffffff'], ['orange', '#ffa726', '#111111'], ['yellow', '#ffee58', '#111111'], ['green', '#66bb6a', '#111111'],
    ['blue', '#42a5f5', '#111111'], ['purple', '#ab47bc', '#ffffff'], ['pink', '#f48fb1', '#111111'], ['brown', '#8d6e63', '#ffffff'],
    ['black', '#212121', '#ffffff'], ['white', '#ffffff', '#111111'], ['gray', '#9e9e9e', '#111111'], ['gold', '#ffd54f', '#111111'],
  ];
  const colorButtons: Button[] = colorDefs.map(([name, bg, fg], i) => ({
    id: `colors-${i}`,
    label: name,
    image: `badge:color:${bg}`,
    style: { bg, fg, border: '#555555', borderWidth: 2, bold: true, labelOnTop: false, fontScale: 1.1 },
    actions: [],
    row: Math.floor((i + 1) / 7),
    col: (i + 1) % 7,
    rowSpan: 1,
    colSpan: 1,
  }));
  const colors: Page = {
    id: 'colors',
    name: 'Colors',
    rows: 2,
    cols: 7,
    buttons: [toButton('colors-back', 0, BACK_ITEM, 0, 0, true), ...colorButtons],
  };

  const quick = grid(
    'quick',
    'Quick Chat',
    4,
    'phrase',
    [
      phrase('I need help', '🆘', 'I need help.', 'negation'),
      phrase('I need a break', '⏸️', 'I need a break, please.'),
      phrase('Bathroom', '🚽', 'I need to use the bathroom.'),
      phrase("I'm hungry", '🍽️', "I'm hungry."),
      phrase("I'm thirsty", '🥤', "I'm thirsty."),
      phrase("I don't feel well", '🤒', "I don't feel well."),
      phrase("I'm in pain", '🤕', 'I am in pain.'),
      phrase('Emergency', '🚨', 'This is an emergency. Please call for help.', 'negation'),
      phrase('Please wait', '✋', "Please wait a moment. I'm still putting my message together."),
      phrase('Say it again', '🔁', 'Can you please say that again?'),
      phrase('Slow down', '🐢', 'Please speak slowly.'),
      phrase("I don't understand", '❓', "I don't understand."),
      phrase('My device', '💬', 'I use a communication device to talk. Please give me time to answer.'),
      phrase('My name is…', '🙂', 'My name is '),
      phrase('Thank you', '🙏', 'Thank you.', 'social'),
      phrase("I'm done", '✅', "I'm all done."),
      phrase('Yes please', '👍', 'Yes, please.', 'social'),
      phrase('No thank you', '🙅', 'No, thank you.', 'negation'),
      phrase('Look at me', '👀', 'Please look at me while I talk.'),
      phrase('Come here', '👋', 'Please come here.'),
      phrase('Turn it up', '🔊', 'Can you turn it up, please?'),
      phrase('Turn it down', '🔉', 'Can you turn it down, please?'),
      phrase('I love you', '❤️', 'I love you.', 'social'),
      phrase('Good job', '🌟', 'Good job!', 'social'),
    ],
    { big: true, back: true },
  );

  const now = Date.now();
  const lang = normalizeLangCode(locale);
  const pageSet = PAGE_SETS.find((p) => p.size === size) ?? PAGE_SETS[1];
  const baseVocab: Vocabulary = {
    id: `starter-${size}-${lang}-${now.toString(36)}`,
    name: pageSet.name,
    description: pageSet.description,
    locale: 'en',
    source: { kind: 'builtin', importedAt: now },
    homePageId: 'home',
    pages: size === 50
      ? [home, questions, social, people, food, feelings, places, time, numbers, colors, quick].map(toMulberryPage)
      : [home, questions, social, people, food, feelings, places, time, numbers, colors, quick],
    createdAt: now,
    updatedAt: now,
    schema: 1,
  };
  const vocab = translateVocabularyToLocale(baseVocab, lang);
  vocab.name = starterName(size, lang);
  return { vocab, assets: [] };
}

export function createBlankVocabulary(name: string, rows = 6, cols = 8, locale = 'en'): Vocabulary {
  const now = Date.now();
  const lang = normalizeLangCode(locale);
  return {
    id: 'v-' + now.toString(36) + randomToken(6),
    name: name || 'My Vocabulary',
    locale: lang,
    source: { kind: 'user' },
    homePageId: 'home',
    pages: [{ id: 'home', name: 'Home', rows, cols, buttons: [] }],
    createdAt: now,
    updatedAt: now,
    schema: 1,
  };
}
