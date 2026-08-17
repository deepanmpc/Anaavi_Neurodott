import React from 'react';

const LaraAvatar = ({ state }) => {
    // Abstract representation mapping
    let animationClass = "";
    
    switch (state) {
        case 'idle':
            animationClass = "animate-pulse-slow opacity-80 scale-100";
            break;
        case 'listening':
            animationClass = "animate-pulse opacity-100 scale-110 drop-shadow-[0_0_20px_rgba(59,130,246,0.6)]";
            break;
        case 'thinking':
            animationClass = "animate-custom-bounce opacity-90 scale-100";
            break;
        case 'speaking':
            animationClass = "animate-custom-bounce-wide opacity-100 scale-110 drop-shadow-[0_0_25px_rgba(37,99,235,0.8)]";
            break;
        default:
            animationClass = "opacity-80";
    }

    return (
        <div className="flex flex-col items-center justify-center transition-all duration-700 ease-in-out">
            <div className={`w-32 h-32 rounded-full bg-[#2f6fe4] flex items-center justify-center shadow-lg transition-all duration-500 ${animationClass}`}>
                <span className="block w-5 h-5 rounded-full bg-white/90 drop-shadow-sm transition-transform duration-300" />
            </div>
            
            {/* Status Text (Subtle) */}
            <div className="mt-4 text-xs font-medium text-slate-400 tracking-widest uppercase transition-opacity duration-500">
                {state === 'idle' && 'Ready'}
                {state === 'listening' && 'Listening...'}
                {state === 'thinking' && 'Thinking...'}
                {state === 'speaking' && 'Speaking'}
            </div>
        </div>
    );
};

export default LaraAvatar;
