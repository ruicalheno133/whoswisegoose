import { useCallback, useEffect, useRef, useState } from 'react';
import * as piper from '../tts/piper';

// Text-to-speech, all free and open source or built into the device:
// - Piper (neural, open source) when a Piper voice is requested and supported;
//   its model downloads once in the background and the system voice is used meanwhile.
// - Otherwise the browser's built-in Web Speech API.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

// One shared <audio> element, "unlocked" on the first tap: iOS Safari only lets an
// element play without a tap once it has played during one. Neural speech is
// generated asynchronously, so it would otherwise be blocked there.
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
const sharedAudio = typeof Audio !== 'undefined' ? new Audio() : null;
if (sharedAudio && typeof window !== 'undefined') {
    const unlock = () => {
        sharedAudio.src = SILENT_WAV;
        sharedAudio.play().catch(() => {});
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
}

// Best installed voice for a language: exact match (e.g. pt-PT) first, preferring
// on-device voices, then any voice of the same base language (e.g. pt-BR).
function findVoice(voices, lang) {
    const norm = v => v.lang.replace('_', '-').toLowerCase();
    const want = lang.toLowerCase();
    const base = want.split('-')[0];
    const exact = voices.filter(v => norm(v) === want);
    const sameBase = voices.filter(v => norm(v).split('-')[0] === base);
    return exact.find(v => v.localService) || exact[0]
        || sameBase.find(v => v.localService) || sameBase[0];
}

export default function useSpeech({ lang = 'en-GB', rate = 1, piperVoiceId = null } = {}) {
    const systemSupported = Boolean(synth);
    const piperWanted = Boolean(piperVoiceId) && piper.isSupported();
    const supported = systemSupported || piperWanted;

    const [speaking, setSpeaking] = useState(false);
    const [voices, setVoices] = useState(() => (systemSupported ? synth.getVoices() : []));
    const [piperState, setPiperState] = useState({ status: {}, progress: {} });
    const audioRef = useRef(null);
    const tokenRef = useRef(0);

    // System voices load asynchronously in most browsers
    useEffect(() => {
        if (!systemSupported) return;
        const update = () => setVoices(synth.getVoices());
        update();
        synth.addEventListener?.('voiceschanged', update);
        return () => synth.removeEventListener?.('voiceschanged', update);
    }, [systemSupported]);

    useEffect(() => piper.subscribe(setPiperState), []);

    useEffect(() => {
        if (piperWanted) piper.checkStored(piperVoiceId);
    }, [piperWanted, piperVoiceId]);

    const piperStatus = piperWanted ? piperState.status[piperVoiceId] || 'unknown' : 'off';
    const piperProgress = piperWanted ? piperState.progress[piperVoiceId] || 0 : 0;
    const voice = findVoice(voices, lang);

    const stopAll = useCallback(() => {
        tokenRef.current++;
        if (systemSupported) synth.cancel();
        if (audioRef.current) {
            audioRef.current.onended = null;
            audioRef.current.pause();
            if (audioRef.current.src.startsWith('blob:')) URL.revokeObjectURL(audioRef.current.src);
            audioRef.current = null;
        }
    }, [systemSupported]);

    const cancel = useCallback(() => {
        stopAll();
        setSpeaking(false);
    }, [stopAll]);

    // onEnd runs once when this text finishes (or fails), but not when it is
    // stopped or replaced by something else.
    const speakSystem = useCallback((text, token, onEnd) => {
        if (!systemSupported) {
            onEnd?.();
            return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = voice?.lang || lang;
        utterance.rate = rate;
        if (voice) utterance.voice = voice;
        const finish = () => {
            if (token !== tokenRef.current) return;
            setSpeaking(false);
            onEnd?.();
        };
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = finish;
        utterance.onerror = finish;
        synth.speak(utterance);
    }, [systemSupported, lang, rate, voice]);

    const speak = useCallback(async (text, { onEnd } = {}) => {
        if (!text) return;
        stopAll();
        const token = tokenRef.current;

        if (piperWanted && piperStatus === 'ready') {
            setSpeaking(true);
            try {
                const wav = await piper.synthesize(piperVoiceId, text);
                if (token !== tokenRef.current) return; // something else started meanwhile
                const audio = sharedAudio || new Audio();
                audio.src = URL.createObjectURL(wav);
                audio.playbackRate = rate;
                audio.onended = () => {
                    if (token !== tokenRef.current) return;
                    setSpeaking(false);
                    onEnd?.();
                };
                audioRef.current = audio;
                await audio.play();
                return;
            } catch {
                if (token !== tokenRef.current) return;
                // fall through to the system voice
            }
        } else if (piperWanted && piperStatus !== 'downloading') {
            // First use on this device: fetch the neural voice in the background
            piper.load(piperVoiceId).catch(() => {});
        }

        speakSystem(text, token, onEnd);
    }, [stopAll, piperWanted, piperStatus, piperVoiceId, rate, speakSystem]);

    // Stop speaking when the component using this hook unmounts
    useEffect(() => cancel, [cancel]);

    return {
        supported,
        speaking,
        speak,
        cancel,
        // false only once system voices have loaded and none match the language
        hasVoice: piperWanted || voices.length === 0 || Boolean(voice),
        piperStatus, // 'off' | 'unknown' | 'missing' | 'downloading' | 'ready' | 'error'
        piperProgress, // 0..1 while downloading
        downloadPiper: () => piperWanted && piper.load(piperVoiceId).catch(() => {}),
    };
}
