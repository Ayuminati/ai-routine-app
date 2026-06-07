import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Moon, Sun, Home as HomeIcon, User as UserIcon, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const Navbar: React.FC = () => {
  const { logout, user } = useAuth();
  const location = useLocation();
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));

  const toggleDarkMode = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.theme = 'dark';
      setIsDark(true);
    }
  };

  const navLinks = [
    { name: 'Dashboard', path: '/', icon: HomeIcon },
    { name: 'Profile', path: '/profile', icon: UserIcon },
  ];

  return (
    <>
      <div className="hidden md:flex flex-col fixed inset-y-0 left-0 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-4 z-10 transition-colors">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">AI Routine</h1>
          <button onClick={toggleDarkMode} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            {isDark ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-gray-600" />}
          </button>
        </div>
        
        <div className="flex-1 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link key={link.name} to={link.path} className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-indigo-50 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 font-medium' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'}`}>
                <Icon size={20} />
                <span>{link.name}</span>
              </Link>
            )
          })}
        </div>

        <div className="mt-auto border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="px-4 py-2 mb-2 text-sm text-gray-500 dark:text-gray-400 truncate">
            {user?.email}
          </div>
          <button onClick={logout} className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex items-center justify-around p-3 z-50 transition-colors pb-safe">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.path;
          return (
            <Link key={link.name} to={link.path} className={`flex flex-col items-center space-y-1 p-2 min-w-[64px] rounded-lg ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'}`}>
              <Icon size={24} />
              <span className="text-xs font-medium">{link.name}</span>
            </Link>
          )
        })}
        <button onClick={toggleDarkMode} className="flex flex-col items-center space-y-1 p-2 min-w-[64px] rounded-lg text-gray-500 dark:text-gray-400">
           {isDark ? <Sun size={24} /> : <Moon size={24} />}
           <span className="text-xs font-medium">Theme</span>
        </button>
      </div>
    </>
  );
};

export default Navbar;

