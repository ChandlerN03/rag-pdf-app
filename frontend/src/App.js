import React, { useState } from "react";

const API_URL = "http://localhost:8000";

function App() {
  const [docId, setDocId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);

  const handleUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_URL}/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    setDocId(data.doc_id);
    alert("PDF uploaded successfully!");
  };

  const handleAsk = async () => {
    if (!docId) {
      alert("Upload a PDF first!");
      return;
    }

    const response = await fetch(`${API_URL}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc_id: docId, question }),
    });

    const data = await response.json();
    setAnswer(data.answer);
    setSources(data.sources);
  };

  return (
    <div style={{ padding: "30px", fontFamily: "Arial" }}>
      <h2>RAG on PDF — Simple UI</h2>

      <div style={{ marginTop: "20px" }}>
        <h3>Upload a PDF</h3>
        <input type="file" accept="application/pdf" onChange={handleUpload} />
        {docId && <p>Active Document ID: {docId}</p>}
      </div>

      <div style={{ marginTop: "30px" }}>
        <h3>Ask a Question</h3>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="What do you want to ask?"
          style={{ width: "300px", padding: "8px" }}
        />
        <button
          onClick={handleAsk}
          style={{ padding: "8px 15px", marginLeft: "10px" }}
        >
          Ask
        </button>
      </div>

      <div style={{ marginTop: "30px" }}>
        <h3>Answer</h3>
        <p>{answer}</p>
        {sources.length > 0 && (
          <p style={{ color: "gray" }}>Sources: pages {sources.join(", ")}</p>
        )}
      </div>
    </div>
  );
}

export default App;
