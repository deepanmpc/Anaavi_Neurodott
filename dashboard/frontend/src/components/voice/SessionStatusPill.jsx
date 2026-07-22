import React from 'react';
import '../../pages/voice/voiceSession.css';

const SessionStatusPill = ({ status, label }) => {
    // status can be: connecting, connected, reconnecting, error, live, paused
    const statusClass = `vs-status-pill--${status}`;
    
    return (
        <div className={`vs-status-pill ${statusClass}`} role="status" aria-live="polite">
            <span className="vs-status-dot" aria-hidden="true" />
            <span>{label || status}</span>
        </div>
    );
};

export default SessionStatusPill;
