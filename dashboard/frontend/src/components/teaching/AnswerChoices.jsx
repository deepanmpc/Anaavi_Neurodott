import React from 'react';

const AnswerChoices = ({ choices, onAnswer, disabled }) => {
    if (!choices || choices.length === 0) return null;

    return (
        <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            justifyContent: 'center',
            marginTop: 20
        }}>
            {choices.map((choice, index) => (
                <button
                    key={index}
                    onClick={() => onAnswer(choice)}
                    disabled={disabled}
                    style={{
                        padding: '16px 32px',
                        fontSize: 24,
                        fontWeight: 700,
                        backgroundColor: disabled ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)',
                        color: disabled ? 'var(--vs-text-muted)' : 'var(--vs-text-primary)',
                        border: `1px solid ${disabled ? 'var(--vs-border)' : 'var(--vs-border-glow)'}`,
                        borderRadius: 8,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        boxShadow: 'none',
                        transition: 'all 0.2s ease',
                        minWidth: 100
                    }}
                    onMouseOver={(e) => {
                        if (!disabled) {
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.borderColor = 'var(--vs-accent-voice)';
                            e.target.style.boxShadow = '0 0 16px rgba(34, 211, 238, 0.15)';
                        }
                    }}
                    onMouseOut={(e) => {
                        if (!disabled) {
                            e.target.style.transform = 'none';
                            e.target.style.borderColor = 'var(--vs-border-glow)';
                            e.target.style.boxShadow = 'none';
                        }
                    }}
                >
                    {choice}
                </button>
            ))}
        </div>
    );
};

export default AnswerChoices;
