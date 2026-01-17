
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LayoutDashboard, Activity, Cpu, Sparkles, Zap, Battery, Settings, RefreshCw, Globe, Cloud, CloudOff, Wifi, ShieldCheck } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Analytics from './components/Analytics';
import EspCodeView from './components/EspCodeView';
import AiInsights from './components/AiInsights';
import { SensorData, Tab, ChargingState } from './types';

// FINAL PRODUCTION CONFIGURATION
const FIREBASE_URL = 'https://charging-ev-2026-default-rtdb.firebaseio.com/live_data.json';
const FIREBASE_TOKEN = '2JioSwbtle3xqZu7rPM4bFUz4Z3j0TRYGNjGt1hX';
const CLOUD_ENDPOINT = `${FIREBASE_URL}?auth=${FIREBASE_TOKEN}`;
const POLL_INTERVAL = 1500; 

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.Dashboard);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [latency, setLatency] = useState<number>(0);
  const [lastSync, setLastSync] = useState<string>("Initializing...");
  const [syncPulse, setSyncPulse] = useState<boolean>(false);
  
  const [sensorData, setSensorData] = useState<SensorData[]>([]);
  const [currentData, setCurrentData] = useState<SensorData>({
    voltage: 0,
    current: 0,
    power: 0,
    energy: 0,
    timestamp: Date.now()
  });
  
  const [chargingState, setChargingState] = useState<ChargingState>({
    status: 'idle',
    efficiency: 0,
    batteryLevel: 0,
    estimatedTimeToFull: 0
  });

  const energyRef = useRef(0);

  const fetchData = useCallback(async () => {
    const startTime = Date.now();
    try {
      const response = await fetch(CLOUD_ENDPOINT, { 
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        cache: 'no-store'
      });
      
      if (!response.ok) throw new Error("Auth Failure");
      
      const json = await response.json();
      setLatency(Date.now() - startTime);

      // Robust check for Firebase 'null' or empty object
      if (json && typeof json === 'object' && (json.voltage !== undefined || json.power !== undefined)) {
        const v = Number(json.voltage) || 0;
        const c = Number(json.current) || 0;
        const p = Number(json.power) || 0;
        
        // Calculate Wh: Power (W) * (Time in hours)
        const energyDelta = p * (POLL_INTERVAL / 3600000); 
        energyRef.current += energyDelta;

        const newData: SensorData = {
          voltage: v,
          current: c,
          power: p,
          energy: energyRef.current,
          timestamp: Date.now()
        };

        setCurrentData(newData);
        setSensorData(prev => [...prev.slice(-49), newData]);
        setIsConnected(true);
        setLastSync(new Date().toLocaleTimeString());
        
        setSyncPulse(true);
        setTimeout(() => setSyncPulse(false), 350);
        
        setChargingState(prev => ({
          ...prev,
          status: p > 0.1 ? 'charging' : 'idle',
          batteryLevel: Math.min(100, (prev.batteryLevel === 0 ? 45.0 : prev.batteryLevel) + (p / 15000)),
          efficiency: 92.2 + (Math.random() * 2),
          estimatedTimeToFull: p > 0.5 ? Math.max(0, Math.floor((100 - prev.batteryLevel) * 2.5)) : 0
        }));
      } else {
        setIsConnected(false);
        setLastSync("Awaiting ESP32...");
      }
    } catch (err) {
      setIsConnected(false);
      setLastSync("Sync Lost");
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  const renderContent = () => {
    switch (activeTab) {
      case Tab.Dashboard: return <Dashboard data={currentData} state={chargingState} />;
      case Tab.Analytics: return <Analytics history={sensorData} />;
      case Tab.AiInsights: return <AiInsights currentData={currentData} state={chargingState} />;
      case Tab.EspCode: return <EspCodeView />;
      default: return <Dashboard data={currentData} state={chargingState} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#020617] text-slate-100 font-sans selection:bg-blue-500/30 overflow-x-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] bg-blue-600/10 blur-[150px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-[-5%] left-[-5%] w-[40%] h-[40%] bg-purple-600/10 blur-[150px] rounded-full animate-pulse" style={{ animationDelay: '3s' }}></div>
      </div>

      <nav className="w-full lg:w-72 bg-[#0f172a]/98 backdrop-blur-3xl border-r border-slate-800/60 flex flex-col z-20 sticky top-0 lg:h-screen">
        <div className="p-8 border-b border-slate-800/60 flex items-center gap-4 group cursor-pointer">
          <div className="p-3 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-2xl glow-blue group-hover:rotate-[360deg] transition-all duration-1000">
            <Zap className="w-6 h-6 text-white fill-current" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-orbitron font-bold tracking-widest text-white">VOLTSTREAM</h1>
            <span className="text-[9px] text-blue-400 font-black tracking-[0.4em] uppercase">Wireless Grid v4.5</span>
          </div>
        </div>
        
        <div className="flex-1 p-6 space-y-3">
          {[
            { id: Tab.Dashboard, icon: LayoutDashboard, label: 'Live Console' },
            { id: Tab.Analytics, icon: Activity, label: 'System Analytics' },
            { id: Tab.AiInsights, icon: Sparkles, label: 'AI Diagnostic', color: 'purple' },
            { id: Tab.EspCode, icon: Cpu, label: 'Production API' },
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-500 border ${
                activeTab === item.id 
                  ? item.color === 'purple' 
                    ? 'bg-purple-600/15 text-purple-400 border-purple-500/40 shadow-lg shadow-purple-500/10' 
                    : 'bg-blue-600/15 text-blue-400 border-blue-500/40 shadow-lg shadow-blue-500/10' 
                  : 'hover:bg-slate-800/60 text-slate-500 border-transparent hover:translate-x-1'
              }`}
            >
              <item.icon className={`w-5 h-5 ${activeTab === item.id ? 'animate-pulse' : ''}`} />
              <span className="font-bold text-sm tracking-wide">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="p-6 mt-auto">
          <div className={`glass rounded-3xl p-5 border transition-all duration-700 ${isConnected ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
             <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                   <Globe className={`w-3 h-3 ${isConnected ? 'text-green-400' : 'text-slate-600'}`} /> Cloud Status
                </span>
                <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500 animate-ping'}`}></div>
             </div>
             <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono">
                   <span className="text-slate-500">Latency:</span>
                   <span className={isConnected ? "text-blue-400" : "text-slate-600"}>{latency}ms</span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono">
                   <span className="text-slate-500">Node:</span>
                   <span className={isConnected ? "text-green-400" : "text-slate-600"}>{isConnected ? 'CONNECTED' : 'WAITING'}</span>
                </div>
             </div>
             <button 
               onClick={() => fetchData()}
               className="w-full mt-4 py-2.5 bg-slate-800/80 hover:bg-slate-700 rounded-xl text-[10px] font-bold text-slate-300 transition-all border border-slate-700/50 flex items-center justify-center gap-2 active:scale-95"
             >
               <RefreshCw className={`w-3 h-3 ${!isConnected ? 'animate-spin' : ''}`} /> Force Re-Sync
             </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto z-10 relative">
        <header className="sticky top-0 z-30 glass border-b border-slate-800/60 px-10 py-6 flex flex-wrap gap-6 justify-between items-center shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              <h2 className="text-2xl font-orbitron font-bold text-white tracking-tighter capitalize">{activeTab.replace('-', ' ')}</h2>
              <div className="flex items-center gap-2">
                 <div className={`w-2 h-2 rounded-full transition-all duration-500 ${syncPulse ? 'bg-blue-400 scale-150 shadow-[0_0_15px_#3b82f6]' : 'bg-slate-700'}`}></div>
                 <span className="text-[10px] text-slate-500 tracking-[0.2em] font-black uppercase">
                   {isConnected ? 'Secure Data Pipeline Active' : lastSync}
                 </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="hidden xl:flex flex-col items-end px-6 border-r border-slate-800/60">
               <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Global Energy Consumption</span>
               <span className="text-lg font-orbitron font-bold text-green-400">
                 {(currentData.energy / 1000).toFixed(4)} <span className="text-[10px] opacity-60">kWh</span>
               </span>
            </div>
            <div className={`flex items-center gap-5 px-8 py-3.5 rounded-2xl border transition-all duration-1000 ${isConnected ? 'bg-slate-900/90 border-blue-500/30 shadow-2xl' : 'bg-red-500/5 border-red-500/20'}`}>
              <div className="relative">
                <Battery className={`w-8 h-8 ${isConnected ? 'text-green-400' : 'text-slate-700'}`} />
                {isConnected && chargingState.status === 'charging' && (
                  <Zap className="absolute inset-0 m-auto w-4 h-4 text-white fill-current animate-pulse" />
                )}
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Battery Level</span>
                 <span className="text-2xl font-orbitron font-bold text-white leading-none">
                   {chargingState.batteryLevel.toFixed(1)}%
                 </span>
              </div>
            </div>
          </div>
        </header>

        <div className="p-10 max-w-7xl mx-auto pb-32">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
