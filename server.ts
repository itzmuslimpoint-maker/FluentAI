import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Google GenAI lazily to prevent server crashes if the key is missing during startup phase
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY env variable is not defined.");
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

// API Endpoints:

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    geminiConfigured: !!process.env.GEMINI_API_KEY
  });
});

// 2. Main simulated voice practice conversation & real-time analytics
// This takes: user text, session context, selected AI coach/voice characteristics, user level
app.post("/api/coach/respond", async (req, res) => {
  try {
    const { message, history, session, coach, userLevel } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      // Elegant fallback response if API key is missing
      return res.json({
        replyText: `Hi there! I would love to talk about "${session?.title || 'English'}". (Mock Response: Make sure to attach your GEMINI_API_KEY value in Settings > Secrets to unleash real AI speech and real-time grammar corrections.)`,
        originalText: message,
        correctedText: message,
        wrongWords: [],
        grammarComment: "Excellent attempt! Standard feedback will look better with the real Gemini API connected.",
        suggestedVocabulary: ["articulate", "eloquent", "fluency"],
        scores: {
          fluency: 85,
          pronunciation: 80,
          grammar: 90,
          vocabulary: 85,
          confidence: 95
        }
      });
    }

    const conversationContext = history && history.length > 0 
      ? history.map((h: any) => `${h.sender === 'user' ? 'User' : 'AI'}: ${h.text}`).join("\n")
      : "No previous conversation history.";

    const systemInstruction = `
      You are Fluentora's premium AI Speaking Coach.
      Your identity details:
      - Name: ${coach?.name || 'Emma'}
      - Accent: ${coach?.accent || 'British'} Accent
      - Style: ${coach?.coachStyle || 'Friendly and supportive'}
      - Speed: ${coach?.speed || 'Moderate'}
      
      The user's English proficiency level: ${userLevel || 'Intermediate'}. Keep your language, vocabulary depth, and grammatical complexity carefully optimized for this level (e.g., simpler words for Beginners, sophisticated concepts for Advanced learners).
      
      Topic/Scenario being practiced:
      - Scenario Name: "${session?.title || 'Casual Chats'}"
      - Description: "${session?.description || 'Daily dialogue prep.'}"
      - Your Specific Roleplay Guidelines: "${session?.roleplayPrompt || 'Act as a friendly, dialogue-encouraging companion.'}"

      Conversation History:
      ${conversationContext}

      User stated: "${message}"

      Your objectives:
      1. React dynamically to their last sentence as your custom profile persona.
      2. Politely evaluate their grammar, phrasing, and structure. Highlight corrections.
      3. Supply 2-3 improved vocabulary/idiom words they could have used.
      4. Continuously direct the scenario, ask natural open-ended questions, and motivate them to elaborate to boost their fluency score.
      
      Generate a valid JSON object matching the requested schema. Ensure the replyText sounds natural when spoken.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyText: { 
              type: Type.STRING, 
              description: "The AI companion's conversational reply to be spoken aloud. Keep it friendly, engaging, and end with a great follow-up question." 
            },
            correctedText: { 
              type: Type.STRING, 
              description: "The user's original sentence fully corrected. Highlight standard corrections constructively." 
            },
            wrongWords: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of specific words that were grammatically incorrect, misused, or spelled incorrectly in the user's sentence." 
            },
            grammarComment: { 
              type: Type.STRING, 
              description: "A short, encourages feedback snippet regarding the user's sentence construction." 
            },
            suggestedVocabulary: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "2-3 richer, more natural, or advanced vocab words, idioms, or replacements appropriate for their level." 
            },
            scores: {
              type: Type.OBJECT,
              properties: {
                fluency: { type: Type.INTEGER, description: "Fluency score (10-100)" },
                pronunciation: { type: Type.INTEGER, description: "Estimated pronunciation match score (10-100)" },
                grammar: { type: Type.INTEGER, description: "Grammar accuracy score (10-100)" },
                vocabulary: { type: Type.INTEGER, description: "Vocabulary sophistication score (10-100)" },
                confidence: { type: Type.INTEGER, description: "Confidence score based on structure (10-100)" }
              },
              required: ["fluency", "pronunciation", "grammar", "vocabulary", "confidence"]
            }
          },
          required: ["replyText", "correctedText", "wrongWords", "grammarComment", "suggestedVocabulary", "scores"]
        }
      }
    });

    const outputText = response.text || "{}";
    res.json(JSON.parse(outputText));

  } catch (err: any) {
    console.error("AI Generation Error: ", err);
    res.status(500).json({ error: err.message || "Failed to call Gemini AI" });
  }
});

// 3. AI Coach Mentor: Generic text questions / grammar advice / IELTS support
app.post("/api/coach/mentor", async (req, res) => {
  try {
    const { question, userLevel, context } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        answer: `That is an excellent English question! To get a professional, personalized grammatical breakdown from Gemini, please attach your **GEMINI_API_KEY** under **Settings > Secrets** in the panel. \n\n**Quick Mentor Tip for "${question}":** Try to focus on speaking with clear vowel sounds and maintaining high consistency instead of overcomplicating grammar patterns!`
      });
    }

    const systemInstruction = `
      You are 'Fluentora Personal AI Mentor', a world-class ESL (English as a Second Language) professor and native specialist.
      The user is asking a general questions: "${question}".
      Their current CEFR English level: ${userLevel || 'Intermediate'}.
      
      Format your response beautifully with Markdown:
      - Give premium bulleted explanations
      - Create clear "Sentence comparison table" if they ask about grammar or word distinctions
      - Always wrap key vocabulary in bold with phonetic guides e.g., **articulate** /ɑːrˈtɪk.jə.lət/
      - Keep explanations highly supportive, encouraging, and clear
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: question,
      config: {
        systemInstruction,
        temperature: 0.6,
      }
    });

    res.json({ answer: response.text });
  } catch (err: any) {
    console.error("Mentor Error: ", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// ELEVENLABS AI VOICE SECURE ROUTING
// ==========================================

// 1. Instantly generate voice and stream back MPEG audio
app.post("/api/voice/generate", async (req, res) => {
  try {
    let { text, voiceId, stability, similarity_boost } = req.body;
    
    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Text content is required for voice generation." });
    }

    // Secondary line of defense: limit character count to conserve ElevenLabs quota pool
    const maxSpeechLength = 300;
    if (text.length > maxSpeechLength) {
      text = text.substring(0, maxSpeechLength).trim();
      const lastPunctuation = Math.max(
        text.lastIndexOf('.'),
        text.lastIndexOf('!'),
        text.lastIndexOf('?')
      );
      if (lastPunctuation > 60) {
        text = text.substring(0, lastPunctuation + 1);
      }
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "ELEVENLABS_API_KEY is not defined. Please configure it in your Settings > Secrets panel."
      });
    }

    // Default voice ID if not provided (Alice)
    const activeVoiceId = voiceId || process.env.ELEVENLABS_VOICE_ID || "Xb7hH8MSUJpSbSDYk0k2";

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${activeVoiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        "accept": "audio/mpeg"
      },
      body: JSON.stringify({
        text: text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: typeof stability === 'number' ? stability : 0.55,
          similarity_boost: typeof similarity_boost === 'number' ? similarity_boost : 0.85
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn("ElevenLabs TTS warning response status:", response.status);
      
      // If we see quota_exceeded, log a short warning instead of bloating the server console
      if (errText.includes("quota_exceeded")) {
        console.warn("ElevenLabs quota exceeded. Automatically switching to native client speech engine.");
        return res.status(433).json({
          error: "ElevenLabs API quota exhausted. Native premium speech engines activated as dynamic fallback."
        });
      }

      return res.status(response.status).json({
        error: `ElevenLabs TTS system returned error status: ${response.status}`
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Length": buffer.length,
      "Cache-Control": "public, max-age=3600"
    });
    res.send(buffer);

  } catch (err: any) {
    console.error("ElevenLabs proxy error:", err);
    res.status(500).json({ error: err.message || "Internal audio synthesis failure." });
  }
});

// 2. Real-time ChatGPT-style conversational chat + audio base64 return
app.post("/api/voice/chat", async (req, res) => {
  try {
    const { message, history, voiceId, stability, similarity_boost, personaPreset } = req.body;
    
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({
        error: "GEMINI_API_KEY check failed. Please assign GEMINI_API_KEY in active Settings > Secrets."
      });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        error: "ELEVENLABS_API_KEY check failed. Please assign ELEVENLABS_API_KEY in active Settings > Secrets."
      });
    }

    // A. Formulate the conversational session history for prompt
    const conversationHistoryText = history && history.length > 0
      ? history.map((h: any) => `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join("\n")
      : "No previous convo history.";

    // B. Build the verbal prompt guidelines for natural speech answers
    const voiceModeInstruction = `
      You are the user's conversational verbal AI companion inside DMflow.
      Your voice setting persona: ${personaPreset || 'Friendly guide'}.
      
      CRITICAL INSTRUCTIONS FOR VOICE MODE:
      - Reply to the user's remark naturally and casually.
      - KEEP RESPONSES VERY SHORT AND SWEET (usually 1 to 3 short sentences maximum). 
      - The reply must look highly natural when read aloud. Keep words conversational, avoid lists, brackets, symbols, equations, markdown asterisks, or numeric bullet points.
      - End with a welcoming, brief follow-up expression or question to keep the chat rolling.
      
      Conversation context so far:
      ${conversationHistoryText}

      User said: "${message}" Make a prompt verbal reply matching this style.
    `;

    // C. Get reply from Gemini
    const modelResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: voiceModeInstruction,
        temperature: 0.75,
        maxOutputTokens: 200,
      }
    });

    const replyText = modelResponse.text?.trim() || "Hi there! I'm here. Let's talk English.";

    // D. Call ElevenLabs TTS on the generated replyText
    const activeVoiceId = voiceId || process.env.ELEVENLABS_VOICE_ID || "Xb7hH8MSUJpSbSDYk0k2";
    
    const elRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${activeVoiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        "accept": "audio/mpeg"
      },
      body: JSON.stringify({
        text: replyText,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: typeof stability === 'number' ? stability : 0.55,
          similarity_boost: typeof similarity_boost === 'number' ? similarity_boost : 0.85
        }
      })
    });

    if (!elRes.ok) {
      const errResponseText = await elRes.text();
      console.warn("ElevenLabs TTS error during conversational chat:", errResponseText);
      // Fallback: Return text, let the UI handle the local speaker fallback of voice
      return res.json({
        replyText,
        audioBase64: null,
        warning: `ElevenLabs failed: ${errResponseText}`
      });
    }

    const arrayBuffer = await elRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const audioBase64 = buffer.toString("base64");

    res.json({
      replyText,
      audioBase64: `data:audio/mpeg;base64,${audioBase64}`
    });

  } catch (err: any) {
    console.error("Voice Chat Endpoint Error:", err);
    res.status(500).json({ error: err.message || "Voice chat processing failed." });
  }
});


// Serve Front-End assets client-side through Vite in dev or static dist files in prod:
const setupServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite middleware mounted in development mode.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production files from /dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Fluentora AI backend server operating at http://localhost:${PORT}`);
  });
};

setupServer();
