module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST" });
  }

  // 1. Check the visitor is really logged in with Firebase
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Please log in first" });

  const check = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    }
  );
  if (!check.ok) return res.status(401).json({ error: "Invalid login" });

  // 2. Ask Groq (the secret key stays here on the server!)
  const { messages } = req.body || {};
  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: "No messages sent" });
  }

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile", // change if Groq retires it
        messages: [
          { role: "system", content: "You are a friendly, helpful assistant." },
          ...messages.slice(-20), // only the last 20 messages
        ],
      }),
    });

    const data = await groqRes.json();
    if (!groqRes.ok) {
      return res.status(500).json({ error: data.error?.message || "Groq error" });
    }
    return res.json({ reply: data.choices[0].message.content });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
};
