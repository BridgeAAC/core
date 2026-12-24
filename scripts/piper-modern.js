const TASHKEEL_FILE = "libtashkeel-model.onnx";
const TASHKEEL_URL = "https://voices.bridgeaac.org/tashkeel/" + TASHKEEL_FILE;
const TASHKEEL_INPUT = {"_":0," ":1,"#":2,"!":3,"\"":4,"(":5,")":6,"-":7,".":8,"/":9,":":10,"[":11,"]":12,"«":13,"»":14,"،":15,"؛":16,"؟":17,"ء":18,"آ":19,"أ":20,"ؤ":21,"إ":22,"ئ":23,"ا":24,"ب":25,"ة":26,"ت":27,"ث":28,"ج":29,"ح":30,"خ":31,"د":32,"ذ":33,"ر":34,"ز":35,"س":36,"ش":37,"ص":38,"ض":39,"ط":40,"ظ":41,"ع":42,"غ":43,"ف":44,"ق":45,"ك":46,"ل":47,"م":48,"ن":49,"ه":50,"و":51,"ى":52,"ي":53};
const TASHKEEL_HINT = {"_":0,"":1,"\u064B":2,"\u064C":3,"\u064D":4,"\u064E":5,"\u064F":6,"\u0650":7,"\u064B\u0651":8,"\u064C\u0651":9,"\u064D\u0651":10,"\u064E\u0651":11,"\u064F\u0651":12,"\u0650\u0651":13,"\u0652":14,"\u0651":15};
const TASHKEEL_TARGET = ["", "", "\u064B", "\u064C", "\u064D", "\u064E", "\u064F", "\u0650", "\u064B\u0651", "\u064C\u0651", "\u064D\u0651", "\u064E\u0651", "\u064F\u0651", "\u0650\u0651", "\u0652"];
const ARABIC_MARKS = new Set(["\u0652", "\u0651", "\u064E", "\u064F", "\u0650", "\u064B", "\u064C", "\u064D"]);
const ARABIC_DIGITS = new Set("0123456789\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669");
const ARABIC_PAUSE = /[.!?\u061F\u060C\u061B,:;]+$/u;
let tashkeelSession = null;

function voiceIsModern(config) {
  return config.phoneme_type === "pinyin" || Array.isArray(config.vowel_clusters);
}

function extraFilesForVoice(config) {
  return config && voiceIsModern(config) && config.espeak && config.espeak.voice === "ar" ? [TASHKEEL_URL] : [];
}

function tashkeelHint(marks) {
  if (marks in TASHKEEL_HINT) return TASHKEEL_HINT[marks];
  const flipped = marks.length === 2 ? marks[1] + marks[0] : "";
  return flipped in TASHKEEL_HINT ? TASHKEEL_HINT[flipped] : TASHKEEL_HINT[""];
}

async function addArabicVowels(text, ort) {
  const kept = [];
  const skipped = new Set();
  for (const ch of text) {
    if (ch in TASHKEEL_INPUT || ARABIC_MARKS.has(ch)) kept.push(ch);
    else if (ARABIC_DIGITS.has(ch)) kept.push("#");
    else skipped.add(ch);
  }
  while (kept.length && ARABIC_MARKS.has(kept[0])) kept.shift();
  const letters = [];
  const hints = [];
  let pending = "";
  for (const ch of [...kept, " "]) {
    if (ARABIC_MARKS.has(ch)) {
      pending += ch;
    } else {
      letters.push(ch);
      hints.push(pending);
      pending = "";
    }
  }
  letters.pop();
  hints.shift();
  if (!letters.length) return text;
  if (!tashkeelSession) {
    const file = await f(TASHKEEL_URL);
    tashkeelSession = await ort.InferenceSession.create(await file.arrayBuffer(), { executionProviders: ["wasm"] });
  }
  const n = letters.length;
  const result = await tashkeelSession.run({
    char_inputs: new ort.Tensor("int64", BigInt64Array.from(letters, (c) => BigInt(TASHKEEL_INPUT[c])), [1, n]),
    diac_inputs: new ort.Tensor("int64", BigInt64Array.from(hints, (h) => BigInt(tashkeelHint(h))), [1, n]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(n)]), [1])
  });
  const marks = Array.from(result[tashkeelSession.outputNames[0]].data, Number)
    .filter((id) => id !== 0)
    .map((id) => TASHKEEL_TARGET[id] || "");
  let k = 0;
  let out = "";
  for (const ch of text) {
    if (ARABIC_MARKS.has(ch)) continue;
    out += ch;
    if (!skipped.has(ch)) out += marks[k++] || "";
  }
  return out;
}

