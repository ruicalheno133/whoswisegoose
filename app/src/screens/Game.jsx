import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useSpeech from '../hooks/useSpeech';
import { CATEGORIES, loadSettings, saveSettings, difficultyValues, pickAnswerTime } from '../settings';
import { getQuestions, speechLang, categoryName, strings, piperVoiceFor } from '../i18n';
import './Game.css';

function questionToSpeech(q, t) {
    const opts = q.options.map((o, i) => `${t.optionLetters[i]}: ${o}.`).join(' ');
    return `${q.question} ${opts}`;
}

function getStoredQIDs() {
    return JSON.parse(localStorage.getItem('usedQIDs') || '[]');
}
function storeQID(qid) {
    const current = getStoredQIDs();
    const updated = [...new Set([...current, qid])];
    localStorage.setItem('usedQIDs', JSON.stringify(updated));
}
function resetStoredQIDs() {
    localStorage.setItem('usedQIDs', JSON.stringify([]));
}

export default function Game() {
    const { state } = useLocation();
    const navigate = useNavigate();
    // Settings come from the setup screen, or from storage when the page is reloaded
    const [settings, setSettings] = useState(() => state?.settings ?? loadSettings());
    const diffValues = difficultyValues(settings.difficulties);
    const lang = settings.language;
    const t = strings(lang);
    const questionsData = getQuestions(lang);
    const [currentQ, setCurrentQ] = useState(null);
    const [options, setOptions] = useState([]);
    const [disabledOptions, setDisabledOptions] = useState([]); // now stores indexes
    const [selectedOption, setSelectedOption] = useState(null);
    const [answerState, setAnswerState] = useState(null);

    // Timer state
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [isTimerActive, setIsTimerActive] = useState(false);
    const [isInitialDelay, setIsInitialDelay] = useState(true);
    const [initialDelayTime, setInitialDelayTime] = useState(settings.readingTime);
    const [showTimer, setShowTimer] = useState(false); // hidden by default; it still runs
    const [answerDuration, setAnswerDuration] = useState(0);
    const [questionNumber, setQuestionNumber] = useState(0);
    const timerRef = useRef(null);
    const initialDelayRef = useRef(null);
    const initialCountdownRef = useRef(null);
    // With auto-read on, the answer countdown waits until the question has been read
    const [waitingForRead, setWaitingForRead] = useState(false);
    const waitingForReadRef = useRef(false);

    // Text-to-speech
    const { supported: ttsSupported, speaking, speak, cancel: cancelSpeech, piperStatus, piperProgress } = useSpeech({
        lang: speechLang(lang),
        rate: settings.speechRate,
        piperVoiceId: piperVoiceFor(lang, settings),
    });
    const autoRead = settings.autoRead;

    const updateSettings = patch => {
        const next = { ...settings, ...patch };
        setSettings(next);
        saveSettings(next);
    };

    const toggleAutoRead = () => {
        updateSettings({ autoRead: !autoRead });
        if (autoRead) {
            cancelSpeech();
            startCountdownAfterReading(); // no reading to wait for any more
        }
    };

    const readQuestion = () => {
        if (!currentQ) return;
        if (speaking) {
            cancelSpeech();
            startCountdownAfterReading(); // stopped early: start answering now
        } else {
            speak(questionToSpeech(currentQ, t));
        }
    };

    // Auto-read each new question (and re-read it after a language switch).
    // If the timer is waiting for the reading, start it when the reading ends.
    useEffect(() => {
        if (!autoRead || !currentQ) return;
        const text = questionToSpeech(currentQ, t);
        if (!waitingForReadRef.current) {
            speak(text);
            return;
        }
        // Safety net in case the browser never reports the end of speech:
        // generous estimate of the reading time, plus time to load the voice.
        if (initialDelayRef.current) clearTimeout(initialDelayRef.current);
        const maxWaitMs = (text.length / 8 / settings.speechRate + 15) * 1000;
        initialDelayRef.current = setTimeout(startCountdownAfterReading, maxWaitMs);
        speak(text, { onEnd: startCountdownAfterReading });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentQ]);

    // Timer functions
    const playTimerSound = () => {
        // Create a simple beep sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    };

    const startAnswerCountdown = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setIsInitialDelay(false);
        const duration = pickAnswerTime(settings);
        setAnswerDuration(duration);
        setTimeRemaining(duration);
        setIsTimerActive(true);

        timerRef.current = setInterval(() => {
            setTimeRemaining(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    setIsTimerActive(false);
                    if (settings.timerSound) playTimerSound();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    // Called when the auto-read finishes (or is stopped); runs at most once per question
    const startCountdownAfterReading = () => {
        if (!waitingForReadRef.current) return;
        waitingForReadRef.current = false;
        setWaitingForRead(false);
        if (initialDelayRef.current) clearTimeout(initialDelayRef.current);
        startAnswerCountdown();
    };

    const startTimer = () => {
        // Clear any existing timers
        if (timerRef.current) clearInterval(timerRef.current);
        if (initialDelayRef.current) clearTimeout(initialDelayRef.current);
        if (initialCountdownRef.current) clearInterval(initialCountdownRef.current);
        waitingForReadRef.current = false;
        setWaitingForRead(false);

        if (!settings.timerEnabled) return;

        const readingTime = settings.readingTime;
        setIsTimerActive(false);
        setTimeRemaining(0);
        setInitialDelayTime(readingTime);

        // Auto-read on: no reading time; the countdown starts once the
        // question and its options have been read (see the auto-read effect)
        if (autoRead && ttsSupported) {
            setIsInitialDelay(false);
            waitingForReadRef.current = true;
            setWaitingForRead(true);
            return;
        }

        if (readingTime <= 0) {
            startAnswerCountdown();
            return;
        }

        setIsInitialDelay(true);

        // Reading-time countdown shown to the player
        initialCountdownRef.current = setInterval(() => {
            setInitialDelayTime(prev => {
                if (prev <= 1) {
                    clearInterval(initialCountdownRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        initialDelayRef.current = setTimeout(startAnswerCountdown, readingTime * 1000);
    };

    const resetTimer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (initialDelayRef.current) clearTimeout(initialDelayRef.current);
        if (initialCountdownRef.current) clearInterval(initialCountdownRef.current);
        startTimer();
    };

    const stopTimer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (initialDelayRef.current) clearTimeout(initialDelayRef.current);
        if (initialCountdownRef.current) clearInterval(initialCountdownRef.current);
        waitingForReadRef.current = false;
        setWaitingForRead(false);
        setIsTimerActive(false);
        setIsInitialDelay(false);
    };

    const nextQuestion = ({ first = false } = {}) => {
        const matches = q =>
            settings.categories.includes(q.category) && diffValues.includes(q.difficulty);

        const used = getStoredQIDs();
        let filtered = questionsData.filter(q => matches(q) && !used.includes(q.qid));

        if (filtered.length === 0) {
            resetStoredQIDs();
            filtered = questionsData.filter(matches);
        }

        // Nothing to play (e.g. page opened directly with no saved choices): go to setup
        if (filtered.length === 0) {
            navigate('/', { replace: true });
            return;
        }

        const q = filtered[Math.floor(Math.random() * filtered.length)];
        storeQID(q.qid);
        setCurrentQ(q);
        setQuestionNumber(n => (first ? 1 : n + 1));
        setOptions([...q.options]);
        setDisabledOptions([]);
        setSelectedOption(null);
        setAnswerState(null);

        // Reset timer for new question
        resetTimer();
    };

    const removeWrongOption = () => {
        if (!currentQ || selectedOption !== null) return;

        // Find wrong options that are still enabled
        const wrongOptionIndexes = options
            .map((_, idx) => idx)
            .filter(idx => idx !== currentQ.answer && !disabledOptions.includes(idx));

        // Only remove if more than 2 options remain enabled
        const enabledOptionsCount = options.length - disabledOptions.length;
        if (enabledOptionsCount <= 2) return;  // allow remove only if more than 2 options enabled

        if (wrongOptionIndexes.length === 0) return;

        const toDisable = wrongOptionIndexes[Math.floor(Math.random() * wrongOptionIndexes.length)];
        setDisabledOptions(prev => [...prev, toDisable]);
    };


    const onSelectOption = (idx) => {
        if (selectedOption !== null) return;

        setSelectedOption(idx);

        // Stop timer when answer is selected
        stopTimer();

        if (idx === currentQ.answer) {
            setAnswerState('correct');
            if (autoRead) speak(t.correct);
        } else {
            setAnswerState('wrong');
            if (autoRead) speak(t.wrong(currentQ.options[currentQ.answer]));
        }
    };

    // First question. (React's dev StrictMode runs this twice, so it sets the
    // question number to 1 rather than incrementing it.)
    useEffect(() => {
        nextQuestion({ first: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (initialDelayRef.current) clearTimeout(initialDelayRef.current);
            if (initialCountdownRef.current) clearInterval(initialCountdownRef.current);
        };
    }, []);

    if (!currentQ) return null;

    const eggs = '🥚'.repeat(Math.floor(currentQ.difficulty / 2) + 1);
    const categoryIcon = CATEGORIES.find(c => c.name === currentQ.category)?.icon || '❓';
    const answered = selectedOption !== null;
    const timerFraction = answerDuration ? timeRemaining / answerDuration : 0;
    const timerUrgent = isTimerActive && timeRemaining <= 5;


    return (
        <div className="game" lang={speechLang(lang)}>
            {/* Top bar */}
            <header className="game-bar">
                <img src='/whoswisegoose/logo.png' alt="Who's Wise Goose" className='game-logo' />
                <div className="game-meta">
                    <span className="meta-chip">
                        <span aria-hidden="true">{categoryIcon}</span> {categoryName(currentQ.category, lang)}
                        <span className="meta-eggs" aria-hidden="true">{eggs}</span>
                    </span>
                    <span className="meta-count">{t.questionNumber(questionNumber)}</span>
                </div>
                <div className="game-tools">
                    {ttsSupported && (
                        <>
                            <button
                                type="button"
                                onClick={readQuestion}
                                className={`tool-btn ${speaking ? 'is-on' : ''}`}
                                title={speaking ? t.stopTitle : t.readAloudTitle}
                                aria-label={speaking ? t.stopTitle : t.readAloudTitle}
                            >
                                {speaking ? '⏹' : '🔊'}
                            </button>
                            <button
                                type="button"
                                onClick={toggleAutoRead}
                                className={`tool-btn tool-text ${autoRead ? 'is-on' : ''}`}
                                title={t.autoReadTitle}
                                aria-label={t.autoReadTitle}
                                aria-pressed={autoRead}
                            >
                                <span className="tool-dot" aria-hidden="true" /> {t.autoShort}
                            </button>
                        </>
                    )}
                    {settings.timerEnabled && (
                        <button
                            type="button"
                            onClick={() => setShowTimer(v => !v)}
                            className={`tool-btn ${showTimer ? 'is-on' : ''} ${showTimer && timerUrgent ? 'is-urgent' : ''}`}
                            title={showTimer ? t.hideTimer : t.showTimer}
                            aria-label={showTimer ? t.hideTimer : t.showTimer}
                            aria-pressed={showTimer}
                        >
                            ⏱️
                        </button>
                    )}
                </div>
            </header>

            {/* Timer bar (only when the timer is shown) */}
            {settings.timerEnabled && showTimer && (
                <div className="timer-strip" aria-live="polite">
                    <div className={`timer-track ${waitingForRead || isInitialDelay ? 'is-waiting' : ''}`}>
                        <div
                            className={`timer-fill ${timerUrgent ? 'is-urgent' : ''}`}
                            style={{ width: `${(isTimerActive ? timerFraction : (waitingForRead || isInitialDelay) ? 1 : 0) * 100}%` }}
                        />
                    </div>
                    <span className={`timer-caption ${!isTimerActive && !waitingForRead && !isInitialDelay && !answered ? 'is-up' : ''}`}>
                        {waitingForRead ? t.waitingForRead
                            : isInitialDelay ? t.readingCountdown(initialDelayTime)
                                : isTimerActive ? `${timeRemaining}s`
                                    : answered ? '' : t.timesUp}
                    </span>
                </div>
            )}

            <main className="game-main" key={questionNumber}>
                {/* Question */}
                <section className="question-card">
                    <p className="question-text">{currentQ.question}</p>
                    {speaking && (
                        <span className="speaking-waves" aria-hidden="true">
                            <span /><span /><span /><span />
                        </span>
                    )}
                    {piperStatus === 'downloading' && (
                        <span className="voice-download">{t.voiceDownloading(piperProgress)}</span>
                    )}
                </section>

                {/* Options */}
                <div className="options-grid">
                    {options.map((opt, idx) => {
                        const removed = disabledOptions.includes(idx);
                        let state = '';
                        if (answered) {
                            if (idx === currentQ.answer) state = idx === selectedOption ? 'is-correct' : 'is-answer';
                            else if (idx === selectedOption) state = 'is-wrong';
                            else state = 'is-faded';
                        } else if (removed) {
                            state = 'is-removed';
                        }
                        return (
                            <button
                                key={idx}
                                type="button"
                                disabled={answered || removed}
                                className={`option ${state}`}
                                style={{ animationDelay: `${120 + idx * 70}ms` }}
                                onClick={() => onSelectOption(idx)}
                            >
                                <span className="option-letter" aria-hidden="true">
                                    {state === 'is-correct' || state === 'is-answer' ? '✓' : state === 'is-wrong' ? '✗' : t.optionLetters[idx]}
                                </span>
                                <span className="option-text">{opt}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Result */}
                {answered && (
                    <div className={`result ${answerState === 'correct' ? 'is-correct' : 'is-wrong'}`} role="status">
                        <span className="result-text">
                            {answerState === 'correct'
                                ? t.feedbackCorrect
                                : t.feedbackWrong(currentQ.options[currentQ.answer])}
                        </span>
                        <button type="button" className="next-btn" onClick={() => nextQuestion()}>
                            {t.nextQuestion} →
                        </button>
                    </div>
                )}
            </main>

            {/* Actions */}
            <footer className="game-actions">
                <button type="button" onClick={() => nextQuestion()} className="action-btn btn-skip">
                    {t.skip}
                </button>
                {settings.removeOneEnabled && (
                    <button
                        type="button"
                        onClick={removeWrongOption}
                        disabled={answered || options.length - disabledOptions.length <= 2}
                        className="action-btn btn-remove"
                    >
                        {t.removeOne}
                    </button>
                )}
                <button type="button" onClick={() => navigate('/')} className="action-btn btn-leave">
                    {t.leave}
                </button>
            </footer>
        </div>
    );
}
