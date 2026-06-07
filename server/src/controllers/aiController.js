const db = require('../models/database');
const { generateReply } = require('../services/geminiService');

exports.chat = async (req, res, next) => {
    try {
        const { conversation_id, message, user_profile, stage } = req.body;
        
        let conversationHistory = [];
        let convId = conversation_id;

        if (convId) {
            const row = db.prepare('SELECT messages FROM conversations WHERE id = ? AND user_id = ?').get(convId, req.user.id);
            if (row) {
                conversationHistory = JSON.parse(row.messages);
            }
        }

        // Add user message
        conversationHistory.push({ role: 'user', content: message });

        const systemPrompt = `You are a personal routine planning assistant. Ask ONE question at a time. Be conversational and friendly. Consider user health conditions and personal profile when making recommendations. Create specific tasks with exact times. When you have gathered enough information and are ready to generate the routine, start your response with ROUTINE_GENERATED: followed by this exact JSON format: { "routine_name": "", "category": "", "goal": "", "duration_weeks": 4, "tasks": [{ "title": "", "description": "", "time": "HH:MM", "recurrence": "daily", "recurrence_pattern": "*", "reminder_advance_minutes": 10, "category": "" }], "notes": "", "shopping_list": "" }. Current stage: ${stage}. User profile: ${JSON.stringify(user_profile || {})}.`;

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({ success: false, error: 'GEMINI_API_KEY missing server side' });
        }

        const geminiHistory = conversationHistory.slice(0, -1).map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));
        const currentUserMessage = conversationHistory[conversationHistory.length - 1].content;

        const reply = await generateReply(geminiHistory, currentUserMessage, systemPrompt);

        // Add assistant reply
        conversationHistory.push({ role: 'assistant', content: reply });

        // Save conversation
        if (convId) {
            db.prepare('UPDATE conversations SET messages = ? WHERE id = ?').run(JSON.stringify(conversationHistory), convId);
        } else {
            const info = db.prepare('INSERT INTO conversations (user_id, messages) VALUES (?, ?)').run(req.user.id, JSON.stringify(conversationHistory));
            convId = info.lastInsertRowid;
        }

        // Parse if routine generated
        if (reply.includes('ROUTINE_GENERATED:')) {
            try {
                const jsonStrMatch = reply.match(/ROUTINE_GENERATED:\s*({[\s\S]*})/);
                if (jsonStrMatch && jsonStrMatch[1]) {
                    const routineData = JSON.parse(jsonStrMatch[1]);
                    
                    // Create routine
                    const info = db.prepare(`
                        INSERT INTO routines (user_id, name, category, goal, duration_weeks, notes, shopping_list)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    `).run(req.user.id, routineData.routine_name, routineData.category || 'General', routineData.goal || '', routineData.duration_weeks || 4, routineData.notes || '', routineData.shopping_list || '');
                    
                    const routineId = info.lastInsertRowid;

                    // Insert tasks
                    const insertTask = db.prepare(`
                        INSERT INTO tasks (routine_id, title, description, time, recurrence, recurrence_pattern, reminder_advance_minutes, category)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    `);
                    
                    db.transaction(() => {
                        for (const task of routineData.tasks || []) {
                            insertTask.run(
                                routineId, 
                                task.title, 
                                task.description || '', 
                                task.time || '09:00', 
                                task.recurrence || 'daily', 
                                task.recurrence_pattern || '*', 
                                task.reminder_advance_minutes || 10,
                                task.category || routineData.category || 'General'
                            );
                        }
                    })();

                    return res.json({ 
                        success: true, 
                        data: { 
                            message: reply, 
                            conversation_id: convId,
                            routineCreated: true,
                            routineId 
                        } 
                    });
                }
            } catch (parseError) {
                console.error("JSON parse error from Claude:", parseError);
            }
        }

        res.json({ 
            success: true, 
            data: { 
                message: reply, 
                conversation_id: convId,
                routineCreated: false
            } 
        });

    } catch (err) {
        next(err);
    }
};

