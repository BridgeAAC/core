import { t } from '../i18n/t';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { panel, speakText, toast, vocab } from '../state';
import { buildPictureIndex, normalizeWord, pictureForWord } from '../layout';
import { settings } from '../settings';
import { kvGet, kvSet } from '../store/db';
import {
  decryptJsonWithPasscode,
  deriveEncryptionKey,
  encryptJson,
  clearFailedAttempts,
  isEncryptedEnvelope,
  lockoutSeconds,
  keyNeedsUpgrade,
  recordFailedAttempt,
  verifySecret,
  type DerivedKey,
  type EncryptedEnvelope,
} from '../store/secure';
import { saveFile } from '../io/save';
import type { ImageRef } from '../model';
import { symbolIdForWord } from '../data/symbols';
import { resolveIconForButton } from '../data/icons';
import { ButtonPicture } from './ButtonPicture';
import { Icon } from './Icon';

export type ToolsTab = 'planner' | 'mood' | 'games' | 'aboutme' | 'notes';

interface PlannerTask {
  id: string;
  title: string;
  symbol?: string;
  emoji?: string;
  period: 'Morning' | 'Afternoon' | 'Evening';
  done: boolean;
}

const DEFAULT_REWARD = '5 Stars = 15 mins of favorite activity!';

const DEFAULT_PLANNER_TASKS: PlannerTask[] = [
  { id: 'pl-1', title: 'Wake Up & Stretch', symbol: 'wake up', period: 'Morning', done: false },
  { id: 'pl-2', title: 'Brush Teeth & Wash Face', symbol: 'brush teeth', period: 'Morning', done: false },
  { id: 'pl-3', title: 'Eat Breakfast', symbol: 'breakfast', period: 'Morning', done: false },
  { id: 'pl-4', title: 'School / Learning Time', symbol: 'school', period: 'Morning', done: false },
  { id: 'pl-5', title: 'Eat Lunch & Drink Water', symbol: 'sandwich', period: 'Afternoon', done: false },
  { id: 'pl-6', title: 'AAC Practice / Speech', symbol: 'talk', period: 'Afternoon', done: false },
  { id: 'pl-7', title: 'Play & Free Time', symbol: 'play', period: 'Afternoon', done: false },
  { id: 'pl-8', title: 'Eat Dinner with Family', symbol: 'dinner', period: 'Evening', done: false },
  { id: 'pl-9', title: 'Calm Time & Bedtime', symbol: 'bed', period: 'Evening', done: false },
];

interface MoodDefinition {
  id: string;
  label: string;
  symbol: string;
  color: string;
  spoken: string;
  tip: string;
  copingSpeech: string;
}

const MOODS: MoodDefinition[] = [
  {
    id: 'happy',
    label: 'Happy',
    symbol: 'happy',
    color: '#22c55e',
    spoken: 'I feel happy!',
    tip: 'Tell someone what made you smile today.',
    copingSpeech: 'I am having a great time!',
  },
  {
    id: 'calm',
    label: 'Calm',
    symbol: 'calm',
    color: '#06b6d4',
    spoken: 'I feel calm and comfortable.',
    tip: 'This is a good time to learn something new or talk with someone.',
    copingSpeech: 'I feel calm and ready.',
  },
  {
    id: 'excited',
    label: 'Excited',
    symbol: 'excited',
    color: '#eab308',
    spoken: 'I feel super excited!',
    tip: 'If your body feels wiggly, try jumping jacks or a movement break.',
    copingSpeech: 'I am really excited! Can I share something?',
  },
  {
    id: 'tired',
    label: 'Tired',
    symbol: 'tired',
    color: '#8b5cf6',
    spoken: 'I feel tired.',
    tip: 'Your body needs rest. Try drinking water, dimming the lights, or resting for 10 minutes.',
    copingSpeech: 'I am tired. Can I rest for a little bit please?',
  },
  {
    id: 'sad',
    label: 'Sad',
    symbol: 'sad',
    color: '#3b82f6',
    spoken: 'I feel sad.',
    tip: 'It is okay to feel sad. A hug, a favorite comfort item, or talking to someone you trust can help.',
    copingSpeech: 'I feel sad. Can I have a hug or some comfort please?',
  },
  {
    id: 'frustrated',
    label: 'Frustrated',
    symbol: 'angry',
    color: '#f97316',
    spoken: 'I feel frustrated.',
    tip: 'Take 3 slow breaths. Try one small step at a time, or ask for help.',
    copingSpeech: 'This is hard and I feel frustrated. Can you help me please?',
  },
  {
    id: 'overwhelmed',
    label: 'Overwhelmed',
    symbol: 'worried',
    color: '#ec4899',
    spoken: 'I feel overwhelmed and anxious.',
    tip: 'Try switching on Calm Mode, putting on headphones, or moving to a quiet space.',
    copingSpeech: 'I feel overwhelmed. I need a quiet break and some space please.',
  },
  {
    id: 'hurting',
    label: 'Sick / Hurting',
    symbol: 'sick',
    color: '#ef4444',
    spoken: 'I do not feel well. Something hurts.',
    tip: 'Let a caregiver, parent, or nurse know right away where it hurts.',
    copingSpeech: 'My body does not feel good. Please check on me.',
  },
];

const MOOD_TRIGGERS = [
  'Good Rest',
  'Fun Activity',
  'With Family',
  'Loud Noise',
  'Hungry / Thirsty',
  'Schedule Change',
  'Hard Task',
  'Need a Break',
];

interface MoodLogEntry {
  id: string;
  moodId: string;
  trigger: string;
  timestamp: number;
}

interface SentenceChallenge {
  prompt: string;
  symbol: string;
  target: string[];
  distractors: string[];
}

const SENTENCE_CHALLENGES: SentenceChallenge[] = [
  {
    prompt: 'Ask for a drink of water',
    symbol: 'water',
    target: ['I', 'want', 'water', 'please'],
    distractors: ['sleep', 'hat'],
  },
  {
    prompt: 'Tell someone how you feel',
    symbol: 'happy',
    target: ['I', 'feel', 'very', 'happy'],
    distractors: ['table', 'cold'],
  },
  {
    prompt: 'Ask to go to the park',
    symbol: 'outside',
    target: ['Can', 'we', 'go', 'outside'],
    distractors: ['spoon', 'red'],
  },
  {
    prompt: 'Ask for help with something',
    symbol: 'help',
    target: ['Please', 'help', 'me', 'open'],
    distractors: ['yellow', 'dog'],
  },
  {
    prompt: 'Say you want to eat an apple',
    symbol: 'apple',
    target: ['I', 'would', 'like', 'apple'],
    distractors: ['car', 'shoes'],
  },
  {
    prompt: 'Ask for a quiet break',
    symbol: 'need a break',
    target: ['I', 'need', 'a', 'break'],
    distractors: ['banana', 'run'],
  },
];

