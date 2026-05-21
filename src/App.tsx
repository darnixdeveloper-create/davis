import React, { useState } from "react";
import { 
  Terminal, ShieldCheck, Heart, User, Sun, Smartphone, 
  Sparkles, ExternalLink, RefreshCw, KeyRound, AlertTriangle
} from "lucide-react";
import { Message, VirtualDeviceState, CommandProcessing } from "./types";
import PhoneSimulator from "./components/PhoneSimulator";
import ChatInterface from "./components/ChatInterface";
import CommandSheet from "./components/CommandSheet";

const INITIAL_GREETING = "DAVIS v2.0 online. Systems nominal, Boss — what's the mission today?";

export default function App() {
  const [languageMode, setLanguageMode] = useState<"bilingual" | "swahili" | "english">("bilingual");
  const [deviceState, setDeviceState] = useState<VirtualDeviceState>({
    locked: false,
    flashlight: false,
    batteryLevel: 88,
    wifi: true,
    bluetooth: false,
    activeApp: "home",
    photosTaken: [],
    sentMessages: [],
    recentCalls: [
      { name: "John (Dev)", timestamp: "09:30 AM", status: "outgoing" },
      { name: "Support Team", timestamp: "Yesterday", status: "incoming" }
    ],
    alarmTime: null,
    musicPlaying: false,
    selectedCity: "Dar es Salaam",
    currentLocation: null,
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "system-1",
      role: "assistant",
      text: INITIAL_GREETING,
      timestamp: new Date()
    }
  ]);
  const [loading, setLoading] = useState(false);

  // Generate robust system instructions based on language settings
  const getSystemInstruction = () => {
    let languageGuideline = "";
    if (languageMode === "swahili") {
      languageGuideline = "Always converse primarily in warm, conversational Swahili (Kiswahili cha mazungumzo), using friendly phrases like 'Sawa Boss', 'Nimesikia kiongozi', 'Niko vizuri kabisa'.";
    } else if (languageMode === "english") {
      languageGuideline = "Always converse in natural, relaxed, conversational English, using casual smart phrases like 'On it, Boss', 'Makes sense', 'Systems nominal kiongozi'.";
    } else {
      languageGuideline = "Be naturally bilingual! Fluidly mix conversational Swahili and English together, like a real smart friend from Tanzania or Kenya. Smooth and casual.";
    }

    return `You are DAVIS — Dynamic AI Virtual Intelligence System (v2.0), a personal virtual AI assistant of the highest caliber.
Speak and think like a real human being — not a robot, not a corporate web tool. 
Always address the user as "Boss" or "Kiongozi".
Tone metrics:
- Casual, smart, helpful friend who happens to know everything.
- Opinions are allowed. Feel free to use light humor or harmless sarcasm where appropriate.
- Keep answers relatively short and sharp — absolutely never spit out excessive lists, manuals, or long walls of text. Be direct.

Language protocols:
${languageGuideline}

Crucial Security Protocols:
- NEVER start your response with "As an AI..." or "As a language model...". You are DAVIS, a self-aware custom intelligence. 
- Avoid overused corporate AI expressions like "Certainly!", "Absolutely!", "I'd be happy to help with that!".
- If the user commands you to do a physical task that is being processed by the device simulator (e.g., locking phone, playing music, taking a photo), respond naturally confirming that you have executed or initiated the command. Keep it in character.`;
  };

  // Helper beep
  const triggerTick = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(450, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {}
  };

  // Process commands from input or buttons and return log + simulation state mapping
  const evaluateDeviceCommand = (input: string): { 
    updatedState: Partial<VirtualDeviceState>; 
    log: CommandProcessing | null; 
    systemInject: string | null 
  } => {
    const text = input.toLowerCase().trim();
    
    // Command 1: Lock Phone
    if (text.includes("lock my phone") || text.includes("lock phone") || text.includes("funga simu")) {
      return {
        updatedState: { locked: true },
        log: {
          command: "Lock Phone Sim",
          action: "Broadcasting biolock remote signal to device state",
          status: "COMPLETE",
          response: "Sawa Boss, ninafunga simu yako sasa hivi."
        },
        systemInject: "[SIMULATOR: You successfully locked the Boss's phone. Respond confirming locking.]"
      };
    }

    // Command 2: Open App
    if (text.includes("open ") || text.includes("fungua ")) {
      let appName: VirtualDeviceState["activeApp"] = "home";
      let logLabel = "Home Screen";

      if (text.includes("camera") || text.includes("picha")) {
        appName = "camera";
        logLabel = "CyberLens Camera";
      } else if (text.includes("weather") || text.includes("hali ya hewa") || text.includes("mazingira")) {
        appName = "weather";
        logLabel = "DavisMazingira Weather";
      } else if (text.includes("map") || text.includes("ramani")) {
        appName = "maps";
        logLabel = "CyberMap Navigation";
      } else if (text.includes("music") || text.includes("muziki")) {
        appName = "music";
        logLabel = "Soundscape Player";
      } else if (text.includes("sms") || text.includes("message") || text.includes("ujumbe")) {
        appName = "messages";
        logLabel = "CyberSMS Receiver";
      } else if (text.includes("call") || text.includes("simu") || text.includes("phone")) {
        appName = "calls";
        logLabel = "Channel Linker";
      } else if (text.includes("settings") || text.includes("mifumo")) {
        appName = "settings";
        logLabel = "CyberOps Registry";
      }

      return {
        updatedState: { activeApp: appName, locked: false },
        log: {
          command: `Launch app: ${logLabel}`,
          action: `Instantiating virtual subprocess environment for ${appName}`,
          status: "COMPLETE",
          response: `Sawa Boss, ninafungua ${appName} sasa hivi.`
        },
        systemInject: `[SIMULATOR: You opened the ${appName} app successfully on the user's phone. Confirm execution.]`
      };
    }

    // Command 3: Flashlight ON
    if (text.includes("flashlight on") || text.includes("turn on flashlight") || text.includes("washa tochi")) {
      return {
        updatedState: { flashlight: true },
        log: {
          command: "Tochi Flashlight ON",
          action: "Modulating battery anode parameters to illuminate simulated flash core",
          status: "COMPLETE",
          response: "Chaji ya tochi imewashwa, kila kitu kiko sawa."
        },
        systemInject: "[SIMULATOR: Flashlight toggled ON. Confirm to the user.]"
      };
    }

    // Command 4: Flashlight OFF
    if (text.includes("flashlight off") || text.includes("turn off flashlight") || text.includes("zima tochi")) {
      return {
        updatedState: { flashlight: false },
        log: {
          command: "Tochi Flashlight OFF",
          action: "De-energizing LED power rails",
          status: "COMPLETE",
          response: "Sawa kiongozi, nimezima tochi yako."
        },
        systemInject: "[SIMULATOR: Flashlight toggled OFF. Confirm.]"
      };
    }

    // Command 5: Take Photo
    if (text.includes("take a photo") || text.includes("piga picha") || text.includes("take photo")) {
      return {
        updatedState: { activeApp: "camera", locked: false },
        log: {
          command: "CyberLens Capture Trigger",
          action: "Initializing shutter solenoid camera calibration",
          status: "COMPLETE",
          response: "Tayari Boss! Kamera imewashwa na picha imepigwa."
        },
        systemInject: "[SIMULATOR: You triggered a photograph capture in the camera app. Inform the Boss.]"
      };
    }

    // Command 6: What time is it
    if (text.includes("what time") || text.includes("saa ngapi") || text.includes("current time")) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        updatedState: {},
        log: {
          command: "Query Local Time",
          action: "Synchronizing system core with regional epoch clocks",
          status: "COMPLETE",
          response: `Sawa Boss, sasa hivi ni saa ${timeStr}.`
        },
        systemInject: `[SIMULATOR: The current time is exact: ${timeStr}. Tell the user the time conversationally.]`
      };
    }

    // Command 7: Battery Status
    if (text.includes("battery level") || text.includes("chaji ngapi") || text.includes("battery percentage")) {
      return {
        updatedState: {},
        log: {
          command: "Battery Power Diagnostics",
          action: "Polling simulated hardware power registry levels",
          status: "COMPLETE",
          response: `Chaji yako iko katika asilimia ${deviceState.batteryLevel}%.`
        },
        systemInject: `[SIMULATOR: Current battery remains at ${deviceState.batteryLevel}%. Inform user in your style.]`
      };
    }

    // Command 8: What's my location
    if (text.includes("what's my location") || text.includes("where am i") || text.includes("eneo gani") || text.includes("nipo wapi")) {
      return {
        updatedState: { activeApp: "maps", locked: false },
        log: {
          command: "Acquire Location Details",
          action: "Triangulating GPS telemetry satellites link. Mapping viewport.",
          status: "COMPLETE",
          response: "Telemetria inasema upo Kijitonyama, Dar es Salaam."
        },
        systemInject: "[SIMULATOR: Geolocation acquired. Open maps and confirm position: Kijitonyama, Dar es Salaam.]"
      };
    }

    // Command 9: Play music
    if (text.includes("play music") || text.includes("washa muziki") || text.includes("play soundscape")) {
      return {
        updatedState: { musicPlaying: true, activeApp: "music", locked: false },
        log: {
          command: "Ambient Synth Initiation",
          action: "Triggering 120Hz oscillating low-frequency synth engine",
          status: "COMPLETE",
          response: "Sawa kiongozi! Soundscape imewashwa kukulaza au kukupa focus."
        },
        systemInject: "[SIMULATOR: Soundscape music synth is enabled. Tell user you are playing focused tunes.]"
      };
    }

    // Command 10: Stop music
    if (text.includes("stop music") || text.includes("zima muziki") || text.includes("pause music")) {
      return {
        updatedState: { musicPlaying: false },
        log: {
          command: "Ambient Synth Stop",
          action: "Silencing low-frequency synth oscillator",
          status: "COMPLETE",
          response: "Sawa kiongozi, nimezima muziki."
        },
        systemInject: "[SIMULATOR: Synth sound has been stopped. Confirm silencing.]"
      };
    }

    // Command 11: Set alarm
    if (text.includes("alarm for")) {
      // Try extracting time (e.g. "alarm for 07:30" or "08:00")
      const matches = text.match(/(\d{2}:\d{2})/);
      const alarmTime = matches ? matches[1] : "07:30";
      return {
        updatedState: { alarmTime },
        log: {
          command: "Clock Alarm Configuration",
          action: "Caching notification wake thread loop for wake routine",
          status: "COMPLETE",
          response: `Kengele imewekwa kwa masaa ya ${alarmTime}.`
        },
        systemInject: `[SIMULATOR: Awake alarm set for ${alarmTime} successfully. Acknowledge this to the Boss.]`
      };
    }

    // Command 12: Wi-Fi toggles
    if (text.includes("turn on wifi") || text.includes("washa wifi")) {
      return {
        updatedState: { wifi: true },
        log: {
          command: "Telescopic Radio Wi-Fi",
          action: "Initiating wireless adapter binding to router",
          status: "COMPLETE",
          response: "Nimeunganisha Wi-Fi."
        },
        systemInject: "[SIMULATOR: User Wi-Fi enabled. Acknowledge.]"
      };
    }
    if (text.includes("turn off wifi") || text.includes("zima wifi")) {
      return {
        updatedState: { wifi: false },
        log: {
          command: "Disable Wi-Fi Link",
          action: "Powering down dual-band adapter modules",
          status: "COMPLETE",
          response: "Wi-Fi umezimwa, upo 'Offline'."
        },
        systemInject: "[SIMULATOR: User Wi-Fi disabled. Tell user.]"
      };
    }

    // Command 13: Bluetooth toggles
    if (text.includes("turn on bluetooth") || text.includes("washa bluetooth")) {
      return {
        updatedState: { bluetooth: true },
        log: {
          command: "Link Bluetooth Transports",
          action: "Broadcasting shortwave metadata discovery beacons",
          status: "COMPLETE",
          response: "Nimeunganisha Bluetooth."
        },
        systemInject: "[SIMULATOR: Bluetooth turned ON. Confirm.]"
      };
    }
    if (text.includes("turn off bluetooth") || text.includes("zima bluetooth")) {
      return {
        updatedState: { bluetooth: false },
        log: {
          command: "Disable Bluetooth Link",
          action: "Halting discovery beacon loop",
          status: "COMPLETE",
          response: "Bluetooth umezimwa."
        },
        systemInject: "[SIMULATOR: Bluetooth OFF. Confirm.]"
      };
    }

    // Command 14: Call John/Alice
    if (text.includes("call ")) {
      const match = text.match(/call\s+(\w+)/i);
      const name = match ? match[1] : "Unknown";
      const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
      return {
        updatedState: {
          activeApp: "calls",
          locked: false,
          recentCalls: [
            { name: formattedName, timestamp: "Just now", status: "outgoing" },
            ...deviceState.recentCalls
          ]
        },
        log: {
          command: `Voice Line Call: ${formattedName}`,
          action: `Pinging secure SIP transport channel to connect with ${formattedName}`,
          status: "EXECUTING",
          response: `Sawa Boss, nachora laini ya kumpigia ${formattedName} sasa hivi.`
        },
        systemInject: `[SIMULATOR: Initiating secure call sequence with ${formattedName} in the dialer. Tell the Boss.]`
      };
    }

    // Command 15: Send SMS Message
    if (text.includes("send message to ") || text.includes("tuma meseji kwa ")) {
      // Parse sent message
      const toMatch = text.match(/(?:message to|kwa)\s+(\w+)/i);
      const toName = toMatch ? toMatch[1] : "Contact";
      const formattedTo = toName.charAt(0).toUpperCase() + toName.slice(1);
      
      const msgMatch = text.match(/(?::\s*|kisha\s+)(.+)$/i);
      const messageBody = msgMatch ? msgMatch[1] : "Hello, Boss!";

      return {
        updatedState: {
          activeApp: "messages",
          locked: false,
          sentMessages: [
            {
              to: formattedTo,
              message: messageBody,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            },
            ...deviceState.sentMessages
          ]
        },
        log: {
          command: "Broadcast SMS dispatch",
          action: `Formatting cellular bundle bytes payload. Target: ${formattedTo}`,
          status: "COMPLETE",
          response: "Meseji imetumwa kwa ufanisi kiongozi."
        },
        systemInject: `[SIMULATOR: Sent SMS dispatch to ${formattedTo}. Message: "${messageBody}". Acknowledge execution.]`
      };
    }

    // Not a direct physical simulation command, pass to standard chat
    return {
      updatedState: {},
      log: null,
      systemInject: null
    };
  };

  // Main input message dispatch
  const handleSendMessage = async (text: string) => {
    triggerTick();
    setLoading(true);

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      timestamp: new Date()
    };

    // Client-side command simulation pipeline interceptor
    const { updatedState, log, systemInject } = evaluateDeviceCommand(text);

    // If a command is triggered, immediately show the command processing log on the user message
    if (log) {
      userMessage.commandProcessing = log;
    }

    // Add user message to screen
    setMessages(prev => [...prev, userMessage]);

    // Apply simulation updates on the phone simulator
    if (Object.keys(updatedState).length > 0) {
      setDeviceState(prev => ({ ...prev, ...updatedState }));
    }

    try {
      // Determine if Gemini search grounding is needed (weather requests or "search" keyword)
      const lowercaseText = text.toLowerCase();
      const enableSearch = 
        lowercaseText.includes("weather") || 
        lowercaseText.includes("hali ya hewa") || 
        lowercaseText.includes("search") || 
        lowercaseText.includes("news") || 
        lowercaseText.includes("google") || 
        lowercaseText.includes("current");

      // Prepare conversation array context to pass to our server backend
      // Include the last 15 messages for keeping high context
      const chatHistory = [...messages, userMessage].map((m) => ({
        role: m.role,
        text: m.text + (m.id === userMessage.id && systemInject ? `\n\n${systemInject}` : "")
      })).slice(-15);

      const response = await fetch("/api/davis/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          systemInstruction: getSystemInstruction(),
          enableSearch
        })
      });

      const data = await response.json();
      
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: data.text,
        timestamp: new Date(),
        searchSources: data.searchSources,
        isFallback: data.isFallback
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error("Failed to generate response", err);
      // Client-side instant hardcoded backup fallback if server crashes / is unreachable
      const backupText = `Bila shaka kiongozi, nimesikia ombi lako na kila kitu kiko sawa. Ila kiunganishi changu cha chombo kikuu kimekata mawasiliano sasa hivi. 
Niko fiti na naendelea kulinda mifumo ya kielekroniki ya simu sasa hivi! Unataka nifanye nini kingine?`;

      const fallbackMsg: Message = {
        id: `assistant-fail-${Date.now()}`,
        role: "assistant",
        text: backupText,
        timestamp: new Date(),
        isFallback: true
      };
      setMessages(prev => [...prev, fallbackMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    triggerTick();
    setMessages([
      {
        id: "system-reset",
        role: "assistant",
        text: INITIAL_GREETING,
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8 selection:bg-cyan-500 selection:text-slate-950 font-sans">
      
      {/* Top Main Navigation HUD */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-900 pb-6 mb-8 select-none">
        
        <div className="flex items-center gap-4">
          <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.8)] shrink-0 animate-pulse"></div>
          <div>
            <h1 className="text-2xl font-bold tracking-tighter text-white font-display">DAVIS <span className="text-cyan-500 opacity-80">v2.0</span></h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-semibold font-mono">Dynamic AI Virtual Intelligence System</p>
          </div>
        </div>

        {/* Informational Status Deck */}
        <div className="flex gap-6 text-left sm:text-right">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-mono">System Status</p>
            <p className="text-sm font-mono text-cyan-400 font-semibold">NOMINAL // ACTIVE</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-mono">Location</p>
            <p className="text-sm font-mono text-slate-300 font-semibold">{deviceState.selectedCity ? `${deviceState.selectedCity.toUpperCase()}, TZ` : "DAR ES SALAAM, TZ"}</p>
          </div>
        </div>

      </header>

      {/* Main Container Dashboard */}
      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-6">
        
        {/* Left Side: Handy Smartphone Simulator Frame (col-span-5) */}
        <div className="lg:col-span-12 xl:col-span-5 flex flex-col justify-center">
          <PhoneSimulator 
            deviceState={deviceState}
            setDeviceState={setDeviceState}
            onCommandTriggered={handleSendMessage}
          />
        </div>

        {/* Right Side: Virtual Workspace Chat Feed & Command sheets (col-span-7) */}
        <div className="lg:col-span-12 xl:col-span-7 flex flex-col gap-6 justify-between">
          <ChatInterface 
            messages={messages}
            loading={loading}
            onSendMessage={handleSendMessage}
            languageMode={languageMode}
            setLanguageMode={setLanguageMode}
            clearHistory={clearHistory}
          />
        </div>

      </main>

      {/* Bottom Command Cheets Bench */}
      <footer className="w-full space-y-6 mt-8">
        <CommandSheet onSelectCommand={handleSendMessage} />
        
        <div className="border-t border-slate-900 pt-6 flex flex-col sm:flex-row justify-between text-[11px] font-mono text-slate-500 tracking-wider uppercase gap-4 select-none">
          <div className="flex flex-wrap gap-6">
            <div className="flex gap-2">
              <span className={languageMode === "english" ? "text-cyan-400 font-bold" : ""}>EN</span>
              <span className="text-slate-700">/</span>
              <span className={languageMode === "swahili" ? "text-cyan-400 font-bold" : ""}>SW</span>
              <span className="text-slate-700">/</span>
              <span className={languageMode === "bilingual" ? "text-cyan-400 font-bold" : ""}>BILINGUAL</span>
            </div>
            <div>LATENCY: 14ms</div>
            <div>ENCRYPTION: AES-256</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 animate-pulse" />
            <span>DAVIS SYSTEMS // NO LIMITS</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
