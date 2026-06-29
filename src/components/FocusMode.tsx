import React, { useState, useEffect } from "react";
import { Play, Pause, X, Check, RefreshCw } from "lucide-react";
import { Task } from "../types";
import { motion, AnimatePresence } from "motion/react";

type FocusModeProps = {
  task: Task;
  onClose: () => void;
  onComplete: (task: Task, completed: boolean) => void;
};

export default function FocusMode({ task, onClose, onComplete }: FocusModeProps) {
  // 25 minutes pomodoro
  const POMODORO_TIME = 25 * 60;
  
  const [timeLeft, setTimeLeft] = useState(POMODORO_TIME);
  const [isActive, setIsActive] = useState(true);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      setIsFinished(true);
      // Play sound or notification here if desired
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const toggleTimer = () => setIsActive(!isActive);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const progress = ((POMODORO_TIME - timeLeft) / POMODORO_TIME) * 100;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0a0a0a] text-slate-200">
      <div className="absolute top-6 right-6">
        <button onClick={onClose} className="p-3 bg-slate-900 border border-slate-800 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="max-w-md w-full p-8 text-center flex flex-col items-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }} 
          className="mb-8"
        >
          <div className="inline-block px-4 py-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-medium rounded-full text-sm uppercase tracking-wider mb-6">
            Focus Mode
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">{task.title}</h2>
          <p className="text-slate-500">Distractions paused. Deep work in progress.</p>
        </motion.div>

        {!isFinished ? (
          <>
            <div className="relative w-64 h-64 flex items-center justify-center mb-10">
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-800" />
                <circle 
                  cx="128" 
                  cy="128" 
                  r="120" 
                  stroke="currentColor" 
                  strokeWidth="8" 
                  fill="transparent" 
                  strokeDasharray="753.98"
                  strokeDashoffset={753.98 - (753.98 * progress) / 100}
                  className="text-indigo-500 transition-all duration-1000 ease-linear" 
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-6xl font-bold text-white tracking-tight tabular-nums">
                {formatTime(timeLeft)}
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={toggleTimer} 
                className="w-16 h-16 flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-lg shadow-indigo-600/20 transition-transform active:scale-95"
              >
                {isActive ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
              </button>
              <button 
                onClick={() => setIsFinished(true)} 
                className="w-16 h-16 flex items-center justify-center bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-full transition-transform active:scale-95"
                title="Finish early"
              >
                <Check className="w-7 h-7" />
              </button>
            </div>
          </>
        ) : (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 w-full shadow-2xl">
            <h3 className="text-2xl font-bold text-white mb-6">Session Complete</h3>
            <p className="text-slate-400 mb-8">Did you complete this task?</p>
            <div className="flex flex-col gap-4">
              <button 
                onClick={() => onComplete(task, true)}
                className="flex items-center justify-center gap-2 py-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 rounded-xl font-semibold transition-colors"
              >
                <Check className="w-5 h-5" /> Yes, task completed
              </button>
              <button 
                onClick={() => onComplete(task, false)}
                className="flex items-center justify-center gap-2 py-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 rounded-xl font-semibold transition-colors"
              >
                <RefreshCw className="w-5 h-5" /> No, reschedule remaining work
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
