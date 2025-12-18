import { Outlet, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import "../styles/style.css";
import { useState, useRef, useEffect } from "react";

function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "👋 Hi! I'm your Smart AI Shopping Assistant. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const chatRef = useRef(null);

  function toggleOpen() {
    setOpen((o) => !o);
  }

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  async function sendMessage() {
    if (!input.trim()) return;
    
    const userMessage = input;
    setMessages((prev) => [...prev, { from: "user", text: userMessage }]);
    setInput("");
    setLoading(true);

    try {
      const sessionToken = await window.shopify?.session?.getSessionToken?.();
      const headers = {
        "Content-Type": "application/json",
      };
      
      if (sessionToken) {
        headers["Authorization"] = `Bearer ${sessionToken}`;
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: userMessage,
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error("Chat error response:", res.status, errorData);
        setMessages((prev) => [...prev, { from: "bot", text: `Error: ${errorData.error || "Request failed"}` }]);
        return;
      }

      const data = await res.json();
      console.log("Chat response data:", data);
      
      if (data.success) {
        setMessages((prev) => [...prev, { from: "bot", text: data.data.reply }]);
      } else {
        setMessages((prev) => [...prev, { from: "bot", text: `Error: ${data.error || "Something went wrong"}` }]);
      }

    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [...prev, { from: "bot", text: "Server error!" }]);

    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button className="chatbot-floating-btn" onClick={toggleOpen}>
        💬
      </button>

      <div className={`chatbot-widget ${open ? "open" : ""}`}>
        <div className="chatbot-card">

          <div className="chatbot-header">
            <div className="chatbot-brand">
              <div className="chatbot-logo">🤖</div>
              <div className="chatbot-title">Smart AI Assistant</div>
            </div>
            <button className="chatbot-close" onClick={toggleOpen}>✕</button>
          </div>

          <div className="chatbot-body">

            <div className="chatbot-options">
              <button className="chatbot-option-btn"
                onClick={() => setInput("Recommend products")}>
                🛒 Recommend products
              </button>

              <button className="chatbot-option-btn"
                onClick={() => setInput("Track my order")}>
                📦 Track my order
              </button>

              <button className="chatbot-option-btn"
                onClick={() => setInput("Show FAQs")}>
                ❓ FAQs
              </button>
            </div>

            <div className="chatbot-chat-box" ref={chatRef}>
              {messages.map((msg, i) => (
                <div className={`chatbot-msg ${msg.from}`} key={i}>
                  {msg.from === "user" ? `You: ${msg.text}` : `AI:${msg.text}`}
                </div>
              ))}

              {loading && (
                <div className="chatbot-msg bot">⏳ Thinking...</div>
              )}
            </div>

            <div className="chatbot-input-area">
              <input
                className="chatbot-input"
                placeholder="Type your message…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              />
              <button className="chatbot-send" onClick={sendMessage}>➤</button>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <>
      <ChatbotWidget />
      <Outlet />
    </>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
