export interface CommandProcessing {
  command: string;
  action: string;
  status: "EXECUTING" | "COMPLETE" | "FAILED";
  response: string;
}

export interface SearchSource {
  title: string;
  uri: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
  commandProcessing?: CommandProcessing;
  searchSources?: SearchSource[];
  isFallback?: boolean;
}

export interface VirtualDeviceState {
  locked: boolean;
  flashlight: boolean;
  batteryLevel: number;
  wifi: boolean;
  bluetooth: boolean;
  activeApp: "home" | "camera" | "weather" | "maps" | "music" | "messages" | "calls" | "settings";
  photosTaken: string[];
  sentMessages: { to: string; message: string; timestamp: string }[];
  recentCalls: { name: string; timestamp: string; status: "outgoing" | "incoming" }[];
  alarmTime: string | null;
  musicPlaying: boolean;
  selectedCity: string;
  currentLocation: { lat: number; lng: number; address: string } | null;
}
