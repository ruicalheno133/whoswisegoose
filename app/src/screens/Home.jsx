import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/Modal';
import useSpeech from '../hooks/useSpeech';
import {
    CATEGORIES,
    DIFFICULTIES,
    loadSettings,
    saveSettings,
    difficultyValues,
} from '../settings';
import { LANGUAGES, getQuestions, speechLang, categoryName, strings, piperVoiceFor, piperVoiceSizeMB } from '../i18n';
import './Home.css';

function Toggle({ checked, onChange, label, hint }) {
    return (
        <label className="setting-row">
            <span className="setting-text">
                <span className="setting-label">{label}</span>
                {hint && <span className="setting-hint">{hint}</span>}
            </span>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label}
                className={`switch ${checked ? 'on' : ''}`}
                onClick={() => onChange(!checked)}
            >
                <span className="switch-knob" />
            </button>
        </label>
    );
}

function Stepper({ value, onChange, min, max, step = 1, label, hint, unit = 's', disabled = false }) {
    const clamp = v => Math.min(max, Math.max(min, v));
    return (
        <div className={`setting-row ${disabled ? 'is-disabled' : ''}`}>
            <span className="setting-text">
                <span className="setting-label">{label}</span>
                {hint && <span className="setting-hint">{hint}</span>}
            </span>
            <div className="stepper">
                <button
                    type="button"
                    aria-label={`− ${label}`}
                    disabled={disabled || value <= min}
                    onClick={() => onChange(clamp(value - step))}
                >−</button>
                <span className="stepper-value">{value}{unit}</span>
                <button
                    type="button"
                    aria-label={`+ ${label}`}
                    disabled={disabled || value >= max}
                    onClick={() => onChange(clamp(value + step))}
                >+</button>
            </div>
        </div>
    );
}

