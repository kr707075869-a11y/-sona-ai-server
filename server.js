
import express from "express";
import OpenAI from "openai";

const app = express();
app.use(express.json({ limit: "10kb" }));

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.error("OPENAI_API_KEY missing");
  process.exit(1);
}

const openai = new OpenAI({ apiKey });

app.get("/", (req, res) => {
  res.send("SONA AI Server is running ❤️");
});

app.post("/chat", async (req, res) => {
  try {
    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const response = await openai.responses.create({
      model: "gpt-5.5",
      instructions:
        "You are SONA, a friendly female AI assistant. " +
        "Always call the user Boss. Reply in Hindi, Bhojpuri, or English.",
      input: message.trim()
    });

    res.json({ reply: response.output_text });

  } catch (error) {
    console.error("AI error:", error.status || error.message);
    res.status(500).json({
      error: "Boss, SONA अभी जवाब नहीं दे पाई।"
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log("SONA server running on " + PORT);
});
