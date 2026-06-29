export type Task = {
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

export type ScheduleItem = {
  day?: string;
  time: string;
  taskId?: string;
  activity: string;
};

export type Recommendations = {
  nextBestTask: string;
  reasoning: string;
  estimatedCompletionTime: string;
  missedDeadlinePredictions: string[];
  productivityScore?: number;
  todaysFocus?: string;
  weeklyProgress?: string;
  focusHours?: number;
  weeklyTrend?: string;
  dailyMotivation?: string;
  overloadedScheduleWarning?: string;
};

export type ChatMessage = {
  role: "user" | "model";
  parts: { text: string }[];
  isError?: boolean;
};
