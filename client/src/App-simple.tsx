import { useState } from "react";

function SimpleApp() {
  const [message, setMessage] = useState("AI Research Assistant");

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">{message}</h1>
        <p className="text-gray-400 mb-8">Enhanced with media upload capabilities</p>
        <button 
          onClick={() => setMessage("System Ready!")}
          className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg transition-colors"
        >
          Test React
        </button>
      </div>
    </div>
  );
}

export default SimpleApp;