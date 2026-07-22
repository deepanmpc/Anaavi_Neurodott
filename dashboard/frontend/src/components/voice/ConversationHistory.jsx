import React, { useRef, useEffect, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import './conversationHistory.css';

const ConversationHistory = ({ messages, sessionState }) => {
    const scrollRef = useRef(null);
    const [isAtBottom, setIsAtBottom] = useState(true);
    const [showJumpButton, setShowJumpButton] = useState(false);

    const checkScroll = () => {
        if (!scrollRef.current) return;
        const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
        // Check if we're near the bottom (within 50px)
        const atBottom = scrollHeight - scrollTop - clientHeight < 50;
        setIsAtBottom(atBottom);
        setShowJumpButton(!atBottom);
    };

    useEffect(() => {
        const scrollElement = scrollRef.current;
        if (scrollElement) {
            scrollElement.addEventListener('scroll', checkScroll);
            // Initial check
            checkScroll();
            return () => scrollElement.removeEventListener('scroll', checkScroll);
        }
    }, []);

    // Auto-scroll when new messages arrive if we were already at the bottom
    useEffect(() => {
        if (isAtBottom && scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        } else if (!isAtBottom && messages.length > 0) {
            setShowJumpButton(true);
        }
    }, [messages, isAtBottom]);

    const scrollToBottom = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
            setIsAtBottom(true);
            setShowJumpButton(false);
        }
    };

    const formatTime = (ts) => {
        if (!ts) return '';
        // Handle both ISO strings and unix timestamps
        const date = typeof ts === 'number' ? new Date(ts * 1000) : new Date(ts);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="vs-history">
            <div className="vs-history__scroll" ref={scrollRef}>
                {messages.length === 0 ? (
                    <div className="vs-history__empty">
                        {sessionState === 'waiting' 
                            ? 'Press "Start Session" to begin.' 
                            : 'LaRa is ready to begin the conversation.'}
                    </div>
                ) : (
                    messages.map((entry) => (
                        <div 
                            key={entry.id || `${entry.timestamp}-${entry.speaker}-${entry.text.substring(0, 10)}`} 
                            className={`vs-history__bubble vs-history__bubble--${entry.speaker === 'lara' ? 'lara' : 'child'}`}
                        >
                            <div className="vs-history__header">
                                <span className="vs-history__speaker">
                                    {entry.speaker === 'lara' ? 'LaRa' : 'Child'}
                                </span>
                                <span className="vs-history__time">
                                    {formatTime(entry.timestamp)}
                                </span>
                            </div>
                            <div className="vs-history__text">
                                {entry.text}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {showJumpButton && (
                <button 
                    className="vs-history__jump-btn" 
                    onClick={scrollToBottom}
                    aria-label="Scroll to new messages"
                >
                    <ArrowDown size={14} />
                    New messages
                </button>
            )}
        </div>
    );
};

export default ConversationHistory;
