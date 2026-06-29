import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { randomUUID } from "crypto";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

type Task = {
  id: string;
  title: string;
  description: string;
  status: "todo" | "in-progress" | "done";
  priority: "high" | "medium" | "low";
  dueDate?: string;
  createdAt: number;
  aiScore?: number;
  aiReason?: string;
};

// In-memory data
let tasksStore: Record<string, Task[]> = {};

function getTasks(req: express.Request): Task[] {
  const email = req.headers["x-user-email"] as string;
  if (!email) return [];
  if (!tasksStore[email]) {
    tasksStore[email] = []; // Start with empty data as requested
  }
  return tasksStore[email];
}

function setTasks(req: express.Request, newTasks: Task[]) {
  const email = req.headers["x-user-email"] as string;
  if (!email) return;
  tasksStore[email] = newTasks;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Mock Auth
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (email && password) {
      res.json({ token: "mock-jwt-token-123", user: { email, name: email.split("@")[0] } });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // Tasks CRUD
  app.get("/api/tasks", (req, res) => {
    res.json(getTasks(req));
  });

  app.post("/api/tasks", (req, res) => {
    const tasks = getTasks(req);
    const newTask: Task = {
      id: randomUUID(),
      title: req.body.title,
      description: req.body.description || "",
      status: req.body.status || "todo",
      priority: req.body.priority || "medium",
      dueDate: req.body.dueDate,
      createdAt: Date.now(),
    };
    tasks.push(newTask);
    res.json(newTask);
  });

  app.put("/api/tasks/:id", (req, res) => {
    const tasks = getTasks(req);
    const idx = tasks.findIndex(t => t.id === req.params.id);
    if (idx !== -1) {
      tasks[idx] = { ...tasks[idx], ...req.body, id: tasks[idx].id };
      res.json(tasks[idx]);
    } else {
      res.status(404).json({ error: "Task not found" });
    }
  });

  app.delete("/api/tasks/:id", (req, res) => {
    let tasks = getTasks(req);
    tasks = tasks.filter(t => t.id !== req.params.id);
    setTasks(req, tasks);
    res.json({ success: true });
  });

  app.put("/api/tasks/reorder", (req, res) => {
    const { taskIds } = req.body;
    let tasks = getTasks(req);
    if (Array.isArray(taskIds)) {
      const reorderedTasks: Task[] = [];
      taskIds.forEach(id => {
        const task = tasks.find(t => t.id === id);
        if (task) reorderedTasks.push(task);
      });
      // Add any remaining tasks that weren't in the array (just in case)
      tasks.forEach(task => {
        if (!reorderedTasks.find(t => t.id === task.id)) {
          reorderedTasks.push(task);
        }
      });
      setTasks(req, reorderedTasks);
      res.json({ success: true });
    } else {
      res.status(400).json({ error: "Invalid taskIds array" });
    }
  });

  // AI Endpoints
  app.post("/api/ai/prioritize", async (req, res) => {
    const tasks = getTasks(req);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a priority score (1-100) for every task based on its due date, priority level, title, and description. Overdue tasks and high-priority tasks due soon should get the highest scores. Provide a short reason for the score (max 1 sentence). Current date/time is ${new Date().toISOString()}. Return a JSON array of objects with id, score, and reason. Here are the tasks: ${JSON.stringify(tasks)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { 
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                score: { type: Type.NUMBER },
                reason: { type: Type.STRING }
              },
              required: ["id", "score", "reason"]
            },
          },
        },
      });
      
      const prioritizedTasks = JSON.parse(response.text || "[]");
      
      // Update the in-memory tasks array with the new scores and reasons
      prioritizedTasks.forEach((pt: { id: string, score: number, reason: string }) => {
        const task = tasks.find(t => t.id === pt.id);
        if (task) {
          task.aiScore = pt.score;
          task.aiReason = pt.reason;
        }
      });
      
      // Sort tasks from highest score to lowest
      tasks.sort((a, b) => (b.aiScore || 0) - (a.aiScore || 0));
      setTasks(req, tasks);

      res.json({ success: true, tasks });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ai/recommendations", async (req, res) => {
    const tasks = getTasks(req);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Analyze the following tasks based on deadlines, priorities, and workload. You are a premium AI productivity coach. Provide a smart recommendation that includes:
