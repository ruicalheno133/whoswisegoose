// Runs Piper (open-source neural TTS) off the main thread so the game UI and
// timers never stutter while speech is generated.
import { TtsSession } from '@mintplex-labs/piper-tts-web';

let session = null;
let sessionVoice = null;

async function getSession(voiceId) {
    if (session && sessionVoice === voiceId) return session;
    TtsSession._instance = null; // the library keeps a singleton; reset it for a new voice
    sessionVoice = voiceId;
    session = await TtsSession.create({
        voiceId,
        progress: p => {
            if (p.total) self.postMessage({ type: 'progress', loaded: p.loaded, total: p.total, url: p.url });
        },
    });
    return session;
}

self.onmessage = async ({ data }) => {
    const { id, type, voiceId, text } = data;
    try {
        const s = await getSession(voiceId);
        if (type === 'load') {
            self.postMessage({ id, type: 'ready' });
            return;
        }
        const wav = await s.predict(text);
        self.postMessage({ id, type: 'audio', wav });
    } catch (err) {
        // A failed load must be retried from scratch next time
        session = null;
        sessionVoice = null;
        self.postMessage({ id, type: 'error', message: String(err?.message || err) });
    }
};
