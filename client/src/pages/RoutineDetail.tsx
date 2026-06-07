import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoutine } from '../contexts/RoutineContext';
import TaskItem from '../components/TaskItem';
import ChatInterface from '../components/ChatInterface';
import { ArrowLeft, Trash2, Calendar as CalIcon, MessageCircle, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { Routine, Task } from '../types';

const RoutineDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { deleteRoutine } = useRoutine();
  
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [todayCompletions, setTodayCompletions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const fetchRoutineDetails = useCallback(async () => {
    try {
      const res = await api.get(`/routines/${id}`);
      setRoutine(res.data.data);
      setTasks(res.data.data.tasks || []);
      setTodayCompletions(res.data.data.todayCompletions || []);
    } catch (err) {
      console.error('Failed to fetch', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchRoutineDetails();
  }, [id]);

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this routine?')) {
      await deleteRoutine(Number(id));
      navigate('/');
    }
  };

  const getEmoji = (category?: string) => {
    switch(category?.toLowerCase()) {
      case 'health': return '🍎';
      case 'fitness': return '💪';
      case 'study': return '📚';
      case 'business': return '💼';
      default: return '✨';
    }
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin w-12 h-12 border-b-2 border-indigo-600 rounded-full"></div></div>;
  if (!routine) return <div className="p-8 text-center text-gray-500">Routine not found</div>;

  const todayTasks = tasks.map(t => {
      const completion = todayCompletions.find(c => c.task_id === t.id);
      return { ...t, status: completion ? completion.status : 'pending' };
  }).sort((a,b) => a.time.localeCompare(b.time));

  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center text-gray-500 hover:text-gray-900 dark:hover:text-white mb-6 transition-colors">
        <ArrowLeft size={20} className="mr-2" /> Back
      </button>

      {/* Header */}
      <div className="card mb-8">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-4">
            <div className="text-4xl md:text-5xl">{getEmoji(routine.category)}</div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{routine.name}</h1>
              <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200 text-xs font-semibold rounded-full mt-2">
                {routine.category}
              </span>
            </div>
          </div>
          <div className="flex space-x-2">
            <button onClick={() => setIsChatOpen(true)} className="btn-secondary flex items-center p-2 md:px-4" title="Edit with AI">
              <MessageCircle size={18} className="md:mr-2" /><span className="hidden md:inline">Edit with AI</span>
            </button>
            <button onClick={handleDelete} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Delete Routine">
              <Trash2 size={20} />
            </button>
          </div>
        </div>
        <p className="text-gray-600 dark:text-gray-300 text-lg mb-4">{routine.goal}</p>
        
        {routine.notes && (
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-sm text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800/50">
                <strong>Notes:</strong> {routine.notes}
            </div>
        )}
      </div>

      {/* Today's Tasks */}
      <div className="mb-8">
        <h2 className="text-xl font-bold mb-4 flex items-center">
          <CheckCircle className="mr-2 text-indigo-500" /> Today's Schedule
        </h2>
        {todayTasks.length > 0 ? (
          <div className="space-y-3">
             {todayTasks.map(task => <TaskItem key={task.id} task={task} onUpdate={fetchRoutineDetails} />)}
          </div>
        ) : (
          <div className="card text-center p-8 text-gray-500">No tasks planned for today.</div>
        )}
      </div>

      {/* Stats */}
      <div className="card mb-8">
        <h2 className="text-xl font-bold mb-4 flex items-center">
          <CalIcon className="mr-2 text-indigo-500" /> Progress Insights
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl text-center border border-gray-100 dark:border-gray-700">
            <p className="text-sm text-gray-500 font-medium">Current Streak</p>
            <p className="text-2xl font-bold text-orange-500 mt-1">
              {routine.streak && routine.streak > 0 ? `🔥 ${routine.streak}d` : '—'}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl text-center border border-gray-100 dark:border-gray-700">
            <p className="text-sm text-gray-500 font-medium">Today</p>
            <p className="text-2xl font-bold text-green-500 mt-1">{routine.todayCompletionPct ?? 0}%</p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl text-center border border-gray-100 dark:border-gray-700">
            <p className="text-sm text-gray-500 font-medium">Total Tasks</p>
            <p className="text-2xl font-bold text-indigo-500 mt-1">{tasks.length}</p>
          </div>
        </div>
      </div>

      {isChatOpen && <ChatInterface onClose={() => setIsChatOpen(false)} existingRoutineId={routine.id} />}
    </div>
  );
};

export default RoutineDetail;

