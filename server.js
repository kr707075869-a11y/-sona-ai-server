
import express from "express";

const app = express();
app.use(express.json({ limit: "10kb" }));

const apiKey = process.env.GEMINI_API_KEY;

app.get("/", (req, res) => {
  res.send("SONA Gemini AI Server is running ❤️");
});

app.post("/chat", async (req, res) => {
  try {
    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY missing"
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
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
                "You are SONA, a friendly female AI assistant. " +
                "Always call the user Boss. " +
                "Reply naturally in Hindi, Bhojpuri or English. " +
                "Be helpful, caring and concise."
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message.trim() }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "Gemini API error:",
        response.status,
        JSON.stringify(data)
      );

      return res.status(
        response.status === 429 ? 429 : 502
      ).json({
        error: "Gemini API error",
        details: data.error?.message || "Request failed"
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: "Gemini returned an empty response"
      });
    }

    res.json({ reply });

  } catch (error) {
    console.error("SONA server error:", error.message);

    res.status(500).json({
      error: "SONA server error"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("SONA Gemini server running on " + PORT);
});
