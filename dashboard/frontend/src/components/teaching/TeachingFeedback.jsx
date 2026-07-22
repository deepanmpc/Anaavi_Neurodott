import React from 'react';

const TeachingFeedback = ({ feedback }) => {
    if (!feedback) return null;

    const isHint = feedback.isHint;
    const isCorrect = feedback.isCorrect;
    
    let bg, border, color, icon;
    if (isHint) {
        bg = '#eff6ff'; border = '#bfdbfe'; color = '#1e40af'; icon = '💡';
    } else if (isCorrect) {
        bg = '#f0fdf4'; border = '#bbf7d0'; color = '#166534'; icon = '🌟';
    } else {
        bg = '#fff7ed'; border = '#fdba74'; color = '#9a3412'; icon = '💪';
    }

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            backgroundColor: bg,
            border: `2px solid ${border}`,
            borderRadius: 16,
            padding: '16px 24px',
            marginTop: 20,
            animation: 'slideUp 0.3s ease-out forwards',
            maxWidth: 600,
            margin: '20px auto 0'
        }}>
            <div style={{ fontSize: 32 }}>{icon}</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: color, lineHeight: 1.4 }}>
                {feedback.message}
            </div>
            <style>{`
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
};

export default TeachingFeedback;
