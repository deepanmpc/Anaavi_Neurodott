import React from 'react';
import './teachingPanel.css';

const TeachingFeedback = ({ feedback }) => {
    if (!feedback) return null;

    const isHint = feedback.isHint;
    const isCorrect = feedback.isCorrect;
    
    let stateClass = 'tp-feedback-container--incorrect';
    let icon = '💪';
    
    if (isHint) {
        stateClass = 'tp-feedback-container--hint';
        icon = '💡';
    } else if (isCorrect) {
        stateClass = 'tp-feedback-container--correct';
        icon = '🌟';
    }

    return (
        <div className={`tp-feedback-container ${stateClass}`}>
            <div className="tp-feedback-icon">{icon}</div>
            <div className="tp-feedback-text">
                {feedback.message}
            </div>
        </div>
    );
};

export default TeachingFeedback;

