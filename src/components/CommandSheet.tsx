import React from "react";
import { 
  Lock, Camera, Sun, MapPin, Music, Send, PhoneCall, Bell, RefreshCw, Smartphone, Compass
} from "lucide-react";

interface CommandSheetProps {
  onSelectCommand: (cmd: string) => void;
}

export default function CommandSheet({ onSelectCommand }: CommandSheetProps) {
  const categories = [
    {
      title: "Core System Toggles",
      icon: <Smartphone className="w-4 h-4 text-cyan-400" />,
      items: [
        { label: "Lock Phone Sim", cmd: "Hey Davis, lock my phone", icon: <Lock className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Check System Time", cmd: "Hey Davis, what time is it?", icon: <Compass className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Check Battery Status", cmd: "Hey Davis, battery level?", icon: <Smartphone className="w-3.5 h-3.5 text-slate-400" /> },
      ]
    },
    {
      title: "Navigation & Location",
      icon: <MapPin className="w-4 h-4 text-cyan-400" />,
      items: [
        { label: "Read Current Location", cmd: "Hey Davis, what's my location?", icon: <Compass className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Lookup Nairobi Weather", cmd: "What is the weather like in Nairobi today?", icon: <Sun className="w-3.5 h-3.5 text-cyan-400" /> },
        { label: "Lookup Mombasa Weather", cmd: "Nionyeshe hali ya hewa ya Mombasa sasa hivi kiongozi.", icon: <Sun className="w-3.5 h-3.5 text-cyan-400" /> },
      ]
    },
    {
      title: "Media & Physical Simulation",
      icon: <Music className="w-4 h-4 text-cyan-400" />,
      items: [
        { label: "Play Ambient Synth", cmd: "Hey Davis, play music", icon: <Music className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Activate Shutter Laser", cmd: "Hey Davis, take a photo", icon: <Camera className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Link Bluetooth Device", cmd: "Hey Davis, turn on bluetooth", icon: <RefreshCw className="w-3.5 h-3.5 text-slate-400" /> },
      ]
    },
    {
      title: "Communication & Scheduling",
      icon: <Send className="w-4 h-4 text-cyan-400" />,
      items: [
        { label: "Set Sunrise Alarm", cmd: "Hey Davis, set alarm for 07:30", icon: <Bell className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Send Dispatch SMS", cmd: "Hey Davis, send message to Mom: On my way home, Boss.", icon: <Send className="w-3.5 h-3.5 text-slate-400" /> },
        { label: "Call Security Officer", cmd: "Hey Davis, call John", icon: <PhoneCall className="w-3.5 h-3.5 text-slate-400" /> },
      ]
    }
  ];

  return (
    <div className="bg-[#0d1016] border border-slate-800 rounded-3xl p-6 font-sans text-left space-y-5">
      <div>
        <h3 className="font-display font-bold text-slate-200 tracking-wide text-sm flex items-center gap-1.5 border-b border-slate-800/85 pb-2">
          <Smartphone className="w-4.5 h-4.5 text-cyan-400" /> Command Test Pipeline
        </h3>
        <p className="text-[11px] text-slate-400 mt-1 font-mono">
          Tap any preloaded command below to pass it directly to DAVIS and watch the device react instantly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat, idx) => (
          <div key={idx} className="bg-black/30 border border-slate-800/80 rounded-2xl p-4 space-y-2.5">
            <h4 className="text-[10.5px] font-semibold text-slate-300 flex items-center gap-1.5 font-mono">
              {cat.icon}
              {cat.title}
            </h4>
            
            <div className="flex flex-col gap-1.5">
              {cat.items.map((item, itemIdx) => (
                <button
                  key={itemIdx}
                  onClick={() => onSelectCommand(item.cmd)}
                  className="w-full text-left p-2.5 bg-[#050608]/80 hover:bg-[#050608] hover:border-slate-700 text-[11px] font-medium border border-slate-800/80 rounded-xl transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex items-center gap-2">
                    {item.icon}
                    <span className="text-slate-200 group-hover:text-cyan-400 transition-colors">{item.label}</span>
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono select-none group-hover:text-cyan-400">TAP & RUN</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      
      <div className="border border-slate-800/60 p-3 rounded-xl bg-black/40 text-[10.5px] font-mono text-slate-400 flex items-start gap-2 leading-relaxed">
        <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 mt-1 shadow-[0_0_8px_#06b6d4]" />
        <span>You can write standard statements combining Swahili and English. For example, <code className="text-cyan-400">"Niko vizuri sana"</code>, <code className="text-cyan-400">"What is the system state?"</code>, or <code className="text-cyan-400">"Turn on my wifi and let me listen to music"</code>.</span>
      </div>
    </div>
  );
}
