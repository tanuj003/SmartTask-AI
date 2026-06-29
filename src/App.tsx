import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import TasksView from "./components/TasksView";
import ScheduleView from "./components/ScheduleView";
import Chatbot from "./components/Chatbot";
import { Task } from "./types";
import { cn } from "./utils";

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState("dashboard");
  const [tasks, setTasks] = useState<Task[]>([]);

  const fetchTasks = async () => {
    if (!token || !email) return;
    try {
      const res = await fetch("/api/tasks", {
        headers: { "X-User-Email": email }
      });
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token && email) {
      fetchTasks();
    }
  }, [token, email]);

  if (!token || !email) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-slate-200 font-sans">
        <Login onLogin={(t, e) => {
          setToken(t);
          setEmail(e);
        }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#0a0a0a] text-slate-200 font-sans transition-colors duration-200">
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        onLogout={() => {
          setToken(null);
          setEmail(null);
        }}
      />
      <main className="flex-1 p-8 overflow-y-auto">
        {currentView === "dashboard" && <Dashboard tasks={tasks} email={email} />}
        {currentView === "tasks" && <TasksView tasks={tasks} fetchTasks={fetchTasks} email={email} />}
        {currentView === "schedule" && <ScheduleView email={email} />}
        {currentView === "chat" && <Chatbot email={email} />}
      </main>
    </div>
  );
}