function Segmented({ options, value, onChange, label }) {
    return (
        <div className="segmented" role="radiogroup" aria-label={label}>
            {options.map(o => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={value === o.value}
                    title={o.title}
                    className={value === o.value ? 'active' : ''}
                    onClick={() => onChange(o.value)}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

export default function Home() {
    const navigate = useNavigate();
    const [showModal, setShowModal] = useState(false);
    const [settings, setSettings] = useState(loadSettings);
    const lang = settings.language;
    const t = strings(lang);
    const {
        supported: ttsSupported, speak, hasVoice, piperStatus, piperProgress, downloadPiper,
    } = useSpeech({
        lang: speechLang(lang),
        rate: settings.speechRate,
        piperVoiceId: piperVoiceFor(lang, settings),
    });
    const neuralSizeMB = piperVoiceSizeMB(lang);
    const neuralAvailable = neuralSizeMB > 0;
    // With read-aloud on, the countdown starts after the reading instead
    const readingTimeUnused = ttsSupported && settings.autoRead;

    useEffect(() => saveSettings(settings), [settings]);

    const update = patch => setSettings(prev => ({ ...prev, ...patch }));

    const toggleIn = (key, item) =>
        setSettings(prev => ({
            ...prev,
            [key]: prev[key].includes(item)
                ? prev[key].filter(x => x !== item)
                : [...prev[key], item],
        }));

    // Question counts for the badges and the "ready" summary
    const counts = useMemo(() => {
        const diffVals = difficultyValues(settings.difficulties);
        const byCategory = {};
        const byDifficulty = {};
        let available = 0;
        for (const q of getQuestions(lang)) {
            const inDiff = diffVals.length === 0 || diffVals.includes(q.difficulty);
            const inCat = settings.categories.length === 0 || settings.categories.includes(q.category);
            if (inDiff) byCategory[q.category] = (byCategory[q.category] || 0) + 1;
            const d = DIFFICULTIES.find(d => d.values.includes(q.difficulty));
            if (d && inCat) byDifficulty[d.id] = (byDifficulty[d.id] || 0) + 1;
            if (settings.categories.includes(q.category) && diffVals.includes(q.difficulty)) available++;
        }
        return { byCategory, byDifficulty, available };
    }, [settings.categories, settings.difficulties, lang]);

    const allCategoriesSelected = settings.categories.length === CATEGORIES.length;
    const canStart = counts.available > 0;

    let startHint = t.questionsReady(counts.available);
    if (settings.categories.length === 0) startHint = t.pickCategory;
    else if (settings.difficulties.length === 0) startHint = t.pickDifficulty;
    else if (counts.available === 0) startHint = t.noMatches;

    const startGame = () => {
        if (!canStart) return;
        navigate('/game', { state: { settings } });
    };

    return (
        <div className="setup" lang={speechLang(lang)}>
            <header className="setup-header">
                <button type="button" className="icon-btn" onClick={() => setShowModal(true)} aria-label={t.howToPlay} title={t.howToPlay}>❓</button>
                <img src="/whoswisegoose/logo.png" alt="Who's Wise Goose" className="setup-logo" />
                <div className="header-actions">
                    <Segmented
                        label={t.language}
                        value={lang}
                        onChange={v => update({ language: v })}
                        options={LANGUAGES.map(l => ({
                            value: l.id,
                            label: `${l.flag} ${l.id.toUpperCase()}`,
                            title: l.label,
                        }))}
                    />
                    <button type="button" className="icon-btn" onClick={() => navigate('/stats')} aria-label={t.viewStats} title={t.viewStats}>📊</button>
                </div>
            </header>

            <main className="setup-main">
                <div className="setup-col setup-col-wide">
                    {/* Categories */}
                    <section className="card">
                        <div className="card-head">
                            <h2 className="card-title">{t.categories}</h2>
                            <button
                                type="button"
                                className="link-btn"
                                onClick={() => update({ categories: allCategoriesSelected ? [] : CATEGORIES.map(c => c.name) })}
                            >
                                {allCategoriesSelected ? t.clearAll : t.selectAll}
                            </button>
                        </div>
                        <div className="chip-grid">
                            {CATEGORIES.map(({ name, icon }) => {
                                const selected = settings.categories.includes(name);
                                return (
                                    <button
                                        key={name}
                                        type="button"
                                        aria-pressed={selected}
                                        className={`chip ${selected ? 'selected' : ''}`}
                                        onClick={() => toggleIn('categories', name)}
                                    >
                                        <span className="chip-icon" aria-hidden="true">{icon}</span>
                                        <span className="chip-name">{categoryName(name, lang)}</span>
                                        <span className="chip-count">{counts.byCategory[name] || 0}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Difficulty */}
                    <section className="card">
                        <div className="card-head">
                            <h2 className="card-title">{t.difficulty}</h2>
                        </div>
                        <div className="difficulty-grid">
                            {DIFFICULTIES.map(d => {
                                const selected = settings.difficulties.includes(d.id);
                                return (
                                    <button
                                        key={d.id}
                                        type="button"
                                        aria-pressed={selected}
                                        className={`difficulty ${selected ? 'selected' : ''}`}
                                        onClick={() => toggleIn('difficulties', d.id)}
                                    >
                                        <span className="difficulty-eggs" aria-hidden="true">{'🥚'.repeat(d.eggs)}</span>
                                        <span className="difficulty-label">{t.difficultyLabels[d.id]}</span>
                                        <span className="difficulty-count">{t.questionsCount(counts.byDifficulty[d.id] || 0)}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                </div>

                <div className="setup-col">
                    {/* Timer */}
                    <section className="card">
                        <div className="card-head">
                            <h2 className="card-title">{t.timer}</h2>
                        </div>
                        <Toggle
                            label={t.useTimer}
                            hint={t.useTimerHint}
                            checked={settings.timerEnabled}
                            onChange={v => update({ timerEnabled: v })}
                        />
                        {settings.timerEnabled && (
                            <div className="setting-group">
                                <Stepper
                                    label={t.readingTime}
                                    hint={readingTimeUnused ? t.readingTimeAutoReadHint : t.readingTimeHint}
                                    disabled={readingTimeUnused}
                                    value={settings.readingTime}
                                    min={0} max={60} step={5}
                                    onChange={v => update({ readingTime: v })}
                                />
                                <div className="setting-row">
                                    <span className="setting-text">
                                        <span className="setting-label">{t.answerTime}</span>
                                        <span className="setting-hint">
                                            {settings.timerMode === 'random' ? t.answerTimeRandomHint : t.answerTimeFixedHint}
                                        </span>
                                    </span>
                                    <Segmented
                                        label={t.answerTime}
                                        value={settings.timerMode}
                                        onChange={v => update({ timerMode: v })}
                                        options={[
                                            { value: 'random', label: t.random },
                                            { value: 'fixed', label: t.fixed },
                                        ]}
                                    />
                                </div>
                                {settings.timerMode === 'fixed' ? (
                                    <Stepper
                                        label={t.secondsToAnswer}
                                        value={settings.answerTime}
                                        min={5} max={120} step={5}
                                        onChange={v => update({ answerTime: v })}
                                    />
                                ) : (
                                    <>
                                        <Stepper
                                            label={t.shortest}
                                            value={settings.answerTimeMin}
                                            min={5} max={settings.answerTimeMax} step={5}
                                            onChange={v => update({ answerTimeMin: v })}
                                        />
                                        <Stepper
                                            label={t.longest}
                                            value={settings.answerTimeMax}
                                            min={settings.answerTimeMin} max={120} step={5}
                                            onChange={v => update({ answerTimeMax: v })}
                                        />
                                    </>
                                )}
                                <Toggle
                                    label={t.timerSound}
                                    checked={settings.timerSound}
                                    onChange={v => update({ timerSound: v })}
                                />
                            </div>
                        )}
                    </section>

                    {/* Gameplay & voice */}
                    <section className="card">
                        <div className="card-head">
                            <h2 className="card-title">{t.gameplayVoice}</h2>
                        </div>
                        <Toggle
                            label={t.allowRemoveOne}
                            hint={t.allowRemoveOneHint}
                            checked={settings.removeOneEnabled}
                            onChange={v => update({ removeOneEnabled: v })}
                        />
                        {ttsSupported ? (
                            <>
                                {neuralAvailable && (
                                    <div className="setting-row">
                                        <span className="setting-text">
                                            <span className="setting-label">{t.voiceType}</span>
                                            <span className="setting-hint">
                                                {settings.voiceEngine === 'neural' ? t.voiceNeuralHint(neuralSizeMB) : t.voiceSystemHint}
                                            </span>
                                            {settings.voiceEngine === 'neural' && (
                                                piperStatus === 'downloading' ? (
                                                    <span className="voice-status">
                                                        <span className="progress"><span style={{ width: `${Math.round(piperProgress * 100)}%` }} /></span>
                                                        {t.voiceDownloading(piperProgress)}
                                                    </span>
                                                ) : piperStatus === 'ready' ? (
                                                    <span className="voice-status ok">{t.voiceReady}</span>
                                                ) : (piperStatus === 'missing' || piperStatus === 'error') ? (
                                                    <button type="button" className="link-btn link-btn-left" onClick={downloadPiper}>
                                                        {piperStatus === 'error' ? t.voiceError : t.voiceMissing(neuralSizeMB)}
                                                    </button>
                                                ) : null
                                            )}
                                        </span>
                                        <Segmented
                                            label={t.voiceType}
                                            value={settings.voiceEngine}
                                            onChange={v => update({ voiceEngine: v })}
                                            options={[
                                                { value: 'neural', label: t.voiceNeural },
                                                { value: 'system', label: t.voiceSystem },
                                            ]}
                                        />
                                    </div>
                                )}
                                <Toggle
                                    label={t.readAloudSetting}
                                    hint={t.readAloudSettingHint}
                                    checked={settings.autoRead}
                                    onChange={v => update({ autoRead: v })}
                                />
                                <div className="setting-row">
                                    <span className="setting-text">
                                        <span className="setting-label">{t.voiceSpeed}</span>
                                        <button
                                            type="button"
                                            className="link-btn link-btn-left"
                                            onClick={() => speak(t.testVoicePhrase)}
                                        >
                                            {t.testVoice}
                                        </button>
                                    </span>
                                    <Segmented
                                        label={t.voiceSpeed}
                                        value={settings.speechRate}
                                        onChange={v => update({ speechRate: v })}
                                        options={[
                                            { value: 0.75, label: t.slow },
                                            { value: 1, label: t.normal },
                                            { value: 1.25, label: t.fast },
                                        ]}
                                    />
                                </div>
                                {!hasVoice && <p className="setting-hint setting-warning">{t.noVoice}</p>}
                            </>
                        ) : (
                            <p className="setting-hint">{t.ttsUnsupported}</p>
                        )}
                    </section>
                </div>
            </main>

            <footer className="start-bar">
                <span className={`start-hint ${canStart ? '' : 'muted'}`}>{startHint}</span>
                <button type="button" className="start-btn" disabled={!canStart} onClick={startGame}>
                    {t.startGame}
                </button>
            </footer>

            {showModal && <Modal lang={lang} onClose={() => setShowModal(false)} />}
        </div>
    );
}
