export interface TranscriptMessage {
  text: string;
  isUser: boolean;
  timestamp: number;
}

export interface LiveSessionState {
  connected: boolean;
  isSpeaking: boolean;
  volume: number; // 0 to 1
  transcript: TranscriptMessage[];
  error: string | null;
}