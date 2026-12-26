// UI strings and question sets for each supported language.
import questionsEn from './data/wwg_questions.json';
import questionsPt from './data/wwg_questions.pt.json';
import batch2En from './data/wwg_questions_batch2.json';
import batch2Pt from './data/wwg_questions_batch2.pt.json';
import { PIPER_VOICES } from './tts/piper';

export const LANGUAGES = [
    { id: 'en', label: 'English', flag: '🇬🇧', speechLang: 'en-GB' },
    { id: 'pt', label: 'Português', flag: '🇵🇹', speechLang: 'pt-PT' },
];

// Both files list the same questions in the same order; categories stay in
// English in the data and are translated for display with categoryName().
const QUESTIONS = {
    en: [...questionsEn, ...batch2En],
    pt: [...questionsPt, ...batch2Pt],
};

export function getQuestions(lang) {
    return QUESTIONS[lang] || QUESTIONS.en;
}

// The Piper voice to use for this language and settings, or null for the system voice
export function piperVoiceFor(lang, settings) {
    if (settings.voiceEngine !== 'neural') return null;
    return PIPER_VOICES[lang]?.id || null;
}

export function piperVoiceSizeMB(lang) {
    return PIPER_VOICES[lang]?.sizeMB || 0;
}

export function speechLang(lang) {
    return (LANGUAGES.find(l => l.id === lang) || LANGUAGES[0]).speechLang;
}

const CATEGORY_PT = {
    'General Knowledge': 'Cultura Geral',
    'Science': 'Ciência',
    'History': 'História',
    'Geography': 'Geografia',
    'Entertainment': 'Entretenimento',
    'Sports': 'Desporto',
    'Art': 'Arte',
    'Literature': 'Literatura',
    'Technology': 'Tecnologia',
    'Food': 'Gastronomia',
    'Music': 'Música',
    'Movies': 'Cinema',
    'Politics': 'Política',
    'Nature': 'Natureza',
    'Mythology': 'Mitologia',
};

export function categoryName(category, lang) {
    return lang === 'pt' ? CATEGORY_PT[category] || category : category;
}

