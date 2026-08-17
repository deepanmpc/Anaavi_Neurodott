import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function TopicMasteryCards({ childId, isFamilyView = false }) {
    const [progress, setProgress] = useState([]);
    const [queue, setQueue] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!childId) return;
        const fetchData = async () => {
            try {
                const [progRes, queueRes] = await Promise.all([
                    api.get(`/teaching/children/${childId}/progress`),
                    api.get(`/teaching/children/${childId}/queue`)
                ]);
                setProgress(progRes.data);
                setQueue(queueRes.data);
            } catch (err) {
                console.error("Failed to fetch teaching data", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [childId]);

    if (loading) return <div className="skeleton" style={{ height: 120, width: '100%' }} />;

    const activeTopic = queue?.activeTopic;
    const activeProgress = activeTopic ? progress.find(p => p.topicName === activeTopic.name) : null;
    const nextTopic = queue?.upNext?.[0];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: isFamilyView ? '1fr' : '1fr 1fr', gap: 16 }}>
            <div className="card" style={{ border: '1px solid var(--color-border)', boxShadow: 'none' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                    Currently Learning
                </div>
                {activeTopic ? (
                    <>
                        <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>{activeTopic.name}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                            <span>Progress</span>
                            <span style={{ fontWeight: 600 }}>{activeProgress?.masteryPercentage || 0}%</span>
                        </div>
                        <div className="progress-bar" style={{ height: 8, background: 'var(--color-bg)', borderRadius: 4, overflow: 'hidden' }}>
                            <div className="progress-fill green" style={{ width: `${activeProgress?.masteryPercentage || 0}%`, height: '100%', background: 'var(--color-accent)' }} />
                        </div>
                        {isFamilyView && activeProgress && (
                            <div style={{ marginTop: 12, fontSize: 13, color: 'var(--color-text-muted)' }}>
                                {activeProgress.successCount || 0} successful practices recently!
                            </div>
                        )}
                    </>
                ) : (
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No active topic currently.</div>
                )}
            </div>

            <div className="card" style={{ border: '1px solid var(--color-border)', boxShadow: 'none' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                    Up Next
                </div>
                {nextTopic ? (
                    <>
                        <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>{nextTopic.name}</div>
                        <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>{nextTopic.area}</div>
                    </>
                ) : (
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>All caught up!</div>
                )}
            </div>
        </div>
    );
}
