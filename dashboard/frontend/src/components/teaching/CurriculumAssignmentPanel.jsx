import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function CurriculumAssignmentPanel({ childId }) {
    const [queue, setQueue] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!childId) return;
        const fetchQueue = async () => {
            try {
                const res = await api.get(`/teaching/children/${childId}/queue`);
                setQueue(res.data);
            } catch (err) {
                console.error("Failed to fetch teaching queue", err);
            } finally {
                setLoading(false);
            }
        };
        fetchQueue();
    }, [childId]);

    if (loading) return <div className="skeleton" style={{ height: 100, width: '100%' }} />;
    if (!queue) return <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No curriculum assigned.</p>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ padding: '12px', background: 'var(--color-primary-light)', border: '1px solid var(--blue-line)', borderRadius: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-primary-dark)', marginBottom: 4 }}>CURRENT ACTIVE TOPIC</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                    {queue.activeTopic ? queue.activeTopic.name : 'None'}
                </div>
            </div>
            
            <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 8 }}>UP NEXT IN QUEUE</div>
                {queue.upNext && queue.upNext.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {queue.upNext.map(topic => (
                            <div key={topic.assignmentId} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 6, fontSize: 13 }}>
                                <span style={{ fontWeight: 500 }}>{topic.name}</span>
                                <span style={{ color: 'var(--color-text-muted)' }}>{topic.area}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Queue is empty.</p>
                )}
            </div>
        </div>
    );
}
