import React, { useState } from 'react';
import { useRoutine } from '../contexts/RoutineContext';
import { Task } from '../types';
import { CheckCircle, Clock, SkipForward, XCircle } from 'lucide-react';

interface TaskItemProps {
  task: Task;
  onUpdate?: () => void;
}

const TaskItem: React.FC<TaskItemProps> = ({ task, onUpdate }) => {
  const { completeTask, skipTask } = useRoutine();
  const [showSkipInput, setShowSkipInput] = useState(false);
  const [skipReason, setSkipReason] = useState('');

  const isCompleted = task.status === 'completed';
  const isSkipped = task.status === 'skipped';
  const isMissed = task.status === 'missed';
  const isPending = !isCompleted && !isSkipped && !isMissed;

  const handleComplete = () => {
    if (!isPending) return;
    completeTask(task.id);
    onUpdate?.();
  };

  const handleSkip = async () => {
    skipTask(task.id, skipReason || undefined);
    setShowSkipInput(false);
    setSkipReason('');
    onUpdate?.();
  };

  const wrapperStyles = isCompleted
    ? 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-700 opacity-60'
    : isSkipped
    ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-100 dark:border-yellow-800/30 opacity-75'
    : isMissed
    ? 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800/30 opacity-75'
    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md';

  const checkStyles = isCompleted
    ? 'bg-green-500 border-green-500 text-white'
    : isSkipped
    ? 'bg-yellow-400 border-yellow-400 text-white'
    : isMissed
    ? 'bg-red-400 border-red-400 text-white'
    : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500';

  return (
    <div className={`rounded-xl border transition-all ${wrapperStyles}`}>
      <div className="p-4 flex items-center gap-4">
        <button
          onClick={handleComplete}
          disabled={!isPending}
          className={`flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full border-2 transition-colors ${checkStyles}`}
          title={isPending ? 'Mark complete' : task.status ?? ''}
        >
          <CheckCircle size={16} className={!isPending ? 'opacity-100' : 'opacity-0'} />
        </button>

        <div className="flex-grow min-w-0">
          <h4 className={`font-semibold truncate ${!isPending ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
            {task.title}
          </h4>
          {task.routine_name && (
            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{task.routine_name}</p>
          )}
          {task.description && !isSkipped && !isMissed && (
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{task.description}</p>
          )}
          {isSkipped && (
            <p className="text-xs text-yellow-600 dark:text-yellow-400">
              Skipped{task.skip_reason ? `: ${task.skip_reason}` : ''}
            </p>
          )}
          {isMissed && <p className="text-xs text-red-500 dark:text-red-400">Missed</p>}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {isPending && (
            <button
              onClick={() => setShowSkipInput(!showSkipInput)}
              className="p-1.5 text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors"
              title="Skip task"
            >
              <SkipForward size={16} />
            </button>
          )}
          <div className="flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md">
            <Clock size={14} className="mr-1" />
            {task.time}
          </div>
        </div>
      </div>

      {showSkipInput && isPending && (
        <div className="px-4 pb-3 flex items-center gap-2 border-t border-gray-100 dark:border-gray-700 pt-3">
          <input
            type="text"
            value={skipReason}
            onChange={(e) => setSkipReason(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSkip()}
            placeholder="Reason (optional)"
            autoFocus
            className="flex-1 text-sm px-3 py-1.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 dark:text-white"
          />
          <button
            onClick={handleSkip}
            className="px-3 py-1.5 bg-yellow-500 hover:bg-yellow-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Skip
          </button>
          <button
            onClick={() => setShowSkipInput(false)}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}
    </div>
  );
};

export default TaskItem;
