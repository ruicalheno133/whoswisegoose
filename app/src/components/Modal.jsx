import './Modal.css';
import { strings } from '../i18n';

export default function Modal({ onClose, lang = 'en' }) {
    const r = strings(lang).rules;
    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <h2 className="game-rules-title">{r.title}</h2>
                <p>{r.intro[0]}<span className='game-title'>Who's Wise Goose?</span>{r.intro[1]}</p>
                <p>{r.swap}</p>
                <p>{r.clue}</p>
                <p>{r.answer}</p>
                <p>{r.outro[0]}<span className='game-title'>{r.outro[1]}</span></p>
                <button onClick={onClose} className="bg-blue-600 text-white px-4 py-2 rounded-xl">{r.close}</button>
            </div>
        </div>
    );
}
