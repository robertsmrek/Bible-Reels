/** The phone's own Slovak voice (Web Speech API) with workarounds for iOS and Brave. */
import { toast } from '../lib/toast.js';
import { state } from '../state/state.js';

const START_TIMEOUT = 4000;
/** iOS drops speech that follows cancel() at once. */
const AFTER_CANCEL = 150;

/** Some browsers (Brave) only pretend to have a voice; that must never stop the app. */
const synthesis = (() => {
  try {
    const candidate = window.speechSynthesis;
    const works =
      typeof candidate?.speak === 'function' &&
      typeof candidate.getVoices === 'function' &&
      typeof SpeechSynthesisUtterance === 'function';
    return works ? candidate : null;
  } catch {
    return null;
  }
})();
export const isSupported = !!synthesis;

function getVoices() {
  try {
    return [...(synthesis?.getVoices() || [])];
  } catch {
    return [];
  }
}
getVoices(); // the first call only starts loading the list

const slovakVoices = () => getVoices().filter((voice) => /^sk/i.test(voice.lang || ''));
const bestVoice = () => slovakVoices().find((voice) => voice.localService) || slovakVoices()[0];

/** An empty list of voices means "unknown", so it is worth trying. */
export const canSpeakSlovak = () => isSupported && (!getVoices().length || slovakVoices().length > 0);

let current = null;
let watchdog = 0;

export function stop() {
  current = null;
  clearTimeout(watchdog);
  try {
    synthesis?.cancel();
  } catch {
    // nothing was playing
  }
}

function createUtterance(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = bestVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = 'sk-SK';
  return utterance;
}

/** The first speech must start right in the tap, so it waits only when something is still playing. */
function whenSilent(action) {
  if (!synthesis.speaking && !synthesis.pending) return action();
  try {
    synthesis.cancel();
  } catch {
    // ignored
  }
  setTimeout(action, AFTER_CANCEL);
}

/** @param {{onEnd: (pause?: number) => void, onFail: () => void}} callbacks */
export function speak(text, { onEnd, onFail }) {
  const utterance = createUtterance(text);
  utterance.rate = state.playPace < 13 ? 0.85 : state.playPace > 17 ? 1.15 : 1;
  current = utterance;
  clearTimeout(watchdog);
  let startedAt = 0;

  const finish = (callback, ...values) => {
    if (current !== utterance) return;
    current = null;
    clearTimeout(watchdog);
    callback(...values);
  };
  const fail = () => {
    if (current !== utterance) return;
    stop();
    onFail();
  };

  utterance.onstart = () => {
    startedAt = Date.now();
    clearTimeout(watchdog);
    // iOS sometimes never reports the end; move on after a generous time
    watchdog = setTimeout(
      () => {
        if (current !== utterance) return;
        stop();
        onEnd();
      },
      text.length * 130 + 6000,
    );
  };
  utterance.onend = () => {
    if (current !== utterance) return;
    const wasSkipped = !startedAt || (text.length > 40 && Date.now() - startedAt < 400);
    if (wasSkipped) fail();
    else finish(onEnd, 250);
  };
  utterance.onerror = (event) => {
    if (!/cancel|interrupt/.test(event.error || '')) fail();
  };

  watchdog = setTimeout(() => {
    if (!startedAt) fail();
  }, START_TIMEOUT);
  whenSilent(() => {
    if (current !== utterance) return;
    try {
      synthesis.speak(utterance);
      if (synthesis.paused) synthesis.resume?.();
    } catch {
      fail();
    }
  });
}

let sample = null; // Safari stops speaking when the object is garbage collected

/** Says one sentence right in the tap and reports what the phone did. */
export function speakSample() {
  if (!synthesis) return toast('Tento prehliadač čítať nahlas nevie');
  if (!canSpeakSlovak()) return toast('V telefóne chýba slovenský hlas');
  let hasStarted = false;
  sample = createUtterance('Na počiatku stvoril Boh nebo a zem.');
  sample.onstart = () => {
    hasStarted = true;
    toast('Hlas hovorí. Nepočuješ ho? Vypni tichý režim.');
  };
  sample.onerror = (event) => toast(`Hlas sa nespustil: ${event.error || 'neznáma chyba'}`);
  whenSilent(() => {
    try {
      synthesis.speak(sample);
    } catch {
      toast('Hlas sa nespustil');
    }
  });
  setTimeout(() => {
    if (!hasStarted) toast('Telefón hlas nespustil');
  }, 3500);
}
