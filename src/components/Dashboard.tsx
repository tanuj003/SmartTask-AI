import React, { useState, useEffect, useRef } from "react";
import { Task, Recommendations } from "../types";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { CheckCircle2, Clock, AlertCircle, Sparkles, AlertTriangle, CalendarX2, Target, TrendingUp, Zap, Calendar, Quote, Activity, AlertOctagon } from "lucide-react";
import { cn } from "../utils";
import { isBefore } from "date-fns";
import { motion } from "motion/react";

type DashboardProps = {
  tasks: Task[];
  email: string;
};

export default function Dashboard({ tasks, email }: DashboardProps) {
  const [recommendations, setRecommendations] = useState<Recommendations | null>(() => {
    try {
      const saved = localStorage.getItem(`smarttask_recommendations_${email}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error("Failed to load recommendations", e);
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const prevTasksRef = useRef<string>("");

  useEffect(() => {
    if (recommendations) {
      try {
        localStorage.setItem(`smarttask_recommendations_${email}`, JSON.stringify(recommendations));
      } catch (e) {
        console.error("Failed to save recommendations", e);
      }
    }
  }, [recommendations, email]);

  useEffect(() => {
    const tasksString = JSON.stringify(tasks);
    if (tasksString === prevTasksRef.current) return;

    if (tasks.length === 0) {
      setRecommendations(null);
      prevTasksRef.current = tasksString;
      return;
    }
    
    const isInitialMount = prevTasksRef.current === "";
    prevTasksRef.current = tasksString;

    if (isInitialMount && recommendations) {
      return;
    }

    fetchRecommendations();
  }, [tasks]);

  const fetchRecommendations = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/ai/recommendations", { 
        method: "POST",
        headers: { "X-User-Email": email }
      });
      const data = await res.json();
      if (res.ok && !data.error) {
        setRecommendations(data);
      } else {
        console.error("AI is temporarily busy or an error occurred.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const now = new Date();
  const next48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  
  const total = tasks.length;
  const done = tasks.filter(t => t.status === "done").length;
  const inProgress = tasks.filter(t => t.status === "in-progress").length;
  const todo = tasks.filter(t => t.status === "todo").length;
  
  const highPriority = tasks.filter(t => t.priority === "high" && t.status !== "done").length;
  const overdueCount = tasks.filter(t => t.dueDate && t.status !== "done" && isBefore(new Date(t.dueDate), now)).length;
  const upcomingDeadlinesCount = tasks.filter(t => t.dueDate && t.status !== "done" && isBefore(now, new Date(t.dueDate)) && isBefore(new Date(t.dueDate), next48Hours)).length;

  const data = [
    { name: "To Do", count: todo },
    { name: "In Progress", count: inProgress },
    { name: "Done", count: done },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="max-w-6xl mx-auto space-y-8"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Overview</h2>
          <p className="text-slate-400 mt-1">Your premium AI productivity summary</p>
        </div>
        {recommendations?.productivityScore !== undefined && (
          <div className="flex items-center gap-3 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 rounded-2xl">
            <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-indigo-300/70 font-semibold uppercase tracking-wider">Productivity Score</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-indigo-300">{recommendations.productivityScore}</span>
                <span className="text-sm font-medium text-indigo-400/50">/ 100</span>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Main Metric Cards */}
      <motion.div variants={containerVariants} className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        <motion.div variants={itemVariants} className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/60 flex flex-col gap-4 relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <CheckCircle2 className="w-24 h-24 text-emerald-500 translate-x-4 -translate-y-4" />
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl w-fit">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-400 font-medium mb-1">Tasks Completed</p>
            <p className="text-3xl font-bold text-white">{done} <span className="text-base font-normal text-slate-500">/ {total}</span></p>
          </div>
        </motion.div>
        
        <motion.div variants={itemVariants} className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/60 flex flex-col gap-4 relative overflow-hidden group hover:border-amber-500/30 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Calendar className="w-24 h-24 text-amber-500 translate-x-4 -translate-y-4" />
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl w-fit">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-400 font-medium mb-1">Upcoming Deadlines</p>
            <p className="text-3xl font-bold text-white">{upcomingDeadlinesCount}</p>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/60 flex flex-col gap-4 relative overflow-hidden group hover:border-rose-500/30 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <CalendarX2 className="w-24 h-24 text-rose-500 translate-x-4 -translate-y-4" />
          </div>
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl w-fit">
            <CalendarX2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-400 font-medium mb-1">Missed Tasks</p>
            <p className="text-3xl font-bold text-white">{overdueCount}</p>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/60 flex flex-col gap-4 relative overflow-hidden group hover:border-blue-500/30 transition-colors">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Clock className="w-24 h-24 text-blue-500 translate-x-4 -translate-y-4" />
          </div>
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-2xl w-fit">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-400 font-medium mb-1">Focus Hours</p>
            <p className="text-3xl font-bold text-white">{recommendations?.focusHours ?? 0}<span className="text-base font-normal text-slate-500 ml-1">hrs</span></p>
          </div>
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: AI Recommendations & Insights */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div variants={itemVariants} className="bg-slate-900/40 p-6 sm:p-8 rounded-3xl border border-indigo-500/20 flex flex-col shadow-[0_0_40px_-15px_rgba(99,102,241,0.15)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 opacity-50" />
            
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 rounded-xl">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                </div>
                AI Intelligence
              </h3>
              {isLoading && <Sparkles className="w-5 h-5 text-indigo-400 animate-spin" />}
            </div>
            
            {recommendations ? (
              <div className="space-y-6 flex-1">
                {recommendations.todaysFocus && (
                  <div className="p-5 bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border border-indigo-500/20 rounded-2xl">
                    <div className="flex items-center gap-2 text-xs text-indigo-300 font-semibold uppercase tracking-wider mb-2">
                      <Target className="w-4 h-4" /> Today's Focus
                    </div>
                    <div className="text-lg font-medium text-white">{recommendations.todaysFocus}</div>
                  </div>
                )}

                {recommendations.dailyMotivation && (
                  <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-start gap-3">
                    <Quote className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
                    <p className="text-slate-300 italic text-sm leading-relaxed">{recommendations.dailyMotivation}</p>
                  </div>
                )}

                {recommendations.overloadedScheduleWarning && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="p-5 bg-orange-500/10 border border-orange-500/20 rounded-2xl">
                    <div className="flex items-center gap-2 text-xs text-orange-400 mb-2 uppercase tracking-wider font-semibold">
                      <AlertOctagon className="w-4 h-4" />
                      Schedule Overload Detected
                    </div>
                    <p className="text-sm text-orange-300/90 leading-relaxed">{recommendations.overloadedScheduleWarning}</p>
                  </motion.div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                    <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider font-semibold">Priority Recommendation</div>
                    <div className="text-base font-medium text-slate-200">{recommendations.nextBestTask}</div>
                    <div className="text-sm text-slate-400 mt-2 leading-relaxed">{recommendations.reasoning}</div>
                  </div>

                  <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 uppercase tracking-wider font-semibold">
                        <TrendingUp className="w-4 h-4" /> Weekly Progress
                      </div>
                      {recommendations.weeklyTrend && (
                        <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-medium bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                          <Activity className="w-3 h-3" />
                          {recommendations.weeklyTrend}
                        </div>
                      )}
                    </div>
                    <div className="text-sm font-medium text-slate-300 leading-relaxed">
                      {recommendations.weeklyProgress}
                    </div>
                    
                    <div className="mt-4 pt-4 border-t border-slate-800">
                      <div className="text-xs text-slate-500 mb-1 uppercase tracking-wider font-semibold">Est. Completion</div>
                      <div className="text-sm font-medium text-slate-200">{recommendations.estimatedCompletionTime}</div>
                    </div>
                  </div>
                </div>

                {recommendations.missedDeadlinePredictions?.length > 0 && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="p-5 bg-rose-500/10 border border-rose-500/20 rounded-2xl">
                    <div className="flex items-center gap-2 text-xs text-rose-400 mb-3 uppercase tracking-wider font-semibold">
                      <AlertTriangle className="w-4 h-4" />
                      Critical Risks
                    </div>
                    <ul className="space-y-2">
                      {recommendations.missedDeadlinePredictions.map((pred, idx) => (
                        <li key={idx} className="text-sm text-rose-300/90 leading-relaxed flex items-start gap-2">
                          <span className="text-rose-500 mt-0.5">•</span>
                          {pred}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 py-12">
                <Sparkles className="w-12 h-12 text-slate-700 mb-4" />
                <p className="text-lg font-medium text-slate-400">
                  {isLoading ? "Analyzing your workflow..." : "Add tasks to receive AI insights."}
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Right Column: Chart */}
        <motion.div variants={itemVariants} className="bg-slate-900/40 p-6 rounded-3xl border border-slate-800/60">
          <h3 className="text-lg font-bold text-white mb-6">Task Distribution</h3>
          <div className="h-64 sm:h-80 lg:h-[calc(100%-4rem)] min-h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" opacity={0.5} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
