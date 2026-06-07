import React, { useState } from 'react';
import { useRoutine } from '../contexts/RoutineContext';
import { useAuth } from '../contexts/AuthContext';
import { Plus, LayoutGrid, Calendar } from 'lucide-react';
import RoutineCard from '../components/RoutineCard';
import ChatInterface from '../components/ChatInterface';
import TaskItem from '../components/TaskItem';

const Home: React.FC = () => {
  const { user } = useAuth();
  const { routines, todayTasks, loading, stats } = useRoutine();
  const [filter, setFilter] = useState('All');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'routines' | 'today'>('routines');

  const categories = ['All', 'Health', 'Fitness', 'Study', 'Business', 'Hobby'];
  const filteredRoutines = routines.filter(r => filter === 'All' || r.category === filter);

  const sortedTodayTasks = [...todayTasks].sort((a, b) => a.time.localeCompare(b.time));
  const pendingTasks = sortedTodayTasks.filter(t => !t.status || t.status === 'pending' || t.status === null);
  const doneTasks = sortedTodayTasks.filter(t => t.status === 'completed' || t.status === 'skipped' || t.status === 'missed');
  const completedCount = todayTasks.filter(t => t.status === 'completed').length;
  const totalCount = todayTasks.length;
  const todayProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric'
  });

  return (
    <div className="h-full relative pb-20 md:pb-0">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-1">
          Hello, {user?.name?.split(' ')[0] || 'User'}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400">Ready to crush your goals today?</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-indigo-50 dark:bg-indigo-900/30 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800/50">
          <p className="text-indigo-600 dark:text-indigo-400 text-sm font-medium mb-1">Active Routines</p>
          <p className="text-2xl font-bold text-indigo-900 dark:text-indigo-100">
            {routines.filter(r => r.is_active).length}
          </p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-xl border border-green-100 dark:border-green-800/50">
          <p className="text-green-600 dark:text-green-400 text-sm font-medium mb-1">Completion Rate</p>
          <p className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.completionRate}%</p>
        </div>
        <div className="bg-orange-50 dark:bg-orange-900/30 p-4 rounded-xl border border-orange-100 dark:border-orange-800/50">
          <p className="text-orange-600 dark:text-orange-400 text-sm font-medium mb-1">Current Streak</p>
          <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">
            {stats.streak > 0 ? `🔥 ${stats.streak}d` : '—'}
          </p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/30 p-4 rounded-xl border border-purple-100 dark:border-purple-800/50">
          <p className="text-purple-600 dark:text-purple-400 text-sm font-medium mb-1">Today's Tasks</p>
          <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
            {completedCount}/{totalCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('routines')}
          className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'routines' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
        >
          <LayoutGrid size={15} className="mr-2" />
          Routines
        </button>
        <button
          onClick={() => setActiveTab('today')}
          className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'today' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
        >
          <Calendar size={15} className="mr-2" />
          Today
          {pendingTasks.length > 0 && (
            <span className="ml-2 bg-indigo-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center leading-none">
              {pendingTasks.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'routines' ? (
        <>
          {/* Category Filters */}
          <div className="flex overflow-x-auto hide-scrollbar space-x-2 mb-6 pb-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${filter === cat ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-white text-gray-600 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Routine Grid */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : filteredRoutines.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRoutines.map(routine => (
                <RoutineCard key={routine.id} routine={routine} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 mb-4">
                <Plus size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">No Routines Found</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
                Let our AI build you a personalized routine — just describe your goal!
              </p>
              <button onClick={() => setIsChatOpen(true)} className="btn-primary mx-auto inline-flex items-center">
                <Plus size={20} className="mr-2" />
                Create Routine with AI
              </button>
            </div>
          )}
        </>
      ) : (
        /* Today Tab */
        <div className="space-y-6">
          {/* Date + Progress */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-semibold text-gray-700 dark:text-gray-300">{formattedDate}</p>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                {completedCount}/{totalCount} done
              </span>
            </div>
            {totalCount > 0 && (
              <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-700"
                  style={{ width: `${todayProgress}%` }}
                />
              </div>
            )}
          </div>

          {pendingTasks.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                Pending
              </p>
              <div className="space-y-3">
                {pendingTasks.map(task => <TaskItem key={task.id} task={task} />)}
              </div>
            </div>
          )}

          {doneTasks.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                Done / Skipped
              </p>
              <div className="space-y-3">
                {doneTasks.map(task => <TaskItem key={task.id} task={task} />)}
              </div>
            </div>
          )}

          {totalCount === 0 && (
            <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <p className="text-gray-500 dark:text-gray-400 mb-4">No tasks scheduled for today.</p>
              <button onClick={() => setIsChatOpen(true)} className="btn-primary mx-auto inline-flex items-center">
                <Plus size={20} className="mr-2" />
                Create a Routine
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating FAB */}
      <button
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-20 md:bottom-8 right-6 md:right-8 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-xl hover:scale-105 transition-all z-40"
      >
        <Plus size={28} />
      </button>

      {isChatOpen && <ChatInterface onClose={() => setIsChatOpen(false)} />}
    </div>
  );
};

export default Home;
