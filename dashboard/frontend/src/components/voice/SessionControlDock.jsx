import React from 'react';
import { Mic, MicOff, Eye, EyeOff, Clock, MessageSquare } from 'lucide-react';
import '../../pages/voice/voiceSession.css';

const SessionControlDock = ({ voiceState, sessionState, liveVision, visionAlert, mood, moodConf, formatDuration, sessionDuration, turnCount, onDismissAlert }) => {
    if (sessionState !== 'active') return null;

    const attentionMap = {
        FOCUSED: { label: 'Focused', color: 'var(--vs-accent-success)' },
        DISTRACTED: { label: 'Distracted', color: 'var(--vs-accent-warning)' },
        ABSENT: { label: 'Absent', color: 'var(--vs-accent-danger)' },
        UNKNOWN: { label: '—', color: 'var(--vs-text-muted)' },
    };
    const att = attentionMap[liveVision.attention] || attentionMap.UNKNOWN;

    return (
        <footer className="vs-dock">
            {/* Vision alert banner */}
            {visionAlert && (
                <div className="vs-dock__alert">
                    <span>{visionAlert.message}</span>
                    <button className="vs-dock__alert-dismiss" onClick={onDismissAlert} aria-label="Dismiss alert">×</button>
                </div>
            )}

            <div className="vs-dock__bar">
                {/* Voice state */}
                <div className="vs-dock__segment">
                    {voiceState === 'listening' ? <Mic size={16} className="vs-dock__icon--active" /> : <MicOff size={16} className="vs-dock__icon" />}
                    <span className="vs-dock__label">
                        {voiceState === 'listening' ? 'Listening' : voiceState === 'thinking' ? 'Thinking' : voiceState === 'speaking' ? 'Speaking' : 'Idle'}
                    </span>
                </div>

                {/* Attention */}
                <div className="vs-dock__segment">
                    {liveVision.presence ? <Eye size={16} style={{ color: att.color }} /> : <EyeOff size={16} className="vs-dock__icon" />}
                    <span className="vs-dock__label" style={{ color: att.color }}>{att.label}</span>
                </div>

                {/* Mood */}
                <div className="vs-dock__segment">
                    <span className="vs-dock__label" style={{ textTransform: 'capitalize' }}>{mood}</span>
                    <span className="vs-dock__sublabel">{Math.round(moodConf * 100)}%</span>
                </div>

                {/* Turns */}
                <div className="vs-dock__segment">
                    <MessageSquare size={14} className="vs-dock__icon" />
                    <span className="vs-dock__label">{turnCount}</span>
                </div>

                {/* Duration */}
                <div className="vs-dock__segment">
                    <Clock size={14} className="vs-dock__icon" />
                    <span className="vs-dock__label">{formatDuration(sessionDuration)}</span>
                </div>
            </div>
        </footer>
    );
};

export default SessionControlDock;
