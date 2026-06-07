import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Bot } from 'lucide-react';
import api from '../services/api';
import { useRoutine } from '../contexts/RoutineContext';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Message {
  role: 'user' | 'ai';
  content: string;
}

interface ChatInterfaceProps {
  onClose: () => void;
  existingRoutineId?: number;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ onClose, existingRoutineId }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', content: existingRoutineId ? 'Hello! How would you like to modify this routine?' : 'Hi there! I can help you create a personalized routine. What kind of routine are you looking to build?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { fetchRoutines } = useRoutine();
  const { user } = useAuth();
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      const response = await api.post('/ai/chat', { 
        message: userMsg, 
        stage: 'initial', 
        conversation_id: conversationId, 
        user_profile: user 
      });
      const res = response.data.data;
      
      setConversationId(res.conversation_id);
      
      let aiText = res.message || '';
      let isRoutineGenerated = res.routineCreated;
      let newRoutineId = res.routineId;

      if (typeof aiText === 'string' && aiText.includes('ROUTINE_GENERATED:')) {
        aiText = aiText.split('ROUTINE_GENERATED:')[0].trim();
        if (!aiText) aiText = "I've created your routine successfully! You can view it now.";
      }

      setMessages(prev => [...prev, { role: 'ai', content: aiText }]);

      if (isRoutineGenerated) {
        await fetchRoutines();
        setTimeout(() => {
           onClose();
           if (newRoutineId) navigate(`/routine/${newRoutineId}`);
        }, 3000);
      }
    } catch (error: any) {
      const serverMsg = error?.response?.data?.error;
      setMessages(prev => [...prev, { role: 'ai', content: serverMsg ? `Error: ${serverMsg}` : 'Sorry, could not reach the server. Is it running?' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-end md:justify-center md:items-center p-0 md:p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 w-full md:w-[500px] h-full md:max-h-[85vh] flex flex-col md:rounded-2xl shadow-2xl overflow-hidden mt-16 md:mt-0 pb-safe">
        
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
              <Bot size={18} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">AI Copilot</h3>
              <p className="text-xs text-green-500 font-medium">Online</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2 ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-bl-sm'}`}>
                <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-bl-sm px-4 py-3 flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.15s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.3s' }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="flex items-end bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 transition-shadow p-1">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask AI to build or edit..."
              className="w-full bg-transparent px-3 py-2 text-sm max-h-32 min-h-[44px] resize-none focus:outline-none dark:text-white"
              rows={1}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="p-2 m-1 text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 disabled:bg-gray-400 transition-colors"
            >
              <Send size={18} />
            </button>
          </div>
          <div className="text-center mt-2 pb-1">
            <span className="text-[10px] text-gray-400 dark:text-gray-500">Press Shift+Enter for new line</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ChatInterface;

