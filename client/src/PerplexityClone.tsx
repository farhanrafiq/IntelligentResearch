import { useState, useEffect } from 'react';
import quantaFonsLogo from "@assets/logo qf_1753142366223.png";

interface SearchSource {
  title: string;
  url: string;
  description: string;
  domain: string;
  date?: string;
}

interface SearchResult {
  query: string;
  response: string;
  sources: SearchSource[];
  reasoning?: string[];
  metadata: {
    model: string;
    mode: string;
    searchTime: number;
    sourceCount: number;
    timestamp: string;
  };
}

interface SearchHistory {
  id: number;
  query: string;
  mode: string;
  timestamp: string;
  response: string;
  sources: SearchSource[];
}

export default function PerplexityClone() {
  const [query, setQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'research' | 'summary' | 'eli5'>('research');
  const [aiModel, setAiModel] = useState('gpt-4o');
  const [currentResult, setCurrentResult] = useState<SearchResult | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thinkingEnabled, setThinkingEnabled] = useState(true);
  const [searchSources, setSearchSources] = useState(3);

  const quickSuggestions = [
    { label: "Parenting", color: "bg-blue-100 text-blue-800", query: "What are effective parenting strategies for teenagers?" },
    { label: "Perplexity 101", color: "bg-purple-100 text-purple-800", query: "How does Perplexity AI work compared to ChatGPT?" },
    { label: "Health", color: "bg-green-100 text-green-800", query: "What are the latest health trends for 2025?" },
    { label: "Fact Check", color: "bg-orange-100 text-orange-800", query: "Fact check recent climate change statistics" },
    { label: "Analyze", color: "bg-pink-100 text-pink-800", query: "Analyze the impact of AI on job markets" },
  ];

  // Load search history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('quantafons-history');
    if (saved) {
      setSearchHistory(JSON.parse(saved));
    }
  }, []);

  const handleSearch = async (searchQuery?: string) => {
    const finalQuery = searchQuery || query;
    if (!finalQuery.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: finalQuery.trim(),
          mode: searchMode,
          aiModel,
          thinkingEnabled,
          searchSources,
          agentRole: 'researcher',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentResult(data.data);
        
        // Add to history
        const historyItem: SearchHistory = {
          id: Date.now(),
          query: finalQuery,
          mode: searchMode,
          timestamp: new Date().toISOString(),
          response: data.data.response,
          sources: data.data.sources,
        };
        
        const newHistory = [historyItem, ...searchHistory.slice(0, 19)]; // Keep last 20
        setSearchHistory(newHistory);
        localStorage.setItem('quantafons-history', JSON.stringify(newHistory));
      } else {
        setError('Search failed. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceSearch = () => {
    if (!isListening && 'webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setQuery(transcript);
        handleSearch(transcript);
      };

      recognition.start();
    }
  };

  const exportToPDF = () => {
    if (!currentResult) return;
    
    const content = `
# ${currentResult.query}

## AI Response
${currentResult.response}

## Sources
${currentResult.sources.map((source, i) => `${i + 1}. ${source.title}\n   ${source.url}\n   ${source.description}\n`).join('\n')}

## Metadata
- Model: ${currentResult.metadata.model}
- Mode: ${currentResult.metadata.mode}
- Search Time: ${currentResult.metadata.searchTime}ms
- Sources: ${currentResult.metadata.sourceCount}
- Generated: ${new Date(currentResult.metadata.timestamp).toLocaleString()}
`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quantafons-${currentResult.query.slice(0, 30)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    if (!currentResult) return;
    
    const text = `${currentResult.query}\n\n${currentResult.response}\n\nSources:\n${currentResult.sources.map((s, i) => `${i + 1}. ${s.title} - ${s.url}`).join('\n')}`;
    navigator.clipboard.writeText(text);
  };

  if (!currentResult) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <img src={quantaFonsLogo} alt="QuantaFONS" className="h-8 w-8" />
                <span className="text-xl font-bold text-gray-900">QuantaFONS</span>
              </div>
              
              <div className="flex items-center space-x-4">
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowHistory(!showHistory)}
                >
                  📚 Library
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowSettings(!showSettings)}
                >
                  ⚙️ Settings
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Landing state */}
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <div className="flex justify-center">
                <img src={quantaFonsLogo} alt="QuantaFONS" className="h-16 w-16" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900">Where knowledge begins</h1>
              <p className="text-lg text-gray-600">Ask anything and get comprehensive AI-powered answers with citations</p>
            </div>

            {/* Main search bar */}
            <div className="max-w-2xl mx-auto">
              <div className="relative">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  placeholder="Ask anything..."
                  className="w-full h-14 px-4 pr-20 text-lg border rounded-xl shadow-sm input"
                />
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                  <button
                    onClick={handleVoiceSearch}
                    className={`btn btn-secondary ${isListening ? 'text-red-500' : 'text-gray-400'}`}
                    title="Voice search"
                  >
                    🎤
                  </button>
                  <button
                    onClick={() => handleSearch()}
                    disabled={!query.trim() || loading}
                    className="btn btn-primary"
                  >
                    {loading ? '🔍' : '🔍'}
                  </button>
                </div>
              </div>

              {/* Search modes */}
              <div className="flex justify-center space-x-2 mt-4">
                <div className="flex bg-white rounded-lg p-1 shadow-sm border">
                  {(['research', 'summary', 'eli5'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setSearchMode(mode)}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                        searchMode === mode
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {mode === 'research' ? 'Research' : mode === 'summary' ? 'Summary' : 'Simple'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick suggestions */}
            <div className="space-y-4">
              <div className="flex flex-wrap justify-center gap-3">
                {quickSuggestions.map((suggestion) => (
                  <span
                    key={suggestion.label}
                    className={`badge ${suggestion.color}`}
                    onClick={() => handleSearch(suggestion.query)}
                  >
                    {suggestion.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Status */}
            <div className="text-center">
              <div className="inline-block card max-w-md">
                <p className="text-green-600 font-semibold mb-2">✓ Perplexity AI Clone Ready</p>
                <p className="text-gray-600 text-sm">
                  Full web search integration • AI-powered responses • Citation system • Voice search
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* History Sidebar */}
        {showHistory && (
          <div className="fixed inset-0 z-50 flex">
            <div className="bg-black bg-opacity-50 flex-1" onClick={() => setShowHistory(false)} />
            <div className="bg-white w-80 h-full overflow-y-auto">
              <div className="p-4 border-b">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Search History</h3>
                  <button onClick={() => setShowHistory(false)}>✕</button>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {searchHistory.map((item) => (
                  <div key={item.id} className="card cursor-pointer" onClick={() => {
                    setQuery(item.query);
                    setShowHistory(false);
                  }}>
                    <p className="font-medium text-sm line-clamp-2">{item.query}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(item.timestamp).toLocaleDateString()} • {item.mode}
                    </p>
                  </div>
                ))}
                {searchHistory.length === 0 && (
                  <p className="text-gray-500 text-center">No search history yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Settings Panel */}
        {showSettings && (
          <div className="fixed inset-0 z-50 flex">
            <div className="bg-black bg-opacity-50 flex-1" onClick={() => setShowSettings(false)} />
            <div className="bg-white w-80 h-full overflow-y-auto">
              <div className="p-4 border-b">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Settings</h3>
                  <button onClick={() => setShowSettings(false)}>✕</button>
                </div>
              </div>
              <div className="p-4 space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">AI Model</label>
                  <select
                    value={aiModel}
                    onChange={(e) => setAiModel(e.target.value)}
                    className="w-full input"
                  >
                    <option value="gpt-4o">GPT-4o (Recommended)</option>
                    <option value="gpt-4">GPT-4</option>
                    <option value="claude-3">Claude 3</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Search Sources</label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={searchSources}
                    onChange={(e) => setSearchSources(parseInt(e.target.value))}
                    className="w-full"
                  />
                  <span className="text-sm text-gray-500">{searchSources} sources</span>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={thinkingEnabled}
                      onChange={(e) => setThinkingEnabled(e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">Enable reasoning display</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="fixed bottom-4 right-4 bg-white p-4 rounded-lg shadow-lg">
            <div className="flex items-center space-x-2">
              <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
              <span className="text-sm">🔍 Searching and analyzing...</span>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg max-w-md">
            <div className="font-medium">Search Error</div>
            <div className="text-sm mt-1">{error}</div>
            <button
              onClick={() => setError(null)}
              className="text-xs underline mt-2"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    );
  }

  // Results view
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <img src={quantaFonsLogo} alt="QuantaFONS" className="h-8 w-8" />
              <span className="text-xl font-bold text-gray-900">QuantaFONS</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <button className="btn btn-secondary" onClick={copyToClipboard}>
                📋 Copy
              </button>
              <button className="btn btn-secondary" onClick={exportToPDF}>
                📄 Export
              </button>
              <button className="btn btn-secondary" onClick={() => navigator.share?.({
                title: currentResult.query,
                text: currentResult.response,
                url: window.location.href
              })}>
                🔗 Share
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Query display */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-2">{currentResult.query}</h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>{currentResult.metadata.mode} mode</span>
                <span>•</span>
                <span>{currentResult.metadata.sourceCount} sources</span>
                <span>•</span>
                <span>{currentResult.metadata.searchTime}ms</span>
                <span>•</span>
                <span>{new Date(currentResult.metadata.timestamp).toLocaleString()}</span>
              </div>
            </div>

            {/* AI Response */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">AI Response</h3>
                <span className="text-sm text-gray-500">{currentResult.metadata.model}</span>
              </div>
              
              <div className="prose max-w-none whitespace-pre-wrap">
                {currentResult.response}
              </div>

              {/* Reasoning (if enabled) */}
              {thinkingEnabled && currentResult.reasoning && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">🧠 Reasoning Process</h4>
                  <div className="space-y-2">
                    {currentResult.reasoning.map((step, index) => (
                      <div key={index} className="text-sm text-gray-700">
                        {index + 1}. {step}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Sources */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Sources</h3>
              <div className="space-y-4">
                {currentResult.sources.map((source, index) => (
                  <div key={index} className="border-l-4 border-blue-500 pl-4">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-blue-600 hover:text-blue-800 line-clamp-2"
                    >
                      [{index + 1}] {source.title}
                    </a>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                      {source.description}
                    </p>
                    <div className="flex items-center mt-2 text-xs text-gray-400">
                      <span>{source.domain}</span>
                      {source.date && (
                        <>
                          <span className="mx-1">•</span>
                          <span>{new Date(source.date).toLocaleDateString()}</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Follow-up search */}
            <div className="card">
              <h4 className="font-medium mb-3">Ask a follow-up</h4>
              <div className="relative">
                <input
                  placeholder="Follow up question..."
                  className="w-full input pr-10"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      const input = e.target as HTMLInputElement;
                      if (input.value.trim()) {
                        handleSearch(input.value);
                        input.value = "";
                      }
                    }
                  }}
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  🔍
                </div>
              </div>

              {/* Related queries */}
              <div className="mt-4 space-y-2">
                <p className="text-xs text-gray-500">Related:</p>
                {[
                  `What are the implications of "${currentResult.query}"?`,
                  `How does this compare to other approaches?`,
                  `What are the latest developments in this area?`
                ].map((relatedQuery, index) => (
                  <button
                    key={index}
                    onClick={() => handleSearch(relatedQuery)}
                    className="block w-full text-left text-xs text-blue-600 hover:text-blue-800 p-2 bg-blue-50 rounded"
                  >
                    {relatedQuery}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* New search button */}
        <div className="text-center mt-8">
          <button
            onClick={() => {
              setCurrentResult(null);
              setQuery("");
            }}
            className="btn btn-secondary"
          >
            ← New Search
          </button>
        </div>
      </div>
    </div>
  );
}