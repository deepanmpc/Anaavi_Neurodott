import React from 'react';

const TopicProgressStrip = ({ topic, difficulty, masteryPercentage, syncPending }) => {
    if (!topic) return null;

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            backgroundColor: '#f8fafc',
            borderRadius: 12,
            padding: '12px 16px',
            border: '1px solid #e2e8f0'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#334155' }}>
                    Topic: {topic}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {syncPending && (
                        <span style={{ fontSize: 10, fontWeight: 700, color: '#eab308', backgroundColor: '#fef08a', padding: '2px 6px', borderRadius: 12 }}>
                            Sync Pending
                        </span>
                    )}
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b', backgroundColor: '#e2e8f0', padding: '2px 8px', borderRadius: 12 }}>
                        Level {difficulty}
                    </span>
                </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Mastery
                    </span>
                    <span style={{ fontSize: 11, color: '#334155', fontWeight: 700 }}>
                        {masteryPercentage}%
                    </span>
                </div>
                <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{
                        width: `${Math.max(0, Math.min(100, masteryPercentage))}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #3b82f6 0%, #22c55e 100%)',
                        borderRadius: 999,
                        transition: 'width 0.5s ease',
                    }} />
                </div>
            </div>
        </div>
    );
};

export default TopicProgressStrip;
