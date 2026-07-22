import React from 'react';
import '../../pages/voice/voiceSession.css';

const SessionGlassSurface = ({ as: Component = 'div', className = '', compact = false, children, ...props }) => {
    const baseClass = 'vs-glass-surface';
    const variantClass = compact ? 'vs-glass-surface--compact' : 'vs-glass-surface--standard';
    
    return (
        <Component className={`${baseClass} ${variantClass} ${className}`} {...props}>
            {children}
        </Component>
    );
};

export default SessionGlassSurface;
