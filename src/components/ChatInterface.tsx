import React, { useRef, useState, useEffect } from "react";
import { 
  Send, Mic, MicOff, Volume2, VolumeX, Sparkles, AlertCircle, 
  Terminal, ShieldCheck, HelpCircle, History, Minimize2, Languages, ArrowRight, ExternalLink
} from "lucide-react";
import { Message, CommandProcessing } from "../types";

interface ChatInterfaceProps {
  messages: Message[];
  loading: boolean;
  onSendMessage: (text: string) => void;
  languageMode: "bilingual" | "swahili" | "english";
  setLanguageMode: (mode: "bilingual" | "swahili" | "english") => void;
  clearHistory: () => void;
}

export default function ChatInterface({ 
  messages, 
  loading, 
  onSendMessage, 
  languageMode, 
  setLanguageMode,
  clearHistory 
}: ChatInterfaceProps) {
  const [inputText, setInputText] = useState("");
  const [speakAloud, setSpeakAloud] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSpeakingMessageId, setIsSpeakingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to bottom when messages roll updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Handle manual or automatic speech synthesis
  const speakTextDirectly = (text: string, mId: string | null = null) => {
    if (!("speechSynthesis" in window)) {
      setVoiceError("Browser yako haisapoti kutoa sauti (Speech Synthesis)");
      return;
    }

    // Strip out unnecessary simulation tags
    let cleanText = text;
    if (cleanText.includes("[DAVIS COMMAND PROCESSING]")) {
      const parts = cleanText.split("\n");
      const conversationalLines = parts.filter(line => 
        !line.startsWith("[DAVIS") && 
        !line.startsWith("▸") && 
        line.trim() !== ""
      );
      if (conversationalLines.length > 0) {
        cleanText = conversationalLines.join(" ");
      }
    }

    // Try finding Swahili voice
    try {
      window.speechSynthesis.cancel(); // Stop anything current

      // If we clicked the currently speaking one, just silence it and return
      if (mId && isSpeakingMessageId === mId) {
        setIsSpeakingMessageId(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      if (mId) {
        setIsSpeakingMessageId(mId);
      }

      utterance.onend = () => {
        setIsSpeakingMessageId(null);
      };
      utterance.onerror = () => {
        setIsSpeakingMessageId(null);
      };

      const voices = window.speechSynthesis.getVoices();
      
      // Let's analyze Swahili voice tagging
      const isSwahili = languageMode === "swahili" || 
                        cleanText.toLowerCase().includes("sawa") || 
                        cleanText.toLowerCase().includes("boss") || 
                        cleanText.toLowerCase().includes("kiongozi") || 
                        cleanText.toLowerCase().includes("mambo") ||
                        cleanText.toLowerCase().includes("habari");

      if (isSwahili) {
        const swVoice = voices.find(v => v.lang.toLowerCase().includes("sw"));
        if (swVoice) {
          utterance.voice = swVoice;
        } else {
          utterance.lang = "sw-TZ";
        }
      } else {
        const enVoice = voices.find(v => v.lang.toLowerCase().includes("en-us") || v.lang.toLowerCase().includes("en-gb"));
        if (enVoice) {
          utterance.voice = enVoice;
        } else {
          utterance.lang = "en-US";
        }
      }

      utterance.rate = 1.05;
      utterance.pitch = 0.95; // Custom pitch for DAVIS deep voice

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("Speech Synthesis error:", e);
      setIsSpeakingMessageId(null);
    }
  };

  // Autoplay incoming Davis response if speakAloud is enabled
  useEffect(() => {
    if (speakAloud && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === "assistant" && lastMessage.text) {
        speakTextDirectly(lastMessage.text, lastMessage.id);
      }
    }
  }, [messages, speakAloud]);

  // Play micro beep for intuitive audio indicators
  const playAudioFeedback = (isStart: boolean) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (isStart) {
        // Double fast high beep representing wake system up
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.setValueAtTime(600, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.16);
        osc.start();
        osc.stop(ctx.currentTime + 0.16);
      } else {
        // One deep slide down representing standby state
        osc.frequency.setValueAtTime(450, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      }
    } catch (e) {}
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  // Real Speech Recognition + Premium fallbacks
  const toggleDictationSimulation = () => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognitionClass();
      recognition.continuous = false;
      recognition.interimResults = false;
      
      // Support dual languages smoothly
      if (languageMode === "swahili" || languageMode === "bilingual") {
        recognition.lang = "sw-TZ"; // Local Tanzania Swahili recognition is amazingly accurate
      } else {
        recognition.lang = "en-US";
      }

      recognition.onstart = () => {
        playAudioFeedback(true);
        setIsDictating(true);
        setVoiceError(null);
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        if (text && text.trim()) {
          // Speak and submit immediately to act like a real-time WhatsApp audio dispatch!
          onSendMessage(text.trim());
          setInputText("");
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        setIsDictating(false);
        playAudioFeedback(false);
        
        if (event.error === "not-allowed") {
          setVoiceError("Ruhusa ya microphone imezuiwa na kivinjari au iframe sandbox ya AI Studio preview block.");
          setTimeout(() => {
            simulateDictation();
          }, 800);
        } else if (event.error === "no-speech") {
          setVoiceError("Sauti haijasikika au haijafahamika. Kujaribu tena, bonyeza mic!");
        } else {
          setVoiceError(`Itilafu ya microphone: ${event.error}. Tunabadili kuelekea simulation.`);
          setTimeout(() => {
            simulateDictation();
          }, 500);
        }
      };

      recognition.onend = () => {
        setIsDictating(false);
      };

      try {
        recognition.start();
      } catch (e) {
        simulateDictation();
      }
    } else {
      simulateDictation();
    }
  };

  const simulateDictation = () => {
    playAudioFeedback(true);
    setIsDictating(true);
    setVoiceError(null);
    const mockPhrases = [
      "Hey Davis, mambo vipi? Nionyeshe hali ya hewa ya Mombasa",
      "Hey Davis, lock my phone",
      "Hey Davis, take a photo",
      "Hey Davis, turn on flashlight",
      "Hey Davis, play music",
      "What is the weather like in Nairobi today?",
      "Niko vizuri sana kiongozi, battery yangu iko asilimia ngapi?",
      "Hey Davis, turn on bluetooth na unipe time",
      "Hey Davis, set alarm for 07:30"
    ];
    
    setTimeout(() => {
      const phrase = mockPhrases[Math.floor(Math.random() * mockPhrases.length)];
      // Submit immediately on simulation too to keep it consistent
      onSendMessage(phrase);
      setIsDictating(false);
      playAudioFeedback(false);
    }, 2800);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d1016]/90 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
      
      {/* Top Title Bar */}
      <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-black/20">
        <div className="flex items-center gap-3">
          {/* Radial Sphere Glow Animation representing DAVIS mind */}
          <div className="relative w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <div className={`sphere-glow absolute inset-0 rounded-full bg-cyan-400 mix-blend-screen opacity-50 ${loading ? 'animate-ping' : ''}`} />
            <Sparkles className="w-4 h-4 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-left">
              <span className="font-display font-bold text-slate-100 tracking-wide text-sm">DAVIS v2.0</span>
              <span className="bg-cyan-500/10 text-cyan-400 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded border border-cyan-500/20">NOMINAL</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono tracking-normal text-left">Systems Virtual Active Integration</p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div className="flex bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[10px] font-mono">
            {(["bilingual", "swahili", "english"] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguageMode(lang)}
                className={`px-2 py-1 rounded transition-all cursor-pointer uppercase ${
                  languageMode === lang 
                    ? 'bg-cyan-500 text-slate-950 font-semibold' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title={`Switch language mode to ${lang}`}
              >
                {lang.slice(0, 3)}
              </button>
            ))}
          </div>

          {/* Sound/Speaker Switcher */}
          <button 
            onClick={() => setSpeakAloud(!speakAloud)}
            className={`p-2 rounded-lg border transition-all cursor-pointer ${
              speakAloud ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-400' : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
            title={speakAloud ? "Voice Output Active" : "Voice Output Silenced"}
          >
            {speakAloud ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Clear history */}
          <button 
            onClick={clearHistory}
            className="p-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-red-500/30 text-slate-500 hover:text-red-400 transition-all cursor-pointer"
            title="Clear Chat Roll"
          >
            <History className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        
        {messages.map((m) => {
          const isUser = m.role === "user";
          
          return (
            <div key={m.id} className={`flex gap-3 text-left ${isUser ? 'justify-end' : 'justify-start md:mr-12'}`}>
              
              {/* Bot Avatar */}
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-[#1a1c23] border border-slate-800 flex items-center justify-center shrink-0 self-start shadow">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#06b6d4]" />
                </div>
              )}

              {/* Message Bubble */}
              <div className="space-y-2 max-w-full">
                
                {/* Visualizer card for command log */}
                {m.commandProcessing && (
                  <div className="border border-cyan-500/15 bg-black/40 rounded-2xl overflow-hidden font-mono text-[11px] shadow-lg mb-2">
                    <div className="bg-[#1a1c23]/60 px-3 py-2 flex items-center justify-between border-b border-slate-800/60 leading-none">
                      <div className="flex items-center gap-1.5 text-cyan-400 font-semibold uppercase tracking-wider text-[9px]">
                        <Terminal className="w-3.5 h-3.5 animate-pulse" />
                        Command Pipeline Log
                      </div>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded leading-none ${
                        m.commandProcessing.status === "COMPLETE" ? 'bg-green-500/10 text-green-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {m.commandProcessing.status}
                      </span>
                    </div>
                    
                    <div className="p-3 text-slate-400 space-y-1.5 select-all selection:bg-cyan-500 selection:text-slate-950 leading-relaxed">
                      <div>
                        <span className="text-slate-600 block text-[9.5px] font-bold">COMMAND RECEIVED</span>
                        <span className="text-slate-200">▸ {m.commandProcessing.command}</span>
                      </div>
                      <div>
                        <span className="text-slate-600 block text-[9.5px] font-bold">ACTION</span>
                        <span className="text-slate-300">▸ {m.commandProcessing.action}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Conversational bubble */}
                <div className="flex items-end gap-2">
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                    isUser 
                      ? 'bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/25 text-cyan-100 rounded-tr-none' 
                      : 'bg-[#1a1c23]/80 border border-slate-800 text-slate-200 rounded-tl-none'
                  }`}>
                    {/* Clean standard formatting for custom processed layout */}
                    <p className="whitespace-pre-wrap selection:bg-cyan-500 selection:text-slate-950">
                      {/* Render custom output neatly skipping the command processing strings if we loaded them as separate metadata UI elements */}
                      {m.text.includes("[DAVIS COMMAND PROCESSING]") 
                        ? m.text.substring(m.text.indexOf("Status:") + m.text.substring(m.text.indexOf("Status:")).indexOf("\n")).trim() 
                        : m.text
                      }
                    </p>

                    {/* Fallback Warning Flag */}
                    {m.isFallback && (
                      <div className="mt-3 p-2 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10.5px] rounded-lg font-mono flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        API connection Offline. Using local fallback rules.
                      </div>
                    )}

                    {/* Web Search grounding results rendering */}
                    {m.searchSources && m.searchSources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-col gap-1.5">
                        <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1 uppercase tracking-wider font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> Verify Grounding Search:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {m.searchSources.map((source, index) => (
                            <a 
                              key={index}
                              href={source.uri} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="bg-black/50 border border-slate-800 text-[10.5px] text-cyan-400 font-medium px-2 py-1 rounded-lg hover:border-cyan-500/30 transition-all flex items-center gap-1"
                            >
                              {source.title.length > 25 ? `${source.title.slice(0, 25)}...` : source.title}
                              <ArrowRight className="w-2.5 h-2.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Manual Reading Speaker for Assistant */}
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => speakTextDirectly(m.text, m.id)}
                      className={`p-2 rounded-xl border transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center shrink-0 ${
                        isSpeakingMessageId === m.id 
                          ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-400 animate-pulse' 
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/20'
                      }`}
                      title={isSpeakingMessageId === m.id ? "Zima Sauti" : "Sikiliza Sauti (Speak Aloud)"}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className={`text-[9.5px] text-slate-500 font-mono ${isUser ? 'text-right' : 'text-left'}`}>
                  {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

            </div>
          );
        })}

        {/* AI typing node */}
        {loading && (
          <div className="flex gap-3 justify-start select-none">
            <div className="w-8 h-8 rounded-full bg-[#1a1c23] border border-slate-800 flex items-center justify-center shrink-0">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_#06b6d4]" />
            </div>
            <div className="bg-[#1a1c23]/80 border border-slate-800 p-4 rounded-2xl rounded-tl-none flex items-center gap-1">
              <div className="w-1.5 h-4 bg-cyan-400 animate-bounce" style={{ animationDelay: "0s" }} />
              <div className="w-1.5 h-4 bg-cyan-400 animate-bounce" style={{ animationDelay: "0.2s" }} />
              <div className="w-1.5 h-4 bg-cyan-400 animate-bounce" style={{ animationDelay: "0.4s" }} />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Voice Recording Drawer Visualizer */}
      {isDictating && (
        <div className="mx-6 my-2 p-4 bg-cyan-950/20 border border-cyan-500/20 rounded-2xl flex flex-col items-center justify-center gap-2 animate-pulse shadow-md">
          <span className="text-xs font-mono text-cyan-400 font-bold tracking-wider flex items-center gap-1.5 leading-none">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
            🟢 ONGEA SASA... UKIMALIZA ITAJITUMA YENYEWE!
          </span>
          <div className="flex items-center gap-1 h-8 mt-1">
            <span className="w-1 h-4 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0.1s" }} />
            <span className="w-1 h-6 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0.2s" }} />
            <span className="w-1 h-3 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0s" }} />
            <span className="w-1 h-7 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0.3s" }} />
            <span className="w-1 h-5 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0.15s" }} />
            <span className="w-1 h-2 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0.05s" }} />
            <span className="w-1 h-6 bg-cyan-400 rounded animate-bounce" style={{ animationDelay: "0.25s" }} />
          </div>
          <p className="text-[9px] text-slate-500 font-mono">Tanzania-Swahili Dictation Active</p>
        </div>
      )}

      {/* Voice Error Notification */}
      {voiceError && (
        <div className="mx-6 my-2 p-3.5 bg-red-950/30 border border-red-500/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-100 shadow-md">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-left space-y-1">
              <span className="font-sans font-bold text-red-350 block">Itilafu ya Microphone / Sandbox</span>
              <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{voiceError}</p>
              {voiceError.includes("sandbox") && (
                <p className="text-[11.5px] text-cyan-400 font-medium">
                  💡 Fungua App kwenye Tab Mpya kutumia microphone yako rasmi bila masharti ya IFrame!
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
            {voiceError.includes("sandbox") && (
              <a 
                href={window.location.href} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-[10px] font-mono bg-cyan-500 text-slate-950 px-2.5 py-1.5 rounded-xl font-bold hover:bg-cyan-400 transition-all flex items-center gap-1 shrink-0 shadow-lg shadow-cyan-500/10"
              >
                FUNGUA TAB MPYA <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button 
              type="button" 
              onClick={() => setVoiceError(null)} 
              className="text-[10px] font-mono hover:text-white px-2.5 py-1.5 rounded-xl bg-black/40 border border-slate-800 transition-all cursor-pointer shrink-0"
            >
              FUNGA
            </button>
          </div>
        </div>
      )}

      {/* Input controls form */}
      <div className="px-6 py-4 bg-black/35 border-t border-slate-800/80">
        <form onSubmit={handleSubmit} className="flex gap-2">
          
          {/* Micro Trigger simulation sound */}
          <button 
            type="button"
            onClick={toggleDictationSimulation}
            className={`px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
              isDictating 
                ? 'bg-red-950/30 border-red-500/50 text-red-400 animate-pulse' 
                : 'bg-[#050608]/90 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
            title={isDictating ? "Vocal Channel Open..." : "Simulate Speech Command Trigger"}
          >
            {isDictating ? <Mic className="w-4.5 h-4.5 text-cyan-400" /> : <MicOff className="w-4.5 h-4.5" />}
          </button>
 
          {/* Text entry field */}
          <input 
            type="text" 
            placeholder={isDictating ? "Ongea sasa, nakusikiliza..." : "Andika ujumbe au bonyeza mic..."}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading || isDictating}
            className="flex-1 bg-[#050608]/90 text-sm px-4 py-2.5 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 disabled:opacity-50"
          />

          <button 
            type="submit"
            disabled={loading || !inputText.trim() || isDictating}
            className="bg-cyan-500 text-slate-950 p-2.5 rounded-xl hover:bg-cyan-400 font-bold transition-all disabled:opacity-40 cursor-pointer flex items-center justify-center shadow-lg shadow-cyan-500/10"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </form>

        {/* Dynamic status line helper */}
        <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono mt-2 select-none">
          <span>{isDictating ? "🟢 SPEECH CHANNEL: RECORDING" : "⚪ STANDBY MODE — READY"}</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            SECURE LINK ACTIVE
          </span>
        </div>
      </div>

    </div>
  );
}
