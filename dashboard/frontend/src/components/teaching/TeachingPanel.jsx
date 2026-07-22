import React from 'react';
import AnswerChoices from './AnswerChoices';
import TeachingFeedback from './TeachingFeedback';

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
            <div style={{
                textAlign: 'center',
                padding: 40,
                color: '#94a3b8',
                fontSize: 16,
                fontWeight: 500,
                backgroundColor: 'rgba(255,255,255,0.6)',
                borderRadius: 20,
                border: '2px dashed #cbd5e1'
            }}>
                Waiting for the next activity...
            </div>
        );
    }

    return (
        <div style={{
            backgroundColor: '#ffffff',
            borderRadius: 24,
            padding: '32px',
            boxShadow: '0 10px 40px rgba(148, 163, 184, 0.15)',
            width: '100%',
            maxWidth: 800,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
        }}>
            {/* Visual Items */}
            {activity.visualItems && activity.visualItems.length > 0 && (
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: 16,
                    marginBottom: 32,
                    minHeight: 80,
                    alignItems: 'center'
                }}>
                    {activity.visualItems.map((item, idx) => (
                        <div key={idx} style={{ fontSize: 64, animation: 'popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) backwards', animationDelay: `${idx * 0.1}s` }}>
                            {emojiMap[item] || item}
                        </div>
                    ))}
                </div>
            )}

            {activity.activityType === 'COUNT_OBJECTS' && activity.visualItems && activity.visualItems.length > 0 && (
                <div style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: '#94a3b8',
                    marginBottom: 16,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase'
                }}>
                    Count the items above!
                </div>
            )}

            {/* Instruction / Question */}
            <h2 style={{
                fontSize: 24,
                fontWeight: 700,
                color: '#1e293b',
                textAlign: 'center',
                marginBottom: 24,
                lineHeight: 1.4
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
                    style={{
                        padding: '12px 24px',
                        backgroundColor: 'transparent',
                        color: (disabled || !!feedback) ? '#94a3b8' : '#3b82f6',
                        border: `2px solid ${(disabled || !!feedback) ? '#e2e8f0' : '#bfdbfe'}`,
                        borderRadius: 12,
                        fontSize: 16,
                        fontWeight: 700,
                        cursor: (disabled || !!feedback) ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'all 0.2s'
                    }}
                >
                    <span style={{ fontSize: 20 }}>💡</span> Hint
                </button>
                <button
                    onClick={() => onRepeat(activity.activityId)}
                    disabled={disabled}
                    style={{
                        padding: '12px 24px',
                        backgroundColor: 'transparent',
                        color: disabled ? '#94a3b8' : '#64748b',
                        border: `2px solid ${disabled ? '#e2e8f0' : '#cbd5e1'}`,
                        borderRadius: 12,
                        fontSize: 16,
                        fontWeight: 700,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'all 0.2s'
                    }}
                >
                    <span style={{ fontSize: 20 }}>🔁</span> Repeat
                </button>
            </div>

            <style>{`
                @keyframes popIn {
                    from { transform: scale(0); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default TeachingPanel;
