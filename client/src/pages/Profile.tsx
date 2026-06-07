import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Bell, User as UserIcon, Save, Activity } from 'lucide-react';
import api from '../services/api';
import { subscribeToPushNotifications, testPushNotification } from '../services/notifications';

const Profile: React.FC = () => {
    const { user, updateUser } = useAuth();
    const [formData, setFormData] = useState({
        name: user?.name || '',
        age: user?.age || '',
        gender: user?.gender || '',
        height: user?.height || '',
        weight: user?.weight || '',
        fitness_level: user?.fitness_level || 'Sedentary'
    });
    
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [pushStatus, setPushStatus] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage('');
        try {
            const res = await api.put('/auth/profile', formData);
            updateUser(res.data.data);
            setMessage('Profile updated successfully!');
        } catch (err) {
            setMessage('Failed to update profile.');
        } finally {
            setIsSaving(false);
        }
    };

    const enablePushNotifications = async () => {
        setPushStatus('Requesting permission...');
        // Replace with actual VAPID public key
        const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';
        const success = await subscribeToPushNotifications(vapidPublicKey);
        if (success) {
            setPushStatus('Enabled! You will receive reminders.');
        } else {
            setPushStatus('Failed to enable notifications. Please check browser permissions.');
        }
    };

    const calculateBMI = () => {
        const heightM = Number(formData.height) / 100;
        const weightKg = Number(formData.weight);
        if (heightM > 0 && weightKg > 0) {
            return (weightKg / (heightM * heightM)).toFixed(1);
        }
        return '--';
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold mb-6 flex items-center">
                <UserIcon className="mr-3 text-indigo-500" size={32} />
                Profile Settings
            </h1>

            {message && (
                <div className={`p-4 rounded-xl ${message.includes('success') ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'}`}>
                    {message}
                </div>
            )}

            <div className="card">
                <h2 className="text-xl font-semibold mb-4 border-b border-gray-100 dark:border-gray-700 pb-2">Personal Information</h2>
                <form onSubmit={handleSave} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Name</label>
                            <input name="name" value={formData.name} onChange={handleChange} className="input-field" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Age</label>
                            <input type="number" name="age" value={formData.age} onChange={handleChange} className="input-field" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Gender</label>
                            <select name="gender" value={formData.gender} onChange={handleChange} className="input-field">
                                <option value="">Select</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Fitness Level</label>
                            <select name="fitness_level" value={formData.fitness_level} onChange={handleChange} className="input-field">
                                <option value="Sedentary">Sedentary</option>
                                <option value="Lightly Active">Lightly Active</option>
                                <option value="Moderately Active">Moderately Active</option>
                                <option value="Very Active">Very Active</option>
                            </select>
                        </div>
                    </div>
                    
                    <h3 className="text-lg font-medium mt-6 mb-2 flex items-center"><Activity size={18} className="mr-2 text-indigo-500"/> Body Metrics</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Height (cm)</label>
                            <input type="number" name="height" value={formData.height} onChange={handleChange} className="input-field" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Weight (kg)</label>
                            <input type="number" name="weight" value={formData.weight} onChange={handleChange} className="input-field" />
                        </div>
                        <div className="md:col-span-2 bg-indigo-50 dark:bg-indigo-900/30 p-4 rounded-xl flex items-center justify-between">
                            <span className="font-medium text-indigo-900 dark:text-indigo-200">Calculated BMI</span>
                            <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{calculateBMI()}</span>
                        </div>
                    </div>

                    <div className="pt-4 text-right">
                        <button type="submit" disabled={isSaving} className="btn-primary ml-auto flex items-center">
                            <Save size={18} className="mr-2" />
                            {isSaving ? 'Saving...' : 'Save Profile'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="card">
                <h2 className="text-xl font-semibold mb-4 border-b border-gray-100 dark:border-gray-700 pb-2 flex items-center">
                    <Bell className="mr-2 text-indigo-500" size={20} />
                    Notifications
                </h2>
                <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">
                    Enable push notifications to receive reminders for your upcoming tasks before they start.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                    <button onClick={enablePushNotifications} className="btn-primary whitespace-nowrap">
                        Enable Notifications
                    </button>
                    <button onClick={testPushNotification} className="btn-secondary whitespace-nowrap">
                        Send Test Ping
                    </button>
                </div>
                {pushStatus && <p className="mt-3 text-sm text-indigo-600 dark:text-indigo-400 font-medium">{pushStatus}</p>}
            </div>
        </div>
    );
};

export default Profile;

