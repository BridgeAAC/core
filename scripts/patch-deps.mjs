import fs from 'node:fs';

const pinnedFiles = Object.fromEntries(
  fs.readFileSync('voices-server/files.tsv', 'utf8').trim().split('\n')
    .map((line) => line.split('\t'))
    .filter(([, , path]) => /[.](onnx|json|wasm|data)$/.test(path))
    .map(([sha, size, path, url]) => [path.split('/').at(-1), { sha, size: Number(size), path, url }]),
);

const voiceDownloads = JSON.parse(fs.readFileSync('src/engine/voice-downloads.json', 'utf8'));
const modernPiper = fs.readFileSync('scripts/piper-modern.js', 'utf8');

try {
  const espeakPath = 'node_modules/mespeak/src/ESpeak.js';
  const buf = fs.readFileSync(espeakPath);
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    fs.writeFileSync(espeakPath, buf.toString('latin1'), 'utf8');
  }
} catch {}

try {
  const mespeakPath = 'node_modules/mespeak/src/index.js';
  const code = fs.readFileSync(mespeakPath, 'utf8');
  const unload = "window.addEventListener('unload', unloadHandler, false);";
  if (code.includes(unload)) {
    fs.writeFileSync(
      mespeakPath,
      code.replace(unload, "window.addEventListener('pagehide', function (event) { if (!event.persisted) unloadHandler(event); }, false);"),
    );
  }
} catch {}

try {
  const ortPath = 'node_modules/onnxruntime-web/dist/esm/ort.min.js';
  let ortCode = fs.readFileSync(ortPath, 'utf8');
  let changed = false;
  const failCheck = 'if(Np)throw new Error("previous call to \'initializeWebAssembly()\' failed.");';
  if (ortCode.includes(failCheck)) {
    ortCode = ortCode.replace(failCheck, 'if(Np){Np=!1;}');
    changed = true;
  }
  const callSite = 'w(v).then(S=>{So=!1,ia=!0,oa=S,d()}';
  const wasmHook = 'if(a.wasmBinary){v.wasmBinary=a.wasmBinary;v.instantiateWasm=(imp,cb)=>{WebAssembly.instantiate(a.wasmBinary,imp).then(res=>cb(res.instance||res,res.module)).catch(T);return{}}}w(v).then(S=>{So=!1,ia=!0,oa=S,d()}';
  if (ortCode.includes(callSite) && !ortCode.includes('v.instantiateWasm=(imp,cb)=>')) {
    ortCode = ortCode.replace(callSite, wasmHook);
    changed = true;
  }
  for (const evalCall of [
    'var mod=eval("quire".replace(/^/,"re"))(moduleName);',
    'var mod=(0,eval)("quire".replace(/^/,"re"))(moduleName);',
  ]) {
    if (ortCode.includes(evalCall)) {
      ortCode = ortCode.replace(evalCall, 'var mod=null;');
      changed = true;
    }
  }
  if (changed) {
    fs.writeFileSync(ortPath, ortCode, 'utf8');
  }
} catch {}

