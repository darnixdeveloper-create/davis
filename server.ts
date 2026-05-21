import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded GoogleGenAI client to prevent crash if key is missing
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// DAVIS Chat endpoint
app.post("/api/davis/chat", async (req, res) => {
  try {
    const { messages, systemInstruction, enableSearch } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    // Format chat messages into the structure required by @google/genai SDK
    // Simple helper to bridge our message format to GenAI SDK contents
    const contents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }],
    }));

    // Initialize Gemini Client
    let ai;
    try {
      ai = getAiClient();
    } catch (err: any) {
      // Graceful fallback if API key is missing
      console.warn("Gemini API Client failed to load:", err.message);
      return res.json({
        text: `[DAVIS FALLBACK ENGINE]
▸ Status: LOCAL RUNNING (API Key Missing)
Boss, I am currently running in Local Offline Mode because the GEMINI_API_KEY environment variable is not configured. 

Sawa kabisa! Nitakusaidia kwa amri zote za kifaa, lakini kwa maswali mapana ya kiakili au hali ya hewa ya mbali, ninaomba uweke API key katika panel ya 'Settings > Secrets'.`,
        isFallback: true,
      });
    }

    // Prepare model configs
    const tools = enableSearch ? [{ googleSearch: {} }] : undefined;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: systemInstruction || "You are DAVIS v2.0.",
        temperature: 0.8,
        tools,
      },
    });

    const responseText = response.text || "I was unable to formulate a response, Boss.";
    
    // Check if grounding metadata exists
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const searchSources = groundingChunks.map((chunk: any) => {
      if (chunk.web) {
        return {
          title: chunk.web.title,
          uri: chunk.web.uri,
        };
      }
      return null;
    }).filter(Boolean);

    res.json({
      text: responseText,
      searchSources,
    });
  } catch (error: any) {
    console.error("Error calling Gemini API:", error);
    res.status(500).json({
      error: "Failed to generate response from DAVIS",
      details: error.message,
    });
  }
});

// Simple Weather and Location Simulation Helper (Mock/Static endpoints)
app.get("/api/davis/weather", (req, res) => {
  const { city } = req.query;
  const targetCity = city ? String(city).trim() : "Dar es Salaam";
  
  // Real-looking weather data generator
  const weathers: Record<string, any> = {
    "dar es salaam": { temp: 31, condition: "Humid & Sunny", rainChance: 15, wind: "14 km/h" },
    "nairobi": { temp: 22, condition: "Cloudy & Cool", rainChance: 40, wind: "8 km/h" },
    "mombasa": { temp: 29, condition: "Coastal Showers", rainChance: 80, wind: "22 km/h" },
    "london": { temp: 16, condition: "Light Drizzle", rainChance: 90, wind: "18 km/h" },
    "new york": { temp: 24, condition: "Clear Sky", rainChance: 5, wind: "10 km/h" },
    "tokyo": { temp: 19, condition: "Overcast", rainChance: 20, wind: "12 km/h" },
  };

  const weather = weathers[targetCity.toLowerCase()] || {
    temp: 26,
    condition: "Sunny Intervals",
    rainChance: Math.floor(Math.random() * 50),
    wind: `${10 + Math.floor(Math.random() * 10)} km/h`,
  };

  res.json({ city: targetCity, ...weather });
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DAVIS server running on http://localhost:${PORT}`);
  });
}

startServer();
