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
import VoicePresence from '../../components/voice/VoicePresence';
import SessionHeader from '../../components/voice/SessionHeader';
import SessionControlDock from '../../components/voice/SessionControlDock';
import ConversationHistory from '../../components/voice/ConversationHistory';
import ListeningIndicator from '../../components/voice/ListeningIndicator';
import ThinkingIndicator from '../../components/voice/ThinkingIndicator';
import { Play } from 'lucide-react';
import api from '../../services/api';
import TeachingPanel from '../../components/teaching/TeachingPanel';
import TopicProgressStrip from '../../components/teaching/TopicProgressStrip';
import './voiceSession.css';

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

    // Load historical conversation if available
    useEffect(() => {
        if (!sessionUuid) return;
        api.get(`/family/sessions/${sessionUuid}/conversation`)
            .then(res => {
                if (res.data && res.data.messages) {
                    setTranscript(prev => {
                        const existingIds = new Set(prev.map(p => p.id).filter(Boolean));
                        const newMessages = res.data.messages.filter(m => !existingIds.has(m.id));
                        const merged = [...newMessages, ...prev];
                        return merged.sort((a, b) => {
                            const timeA = typeof a.timestamp === 'number' ? a.timestamp * 1000 : new Date(a.timestamp).getTime();
                            const timeB = typeof b.timestamp === 'number' ? b.timestamp * 1000 : new Date(b.timestamp).getTime();
                            return timeA - timeB;
                        });
                    });
                }
            })
            .catch(err => console.error('[VoiceSession] Failed to fetch conversation history:', err));
    }, [sessionUuid]);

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
                setTranscript(prev => {
                    if (msg.speaker === 'lara' && prev.some(p => p.speaker === 'lara' && p.text === msg.text)) return prev;
                    return [...prev, { 
                        id: `ws-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        speaker: msg.speaker, 
                        text: msg.text, 
                        timestamp: msg.timestamp 
                    }];
                });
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
                
                setTranscript(prev => {
                    if (prev.some(p => p.speaker === 'lara' && p.text === msg.text)) return prev;
                    return [...prev, { 
                        id: `ws-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        speaker: 'lara', 
                        text: msg.text, 
                        timestamp: Date.now() / 1000 
                    }];
                });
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

    const liveVision = visionState ?? {
        presence: false,
        attention: 'UNKNOWN',
        engagement: 0,
        gesture: 'NONE',
        distractionFrames: 0,
    };

    const sessionBadgeLabel = sessionState === 'active' ? 'Live'
        : sessionState === 'starting' ? 'Starting…'
        : sessionState === 'ended' ? 'Ended'
        : 'Waiting';

    return (
        <div className="vs-root">

            {/* ══ HEADER ══ */}
            <SessionHeader
                sessionState={sessionState}
                wsStatus={wsStatus}
                reconnectCount={reconnectCount}
                maxReconnectAttempts={MAX_RECONNECT_ATTEMPTS}
                teachingTopic={teachingTopic}
                teachingDifficulty={teachingDifficulty}
                onStop={handleStopSession}
                formatDuration={formatDuration}
                sessionDuration={sessionDuration}
            />

            {/* ══ MAIN STAGE ══ */}
            <div className="vs-stage">

                {/* ── Center column ── */}
                <div className="vs-stage__center">

                    {/* Waiting state */}
                    {(sessionState === 'waiting' || sessionState === 'ended') && (
                        <div className="vs-waiting">
                            <VoicePresence state="idle" />
                            <div className="vs-waiting__title">
                                {sessionState === 'ended' ? 'Great work today! 👋' : 'Ready when you are! 🌟'}
                            </div>
                            <div className="vs-waiting__subtitle">
                                {sessionState === 'ended'
                                    ? (speechText || 'See you next time.')
                                    : "Press Start Session to begin your learning adventure with LaRa."}
                            </div>
                            <button
                                className="vs-btn-start"
                                onClick={handleStartSession}
                                disabled={wsStatus !== 'connected'}
                            >
                                <Play size={16} />
                                {sessionState === 'ended' ? 'Start New Session' : 'Start Session'}
                            </button>
                        </div>
                    )}

                    {/* Starting state */}
                    {sessionState === 'starting' && (
                        <div className="vs-waiting">
                            <VoicePresence state="thinking" />
                            <div className="vs-btn-starting">
                                <div className="vs-btn-starting__spinner" />
                                Starting LaRa…
                            </div>
                        </div>
                    )}

                    {/* Active state */}
                    {sessionState === 'active' && (
                        <>
                            {/* Voice presence (compact when teaching) */}
                            {!currentActivity && (
                                <VoicePresence state={voiceState} />
                            )}

                            {/* Speech text */}
                            {speechText && (
                                <div className="vs-speech-text">
                                    <p>{speechText}</p>
                                </div>
                            )}

                            {/* Listening / Thinking indicator */}
                            {!currentActivity && (
                                <div className="vs-indicator-box">
                                    <div className="vs-indicator-fade" style={{ opacity: voiceState === 'listening' ? 1 : 0 }}>
                                        <ListeningIndicator isVisible={voiceState === 'listening'} />
                                    </div>
                                    <div className="vs-indicator-fade" style={{ opacity: voiceState === 'thinking' ? 1 : 0 }}>
                                        <ThinkingIndicator isVisible={voiceState === 'thinking'} />
                                    </div>
                                </div>
                            )}

                            {/* Teaching panel — center stage */}
                            {(teachingTopic || currentActivity) && (
                                <div className="vs-teaching-wrapper">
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
                        </>
                    )}
                </div>

                {/* ── Right aside (history region) ── */}
                <aside className="vs-stage__aside" data-testid="session-history-region">
                    <div className="vs-aside__header">
                        <div className="vs-aside__title">Live Transcript</div>
                        <div className={`vs-aside__session-badge ${sessionState === 'active' ? 'vs-aside__session-badge--active' : ''}`}>
                            <div className="vs-aside__session-badge-dot" />
                            {sessionBadgeLabel}
                        </div>
                    </div>

                    {/* Topic Progress Strip */}
                    {sessionState === 'active' && teachingTopic && (
                        <div className="vs-aside__progress">
                            <TopicProgressStrip
                                topic={teachingTopic}
                                difficulty={teachingDifficulty}
                                masteryPercentage={teachingMastery}
                                syncPending={syncPending}
                            />
                        </div>
                    )}

                    {/* Transcript scroll */}
                    <div className="vs-aside__scroll" style={{ padding: 0 }}>
                        <ConversationHistory 
                            messages={transcript} 
                            sessionState={sessionState} 
                        />
                    </div>

                    {/* Footer */}
                    <div className="vs-aside__footer">
                        <div>Turns: <strong>{turnCount}</strong></div>
                        {sessionState === 'active' && (
                            <div>Time: <strong>{formatDuration(sessionDuration)}</strong></div>
                        )}
                    </div>
                </aside>
            </div>

            {/* ══ BOTTOM DOCK ══ */}
            <SessionControlDock
                voiceState={voiceState}
                sessionState={sessionState}
                liveVision={liveVision}
                visionAlert={visionAlert}
                mood={mood}
                moodConf={moodConf}
                formatDuration={formatDuration}
                sessionDuration={sessionDuration}
                turnCount={turnCount}
                onDismissAlert={() => setVisionAlert(null)}
            />

            {/* ══ SESSION SUMMARY OVERLAY ══ */}
            {showSummary && summary && (
                <div className="vs-summary-overlay">
                    <div className="vs-summary-card">
                        {/* Title */}
                        <div className="vs-summary-card__title">
                            <div className="vs-summary-card__icon">🎉</div>
                            <div className="vs-summary-card__heading">Session Complete</div>
                            <div className="vs-summary-card__date">
                                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </div>
                        </div>

                        {/* Primary stats */}
                        <div className="vs-summary-grid">
                            {[
                                { icon: '⏱', label: 'Duration',   value: formatDuration(summary.duration) },
                                { icon: '💬', label: 'Turns',      value: summary.turns },
                                { icon: '📈', label: 'Peak Level', value: `${summary.difficultyReached}/5` },
                            ].map(item => (
                                <div key={item.label} className="vs-summary-stat">
                                    <div className="vs-summary-stat__icon">{item.icon}</div>
                                    <div className="vs-summary-stat__value">{item.value}</div>
                                    <div className="vs-summary-stat__label">{item.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Secondary stats */}
                        <div className="vs-summary-grid" style={{ marginBottom: 18 }}>
                            {[
                                { icon: '🤖', label: 'LaRa Responses', value: summary.laraResponses },
                                { icon: '🧒', label: 'Child Turns',     value: summary.childUtterances },
                                { icon: '✨', label: 'Engagement',      value: `${summary.engagementPct}%` },
                            ].map(item => (
                                <div key={item.label} className="vs-summary-stat vs-summary-stat--sm">
                                    <div className="vs-summary-stat__icon">{item.icon}</div>
                                    <div className="vs-summary-stat__value">{item.value}</div>
                                    <div className="vs-summary-stat__label">{item.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Teaching stats */}
                        {summary.teachingTopic && (
                            <div className="vs-summary-teaching">
                                <div>
                                    <div className="vs-summary-teaching__label">Curriculum Focus</div>
                                    <div className="vs-summary-teaching__value">{summary.teachingTopic}</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div className="vs-summary-teaching__label">Mastery Achieved</div>
                                    <div className="vs-summary-teaching__value">{summary.teachingMastery}%</div>
                                </div>
                            </div>
                        )}

                        {/* Mood breakdown */}
                        <div className="vs-summary-mood">
                            <div className="vs-summary-mood__title">Mood Profile</div>
                            <div className="vs-summary-mood__pills">
                                {Object.entries(summary.moodBreakdown).sort((a, b) => b[1] - a[1]).map(([m, count]) => {
                                    const total = Object.values(summary.moodBreakdown).reduce((a, b) => a + b, 0);
                                    const pct = Math.round((count / total) * 100);
                                    return (
                                        <div key={m} className="vs-summary-mood__pill">
                                            <div className="vs-summary-mood__pill-dot" style={{ background: MOOD_COLORS[m]?.dot || '#94a3b8' }} />
                                            {m} · {pct}%
                                        </div>
                                    );
                                })}
                                {Object.keys(summary.moodBreakdown).length === 0 && (
                                    <div style={{ fontSize: 12, color: 'var(--vs-text-muted)' }}>No mood data recorded this session</div>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="vs-summary-actions">
                            <button
                                className="vs-summary-actions__btn vs-summary-actions__btn--primary"
                                onClick={() => { setShowSummary(false); handleStartSession(); }}
                                disabled={wsStatus !== 'connected'}
                            >
                                <Play size={14} />
                                New Session
                            </button>
                            <button
                                className="vs-summary-actions__btn vs-summary-actions__btn--secondary"
                                onClick={() => navigate(`/dashboard/family/${childId}`)}
                            >
                                Back to Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VoiceSessionPage;
