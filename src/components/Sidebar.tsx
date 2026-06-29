import React from "react";
import { cn } from "../utils";
import { 
  LayoutDashboard, 
  CheckSquare, 
  CalendarDays, 
  MessageSquare, 
  LogOut,
  Moon,
  Sun
} from "lucide-react";

type SidebarProps = {
  currentView: string;
  setCurrentView: (v: string) => void;
  onLogout: () => void;
};

export default function Sidebar({ currentView, setCurrentView, onLogout }: SidebarProps) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "tasks", label: "Tasks", icon: CheckSquare },
    { id: "schedule", label: "Schedule", icon: CalendarDays },
    { id: "chat", label: "AI Assistant", icon: MessageSquare },
  ];

  return (
    <div className="w-64 bg-[#0d0d0d] border-r border-slate-800 flex flex-col h-screen transition-colors">
      <div className="p-6">
        <h1 className="text-xl font-semibold tracking-tight text-white flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/20">S</div>
          SmartTask AI
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                isActive 
                  ? "bg-slate-800/50 text-white border-l-2 border-indigo-500" 
                  : "text-slate-400 hover:bg-slate-800/30"
              )}
            >
              <Icon className="w-5 h-5 opacity-80" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-rose-400 hover:bg-slate-800/30 transition-colors"
        >
          <LogOut className="w-5 h-5 opacity-80" />
          Logout
        </button>
      </div>
    </div>
  );
}
