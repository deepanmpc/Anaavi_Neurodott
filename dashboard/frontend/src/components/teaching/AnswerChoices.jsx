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
                        backgroundColor: disabled ? '#f1f5f9' : '#ffffff',
                        color: disabled ? '#94a3b8' : '#1e293b',
                        border: `2px solid ${disabled ? '#e2e8f0' : '#cbd5e1'}`,
                        borderRadius: 16,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        boxShadow: disabled ? 'none' : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.2s ease',
                        minWidth: 120
                    }}
                    onMouseOver={(e) => {
                        if (!disabled) {
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                            e.target.style.borderColor = '#94a3b8';
                        }
                    }}
                    onMouseOut={(e) => {
                        if (!disabled) {
                            e.target.style.transform = 'none';
                            e.target.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                            e.target.style.borderColor = '#cbd5e1';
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
