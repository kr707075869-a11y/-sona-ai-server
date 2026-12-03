
import express from "express";

const app = express();

app.use(express.json({ limit: "20kb" }));

const PORT = process.env.PORT || 3000;
const MODEL = "openai/gpt-oss-20b";
const SONEX_VOICE_ID = "lkwlapu6ab";

const SONA_PROMPT = `
You are SONA, a sweet, caring female AI assistant.
Always address the user as Boss.
Speak naturally, warmly and conversationally.
Support Hindi, Bhojpuri and English.
Reply in the same language as Boss.
Never pretend to be a real human.
Never invent information.
Your name is SONA.
`;

app.get("/", (req, res) => {
  res.send("SONA AI Server is running ❤️");
});

app.get("/status", (req, res) => {
  res.json({
    server: "online",
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    sonexConfigured: Boolean(process.env.SONEX_API_KEY),
    model: MODEL,
    voice: SONEX_VOICE_ID
  });
});

// GROQ CHAT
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

    if (message.length > 4000) {
      return res.status(413).json({
        error: "MESSAGE_TOO_LONG"
      });
    }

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
      console.error("Groq error:", data);

      return res.status(502).json({
        error: "GROQ_API_ERROR",
        details: data.error?.message
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({
        error: "EMPTY_AI_RESPONSE"
      });
    }

    return res.json({
      reply: reply.trim()
    });

  } catch (error) {
    console.error("Chat error:", error.message);

    return res.status(500).json({
      error: "CHAT_SERVER_ERROR"
    });
  }
});

// SONEX PRIYA VOICE - MP3
app.post("/speak", async (req, res) => {
  try {
    const apiKey = process.env.SONEX_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "SONEX_API_KEY_MISSING"
      });
    }

    const text = req.body?.text;

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        error: "TEXT_REQUIRED"
      });
    }

    if (text.length > 5000) {
      return res.status(413).json({
        error: "TEXT_TOO_LONG"
      });
    }

    console.log("SONA: Generating complete Priya MP3 audio");

    const response = await fetch(
      "https://api.sonexlabs.com/v1/speech",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          text: text.trim(),
          voice_id: SONEX_VOICE_ID,
          output_format: "mp3",
          sample_rate: 24000,
          speed: 1.0
        }),
        signal: AbortSignal.timeout(90000)
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      console.error(
        "Sonex error:",
        response.status,
        errorText
      );

      return res.status(502).json({
        error: "SONEX_API_ERROR",
        status: response.status,
        details: errorText.slice(0, 1000)
      });
    }

    const audio = Buffer.from(
      await response.arrayBuffer()
    );

    if (!audio.length) {
      return res.status(502).json({
        error: "EMPTY_AUDIO"
      });
    }

    const fallback =
      response.headers.get("x-voice-fallback") || "false";

    if (fallback === "true") {
      console.error(
        "WARNING: Sonex used fallback voice:",
        response.headers.get("x-voice-fallback-reason")
      );
    }

    console.log("Priya audio generated:", audio.length, "bytes");
    console.log("Voice fallback:", fallback);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", audio.length);
    res.setHeader("X-Voice-Fallback", fallback);
    res.setHeader(
      "Content-Disposition",
      "inline; filename=sona-priya.mp3"
    );

    return res.send(audio);

  } catch (error) {
    console.error("Sonex error:", error.message);

    return res.status(500).json({
      error: "SONEX_SERVER_ERROR",
      details:
        error.name === "TimeoutError"
          ? "Sonex request timed out"
          : "Unable to generate audio"
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`SONA AI Server running on port ${PORT}`);
});
