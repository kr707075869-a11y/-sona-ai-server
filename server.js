
import express from "express";

const app = express();
app.use(express.json({ limit: "10kb" }));

const PORT = process.env.PORT || 3000;
const MODEL = "gemini-3.8-flash";

// Check API key at startup
const apiKey = process.env.GEMINI_API_KEY?.trim();

if (apiKey) {
  console.log("SONA: Gemini API Key loaded successfully");
} else {
  console.error("SONA ERROR: GEMINI_API_KEY is missing!");
}

// Server health check
app.get("/", (req, res) => {
  res.status(200).send("SONA Gemini AI Server is running ❤️");
});

// API key status (does not reveal the key)
app.get("/status", (req, res) => {
  res.json({
    server: "online",
    apiKeyConfigured: Boolean(apiKey),
    model: MODEL
  });
});

// Gemini chat
app.post("/chat", async (req, res) => {
  try {
    if (!apiKey) {
      return res.status(500).json({
        error: "API_KEY_MISSING",
        details: "GEMINI_API_KEY is not available on server."
      });
    }

    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "MESSAGE_REQUIRED"
      });
    }

    console.log("SONA: Chat request received");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text:
                "You are SONA, a friendly and caring female AI assistant. " +
                "Always address the user as Boss. " +
                "Speak naturally in Hindi, Bhojpuri, or English. " +
                "Reply in the language used by the user. " +
                "Be sweet, helpful, respectful and concise."
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message.trim() }]
          }]
        }),
        signal: AbortSignal.timeout(30000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "Gemini API Error:",
        response.status,
        data?.error?.message || "Unknown error"
      );

      return res.status(502).json({
        error: "GEMINI_API_ERROR",
        details: data?.error?.message || "Gemini request failed"
      });
    }

    const reply = data?.candidates?.[0]?.content?.parts
      ?.map(p => p.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: "EMPTY_GEMINI_RESPONSE"
      });
    }

    console.log("SONA: Reply generated successfully");

    return res.json({ reply });

  } catch (error) {
    console.error("SONA ERROR:", error.message);

    return res.status(
      error.name === "TimeoutError" ||
      error.name === "AbortError" ? 504 : 500
    ).json({
      error: "SERVER_ERROR",
      details: error.message
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("SONA Gemini server running on port " + PORT);
});
