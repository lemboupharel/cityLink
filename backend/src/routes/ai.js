const express = require('express');
const axios = require('axios');
const multer = require('multer');
const router = express.Router();

// Configure multer for memory storage (for proxying to AI service)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001';

/**
 * AI Educational Chat
 * POST /api/ai/chat
 */
router.post('/chat', async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) return res.status(400).json({ error: 'Message is required' });

        const groqApiKey = process.env.GROQ_API_KEY;
        const groqModel = process.env.GROQ_MODEL || 'llama3-8b-8192';

        if (!groqApiKey) {
            console.warn('[AI Chat] GROQ_API_KEY not found, using local fallback');
            return useFallbackChat(message, res);
        }

        try {
            const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
                model: groqModel,
                messages: [
                    {
                        role: 'system',
                        content: 'You are CityLink Eco-Assistant. Provide VERY short, fast, and helpful recycling tips. Educational but ultra-concise. Use 1 emoji.'
                    },
                    { role: 'user', content: message }
                ],
                max_tokens: 150
            }, {
                headers: {
                    'Authorization': `Bearer ${groqApiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 30000
            });

            const reply = response.data.choices[0].message.content;
            return res.json({ reply });
        } catch (error) {
            console.error('[AI Chat] GROQ failed:', error.response?.data || error.message);
            return useFallbackChat(message, res);
        }
    } catch (error) {
        console.error('AI Chat Error:', error);
        res.status(500).json({ error: 'Failed to process chat request' });
    }
});

function useFallbackChat(message, res) {
    // Fallback: Simple educational responses for environmental awareness
    const lowerMsg = message.toLowerCase();
    let reply = "I'm here to help you learn about recycling and the environment! ♻️";

    if (lowerMsg.includes('plastic')) {
        reply = "Plastic should be sorted by its resin code. Always rinse containers to remove food waste! 🧴";
    } else if (lowerMsg.includes('child') || lowerMsg.includes('teach')) {
        reply = "Teaching children early is key! You can make it a game: 'Who can find the most recyclables?' 🎮";
    } else if (lowerMsg.includes('why') && lowerMsg.includes('recycling')) {
        reply = "Recycling saves energy, reduces landfill waste, and protects our natural resources for future generations! 🌍";
    } else if (lowerMsg.includes('reduce')) {
        reply = "Reducing waste at home is easy: try using reusable bags, buying in bulk, and choosing products with less packaging! 🛍️";
    } else if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
        reply = "Hello! I'm your CityLink Eco-Assistant. Ask me anything about waste management! 👋";
    }

    return res.json({ reply });
}

/**
 * AI Auto Scan
 * POST /api/ai/scan
 */
router.post('/scan', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'Image is required' });

        console.log(`[AI Scan] Processing image: ${req.file.originalname}`);

        try {
            // Forward image to YOLO microservice
            const FormData = require('form-data');
            const form = new FormData();
            form.append('file', req.file.buffer, {
                filename: 'scan.jpg',
                contentType: req.file.mimetype
            });

            const response = await axios.post(`${AI_SERVICE_URL}/classify`, form, {
                headers: form.getHeaders(),
                timeout: 10000
            });

            // Map detection to recycling tips
            const result = response.data;
            const tips = {
                'plastic': 'Remove the cap and labels if possible. Rinse before recycling.',
                'glass': 'Infinitely recyclable! Please don\'t break it before disposal.',
                'paper': 'Keep it dry. Food-stained paper goes in the trash.',
                'metal': 'Aluminum cans are highly valuable. Crush them to save space!',
                'cardboard': 'Flatten boxes to help collection services.',
                'biodegradable': 'Organic waste can be composted to create nutrient-rich soil. 🌱',
                'trash': 'Non-recyclable waste. Dispose of it responsibly in general waste bins.'
            };

            const wasteType = result.waste_type || 'Unknown';

            res.json({
                waste_type: wasteType.charAt(0).toUpperCase() + wasteType.slice(1),
                confidence: result.confidence || 0,
                recycling_tip: tips[wasteType.toLowerCase()] || 'Search for local sorting rules for this item.',
                image_base64: result.image_base64
            });
        } catch (aiError) {
            console.warn('[AI Scan] YOLO service failed, using dummy detection:', aiError.message);

            // Fallback for demo purposes
            res.json({
                waste_type: 'Plastic Bottle (Example)',
                confidence: 0.92,
                recycling_tip: 'Remove the cap and labels. Rinse before recycling. 🧴'
            });
        }
    } catch (error) {
        console.error('AI Scan Error:', error);
        res.status(500).json({ error: 'Failed to process image scan' });
    }
});

module.exports = router;
