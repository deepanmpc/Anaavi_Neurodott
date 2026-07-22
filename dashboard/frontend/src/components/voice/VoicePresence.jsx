import React from 'react';
import LaraAvatar from './LaraAvatar';
import '../../pages/voice/voiceSession.css';

const VoicePresence = ({ state }) => {
    // state: idle, listening, thinking, speaking
    
    let stateLabel = 'Ready';
    if (state === 'listening') stateLabel = 'Listening...';
    if (state === 'thinking') stateLabel = 'Thinking...';
    if (state === 'speaking') stateLabel = 'Speaking...';
    
    return (
        <div className={`vs-voice-presence vs-voice-presence--${state}`}>
            <div className="vs-voice-ring-container">
                {/* Visual reactive ring */}
                <div className="vs-voice-ring" aria-hidden="true" />
                
                {/* Existing Avatar */}
                <div className="z-10 relative">
                    <LaraAvatar state={state} hideText={true} />
                </div>
            </div>
            
            <div 
                className="vs-voice-state-text" 
                role="status" 
                aria-live="polite"
            >
                {stateLabel}
            </div>
        </div>
    );
};

export default VoicePresence;
