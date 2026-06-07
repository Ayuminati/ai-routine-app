export interface User {
  id: number;
  email: string;
  name: string;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  health_conditions?: string;
  dietary_preferences?: string;
  wake_time?: string;
  sleep_time?: string;
  fitness_level?: string;
}

export interface Task {
  id: number;
  routine_id: number;
  title: string;
  description?: string;
  time: string; // HH:MM
  recurrence: string;
  recurrence_pattern?: string;
  reminder_advance_minutes: number;
  category?: string;
  routine_name?: string;
  status?: string;
  skip_reason?: string;
}

export interface Routine {
  id: number;
  user_id: number;
  name: string;
  category: string;
  goal?: string;
  duration_weeks?: number;
  notes?: string;
  shopping_list?: string;
  is_active: boolean;
  totalTasks?: number;
  tasks?: Task[];
  todayCompletions?: any[];
  streak?: number;
  todayCompletionPct?: number;
}

export interface Stats {
  streak: number;
  completionRate: number;
}

