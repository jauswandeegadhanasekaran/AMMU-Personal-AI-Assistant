import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Settings, Heart, Volume2, X, MessageSquare, Info } from 'lucide-react';
import { useLiveSession } from './hooks/useLiveSession';
import { AmmuAvatar } from './components/AmmuAvatar';
import { ChatTranscript } from './components/ChatTranscript';
import { Button } from './components/Button';

export default function App() {
  const {
    connected,
    connect,
    disconnect,
    isSpeaking,
    volume,
    transcript,
    error
  } = useLiveSession();

  const [showTranscript, setShowTranscript] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  const handleToggleConnection = () => {
    if (connected) {
      disconnect();
    } else {
      connect();
      setShowIntro(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full relative">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <div className="bg-rose-500 text-white p-1.5 rounded-full shadow-lg">
            <Heart size={20} fill="currentColor" />
          </div>
          <span className="font-bold text-2xl text-rose-900 tracking-tight">Ammu</span>
        </div>
        <button 
          onClick={() => setShowTranscript(!showTranscript)}
          className={`p-2 rounded-full transition-all ${showTranscript ? 'bg-rose-200 text-rose-800' : 'bg-white/50 text-rose-600 hover:bg-white'}`}
          aria-label="Toggle Transcript"
        >
          <MessageSquare size={24} />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center relative w-full h-full overflow-hidden">
        
        {/* Error Notification */}
        {error && (
          <div className="absolute top-24 mx-auto bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-xl shadow-sm z-50 max-w-md text-center">
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Introduction Screen */}
        {showIntro && !connected && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-white/30 backdrop-blur-sm p-6 text-center animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold text-rose-900 mb-4">
              Hi Jas, I'm Ammu.
            </h1>
            <p className="text-lg md:text-xl text-rose-700 mb-8 max-w-md leading-relaxed">
              I'm here to listen, support, and chat about whatever is on your mind. Just like a close friend.
            </p>
            <Button 
              onClick={handleToggleConnection} 
              className="bg-rose-600 hover:bg-rose-700 text-white px-8 py-4 rounded-full text-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-3"
            >
              <Mic size={24} />
              Start Talking
            </Button>
            <p className="mt-6 text-rose-400 text-sm flex items-center gap-1">
              <Info size={14} /> Powered by Gemini Live
            </p>
          </div>
        )}

        {/* Avatar / Visualizer */}
        <div className={`transition-all duration-1000 ${connected ? 'opacity-100 scale-100' : 'opacity-50 scale-95 blur-sm'}`}>
          <AmmuAvatar 
            isSpeaking={isSpeaking} 
            volume={volume} 
            active={connected}
          />
        </div>

        {/* Status Indicator */}
        <div className="mt-12 h-8 flex items-center justify-center">
            {connected ? (
                isSpeaking ? (
                   <span className="text-rose-600 font-medium animate-pulse">Ammu is speaking...</span>
                ) : (
                   <span className="text-slate-500 font-medium">Ammu is listening...</span>
                )
            ) : null}
        </div>

      </main>

      {/* Transcript Overlay (Slide-up) */}
      <div 
        className={`absolute inset-x-0 bottom-24 top-24 bg-white/90 backdrop-blur-md rounded-2xl mx-4 shadow-2xl z-30 transform transition-transform duration-300 ease-in-out flex flex-col overflow-hidden ${showTranscript ? 'translate-y-0' : 'translate-y-[110%]'}`}
      >
        <div className="p-4 border-b border-rose-100 flex justify-between items-center bg-rose-50/50">
          <h3 className="font-semibold text-rose-900">Transcript</h3>
          <button onClick={() => setShowTranscript(false)} className="text-rose-400 hover:text-rose-700">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <ChatTranscript messages={transcript} />
        </div>
      </div>

      {/* Footer Controls */}
      <footer className="p-6 pb-8 flex justify-center items-center gap-6 z-40 relative">
        <button
          onClick={handleToggleConnection}
          className={`p-4 rounded-full shadow-lg transition-all duration-300 scale-100 active:scale-95 ${
            connected 
              ? 'bg-rose-100 text-rose-600 hover:bg-rose-200 border-2 border-rose-200' 
              : 'bg-rose-600 text-white hover:bg-rose-700 hover:shadow-rose-300/50'
          }`}
          aria-label={connected ? "Disconnect" : "Connect"}
        >
          {connected ? <MicOff size={28} /> : <Mic size={28} />}
        </button>
      </footer>
    </div>
  );
}