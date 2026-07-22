import React, { useState, useEffect, useRef } from 'react';
import SessionStatusPill from './SessionStatusPill';
import { Square, ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import '../../pages/voice/voiceSession.css';

const SessionHeader = ({ sessionState, wsStatus, reconnectCount, maxReconnectAttempts, teachingTopic, teachingDifficulty, onStop, formatDuration, sessionDuration }) => {
    const navigate = useNavigate();
    const { childId } = useParams();
    const [confirmEnd, setConfirmEnd] = useState(false);
    const confirmTimerRef = useRef(null);

    useEffect(() => {
        return () => clearTimeout(confirmTimerRef.current);
    }, []);

    const handleEndClick = () => {
        if (!confirmEnd) {
            setConfirmEnd(true);
            confirmTimerRef.current = setTimeout(() => setConfirmEnd(false), 3000);
        } else {
            setConfirmEnd(false);
            clearTimeout(confirmTimerRef.current);
            onStop();
        }
    };

    const statusLabel = {
        connecting: 'Connecting…',
        connected: 'Connected',
        disconnected: `Reconnecting (${reconnectCount}/${maxReconnectAttempts})`,
        error: 'Cannot reach LaRa',
    }[wsStatus] || wsStatus;

    const statusMap = {
        connecting: 'connecting',
        connected: sessionState === 'active' ? 'live' : 'connected',
        disconnected: 'reconnecting',
        error: 'error',
    };

    return (
        <header className="vs-header">
            <div className="vs-header__left">
                <button
                    className="vs-header__back"
                    onClick={() => navigate(`/dashboard/family/${childId}`)}
                    aria-label="Back to dashboard"
                >
                    <ArrowLeft size={18} />
                </button>
                <span className="vs-header__brand">LaRa</span>
                <SessionStatusPill
                    status={statusMap[wsStatus] || 'connecting'}
                    label={statusLabel}
                />
            </div>

            <div className="vs-header__center">
                {sessionState === 'active' && teachingTopic && (
                    <div className="vs-header__topic-pill">
                        <span className="vs-header__topic-name">{teachingTopic}</span>
                        <span className="vs-header__topic-level">Lv {teachingDifficulty}</span>
                    </div>
                )}
                {sessionState === 'active' && (
                    <span className="vs-header__timer">{formatDuration(sessionDuration)}</span>
                )}
            </div>

            <div className="vs-header__right">
                {sessionState === 'active' && (
                    <button
                        className={`vs-header__end-btn ${confirmEnd ? 'vs-header__end-btn--confirm' : ''}`}
                        onClick={handleEndClick}
                        aria-label={confirmEnd ? 'Confirm end session' : 'End session'}
                    >
                        <Square size={14} />
                        {confirmEnd ? 'Confirm End?' : 'End'}
                    </button>
                )}
            </div>
        </header>
    );
};

export default SessionHeader;
