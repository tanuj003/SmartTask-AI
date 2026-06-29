import React, { useState, useEffect } from "react";
import { ScheduleItem } from "../types";
import { Sparkles, Clock, CalendarDays } from "lucide-react";
import { cn } from "../utils";
import { format } from "date-fns";

type ScheduleViewProps = {
  email: string;
};

export default function ScheduleView({ email }: ScheduleViewProps) {
  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => {
    try {
      const saved = localStorage.getItem(`smarttask_schedule_${email}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error("Failed to load schedule", e);
    }
    return [];
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [type, setType] = useState<"daily" | "weekly">("daily");

  useEffect(() => {
    try {
      localStorage.setItem(`smarttask_schedule_${email}`, JSON.stringify(schedule));
    } catch (e) {
      console.error("Failed to save schedule", e);
    }
  }, [schedule, email]);

  const generateSchedule = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/schedule", { 
        method: "POST",
        headers: { "Content-Type": "application/json", "X-User-Email": email },
        body: JSON.stringify({ type })
      });
      const data = await res.json();
      if (res.ok && data.schedule) {
        setSchedule(data.schedule);
      } else {
        alert("AI is temporarily busy. Please try again in a few seconds.");
      }
    } catch (err) {
      console.error(err);
      alert("AI is temporarily busy. Please try again in a few seconds.");
    } finally {
      setIsGenerating(false);
    }
  };

  const today = format(new Date(), "EEEE, MMMM do");

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">AI Schedule</h2>
          <p className="text-slate-400 mt-1">{today}</p>
        </div>
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-lg p-1">
          <button
            onClick={() => setType("daily")}
            className={cn("px-4 py-1.5 text-sm font-medium rounded-md transition-colors", type === "daily" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200")}
          >
            Daily
          </button>
          <button
            onClick={() => setType("weekly")}
            className={cn("px-4 py-1.5 text-sm font-medium rounded-md transition-colors", type === "weekly" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200")}
          >
            Weekly
          </button>
          <div className="w-px h-6 bg-slate-800 mx-1"></div>
          <button
            onClick={generateSchedule}
            disabled={isGenerating}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/10 rounded-md disabled:opacity-50 transition-colors font-medium text-sm"
          >
            <Sparkles className={cn("w-4 h-4", isGenerating && "animate-spin")} />
            {isGenerating ? "Generating..." : "Generate"}
          </button>
        </div>
      </div>

      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 md:p-8">
        {schedule.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <CalendarPlaceholder />
            <p className="mt-4 text-lg">Your schedule is empty.</p>
            <p className="text-sm">Click "Generate" to create an optimal {type} schedule based on your tasks.</p>
          </div>
        ) : (
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-800 before:to-transparent">
            {schedule.map((item, i) => (
              <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border border-[#0a0a0a] bg-indigo-500/10 text-indigo-400 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border-l-2 border-slate-800 hover:border-indigo-500 bg-slate-900/60 shadow-sm transition-all group-hover:bg-slate-900">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-indigo-400 text-sm">
                      {item.day && <span className="text-slate-500 font-normal mr-2">{item.day}</span>}
                      {item.time}
                    </span>
                  </div>
                  <div className="text-white font-medium mt-1">
                    {item.activity}
                  </div>
                  {item.reasoning && (
                    <div className="mt-3 text-sm text-slate-400/90 leading-relaxed italic bg-slate-950/50 p-3 rounded-lg border border-slate-800/50">
                      <Sparkles className="w-3.5 h-3.5 inline mr-1.5 text-indigo-400/70" />
                      {item.reasoning}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CalendarPlaceholder() {
  return (
    <div className="mx-auto w-24 h-24 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center">
      <CalendarDays className="w-10 h-10 text-slate-600" />
    </div>
  );
}
