import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../services/api';
import { Routine, Task, Stats } from '../types';
import { useAuth } from './AuthContext';

interface RoutineContextType {
  routines: Routine[];
  todayTasks: Task[];
  upcomingTasks: Task[];
  stats: Stats;
  loading: boolean;
  fetchRoutines: () => Promise<void>;
  fetchTasks: () => Promise<void>;
  completeTask: (taskId: number) => Promise<void>;
  skipTask: (taskId: number, reason?: string) => Promise<void>;
  deleteRoutine: (id: number) => Promise<void>;
}

const RoutineContext = createContext<RoutineContextType | undefined>(undefined);

export const RoutineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<Stats>({ streak: 0, completionRate: 0 });
  const [loading, setLoading] = useState(false);

  const fetchRoutines = useCallback(async () => {
    if (!user || authLoading) return;
    setLoading(true);
    try {
      const res = await api.get('/routines');
      setRoutines(res.data.data);
    } catch (err) {
      console.error('Failed to fetch routines', err);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  const fetchTasks = useCallback(async () => {
    if (!user || authLoading) return;
    try {
      const [todayRes, upcomingRes, statsRes] = await Promise.all([
        api.get('/tasks/today'),
        api.get('/tasks/upcoming'),
        api.get('/tasks/stats'),
      ]);
      setTodayTasks(todayRes.data.data);
      setUpcomingTasks(upcomingRes.data.data);
      setStats(statsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    }
  }, [user, authLoading]);

  useEffect(() => {
    if (!user) return;
    fetchRoutines();
    fetchTasks();
  }, [user]);

  const completeTask = async (taskId: number) => {
    // Optimistic update — instant UI feedback
    setTodayTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'completed' } : t));
    try {
      await api.post(`/tasks/${taskId}/complete`);
      fetchTasks(); // background refresh for stats
    } catch (err) {
      console.error('Failed to complete task', err);
      fetchTasks(); // revert via refetch on error
    }
  };

  const skipTask = async (taskId: number, reason?: string) => {
    // Optimistic update — instant UI feedback
    setTodayTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'skipped', skip_reason: reason } : t));
    try {
      await api.post(`/tasks/${taskId}/skip`, { reason });
      fetchTasks();
    } catch (err) {
      console.error('Failed to skip task', err);
      fetchTasks();
    }
  };

  const deleteRoutine = async (id: number) => {
    try {
      await api.delete(`/routines/${id}`);
      await fetchRoutines();
      await fetchTasks();
    } catch (err) {
      console.error('Failed to delete routine', err);
    }
  };

  return (
    <RoutineContext.Provider value={{
      routines,
      todayTasks,
      upcomingTasks,
      stats,
      loading,
      fetchRoutines,
      fetchTasks,
      completeTask,
      skipTask,
      deleteRoutine
    }}>
      {children}
    </RoutineContext.Provider>
  );
};

export const useRoutine = () => {
  const context = useContext(RoutineContext);
  if (context === undefined) {
    throw new Error('useRoutine must be used within a RoutineProvider');
  }
  return context;
};

