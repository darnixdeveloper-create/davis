import React, { useEffect, useRef, useState } from "react";
import { 
  Lock, Unlock, Wifi, WifiOff, Bluetooth, Battery, Camera, Sun, CloudRain, 
  MapPin, Music, Send, PhoneCall, Volume2, VolumeX, Eye, Bell, RefreshCw, 
  Smartphone, Trash, ZoomIn, Compass
} from "lucide-react";
import { VirtualDeviceState } from "../types";

interface PhoneSimulatorProps {
  deviceState: VirtualDeviceState;
  setDeviceState: React.Dispatch<React.SetStateAction<VirtualDeviceState>>;
  onCommandTriggered: (cmdText: string) => void;
}

export default function PhoneSimulator({ deviceState, setDeviceState, onCommandTriggered }: PhoneSimulatorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [activeTab, setActiveTab] = useState<"weather" | "music" | "messages">("weather");
  const [weatherData, setWeatherData] = useState<any>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [customMsg, setCustomMsg] = useState("");
  const [playbackAudio, setPlaybackAudio] = useState<AudioContext | null>(null);
  const [synthOsc, setSynthOsc] = useState<OscillatorNode | null>(null);

  // Load weather when selected city changes
  useEffect(() => {
    async function fetchWeather() {
      setWeatherLoading(true);
      try {
        const res = await fetch(`/api/davis/weather?city=${encodeURIComponent(deviceState.selectedCity)}`);
        const data = await res.json();
        setWeatherData(data);
      } catch (err) {
        console.error("Failed to fetch weather", err);
      } finally {
        setWeatherLoading(false);
      }
    }
    fetchWeather();
  }, [deviceState.selectedCity]);

  // Handle Camera App permission and capture stream
  useEffect(() => {
    if (deviceState.activeApp === "camera" && !deviceState.locked) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false })
        .then((mediaStream) => {
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        })
        .catch((err) => {
          console.warn("Camera permission was denied or unavailable", err);
        });
    } else {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [deviceState.activeApp, deviceState.locked]);

  // Handle Music synthesis for playMusic command
  useEffect(() => {
    if (deviceState.musicPlaying && !deviceState.locked) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = "sine";
        // Warm low ambient frequency
        osc.frequency.setValueAtTime(120, ctx.currentTime);
        
        // Dynamic volume modulation to create a slow gentle thrumming heartbeat
        gainNode.gain.setValueAtTime(0.05, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 1.5);
        gainNode.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 3.0);
        
        // Connect nodes
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start();

        setPlaybackAudio(ctx);
        setSynthOsc(osc);
      } catch (e) {
        console.error("Web Audio fail", e);
      }
    } else {
      cleanupMusic();
    }
    return () => cleanupMusic();
  }, [deviceState.musicPlaying, deviceState.locked]);

  const cleanupMusic = () => {
    if (synthOsc) {
      try {
        synthOsc.stop();
      } catch (e) {}
      setSynthOsc(null);
    }
    if (playbackAudio) {
      try {
        playbackAudio.close();
      } catch (e) {}
      setPlaybackAudio(null);
    }
  };

  // Generate Synthesized Notification click or snap sound
  const playBeep = (freq = 800, duration = 0.1) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  };

  // Take photo mock
  const handleTakeSnapshot = () => {
    playBeep(1200, 0.2);
    // Draw snapshot canvas or simulate a gorgeous photo taken
    const canvas = document.createElement("canvas");
    if (videoRef.current && stream) {
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 640, 480);
        // Apply cyberpunk styled filter
        ctx.fillStyle = "rgba(20, 184, 166, 0.15)";
        ctx.fillRect(0, 0, 640, 480);
        ctx.strokeStyle = "rgba(20, 184, 166, 0.8)";
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, 620, 460);
        
        const dataUrl = canvas.toDataURL("image/png");
        setDeviceState(prev => ({
          ...prev,
          photosTaken: [dataUrl, ...prev.photosTaken]
        }));
      }
    } else {
      // Offline mock photograph
      setDeviceState(prev => ({
        ...prev,
        photosTaken: ["/api/mock/photo", ...prev.photosTaken]
      }));
    }
  };

  // Switch App
  const openApp = (app: VirtualDeviceState["activeApp"]) => {
    playBeep(600, 0.05);
    setDeviceState(prev => ({ ...prev, activeApp: app }));
  };

  // Quick settings toggles
  const toggleWifi = () => {
    playBeep(700, 0.05);
    setDeviceState(prev => ({ ...prev, wifi: !prev.wifi }));
  };

  const toggleBluetooth = () => {
    playBeep(700, 0.05);
    setDeviceState(prev => ({ ...prev, bluetooth: !prev.bluetooth }));
  };

  const toggleLocked = () => {
    playBeep(deviceState.locked ? 900 : 400, 0.15);
    setDeviceState(prev => ({ ...prev, locked: !prev.locked }));
  };

  const clearPhotos = () => {
    playBeep(300, 0.1);
    setDeviceState(prev => ({ ...prev, photosTaken: [] }));
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient || !customMsg) return;
    playBeep(1000, 0.08);
    setDeviceState(prev => ({
      ...prev,
      sentMessages: [
        {
          to: recipient,
          message: customMsg,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...prev.sentMessages
      ]
    }));
    // Trigger virtual DAVIS SMS response
    onCommandTriggered(`Hey Davis, send message to ${recipient}: ${customMsg}`);
    setCustomMsg("");
  };

  return (
    <div className="flex flex-col items-center justify-center py-6 px-4">
      {/* Phone Silhouette Container */}
      <div className="relative w-[340px] h-[670px] bg-[#0d1016] border-4 border-[#1a1c23] rounded-[50px] shadow-2xl overflow-hidden flex flex-col group transition-all duration-300 ring-4 ring-slate-900/40">
        
        {/* Dynamic Island Ear Speaker */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-40 h-6 bg-[#050608] rounded-full z-50 flex items-center justify-center text-[9px] text-slate-500 font-mono tracking-wider overflow-hidden border border-slate-800/40">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 mr-1.5 animate-pulse shadow-[0_0_6px_#06b6d4]" />
          <span>DAVIS INTEGRATION OS</span>
        </div>

        {/* Home Screen Backdrop */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#050608] via-[#0d1016] to-[#050608] z-0" />

        {/* Top Status Bar */}
        <div className="relative h-11 w-full flex items-center justify-between px-6 text-[11px] text-slate-400 font-medium z-40 pt-1 select-none">
          <span className="font-mono text-[10px]">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <div className="flex items-center gap-2">
            {deviceState.wifi ? <Wifi className="w-3.5 h-3.5 text-cyan-400" /> : <WifiOff className="w-3.5 h-3.5 text-slate-600" />}
            {deviceState.bluetooth ? <Bluetooth className="w-3.5 h-3.5 text-cyan-400" /> : <Bluetooth className="w-3.5 h-3.5 text-slate-600" />}
            <div className="flex items-center gap-0.5">
              <span className="text-[9px] font-mono select-none">{deviceState.batteryLevel}%</span>
              <Battery className={`w-3.5 h-3.5 ${deviceState.batteryLevel < 20 ? 'text-red-500 animate-pulse' : 'text-cyan-400'}`} />
            </div>
          </div>
        </div>

        {/* Main Phone Display Screen */}
        <div className="flex-1 w-full overflow-hidden relative z-10 flex flex-col px-4 pb-4">
          
          {/* LOCK SCREEN OVERLAY */}
          {deviceState.locked ? (
            <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-40 flex flex-col items-center justify-between py-12 px-6 text-center">
              <div className="space-y-3">
                <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto shadow-inner text-teal-400">
                  <Lock className="w-6 h-6 animate-pulse" />
                </div>
                <h3 className="font-display text-lg font-semibold tracking-wide text-slate-200">Device Locked</h3>
                <p className="text-xs text-slate-400">Commands to unlock: <br /><code className="text-teal-400 font-normal">"Hey Davis, open home"</code></p>
              </div>

              {/* Glowing Clock */}
              <div className="my-auto">
                <p className="text-4xl font-display font-bold tracking-tight text-white mb-1">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </p>
                <p className="text-xs text-slate-400 font-mono">
                  {new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
                </p>
              </div>

              {/* Slide to Unlock */}
              <button 
                onClick={toggleLocked}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold tracking-widest text-teal-400 hover:text-teal-300 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg"
              >
                <Unlock className="w-3.5 h-3.5" />
                TAP TO BYPASS
              </button>
            </div>
          ) : null}

          {/* FLASHLIGHT COVER OVERLAY */}
          {deviceState.flashlight && !deviceState.locked ? (
            <div className="absolute -top-10 -right-10 w-44 h-44 bg-teal-400/20 rounded-full blur-3xl mix-blend-screen pointer-events-none z-30" />
          ) : null}

          {/* DYNAMIC NOTIFICATIONS BANNER */}
          {deviceState.alarmTime && (
            <div className="absolute top-2 left-0 right-0 mx-4 z-40 bg-teal-950/90 border border-teal-500/30 rounded-2xl p-3 flex items-center gap-3 shadow-xl backdrop-blur-md animate-bounce">
              <div className="w-8 h-8 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center">
                <Bell className="w-4 h-4 animate-ring" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-xs font-semibold text-teal-200">Alarm Set</p>
                <p className="text-[10px] text-teal-400 font-mono">Triggers at: {deviceState.alarmTime}</p>
              </div>
              <button 
                onClick={() => setDeviceState(prev => ({ ...prev, alarmTime: null }))}
                className="text-[9px] px-2 py-1 bg-teal-900 text-teal-300 rounded hover:bg-teal-800"
              >
                Cancel
              </button>
            </div>
          )}

          {/* INNER APP VIEWS */}

          {/* 1. HOME SCREEN VIEW */}
          {deviceState.activeApp === "home" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              {/* Wallpaper Greeting */}
              <div className="pt-4 text-center">
                <h1 className="text-xs font-mono text-teal-500 tracking-widest uppercase mb-1">Mifumo Nominal</h1>
                <h2 className="text-2xl font-display font-medium tracking-tight text-white">DAVIS Interface</h2>
                <p className="text-[11px] text-slate-400 mt-1 max-w-[220px] mx-auto">
                  Click on an icon to simulate physical control or say a voice/text command.
                </p>
              </div>

              {/* Mini App Bento Grid */}
              <div className="grid grid-cols-3 gap-3 my-6">
                <button 
                  onClick={() => openApp("camera")} 
                  className="flex flex-col items-center p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-teal-500/30 rounded-2xl transition-all aspect-square justify-center gap-1.5 text-slate-300 hover:text-teal-400 cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-[10px] font-medium">Camera</span>
                </button>

                <button 
                  onClick={() => openApp("weather")} 
                  className="flex flex-col items-center p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-teal-500/30 rounded-2xl transition-all aspect-square justify-center gap-1.5 text-slate-300 hover:text-teal-400 cursor-pointer"
                >
                  <Sun className="w-5 h-5 text-amber-500" />
                  <span className="text-[10px] font-medium">Weather</span>
                </button>

                <button 
                  onClick={() => openApp("maps")} 
                  className="flex flex-col items-center p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-teal-500/30 rounded-2xl transition-all aspect-square justify-center gap-1.5 text-slate-300 hover:text-teal-400 cursor-pointer"
                >
                  <MapPin className="w-5 h-5 text-red-400" />
                  <span className="text-[10px] font-medium">Maps</span>
                </button>

                <button 
                  onClick={() => openApp("music")} 
                  className="flex flex-col items-center p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-teal-500/30 rounded-2xl transition-all aspect-square justify-center gap-1.5 text-slate-300 hover:text-teal-400 cursor-pointer"
                >
                  <Music className="w-5 h-5 text-purple-400" />
                  <span className="text-[10px] font-medium">Music</span>
                </button>

                <button 
                  onClick={() => openApp("messages")} 
                  className="flex flex-col items-center p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-teal-500/30 rounded-2xl transition-all aspect-square justify-center gap-1.5 text-slate-300 hover:text-teal-400 cursor-pointer"
                >
                  <Send className="w-5 h-5 text-teal-400" />
                  <span className="text-[10px] font-medium">SMS</span>
                </button>

                <button 
                  onClick={() => openApp("calls")} 
                  className="flex flex-col items-center p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-teal-500/30 rounded-2xl transition-all aspect-square justify-center gap-1.5 text-slate-300 hover:text-teal-400 cursor-pointer"
                >
                  <PhoneCall className="w-5 h-5 text-emerald-500" />
                  <span className="text-[10px] font-medium">Calls</span>
                </button>
              </div>

              {/* Bottom Utility Deck */}
              <div className="bg-slate-950/75 border border-slate-800 rounded-3xl p-3 flex items-center justify-around gap-2 shadow-inner">
                {/* Geolocation Button */}
                <button 
                  onClick={() => {
                    playBeep();
                    onCommandTriggered("Hey Davis, what's my location?");
                  }}
                  title="Ask Location" 
                  className="p-2.5 bg-slate-900 text-teal-400 rounded-xl hover:bg-teal-950 hover:text-teal-300 transition-all cursor-pointer"
                >
                  <Compass className="w-4.5 h-4.5" />
                </button>

                {/* Lock Device Click */}
                <button 
                  onClick={toggleLocked} 
                  title="Lock Sim" 
                  className="p-2.5 bg-slate-900 text-red-400 rounded-xl hover:bg-red-950/20 hover:text-red-300 transition-all cursor-pointer"
                >
                  <Lock className="w-4.5 h-4.5" />
                </button>

                {/* Flashlight Click */}
                <button 
                  onClick={() => setDeviceState(prev => ({ ...prev, flashlight: !prev.flashlight }))} 
                  title="Toggle Flashlight" 
                  className={`p-2.5 rounded-xl transition-all cursor-pointer ${
                    deviceState.flashlight ? 'bg-amber-500 text-slate-950 hover:bg-amber-400' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <Sun className="w-4.5 h-4.5" />
                </button>
                
                {/* Settings App */}
                <button 
                  onClick={() => openApp("settings")} 
                  title="Settings" 
                  className="p-2.5 bg-slate-900 text-blue-400 rounded-xl hover:bg-blue-950 hover:text-blue-300 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-4.5 h-4.5" />
                </button>
              </div>

            </div>
          ) : null}

          {/* 2. CAMERA APP */}
          {deviceState.activeApp === "camera" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              {/* App Bar */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-teal-400 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" /> CyberLens
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              {/* Viewfinder Canvas */}
              <div className="flex-1 my-3 bg-black rounded-2xl relative overflow-hidden border border-slate-800 flex items-center justify-center">
                {stream ? (
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="text-center p-4">
                    <Smartphone className="w-8 h-8 text-slate-600 mx-auto mb-2 animate-bounce" />
                    <p className="text-[11px] text-slate-400 font-mono">Camera permission not active or iframe blocks device access.</p>
                    <button 
                      onClick={() => {
                        onCommandTriggered("Hey Davis, take a photo");
                      }}
                      className="mt-3 text-[10px] px-3 py-1.5 bg-teal-900 hover:bg-teal-800 text-teal-300 rounded-lg cursor-pointer"
                    >
                      Trigger Capture Command
                    </button>
                  </div>
                )}
                
                {/* Overlay guides */}
                <div className="absolute inset-4 border border-teal-500/20 pointer-events-none rounded-lg" />
                <div className="absolute top-4 left-4 w-3 h-3 border-t-2 border-l-2 border-teal-400 pointer-events-none" />
                <div className="absolute top-4 right-4 w-3 h-3 border-t-2 border-r-2 border-teal-400 pointer-events-none" />
                <div className="absolute bottom-4 left-4 w-3 h-3 border-b-2 border-l-2 border-teal-400 pointer-events-none" />
                <div className="absolute bottom-4 right-4 w-3 h-3 border-b-2 border-r-2 border-teal-400 pointer-events-none" />
              </div>

              {/* Shutter controls */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-center gap-6">
                  <div className="w-10 h-10 rounded-full border border-slate-800 flex items-center justify-center text-slate-400">
                    <ZoomIn className="w-4 h-4" />
                  </div>
                  <button 
                    onClick={handleTakeSnapshot}
                    className="w-16 h-16 rounded-full border-4 border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center shadow-lg transform active:scale-95 transition-all cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-full border border-slate-900 bg-teal-500" />
                  </button>
                  <button 
                    onClick={clearPhotos}
                    title="Clear Snaps"
                    className="w-10 h-10 rounded-full border border-slate-800 flex items-center justify-center text-red-400 hover:bg-red-950/10 cursor-pointer"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>

                {/* Photos Taken Gallery Strip */}
                {deviceState.photosTaken.length > 0 ? (
                  <div className="flex gap-2 overflow-x-auto py-1">
                    {deviceState.photosTaken.map((url, idx) => (
                      <div key={idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-teal-500/40 shrink-0">
                        {url.startsWith("data:") ? (
                          <img src={url} alt="Snap" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-teal-950 text-teal-400 flex items-center justify-center text-[8px] font-mono font-bold leading-tight uppercase p-1 text-center">
                            MOCK PIC
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-500 text-center font-mono">No photos captured today.</p>
                )}
              </div>

            </div>
          ) : null}

          {/* 3. WEATHER MODULE APP */}
          {deviceState.activeApp === "weather" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-amber-500 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: "12s" }} /> DavisMazingira
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              {/* City selector */}
              <div className="flex gap-1.5 overflow-x-auto py-2">
                {["Dar es Salaam", "Nairobi", "Mombasa", "London", "New York", "Tokyo"].map((city) => (
                  <button 
                    key={city}
                    onClick={() => setDeviceState(prev => ({ ...prev, selectedCity: city }))}
                    className={`text-[9px] px-2.5 py-1 rounded-full border cursor-pointer shrink-0 transition-all ${
                      deviceState.selectedCity === city
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-semibold'
                        : 'bg-slate-900 border-slate-805 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>

              {/* Active Weather Status */}
              <div className="flex-1 my-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden select-none">
                
                {weatherLoading ? (
                  <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center">
                    <div className="w-6 h-6 rounded-full border-2 border-amber-500/30 border-t-amber-500 animate-spin" />
                  </div>
                ) : null}

                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-display font-semibold text-slate-100">{deviceState.selectedCity}</h2>
                    <p className="text-[10px] text-slate-400 font-mono">Live Grounding Environment</p>
                  </div>
                  {weatherData?.rainChance > 50 ? (
                    <CloudRain className="w-10 h-10 text-teal-400 animate-bounce" />
                  ) : (
                    <Sun className="w-10 h-10 text-amber-500" />
                  )}
                </div>

                <div className="text-center py-4">
                  <p className="text-5xl font-display font-light text-white flex justify-center items-start">
                    {weatherData?.temp || 26}<span className="text-sm pt-1 text-amber-500">°C</span>
                  </p>
                  <p className="text-xs text-slate-300 font-medium mt-1">{weatherData?.condition || "Sunny Intervals"}</p>
                </div>

                {/* Sub statistics grid */}
                <div className="grid grid-cols-2 gap-2 bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 text-left font-mono text-[9px]">
                  <div>
                    <span className="text-slate-500 block">RAIN CHANCE</span>
                    <span className="text-slate-300 font-medium">{weatherData?.rainChance || 10}%</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">WIND SPEED</span>
                    <span className="text-slate-300 font-medium">{weatherData?.wind || "12 km/h"}</span>
                  </div>
                </div>
              </div>

              {/* Quick Prompt integration */}
              <p className="text-[8.5px] text-slate-500 text-center font-mono">
                Ask DAVIS: <code className="text-amber-500">"What's the weather in Seattle?"</code>/ <code className="text-amber-500">"Nairobi"</code>
              </p>

            </div>
          ) : null}

          {/* 4. MAPS APP */}
          {deviceState.activeApp === "maps" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-red-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> CyberMap Grid
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              {/* Simulation Grid Layout Map */}
              <div className="flex-1 my-3 bg-slate-950 rounded-2xl border border-slate-805 p-3 flex flex-col justify-between relative overflow-hidden font-mono">
                {/* Visual grid lines for map background */}
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
                  backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
                  backgroundSize: "20px 20px"
                }} />

                {/* Simulated Path Line */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                  <path d="M 50,150 Q 150,50 220,130 T 280,220" fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray="5,5" />
                </svg>

                <div className="z-10 bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl text-left">
                  <p className="text-[10px] text-slate-400">CURRENT POSITION</p>
                  <p className="text-xs font-semibold text-teal-400 mt-0.5 flex items-center gap-1">
                    <Compass className="w-3 h-3 text-red-400 animate-spin" style={{ animationDuration: "50s" }} />
                    {deviceState.currentLocation ? deviceState.currentLocation.address : "Kijitonyama, Dar es Salaam"}
                  </p>
                </div>

                {/* Radar scanner visual */}
                <div className="my-auto relative w-28 h-28 mx-auto self-center rounded-full border border-teal-500/20 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-teal-500/10 animate-pulse" />
                  <div className="w-2.5 h-2.5 bg-red-400 rounded-full animate-ping" />
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                  
                  {/* Rotating Sweeper */}
                  <div className="absolute inset-0 rounded-full origin-center animate-spin" style={{
                    boxShadow: "inset 3px 0px 8px rgba(20, 184, 166, 0.3)",
                    animationDuration: "4s"
                  }} />
                </div>

                <div className="z-10 bg-slate-900/95 border border-slate-800 p-2 rounded-xl text-left text-[9px] text-slate-300">
                  <div className="flex justify-between border-b border-slate-800/60 pb-1 mb-1">
                    <span className="text-slate-500">COORDINATES</span>
                    <span className="text-slate-400">
                      {deviceState.currentLocation 
                        ? `${deviceState.currentLocation.lat.toFixed(4)}°, ${deviceState.currentLocation.lng.toFixed(4)}°`
                        : "-6.7783°, 39.2274°"
                      }
                    </span>
                  </div>
                  <p className="text-[8px] text-slate-500">Mila zote sawa. Satellites in synchronization mode.</p>
                </div>
              </div>

              <button 
                onClick={() => {
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      playBeep(900);
                      setDeviceState(prev => ({
                        ...prev,
                        currentLocation: {
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                          address: "Acquired Coordinate Location"
                        }
                      }));
                    },
                    (err) => console.log(err)
                  );
                }}
                className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-[10px] text-slate-300 font-mono transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3 text-teal-400" /> Reload Browser Geolocation
              </button>

            </div>
          ) : null}

          {/* 5. MUSIC SYSTEM APP */}
          {deviceState.activeApp === "music" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-purple-400 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5" /> Synthesized Waves
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              <div className="flex-1 my-3 bg-slate-950 rounded-2xl border border-slate-850 p-4 flex flex-col justify-around text-center">
                
                {/* Vinyl Album art mock */}
                <div className="relative w-32 h-32 mx-auto rounded-full border-4 border-slate-800 bg-slate-900 flex items-center justify-center shadow-xl group">
                  <div className={`absolute inset-0 rounded-full border border-teal-500/20 ${deviceState.musicPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: "10s" }} />
                  <div className="w-12 h-12 rounded-full bg-slate-950 flex items-center justify-center border-2 border-slate-800 text-[9px] text-teal-400 font-mono">
                    DAVIS
                  </div>
                  
                  {/* Floating particles if playing */}
                  {deviceState.musicPlaying && (
                    <div className="absolute inset-0 animate-ping rounded-full border-2 border-purple-500/10" style={{ animationDuration: "2s" }} />
                  )}
                </div>

                <div className="space-y-1 select-none">
                  <h4 className="text-xs font-mono text-teal-400 font-semibold tracking-wider uppercase">AMBIENT SOUNDSCAPE</h4>
                  <p className="text-[10px] text-slate-400">120Hz Resonance Wave</p>
                </div>

                {/* Soundwaves visualizer */}
                <div className="h-10 flex items-center justify-center gap-1">
                  {[1.2, 0.8, 1.5, 0.4, 1.3, 0.7, 1.1, 0.5, 1.4, 0.9].map((val, idx) => (
                    <div 
                      key={idx}
                      className="w-1 bg-gradient-to-t from-purple-500 to-teal-400 rounded-full transition-all"
                      style={{ 
                        height: deviceState.musicPlaying ? "100%" : "15%",
                        animationPlayState: deviceState.musicPlaying ? "running" : "paused",
                        animationDelay: `${idx * 0.1}s`,
                        animationDuration: `${val}s`
                      }} 
                    />
                  ))}
                </div>

                {/* Audio Playing notice */}
                <div className="border border-slate-800 p-2 rounded-xl text-[9px] font-mono text-slate-400">
                  {deviceState.musicPlaying ? (
                    <span className="text-teal-400 flex items-center justify-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 animate-bounce" /> Sawa Boss, playing synth stream...
                    </span>
                  ) : (
                    <span className="text-slate-500 flex items-center justify-center gap-1.5">
                      <VolumeX className="w-3.5 h-3.5" /> Synthesizer Idle.
                    </span>
                  )}
                </div>
              </div>

              <button 
                onClick={() => setDeviceState(prev => ({ ...prev, musicPlaying: !prev.musicPlaying }))}
                className="w-full py-2 bg-slate-900 border border-slate-800 hover:border-purple-500/30 text-purple-400 hover:text-purple-300 rounded-xl text-[10px] font-semibold tracking-wider font-mono transition-all cursor-pointer"
              >
                {deviceState.musicPlaying ? "STOP SYNTHESIZED STREAM" : "PLAY SYNTHESIZED TONE"}
              </button>

            </div>
          ) : null}

          {/* 6. SMS/MESSAGES APP */}
          {deviceState.activeApp === "messages" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-teal-400 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" /> CyberSMS Hub
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              {/* Messages Roll */}
              <div className="flex-1 my-2 overflow-y-auto space-y-2 pr-1 text-left">
                {deviceState.sentMessages.length > 0 ? (
                  deviceState.sentMessages.map((msg, idx) => (
                    <div key={idx} className="bg-slate-900/80 border border-slate-805 p-2 rounded-xl text-[11px] space-y-1">
                      <div className="flex justify-between text-[9px] font-mono">
                        <span className="text-teal-400 text-left font-semibold">To: {msg.to}</span>
                        <span className="text-slate-500">{msg.timestamp}</span>
                      </div>
                      <p className="text-slate-200">{msg.message}</p>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-60 px-4">
                    <Send className="w-8 h-8 text-slate-600 mb-2 animate-bounce" />
                    <p className="text-[10px] text-slate-400 font-mono">No messages on dispatch roll.</p>
                  </div>
                )}
              </div>

              {/* Message Composer */}
              <form onSubmit={handleSendMessage} className="space-y-1.5 bg-slate-950 p-2 border border-slate-805 rounded-xl">
                <input 
                  type="text" 
                  placeholder="Recipient Name (e.g., Mom)" 
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full bg-slate-900 text-[10px] px-2 py-1.5 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-600 outline-none focus:border-teal-500/40" 
                />
                <div className="flex gap-1">
                  <input 
                    type="text" 
                    placeholder="Type message..." 
                    value={customMsg}
                    onChange={(e) => setCustomMsg(e.target.value)}
                    className="flex-1 bg-slate-900 text-[10px] px-2 py-1.5 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-600 outline-none focus:border-teal-500/40" 
                  />
                  <button 
                    type="submit"
                    className="bg-teal-500 text-slate-950 p-1.5 rounded-lg hover:bg-teal-400 transition-all cursor-pointer flex items-center justify-center"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>

            </div>
          ) : null}

          {/* 7. CALLS APP */}
          {deviceState.activeApp === "calls" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-emerald-500 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5" /> Voice Channels
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              {/* Dialer list mock */}
              <div className="flex-1 my-3 overflow-y-auto space-y-2 text-left">
                {deviceState.recentCalls.map((call, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-900 border border-slate-805 rounded-xl hover:border-slate-800 group">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-805 flex items-center justify-center text-[10px] text-slate-300 uppercase font-bold">
                        {call.name.slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-200">{call.name}</p>
                        <p className="text-[8.5px] font-mono text-slate-500 uppercase">{call.status} Call</p>
                      </div>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">{call.timestamp}</span>
                  </div>
                ))}
              </div>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const nameInput = form.elements.namedItem("name") as HTMLInputElement;
                  if (!nameInput.value) return;
                  playBeep(440, 0.4);
                  setDeviceState(prev => ({
                    ...prev,
                    recentCalls: [
                      { name: nameInput.value, timestamp: "Just now", status: "outgoing" },
                      ...prev.recentCalls
                    ]
                  }));
                  onCommandTriggered(`Hey Davis, call ${nameInput.value}`);
                  nameInput.value = "";
                }}
                className="flex gap-1.5"
              >
                <input 
                  name="name"
                  type="text" 
                  placeholder="Contact Name..." 
                  className="flex-1 bg-slate-900 border border-slate-800 text-[10px] px-2.5 py-1.5 rounded-lg text-slate-200 placeholder-slate-600 outline-none" 
                />
                <button 
                  type="submit"
                  className="bg-emerald-500 text-slate-950 text-[10px] font-semibold px-3.5 py-1.5 rounded-lg hover:bg-emerald-400 cursor-pointer flex items-center gap-1"
                >
                  <PhoneCall className="w-3 h-3" /> Dial
                </button>
              </form>

            </div>
          ) : null}

          {/* 8. DEVICE SETTINGS & CONTROLS APP */}
          {deviceState.activeApp === "settings" ? (
            <div className="flex-1 flex flex-col justify-between">
              
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-mono font-medium text-indigo-400 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" /> CyberOps Control
                </span>
                <button 
                  onClick={() => openApp("home")}
                  className="text-[10px] px-2.5 py-1 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded-lg cursor-pointer"
                >
                  Return
                </button>
              </div>

              <div className="flex-1 my-3 space-y-3 overflow-y-auto pr-1 text-left text-xs">
                
                {/* Physical Controls Card */}
                <div className="bg-slate-900 border border-slate-805 rounded-xl p-3 space-y-2">
                  <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none mb-1">NETWORK TRANSCEIVERS</h4>
                  
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-300">Simulate Wi-Fi Connection</span>
                    <button 
                      onClick={toggleWifi}
                      className={`text-[10px] px-3 py-1 rounded-full font-mono cursor-pointer transition-all ${
                        deviceState.wifi ? 'bg-teal-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {deviceState.wifi ? "ON" : "OFF"}
                    </button>
                  </div>

                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-300">Simulate Bluetooth Link</span>
                    <button 
                      onClick={toggleBluetooth}
                      className={`text-[10px] px-3 py-1 rounded-full font-mono cursor-pointer transition-all ${
                        deviceState.bluetooth ? 'bg-teal-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {deviceState.bluetooth ? "ON" : "OFF"}
                    </button>
                  </div>
                </div>

                {/* Battery and Charge Simulator */}
                <div className="bg-slate-900 border border-slate-805 rounded-xl p-3 space-y-2">
                  <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none mb-1">BATTERY POWER BANK</h4>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Battery Level: {deviceState.batteryLevel}%</span>
                    <button 
                      onClick={() => {
                        playBeep(850);
                        setDeviceState(prev => ({ ...prev, batteryLevel: Math.min(100, prev.batteryLevel + 10) }));
                      }}
                      className="text-[10px] px-3.5 py-1.5 bg-slate-805 border border-slate-800 rounded-lg text-slate-300 hover:bg-slate-705 cursor-pointer font-mono"
                    >
                      Quick Charge
                    </button>
                  </div>
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div className="h-full bg-teal-400 transition-all duration-300" style={{ width: `${deviceState.batteryLevel}%` }} />
                  </div>
                </div>

                {/* Alarm clock panel */}
                <div className="bg-slate-900 border border-slate-805 rounded-xl p-3 space-y-1.5">
                  <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none mb-1">CLOCK SYSTEM</h4>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300">Active Alarm Clock</span>
                    <span className="text-teal-400 font-mono font-medium">{deviceState.alarmTime || "Not Active"}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {["07:30", "12:00", "18:00"].map((time) => (
                      <button 
                        key={time}
                        onClick={() => {
                          playBeep(1100);
                          setDeviceState(prev => ({ ...prev, alarmTime: time }));
                        }}
                        className="flex-1 text-[9px] py-1 border border-slate-800 bg-slate-950 hover:bg-slate-850 rounded hover:border-slate-700 text-slate-400 font-mono cursor-pointer"
                      >
                        Set {time}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="text-[9px] text-slate-500 font-mono text-center">
                Built on standalone client hardware container interface.
              </div>

            </div>
          ) : null}

        </div>

        {/* Physical Home Swipe bar button */}
        <div className="relative h-4 w-full flex justify-center items-center z-45 pb-2 select-none">
          <button 
            onClick={() => {
              if (deviceState.locked) {
                toggleLocked();
              } else {
                openApp("home");
              }
            }}
            className="w-28 h-1 bg-slate-300 hover:bg-white rounded-full transition-colors cursor-pointer"
            title="App Switcher Home"
          />
        </div>

      </div>

      {/* Under phone controls panel */}
      <div className="w-[340px] mt-3 flex justify-between gap-2 px-1">
        <button 
          onClick={toggleLocked}
          className="flex-1 py-1 px-2.5 bg-slate-900 border border-slate-800 hover:border-slate-705 rounded-xl text-[10.5px] font-mono tracking-wide text-center text-slate-400 hover:text-white transition-all cursor-pointer"
        >
          {deviceState.locked ? "🔑 Tap to Unlock Device" : "🔒 Tap to Lock Device"}
        </button>
      </div>
    </div>
  );
}
