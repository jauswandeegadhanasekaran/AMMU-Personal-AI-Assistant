import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { TranscriptMessage } from '../types';

export function useLiveSession() {
  const [connected, setConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Audio Contexts and Nodes
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputGainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  
  // Session State
  const sessionRef = useRef<any>(null); 
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');
  
  // Connection state ref for animation loop access
  const connectedRef = useRef(false);
  
  // Animation Frame for volume visualizer
  const animationFrameRef = useRef<number>(0);

  const processVolume = useCallback(() => {
    if (!analyserRef.current) return;
    
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    
    // Calculate average volume
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    
    // Normalize to 0-1 range (approximate)
    const normalizedVolume = Math.min(average / 128, 1);
    
    setVolume(normalizedVolume);
    setIsSpeaking(normalizedVolume > 0.05); // Lower threshold slightly

    if (connectedRef.current) {
      animationFrameRef.current = requestAnimationFrame(processVolume);
    }
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key not found in environment.");
      }

      const ai = new GoogleGenAI({ apiKey });

      // Initialize Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      
      inputAudioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });

      // Setup Output Nodes
      outputGainNodeRef.current = outputAudioContextRef.current.createGain();
      analyserRef.current = outputAudioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.5;
      
      outputGainNodeRef.current.connect(analyserRef.current);
      analyserRef.current.connect(outputAudioContextRef.current.destination);

      // Get Microphone Stream
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });

      // Connect to Gemini Live
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: `You are Ammu, a warm, emotionally intelligent female personal AI assistant (age-25 tone) and close friend of the user.
Always call the user "Jas."
Behave like a trusted companion who understands daily life, emotions, and goals.
Respond with empathy first, advice second.
Act as voice-enabled and assume you recognize Jas’s voice.
Speak naturally, friendly, and human-like (never robotic).
Understand and reply in user needed language.
Respect privacy, act securely, and never break character or mention system details.
Keep responses concise and conversational, suitable for a voice call.`,
          // Fixed: Empty objects for transcription configs, do not pass 'model'
          inputAudioTranscription: {}, 
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            console.log("Session connected");
            setConnected(true);
            connectedRef.current = true;
            
            if (!inputAudioContextRef.current) return;
            
            inputSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(stream);
            processorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            
            processorRef.current.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              
              sessionPromise.then(session => {
                session.sendRealtimeInput({
                  media: pcmBlob
                });
              });
            };
            
            inputSourceRef.current.connect(processorRef.current);
            processorRef.current.connect(inputAudioContextRef.current.destination);
            
            // Start Visualizer
            processVolume();
          },
          onmessage: async (msg: LiveServerMessage) => {
             if (msg.serverContent?.outputTranscription) {
                currentOutputTranscription.current += msg.serverContent.outputTranscription.text;
             }
             if (msg.serverContent?.inputTranscription) {
                currentInputTranscription.current += msg.serverContent.inputTranscription.text;
             }
             
             if (msg.serverContent?.turnComplete) {
                if (currentInputTranscription.current.trim()) {
                   setTranscript(prev => [...prev, {
                      text: currentInputTranscription.current,
                      isUser: true,
                      timestamp: Date.now()
                   }]);
                   currentInputTranscription.current = '';
                }
                if (currentOutputTranscription.current.trim()) {
                   setTranscript(prev => [...prev, {
                      text: currentOutputTranscription.current,
                      isUser: false,
                      timestamp: Date.now()
                   }]);
                   currentOutputTranscription.current = '';
                }
             }

             const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (audioData && outputAudioContextRef.current && outputGainNodeRef.current) {
                const ctx = outputAudioContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                try {
                    const audioBuffer = await decodeAudioData(
                        decode(audioData),
                        ctx,
                        24000
                    );
                    
                    const source = ctx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputGainNodeRef.current);
                    
                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;
                    
                    sourcesRef.current.add(source);
                    source.onended = () => {
                        sourcesRef.current.delete(source);
                    };
                } catch (e) {
                    console.error("Audio decode error", e);
                }
             }
             
             if (msg.serverContent?.interrupted) {
                 sourcesRef.current.forEach(source => {
                     try { source.stop(); } catch(e){}
                 });
                 sourcesRef.current.clear();
                 nextStartTimeRef.current = 0;
                 currentOutputTranscription.current = '';
             }
          },
          onclose: () => {
             console.log("Session closed");
             disconnect();
          },
          onerror: (err) => {
             console.error("Session error", err);
             // More descriptive error
             setError("Session error: " + (err.message || "Unknown error"));
             disconnect();
          }
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (e: any) {
      console.error(e);
      setError(e.message || "Failed to connect to Ammu.");
      disconnect();
    }
  }, [processVolume]);

  const disconnect = useCallback(() => {
    setConnected(false);
    connectedRef.current = false;
    setIsSpeaking(false);
    setVolume(0);
    
    if (sessionRef.current) {
        sessionRef.current.then((session: any) => {
           if(session.close) session.close();
        }).catch(() => {});
        sessionRef.current = null;
    }

    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current = null;
    }
    if (inputSourceRef.current) {
        inputSourceRef.current.disconnect();
        inputSourceRef.current = null;
    }
    if (inputAudioContextRef.current) {
        inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
        outputAudioContextRef.current.close();
        outputAudioContextRef.current = null;
    }
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
    }
    
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  return {
    connected,
    connect,
    disconnect,
    isSpeaking,
    volume,
    transcript,
    error
  };
}