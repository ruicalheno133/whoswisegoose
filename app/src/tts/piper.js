// Main-thread client for the Piper worker: downloads the voice model once
// (it is then kept in the browser's private file storage) and turns text into WAV audio.
import { stored } from '@mintplex-labs/piper-tts-web';

// Neural voices per game language. English keeps the device's system voice.
export const PIPER_VOICES = {
    pt: { id: 'pt_PT-tugão-medium', sizeMB: 63 },
};

let worker = null;
let nextId = 1;
const pending = new Map();
const listeners = new Set();

// status per voice id: 'unknown' | 'missing' | 'downloading' | 'ready' | 'error'
const state = { status: {}, progress: {} };

function emit() {
    listeners.forEach(fn => fn({ ...state }));
}

export function subscribe(fn) {
    listeners.add(fn);
    fn({ ...state });
    return () => listeners.delete(fn);
}

function setStatus(voiceId, status, progress) {
    state.status = { ...state.status, [voiceId]: status };
    if (progress !== undefined) state.progress = { ...state.progress, [voiceId]: progress };
    emit();
}

function getWorker() {
    if (worker) return worker;
    worker = new Worker(new URL('./piperWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
        if (data.type === 'progress') {
            // Only the model file is big enough to be worth reporting
            if (data.url?.endsWith('.onnx') && state.downloadingVoice) {
                setStatus(state.downloadingVoice, 'downloading', data.loaded / data.total);
            }
            return;
        }
        const req = pending.get(data.id);
        if (!req) return;
        pending.delete(data.id);
        if (data.type === 'error') req.reject(new Error(data.message));
        else req.resolve(data);
    };
    worker.onerror = e => {
        pending.forEach(req => req.reject(new Error(e.message || 'Piper worker failed')));
        pending.clear();
    };
    return worker;
}

function call(message) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        getWorker().postMessage({ ...message, id });
    });
}

export function isSupported() {
    return typeof Worker !== 'undefined'
        && typeof WebAssembly !== 'undefined'
        && Boolean(navigator.storage?.getDirectory);
}

// Checks whether the voice was already downloaded on this device
export async function checkStored(voiceId) {
    if (state.status[voiceId] && state.status[voiceId] !== 'unknown') return state.status[voiceId];
    try {
        const ids = await stored();
        setStatus(voiceId, ids.includes(voiceId) ? 'ready' : 'missing');
    } catch {
        setStatus(voiceId, 'missing');
    }
    return state.status[voiceId];
}

let loading = null;

// Downloads (first time) and loads the voice. Safe to call repeatedly.
export function load(voiceId) {
    if (loading?.voiceId === voiceId) return loading.promise;
    const wasStored = state.status[voiceId] === 'ready';
    state.downloadingVoice = voiceId;
    if (!wasStored) setStatus(voiceId, 'downloading', 0);
    const promise = call({ type: 'load', voiceId })
        .then(() => {
            loading = { voiceId, promise, loaded: true };
            setStatus(voiceId, 'ready', 1);
        })
        .catch(err => {
            loading = null;
            setStatus(voiceId, 'error');
            throw err;
        });
    loading = { voiceId, promise };
    return promise;
}

export function isLoaded(voiceId) {
    return loading?.voiceId === voiceId && loading.loaded === true;
}

// Small cache so re-reading the same text is instant
const cache = new Map();
const CACHE_SIZE = 20;

export async function synthesize(voiceId, text) {
    const key = `${voiceId}|${text}`;
    if (cache.has(key)) return cache.get(key);
    await load(voiceId);
    const { wav } = await call({ type: 'speak', voiceId, text });
    cache.set(key, wav);
    if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
    return wav;
}
