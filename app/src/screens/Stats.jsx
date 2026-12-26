import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATEGORIES, DIFFICULTIES, loadSettings } from '../settings';
import { getQuestions, categoryName, speechLang, strings } from '../i18n';
import './Stats.css';

function getStoredQIDs() {
    try {
        return JSON.parse(localStorage.getItem('usedQIDs') || '[]');
    } catch {
        return [];
    }
}

const pct = (used, total) => (total ? Math.round((used / total) * 100) : 0);

// Horizontal progress meter: gold fill on a pale-gold track (same hue ramp)
function Meter({ used, total, label }) {
    const value = pct(used, total);
    return (
        <div
            className="meter"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={used}
            aria-label={label}
            title={label}
        >
            <span className="meter-fill" style={{ width: `${value}%` }} />
        </div>
    );
}

// Overall progress as a ring with the headline number in the middle
function Ring({ value }) {
    const r = 52;
    const c = 2 * Math.PI * r;
    return (
        <svg className="ring" viewBox="0 0 120 120" aria-hidden="true">
            <circle className="ring-track" cx="60" cy="60" r={r} />
            <circle
                className="ring-fill"
                cx="60" cy="60" r={r}
                strokeDasharray={c}
                strokeDashoffset={c * (1 - value / 100)}
            />
        </svg>
    );
}

export default function Stats() {
    const navigate = useNavigate();
    const lang = loadSettings().language;
    const t = strings(lang);

    const stats = useMemo(() => {
        const used = new Set(getStoredQIDs());
        const questions = getQuestions(lang);
        const byCategory = Object.fromEntries(CATEGORIES.map(c => [c.name, { used: 0, total: 0 }]));
        const byDifficulty = Object.fromEntries(DIFFICULTIES.map(d => [d.id, { used: 0, total: 0 }]));
        let seen = 0;
        for (const q of questions) {
            const isUsed = used.has(q.qid);
            if (isUsed) seen++;
            const cat = byCategory[q.category] || (byCategory[q.category] = { used: 0, total: 0 });
            cat.total++;
            if (isUsed) cat.used++;
            const d = DIFFICULTIES.find(d => d.values.includes(q.difficulty));
            if (d) {
                byDifficulty[d.id].total++;
                if (isUsed) byDifficulty[d.id].used++;
            }
        }
        const completed = Object.values(byCategory).filter(c => c.total > 0 && c.used === c.total).length;
        return { total: questions.length, seen, byCategory, byDifficulty, completed };
    }, [lang]);

    const overall = pct(stats.seen, stats.total);

    return (
        <div className="stats" lang={speechLang(lang)}>
            <header className="stats-header">
                <button type="button" className="back-btn" onClick={() => navigate('/')}>
                    ← {t.back}
                </button>
                <img src="/whoswisegoose/logo.png" alt="Who's Wise Goose" className="stats-logo" />
                <span className="header-spacer" aria-hidden="true" />
            </header>

            <div className="stats-title-block">
                <h1 className="stats-title">{t.gameStats}</h1>
                <p className="stats-subtitle">{t.statsSubtitle}</p>
            </div>

            {/* Headline */}
            <section className="card hero">
                <div className="hero-ring">
                    <Ring value={overall} />
                    <div className="hero-ring-label">
                        <span className="hero-pct">{overall}%</span>
                    </div>
                </div>
                <div className="hero-tiles">
                    <div className="tile">
                        <span className="tile-label">{t.seenLabel}</span>
                        <span className="tile-value">{stats.seen}<small> {t.ofTotal(stats.total)}</small></span>
                    </div>
                    <div className="tile">
                        <span className="tile-label">{t.remainingLabel}</span>
                        <span className="tile-value">{stats.total - stats.seen}</span>
                    </div>
                    <div className="tile">
                        <span className="tile-label">{t.completedLabel}</span>
                        <span className="tile-value">{stats.completed}<small> / {CATEGORIES.length}</small></span>
                    </div>
                </div>
            </section>

            {stats.seen === 0 && <p className="empty-note">{t.nothingYet}</p>}

            <div className="stats-columns">
                {/* By difficulty */}
                <section className="card">
                    <h2 className="card-title">{t.byDifficulty}</h2>
                    <div className="difficulty-rows">
                        {DIFFICULTIES.map(d => {
                            const s = stats.byDifficulty[d.id];
                            const name = t.difficultyLabels[d.id];
                            return (
                                <div key={d.id} className="row">
                                    <div className="row-head">
                                        <span className="row-name">
                                            <span className="row-icon eggs" aria-hidden="true">{'🥚'.repeat(d.eggs)}</span>
                                            {name}
                                        </span>
                                        <span className="row-value">{s.used} / {s.total} · {pct(s.used, s.total)}%</span>
                                    </div>
                                    <Meter used={s.used} total={s.total} label={t.meterLabel(name, s.used, s.total, pct(s.used, s.total))} />
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* By category */}
                <section className="card card-wide">
                    <h2 className="card-title">{t.byCategory}</h2>
                    <div className="category-rows">
                        {CATEGORIES.map(({ name, icon }) => {
                            const s = stats.byCategory[name];
                            const label = categoryName(name, lang);
                            const done = s.total > 0 && s.used === s.total;
                            return (
                                <div key={name} className="row">
                                    <div className="row-head">
                                        <span className="row-name">
                                            <span className="row-icon" aria-hidden="true">{icon}</span>
                                            {label}
                                            {done && <span className="badge">✓ {t.completeBadge}</span>}
                                        </span>
                                        <span className="row-value">{s.used} / {s.total} · {pct(s.used, s.total)}%</span>
                                    </div>
                                    <Meter used={s.used} total={s.total} label={t.meterLabel(label, s.used, s.total, pct(s.used, s.total))} />
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
}
