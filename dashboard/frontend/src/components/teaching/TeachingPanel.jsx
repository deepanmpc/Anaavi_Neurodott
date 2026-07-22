import React from 'react';
import AnswerChoices from './AnswerChoices';
import TeachingFeedback from './TeachingFeedback';
import SessionGlassSurface from '../voice/SessionGlassSurface';
import { Lightbulb, RotateCw } from 'lucide-react';
import './teachingPanel.css';

const emojiMap = {
    'star': '⭐',
    'apple': '🍎',
    'flower': '🌸',
    'butterfly': '🦋',
    'ball': '⚽',
    'fish': '🐟',
    'bird': '🐦',
    'triangle': '🔺',
    'circle': '🔵',
    'square': '🟩',
    'rectangle': '🟦', // approximation
    'pentagon': '⬟',
    'hexagon': '⬢',
    'octagon': '🛑',
    'cat': '🐱',
    'dog': '🐶',
    'puppy': '🐶',
    'kitten': '🐱',
    'bird_animal': '🐦',
    'chair': '🪑',
    'car': '🚗',
    'sky': '⛅',
    'happy_face': '😊',
    'sad_face': '😢',
    'library': '📚',
    'kitchen': '🍳',
    'garden': '🌷',
    'cub': '🐻',
    'spring': '🌱',
    'autumn': '🍂',
    'autumn_leaves': '🍂',
    'winter': '❄️',
    'coin': '🪙',
    'bee': '🐝',
    'shell': '🐚',
    'ladybug': '🐞',
    'oval': '🥚',
    'heart': '❤️',
    'diamond': '💎',
    'moon': '🌙',
    'sun': '☀️',
    'tree': '🌳',
    'house': '🏠',
    'book': '📖',
    'pencil': '✏️',
    'clock': '🕐',
    'rainbow': '🌈'
};

const TeachingPanel = ({ activity, feedback, onAnswer, onHint, onRepeat, disabled }) => {
    if (!activity) {
        return (
            <div className="tp-waiting">
                Waiting for the next activity...
            </div>
        );
    }

    return (
        <SessionGlassSurface className="tp-container" standard>
            {/* Visual Items */}
            {activity.visualItems && activity.visualItems.length > 0 && (
                <div className="tp-visual-items">
                    {activity.visualItems.map((item, idx) => (
                        <div key={idx} className="tp-visual-item" style={{ animationDelay: `${idx * 0.1}s` }}>
                            {emojiMap[item] || item}
                        </div>
                    ))}
                </div>
            )}

            {activity.activityType === 'COUNT_OBJECTS' && activity.visualItems && activity.visualItems.length > 0 && (
                <div className="tp-counter-badge">
                    Count the items above!
                </div>
            )}

            {/* Instruction */}
            <h2 style={{
                fontSize: 24,
                fontWeight: 800,
                color: 'var(--vs-text-primary)',
                textAlign: 'center',
                margin: '0 0 32px 0',
                maxWidth: 600
            }}>
                {activity.instruction}
            </h2>

            {/* Answer Choices */}
            {activity.choices && activity.choices.length > 0 && (
                <AnswerChoices 
                    choices={activity.choices}
                    onAnswer={(ans) => onAnswer(activity.activityId, ans)}
                    disabled={disabled || !!feedback}
                />
            )}

            {/* Feedback */}
            <TeachingFeedback feedback={feedback} />

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 16, marginTop: 32 }}>
                <button
                    onClick={() => onHint(activity.activityId)}
                    disabled={disabled || !!feedback}
                    className="vs-interactive"
                    style={{
                        padding: '12px 24px',
                        backgroundColor: 'transparent',
                        color: (disabled || !!feedback) ? 'var(--vs-text-muted)' : 'var(--vs-accent-voice)',
                        border: `1px solid ${(disabled || !!feedback) ? 'var(--vs-border)' : 'var(--vs-border-glow)'}`,
                        borderRadius: 8,
                        fontSize: 16,
                        fontWeight: 700,
                        cursor: (disabled || !!feedback) ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'all 0.2s'
                    }}
                >
                    <Lightbulb size={20} /> Hint
                </button>
                <button
                    onClick={() => onRepeat(activity.activityId)}
                    disabled={disabled}
                    className="vs-interactive"
                    style={{
                        padding: '12px 24px',
                        backgroundColor: 'transparent',
                        color: disabled ? 'var(--vs-text-muted)' : 'var(--vs-text-secondary)',
                        border: `1px solid ${disabled ? 'var(--vs-border)' : 'var(--vs-border-glow)'}`,
                        borderRadius: 8,
                        fontSize: 16,
                        fontWeight: 700,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'all 0.2s'
                    }}
                >
                    <RotateCw size={20} /> Repeat
                </button>
            </div>
        </SessionGlassSurface>
    );
};

export default TeachingPanel;