const STRINGS = {
    en: {
        howToPlay: 'How to play',
        viewStats: 'View stats',
        language: 'Language',
        categories: 'Categories',
        selectAll: 'Select all',
        clearAll: 'Clear all',
        difficulty: 'Difficulty',
        difficultyLabels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
        questionsCount: n => `${n} questions`,
        timer: 'Timer',
        useTimer: 'Use a timer',
        useTimerHint: 'Reading time, then a countdown to answer',
        readingTime: 'Reading time',
        readingTimeHint: 'Before the countdown starts',
        readingTimeAutoReadHint: 'Not used with read-aloud: the countdown starts after the reading',
        answerTime: 'Answer time',
        answerTimeRandomHint: 'A surprise length every question',
        answerTimeFixedHint: 'The same length every question',
        random: 'Random',
        fixed: 'Fixed',
        secondsToAnswer: 'Seconds to answer',
        shortest: 'Shortest',
        longest: 'Longest',
        timerSound: "Sound when time's up",
        gameplayVoice: 'Gameplay & voice',
        allowRemoveOne: 'Allow “Remove One”',
        allowRemoveOneHint: 'Lets players knock out a wrong answer',
        readAloudSetting: 'Read questions aloud',
        readAloudSettingHint: 'Reads each question and its options',
        voiceSpeed: 'Voice speed',
        slow: 'Slow',
        normal: 'Normal',
        fast: 'Fast',
        testVoice: '🔊 Test voice',
        testVoicePhrase: "Who's wise goose? Let's play!",
        voiceType: 'Voice',
        voiceNeural: 'Natural',
        voiceSystem: 'Device',
        voiceNeuralHint: mb => `Open-source neural voice (Piper). One-time ${mb} MB download.`,
        voiceSystemHint: "Uses your device's built-in voice.",
        voiceDownloading: p => `Downloading natural voice… ${Math.round(p * 100)}%`,
        voiceReady: 'Natural voice downloaded ✓',
        voiceMissing: mb => `Download voice (${mb} MB)`,
        voiceError: 'Download failed. Using the device voice. Tap to retry.',
        ttsUnsupported: "Read-aloud isn't supported in this browser.",
        noVoice: 'No English voice found on this device; the default voice will be used.',
        questionsReady: n => `${n} questions ready`,
        pickCategory: 'Pick at least one category',
        pickDifficulty: 'Pick at least one difficulty',
        noMatches: 'No questions match these choices',
        startGame: 'Start game',
        // Game
        skip: 'Skip',
        removeOne: 'Remove One',
        leave: 'Leave',
        readAloud: 'Read aloud 🔊',
        stop: 'Stop 🔇',
        readAloudTitle: 'Read question aloud',
        stopTitle: 'Stop reading',
        autoRead: on => `Auto-read: ${on ? 'On' : 'Off'}`,
        autoReadTitle: 'Automatically read each question',
        hideTimer: 'Hide timer',
        showTimer: 'Show timer',
        readingCountdown: s => `Reading time: ${s}s`,
        timesUp: "Time's up! 🔔",
        waitingForRead: 'Reading the question… 🔊',
        questionNumber: n => `Question ${n}`,
        autoShort: 'Auto',
        nextQuestion: 'Next question',
        feedbackCorrect: 'Correct! 🎉',
        feedbackWrong: answer => `Wrong. The answer is ${answer}`,
        correct: 'Correct!',
        wrong: answer => `Wrong. The answer is ${answer}.`,
        optionLetters: ['A', 'B', 'C', 'D', 'E', 'F'],
        // Stats
        gameStats: 'Stats',
        questionsSeen: 'Total Questions Seen:',
        backToSetup: 'Back to Setup',
        back: 'Back',
        statsSubtitle: 'How much of the question bank you have played',
        overallProgress: 'Questions seen',
        ofTotal: total => `of ${total}`,
        seenLabel: 'Seen',
        remainingLabel: 'Still to play',
        completedLabel: 'Categories completed',
        byCategory: 'By category',
        byDifficulty: 'By difficulty',
        meterLabel: (name, used, total, pct) => `${name}: ${used} of ${total} seen (${pct}%)`,
        completeBadge: 'Complete',
        nothingYet: "You haven't played any questions yet. Start a game and your progress shows up here.",
        // Rules
        rules: {
            title: 'Game Rules',
            intro: ['Welcome to ', ". This is your trusty companion app. To start the game pick the categories you want and how hard you want the questions to be."],
            swap: 'Play a SWAP card? Just hit the SKIP button to get a fresh question — no questions asked.',
            clue: 'Play a CLUE card? Tap REMOVE ONE to take away one wrong option and make things easier.',
            answer: 'When the player answers, click their option to see if they got it right or wrong.',
            outro: ['Now, let’s get started and see who is ', 'The Wisest Goose!'],
            close: 'Close',
        },
    },
    pt: {
        howToPlay: 'Como jogar',
        viewStats: 'Ver estatísticas',
        language: 'Idioma',
        categories: 'Categorias',
        selectAll: 'Selecionar todas',
        clearAll: 'Limpar todas',
        difficulty: 'Dificuldade',
        difficultyLabels: { easy: 'Fácil', medium: 'Média', hard: 'Difícil' },
        questionsCount: n => `${n} perguntas`,
        timer: 'Temporizador',
        useTimer: 'Usar temporizador',
        useTimerHint: 'Tempo de leitura, depois contagem para responder',
        readingTime: 'Tempo de leitura',
        readingTimeHint: 'Antes de começar a contagem',
        readingTimeAutoReadHint: 'Não se aplica com leitura em voz alta: a contagem começa após a leitura',
        answerTime: 'Tempo de resposta',
        answerTimeRandomHint: 'Uma duração surpresa em cada pergunta',
        answerTimeFixedHint: 'A mesma duração em cada pergunta',
        random: 'Aleatório',
        fixed: 'Fixo',
        secondsToAnswer: 'Segundos para responder',
        shortest: 'Mínimo',
        longest: 'Máximo',
        timerSound: 'Som quando o tempo acaba',
        gameplayVoice: 'Jogo e voz',
        allowRemoveOne: 'Permitir “Remover Uma”',
        allowRemoveOneHint: 'Permite eliminar uma resposta errada',
        readAloudSetting: 'Ler perguntas em voz alta',
        readAloudSettingHint: 'Lê cada pergunta e as suas opções',
        voiceSpeed: 'Velocidade da voz',
        slow: 'Lenta',
        normal: 'Normal',
        fast: 'Rápida',
        testVoice: '🔊 Testar voz',
        testVoicePhrase: 'Quem é o ganso mais sábio? Vamos jogar!',
        voiceType: 'Voz',
        voiceNeural: 'Natural',
        voiceSystem: 'Dispositivo',
        voiceNeuralHint: mb => `Voz neural de código aberto (Piper). Descarga única de ${mb} MB.`,
        voiceSystemHint: 'Usa a voz incluída no dispositivo.',
        voiceDownloading: p => `A descarregar voz natural… ${Math.round(p * 100)}%`,
        voiceReady: 'Voz natural descarregada ✓',
        voiceMissing: mb => `Descarregar voz (${mb} MB)`,
        voiceError: 'A descarga falhou. A usar a voz do dispositivo. Toca para tentar de novo.',
        ttsUnsupported: 'A leitura em voz alta não é suportada neste navegador.',
        noVoice: 'Não foi encontrada uma voz em português neste dispositivo; será usada a voz predefinida.',
        questionsReady: n => `${n} perguntas prontas`,
        pickCategory: 'Escolhe pelo menos uma categoria',
        pickDifficulty: 'Escolhe pelo menos uma dificuldade',
        noMatches: 'Nenhuma pergunta corresponde a estas escolhas',
        startGame: 'Começar',
        // Game
        skip: 'Saltar',
        removeOne: 'Remover Uma',
        leave: 'Sair',
        readAloud: 'Ler em voz alta 🔊',
        stop: 'Parar 🔇',
        readAloudTitle: 'Ler a pergunta em voz alta',
        stopTitle: 'Parar a leitura',
        autoRead: on => `Leitura automática: ${on ? 'Ligada' : 'Desligada'}`,
        autoReadTitle: 'Ler cada pergunta automaticamente',
        hideTimer: 'Esconder temporizador',
        showTimer: 'Mostrar temporizador',
        readingCountdown: s => `Tempo de leitura: ${s}s`,
        timesUp: 'Acabou o tempo! 🔔',
        waitingForRead: 'A ler a pergunta… 🔊',
        questionNumber: n => `Pergunta ${n}`,
        autoShort: 'Auto',
        nextQuestion: 'Próxima pergunta',
        feedbackCorrect: 'Certo! 🎉',
        feedbackWrong: answer => `Errado. A resposta certa é ${answer}`,
        correct: 'Certo!',
        wrong: answer => `Errado. A resposta certa é ${answer}.`,
        optionLetters: ['A', 'B', 'C', 'D', 'E', 'F'],
        // Stats
        gameStats: 'Estatísticas',
        questionsSeen: 'Perguntas vistas:',
        backToSetup: 'Voltar à configuração',
        back: 'Voltar',
        statsSubtitle: 'Quanto do banco de perguntas já jogaste',
        overallProgress: 'Perguntas vistas',
        ofTotal: total => `de ${total}`,
        seenLabel: 'Vistas',
        remainingLabel: 'Por jogar',
        completedLabel: 'Categorias completas',
        byCategory: 'Por categoria',
        byDifficulty: 'Por dificuldade',
        meterLabel: (name, used, total, pct) => `${name}: ${used} de ${total} vistas (${pct}%)`,
        completeBadge: 'Completa',
        nothingYet: 'Ainda não jogaste nenhuma pergunta. Começa um jogo e o teu progresso aparece aqui.',
        // Rules
        rules: {
            title: 'Regras do Jogo',
            intro: ['Bem-vindo ao ', '. Esta é a tua app de companhia. Para começar, escolhe as categorias que queres e a dificuldade das perguntas.'],
            swap: 'Jogaste uma carta SWAP? Carrega em SALTAR para uma pergunta nova — sem mais perguntas.',
            clue: 'Jogaste uma carta CLUE? Carrega em REMOVER UMA para eliminar uma opção errada e facilitar.',
            answer: 'Quando o jogador responder, carrega na opção escolhida para ver se acertou ou errou.',
            outro: ['Agora, vamos começar e ver quem é ', 'o Ganso Mais Sábio!'],
            close: 'Fechar',
        },
    },
};

export function strings(lang) {
    return STRINGS[lang] || STRINGS.en;
}
