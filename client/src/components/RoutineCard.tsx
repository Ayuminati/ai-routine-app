import React from 'react';
import { Link } from 'react-router-dom';
import { Routine } from '../types';
import { CheckCircle, Calendar } from 'lucide-react';

interface RoutineCardProps {
  routine: Routine;
}

const RoutineCard: React.FC<RoutineCardProps> = ({ routine }) => {
  const getBadgeColor = (category: string) => {
    switch(category.toLowerCase()) {
      case 'health': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'fitness': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400';
      case 'study': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'business': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  const getEmoji = (category: string) => {
    switch(category.toLowerCase()) {
      case 'health': return '🍎';
      case 'fitness': return '💪';
      case 'study': return '📚';
      case 'business': return '💼';
      default: return '✨';
    }
  };

  return (
    <Link to={`/routine/${routine.id}`} className="card flex flex-col h-full hover:-translate-y-1 transition-transform duration-200 cursor-pointer">
      <div className="flex justify-between items-start mb-4">
        <div className="text-3xl">{getEmoji(routine.category)}</div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getBadgeColor(routine.category)}`}>
          {routine.category}
        </span>
      </div>

      <h3 className="text-lg font-bold mb-1 line-clamp-1">{routine.name}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 flex-grow mb-4">
        {routine.goal || 'Build a better habit'}
      </p>

      <div className="space-y-2 mb-4">
        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
          <CheckCircle className="w-4 h-4 mr-2 text-indigo-500" />
          <span>{routine.totalTasks || 0} tasks total</span>
        </div>
        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
          <Calendar className="w-4 h-4 mr-2 text-indigo-500" />
          <span>{routine.duration_weeks ? `${routine.duration_weeks} weeks` : 'Ongoing'}</span>
        </div>
      </div>

      <div className="mt-auto border-t border-gray-100 dark:border-gray-700 pt-4">
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${routine.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'}`}>
          {routine.is_active ? 'Active' : 'Paused'}
        </span>
      </div>
    </Link>
  );
};

export default RoutineCard;
