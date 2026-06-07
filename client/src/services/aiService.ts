import api from './api';

export const chatWithAI = async (message: string, stage: string, conversation_id?: number | null, user_profile?: any) => {
    const res = await api.post('/ai/chat', {
        message,
        stage,
        conversation_id,
        user_profile
    });
    return res.data;
};

