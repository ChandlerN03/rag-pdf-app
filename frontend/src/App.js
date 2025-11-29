import React, { useState, useRef, useEffect } from "react";
import "./globalStyles.css";

const API_URL = "http://localhost:8000";

function App() {
  const [docId, setDocId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      setDocId(data.doc_id);
      
      setMessages([
        ...messages,
        {
          type: "system",
          content: `📄 PDF uploaded successfully: ${file.name}`,
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } catch (error) {
      setMessages([
        ...messages,
        {
          type: "system",
          content: "❌ Error uploading PDF. Please try again.",
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    
    if (!question.trim()) return;

    if (!docId) {
      setMessages([
        ...messages,
        {
          type: "system",
          content: "⚠️ Please upload a PDF document first before asking questions.",
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
      return;
    }

    const userMessage = {
      type: "user",
      content: question,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages([...messages, userMessage]);
    setQuestion("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: docId, question }),
      });

      const data = await response.json();

      const assistantMessage = {
        type: "assistant",
        content: data.answer,
        sources: data.sources,
        timestamp: new Date().toLocaleTimeString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        type: "system",
        content: "❌ Error getting response. Please try again.",
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAsk(e);
    }
  };

  const handleClearConversation = () => {
    setMessages([]);
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="app-title">📚 IntelBot</h1>
          <p className="app-subtitle">RAG on PDF</p>
        </div>
        
        <div className="upload-section">
          <h3 className="section-title">Upload Document</h3>
          <label className="file-upload-label">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleUpload}
              className="file-input"
            />
            <span className="file-upload-button">Choose PDF File</span>
          </label>
          {docId && (
            <div className="doc-status">
              <span className="status-indicator"></span>
              <span className="status-text">Document loaded</span>
            </div>
          )}
        </div>

        {messages.length > 0 && (
          <button className="clear-button" onClick={handleClearConversation}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
              <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4L4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
            </svg>
            Clear Conversation
          </button>
        )}

        <div className="info-section">
          <p className="info-text">
            Upload a PDF document and ask questions about its content. 
            The AI will provide answers based on the document.
          </p>
        </div>
      </div>

      <div className="chat-container">
        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💭</div>
              <h2 className="empty-title">Start a conversation</h2>
              <p className="empty-text">
                Upload a PDF document and ask questions to get started
              </p>
            </div>
          ) : (
            <div className="messages-list">
              {messages.map((message, index) => (
                <div key={index} className={`message message-${message.type}`}>
                  <div className="message-header">
                    <span className="message-sender">
                      {message.type === "user"
                        ? "You"
                        : message.type === "assistant"
                        ? "Assistant"
                        : "System"}
                    </span>
                    <span className="message-time">{message.timestamp}</span>
                  </div>
                  <div className="message-content">{message.content}</div>
                  {message.sources && message.sources.length > 0 && (
                    <div className="message-sources">
                      <span className="sources-label">📎 Sources:</span>
                      <span className="sources-text">
                        Pages {message.sources.join(", ")}
                      </span>
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="message message-assistant">
                  <div className="message-header">
                    <span className="message-sender">Assistant</span>
                  </div>
                  <div className="message-content">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="input-container">
          <form onSubmit={handleAsk} className="input-form">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question about your document..."
              className="message-input"
              rows="1"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="send-button"
              disabled={isLoading || !question.trim()}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M2 10L18 2L10 18L8 11L2 10Z" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default App;
