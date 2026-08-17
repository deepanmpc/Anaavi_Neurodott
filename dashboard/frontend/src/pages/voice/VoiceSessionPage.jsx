/**
 * VoiceSessionPage — Live WebSocket-connected session UI
 *
 * Fixes in this version:
 *  1. Stop works — sends session_stop and immediately shows summary
 *  2. Session summary overlay on end with full stats + mood breakdown
 *  3. Proper layout — balanced, no oversized speech text, indicators fixed-height
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import LaraAvatar from '../../components/voice/LaraAvatar';
import ListeningIndicator from '../../components/voice/ListeningIndicator';
import ThinkingIndicator from '../../components/voice/ThinkingIndicator';
import api from '../../services/api';
import TeachingPanel from '../../components/teaching/TeachingPanel';
import TopicProgressStrip from '../../components/teaching/TopicProgressStrip';
import micImage from '../../utils/mic.png';

const WS_URL = 'ws://localhost:8765';
const RECONNECT_DELAY_MS = 2000;
const MAX_RECONNECT_ATTEMPTS = 10;

const MOOD_COLORS = {
    happy:      { bg: '#f0fdf4', text: '#16a34a', dot: '#22c55e' },
    neutral:    { bg: '#f8fafc', text: '#64748b', dot: '#94a3b8' },
    frustrated: { bg: '#fff7ed', text: '#c2410c', dot: '#f97316' },
    sad:        { bg: '#eff6ff', text: '#1d4ed8', dot: '#60a5fa' },
    anxious:    { bg: '#fdf4ff', text: '#7e22ce', dot: '#c084fc' },
    quiet:      { bg: '#f8fafc', text: '#64748b', dot: '#94a3b8' },
};
const moodColor = (m) => MOOD_COLORS[m] ?? MOOD_COLORS.neutral;

const VISION_ATTENTION_COLORS = {
    FOCUSED:     { bg: '#f0fdf4', text: '#166534', dot: '#22c55e' },
    DISTRACTED:  { bg: '#fffbeb', text: '#b45309', dot: '#f59e0b' },
    ABSENT:      { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444' },
    UNKNOWN:     { bg: '#f8fafc', text: '#64748b', dot: '#94a3b8' },
};
const visionAttentionColor = (state) => VISION_ATTENTION_COLORS[state] ?? VISION_ATTENTION_COLORS.UNKNOWN;

const VISION_ALERT_COLORS = {
    distraction:    { bg: '#fffbeb', border: '#fcd34d', text: '#b45309' },
    absence:        { bg: '#fef2f2', border: '#fca5a5', text: '#b91c1c' },
    low_engagement: { bg: '#fff7ed', border: '#fdba74', text: '#c2410c' },
    vision_alert:   { bg: '#fff7ed', border: '#fdba74', text: '#c2410c' },
};
const visionAlertColor = (type) => VISION_ALERT_COLORS[type] ?? VISION_ALERT_COLORS.vision_alert;

const VoiceSessionPage = () => {
    const { childId, sessionUuid } = useParams();
    const navigate = useNavigate();

    const [voiceState, setVoiceState]     = useState('idle');
    const [speechText, setSpeechText]     = useState('');
    const [transcript, setTranscript]     = useState([]);
    const [sessionState, setSessionState] = useState('waiting');
    const [turnCount, setTurnCount]       = useState(0);
    const [difficulty, setDifficulty]     = useState(2);
    const [mood, setMood]                 = useState('neutral');
    const [moodConf, setMoodConf]         = useState(0.0);
    const [strategy, setStrategy]         = useState('neutral');
    const [sessionDuration, setSessionDuration] = useState(0);
    const [summary, setSummary]           = useState(null);
    const [showSummary, setShowSummary]   = useState(false);
    const [wsStatus, setWsStatus]         = useState('connecting');
    const [reconnectCount, setReconnectCount] = useState(0);
    const [visionState, setVisionState]   = useState(null);
    const [visionAlert, setVisionAlert]   = useState(null);
    const [lastGesture, setLastGesture]   = useState(null);
    
    // Teaching states
    const [currentActivity, setCurrentActivity] = useState(null);
    const [teachingFeedback, setTeachingFeedback] = useState(null);
    const [teachingTopic, setTeachingTopic] = useState(null);
    const [teachingDifficulty, setTeachingDifficulty] = useState(1);
    const [teachingMastery, setTeachingMastery] = useState(0);
    const [syncPending, setSyncPending] = useState(false);

    const wsRef               = useRef(null);
    const reconnectTimeoutRef = useRef(null);
    const reconnectCountRef   = useRef(0);
    const transcriptEndRef    = useRef(null);
    const sessionStartTimeRef = useRef(null);
    const durationTimerRef    = useRef(null);
    const moodHistoryRef      = useRef([]);
    const difficultyPeakRef   = useRef(2);
    const laraCountRef        = useRef(0);
    const childCountRef       = useRef(0);
    // Keep live refs for use inside buildSummary without stale closure
    const turnCountRef        = useRef(0);
    const difficultyRef       = useRef(2);
    const moodRef             = useRef('neutral');
    const sessionDurationRef  = useRef(0);
    const moodConfRef         = useRef(0.0);
    const visionAlertTimerRef = useRef(null);
    const gestureTimerRef     = useRef(null);
    const lastTeachingTopicRef = useRef(null);
    const lastTeachingMasteryRef = useRef(0);

    const formatDuration = (secs) => {
        const m = Math.floor(secs / 60).toString().padStart(2, '0');
        const s = (secs % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    useEffect(() => {
        if (sessionState === 'active') {
            sessionStartTimeRef.current = Date.now();
            durationTimerRef.current = setInterval(() => {
                const d = Math.floor((Date.now() - sessionStartTimeRef.current) / 1000);
                setSessionDuration(d);
                sessionDurationRef.current = d;
            }, 1000);
        } else {
            clearInterval(durationTimerRef.current);
        }
        return () => clearInterval(durationTimerRef.current);
    }, [sessionState]);

    const buildSummary = useCallback(() => {
        const hist = moodHistoryRef.current;
        const moodCounts = hist.reduce((acc, m) => { acc[m] = (acc[m] || 0) + 1; return acc; }, {});
        const total = hist.length;
        const positiveTurns = hist.filter(m => m === 'happy' || m === 'neutral').length;
        const engagementPct = total > 0 ? Math.round((positiveTurns / total) * 100) : 0;
        return {
            duration: sessionDurationRef.current,
            turns: turnCountRef.current,
            difficultyReached: difficultyPeakRef.current,
            dominantMood: Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral',
            engagementPct,
            laraResponses: laraCountRef.current,
            childUtterances: childCountRef.current,
            moodBreakdown: moodCounts,
            teachingTopic: lastTeachingTopicRef.current,
            teachingMastery: lastTeachingMasteryRef.current,
        };
    }, []);

    const endSession = useCallback(async () => {
        clearInterval(durationTimerRef.current);
        setSessionState('ended');
        setVoiceState('idle');
        clearTimeout(visionAlertTimerRef.current);
        clearTimeout(gestureTimerRef.current);
        setVisionAlert(null);
        setLastGesture(null);
        const s = buildSummary();
        setSummary(s);
        localStorage.removeItem(`activeSession_${childId}`);
        setShowSummary(true);

        try {
            await api.post('/family/session/end', {
                sessionUuid: sessionUuid,
                childId: parseInt(childId, 10) || null,
                childIdHashed: childId,
                durationSeconds: s.duration,
                avgMoodConfidence: moodConfRef.current,
                totalInterventions: s.laraResponses
            });
        } catch (err) {
            console.error('[VoiceSession] Persistence Error:', err);
        }
    }, [buildSummary, sessionUuid, childId]);

    const handleMessage = useCallback((event) => {
        let msg;
        try { msg = JSON.parse(event.data); } catch { return; }

        switch (msg.type) {
            case 'system_state':
                setVoiceState(msg.mode === 'resting' ? 'idle' : msg.mode);
                if (msg.turn_count !== undefined) {
                    setTurnCount(msg.turn_count);
                    turnCountRef.current = msg.turn_count;
                }
                if (msg.difficulty !== undefined) {
                    setDifficulty(msg.difficulty);
                    difficultyRef.current = msg.difficulty;
                    if (msg.difficulty > difficultyPeakRef.current) difficultyPeakRef.current = msg.difficulty;
                }
                if (msg.mode !== 'speaking') setTimeout(() => setSpeechText(''), 1500);
                break;

            case 'session_ack':
                if (msg.status === 'starting')        setSessionState('active');
                else if (msg.status === 'stopping') {
                    reconnectCountRef.current = 0;
                    setReconnectCount(0);
                    endSession();
                }
                else if (msg.status === 'already_running') setSessionState('active');
                else if (msg.status === 'not_running')     setSessionState('waiting');
                break;

            case 'transcript':
                if (msg.speaker === 'child') childCountRef.current += 1;
                setTranscript(prev => [...prev, { speaker: msg.speaker, text: msg.text, timestamp: msg.timestamp }]);
                break;

            case 'lara_response': {
                laraCountRef.current += 1;
                setSpeechText(msg.text);
                const newMood = msg.mood ?? 'neutral';
                setMood(newMood);
                moodRef.current = newMood;
                const newConf = msg.mood_confidence ?? 0.0;
                setMoodConf(newConf);
                moodConfRef.current = newConf;
                setStrategy(msg.strategy ?? 'neutral');
                if (msg.mood) moodHistoryRef.current.push(msg.mood);
                setTranscript(prev => [...prev, { speaker: 'lara', text: msg.text, timestamp: Date.now() / 1000 }]);
                break;
            }

            case 'mood_update':
                setMood(msg.mood);
                moodRef.current = msg.mood;
                setMoodConf(msg.confidence);
                moodConfRef.current = msg.confidence;
                if (msg.mood) moodHistoryRef.current.push(msg.mood);
                break;

            case 'difficulty_change':
                setDifficulty(msg.new_difficulty);
                difficultyRef.current = msg.new_difficulty;
                if (msg.new_difficulty > difficultyPeakRef.current) difficultyPeakRef.current = msg.new_difficulty;
                break;

            case 'vision_update': {
                setVisionState({
                    presence: msg.presence,
                    attention: msg.attentionState,
                    engagement: msg.engagementScore,
                    gesture: msg.gesture,
                    distractionFrames: msg.distractionFrames,
                });
                break;
            }

            case 'vision_alert': {
                setVisionAlert({ type: msg.alertType ?? msg.type, message: msg.message });
                clearTimeout(visionAlertTimerRef.current);
                visionAlertTimerRef.current = setTimeout(() => setVisionAlert(null), 4000);
                break;
            }

            case 'vision_gesture': {
                setLastGesture({ gesture: msg.gesture, ts: msg.timestamp });
                clearTimeout(gestureTimerRef.current);
                gestureTimerRef.current = setTimeout(() => setLastGesture(null), 2000);
                break;
            }

            case 'session_ended':
                endSession();
                break;

            case 'error':
                console.error('[LaRa Bridge] Pipeline error:', msg.message);
                break;

            case 'teaching_topic_selected':
                setTeachingTopic(msg.topic);
                lastTeachingTopicRef.current = msg.topic;
                setTeachingDifficulty(msg.difficulty);
                setTeachingMastery(msg.masteryPercentage);
                lastTeachingMasteryRef.current = msg.masteryPercentage;
                setTeachingFeedback(null);
                setCurrentActivity(null);
                break;

            case 'teaching_activity_started':
                setCurrentActivity({
                    activityId: msg.activityId,
                    topic: msg.topic,
                    curriculumArea: msg.curriculumArea,
                    difficulty: msg.difficulty,
                    activityType: msg.activityType,
                    instruction: msg.instruction,
                    visualItems: msg.visualItems,
                    choices: msg.choices
                });
                setTeachingTopic(msg.topic);
                setTeachingDifficulty(msg.difficulty);
                setTeachingMastery(msg.masteryPercentage);
                setTeachingFeedback(null); // clear old feedback
                break;

            case 'teaching_feedback':
                setTeachingFeedback({ message: msg.message, isCorrect: msg.correct });
                break;

            case 'teaching_topic_introduction':
                setSpeechText(msg.message);
                break;

            case 'teaching_hint_used':
                setTeachingFeedback({ message: msg.hint, isCorrect: null, isHint: true });
                break;

            case 'teaching_no_curriculum':
                setSpeechText(msg.message || "No topics assigned yet. Ask your teacher to set some up!");
                setCurrentActivity(null);
                setTeachingTopic(null);
                break;

            case 'teaching_session_ended':
                setCurrentActivity(null);
                setTeachingFeedback(null);
                setTeachingTopic(null);
                break;

            case 'teaching_answer_received':
                // Visual acknowledgment that answer was received
                break;

            case 'teaching_difficulty_changed':
                setTeachingDifficulty(msg.newDifficulty);
                break;

            case 'teaching_progress_updated':
                setTeachingMastery(msg.masteryPercentage);
                lastTeachingMasteryRef.current = msg.masteryPercentage;
                if (msg.syncPending !== undefined) setSyncPending(msg.syncPending);
                break;

            case 'teaching_topic_mastered':
                setTeachingTopic(null);
                setCurrentActivity(null);
                setTeachingFeedback(null);
                break;

            case 'teaching_next_topic':
                setTeachingTopic(msg.topic);
                lastTeachingTopicRef.current = msg.topic;
                setTeachingDifficulty(msg.difficulty);
                setTeachingMastery(msg.masteryPercentage);
                lastTeachingMasteryRef.current = msg.masteryPercentage;
                setTeachingFeedback(null);
                setCurrentActivity(null);
                break;

            default: break;
        }
    }, [endSession]);

    const mountedRef = useRef(true);

    const connect = useCallback(function connectSocket() {
        if (!mountedRef.current) return;
        if (reconnectCountRef.current >= MAX_RECONNECT_ATTEMPTS) { setWsStatus('error'); return; }
        // Close any existing connection first
        if (wsRef.current) {
            wsRef.current.onclose = null;
            wsRef.current.onerror = null;
            wsRef.current.onmessage = null;
            wsRef.current.close();
            wsRef.current = null;
        }
        setWsStatus('connecting');
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;
        ws.onopen = () => {
            if (!mountedRef.current) { ws.close(); return; }
            setWsStatus('connected'); reconnectCountRef.current = 0; setReconnectCount(0);
        };
        ws.onmessage = handleMessage;
        ws.onclose = () => {
            if (!mountedRef.current) return;
            setWsStatus('disconnected');
            reconnectCountRef.current += 1;
            setReconnectCount(reconnectCountRef.current);
            if (reconnectCountRef.current < MAX_RECONNECT_ATTEMPTS)
                reconnectTimeoutRef.current = setTimeout(connectSocket, RECONNECT_DELAY_MS);
            else setWsStatus('error');
        };
        ws.onerror = () => ws.close();
    }, [handleMessage]);

    useEffect(() => {
        mountedRef.current = true;
        connect();
        return () => {
            mountedRef.current = false;
            clearTimeout(reconnectTimeoutRef.current);
            if (wsRef.current) {
                wsRef.current.onclose = null;
                wsRef.current.onerror = null;
                wsRef.current.onmessage = null;
                wsRef.current.close();
                wsRef.current = null;
            }
            clearTimeout(visionAlertTimerRef.current);
            clearTimeout(gestureTimerRef.current);
        };
    }, [connect]);

    const sendCommand = (type) => {
        if (wsRef.current?.readyState === WebSocket.OPEN)
            wsRef.current.send(JSON.stringify({ type }));
    };

    const handleTeachingAnswer = (activityId, answer) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: 'teaching_answer',
                activityId,
                answer
            }));
        }
    };

    const handleTeachingHint = (activityId) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: 'teaching_hint',
                activityId
            }));
        }
    };

    const handleTeachingRepeat = (activityId) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: 'teaching_repeat',
                activityId
            }));
        }
    };

    const resetCounters = () => {
        moodHistoryRef.current = [];
        difficultyPeakRef.current = 2;
        laraCountRef.current = 0;
        childCountRef.current = 0;
        turnCountRef.current = 0;
        difficultyRef.current = 2;
        sessionDurationRef.current = 0;
    };

    const handleStartSession = () => {
        if (wsStatus !== 'connected') return;
        resetCounters();
        setSummary(null);
        setShowSummary(false);
        setTranscript([]);
        setSpeechText('');
        setSessionDuration(0);
        setTurnCount(0);
        setDifficulty(2);
        setMood('neutral');
        setMoodConf(0.0);
        setStrategy('neutral');
        setVisionState(null);
        setVisionAlert(null);
        setLastGesture(null);
        setCurrentActivity(null);
        setTeachingFeedback(null);
        setTeachingTopic(null);
        setTeachingDifficulty(1);
        setTeachingMastery(0);
        setSyncPending(false);
        clearTimeout(visionAlertTimerRef.current);
        clearTimeout(gestureTimerRef.current);
        setSessionState('starting');
        if (wsRef.current?.readyState === WebSocket.OPEN)
            wsRef.current.send(JSON.stringify({
                type: 'session_start',
                child_id: parseInt(childId, 10) || childId,
                session_uuid: sessionUuid,
            }));
    };

    const handleStopSession = () => {
        sendCommand('session_stop');
    };

    const statusColors = { connecting: '#f59e0b', connected: '#10b981', disconnected: '#ef4444', error: '#ef4444' };
    const statusLabels = {
        connecting:   'Connecting…',
        connected:    'Connected',
        disconnected: `Reconnecting… (${reconnectCount}/${MAX_RECONNECT_ATTEMPTS})`,
        error:        'Cannot reach LaRa',
    };

    const mc = moodColor(mood);
    const liveVision = visionState ?? {
        presence: false,
        attention: 'UNKNOWN',
        engagement: 0,
        gesture: 'NONE',
        distractionFrames: 0,
    };
    const attentionColors = visionAttentionColor(liveVision.attention);
    const alertColors = visionAlert ? visionAlertColor(visionAlert.type) : null;
    const gestureLabel = lastGesture?.gesture ? lastGesture.gesture.replace(/_/g, ' ') : '';

    const icoClock = (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>);
    const icoChat = (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>);
    const icoChart = (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M7 21v-6"/><path d="M12 21V9"/><path d="M17 21V3"/></svg>);
    const icoSpark = (<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 5.4L20 10l-5.4 2.6L12 18l-2.6-5.4L4 10l5.4-2.6z"/></svg>);
    const icoChild = (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>);
    const icoTarget = (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>);

    return (
        <div className="vs-root" style={{
            position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
            background: 'var(--vs-canvas)', fontFamily: "'Inter', Arial, sans-serif",
            color: 'var(--vs-ink)', overflow: 'hidden',
        }}>

            {/* ══ TOP HEADER ══ */}
            <header style={{
                height: 56, flexShrink: 0,
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '0 20px',
                background: 'var(--vs-surface)',
                borderBottom: '1px solid var(--vs-line)',
            }}>
                <button
                    onClick={() => navigate(`/dashboard/family/${childId}`)}
                    aria-label="Back"
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'transparent', border: '1px solid var(--vs-line-strong)',
                        borderRadius: 8, padding: '7px 12px',
                        fontSize: 13, fontWeight: 600, color: 'var(--vs-soft)',
                        cursor: 'pointer', transition: 'background 0.15s ease, color 0.15s ease',
                    }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><polyline points="12 19 5 12 12 5"/></svg>
                    Back
                </button>

                <h1 style={{
                    margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--vs-ink)',
                    fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif", letterSpacing: '-0.01em',
                }}>Session</h1>

                <div style={{ flex: 1 }} />
                {/* Remaining header space reserved for future session information */}
            </header>

            {/* ══ THREE-SECTION WORKSPACE ══ */}
            <main className="vs-main" style={{
                flex: 1, minHeight: 0,
                display: 'flex', padding: 18, gap: 18,
            }}>
                <div className="vs-workspace" style={{
                    flex: 1, minWidth: 0, display: 'flex', overflow: 'hidden',
                    background: 'var(--vs-surface)',
                    border: '1px solid var(--vs-line)',
                    borderRadius: 14,
                }}>

                    {/* ── LEFT · LESSON ── */}
                    <section className="vs-pane vs-lesson" style={{
                        width: 252, flexShrink: 0, display: 'flex', flexDirection: 'column',
                        borderRight: '1px solid var(--vs-line)',
                    }}>
                        <div style={{
                            padding: '14px 18px', borderBottom: '1px solid var(--vs-line)', flexShrink: 0,
                        }}>
                            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--vs-muted)' }}>Lesson</span>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px' }}>
                            {sessionState === 'active' && teachingTopic ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--vs-ink)' }}>
                                        {teachingTopic}
                                    </div>
                                    <TopicProgressStrip
                                        topic={teachingTopic}
                                        difficulty={teachingDifficulty}
                                        masteryPercentage={teachingMastery}
                                        syncPending={syncPending}
                                    />
                                </div>
                            ) : (
                                <div style={{ fontSize: 12, color: 'var(--vs-muted)', lineHeight: 1.7 }}>
                                    Lesson content will appear here once the session begins.
                                </div>
                            )}
                        </div>
                    </section>

                    {/* ── CENTER · AI TUTOR ── */}
                    <section className="vs-pane vs-tutor" style={{
                        flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column',
                    }}>
                        <div style={{
                            padding: '14px 18px', borderBottom: '1px solid var(--vs-line)', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                        }}>
                            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--vs-muted)' }}>AI Tutor</span>

                            {sessionState === 'active' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 5,
                                        background: mc.bg, border: `1px solid ${mc.dot}44`,
                                        borderRadius: 999, padding: '3px 9px', fontSize: 10, fontWeight: 600,
                                        color: mc.text, textTransform: 'capitalize',
                                    }}>
                                        <div style={{ width: 5, height: 5, borderRadius: '50%', background: mc.dot }} />
                                        {mood} {Math.round(moodConf * 100)}%
                                    </div>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 5,
                                        background: 'var(--vs-mint-soft)', border: '1px solid #cfe5da',
                                        borderRadius: 999, padding: '3px 9px', fontSize: 10, fontWeight: 700, color: 'var(--vs-mint)',
                                    }}>
                                        <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#3a9d7a', animation: 'pulse 1.5s infinite' }} />
                                        LIVE · {formatDuration(sessionDuration)}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div style={{
                            flex: 1, minHeight: 0, overflowY: 'auto',
                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                            justifyContent: 'center', gap: 14, padding: '22px 26px',
                        }}>

                            {/* Microphone centerpiece */}
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                                <div style={{
                                    position: 'relative', width: 118, height: 118,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    borderRadius: '50%',
                                    background: sessionState === 'active' ? 'var(--vs-blue-soft)' : 'var(--vs-surface)',
                                    border: '1px solid var(--vs-line)',
                                    boxShadow: '0 2px 12px rgba(35,43,58,0.06)',
                                }}>
                                    {sessionState === 'active' && (
                                        <div style={{
                                            position: 'absolute', inset: -6, borderRadius: '50%',
                                            border: '2px solid var(--vs-blue)',
                                            opacity: voiceState === 'listening' ? 0.45 : 0,
                                            animation: voiceState === 'listening' ? 'pulse 1.4s infinite' : 'none',
                                        }} />
                                    )}
                                    <img
                                        src={micImage}
                                        alt="Microphone"
                                        width={62}
                                        height={62}
                                        style={{ objectFit: 'contain' }}
                                    />
                                </div>

                                <div style={{
                                    fontSize: 11, fontWeight: 600, color: 'var(--vs-muted)', letterSpacing: '0.04em',
                                }}>
                                    {sessionState === 'waiting' && 'Ready when you are'}
                                    {sessionState === 'starting' && 'Starting LaRa…'}
                                    {sessionState === 'active' && (voiceState === 'idle' ? 'LaRa is ready' : voiceState === 'listening' ? 'Listening…' : voiceState === 'thinking' ? 'Thinking…' : 'Speaking')}
                                    {sessionState === 'ended' && 'Session ended'}
                                </div>

                                {wsStatus !== 'connected' && sessionState !== 'active' && (
                                    <div style={{
                                        fontSize: 11, fontWeight: 600, color: statusColors[wsStatus],
                                        display: 'flex', alignItems: 'center', gap: 5,
                                    }}>
                                        <div style={{
                                            width: 6, height: 6, borderRadius: '50%', background: statusColors[wsStatus],
                                            animation: wsStatus === 'connecting' ? 'pulse 1.6s infinite' : 'none',
                                        }} />
                                        {statusLabels[wsStatus]}
                                    </div>
                                )}
                            </div>

                            {/* Avatar + listening/thinking (real interaction, active only) */}
                            {sessionState === 'active' && (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                    <LaraAvatar state={voiceState} />
                                    <div style={{ height: 64, position: 'relative', width: 180, flexShrink: 0 }}>
                                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: voiceState === 'listening' && sessionState === 'active' ? 1 : 0, transition: 'opacity 0.4s' }}>
                                            <ListeningIndicator isVisible={voiceState === 'listening'} />
                                        </div>
                                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: voiceState === 'thinking' && sessionState === 'active' ? 1 : 0, transition: 'opacity 0.4s' }}>
                                            <ThinkingIndicator isVisible={voiceState === 'thinking'} />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Speech text (real, active only) */}
                            {sessionState === 'active' && speechText && (
                                <div style={{ maxWidth: 520, textAlign: 'center', flexShrink: 0 }}>
                                    <p style={{ fontSize: 17, fontWeight: 500, color: 'var(--vs-ink)', lineHeight: 1.55, margin: 0 }}>
                                        {speechText}
                                    </p>
                                </div>
                            )}

                            {/* Stats strip (real, active only) */}
                            {sessionState === 'active' && (
                                <div style={{
                                    display: 'flex', background: 'var(--vs-surface)', borderRadius: 10, overflow: 'hidden',
                                    border: '1px solid var(--vs-line)', flexShrink: 0,
                                }}>
                                    {[
                                        { label: 'Turn', value: turnCount },
                                        { label: 'Level', value: `${difficulty}/5` },
                                        { label: 'Mood', value: mood, cap: true },
                                        ...(strategy !== 'neutral' ? [{ label: 'Strategy', value: strategy, blue: true }] : []),
                                    ].map((item, i, arr) => (
                                        <div key={item.label} style={{
                                            padding: '8px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                                            borderRight: i < arr.length - 1 ? '1px solid var(--vs-line)' : 'none',
                                        }}>
                                            <span style={{ fontSize: 9, color: 'var(--vs-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700 }}>{item.label}</span>
                                            <span style={{ fontSize: 13, fontWeight: 700, color: item.blue ? 'var(--vs-blue)' : 'var(--vs-ink)', textTransform: item.cap ? 'capitalize' : 'none' }}>{item.value}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Vision alert (real, active only) */}
                            {sessionState === 'active' && visionAlert && (
                                <div style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                                    width: '100%', maxWidth: 600,
                                    background: alertColors.bg, border: `1px solid ${alertColors.border}`,
                                    borderRadius: 10, padding: '10px 12px', color: alertColors.text, flexShrink: 0,
                                }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                                        <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                            {visionAlert.type === 'absence' ? 'Vision Alert' : 'Attention Alert'}
                                        </span>
                                        <span style={{ fontSize: 12, fontWeight: 600 }}>{visionAlert.message}</span>
                                    </div>
                                    <button
                                        onClick={() => setVisionAlert(null)}
                                        aria-label="Dismiss vision alert"
                                        style={{ border: 'none', background: 'transparent', color: alertColors.text, cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 0 }}
                                    >
                                        ×
                                    </button>
                                </div>
                            )}

                            {/* Vision stats (real, active only) */}
                            {sessionState === 'active' && (
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
                                    width: '100%', maxWidth: 620,
                                    background: 'var(--vs-surface)', border: '1px solid var(--vs-line)',
                                    borderRadius: 10, padding: '10px 14px', flexShrink: 0,
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: attentionColors.bg, borderRadius: 999, padding: '6px 10px' }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: attentionColors.dot }} />
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            <span style={{ fontSize: 9, color: 'var(--vs-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Attention</span>
                                            <span style={{ fontSize: 12, color: attentionColors.text, fontWeight: 700 }}>{liveVision.attention}</span>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 150, flex: 1 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: 9, color: 'var(--vs-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Engagement</span>
                                            <span style={{ fontSize: 11, color: 'var(--vs-ink)', fontWeight: 700 }}>{Math.round((liveVision.engagement ?? 0) * 100)}%</span>
                                        </div>
                                        <div style={{ height: 7, background: 'var(--vs-line)', borderRadius: 999, overflow: 'hidden' }}>
                                            <div style={{
                                                width: `${Math.max(0, Math.min(100, (liveVision.engagement ?? 0) * 100))}%`,
                                                height: '100%',
                                                background: 'linear-gradient(90deg, var(--vs-amber) 0%, var(--vs-mint) 100%)',
                                                borderRadius: 999, transition: 'width 0.4s ease',
                                            }} />
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 78 }}>
                                        <span style={{ fontSize: 9, color: 'var(--vs-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Presence</span>
                                        <span style={{ fontSize: 12, fontWeight: 700, color: liveVision.presence ? 'var(--vs-mint)' : 'var(--vs-muted)' }}>
                                            {liveVision.presence ? 'In frame' : 'No face'}
                                        </span>
                                    </div>

                                    {lastGesture && (
                                        <div style={{
                                            background: 'var(--vs-blue-soft)', color: 'var(--vs-blue-deep)', border: '1px solid #c4d7f5',
                                            borderRadius: 999, padding: '7px 12px', fontSize: 11, fontWeight: 800,
                                            letterSpacing: '0.04em', textTransform: 'uppercase', animation: 'fadeGesture 2s linear forwards',
                                        }}>
                                            {gestureLabel}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Teaching panel (real, active only) */}
                            {sessionState === 'active' && (teachingTopic || currentActivity) && (
                                <div style={{ width: '100%', maxWidth: 640, flexShrink: 0 }}>
                                    <TeachingPanel
                                        activity={currentActivity}
                                        feedback={teachingFeedback}
                                        onAnswer={handleTeachingAnswer}
                                        onHint={handleTeachingHint}
                                        onRepeat={handleTeachingRepeat}
                                        disabled={sessionState !== 'active'}
                                    />
                                </div>
                            )}

                            {/* Controls */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, marginTop: 4 }}>
                                {(sessionState === 'waiting' || sessionState === 'ended') && (
                                    <button onClick={handleStartSession} disabled={wsStatus !== 'connected'} style={{
                                        background: wsStatus === 'connected' ? 'var(--vs-blue)' : 'var(--vs-line-strong)',
                                        color: '#fff', border: 'none', borderRadius: 10,
                                        padding: '12px 36px', fontSize: 14, fontWeight: 700,
                                        cursor: wsStatus === 'connected' ? 'pointer' : 'not-allowed',
                                        display: 'flex', alignItems: 'center', gap: 9, fontFamily: 'inherit',
                                        boxShadow: wsStatus === 'connected' ? '0 4px 16px rgba(47,111,228,0.28)' : 'none',
                                    }}>
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21" /></svg>
                                        {sessionState === 'ended' ? 'Start New Session' : 'Start Session'}
                                    </button>
                                )}
                                {sessionState === 'starting' && (
                                    <div style={{
                                        background: 'var(--vs-mint-soft)', border: '1px solid #cfe5da', borderRadius: 10,
                                        padding: '12px 32px', fontSize: 13, fontWeight: 600, color: 'var(--vs-mint)',
                                        display: 'flex', alignItems: 'center', gap: 9,
                                    }}>
                                        <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--vs-mint)', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
                                        Starting LaRa…
                                    </div>
                                )}
                                {sessionState === 'active' && (
                                    <button onClick={handleStopSession} style={{
                                        background: 'var(--vs-rose-soft)', color: 'var(--vs-rose)',
                                        border: '1px solid #eecfca', borderRadius: 10,
                                        padding: '10px 24px', fontSize: 13, fontWeight: 700,
                                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit',
                                    }}>
                                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2" /></svg>
                                        End Session
                                    </button>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* ── RIGHT · TRANSCRIPT ── */}
                    <section className="vs-pane vs-transcript" style={{
                        width: 312, flexShrink: 0, display: 'flex', flexDirection: 'column',
                        borderLeft: '1px solid var(--vs-line)',
                    }}>
                        <div style={{ padding: '14px 18px 12px', borderBottom: '1px solid var(--vs-line)', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--vs-muted)' }}>Transcript</span>
                                <div style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 4,
                                    background: sessionState === 'active' ? 'var(--vs-mint-soft)' : '#f1ede4',
                                    border: `1px solid ${sessionState === 'active' ? '#cfe5da' : 'var(--vs-line)'}`,
                                    borderRadius: 999, padding: '2px 8px', fontSize: 9, fontWeight: 700,
                                    color: sessionState === 'active' ? 'var(--vs-mint)' : 'var(--vs-muted)',
                                    textTransform: 'uppercase', letterSpacing: '0.07em',
                                }}>
                                    <div style={{ width: 5, height: 5, borderRadius: '50%', background: sessionState === 'active' ? '#3a9d7a' : 'var(--vs-line-strong)', animation: sessionState === 'active' ? 'pulse 1.5s infinite' : 'none' }} />
                                    {sessionState === 'active' ? 'Live' : sessionState === 'starting' ? 'Starting…' : sessionState === 'ended' ? 'Ended' : 'Waiting'}
                                </div>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--vs-muted)', marginTop: 3 }}>
                                Session: {sessionUuid?.slice(0, 8) ?? '—'}
                            </div>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                            {transcript.length === 0 ? (
                                <div style={{ color: 'var(--vs-muted)', fontSize: 12, textAlign: 'center', marginTop: 36, lineHeight: 1.6 }}>
                                    {sessionState === 'waiting' ? 'Conversation appears here after you start the session.' : sessionState === 'ended' ? 'No conversation recorded this session.' : 'Waiting for the first turn…'}
                                </div>
                            ) : transcript.map((entry, i) => (
                                <div key={i} style={{ alignSelf: entry.speaker === 'lara' ? 'flex-start' : 'flex-end', maxWidth: '88%' }}>
                                    <div style={{ fontSize: 9, fontWeight: 700, marginBottom: 2, color: entry.speaker === 'lara' ? 'var(--vs-blue)' : 'var(--vs-mint)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                                        {entry.speaker === 'lara' ? 'LaRa' : 'Child'}
                                    </div>
                                    <div style={{
                                        background: entry.speaker === 'lara' ? 'var(--vs-blue-soft)' : 'var(--vs-mint-soft)',
                                        border: `1px solid ${entry.speaker === 'lara' ? '#c4d7f5' : '#cfe5da'}`,
                                        borderRadius: entry.speaker === 'lara' ? '3px 10px 10px 10px' : '10px 3px 10px 10px',
                                        padding: '7px 11px', fontSize: 12, color: 'var(--vs-ink)', lineHeight: 1.5,
                                    }}>
                                        {entry.text}
                                    </div>
                                </div>
                            ))}
                            <div ref={transcriptEndRef} />
                        </div>

                        <div style={{ padding: '12px 14px', borderTop: '1px solid var(--vs-line)', flexShrink: 0 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px', fontSize: 11, color: 'var(--vs-muted)' }}>
                                <div>Child: <strong style={{ color: 'var(--vs-soft)' }}>{childId ?? '—'}</strong></div>
                                <div>Turns: <strong style={{ color: 'var(--vs-soft)' }}>{turnCount}</strong></div>
                                {sessionState === 'active' && (
                                    <>
                                        <div>Confidence: <strong style={{ color: 'var(--vs-soft)' }}>{Math.round(moodConf * 100)}%</strong></div>
                                        <div>Time: <strong style={{ color: 'var(--vs-soft)' }}>{formatDuration(sessionDuration)}</strong></div>
                                    </>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </main>

            {/* ══ SESSION SUMMARY OVERLAY ══ */}
            {showSummary && summary && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 200,
                    background: 'rgba(35,43,58,0.55)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: 20,
                }}>
                    <div style={{
                        background: 'var(--vs-surface)', borderRadius: 16, padding: '28px 32px',
                        width: 520, maxWidth: '94vw', maxHeight: '90vh', overflowY: 'auto',
                        boxShadow: '0 24px 64px rgba(35,43,58,0.25)',
                        border: '1px solid var(--vs-line)',
                    }}>
                        {/* Title */}
                        <div style={{ textAlign: 'center', marginBottom: 22 }}>
                            <div style={{
                                fontSize: 19, fontWeight: 800, color: 'var(--vs-ink)',
                                fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
                            }}>Session Complete</div>
                            <div style={{ fontSize: 12, color: 'var(--vs-muted)', marginTop: 3 }}>
                                {sessionUuid?.slice(0, 8) ?? '—'} · {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </div>
                        </div>

                        {/* Primary stats */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 10 }}>
                            {[
                                { icon: icoClock, label: 'Duration', value: formatDuration(summary.duration) },
                                { icon: icoChat, label: 'Turns', value: summary.turns },
                                { icon: icoChart, label: 'Peak Level', value: `${summary.difficultyReached}/5` },
                            ].map(item => (
                                <div key={item.label} style={{ background: '#faf7f0', borderRadius: 12, padding: '14px 10px', textAlign: 'center', border: '1px solid var(--vs-line)' }}>
                                    <div style={{ color: 'var(--vs-blue)', marginBottom: 5, display: 'flex', justifyContent: 'center' }}>{item.icon}</div>
                                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--vs-ink)' }}>{item.value}</div>
                                    <div style={{ fontSize: 10, color: 'var(--vs-muted)', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Secondary stats */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 18 }}>
                            {[
                                { icon: icoSpark, label: 'LaRa Responses', value: summary.laraResponses, color: 'var(--vs-mint)' },
                                { icon: icoChild, label: 'Child Turns', value: summary.childUtterances, color: 'var(--vs-blue)' },
                                { icon: icoTarget, label: 'Engagement', value: `${summary.engagementPct}%`, color: 'var(--vs-amber)' },
                            ].map(item => (
                                <div key={item.label} style={{ background: '#faf7f0', borderRadius: 12, padding: '12px 8px', textAlign: 'center', border: '1px solid var(--vs-line)' }}>
                                    <div style={{ color: item.color, marginBottom: 4, display: 'flex', justifyContent: 'center' }}>{item.icon}</div>
                                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--vs-ink)' }}>{item.value}</div>
                                    <div style={{ fontSize: 9, color: 'var(--vs-muted)', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Teaching stats */}
                        {summary.teachingTopic && (
                            <div style={{
                                background: 'var(--vs-mint-soft)', borderRadius: 12, padding: '14px 16px',
                                marginBottom: 20, border: '1px solid #cfe5da',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <div>
                                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--vs-mint)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Curriculum Focus</div>
                                    <div style={{ fontSize: 15, fontWeight: 800, color: '#25603f' }}>{summary.teachingTopic}</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--vs-mint)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Mastery Achieved</div>
                                    <div style={{ fontSize: 15, fontWeight: 800, color: '#25603f' }}>{summary.teachingMastery}%</div>
                                </div>
                            </div>
                        )}

                        {/* Mood breakdown */}
                        <div style={{ background: '#faf7f0', borderRadius: 12, padding: '14px 16px', marginBottom: 20, border: '1px solid var(--vs-line)' }}>
                            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--vs-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Mood Profile</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                                {Object.entries(summary.moodBreakdown).sort((a, b) => b[1] - a[1]).map(([m, count]) => {
                                    const mc2 = moodColor(m);
                                    const total = Object.values(summary.moodBreakdown).reduce((a, b) => a + b, 0);
                                    const pct = Math.round((count / total) * 100);
                                    return (
                                        <div key={m} style={{
                                            display: 'flex', alignItems: 'center', gap: 4,
                                            background: mc2.bg, border: `1px solid ${mc2.dot}44`,
                                            borderRadius: 20, padding: '4px 10px',
                                            fontSize: 11, fontWeight: 600, color: mc2.text, textTransform: 'capitalize',
                                        }}>
                                            <div style={{ width: 5, height: 5, borderRadius: '50%', background: mc2.dot }} />
                                            {m} · {pct}%
                                        </div>
                                    );
                                })}
                                {Object.keys(summary.moodBreakdown).length === 0 && (
                                    <div style={{ fontSize: 12, color: 'var(--vs-muted)' }}>No mood data recorded this session</div>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div style={{ display: 'flex', gap: 10 }}>
                            <button onClick={() => { setShowSummary(false); handleStartSession(); }} disabled={wsStatus !== 'connected'} style={{
                                flex: 1, background: 'var(--vs-blue)', color: 'white',
                                border: 'none', borderRadius: 10, padding: '12px',
                                fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                            }}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21" /></svg>
                                New Session
                            </button>
                            <button onClick={() => navigate(`/dashboard/family/${childId}`)} style={{
                                flex: 1, background: '#f1ede4', color: 'var(--vs-soft)',
                                border: '1px solid var(--vs-line)', borderRadius: 10, padding: '12px',
                                fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                            }}>
                                Back to Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .vs-root {
                    --vs-canvas:#f6f2ea; --vs-surface:#ffffff; --vs-line:#e8e1d4; --vs-line-strong:#d8cfbf;
                    --vs-ink:#232b3a; --vs-soft:#59647a; --vs-muted:#8e97a8;
                    --vs-blue:#2f6fe4; --vs-blue-deep:#1f56b8; --vs-blue-soft:#eaf1fd;
                    --vs-mint:#3a9d7a; --vs-mint-soft:#e4f1ec;
                    --vs-amber:#b98a2f; --vs-amber-soft:#f6edd9;
                    --vs-rose:#c23b35; --vs-rose-soft:#f9e8e6;
                }
                @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
                @keyframes spin  { to { transform: rotate(360deg); } }
                @keyframes fadeGesture { 0% { opacity: 0; transform: translateY(4px); } 15% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-2px); } }
                .vs-main { overflow: hidden; }
                @media (max-width: 960px) {
                    .vs-main { overflow-y: auto; flex-direction: column; }
                    .vs-workspace { flex: none; height: auto; flex-direction: column; }
                    .vs-lesson { width: 100% !important; border-right: none !important; border-bottom: 1px solid var(--vs-line); }
                    .vs-transcript { width: 100% !important; border-left: none !important; border-top: 1px solid var(--vs-line); }
                    .vs-tutor { min-height: 560px; }
                }
            `}</style>
        </div>
    );
};

export default VoiceSessionPage;
