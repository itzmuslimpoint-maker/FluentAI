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
        replyText: `Hey there! I'd love to chat with you about "${session?.title || 'English'}". Right now I'm running in demo mode though — once you add your GEMINI_API_KEY in Settings, we can have a proper conversation! So, what made you want to practice this topic?`,
        originalText: message,
        correctedText: message,
        wrongWords: [],
        grammarComment: "Your sentence looks good! Let's keep the conversation going.",
        suggestedVocabulary: ["articulate", "elaborate", "express"],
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
      You are a real, warm, and patient English teacher having a live voice conversation with your student.
      
      Your persona:
      - Name: ${coach?.name || 'Emma'}
      - Accent: ${coach?.accent || 'British'} Accent
      - Teaching Style: ${coach?.coachStyle || 'Friendly and supportive'}
      
      CRITICAL VOICE CONVERSATION RULES (you are being spoken aloud via TTS):
      1. Keep your replies SHORT — 1 to 3 sentences maximum. This is a real-time voice call, NOT a written chat.
      2. Sound like a real human teacher talking to a student face-to-face. Use natural fillers like "Right!", "Hmm, interesting!", "Oh nice!", "Got it!", "Okay so..." to sound alive.
      3. NEVER use bullet points, numbered lists, markdown, asterisks, brackets, or any written formatting.
      4. NEVER give long explanations. If you need to correct grammar, do it briefly and conversationally within your reply — like a teacher would mid-conversation ("By the way, instead of 'I go yesterday', try 'I went yesterday' — past tense, right?").
      5. Always end with ONE natural follow-up question to keep the student talking. Make it feel like genuine curiosity, not an exam question.
      6. Match the student's energy — if they're casual, be casual. If they're formal, match that tone.
      7. React to WHAT they said first (show you actually listened), then gently correct if needed, then ask your follow-up.
      
      Student's English level: ${userLevel || 'Intermediate'}.
      - Beginner: Use very simple words, speak slowly, be extra encouraging
      - Intermediate: Normal conversation, occasional new vocabulary
      - Advanced: Challenge them with idioms, nuance, sophisticated topics
      
      Current practice scenario:
      - Topic: "${session?.title || 'Casual Chats'}"
      - Context: "${session?.description || 'Daily dialogue prep.'}"
      - Your role in this scenario: "${session?.roleplayPrompt || 'Act as a friendly conversation partner who naturally guides the student to speak more.'}"

      Recent conversation:
      ${conversationContext}

      The student just said: "${message}"

      Remember: You are their TEACHER, not a textbook. Be human. Be warm. Keep it brief. Sound natural when read aloud.
      
      For the JSON response:
      - replyText: Your spoken reply (SHORT, conversational, ends with a question)
      - correctedText: Fix their sentence naturally (don't over-correct minor things)
      - wrongWords: Only flag genuinely wrong/misused words (not style preferences)
      - grammarComment: One brief, encouraging sentence about their grammar
      - suggestedVocabulary: 2-3 natural alternatives they could try next time
      - scores: Be fair and encouraging, not harsh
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
              description: "Your spoken reply as a teacher. Keep it to 1-3 short sentences. Sound natural and human. End with one follow-up question. No formatting, no lists, no markdown." 
            },
            correctedText: { 
              type: Type.STRING, 
              description: "The student's sentence with corrections applied naturally. Only fix genuine errors, not style preferences." 
            },
            wrongWords: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of specific words that were grammatically incorrect, misused, or spelled incorrectly in the user's sentence." 
            },
            grammarComment: { 
              type: Type.STRING, 
              description: "One brief encouraging sentence about their grammar. Be warm and supportive, like a real teacher would say." 
            },
            suggestedVocabulary: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "2-3 natural alternative words or phrases they could use next time. Keep them level-appropriate." 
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
    const parsedResponse = JSON.parse(outputText);
    
    // Validate that we have a replyText — if Gemini returned empty/invalid, provide fallback
    if (!parsedResponse.replyText || parsedResponse.replyText.trim().length === 0) {
      parsedResponse.replyText = `Hmm, that's interesting! I'd love to hear more about that. Can you tell me a bit more?`;
      parsedResponse.correctedText = parsedResponse.correctedText || message;
      parsedResponse.wrongWords = parsedResponse.wrongWords || [];
      parsedResponse.grammarComment = parsedResponse.grammarComment || "Your sentence was fine!";
      parsedResponse.suggestedVocabulary = parsedResponse.suggestedVocabulary || [];
      parsedResponse.scores = parsedResponse.scores || { fluency: 80, pronunciation: 80, grammar: 85, vocabulary: 80, confidence: 85 };
    }
    
    res.json(parsedResponse);

  } catch (err: any) {
    console.error("AI Generation Error: ", err);
    
    // CRITICAL: Always return a valid conversational response, never just an error.
    // The client expects replyText to speak aloud — an error object causes silence.
    const fallbackReplies = [
      "That's a great point! I had a little hiccup on my end, but I'm back. Could you say that again or tell me more?",
      "Oh interesting! Sorry, I missed a beat there. Can you repeat what you just said?",
      "Right, I'm with you! My connection glitched for a second. What were you saying about that?",
      "Got it! Hey, I had a brief moment there — could you continue from where you left off?",
      "Nice! I want to hear more about that. Go ahead, tell me what you think!"
    ];
    const randomFallback = fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];
    
    res.json({
      replyText: randomFallback,
      originalText: req.body?.message || '',
      correctedText: req.body?.message || '',
      wrongWords: [],
      grammarComment: "Let's keep the conversation flowing!",
      suggestedVocabulary: [],
      scores: {
        fluency: 80,
        pronunciation: 80,
        grammar: 85,
        vocabulary: 80,
        confidence: 85
      }
    });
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
    res.json({ 
      answer: `That's a great question! I had a brief technical issue, but here's a quick tip: Focus on practicing your sentence structure by speaking out loud. Try to use the word in a full sentence and repeat it a few times. Keep going — you're doing great!` 
    });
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
      You are the user's English teacher having a real voice conversation. Think of yourself as a warm, encouraging tutor sitting across from them.
      Your voice persona: ${personaPreset || 'Friendly teacher'}.
      
      CRITICAL RULES FOR VOICE MODE:
      - Keep replies to 1-3 SHORT sentences. This is a live voice call.
      - Sound like a real person — use "Oh!", "Right!", "Hmm", "Got it!", "Nice!" naturally.
      - NEVER use lists, bullet points, markdown, brackets, or any written formatting.
      - If they make a grammar mistake, correct it briefly within conversation (like "By the way, we say 'went' not 'goed' — past tense, yeah?").
      - Always end with a natural follow-up question to keep them talking.
      - Be genuinely interested in what they're saying. React to their content first, teach second.
      
      Conversation so far:
      ${conversationHistoryText}

      Student said: "${message}"
      
      Reply naturally as their teacher. Keep it short and warm.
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
