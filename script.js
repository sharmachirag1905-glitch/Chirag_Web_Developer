const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
      primaryNav.classList.remove("is-open");
    }
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const chatLauncher = document.createElement("button");
chatLauncher.type = "button";
chatLauncher.className = `robot${reducedMotion ? " robot--still" : ""}`;
chatLauncher.setAttribute("aria-label", "Open Veltrix AI chat");
chatLauncher.setAttribute("aria-controls", "chat-panel");
chatLauncher.setAttribute("aria-expanded", "false");
chatLauncher.innerHTML = `
  <span class="robot__antenna"><i></i></span>
  <span class="robot__head"><i class="robot__eye robot__eye--one"></i><i class="robot__eye robot__eye--two"></i><i class="robot__mouth"></i></span>
  <span class="robot__neck"></span>
  <span class="robot__body"><i class="robot__core"></i><i class="robot__body-mark">V</i></span>
  <span class="robot__arm robot__arm--right"><i></i><b></b></span>
  <span class="robot__arm robot__arm--left"><i></i><b></b></span>
  <span class="robot__leg robot__leg--one"></span><span class="robot__leg robot__leg--two"></span>
`;
document.body.append(chatLauncher);

const chatPanel = document.createElement("section");
chatPanel.className = "chat-panel";
chatPanel.id = "chat-panel";
chatPanel.setAttribute("role", "dialog");
chatPanel.setAttribute("aria-modal", "false");
chatPanel.setAttribute("aria-labelledby", "chat-title");
chatPanel.hidden = true;
chatPanel.innerHTML = `
  <header class="chat-header">
    <div><p class="eyebrow">VELTRIX WEB SYSTEMS</p><h2 id="chat-title">Website assistant</h2></div>
    <button class="chat-close" type="button" aria-label="Close chat">×</button>
  </header>
  <p class="chat-intro">Ask about our web design, development, or booking a conversation. AI replies require the studio to configure its server.</p>
  <div class="chat-log" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation"></div>
  <p class="chat-status" role="status" aria-live="polite"></p>
  <form class="chat-form">
    <label class="chat-input-label" for="chat-input">Your message</label>
    <textarea id="chat-input" name="message" rows="2" maxlength="1600" placeholder="How can we help?" required></textarea>
    <div class="chat-form-footer"><span>AI can make mistakes. Please verify important details.</span><button class="chat-send" type="submit">Send <span aria-hidden="true">↗</span></button></div>
  </form>
`;
document.body.append(chatPanel);

const chatClose = chatPanel.querySelector(".chat-close");
const chatForm = chatPanel.querySelector(".chat-form");
const chatInput = chatPanel.querySelector("#chat-input");
const chatLog = chatPanel.querySelector(".chat-log");
const chatStatus = chatPanel.querySelector(".chat-status");
const chatSend = chatPanel.querySelector(".chat-send");
const chatHistory = [];
const staticChatMessage = `AI chat is not enabled on this static GitHub Pages site. Host on Vercel and set OPENAI_API_KEY to activate it. For help, email chirag.sharma24009@gmail.com.`;

function setChatOpen(isOpen) {
  chatPanel.hidden = !isOpen;
  chatLauncher.setAttribute("aria-expanded", String(isOpen));
  chatLauncher.setAttribute("aria-label", isOpen ? "Close Veltrix AI chat" : "Open Veltrix AI chat");
  if (isOpen) {
    if (window.VELTRIX_CHAT_STATIC_HOST) {
      chatStatus.textContent = staticChatMessage;
      chatStatus.classList.add("chat-status--error");
    }
    chatInput.focus();
  }
  else chatLauncher.focus();
}

function appendChatMessage(role, content) {
  const message = document.createElement("article");
  message.className = `chat-message chat-message--${role}`;
  const author = document.createElement("span");
  author.className = "chat-message-author";
  author.textContent = role === "assistant" ? "VELTRIX AI" : "YOU";
  const text = document.createElement("p");
  text.textContent = content;
  message.append(author, text);
  chatLog.append(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

chatLauncher.addEventListener("click", () => {
  setChatOpen(chatPanel.hidden);
});

chatClose.addEventListener("click", () => setChatOpen(false));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !chatPanel.hidden) setChatOpen(false);
});

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = chatInput.value.trim();
  if (!content || content.length > 1600) return;

  if (window.VELTRIX_CHAT_STATIC_HOST) {
    appendChatMessage("user", content);
    chatInput.value = "";
    chatStatus.textContent = staticChatMessage;
    chatStatus.classList.add("chat-status--error");
    return;
  }

  chatStatus.textContent = "Connecting to the Veltrix assistant…";
  chatStatus.classList.remove("chat-status--error");
  chatSend.disabled = true;
  chatInput.disabled = true;
  appendChatMessage("user", content);
  chatInput.value = "";

  const messages = [...chatHistory, { role: "user", content }].slice(-12);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ messages }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || typeof result.reply !== "string" || !result.reply.trim()) {
      throw new Error(result.error || "The assistant is unavailable. Please email chirag.sharma24009@gmail.com.");
    }

    appendChatMessage("assistant", result.reply.trim());
    chatHistory.push({ role: "user", content }, { role: "assistant", content: result.reply.trim() });
    if (chatHistory.length > 12) chatHistory.splice(0, chatHistory.length - 12);
    chatStatus.textContent = "";
  } catch (error) {
    chatStatus.textContent = error.message || "The assistant is unavailable. Please email chirag.sharma24009@gmail.com.";
    chatStatus.classList.add("chat-status--error");
  } finally {
    chatSend.disabled = false;
    chatInput.disabled = false;
    if (!chatPanel.hidden) chatInput.focus();
  }
});

const appointmentForm = document.querySelector("#appointment-form");
const formStatus = document.querySelector("#form-status");

if (appointmentForm && formStatus) {
  appointmentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const accessKey = (window.WEB3FORMS_ACCESS_KEY || "").trim();

    if (!accessKey || accessKey === "YOUR_ACCESS_KEY") {
      formStatus.textContent = "The appointment form is not connected yet. Please email chirag.sharma24009@gmail.com or check back after the studio configures its Web3Forms access key.";
      formStatus.classList.add("form-status--error");
      return;
    }

    const submitButton = appointmentForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.innerHTML;
    const payload = Object.fromEntries(new FormData(appointmentForm).entries());
    payload.access_key = accessKey;
    payload.subject = "New Veltrix Web Systems appointment request";
    payload.from_name = "Veltrix Web Systems website";
    payload.botcheck = payload.botcheck || "";

    submitButton.disabled = true;
    submitButton.textContent = "Sending request…";
    formStatus.textContent = "";
    formStatus.classList.remove("form-status--error", "form-status--success");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "The form could not be sent. Please try again or email the studio directly.");
      }

      appointmentForm.reset();
      formStatus.textContent = "Thanks—your appointment request has been sent. We’ll be in touch soon.";
      formStatus.classList.add("form-status--success");
    } catch (error) {
      formStatus.textContent = error.message || "Something went wrong. Please try again or email chirag.sharma24009@gmail.com.";
      formStatus.classList.add("form-status--error");
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = originalButtonText;
    }
  });
}
