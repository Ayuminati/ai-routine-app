const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key');

exports.generateReply = async (history, userMessage, systemPrompt) => {
    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: systemPrompt
        });

        const chat = model.startChat({ history });
        const result = await chat.sendMessage(userMessage);

        return result.response.text();
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw new Error('Failed to generate AI response');
    }
};