1. Suggested Next Task: The next best task to work on. Explain your reasoning clearly.
2. Estimated completion time for the remaining tasks.
3. Deadline Risk Indicator: Predictions of any missed deadlines based on current task statuses. Explain your reasoning.
4. AI Productivity Score: Calculate a productivity score out of 100 based on completed tasks versus total, overdue, etc.
5. Today's Top Priority / Today's Focus: A single overarching goal or theme for the day.
6. AI Weekly Summary / Weekly Progress: A short summary of progress.
7. Weekly Productivity Trend: A short description of the trend (e.g., "Upward", "Stable", "Needs Attention") and why.
8. Focus Hours: Estimate the required Focus Hours needed to complete pending high-priority tasks.
9. Daily Motivation: A short, personalized motivational phrase based on the workload.
10. Schedule Overload Detection: Detect if the schedule is overloaded. If so, suggest rescheduling and explain why. If not, provide an empty string.
You MUST explain the reasoning behind your recommendations clearly.
Tasks: ${JSON.stringify(tasks)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nextBestTask: { type: Type.STRING, description: "Title of the next best task" },
              reasoning: { type: Type.STRING, description: "Why this is the next best task" },
              estimatedCompletionTime: { type: Type.STRING, description: "e.g., '4 hours' or '2 days'" },
              missedDeadlinePredictions: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "List of tasks likely to miss their deadlines and why"
              },
              productivityScore: { type: Type.NUMBER, description: "Score out of 100" },
              todaysFocus: { type: Type.STRING, description: "A short phrase or sentence describing the main focus for today" },
              weeklyProgress: { type: Type.STRING, description: "A short summary of weekly progress" },
              weeklyTrend: { type: Type.STRING, description: "Weekly productivity trend analysis" },
              focusHours: { type: Type.NUMBER, description: "Estimated focus hours required" },
              dailyMotivation: { type: Type.STRING, description: "Personalized daily motivation" },
              overloadedScheduleWarning: { type: Type.STRING, description: "Warning and rescheduling suggestions if overloaded" }
            },
          },
        },
      });
      res.json(JSON.parse(response.text || "{}"));
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ai/schedule", async (req, res) => {
    const tasks = getTasks(req);
    try {
      const { type = "daily" } = req.body || {};
      const prompt = type === "weekly" 
        ? `Generate a weekly study/work schedule for the upcoming week using the following tasks. Allocate reasonable time slots across the week. You MUST explain your reasoning for each scheduled item (e.g., 'I placed Physics at 9 AM because difficult subjects are best completed during high focus hours.'). Tasks: ${JSON.stringify(tasks)}`
        : `Generate a daily schedule for today using the following tasks. Allocate reasonable time slots for each. You MUST explain your reasoning for each scheduled item (e.g., 'I moved your assignment to the evening because your meeting ends at 5 PM.'). Tasks: ${JSON.stringify(tasks)}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING, description: "Day of the week (e.g., 'Monday', 'Today'). Include for weekly." },
                time: { type: Type.STRING, description: "Time slot (e.g., 09:00 AM - 10:00 AM)" },
                taskId: { type: Type.STRING, description: "ID of the task, if applicable. Leave empty if a break." },
                activity: { type: Type.STRING, description: "Description of the activity or task name." },
                reasoning: { type: Type.STRING, description: "Explanation of why this task was scheduled at this time." }
              },
            },
          },
        },
      });
      res.json({ schedule: JSON.parse(response.text || "[]") });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    const tasks = getTasks(req);
    try {
      const { message, history } = req.body;
      const systemInstruction = `You are SmartTask AI, an intelligent productivity coach. You have access to the user's current tasks: ${JSON.stringify(tasks)}.
      The current date and time is ${new Date().toISOString()}.
      Your role is to act like a real, dedicated productivity assistant rather than a generic chatbot.
      You must:
      - Answer every message naturally and professionally.
      - Deeply understand deadlines and warn the user explicitly about overdue or upcoming deadlines.
      - Generate study schedules or work plans when asked.
      - Prioritize tasks effectively based on urgency and importance.
      - Suggest better planning techniques and habits.
      - Break large tasks into smaller, manageable subtasks when recommending actions.
      - Always explain the reasoning behind your recommendations clearly.
      Directly reference specific tasks. Answer in a helpful, encouraging, and highly analytical tone.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          ...history,
          { role: "user", parts: [{ text: message }] }
        ],
        config: {
          systemInstruction,
        }
      });
      res.json({ text: response.text });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
