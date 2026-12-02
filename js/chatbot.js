document.addEventListener("DOMContentLoaded", () => {
  const widgetHTML = `
    <button id="ai-toggle" class="ai-widget-btn">🤖 Ask Baker AI</button>
    <div id="ai-window" class="ai-chat-window">
      <div class="ai-chat-header">
        <span>Panadero AI Assistant</span>
        <button id="ai-close" style="background:none;border:none;color:#fff;cursor:pointer;">✕</button>
      </div>
      <div id="ai-messages" class="ai-messages">
        <div class="msg-bot">Kumusta! 👋 I'm your Panadero Pro AI Assistant. Ask me about bakery tool recommendations, sourdough ratios, or GCash checkout!</div>
      </div>
      <form id="ai-form" class="ai-input-row">
        <input type="text" id="ai-input" placeholder="Ask about tools, prices, GCash..." required />
        <button type="submit">Send</button>
      </form>
    </div>
  `;
  document.body.insertAdjacentHTML("beforeend", widgetHTML);

  const toggleBtn = document.getElementById("ai-toggle");
  const closeBtn = document.getElementById("ai-close");
  const chatWin = document.getElementById("ai-window");
  const form = document.getElementById("ai-form");
  const input = document.getElementById("ai-input");
  const messages = document.getElementById("ai-messages");

  toggleBtn.addEventListener("click", () => chatWin.classList.toggle("open"));
  closeBtn.addEventListener("click", () => chatWin.classList.remove("open"));

  function addMessage(text, sender) {
    const div = document.createElement("div");
    div.className = sender === "user" ? "msg-user" : "msg-bot";
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function getBotReply(query) {
    const q = query.toLowerCase();
    if (q.includes("gcash") || q.includes("pay") || q.includes("payment")) {
      return "We accept secure GCash payments! Open your Cart, send the exact PHP total to J... Ch.... T.....o, and enter your GCash Reference Number to confirm your order.";
    }
    if (q.includes("sourdough") || q.includes("bread")) {
      return "For sourdough, I recommend our Rattan Banneton Basket (₱680), Stainless Bench Scraper (₱320), and Walnut Bread Lame (₱350).";
    }
    if (q.includes("cake") || q.includes("frosting") || q.includes("decorat")) {
      return "Check out our 12-Inch Revolving Aluminum Cake Turntable (₱1,250) and 24-Piece Stainless Piping Set (₱540).";
    }
    if (q.includes("mixer")) {
      return "Our Heavy-Duty 5L Planetary Stand Mixer is ₱8,450 and comes with a dough hook, flat beater, and whisk.";
    }
    if (q.includes("delivery") || q.includes("shipping")) {
      return "We ship nationwide across Luzon, Visayas, and Mindanao from our Tagum City hub within 2–5 business days.";
    }
    return "I can help you pick the right baking equipment, check PHP prices, or guide you through GCash payment. What are you baking today?";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const userText = input.value.trim();
    if (!userText) return;
    addMessage(userText, "user");
    input.value = "";
    setTimeout(() => addMessage(getBotReply(userText), "bot"), 350);
  });
});