interface EmotionScenario {
  situation: string;
  symbol: string;
  correctMoodId: string;
  explanation: string;
}

const EMOTION_SCENARIOS: EmotionScenario[] = [
  {
    situation: 'Your sister shares your favorite game and plays with you!',
    symbol: 'game',
    correctMoodId: 'happy',
    explanation: 'Sharing and playing together makes us feel happy!',
  },
  {
    situation: 'A loud fire truck siren goes past and it hurts your ears.',
    symbol: 'fire truck',
    correctMoodId: 'overwhelmed',
    explanation: 'Sudden loud noises can make us feel overwhelmed. Headphones can help!',
  },
  {
    situation: 'You stayed up late and yawned all morning.',
    symbol: 'sleepy',
    correctMoodId: 'tired',
    explanation: 'Yawning and heavy eyes mean our body is tired and needs rest.',
  },
  {
    situation: 'You tried three times to open a tight jar and it still will not open.',
    symbol: 'jar',
    correctMoodId: 'frustrated',
    explanation: 'When something will not work, it is normal to feel frustrated and ask for help!',
  },
  {
    situation: 'Your ice cream scoop fell onto the sidewalk.',
    symbol: 'ice cream',
    correctMoodId: 'sad',
    explanation: 'Losing something we were looking forward to can make us feel sad.',
  },
  {
    situation: 'You are snuggled under a warm blanket listening to gentle rain.',
    symbol: 'rain',
    correctMoodId: 'calm',
    explanation: 'Cozy, quiet moments help our body and mind feel calm.',
  },
];

interface AboutMeProfile {
  name: string;
  age: string;
  communicationStyle: string;
  likes: string;
  dislikes: string;
  allergies: string;
  calmingStrategies: string;
  contacts: string;
}

const DEFAULT_ABOUT_ME: AboutMeProfile = {
  name: '',
  age: '',
  communicationStyle: 'I use BridgeAAC on my tablet to speak. Please give me time to tap my words.',
  likes: 'Music, animals, playing games, spending time with family, favorite snacks',
  dislikes: 'Sudden loud noises, being rushed, bright flashing lights',
  allergies: 'None listed yet (tap Edit to add allergies or medications)',
  calmingStrategies: 'Noise-canceling headphones, deep breaths, Calm color mode, a quiet break',
  contacts: 'Mom / Dad / Caregiver (tap Edit to add phone numbers)',
};

interface CaregiverNote {
  id: string;
  category: 'Communication' | 'Sensory & Behavior' | 'Medical & Health' | 'School & Therapy';
  text: string;
  createdAt: number;
}

const DEFAULT_TASK_SYMBOLS: Record<string, string> = Object.fromEntries(
  DEFAULT_PLANNER_TASKS.map((task) => [task.id, task.symbol ?? '']),
);

function symbolImage(word: string): ImageRef | undefined {
  const id = symbolIdForWord(word);
  return id ? `svg:bs-${id}` : undefined;
}

