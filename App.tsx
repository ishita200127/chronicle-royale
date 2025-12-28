
import React, { useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
// Fix: ERA_STYLES is exported from constants, but Era is only imported there.
import { ERA_STYLES } from './constants';
// Fix: Import Era from types.ts where it is defined and exported.
import { Era } from './types';
import { getEraNarration, getSurvivalHint } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'gameover'>('lobby');
  const [currentEra, setCurrentEra] = useState<Era>(Era.PREHISTORIC);
  const [narration, setNarration] = useState<string>("The timeline is stabilizing...");
  const [hint, setHint] = useState<string>("Stay within the rift.");
  const [kills, setKills] = useState(0);
  const [winnerMessage, setWinnerMessage] = useState("");

  const handleStartGame = () => {
    setGameState('playing');
    setKills(0);
    setCurrentEra(Era.PREHISTORIC);
  };

  const handleGameOver = (msg: string) => {
    setWinnerMessage(msg);
    setGameState('gameover');
  };

  const handleEraChange = useCallback(async (newEra: Era) => {
    setCurrentEra(newEra);
    const newNarration = await getEraNarration(newEra);
    setNarration(newNarration);
  }, []);

  const handleKill = (k: number) => {
    setKills(k);
  };

  useEffect(() => {
    if (gameState === 'playing') {
      const interval = setInterval(async () => {
        // Debounce: Reduce frequency to avoid 429 Resource Exhausted errors
        const h = await getSurvivalHint({ health: 100, kills, era: currentEra });
        setHint(h);
      }, 30000); // Increased interval to 30 seconds
      return () => clearInterval(interval);
    }
  }, [gameState, kills, currentEra]);

  if (gameState === 'lobby') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white relative overflow-hidden">
        
        <div className="max-w-2xl w-full text-center space-y-8 animate-fade-in z-10">
          <div className="relative inline-block">
            <h1 className="text-7xl font-black italic tracking-tighter uppercase text-transparent bg-clip-text bg-gradient-to-br from-cyan-400 to-purple-600 drop-shadow-2xl">
              Chronicle Royale
            </h1>
            <div className="absolute -bottom-2 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full blur-sm" />
          </div>

          <div className="text-[10px] text-white font-mono uppercase tracking-widest opacity-80 -mt-4">
            Made by AI
          </div>
          
          <p className="text-xl text-gray-400 max-w-lg mx-auto leading-relaxed">
            The ultimate battle for survival across time. Every 30 seconds, the world shifts. 
            From prehistoric clubs to future pulse rifles—adapt or be erased.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-8">
            {Object.entries(ERA_STYLES).map(([era, info]) => (
              <div key={era} className="p-4 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 transition-colors group">
                <div className="text-xs font-bold mb-2 opacity-40 group-hover:opacity-100 transition-opacity uppercase tracking-widest">{era}</div>
                <div className="w-full h-1 bg-white/20 rounded-full mb-2 overflow-hidden">
                  <div className="h-full w-1/4" style={{ backgroundColor: info.accent }} />
                </div>
                <div className="text-[10px] text-gray-500 leading-tight">{info.description}</div>
              </div>
            ))}
          </div>

          <button 
            onClick={handleStartGame}
            className="px-12 py-5 bg-white text-black font-black uppercase tracking-widest rounded-full hover:bg-cyan-400 hover:scale-105 transition-all shadow-[0_0_40px_rgba(255,255,255,0.2)]"
          >
            Enter The Rift
          </button>
          
          <div className="flex justify-center gap-8 text-xs text-gray-600 font-mono">
            <span>WASD / ARROWS TO MOVE</span>
            <span>SPACE TO SHOOT</span>
            <span>1-2 OR SCROLL TO SWITCH</span>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'gameover') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white text-center">
        <div className="space-y-8 animate-in fade-in zoom-in duration-500">
          <h2 className="text-5xl font-black uppercase">{winnerMessage}</h2>
          <div className="p-8 rounded-2xl bg-white/5 border border-white/10 inline-block">
            <div className="text-gray-400 uppercase text-xs tracking-[0.3em] mb-2">Final Temporal Score</div>
            <div className="text-6xl font-black text-cyan-400">{kills * 1250}</div>
            <div className="mt-4 text-sm text-gray-500">{kills} Eras Purged</div>
          </div>
          <br />
          <button 
            onClick={() => setGameState('lobby')}
            className="px-8 py-4 border-2 border-white/20 hover:border-white transition-all rounded-full uppercase tracking-widest font-bold text-sm"
          >
            Return to Timeline
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-black overflow-hidden select-none">
      {/* Header Stats */}
      <div className="flex items-center justify-between px-8 py-4 bg-gradient-to-b from-black to-transparent z-10">
        <div className="flex gap-12 items-center">
          <div>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Current Era</div>
            <div className="flex items-center gap-3">
              <div 
                className="w-3 h-3 rounded-full animate-pulse shadow-[0_0_10px]" 
                style={{ backgroundColor: ERA_STYLES[currentEra].accent, boxShadow: `0 0 10px ${ERA_STYLES[currentEra].accent}` }} 
              />
              <span className="font-black text-2xl italic uppercase tracking-tight">{currentEra}</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Kill Count</div>
            <span className="font-black text-2xl italic tracking-tighter">{kills}</span>
          </div>
        </div>

        <div className="max-w-md text-right">
          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1 italic">Oracle's Voice</div>
          <p className="text-xs italic text-cyan-200 opacity-80 leading-relaxed font-serif">&quot;{narration}&quot;</p>
        </div>
      </div>

      <div className="flex-1 relative">
        <GameCanvas 
          onGameOver={handleGameOver} 
          onEraChange={handleEraChange}
          onKill={handleKill}
        />
        
        {/* Dynamic Hint */}
        <div className="absolute top-24 left-1/2 -translate-x-1/2 w-full max-w-sm text-center">
          <div className="bg-black/40 backdrop-blur-md px-6 py-2 rounded-full border border-white/5 inline-block animate-bounce">
            <span className="text-[10px] text-gray-400 font-mono tracking-tight">{hint}</span>
          </div>
        </div>
      </div>

      {/* Style for transitions */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 1s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;
