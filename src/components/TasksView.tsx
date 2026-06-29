import React, { useState, useEffect } from "react";
import { Task } from "../types";
import { Plus, Trash2, Edit2, Mic, MicOff, Sparkles, GripVertical, X, Target } from "lucide-react";
import { cn } from "../utils";
import { isBefore, addHours, addDays } from "date-fns";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import FocusMode from "./FocusMode";

type TasksViewProps = {
  tasks: Task[];
  fetchTasks: () => void;
  email: string;
};

type SortableTaskItemProps = {
  task: Task;
  onToggleStatus: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
  onStartFocus: (t: Task) => void;
};

const SortableTaskItem: React.FC<SortableTaskItemProps> = ({ task, onToggleStatus, onEdit, onDelete, onStartFocus }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1 : 0,
  };

  const now = new Date();
  const isOverdue = task.dueDate && task.status !== "done" && isBefore(new Date(task.dueDate), now);
  const isDueSoon = task.dueDate && task.status !== "done" && !isOverdue && isBefore(new Date(task.dueDate), addHours(now, 48));

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-start gap-4 p-4 rounded-xl border transition-all",
        isDragging && "opacity-50 shadow-xl",
        task.status === "done"
          ? "bg-slate-900/20 border-slate-800 opacity-50"
          : isOverdue
          ? "bg-rose-500/5 border-rose-500/20 hover:border-rose-500/30"
          : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
      )}
    >
      <div 
        {...attributes} 
        {...listeners}
        className="mt-1 cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300"
      >
        <GripVertical className="w-5 h-5" />
      </div>
      <input
        type="checkbox"
        checked={task.status === "done"}
        onChange={() => onToggleStatus(task)}
        className="mt-1 w-5 h-5 rounded border-slate-700 text-indigo-500 focus:ring-indigo-500/50 bg-slate-900"
      />
      <div className="flex-1">
        <h3 className={cn(
          "font-medium",
          task.status === "done" ? "text-slate-500 line-through" : "text-white"
        )}>
          {task.title}
        </h3>
        {task.description && (
          <p className="text-sm text-slate-500 mt-1">{task.description}</p>
        )}
        <div className="flex gap-2 mt-2">
           {task.priority && (
             <span className={cn(
               "text-[10px] px-2 py-0.5 rounded font-medium uppercase",
               task.priority === "high" ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" :
               task.priority === "medium" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
               "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
             )}>
               {task.priority} Priority
             </span>
           )}
           {task.dueDate && (
             <span className={cn(
               "text-[10px] px-2 py-0.5 rounded font-medium border",
               isOverdue ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
               isDueSoon ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
               "bg-slate-800 text-slate-300 border-slate-700"
             )}>
               {isOverdue ? "Overdue: " : isDueSoon ? "Due Soon: " : "Due: "}
               {new Date(task.dueDate).toLocaleDateString()}
             </span>
           )}
        </div>
        {task.aiScore !== undefined && task.aiReason && (
          <div className="mt-3 bg-indigo-500/10 border border-indigo-500/20 p-2.5 rounded-lg flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-indigo-300">AI Priority Score: {task.aiScore}/100</div>
              <div className="text-xs text-indigo-200/70 mt-0.5">{task.aiReason}</div>
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onStartFocus(task)}
          className="p-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/20 rounded-lg transition-colors"
          title="Start Focus Mode"
        >
          <Target className="w-4 h-4" />
        </button>
        <button
          onClick={() => onEdit(task)}
          className="p-2 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(task.id)}
          className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}