try {
  const vitsPath = 'node_modules/@diffusionstudio/vits-web/dist/vits-web.js';
  const code = fs.readFileSync(vitsPath, 'utf8');
    const idbMarker = code.indexOf('const IDB_NAME = "bridgeaac_piper_files";');
    const fnMarker = code.indexOf('async function p(e, m)');
    const markerIndex = idbMarker !== -1 ? idbMarker : fnMarker;
    if (markerIndex !== -1) {
      const prefix = code.slice(0, markerIndex);
      const replacement = `const IDB_NAME = "bridgeaac_piper_files";
const IDB_STORE = "files";
const pinnedFiles = ${JSON.stringify(pinnedFiles)};
let idbPromise = null;
const configJsonCache = new Map();
const swiftDownloadCallbacks = new Map();
let swiftDownloadSeq = 0;

if (typeof window !== "undefined") {
  window.__bridgeOnPiperDownload = (payload) => {
    if (!payload || !payload.reqId) return;
    const cb = swiftDownloadCallbacks.get(payload.reqId);
    if (cb) {
      swiftDownloadCallbacks.delete(payload.reqId);
      cb(payload);
    }
  };
}

function hasSwiftBridge() {
  return typeof window !== "undefined" && Boolean(window.webkit?.messageHandlers?.bridgeSwift?.postMessage);
}

function openPiperDb() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("No IndexedDB"));
  if (!idbPromise) {
    idbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        idbPromise = null;
        reject(req.error);
      };
    });
  }
  return idbPromise;
}

function minValidSize(name) {
  if (name.endsWith(".onnx")) return 1000000;
  if (name.endsWith(".data")) return 10000000;
  if (name.endsWith(".wasm")) return 100000;
  if (name.endsWith(".json")) return 50;
  return 16;
}

function mimeForName(name) {
  if (name.endsWith(".wasm")) return "application/wasm";
  if (name.endsWith(".json")) return "application/json";
  return "application/octet-stream";
}

function fallbackUrlsFor(url) {
  const urls = [];
  const fileName = url.split("/").at(-1) || "";
  let customMirror = "";
  try {
    if (typeof localStorage !== "undefined") {
      customMirror = (localStorage.getItem("bridgeaac.voice_mirror_url") || "").trim();
    }
  } catch {}
  const pinned = pinnedFiles[fileName];
  if (pinned) {
    const mirror = customMirror.replace(/\\/+$/, "");
    return [...new Set([
      ...(mirror ? [mirror + "/" + pinned.path, mirror + "/" + fileName] : []),
      "https://voices.bridgeaac.org/" + pinned.path,
      pinned.url
    ])];
  }
  const mirrors = [customMirror, "https://voices.bridgeaac.org"].filter(Boolean);
  for (const mirror of [...new Set(mirrors.map((m) => m.replace(/\\/+$/, "")))]) {
    if (url.includes("huggingface.co/diffusionstudio/piper-voices/resolve/main/")) {
      const rel = url.split("piper-voices/resolve/main/")[1];
      if (rel) urls.push(\`\${mirror}/\${rel}\`);
    }
    urls.push(\`\${mirror}/\${fileName}\`);
  }
  urls.push(url);
  const httpsProto = ["https", "://"].join("");
  if (url.includes("huggingface.co/diffusionstudio/piper-voices/resolve/main/")) {
    urls.push(
      url.replace(
        "huggingface.co/diffusionstudio/piper-voices/resolve/main/",
        "huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/"
      )
    );
    urls.push(
      url.replace(
        "huggingface.co/diffusionstudio/piper-voices/resolve/main/",
        "huggingface.co/rhasspy/piper-voices/resolve/main/"
      )
    );
    urls.push(
      url.replace(
        httpsProto + "huggingface.co/diffusionstudio/piper-voices/resolve/main/",
        httpsProto + "raw.githubusercontent.com/rhasspy/piper-voices/v1.0.0/"
      )
    );
  } else if (url.includes("cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/")) {
    urls.push(
      url.replace(
        "cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/",
        "cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/"
      )
    );
    urls.push(
      url.replace(
        "cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/",
        "unpkg.com/onnxruntime-web@1.18.0/dist/"
      )
    );
  } else if (url.includes("cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/")) {
    urls.push(
      url.replace(
        "cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/",
        "unpkg.com/@diffusionstudio/piper-wasm@1.0.0/"
      )
    );
  }
  return urls;
}

async function p(e, m) {
  const name = e.split("/").at(-1);
  const mime = mimeForName(name);
  const blob = m instanceof Blob ? m : new Blob([m], { type: mime });
  if (blob.size < minValidSize(name)) {
    throw new Error("Incomplete voice file: " + name);
  }
  if (hasSwiftBridge()) return;
  try {
    const db = await openPiperDb();
    const bytes = await blob.arrayBuffer();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(bytes, name);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return;
  } catch (error) {
    console.warn("Could not save voice in IndexedDB", error);
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper", { create: true });
    const file = await dir.getFileHandle(name, { create: true });
    const writer = await file.createWritable();
    await writer.write(blob);
    await writer.close();
  } catch (error) {
    throw new Error("Could not save the voice on this device. Free some storage and try again.", { cause: error });
  }
}

async function R(e) {
  const o = e.split("/").at(-1);
  configJsonCache.delete(o);
  if (hasSwiftBridge()) {
    try {
      window.webkit.messageHandlers.bridgeSwift.postMessage({
        action: "deletePiperFile",
        filename: o
      });
    } catch {}
  }
  try {
    const db = await openPiperDb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(o);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.getDirectory) {
      const n = await (await navigator.storage.getDirectory()).getDirectoryHandle("piper");
      await (await n.getFileHandle(o)).remove();
    }
  } catch {}
}

async function D(e) {
  const o = e.split("/").at(-1);
  const minBytes = minValidSize(o);
  const mime = mimeForName(o);
  if (hasSwiftBridge()) {
    try {
      const resp = await fetch(\`/__piper_cache__/\${encodeURIComponent(o)}\`);
      if (resp.ok) {
        const ab = await resp.arrayBuffer();
        if (ab.byteLength >= minBytes) {
          const blob = new Blob([ab], { type: mime });
          return blob;
        }
      }
    } catch {}
  }
  try {
    const db = await openPiperDb();
    const val = await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(o);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    });
    if (val instanceof ArrayBuffer && val.byteLength >= minBytes) {
      const blob = new Blob([val], { type: mime });
      return blob;
    }
    if (val instanceof Blob && val.size >= minBytes) {
      const blob = val;
      return blob;
    }
  } catch {}
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper");
    const file = await (await dir.getFileHandle(o)).getFile();
    if (file.size >= minBytes) return file;
  } catch {}
}

const downloadableVoices = new Set(${JSON.stringify(voiceDownloads)});
async function S(e, m) {
  const fileName = e.split("/").at(-1);
  const model = fileName.match(/^(.+)[.]onnx(?:[.]json)?$/);
  if (model && !downloadableVoices.has(model[1]) && fileName !== TASHKEEL_FILE) throw new Error("Voice download unavailable");
  const minBytes = minValidSize(fileName);
  const mime = mimeForName(fileName);
  const candidates = fallbackUrlsFor(e);
  if (hasSwiftBridge()) {
    try {
      const reqId = \`piper_dl_\${++swiftDownloadSeq}_\${Date.now()}\`;
      const result = await new Promise((resolve) => {
        const timer = setTimeout(() => {
          swiftDownloadCallbacks.delete(reqId);
          resolve({ ok: false, error: "Native download timeout" });
        }, 180000);
        swiftDownloadCallbacks.set(reqId, (payload) => {
          clearTimeout(timer);
          resolve(payload);
        });
        window.webkit.messageHandlers.bridgeSwift.postMessage({
          action: "downloadPiperFile",
          reqId,
          filename: fileName,
          urls: candidates,
          minSize: minBytes
        });
      });
      if (result && result.ok) {
        const cached = await D(e);
        if (cached && cached.size >= minBytes) {
          m == null || m({ url: e, total: cached.size, loaded: cached.size });
          return cached;
        }
      }
    } catch {}
    throw new Error("Could not save " + fileName + " using the iOS downloader");
  }
  const pinned = pinnedFiles[fileName];
  async function validate(blob) {
    if (blob.size < minBytes || (pinned && blob.size !== pinned.size)) {
      throw new Error("Incomplete download: " + fileName);
    }
    if (pinned && globalThis.crypto?.subtle) {
      const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
      const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (hex !== pinned.sha) throw new Error("Voice file checksum mismatch: " + fileName);
    }
    return blob;
  }
  let lastErr = null;
  for (const targetUrl of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      let timer;
      const resetTimer = () => {
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(), 20000);
      };
      try {
        resetTimer();
        const n = await fetch(targetUrl, { signal: controller.signal });
        if (!n.ok) throw new Error(\`HTTP \${n.status} for \${targetUrl}\`);
        const o = n.body == null ? void 0 : n.body.getReader();
        const a = +(n.headers.get("Content-Length") ?? 0);
        if (!o) {
          const ab = await n.arrayBuffer();
          if (ab.byteLength < minBytes) {
            throw new Error(\`Incomplete download (\${ab.byteLength} bytes)\`);
          }
          m == null || m({ url: e, total: ab.byteLength, loaded: ab.byteLength });
          const blob = new Blob([ab], { type: mime });
          return await validate(blob);
        }
        let i = 0;
        const t = [];
        for (;;) {
          const { done: s, value: d } = await o.read();
          if (s) break;
          resetTimer();
          t.push(d);
          i += d.length;
          m == null || m({ url: e, total: Math.max(a, i), loaded: i });
        }
        const combined = new Blob(t, { type: mime });
        if (combined.size < minBytes) {
          throw new Error(\`Incomplete download (\${combined.size} bytes)\`);
        }
        return await validate(combined);
      } catch (err) {
        lastErr = err;
        if (/^HTTP 4(?!08|29)/.test(String(err.message))) break;
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 450));
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw lastErr ?? new Error(\`Failed to download \${e}\`);
}

function b(e, m, n) {
  const o = e.length, a = 44, i = new DataView(new ArrayBuffer(o * m * 2 + a));
  i.setUint32(0, 1179011410, !0), i.setUint32(4, i.buffer.byteLength - 8, !0), i.setUint32(8, 1163280727, !0), i.setUint32(12, 544501094, !0), i.setUint32(16, 16, !0), i.setUint16(20, 1, !0), i.setUint16(22, m, !0), i.setUint32(24, n, !0), i.setUint32(28, m * 2 * n, !0), i.setUint16(32, m * 2, !0), i.setUint16(34, 16, !0), i.setUint32(36, 1635017060, !0), i.setUint32(40, 2 * o, !0);
  let t = a;
  for (let r = 0; r < o; r++) {
    const s = e[r];
    s >= 1 ? i.setInt16(t, 32767, !0) : s <= -1 ? i.setInt16(t, -32768, !0) : i.setInt16(t, s * 32768 | 0, !0), t += 2;
  }
  return i.buffer;
}

${modernPiper}
let h, _, wasmBytes, phonemizeWasmModule, dataBytes, ortBytes, wasmBlobUrl, dataBlobUrl, ortBlobUrl;
const sessionCache = new Map();
let predictQueue = Promise.resolve();

async function ensureRuntimeBlobs() {
  if (!wasmBytes || !phonemizeWasmModule) {
    const wFile = await f(\`\${x}.wasm\`);
    wasmBytes = await wFile.arrayBuffer();
    phonemizeWasmModule = await WebAssembly.compile(wasmBytes);
    if (!wasmBlobUrl) {
      wasmBlobUrl = URL.createObjectURL(new Blob([wasmBytes], { type: "application/wasm" }));
    }
  }
  if (!dataBytes) {
    const dFile = await f(\`\${x}.data\`);
    dataBytes = await dFile.arrayBuffer();
    if (!dataBlobUrl) {
      dataBlobUrl = URL.createObjectURL(new Blob([dataBytes], { type: "application/octet-stream" }));
    }
  }
  if (!ortBytes) {
    const oFile = await f(\`\${B}ort-wasm-simd.wasm\`);
    ortBytes = await oFile.arrayBuffer();
    if (!ortBlobUrl) {
      ortBlobUrl = URL.createObjectURL(new Blob([ortBytes], { type: "application/wasm" }));
    }
  }
}

async function runPredictOnce(e, m) {
  h = h ?? await import("./piper-DeOu3H9E.js"), _ = _ ?? await import("onnxruntime-web");
  await ensureRuntimeBlobs();
  const n = c[e.voiceId];
  if (!n) throw new Error(\`Unknown Piper voiceId: \${e.voiceId}\`);
  _.env.allowLocalModels = !1;
  _.env.wasm.numThreads = 1;
  _.env.wasm.wasmBinary = ortBytes;
  _.env.wasm.wasmPaths = {
    "ort-wasm-simd.wasm": ortBlobUrl,
    "ort-wasm.wasm": ortBlobUrl,
    "ort-wasm-simd-threaded.wasm": ortBlobUrl,
    "ort-wasm-threaded.wasm": ortBlobUrl
  };
  let i = configJsonCache.get(n);
  if (!i) {
    const a = await f(\`\${u}/\${n}.json\`);
    i = JSON.parse(await a.text());
    configJsonCache.set(n, i);
  }
  let y = sessionCache.get(e.voiceId);
  if (!y) {
    try {
      for (const [voiceId, session] of sessionCache) {
        sessionCache.delete(voiceId);
        await session.release();
      }
      const k = await f(\`\${u}/\${n}\`, m);
      y = await _.InferenceSession.create(await k.arrayBuffer(), { executionProviders: ["wasm"] });
      sessionCache.set(e.voiceId, y);
    } catch (err) {
      sessionCache.delete(e.voiceId);
      throw err;
    }
  }
  const cleanText = String(e.text ?? "").trim();
  if (!cleanText) {
    return new Blob([b(new Float32Array(1600), 1, 16000)], { type: "audio/x-wav" });
  }
  const modern = voiceIsModern(i);
  const spokenText = modern ? await prepareModernText(cleanText, i, _) : cleanText;
  const o = JSON.stringify([{ text: spokenText }]);
  const t = i.phoneme_type === "pinyin" ? await pinyinIds(cleanText, i.phoneme_id_map) : await new Promise(async (v, rej) => {
    let resolved = false;
    try {
      const inst = await h.createPiperPhonemize({
        wasmBinary: wasmBytes,
        instantiateWasm: (imports, successCallback) => {
          WebAssembly.instantiate(phonemizeWasmModule, imports).then((instance) => {
            successCallback(instance, phonemizeWasmModule);
          }).catch(rej);
          return {};
        },
        getPreloadedPackage: () => dataBytes,
        print: (l) => {
          try {
            const parsed = JSON.parse(l);
            if (modern && parsed && Array.isArray(parsed.phonemes)) {
              resolved = true;
              v(espeakPhonemesToIds(mergeVowelClusters(parsed.phonemes, i.vowel_clusters), i.phoneme_id_map));
            } else if (!modern && parsed && Array.isArray(parsed.phoneme_ids)) {
              resolved = true;
              v(parsed.phoneme_ids);
            }
          } catch {}
        },
        printErr: (l) => {
          if (typeof l === "string" && (l.includes("wasm streaming compile failed") || l.includes("falling back to ArrayBuffer"))) {
            return;
          }
          console.warn("[piper_phonemize]", l);
        },
        locateFile: (l) => l.endsWith(".wasm") ? wasmBlobUrl : l.endsWith(".data") ? dataBlobUrl : l
      });
      inst.callMain([
        "-l",
        i.espeak.voice,
        "--input",
        o,
        "--espeak_data",
        "/espeak-ng-data"
      ]);
      if (!resolved) {
        rej(new Error("piper_phonemize did not return phoneme_ids"));
      }
    } catch (err) {
      if (!resolved) rej(err);
    }
  }), r = 0, s = i.audio.sample_rate || 16000, d = i.inference.noise_scale, g = i.inference.length_scale, U = i.inference.noise_w;
  if (!t || !t.length) {
    return new Blob([b(new Float32Array(Math.round(s * 0.1)), 1, s)], { type: "audio/x-wav" });
  }
  const w = {
    input: new _.Tensor("int64", t, [1, t.length]),
    input_lengths: new _.Tensor("int64", [t.length]),
    scales: new _.Tensor("float32", [d, g, U])
  };
  Object.keys(i.speaker_id_map || {}).length && Object.assign(w, { sid: new _.Tensor("int64", [r]) });
  const {
    output: { data: E }
  } = await y.run(w);
  return new Blob([b(E, 1, s)], { type: "audio/x-wav" });
}

function N(e, m) {
  const next = predictQueue.then(() => {
    return Promise.race([
      runPredictOnce(e, m),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Piper inference timeout after 12000ms")), 12000)
      )
    ]);
  });
  predictQueue = next.catch(() => {});
  return next;
}

async function f(e, m) {
  let n = await D(e);
  return n || (n = await S(e, m), await p(e, n)), n;
}

async function I(e, m) {
  if (!downloadableVoices.has(e)) throw new Error("Voice download unavailable");
  const n = c[e];
  const runtimeFiles = [\`\${x}.wasm\`, \`\${x}.data\`, \`\${B}ort-wasm-simd.wasm\`];
  const modelFiles = [\`\${u}/\${n}.json\`, \`\${u}/\${n}\`];
  const allFiles = [...runtimeFiles, ...modelFiles];
  const progressMap = new Map();
  for (const a of allFiles) {
    const existing = await D(a);
    if (existing) {
      progressMap.set(a, { loaded: existing.size, total: existing.size });
    }
  }
  const report = () => {
    if (!m) return;
    let sumLoaded = 0, sumTotal = 0;
    for (const v of progressMap.values()) {
      sumLoaded += v.loaded;
      sumTotal += v.total;
    }
    m({ url: e, loaded: sumLoaded, total: Math.max(sumTotal, sumLoaded, 28000000) });
  };
  report();
  for (const a of allFiles) {
    if (progressMap.has(a)) continue;
    const blob = await S(a, (prog) => {
      progressMap.set(a, { loaded: prog.loaded, total: prog.total || prog.loaded });
      report();
    });
    await p(a, blob);
    progressMap.set(a, { loaded: blob.size, total: blob.size });
    report();
  }
  let config = null;
  try {
    config = JSON.parse(await (await D(\`\${u}/\${n}.json\`)).text());
  } catch {}
  for (const extra of extraFilesForVoice(config)) {
    if (await D(extra)) continue;
    const blob = await S(extra);
    await p(extra, blob);
  }
}

async function F(e) {
  sessionCache.delete(e);
  const m = c[e], n = [\`\${u}/\${m}\`, \`\${u}/\${m}.json\`];
  await Promise.all(n.map((o) => R(o)));
}

async function L() {
  const found = new Set();
  if (hasSwiftBridge()) {
    try {
      const resp = await fetch("/__piper_cache__/__list__.json");
      if (resp.ok) {
        const list = await resp.json();
        if (Array.isArray(list)) {
          for (const item of list) {
            if (typeof item === "string" && item in c) {
              found.add(item);
            }
          }
        }
      }
    } catch {}
  }
  try {
    const db = await openPiperDb();
    const keys = await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    for (const k of keys) {
      const s = String(k);
      if (s.endsWith(".onnx")) {
        const a = s.slice(0, -5);
        if (a in c) found.add(a);
      }
    }
  } catch {}
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.getDirectory) {
      const m = await (await navigator.storage.getDirectory()).getDirectoryHandle("piper", {
        create: true
      });
      for await (const o of m.keys()) {
        if (o.endsWith(".onnx")) {
          const a = o.slice(0, -5);
          if (a in c) found.add(a);
        }
      }
    }
  } catch {}
  const installed = [];
  for (const modelId of found) {
    if (await D(c[modelId] + ".json")) installed.push(modelId);
  }
  return installed;
}

async function j() {
  sessionCache.clear();
  configJsonCache.clear();
  if (hasSwiftBridge()) {
    try {
      window.webkit.messageHandlers.bridgeSwift.postMessage({
        action: "deletePiperFile",
        filename: "__all__"
      });
    } catch {}
  }
  try {
    const db = await openPiperDb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.getDirectory) {
      await (await (await navigator.storage.getDirectory()).getDirectoryHandle("piper")).remove({ recursive: true });
    }
  } catch {}
}

async function P() {
  const e = await fetch(\`\${u}/voices.json\`);
  if (!e.ok)
    throw new Error("Could not retrieve voices file from huggingface");
  return Object.values(await e.json());
}

export {
  u as HF_BASE,
  B as ONNX_BASE,
  c as PATH_MAP,
  x as WASM_BASE,
  I as download,
  j as flush,
  N as predict,
  F as remove,
  L as stored,
  P as voices
};
`;
      fs.writeFileSync(vitsPath, prefix + replacement, 'utf8');
    } else {
      throw new Error('Piper download guard was not installed');
    }
} catch (error) {
  throw new Error('Could not configure Piper downloads', { cause: error });
}

try {
  const vitsPath = 'node_modules/@diffusionstudio/vits-web/dist/vits-web.js';
  let code = fs.readFileSync(vitsPath, 'utf8');
  const extraVoices = {
    'it_IT-paola-medium': 'it/it_IT/paola/medium/it_IT-paola-medium.onnx',
    'ar_JO-clartts-medium': 'ar/ar_JO/clartts/medium/ar_JO-clartts-medium.onnx',
    'hi_IN-rohan-medium': 'hi/hi_IN/rohan/medium/hi_IN-rohan-medium.onnx',
    'zh_CN-chaowen-medium': 'zh/zh_CN/chaowen/medium/zh_CN-chaowen-medium.onnx',
  };
  const anchor = '"it_IT-riccardo-x_low":';
  let changed = false;
  for (const [id, path] of Object.entries(extraVoices)) {
    if (!code.includes(`"${id}":`) && code.includes(anchor)) {
      code = code.replace(anchor, `"${id}": "${path}",\n  ${anchor}`);
      changed = true;
    }
  }
  if (changed) fs.writeFileSync(vitsPath, code, 'utf8');
} catch {}