function arabicPausalForm(text) {
  const parts = text.split(/(\s+)/u);
  for (let i = 0; i < parts.length; i++) {
    const word = parts[i];
    if (!word.trim()) continue;
    const last = !parts.slice(i + 1).join("").trim();
    if (!last && !ARABIC_PAUSE.test(word)) continue;
    parts[i] = word
      .replace(/\u064B(?=\u0627?[.!?\u061F\u060C\u061B,:;]*$)/u, "")
      .replace(/[\u064B-\u0650]+(?=[.!?\u061F\u060C\u061B,:;]*$)/u, "");
  }
  return parts.join("");
}

function mergeVowelClusters(phonemes, clusters) {
  if (!clusters || !clusters.length) return phonemes;
  const known = new Set(clusters.map((c) => c.join("\u0000")));
  const longest = Math.max(...clusters.map((c) => c.length));
  const out = [];
  let i = 0;
  while (i < phonemes.length) {
    let size = 0;
    for (let n = Math.min(longest, phonemes.length - i); n > 1; n--) {
      if (known.has(phonemes.slice(i, i + n).join("\u0000"))) {
        size = n;
        break;
      }
    }
    if (size) {
      out.push(phonemes.slice(i, i + size).join(""));
      i += size;
    } else {
      out.push(phonemes[i]);
      i++;
    }
  }
  return out;
}

function espeakPhonemesToIds(phonemes, map) {
  const ids = [...map["^"], ...map["_"]];
  for (const p of phonemes) {
    if (!map[p]) continue;
    ids.push(...map[p], ...map["_"]);
  }
  ids.push(...map["$"]);
  return ids;
}

const PINYIN_INITIALS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"];
const PINYIN_GROUP_END = new Set(["1", "2", "3", "4", "5", "\u3002", "\uFF1F", "\uFF01", ".", "?", "!", "\u2014", "\u2026", "\u3001", "\uFF0C", "\uFF1A", "\uFF1B", ",", ":", ";", " "]);
const ZH_DIGITS = "零一二三四五六七八九";

function chineseNumber(digits) {
  const value = Number(digits);
  if (!Number.isSafeInteger(value) || value >= 100000000) {
    return Array.from(digits, (d) => ZH_DIGITS[Number(d)]).join("");
  }
  if (value === 0) return ZH_DIGITS[0];
  const fourDigits = (n) => {
    const units = ["", "十", "百", "千"];
    let out = "";
    let zero = false;
    for (let u = 3; u >= 0; u--) {
      const d = Math.floor(n / 10 ** u) % 10;
      if (d === 0) {
        zero = out.length > 0;
        continue;
      }
      if (zero) out += ZH_DIGITS[0];
      zero = false;
      out += ZH_DIGITS[d] + units[u];
    }
    return out;
  };
  const high = Math.floor(value / 10000);
  const low = value % 10000;
  let out = high ? fourDigits(high) + "万" : "";
  if (low) out += (high && low < 1000 ? ZH_DIGITS[0] : "") + fourDigits(low);
  return out.replace(/^一十/u, "十");
}

async function pinyinIds(text, map) {
  const { pinyin } = await import("pinyin-pro");
  const prepared = text.replace(/["\u201C\u201D]/gu, "").replace(/\d+/gu, (m) => chineseNumber(m));
  const syllables = pinyin(prepared, { toneType: "num", type: "array", v: true, nonZh: "consecutive" });
  const phonemes = [];
  for (const syl of syllables) {
    const match = /^([a-zv]+?)([0-5])$/u.exec(syl);
    if (!match) {
      for (const ch of syl) if (map[ch]) phonemes.push(ch);
      continue;
    }
    const base = match[1];
    const tone = match[2] === "0" ? "5" : match[2];
    const initial = PINYIN_INITIALS.find((c) => base.startsWith(c)) || "";
    let final = base.slice(initial.length);
    if (final === "ve" && !map.ve) final = "ue";
    if (!map[final]) continue;
    phonemes.push(initial || "\u00D8", final, tone);
  }
  const ids = [...map["^"]];
  for (const p of phonemes) {
    if (!map[p]) continue;
    ids.push(...map[p]);
    if (PINYIN_GROUP_END.has(p)) ids.push(...map["_"]);
  }
  ids.push(...map["$"]);
  return ids;
}

async function prepareModernText(text, config, ort) {
  const voice = config.espeak && config.espeak.voice;
  if (voice === "hi") return text.replace(/[\u0964\u0965]/gu, ".");
  if (voice === "ar") {
    try {
      return arabicPausalForm(await addArabicVowels(text, ort));
    } catch (error) {
      console.warn("Arabic vowels unavailable", error);
    }
  }
  return text;
}
