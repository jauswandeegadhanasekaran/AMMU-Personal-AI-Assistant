import React, { useEffect, useRef } from 'react';
import { TranscriptMessage } from '../types';

interface ChatTranscriptProps {
  messages: TranscriptMessage[];
}

export const ChatTranscript: React.FC<ChatTranscriptProps> = ({ messages }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-rose-300 italic">
        Conversation history will appear here...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {messages.map((msg, idx) => (
        <div 
          key={idx} 
          className={`flex flex-col max-w-[85%] ${msg.isUser ? 'self-end items-end' : 'self-start items-start'}`}
        >
          <span className={`text-xs mb-1 px-1 ${msg.isUser ? 'text-rose-400' : 'text-slate-400'}`}>
            {msg.isUser ? 'Jas' : 'Ammu'}
          </span>
          <div 
            className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
              msg.isUser 
                ? 'bg-rose-100 text-rose-900 rounded-tr-none' 
                : 'bg-white border border-rose-100 text-slate-700 rounded-tl-none shadow-sm'
            }`}
          >
            {msg.text}
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
};