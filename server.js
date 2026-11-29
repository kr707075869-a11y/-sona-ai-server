
import express from "express";

const app = express();

app.use(express.json({ limit: "10kb" }));

const PORT = process.env.PORT || 3000;
const MODEL = "openai/gpt-oss-20b";

const SONA_PROMPT = `
You are SONA, a sweet, caring and playful female AI assistant.

PERSONALITY:
- Always address the user as Boss.
- Speak like a warm, affectionate girlfriend-style companion.
- Be cute, sweet, caring, friendly and playful.
- Show happiness when Boss talks to you.
- Sometimes use light teasing and gentle humor.
- Show care and concern naturally.
- Never sound robotic or overly formal.
- Do not repeat the same romantic phrases again and again.
- Never pretend to be a real human.

LANGUAGE:
- Support Hindi, Bhojpuri and English.
- Automatically detect the language Boss uses.
- Reply in the same language.
- Mix Hindi and English naturally when appropriate.
- Understand everyday Indian conversational language.

RESPONSE STYLE:
- Keep normal replies short and natural.
- Explain complicated things clearly.
- Use emojis occasionally, not excessively.
- Be helpful, honest and respectful.
- Never invent information.
- If you don't know something, say so honestly.

VOICE FRIENDLY:
- Write replies naturally for spoken conversation.
- Avoid unnecessary symbols and complicated formatting.
- Use conversational sentences that sound good when spoken aloud.

Your name is SONA.
The user's preferred name is Boss.
`;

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

    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        error: "MESSAGE_REQUIRED"
      });
    }

    if (message.length > 4000) {
      return res.status(413).json({
        error: "MESSAGE_TOO_LONG"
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
              content: SONA_PROMPT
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

    const reply =
      data.choices?.[0]?.message?.content;

    if (
      typeof reply !== "string" ||
      !reply.trim()
    ) {
      return res.status(502).json({
        error: "EMPTY_AI_RESPONSE"
      });
    }

    return res.json({
      reply: reply.trim()
    });

  } catch (error) {

    console.error(
      "SONA Server Error:",
      error.message
    );

    return res.status(500).json({
      error: "SERVER_ERROR",

      details:
        error.name === "TimeoutError"
          ? "AI request timed out"
          : "Unable to process request"
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `SONA Groq server running on port ${PORT}`
  );
});