function pictureForTitle(title: string): ImageRef | undefined {
  const whole = resolveIconForButton(title);
  if (whole && !whole.startsWith('badge:') && !whole.startsWith('emoji:')) return whole;
  for (const word of title.toLowerCase().split(/[^\p{L}\p{N}']+/u)) {
    if (word.length < 3) continue;
    const hit = resolveIconForButton(word);
    if (hit && !hit.startsWith('badge:') && !hit.startsWith('emoji:')) return hit;
  }
  return undefined;
}

function taskPicture(task: PlannerTask): ImageRef | undefined {
  const symbol = task.symbol || DEFAULT_TASK_SYMBOLS[task.id];
  return (symbol && symbolImage(symbol)) || pictureForTitle(task.title) || (task.emoji ? `emoji:${task.emoji}` : symbolImage('calendar'));
}

function balancedColumns(count: number): number {
  if (count <= 4) return Math.max(count, 1);
  if (count % 4 === 0) return 4;
  if (count % 3 === 0) return 3;
  return 4;
}

function ToolPicture({ image, size }: { image?: ImageRef; size: number }) {
  if (!image) return null;
  return (
    <span class="tool-picture" style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">
      <ButtonPicture image={image} eager />
    </span>
  );
}

export function ToolsModal() {
  const moods = MOODS.map((m) => ({ ...m, label: t(m.label), spoken: t(m.spoken), tip: t(m.tip), copingSpeech: t(m.copingSpeech) }));
  const scenarios = EMOTION_SCENARIOS.map((sc) => ({ ...sc, situation: t(sc.situation), explanation: t(sc.explanation) }));
  const challenges = SENTENCE_CHALLENGES.map((c) => ({
    ...c,
    prompt: t(c.prompt),
    target: t(c.target.join(' ')).split(' '),
    distractors: c.distractors.map((w) => t(w)),
  }));

  const pictureIndex = useMemo(() => buildPictureIndex(vocab.value), [vocab.value]);
  const boardIsEnglish = (vocab.value?.locale ?? 'en').toLowerCase().startsWith('en');
  const tilePicture = (word: string) =>
    boardIsEnglish ? pictureForWord(word, pictureIndex) : pictureIndex.get(normalizeWord(word));

  const [tab, setTab] = useState<ToolsTab>('planner');

  const [tasks, setTasks] = useState<PlannerTask[]>(DEFAULT_PLANNER_TASKS);
  const [stars, setStars] = useState<number>(0);
  const [rewardGoal, setRewardGoal] = useState<string>(DEFAULT_REWARD);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPeriod, setNewTaskPeriod] = useState<PlannerTask['period']>('Morning');
  const [editingPlan, setEditingPlan] = useState(false);

  const [moodLogs, setMoodLogs] = useState<MoodLogEntry[]>([]);
  const [selectedTrigger, setSelectedTrigger] = useState<string>('With Family');
  const [activeMoodTip, setActiveMoodTip] = useState<MoodDefinition | null>(null);

  const [gameMode, setGameMode] = useState<'sentence' | 'emotion'>('sentence');
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [builtWords, setBuiltWords] = useState<string[]>([]);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [emotionFeedback, setEmotionFeedback] = useState<string | null>(null);
  const [gameStreak, setGameStreak] = useState(0);

  const [aboutMe, setAboutMe] = useState<AboutMeProfile>(DEFAULT_ABOUT_ME);
  const [editingAbout, setEditingAbout] = useState(false);

  const [notes, setNotes] = useState<CaregiverNote[]>([]);
  const [savedPasscode, setSavedPasscode] = useState<string>('');
  const [notesUnlocked, setNotesUnlocked] = useState<boolean>(false);
  const [notesKey, setNotesKey] = useState<DerivedKey | null>(null);
  const [notesEnv, setNotesEnv] = useState<EncryptedEnvelope | null>(null);
  const [notesBusy, setNotesBusy] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [noteCategory, setNoteCategory] = useState<CaregiverNote['category']>('Communication');
  const [noteText, setNoteText] = useState('');
  const [noteFilter, setNoteFilter] = useState<string>('All');

  useEffect(() => {
    void (async () => {
      const [
        savedTasks,
        savedStars,
        savedGoal,
        savedMoods,
        savedAbout,
        savedNotes,
        savedPass,
        savedEnc,
        notesOpen,
      ] = await Promise.all([
          kvGet<PlannerTask[]>('planner_tasks'),
          kvGet<number>('gamified_stars'),
          kvGet<string>('planner_reward_goal'),
          kvGet<MoodLogEntry[]>('mood_logs'),
          kvGet<AboutMeProfile>('about_me_profile'),
          kvGet<CaregiverNote[]>('caregiver_notes'),
          kvGet<string>('caregiver_passcode'),
          kvGet<EncryptedEnvelope>('caregiver_notes_enc'),
          kvGet<boolean>('caregiver_notes_open'),
        ]);
      if (Array.isArray(savedTasks) && savedTasks.length > 0) setTasks(savedTasks);
      if (typeof savedStars === 'number') setStars(savedStars);
      if (savedGoal) setRewardGoal(savedGoal);
      if (Array.isArray(savedMoods)) setMoodLogs(savedMoods);
      if (savedAbout) setAboutMe({ ...DEFAULT_ABOUT_ME, ...savedAbout });
      if (isEncryptedEnvelope(savedEnc)) {
        setNotesEnv(savedEnc);
        setSavedPasscode('encrypted');
        setNotesUnlocked(false);
      } else {
        if (Array.isArray(savedNotes)) setNotes(savedNotes);
        const gate = savedPass || (notesOpen ? '' : settings.value.pin) || '';
        setSavedPasscode(gate);
        setNotesUnlocked(!gate);
      }
    })();
  }, []);

  function close() {
    panel.value = null;
  }

  async function awardStars(delta: number) {
    const next = Math.max(0, stars + delta);
    setStars(next);
    await kvSet('gamified_stars', next);
  }

  const nowIdx = tasks.findIndex((task) => !task.done);
  const nextIdx = nowIdx < 0 ? -1 : tasks.findIndex((task, i) => i > nowIdx && !task.done);

  function spoken(title: string) {
    return t(title).replace(/\s*&\s*/g, ' and ').replace(/\s*\/\s*/g, ' or ');
  }

  function speakNowNext() {
    if (nowIdx < 0) return;
    const now = spoken(tasks[nowIdx].title);
    speakText(nextIdx >= 0 ? t("Now {0}, then {1}.", now, spoken(tasks[nextIdx].title)) : t("Now {0}.", now));
  }

  async function toggleTask(idx: number) {
    const next = tasks.map((t, i) => (i === idx ? { ...t, done: !t.done } : t));
    const item = next[idx];
    setTasks(next);
    await kvSet('planner_tasks', next);
    if (item.done) {
      await awardStars(1);
      speakText(t("Nice work! {0} is done. You earned a star.", spoken(item.title)));
      toast(t("Star earned for \"{0}\"", t(item.title)), 'success');
    } else {
      speakText(spoken(item.title));
    }
  }

  async function moveTask(fromIdx: number, toIdx: number) {
    if (toIdx < 0 || toIdx >= tasks.length || fromIdx === toIdx) return;
    const copy = [...tasks];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setTasks(copy);
    await kvSet('planner_tasks', copy);
  }

  async function handleAddTask(e: Event) {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const item: PlannerTask = {
      id: 'pl-' + Date.now().toString(36),
      title,
      period: newTaskPeriod,
      done: false,
    };
    const next = [...tasks, item];
    setTasks(next);
    await kvSet('planner_tasks', next);
    setNewTaskTitle('');
    toast(t("Added \"{0}\"", title), 'success');
  }

  async function handleDeleteTask(id: string) {
    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    await kvSet('planner_tasks', next);
  }

  async function resetPlannerDay() {
    const next = tasks.map((t) => ({ ...t, done: false }));
    setTasks(next);
    await kvSet('planner_tasks', next);
    toast(t("Schedule reset"), 'info');
  }

  async function handleLogMood(m: MoodDefinition) {
    speakText(m.spoken);
    setActiveMoodTip(m);
    const entry: MoodLogEntry = {
      id: 'm-' + Date.now().toString(36),
      moodId: m.id,
      trigger: selectedTrigger,
      timestamp: Date.now(),
    };
    const next = [entry, ...moodLogs].slice(0, 120);
    setMoodLogs(next);
    await kvSet('mood_logs', next);
    toast(t("Logged mood: {0}", m.label), 'success');
  }

  const currentChallenge = challenges[sentenceIdx % challenges.length];
  const challengeWordPool = (() => {
    const all = [...currentChallenge.target, ...currentChallenge.distractors];
    return all
      .map((w, i) => ({ w, sort: ((i * 7 + sentenceIdx * 3) % 13) }))
      .sort((a, b) => a.sort - b.sort)
      .map((x) => x.w);
  })();

  function handleTapWordTile(word: string) {
    speakText(word);
    if (builtWords.length >= currentChallenge.target.length) return;
    const next = [...builtWords, word];
    setBuiltWords(next);

    if (next.length === currentChallenge.target.length) {
      const isCorrect = next.every(
        (w, idx) => w.toLowerCase() === currentChallenge.target[idx].toLowerCase(),
      );
      if (isCorrect) {
        const fullSentence = currentChallenge.target.join(' ');
        setTimeout(() => {
          speakText(t("Awesome! {0}", fullSentence));
        }, 350);
        void awardStars(2);
        setGameStreak((s) => s + 1);
        toast(t("Correct sentence. +2 stars"), 'success');
      } else {
        setTimeout(() => {
          speakText(t("Almost! Let us try putting the words in order."));
        }, 350);
        setGameStreak(0);
        toast(t("Try again! Tap Clear or use a Hint."), 'info');
      }
    }
  }

  const currentScenario = scenarios[scenarioIdx % scenarios.length];
  const scenarioMoods = moods.filter((m) => scenarios.some((sc) => sc.correctMoodId === m.id));

  function handleGuessEmotion(m: MoodDefinition) {
    if (m.id === currentScenario.correctMoodId) {
      speakText(t("Yes! {0}. {1}", m.label, currentScenario.explanation));
      setEmotionFeedback(t('Correct! {0}', currentScenario.explanation));
      void awardStars(2);
      setGameStreak((s) => s + 1);
      toast(t("Great match. +2 stars"), 'success');
    } else {
      speakText(t("That is {0}. Try another feeling for this story.", m.label));
      setEmotionFeedback(t('Try again! Think about how "{0}" feels.', currentScenario.situation));
    }
  }

  async function saveAboutMeProfile(e: Event) {
    e.preventDefault();
    await kvSet('about_me_profile', aboutMe);
    setEditingAbout(false);
    toast(t("About me saved"), 'success');
  }

  function speakFullAboutMe() {
    const intro = [
      aboutMe.name ? t('Hi, my name is {0}.', aboutMe.name) : t('Hi!'),
      aboutMe.age ? t('I am {0} years old.', aboutMe.age) : '',
      t(aboutMe.communicationStyle),
      aboutMe.likes ? t('Things I love include: {0}.', t(aboutMe.likes)) : '',
      aboutMe.dislikes ? t('Please know that I dislike: {0}.', t(aboutMe.dislikes)) : '',
      aboutMe.allergies ? t('Important medical and allergy note: {0}.', t(aboutMe.allergies)) : '',
      aboutMe.calmingStrategies ? t('What helps me feel calm: {0}.', t(aboutMe.calmingStrategies)) : '',
    ]
      .filter(Boolean)
      .join(' ');
    speakText(intro);
  }

  async function persistNotes(next: CaregiverNote[], key: DerivedKey | null = notesKey) {
    if (key) {
      const env = await encryptJson(next, key);
      setNotesEnv(env);
      await kvSet('caregiver_notes_enc', env);
      await kvSet('caregiver_notes', []);
    } else {
      await kvSet('caregiver_notes', next);
    }
  }

  async function handleSetPasscode(e: Event) {
    e.preventDefault();
    if (notesBusy) return;
    const clean = newPasscode.trim();
    setNotesBusy(true);
    try {
      if (clean) {
        const key = await deriveEncryptionKey(clean);
        await persistNotes(notes, key);
        await kvSet('caregiver_passcode', '');
        await kvSet('caregiver_notes_open', false);
        setNotesKey(key);
        setSavedPasscode('encrypted');
        toast(t("Passcode set. Notes are encrypted now."), 'success');
      } else {
        await kvSet('caregiver_notes', notes);
        await kvSet('caregiver_notes_enc', null);
        await kvSet('caregiver_passcode', '');
        await kvSet('caregiver_notes_open', true);
        setNotesKey(null);
        setNotesEnv(null);
        setSavedPasscode('');
        toast(t("Passcode removed. Notes aren't encrypted anymore."), 'info');
      }
      setNewPasscode('');
      setNotesUnlocked(true);
    } catch {
      toast(t("Couldn't change the passcode in this browser."), 'error');
    } finally {
      setNotesBusy(false);
    }
  }

  async function handleUnlockNotes(e: Event) {
    e.preventDefault();
    if (notesBusy) return;
    const input = passInput.trim();
    const wait = lockoutSeconds('notes');
    if (wait) {
      setPassError(t('Too many tries. Wait {0} seconds.', wait));
      return;
    }
    const fail = () => {
      const locked = recordFailedAttempt('notes');
      setPassInput('');
      setPassError(locked ? t('Too many tries. Wait {0} seconds.', locked) : t("That's not the passcode."));
    };
    setNotesBusy(true);
    try {
      if (notesEnv) {
        const res = await decryptJsonWithPasscode<CaregiverNote[]>(notesEnv, input);
        if (!res) {
          fail();
          return;
        }
        const unlocked = Array.isArray(res.value) ? res.value : [];
        setNotes(unlocked);
        if (keyNeedsUpgrade(res.dk)) {
          const stronger = await deriveEncryptionKey(input);
          await persistNotes(unlocked, stronger);
          setNotesKey(stronger);
        } else {
          setNotesKey(res.dk);
        }
      } else if (savedPasscode) {
        if (!(await verifySecret(input, savedPasscode))) {
          fail();
          return;
        }
        const key = await deriveEncryptionKey(input);
        await persistNotes(notes, key);
        await kvSet('caregiver_passcode', '');
        setNotesKey(key);
        setSavedPasscode('encrypted');
        toast(t("Notes are encrypted with this passcode now."), 'success');
      }
      clearFailedAttempts('notes');
      setNotesUnlocked(true);
      setPassInput('');
      setPassError('');
    } finally {
      setNotesBusy(false);
    }
  }

  function lockNotes() {
    if (notesEnv || notesKey) {
      setNotes([]);
      setNotesKey(null);
    }
    setNotesUnlocked(false);
  }

  async function handleAddNote(e: Event) {
    e.preventDefault();
    const txt = noteText.trim();
    if (!txt) return;
    const item: CaregiverNote = {
      id: 'note-' + Date.now().toString(36),
      category: noteCategory,
      text: txt,
      createdAt: Date.now(),
    };
    const next = [item, ...notes];
    setNotes(next);
    await persistNotes(next);
    setNoteText('');
    toast(t("Note saved"), 'success');
  }

  async function handleDeleteNote(id: string) {
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    await persistNotes(next);
  }

  function exportCaregiverNotes() {
    const lines = [
      `BridgeAAC Caregiver & SLP Observation Log`,
      `Exported: ${new Date().toLocaleString()}`,
      `----------------------------------------`,
      ...notes.map(
        (n) =>
          `[${new Date(n.createdAt).toLocaleString()}] (${n.category})\n${n.text}\n`,
      ),
    ];
    void saveFile('BridgeAAC-Caregiver-Notes.txt', lines.join('\n'), 'text/plain;charset=utf-8').catch(() =>
      toast(t("Couldn't save the notes file."), 'error'),
    );
  }

  const completedTasks = tasks.filter((t) => t.done).length;
  const badgeName =
    stars >= 25
      ? t('AAC Champion')
      : stars >= 10
        ? t('Super Communicator')
        : stars >= 5
          ? t('Routine Explorer')
          : t('Rising Star');

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card modal-lg"
        role="dialog"
        aria-modal="true"
        aria-label={t("Planner, moods, games, about me and notes")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2>{t("Tools")}</h2>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: '#fef08a',
                color: '#713f12',
                fontWeight: 700,
                fontSize: '0.84rem',
                padding: '4px 10px',
                borderRadius: '999px',
                border: '1px solid #facc15',
              }}
            >
              <Icon name="star" size={16} />{t("{0} stars · {1}", stars, badgeName)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
              ×
            </button>
          </div>
        </div>

        <div class="modal-body">
          <div class="tab-strip">
            <button
              type="button"
              class={`tab-btn ${tab === 'planner' ? 'active' : ''}`}
              onClick={() => setTab('planner')}
            >
              {t("Planner")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'mood' ? 'active' : ''}`}
              onClick={() => setTab('mood')}
            >
              {t("Moods")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'games' ? 'active' : ''}`}
              onClick={() => setTab('games')}
            >
              {t("Games")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'aboutme' ? 'active' : ''}`}
              onClick={() => setTab('aboutme')}
            >
              {t("About me")}
            </button>
            <button
              type="button"
              class={`tab-btn ${tab === 'notes' ? 'active' : ''}`}
              onClick={() => setTab('notes')}
            >
              {t("Notes")}
            </button>
          </div>

          {tab === 'planner' && (
            <div class="tools-section">
              <div class="section-box">
                <div class="planner-summary">
                  <div class="planner-progress">
                    <strong>{t("{0} of {1} done today", completedTasks, tasks.length)}</strong>
                    <div class="progress-bar-track planner-track">
                      <div
                        class="progress-bar-fill"
                        style={{
                          width: `${tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <span class="hint">
                      <strong>{t("Reward:")}</strong> {t(rewardGoal)}
                    </span>
                  </div>
                  <button type="button" class="btn secondary sm" onClick={() => void resetPlannerDay()}>
                    {t("Start a new day")}
                  </button>
                </div>
                {nowIdx >= 0 ? (
                  <div class="now-next">
                    <button
                      type="button"
                      class="now-next-card now"
                      onClick={speakNowNext}
                      aria-label={t("Now: {0}", t(tasks[nowIdx].title))}
                    >
                      <span class="now-next-label">{t("Now")}</span>
                      <ToolPicture image={taskPicture(tasks[nowIdx])} size={56} />
                      <span class="now-next-title">{t(tasks[nowIdx].title)}</span>
                    </button>
                    {nextIdx >= 0 && (
                      <>
                        <span class="now-next-arrow" aria-hidden="true">→</span>
                        <button
                          type="button"
                          class="now-next-card"
                          onClick={speakNowNext}
                          aria-label={t("Next: {0}", t(tasks[nextIdx].title))}
                        >
                          <span class="now-next-label">{t("Next")}</span>
                          <ToolPicture image={taskPicture(tasks[nextIdx])} size={56} />
                          <span class="now-next-title">{t(tasks[nextIdx].title)}</span>
                        </button>
                      </>
                    )}
                    <button type="button" class="btn primary now-next-done" onClick={() => void toggleTask(nowIdx)}>
                      {t("Done")}
                    </button>
                  </div>
                ) : tasks.length > 0 ? (
                  <p class="now-next-finished">{t("All done for today!")}</p>
                ) : null}
              </div>

              <div class="section-box">
                <div class="section-head">
                  <strong>{t("Today's plan")}</strong>
                  <button type="button" class="btn secondary sm" aria-pressed={editingPlan} onClick={() => setEditingPlan(!editingPlan)}>
                    {editingPlan ? t("Done Editing") : t("Edit Plan")}
                  </button>
                </div>
                <div class="planner-list">
                  {tasks.map((task, idx) => (
                    <div
                      key={task.id}
                      draggable={editingPlan}
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null) {
                          void moveTask(dragIdx, idx);
                          setDragIdx(null);
                        }
                      }}
                      class={`planner-row${task.done ? ' done' : ''}${idx === nowIdx ? ' now' : ''}`}
                    >
                      <label class="planner-main">
                        <input type="checkbox" checked={task.done} onChange={() => void toggleTask(idx)} />
                        <ToolPicture image={taskPicture(task)} size={36} />
                        <span class="planner-text">
                          <span class="planner-title">{t(task.title)}</span>
                          <span class="vocab-meta">{t(task.period)}</span>
                        </span>
                      </label>
                      <div class="planner-actions">
                        {editingPlan ? (
                          <>
                            <button
                              type="button"
                              class="icon-btn"
                              disabled={idx === 0}
                              onClick={() => void moveTask(idx, idx - 1)}
                              aria-label={t("Move up")}
                              title={t("Move up")}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              class="icon-btn"
                              disabled={idx === tasks.length - 1}
                              onClick={() => void moveTask(idx, idx + 1)}
                              aria-label={t("Move down")}
                              title={t("Move down")}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              class="icon-btn danger"
                              onClick={() => void handleDeleteTask(task.id)}
                              aria-label={t("Remove step")}
                              title={t("Remove step")}
                            >
                              ×
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            class="icon-btn"
                            onClick={() => speakText(spoken(task.title))}
                            aria-label={t("Speak step")}
                            title={t("Speak step")}
                          >
                            <Icon name="speak" size={20} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {editingPlan && (
                  <form class="planner-add" onSubmit={(e) => void handleAddTask(e)}>
                    <strong>{t("Add an activity")}</strong>
                    <div class="inline-row">
                      <ToolPicture image={pictureForTitle(newTaskTitle) ?? symbolImage('calendar')} size={40} />
                      <input
                        type="text"
                        value={newTaskTitle}
                        onInput={(e) => setNewTaskTitle((e.target as HTMLInputElement).value)}
                        placeholder={t("Activity name (e.g. Occupational Therapy)")}
                        aria-label={t("Activity name")}
                        required
                      />
                      <select
                        value={newTaskPeriod}
                        aria-label={t("Time of day")}
                        onChange={(e) =>
                          setNewTaskPeriod((e.target as HTMLSelectElement).value as PlannerTask['period'])
                        }
                      >
                        <option value="Morning">{t("Morning")}</option>
                        <option value="Afternoon">{t("Afternoon")}</option>
                        <option value="Evening">{t("Evening")}</option>
                      </select>
                      <button type="submit" class="btn primary sm">
                        {t("Add")}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'mood' && (
            <div class="tools-section">
              <div class="section-box">
                <strong>{t("How are you feeling?")}</strong>
                <div class="inline-row" style={{ margin: '8px 0 12px', flexWrap: 'wrap' }}>
                  <span class="hint">{t("What is happening around you?")}</span>
                  <select
                    value={selectedTrigger}
                    onChange={(e) => setSelectedTrigger((e.target as HTMLSelectElement).value)}
                  >
                    {MOOD_TRIGGERS.map((tr) => (
                      <option key={tr} value={tr}>
                        {t(tr)}
                      </option>
                    ))}
                  </select>
                </div>

                <div class="choice-grid" style={{ '--cols': balancedColumns(moods.length) }}>
                  {moods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void handleLogMood(m)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '12px 8px',
                        borderRadius: '12px',
                        border: `2px solid ${m.color}`,
                        background: 'var(--bg-msg)',
                        color: 'var(--card-fg)',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                    >
                      <ToolPicture image={symbolImage(m.symbol)} size={48} />
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {activeMoodTip && (
                <div
                  class="section-box"
                  style={{
                    borderLeft: `6px solid ${activeMoodTip.color}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <strong>
                      {activeMoodTip.label}
                    </strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.92rem' }}>{activeMoodTip.tip}</p>
                  </div>
                  <button
                    type="button"
                    class="btn primary sm"
                    onClick={() => speakText(activeMoodTip.copingSpeech)}
                  >
                    <Icon name="speak" size={18} />{t("Speak: \"{0}\"", activeMoodTip.copingSpeech)}
                  </button>
                </div>
              )}

              <div class="section-box">
                <strong>{t("Mood history ({0} check-ins)", moodLogs.length)}</strong>
                {moodLogs.length === 0 ? (
                  <p class="hint" style={{ marginTop: '6px' }}>
                    {t("Tap a feeling above to log it. Your history shows up here.")}
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {moods.map((m) => {
                      const count = moodLogs.filter((l) => l.moodId === m.id).length;
                      if (count === 0) return null;
                      const pct = Math.round((count / moodLogs.length) * 100);
                      return (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ width: '125px', fontWeight: 600, fontSize: '0.88rem' }}>
                            {m.label} ({count})
                          </span>
                          <div
                            style={{
                              flex: 1,
                              height: '14px',
                              background: 'rgba(148, 163, 184, 0.2)',
                              borderRadius: '999px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: m.color,
                                borderRadius: '999px',
                              }}
                            />
                          </div>
                          <span style={{ width: '42px', fontSize: '0.82rem', textAlign: 'right' }}>
                            {pct}%
                          </span>
                        </div>
                      );
                    })}

                    <div class="phrase-list" style={{ marginTop: '8px', maxHeight: '140px' }}>
                      {moodLogs.slice(0, 12).map((entry) => {
                        const m = moods.find((x) => x.id === entry.moodId);
                        return (
                          <div key={entry.id} class="vocab-row">
                            <span>
                              <strong>{m?.label}</strong> ·{' '}
                              <span class="hint">{t(entry.trigger)}</span>
                            </span>
                            <span class="vocab-meta">
                              {new Date(entry.timestamp).toLocaleTimeString([], {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'games' && (
            <div class="tools-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div class="tab-strip">
                  <button
                    type="button"
                    class={`tab-btn ${gameMode === 'sentence' ? 'active' : ''}`}
                    onClick={() => setGameMode('sentence')}
                  >
                    {t("Sentence Builder")}
                  </button>
                  <button
                    type="button"
                    class={`tab-btn ${gameMode === 'emotion' ? 'active' : ''}`}
                    onClick={() => setGameMode('emotion')}
                  >
                    {t("Emotion Match")}
                  </button>
                </div>
                <span class="hint" style={{ fontWeight: 700 }}>
                  {t("Streak: {0}", gameStreak)}
                </span>
              </div>

              {gameMode === 'sentence' ? (
                <div class="section-box" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div class="tool-heading">
                      <ToolPicture image={symbolImage(currentChallenge.symbol)} size={48} />
                      <strong style={{ fontSize: '1.05rem' }}>
                        {t("Goal: {0}", currentChallenge.prompt)}
                      </strong>
                    </div>
                    <button
                      type="button"
                      class="btn secondary sm"
                      onClick={() => speakText(currentChallenge.target.join(' '))}
                    >
                      <Icon name="speak" size={18} />{t("Hear the sentence")}
                    </button>
                  </div>

                  <div
                    style={{
                      minHeight: '58px',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      border: '2px dashed var(--border-subtle)',
                      background: 'var(--bg-msg)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {builtWords.length === 0 ? (
                      <span class="hint">{t("Tap the words below in order to build the sentence.")}</span>
                    ) : (
                      builtWords.map((w, idx) => (
                        <span
                          key={idx}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '8px',
                            background: 'var(--accent)',
                            color: '#fff',
                            fontWeight: 700,
                          }}
                        >
                          {w}
                        </span>
                      ))
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {challengeWordPool.map((w, idx) => (
                      <button
                        key={`${w}-${idx}`}
                        type="button"
                        class="btn secondary word-tile"
                        onClick={() => handleTapWordTile(w)}
                      >
                        <span class="word-tile-picture" aria-hidden="true">
                          <ToolPicture image={tilePicture(w)} size={44} />
                        </span>
                        <span>{w}</span>
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                    <button
                      type="button"
                      class="btn secondary sm"
                      onClick={() => setBuiltWords([])}
                    >
                      {t("Clear Tiles")}
                    </button>
                    <button
                      type="button"
                      class="btn secondary sm"
                      onClick={() => {
                        const nextWord = currentChallenge.target[builtWords.length];
                        if (nextWord) {
                          speakText(nextWord);
                          toast(t("Hint: Next word is \"{0}\"", nextWord), 'info');
                        }
                      }}
                    >
                      {t("Hint")}
                    </button>
                    <button
                      type="button"
                      class="btn primary sm"
                      onClick={() => {
                        setBuiltWords([]);
                        setSentenceIdx((i) => i + 1);
                      }}
                    >
                      {t("Next Sentence →")}
                    </button>
                  </div>
                </div>
              ) : (
                <div class="section-box" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <div class="tool-heading">
                      <ToolPicture image={symbolImage(currentScenario.symbol) ?? pictureForTitle(currentScenario.symbol)} size={52} />
                      <strong style={{ fontSize: '1.05rem' }}>{currentScenario.situation}</strong>
                    </div>
                    <button
                      type="button"
                      class="btn secondary sm"
                      onClick={() => speakText(currentScenario.situation)}
                    >
                      <Icon name="speak" size={18} />{t("Read the story aloud")}
                    </button>
                  </div>

                  {emotionFeedback && (
                    <div class="alert-box success" style={{ margin: 0 }}>
                      {emotionFeedback}
                    </div>
                  )}

                  <div class="choice-grid" style={{ '--cols': balancedColumns(scenarioMoods.length) }}>
                    {scenarioMoods.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleGuessEmotion(m)}
                        style={{
                          padding: '12px',
                          borderRadius: '12px',
                          border: `2px solid ${m.color}`,
                          background: 'var(--bg-msg)',
                          color: 'var(--card-fg)',
                          cursor: 'pointer',
                          fontWeight: 700,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <ToolPicture image={symbolImage(m.symbol)} size={44} />
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <button
                      type="button"
                      class="btn primary sm"
                      onClick={() => {
                        setEmotionFeedback(null);
                        setScenarioIdx((i) => i + 1);
                      }}
                    >
                      {t("Next Story →")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'aboutme' && (
            <div class="tools-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <strong>{t("About me")}</strong>
                  <p class="hint" style={{ margin: '2px 0 0' }}>
                    {t("A quick page for teachers, nurses and sitters: likes, dislikes, allergies and how I communicate.")}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    class="btn primary sm"
                    onClick={() => speakFullAboutMe()}
                  >
                    <Icon name="speak" size={18} />{t("Speak Full Intro")}
                  </button>
                  <button
                    type="button"
                    class="btn secondary sm"
                    onClick={() => setEditingAbout(!editingAbout)}
                  >
                    {editingAbout ? t("Cancel Edit") : t("Edit profile")}
                  </button>
                </div>
              </div>

              {editingAbout ? (
                <form class="section-box" onSubmit={(e) => void saveAboutMeProfile(e)}>
                  <div class="inline-row">
                    <label class="field" style={{ flex: 1 }}>
                      <span>{t("My Name / Nickname")}</span>
                      <input
                        type="text"
                        value={aboutMe.name}
                        onInput={(e) =>
                          setAboutMe({ ...aboutMe, name: (e.target as HTMLInputElement).value })
                        }
                      />
                    </label>
                    <label class="field" style={{ maxWidth: '140px' }}>
                      <span>{t("Age")}</span>
                      <input
                        type="text"
                        value={aboutMe.age}
                        onInput={(e) =>
                          setAboutMe({ ...aboutMe, age: (e.target as HTMLInputElement).value })
                        }
                      />
                    </label>
                  </div>
                  <label class="field" style={{ marginTop: '8px' }}>
                    <span>{t("How I Communicate")}</span>
                    <input
                      type="text"
                      value={t(aboutMe.communicationStyle)}
                      onInput={(e) =>
                        setAboutMe({
                          ...aboutMe,
                          communicationStyle: (e.target as HTMLInputElement).value,
                        })
                      }
                    />
                  </label>
                  <label class="field" style={{ marginTop: '8px' }}>
                    <span>{t("Things I Love (Likes & Favorites)")}</span>
                    <input
                      type="text"
                      value={t(aboutMe.likes)}
                      onInput={(e) =>
                        setAboutMe({ ...aboutMe, likes: (e.target as HTMLInputElement).value })
                      }
                    />
                  </label>
                  <label class="field" style={{ marginTop: '8px' }}>
                    <span>{t("Things That Bother Me (Dislikes & Sensory Triggers)")}</span>
                    <input
                      type="text"
                      value={t(aboutMe.dislikes)}
                      onInput={(e) =>
                        setAboutMe({ ...aboutMe, dislikes: (e.target as HTMLInputElement).value })
                      }
                    />
                  </label>
                  <label class="field" style={{ marginTop: '8px' }}>
                    <span>{t("Allergies & Medical Information")}</span>
                    <input
                      type="text"
                      value={t(aboutMe.allergies)}
                      onInput={(e) =>
                        setAboutMe({ ...aboutMe, allergies: (e.target as HTMLInputElement).value })
                      }
                    />
                  </label>
                  <label class="field" style={{ marginTop: '8px' }}>
                    <span>{t("What Helps Me Calm Down")}</span>
                    <input
                      type="text"
                      value={t(aboutMe.calmingStrategies)}
                      onInput={(e) =>
                        setAboutMe({
                          ...aboutMe,
                          calmingStrategies: (e.target as HTMLInputElement).value,
                        })
                      }
                    />
                  </label>
                  <label class="field" style={{ marginTop: '8px' }}>
                    <span>{t("Family & Emergency Contacts")}</span>
                    <input
                      type="text"
                      value={t(aboutMe.contacts)}
                      onInput={(e) =>
                        setAboutMe({ ...aboutMe, contacts: (e.target as HTMLInputElement).value })
                      }
                    />
                  </label>
                  <div style={{ marginTop: '12px' }}>
                    <button type="submit" class="btn primary">
                      {t("Save About Me")}
                    </button>
                  </div>
                </form>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '10px',
                  }}
                >
                  <div class="section-box">
                    <div class="about-card-head">
                      <strong>{t("Who I am")}</strong>
                      <button
                        type="button"
                        class="sm-btn about-speak"
                        onClick={() =>
                          speakText(
                            `${aboutMe.name ? t('My name is {0}.', aboutMe.name) : ''} ${t(aboutMe.communicationStyle)}`,
                          )
                        }
                      >
                        <Icon name="speak" size={18} />{t("Speak")}
                      </button>
                    </div>
                    <p class="about-card-text">
                      {aboutMe.name && (
                        <>
                          <strong>{t("Name:")}</strong> {aboutMe.name}{' '}
                          {aboutMe.age ? `(${aboutMe.age})` : ''}
                          <br />
                        </>
                      )}
                      {t(aboutMe.communicationStyle)}
                    </p>
                  </div>

                  <div
                    class="section-box"
                    style={{ borderColor: 'rgba(220, 38, 38, 0.45)', background: 'rgba(254, 226, 226, 0.2)' }}
                  >
                    <div class="about-card-head">
                      <strong>{t("Allergies and medical")}</strong>
                      <button
                        type="button"
                        class="sm-btn about-speak"
                        onClick={() => speakText(t("Allergies and medical needs: {0}", aboutMe.allergies))}
                      >
                        <Icon name="speak" size={18} />{t("Speak")}
                      </button>
                    </div>
                    <p class="about-card-text">{t(aboutMe.allergies)}</p>
                  </div>

                  <div class="section-box">
                    <div class="about-card-head">
                      <strong>{t("Things I like")}</strong>
                      <button
                        type="button"
                        class="sm-btn about-speak"
                        onClick={() => speakText(t("Things I love include {0}", aboutMe.likes))}
                      >
                        <Icon name="speak" size={18} />{t("Speak")}
                      </button>
                    </div>
                    <p class="about-card-text">{t(aboutMe.likes)}</p>
                  </div>

                  <div class="section-box">
                    <div class="about-card-head">
                      <strong>{t("Things I don't like")}</strong>
                      <button
                        type="button"
                        class="sm-btn about-speak"
                        onClick={() => speakText(t("Things that bother me include {0}", aboutMe.dislikes))}
                      >
                        <Icon name="speak" size={18} />{t("Speak")}
                      </button>
                    </div>
                    <p class="about-card-text">{t(aboutMe.dislikes)}</p>
                  </div>

                  <div class="section-box">
                    <div class="about-card-head">
                      <strong>{t("What helps me calm down")}</strong>
                      <button
                        type="button"
                        class="sm-btn about-speak"
                        onClick={() => speakText(t("What helps me feel calm: {0}", aboutMe.calmingStrategies))}
                      >
                        <Icon name="speak" size={18} />{t("Speak")}
                      </button>
                    </div>
                    <p class="about-card-text">
                      {t(aboutMe.calmingStrategies)}
                    </p>
                  </div>

                  <div class="section-box">
                    <strong>{t("Contacts")}</strong>
                    <p class="about-card-text">{t(aboutMe.contacts)}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'notes' && (
            <div class="tools-section">
              {!notesUnlocked ? (
                <form
                  class="section-box"
                  onSubmit={(e) => void handleUnlockNotes(e)}
                  style={{ maxWidth: '400px' }}
                >
                  <strong>{t("Caregiver notes are locked")}</strong>
                  <p class="hint" style={{ margin: '4px 0 10px' }}>
                    {t("Enter the passcode to open them.")}
                  </p>
                  <div class="inline-row">
                    <input
                      type="password"
                      placeholder={t("Passcode")}
                      value={passInput}
                      onInput={(e) => {
                        setPassInput((e.target as HTMLInputElement).value);
                        setPassError('');
                      }}
                      autoFocus
                    />
                    <button type="submit" class="btn primary sm" disabled={notesBusy}>
                      {notesBusy ? t("Unlocking…") : t("Unlock")}
                    </button>
                  </div>
                  {passError && (
                    <p class="alert-box error" style={{ marginTop: '8px' }}>
                      {passError}
                    </p>
                  )}
                </form>
              ) : (
                <>
                  <div class="section-box">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <strong>{t("Caregiver notes")}</strong>
                        <p class="hint" style={{ margin: '2px 0 0' }}>
                          {t("Private, dated notes for parents, teachers and therapists.")}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {savedPasscode && (
                          <button
                            type="button"
                            class="btn secondary sm"
                            onClick={lockNotes}
                          >
                            {t("Lock")}
                          </button>
                        )}
                        {notes.length > 0 && (
                          <button
                            type="button"
                            class="btn secondary sm"
                            onClick={() => exportCaregiverNotes()}
                          >
                            {t("Export (.txt)")}
                          </button>
                        )}
                      </div>
                    </div>

                    <form
                      class="inline-row"
                      style={{ marginTop: '10px', flexWrap: 'wrap' }}
                      onSubmit={(e) => void handleSetPasscode(e)}
                    >
                      <input
                        type="password"
                        placeholder={
                          savedPasscode
                            ? t("New passcode (blank to remove)")
                            : t("Set a passcode")
                        }
                        value={newPasscode}
                        onInput={(e) => setNewPasscode((e.target as HTMLInputElement).value)}
                        style={{ maxWidth: '280px' }}
                      />
                      <button type="submit" class="btn secondary sm" disabled={notesBusy}>
                        {savedPasscode ? t("Update Passcode") : t("Set Passcode")}
                      </button>
                    </form>
                    <p class="hint" style={{ margin: '8px 0 0' }}>
                      {savedPasscode
                        ? t("Notes are encrypted with your passcode. ")
                        : t("Notes aren't encrypted yet. Set a passcode to lock and encrypt them. ")}
                      {t("Use 8 or more characters if you can. If you forget it, the notes can't be recovered.")}
                    </p>
                  </div>

                  <form class="section-box" onSubmit={(e) => void handleAddNote(e)}>
                    <strong>{t("New note")}</strong>
                    <div class="inline-row" style={{ marginTop: '8px', flexWrap: 'wrap' }}>
                      <select
                        value={noteCategory}
                        onChange={(e) =>
                          setNoteCategory(
                            (e.target as HTMLSelectElement).value as CaregiverNote['category'],
                          )
                        }
                      >
                        <option value="Communication">{t("Communication")}</option>
                        <option value="Sensory & Behavior">{t("Sensory & Behavior")}</option>
                        <option value="Medical & Health">{t("Medical & Health")}</option>
                        <option value="School & Therapy">{t("School & Therapy")}</option>
                      </select>
                      <input
                        type="text"
                        placeholder={t("Write observation note...")}
                        value={noteText}
                        onInput={(e) => setNoteText((e.target as HTMLInputElement).value)}
                        style={{ flex: 1, minWidth: '220px' }}
                        required
                      />
                      <button type="submit" class="btn primary sm">
                        {t("Save Note")}
                      </button>
                    </div>
                  </form>

                  <div class="section-box">
                    <div class="section-head">
                      <strong>{t("Saved notes")}</strong>
                      {notes.length > 0 && (
                        <select
                          aria-label={t("Filter by category:")}
                          value={noteFilter}
                          onChange={(e) => setNoteFilter((e.target as HTMLSelectElement).value)}
                        >
                          <option value="All">{t("All Categories ({0})", notes.length)}</option>
                          <option value="Communication">{t("Communication")}</option>
                          <option value="Sensory & Behavior">{t("Sensory & Behavior")}</option>
                          <option value="Medical & Health">{t("Medical & Health")}</option>
                          <option value="School & Therapy">{t("School & Therapy")}</option>
                        </select>
                      )}
                    </div>
                  <div class="phrase-list" style={{ maxHeight: '320px' }}>
                    {notes.filter((n) => noteFilter === 'All' || n.category === noteFilter).length ===
                    0 ? (
                      <p class="hint">{t("No caregiver notes recorded yet.")}</p>
                    ) : (
                      notes
                        .filter((n) => noteFilter === 'All' || n.category === noteFilter)
                        .map((n) => (
                          <div key={n.id} class="vocab-row">
                            <div class="vocab-info">
                              <div class="vocab-title">
                                <span class="active-pill">{t(n.category)}</span>
                                <span class="vocab-meta">
                                  {new Date(n.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <div style={{ marginTop: '4px' }}>{n.text}</div>
                            </div>
                            <button
                              type="button"
                              class="sm-btn danger-text"
                              onClick={() => void handleDeleteNote(n.id)}
                            >
                              {t("Delete")}
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