export default function TasksView({ tasks, fetchTasks, email }: TasksViewProps) {
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<"low" | "medium" | "high">("medium");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  const [orderedTasks, setOrderedTasks] = useState<Task[]>(tasks);

  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const [activeFocusTask, setActiveFocusTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOrderedTasks(tasks);
  }, [tasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-User-Email": email },
      body: JSON.stringify({ 
        title: newTaskTitle, 
        description: newTaskDesc,
        priority: newTaskPriority,
        dueDate: newTaskDueDate ? new Date(newTaskDueDate).toISOString() : undefined
      }),
    });
    setNewTaskTitle("");
    setNewTaskDesc("");
    setNewTaskPriority("medium");
    setNewTaskDueDate("");
    fetchTasks();
  };

  const confirmDelete = async () => {
    if (taskToDelete) {
      await fetch(`/api/tasks/${taskToDelete}`, { 
        method: "DELETE",
        headers: { "X-User-Email": email }
      });
      setTaskToDelete(null);
      fetchTasks();
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (taskToEdit) {
      await fetch(`/api/tasks/${taskToEdit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-User-Email": email },
        body: JSON.stringify(taskToEdit),
      });
      setTaskToEdit(null);
      fetchTasks();
    }
  };

  const toggleStatus = async (task: Task) => {
    const newStatus = task.status === "done" ? "todo" : "done";
    await fetch(`/api/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-User-Email": email },
      body: JSON.stringify({ status: newStatus }),
    });
    fetchTasks();
  };

  const toggleVoice = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setNewTaskTitle(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    
    recognition.start();
  };

  const prioritizeTasks = async () => {
    setIsPrioritizing(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/prioritize", { 
        method: "POST",
        headers: { "X-User-Email": email }
      });
      const data = await res.json();
      if (res.ok && data.success && data.tasks) {
        setOrderedTasks(data.tasks);
        // Persist order
        await fetch("/api/tasks/reorder", {
          method: "PUT",
          headers: { "Content-Type": "application/json", "X-User-Email": email },
          body: JSON.stringify({ taskIds: data.tasks.map((t: Task) => t.id) }),
        });
        fetchTasks();
      } else {
        throw new Error("AI is temporarily busy.");
      }
    } catch (err: any) {
      console.error(err);
      setError("AI is temporarily busy. Please try again in a few seconds.");
    } finally {
      setIsPrioritizing(false);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      const oldIndex = orderedTasks.findIndex((t) => t.id === active.id);
      const newIndex = orderedTasks.findIndex((t) => t.id === over.id);
      
      const newOrder = arrayMove(orderedTasks, oldIndex, newIndex) as Task[];
      setOrderedTasks(newOrder);

      await fetch("/api/tasks/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-User-Email": email },
        body: JSON.stringify({ taskIds: newOrder.map(t => t.id) }),
      });
      fetchTasks();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 relative">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">Tasks</h2>
          <p className="text-slate-400 mt-1">Manage and prioritize your work</p>
        </div>
        <button
          onClick={prioritizeTasks}
          disabled={isPrioritizing || tasks.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-50 transition-colors shadow-lg shadow-indigo-600/10 font-medium"
        >
          <Sparkles className={cn("w-5 h-5", isPrioritizing && "animate-spin")} />
          {isPrioritizing ? "Analyzing..." : "AI Prioritize"}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-sm flex items-start gap-3">
          <div className="mt-0.5"><X className="w-4 h-4 cursor-pointer" onClick={() => setError(null)} /></div>
          <div className="flex-1">{error}</div>
        </div>
      )}

      <form onSubmit={addTask} className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/60 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">New Task</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="flex-1 px-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
              placeholder="What needs to be done?"
            />
            <button
              type="button"
              onClick={toggleVoice}
              className={cn(
                "p-2 rounded-lg border transition-colors",
                isListening 
                  ? "bg-rose-500/10 border-rose-500/20 text-rose-400 animate-pulse"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
              )}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          </div>
        </div>
        <div>
          <input
            type="text"
            value={newTaskDesc}
            onChange={(e) => setNewTaskDesc(e.target.value)}
            className="w-full px-4 py-2 text-sm rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
            placeholder="Description (optional)"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as "low" | "medium" | "high")}
              className="w-full px-4 py-2 text-sm rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
          </div>
          <div>
            <input
              type="date"
              value={newTaskDueDate}
              onChange={(e) => setNewTaskDueDate(e.target.value)}
              className="w-full px-4 py-2 text-sm rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-500 shadow-lg shadow-indigo-600/10 transition-colors font-medium"
          >
            <Plus className="w-4 h-4" /> Add Task
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {orderedTasks.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No tasks yet. Create one above!
          </div>
        ) : (
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext 
              items={orderedTasks.map(t => t.id)}
              strategy={verticalListSortingStrategy}
            >
              {orderedTasks.map((task) => (
                <SortableTaskItem
                  key={task.id}
                  task={task}
                  onToggleStatus={toggleStatus}
                  onEdit={setTaskToEdit}
                  onDelete={setTaskToDelete}
                  onStartFocus={setActiveFocusTask}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      {activeFocusTask && (
        <FocusMode 
          task={activeFocusTask} 
          onClose={() => setActiveFocusTask(null)}
          onComplete={async (task, completed) => {
            setActiveFocusTask(null);
            if (completed) {
              await fetch(`/api/tasks/${task.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", "X-User-Email": email },
                body: JSON.stringify({ status: "done" }),
              });
            } else {
              // Automatically reschedule remaining work: Push due date to tomorrow
              const newDueDate = addDays(new Date(), 1).toISOString();
              await fetch(`/api/tasks/${task.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", "X-User-Email": email },
                body: JSON.stringify({ dueDate: newDueDate }),
              });
            }
            fetchTasks();
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {taskToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-2">Delete Task</h3>
            <p className="text-slate-400 text-sm mb-6">Are you sure you want to delete this task? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setTaskToDelete(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {taskToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Edit Task</h3>
              <button onClick={() => setTaskToEdit(null)} className="text-slate-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Title</label>
                <input
                  type="text"
                  value={taskToEdit.title}
                  onChange={(e) => setTaskToEdit({...taskToEdit, title: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  value={taskToEdit.description}
                  onChange={(e) => setTaskToEdit({...taskToEdit, description: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all min-h-[80px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Priority</label>
                  <select
                    value={taskToEdit.priority}
                    onChange={(e) => setTaskToEdit({...taskToEdit, priority: e.target.value as "low"|"medium"|"high"})}
                    className="w-full px-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={taskToEdit.dueDate ? new Date(taskToEdit.dueDate).toISOString().split('T')[0] : ""}
                    onChange={(e) => setTaskToEdit({...taskToEdit, dueDate: e.target.value ? new Date(e.target.value).toISOString() : undefined})}
                    className="w-full px-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-200 outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button 
                  type="button"
                  onClick={() => setTaskToEdit(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/10"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
