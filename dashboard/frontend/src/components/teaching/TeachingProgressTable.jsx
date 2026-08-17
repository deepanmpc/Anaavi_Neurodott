import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function TeachingProgressTable({ childId }) {
    const [progress, setProgress] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!childId) return;
        const fetchProgress = async () => {
            try {
                const res = await api.get(`/teaching/children/${childId}/progress`);
                setProgress(res.data);
            } catch (err) {
                console.error("Failed to fetch teaching progress", err);
            } finally {
                setLoading(false);
            }
        };
        fetchProgress();
    }, [childId]);

    if (loading) return <div className="skeleton" style={{ height: 200, width: '100%' }} />;
    if (progress.length === 0) return <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No teaching data available.</p>;

    return (
        <div className="session-table-container" style={{ overflowX: 'auto' }}>
            <table className="session-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)', fontSize: 12 }}>
                        <th style={{ padding: '12px 8px' }}>TOPIC</th>
                        <th style={{ padding: '12px 8px' }}>STATUS</th>
                        <th style={{ padding: '12px 8px' }}>MASTERY</th>
                        <th style={{ padding: '12px 8px' }}>DIFFICULTY</th>
                        <th style={{ padding: '12px 8px' }}>ATTEMPTS</th>
                        <th style={{ padding: '12px 8px' }}>SUCCESS RATE</th>
                        <th style={{ padding: '12px 8px' }}>LAST ATTEMPT</th>
                    </tr>
                </thead>
                <tbody>
                    {progress.map((p, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--color-border-light)', fontSize: 13 }}>
                            <td style={{ padding: '12px 8px', fontWeight: 600 }}>{p.topicName}</td>
                            <td style={{ padding: '12px 8px' }}>
                                <span className={`status-badge-pill status-badge--${(p.masteryStatus || 'not_started').toLowerCase()}`} style={{ fontSize: 11, padding: '4px 8px' }}>
                                    {p.masteryStatus?.replace('_', ' ')}
                                </span>
                            </td>
                            <td style={{ padding: '12px 8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span>{p.masteryPercentage}%</span>
                                    <div className="progress-bar" style={{ width: 60, height: 6, background: 'var(--color-border)', borderRadius: 3 }}>
                                        <div className="progress-fill primary" style={{ width: `${p.masteryPercentage}%`, height: '100%', background: p.masteryPercentage > 80 ? 'var(--color-accent)' : 'var(--color-primary)', borderRadius: 3 }} />
                                    </div>
                                </div>
                            </td>
                            <td style={{ padding: '12px 8px' }}>Lvl {p.currentDifficulty || 1} (Peak: {p.peakDifficulty || 1})</td>
                            <td style={{ padding: '12px 8px' }}>{p.attemptCount || 0}</td>
                            <td style={{ padding: '12px 8px' }}>{Math.round((p.successRate || 0) * 100)}%</td>
                            <td style={{ padding: '12px 8px', color: 'var(--color-text-muted)' }}>{p.lastAttemptedAt ? new Date(p.lastAttemptedAt).toLocaleDateString() : 'Never'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
