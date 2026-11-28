
import express from "express";

const app = express();
app.use(express.json({ limit: "10kb" }));

const PORT = process.env.PORT || 3000;
const MODEL = "llama-3.3-70b-versatile";

app.get("/", (req, res) => {
  res.status(200).send("SONA Groq AI Server is running ❤️");
});

app.get("/status", (req, res) => {
  res.json({
    server: "online",
    apiKeyConfigured: Boolean(process.env.GROQ_API_KEY),
    provider: "Groq",
    model: MODEL
  });
});

app.post("/chat", async (req, res) => {
  try {
    const apiKey = process.env.GROQ_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "GROQ_API_KEY_MISSING"
      });
    }

    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "MESSAGE_REQUIRED"
      });
    }

    console.log("SONA: Groq chat request received");

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            {
              role: "system",
              content:
                "You are SONA, a friendly and caring female AI assistant. " +
                "Always address the user as Boss. " +
                "Speak naturally in Hindi, Bhojpuri, or English. " +
                "Reply in the language used by the user. " +
                "Be sweet, helpful, respectful and concise."
            },
            {
              role: "user",
              content: message.trim()
            }
          ],
          temperature: 0.7,
          max_tokens: 1024
        }),
        signal: AbortSignal.timeout(30000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "Groq API Error:",
        response.status,
        JSON.stringify(data)
      );

      return res.status(502).json({
        error: "GROQ_API_ERROR",
        details: data.error?.message || "Groq request failed"
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        error: "EMPTY_AI_RESPONSE"
      });
    }

    return res.json({ reply });

  } catch (error) {
    console.error("SONA Server Error:", error.message);

    return res.status(500).json({
      error: "SERVER_ERROR",
      details: error.name === "TimeoutError"
        ? "AI request timed out"
        : "Unable to process request"
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`SONA Groq server running on port ${PORT}`);
});
