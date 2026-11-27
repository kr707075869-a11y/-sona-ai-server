
import express from "express";

const app = express();

app.use(express.json({ limit: "10kb" }));

// Server health check
app.get("/", (req, res) => {
  res.status(200).send("SONA Gemini AI Server is running ❤️");
});

// Gemini AI chat
app.post("/chat", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    // Check API key
    if (!apiKey || !apiKey.trim()) {
      console.error("ERROR: GEMINI_API_KEY is missing in Render Environment");

      return res.status(500).json({
        error: "Gemini API Key missing",
        details: "Please check GEMINI_API_KEY in Render Environment."
      });
    }

    // Check user message
    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    console.log("SONA received a chat message");

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey.trim()
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text:
                  "You are SONA, a friendly and caring female AI assistant. " +
                  "Always address the user as Boss. " +
                  "Speak naturally in Hindi, Bhojpuri, or English. " +
                  "Reply in the language used by the user. " +
                  "Be helpful, sweet, respectful, and concise."
              }
            ]
          },
          contents: [
            {
              role: "user",
              parts: [{ text: message.trim() }]
            }
          ]
        }),
        signal: AbortSignal.timeout(30000)
      }
    );

    const data = await response.json();

    // Handle Gemini API errors
    if (!response.ok) {
      const details =
        data?.error?.message || "Unknown Gemini API error";

      console.error(
        "Gemini API Error:",
        response.status,
        details
      );

      return res.status(502).json({
        error: "Gemini API error",
        details: details
      });
    }

    // Get AI reply
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      console.error(
        "Gemini returned no text:",
        JSON.stringify(data)
      );

      return res.status(502).json({
        error: "Empty Gemini response",
        details: "Gemini did not return a text reply."
      });
    }

    console.log("SONA reply generated successfully");

    return res.status(200).json({
      reply: reply
    });

  } catch (error) {
    console.error("SONA server error:", error.message);

    if (error.name === "TimeoutError" ||
        error.name === "AbortError") {
      return res.status(504).json({
        error: "Gemini request timed out",
        details: "Please try again."
      });
    }

    return res.status(500).json({
      error: "SONA server error",
      details: error.message
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("SONA Gemini server running on port " + PORT);
});
