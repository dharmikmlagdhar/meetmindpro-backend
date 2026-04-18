require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin (curl/postman) and configured client origin
      if (!origin || origin === CLIENT_ORIGIN) return callback(null, true);
      return callback(new Error("CORS not allowed"));
    }
  })
);

app.use(express.json());

if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in environment - server will not start correctly.");
}

app.post("/api/summarize", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Invalid request, 'text' is required." });
    }

    // Build the request to OpenAI using server-side API key (never exposed to frontend)
    const aiRes = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: `Please provide a concise summary of the following text:\n\n${text}` }],
        max_tokens: 300
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    const summary = aiRes.data?.choices?.[0]?.message?.content || "";

    // Do NOT persist user data by default. If you want to store summaries, implement
    // an explicit opt-in workflow and secure storage. This server currently returns
    // results without permanent storage to respect privacy.

    res.json({ summary });
  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    res.status(500).json({ error: "Error processing request" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));