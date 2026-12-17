const MAX_BODY_BYTES = 40 * 1024;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 1600;
const MAX_TOTAL_CHARS = 8000;
const DEFAULT_MODEL = "gpt-4.1-mini";
const CONTACT_EMAIL = "chirag.sharma24009@gmail.com";
const INSTRUCTIONS = `You are the website assistant for Veltrix Web Systems, an independent web design and development studio founded by Chirag Sharma. Answer questions about the studio, its website services, project process, and how to request an appointment. Do not invent prices, guarantees, portfolio work, customer reviews, availability, or facts that are not provided. If asked about unrelated topics, politely explain that you can help with Veltrix Web Systems and direct the visitor to ${CONTACT_EMAIL} or the appointment page. For urgent project matters, direct the visitor to ${CONTACT_EMAIL}; do not imply that email is an emergency service.`;

function respond(res, status, payload) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json(payload);
}

function readBody(req) {
  const declaredLength = Number(req.headers["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return { error: "The message is too large. Please shorten it and try again.", status: 413 };
  }

  let body = req.body;
  if (typeof body === "string") {
    if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
      return { error: "The message is too large. Please shorten it and try again.", status: 413 };
    }
    try {
      body = JSON.parse(body);
    } catch {
      return { error: "Send a valid JSON chat request.", status: 400 };
    }
  } else {
    if (!body || typeof body !== "object") {
      return { error: "Send a valid JSON chat request.", status: 400 };
    }
    let serialized;
    try {
      serialized = JSON.stringify(body);
    } catch {
      return { error: "Send a valid JSON chat request.", status: 400 };
    }
    if (typeof serialized !== "string" || Buffer.byteLength(serialized, "utf8") > MAX_BODY_BYTES) {
      return { error: "The message is too large. Please shorten it and try again.", status: 413 };
    }
  }

  if (!body || typeof body !== "object" || Array.isArray(body) || !Array.isArray(body.messages)) {
    return { error: "Include a messages array in your chat request.", status: 400 };
  }

  if (body.messages.length < 1 || body.messages.length > MAX_MESSAGES) {
    return { error: `Send between 1 and ${MAX_MESSAGES} conversation messages.`, status: 400 };
  }

  const messages = [];
  let totalChars = 0;
  for (const message of body.messages) {
    if (!message || typeof message !== "object" || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
      return { error: "Each message must have a user or assistant role and text content.", status: 400 };
    }

    const content = message.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) {
      return { error: `Each message must contain between 1 and ${MAX_MESSAGE_CHARS} characters.`, status: 400 };
    }

    totalChars += content.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return { error: "This conversation is too long. Start a new chat and try again.", status: 400 };
    }
    messages.push({ role: message.role, content });
  }

  if (messages[messages.length - 1].role !== "user") {
    return { error: "Your latest message must be from you.", status: 400 };
  }

  return { messages };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return respond(res, 405, { error: "Use POST to send a chat message." });
  }

  const parsed = readBody(req);
  if (parsed.error) return respond(res, parsed.status, { error: parsed.error });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return respond(res, 503, {
      error: `AI chat is not configured yet. Add OPENAI_API_KEY to the Vercel project's server-side environment variables and redeploy. For help, email ${CONTACT_EMAIL}.`,
    });
  }

  const model = process.env.OPENAI_MODEL || DEFAULT_MODEL;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  let upstream;
  let result;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        instructions: INSTRUCTIONS,
        input: parsed.messages,
        max_output_tokens: 500,
        store: false,
      }),
      signal: controller.signal,
    });
    result = await upstream.json();
  } catch (error) {
    const message = error.name === "AbortError"
      ? "The AI assistant took too long to respond. Please try again or email the studio."
      : "The AI assistant is temporarily unavailable. Please try again or email the studio.";
    return respond(res, error.name === "AbortError" ? 504 : 502, { error: `${message} (${CONTACT_EMAIL})` });
  } finally {
    clearTimeout(timeout);
  }

  if (!upstream.ok || !result || !Array.isArray(result.output)) {
    return respond(res, 502, {
      error: `The AI assistant could not answer right now. Please try again or email ${CONTACT_EMAIL}.`,
    });
  }

  const reply = result.output
    .flatMap((item) => Array.isArray(item.content) ? item.content : [])
    .filter((item) => item.type === "output_text" && typeof item.text === "string")
    .map((item) => item.text)
    .join("\n")
    .trim();

  if (!reply) {
    return respond(res, 502, {
      error: `The AI assistant returned no answer. Please try again or email ${CONTACT_EMAIL}.`,
    });
  }

  return respond(res, 200, { reply });
};
