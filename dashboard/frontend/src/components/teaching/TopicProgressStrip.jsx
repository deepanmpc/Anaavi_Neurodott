import React from 'react';
import SessionGlassSurface from '../voice/SessionGlassSurface';

const TopicProgressStrip = ({ topic, difficulty, masteryPercentage, syncPending }) => {
    if (!topic) return null;

    return (
        <SessionGlassSurface compact style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--vs-text-secondary)' }}>
                    {topic}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {syncPending && (
                        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--vs-accent-warning)', backgroundColor: 'rgba(251, 191, 36, 0.1)', padding: '2px 6px', borderRadius: 12 }}>
                            Sync Pending
                        </span>
                    )}
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--vs-text-muted)', backgroundColor: 'rgba(255, 255, 255, 0.05)', padding: '2px 8px', borderRadius: 12, border: '1px solid var(--vs-border)' }}>
                        Level {difficulty}
                    </span>
                </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 10, color: 'var(--vs-text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Mastery
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--vs-text-secondary)', fontWeight: 700 }}>
                        {masteryPercentage}%
                    </span>
                </div>
                <div style={{ height: 6, background: 'var(--vs-border)', borderRadius: 999, overflow: 'hidden' }}>
                    <div className="vs-animated" style={{
                        width: `${Math.max(0, Math.min(100, masteryPercentage))}%`,
                        height: '100%',
                        background: 'var(--vs-accent-success)',
                        borderRadius: 999,
                        transition: 'width 0.5s ease',
                    }} />
                </div>
            </div>
        </SessionGlassSurface>
    );
};

export default TopicProgressStrip;
