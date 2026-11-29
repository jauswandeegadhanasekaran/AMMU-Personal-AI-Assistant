import React, { useEffect, useRef } from 'react';

interface AmmuAvatarProps {
  isSpeaking: boolean;
  volume: number;
  active: boolean;
}

export const AmmuAvatar: React.FC<AmmuAvatarProps> = ({ isSpeaking, volume, active }) => {
  // A warm, pulsing orb that reacts to volume
  
  // Mapping volume (0-1) to scale
  // When speaking, volume drives the scale more aggressively
  // When listening (active but not speaking), it breathes slowly
  // When inactive, it's smaller and still
  
  const baseScale = active ? 1 : 0.8;
  const dynamicScale = isSpeaking 
    ? 1 + Math.min(volume * 1.5, 0.5) // Max scale increase of 0.5 when speaking
    : active 
        ? 1 // The breathing animation handles this via CSS
        : 0.8;

  const glowIntensity = isSpeaking 
    ? 0.6 + Math.min(volume, 0.4) 
    : 0.4;

  return (
    <div className="relative flex items-center justify-center w-64 h-64 md:w-80 md:h-80">
        {/* Outer Glow Layers */}
        <div 
            className={`absolute rounded-full bg-rose-300 mix-blend-multiply filter blur-3xl transition-all duration-100 ease-out`}
            style={{
                width: '100%',
                height: '100%',
                opacity: glowIntensity * 0.5,
                transform: `scale(${dynamicScale * 1.2})`
            }}
        />
        <div 
            className={`absolute rounded-full bg-orange-200 mix-blend-multiply filter blur-2xl transition-all duration-100 ease-out`}
            style={{
                width: '90%',
                height: '90%',
                opacity: glowIntensity * 0.6,
                transform: `scale(${dynamicScale * 1.1})`
            }}
        />
        
        {/* Core Sphere */}
        <div 
            className={`relative rounded-full bg-gradient-to-br from-rose-400 to-orange-300 shadow-2xl transition-all duration-100 ease-out ${!isSpeaking && active ? 'animate-breathe' : ''}`}
            style={{
                width: '60%',
                height: '60%',
                transform: `scale(${isSpeaking ? dynamicScale : 1})`,
                boxShadow: `0 0 ${30 + volume * 50}px rgba(244, 63, 94, ${0.4 + volume * 0.3})`
            }}
        >
            {/* Inner highlights/texture to make it look alive */}
            <div className="absolute inset-0 rounded-full bg-white opacity-20 blur-md scale-90" />
            <div className="absolute top-4 left-6 w-8 h-4 rounded-full bg-white opacity-40 blur-sm rotate-[-15deg]" />
        </div>
    </div>
  );
};