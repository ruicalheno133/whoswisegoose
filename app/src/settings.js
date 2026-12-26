// Shared game settings: defaults, persistence, and category/difficulty metadata.

export const CATEGORIES = [
    { name: 'General Knowledge', icon: '🧠' },
    { name: 'Science', icon: '🔬' },
    { name: 'History', icon: '🏛️' },
    { name: 'Geography', icon: '🌍' },
    { name: 'Entertainment', icon: '🎭' },
    { name: 'Sports', icon: '⚽' },
    { name: 'Art', icon: '🎨' },
    { name: 'Literature', icon: '📚' },
    { name: 'Technology', icon: '💻' },
    { name: 'Food', icon: '🍕' },
    { name: 'Music', icon: '🎵' },
    { name: 'Movies', icon: '🎬' },
    { name: 'Politics', icon: '🗳️' },
    { name: 'Nature', icon: '🌿' },
    { name: 'Mythology', icon: '🐉' },
];

// Each difficulty level maps to the raw 0–5 difficulty values in the question data.
export const DIFFICULTIES = [
    { id: 'easy', eggs: 1, values: [0, 1] },
    { id: 'medium', eggs: 2, values: [2, 3] },
    { id: 'hard', eggs: 3, values: [4, 5] },
];

const browserLang = typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en';

export const DEFAULT_SETTINGS = {
    language: browserLang, // 'en' | 'pt'
    categories: [],
    difficulties: [],
    timerEnabled: true,
    readingTime: 10, // seconds before the answer countdown starts
    timerMode: 'random', // 'random' | 'fixed'
    answerTime: 20, // used when timerMode is 'fixed'
    answerTimeMin: 10, // used when timerMode is 'random'
    answerTimeMax: 25,
    timerSound: true,
    removeOneEnabled: true,
    autoRead: false,
    speechRate: 1,
    voiceEngine: 'neural', // 'neural' (Piper, where available) | 'system'
};

const STORAGE_KEY = 'wwgSettings';

export function loadSettings() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        const settings = { ...DEFAULT_SETTINGS, ...stored };
        // Carry over the auto-read preference saved by older versions
        if (stored.autoRead === undefined && localStorage.getItem('autoRead') === 'true') {
            settings.autoRead = true;
        }
        return settings;
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

export function saveSettings(settings) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
        // Storage can be unavailable (private mode); settings then last for this session only
    }
}

export function difficultyValues(difficultyIds) {
    return DIFFICULTIES.filter(d => difficultyIds.includes(d.id)).flatMap(d => d.values);
}

export function pickAnswerTime(settings) {
    if (settings.timerMode === 'fixed') return settings.answerTime;
    const min = Math.min(settings.answerTimeMin, settings.answerTimeMax);
    const max = Math.max(settings.answerTimeMin, settings.answerTimeMax);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
