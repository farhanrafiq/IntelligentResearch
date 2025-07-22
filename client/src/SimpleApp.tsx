import { useState } from 'react';

export default function SimpleApp() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: query.trim(),
          mode: 'research',
          aiModel: 'gpt-4o',
          thinkingEnabled: true,
          searchSources: 3,
          agentRole: 'researcher',
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setResult(data);
      } else {
        console.error('Search failed:', response.statusText);
        setResult({ error: 'Search failed. Please try again.' });
      }
    } catch (error) {
      console.error('Search error:', error);
      setResult({ error: 'Network error. Please check your connection.' });
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      backgroundColor: '#f9fafb',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    header: {
      backgroundColor: 'white',
      borderBottom: '1px solid #e5e7eb',
      padding: '1rem',
    },
    headerContent: {
      maxWidth: '1200px',
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      gap: '1.5rem',
    },
    logo: {
      width: '2rem',
      height: '2rem',
      backgroundColor: '#6366f1',
      borderRadius: '0.5rem',
    },
    title: {
      fontSize: '1.25rem',
      fontWeight: 'bold',
      color: '#111827',
      margin: 0,
    },
    main: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '2rem 1rem',
    },
    heroSection: {
      textAlign: 'center' as const,
      marginBottom: '3rem',
    },
    heroLogo: {
      width: '4rem',
      height: '4rem',
      backgroundColor: '#6366f1',
      borderRadius: '1rem',
      margin: '0 auto 1.5rem auto',
    },
    heroTitle: {
      fontSize: '3rem',
      fontWeight: 'bold',
      color: '#111827',
      margin: '0 0 1rem 0',
    },
    heroSubtitle: {
      fontSize: '1.125rem',
      color: '#6b7280',
      margin: '0 0 2rem 0',
    },
    searchContainer: {
      maxWidth: '48rem',
      margin: '0 auto 3rem auto',
      position: 'relative' as const,
    },
    searchInput: {
      width: '100%',
      height: '3.5rem',
      padding: '0 4rem 0 1rem',
      fontSize: '1.125rem',
      border: '1px solid #d1d5db',
      borderRadius: '0.75rem',
      outline: 'none',
      boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    },
    searchButton: {
      position: 'absolute' as const,
      right: '0.5rem',
      top: '50%',
      transform: 'translateY(-50%)',
      padding: '0.5rem 1rem',
      backgroundColor: '#3b82f6',
      color: 'white',
      border: 'none',
      borderRadius: '0.5rem',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: '500',
    },
    suggestions: {
      display: 'flex',
      flexWrap: 'wrap' as const,
      justifyContent: 'center',
      gap: '0.75rem',
      marginBottom: '3rem',
    },
    suggestionButton: {
      padding: '0.5rem 1rem',
      border: 'none',
      borderRadius: '1.5rem',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: '500',
      color: '#374151',
      transition: 'opacity 0.2s',
    },
    resultContainer: {
      display: 'grid',
      gridTemplateColumns: '1fr',
      gap: '1.5rem',
    },
    resultCard: {
      backgroundColor: 'white',
      padding: '1.5rem',
      borderRadius: '0.5rem',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      border: '1px solid #e5e7eb',
    },
    resetButton: {
      padding: '0.5rem 1.5rem',
      backgroundColor: 'white',
      color: '#374151',
      border: '1px solid #d1d5db',
      borderRadius: '0.5rem',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: '500',
      margin: '2rem auto',
      display: 'block',
    },
  };

  if (result && !result.error) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.headerContent}>
            <div style={styles.logo}></div>
            <h1 style={styles.title}>QuantaFONS AI</h1>
          </div>
        </div>
        
        <div style={styles.main}>
          <div style={styles.resultContainer}>
            {/* Query display */}
            <div style={styles.resultCard}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '600', margin: '0 0 0.5rem 0' }}>
                {result.data?.query || query}
              </h2>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
                {result.data?.metadata?.mode} mode • {result.data?.metadata?.sourceCount} sources • {result.data?.metadata?.searchTime}ms
              </p>
            </div>

            {/* Response */}
            <div style={styles.resultCard}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', margin: '0 0 1rem 0' }}>
                AI Response
              </h3>
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                {result.data?.response}
              </div>
            </div>

            {/* Sources */}
            {result.data?.sources && result.data.sources.length > 0 && (
              <div style={styles.resultCard}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: '600', margin: '0 0 1rem 0' }}>
                  Sources
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {result.data.sources.map((source: any, index: number) => (
                    <div key={index} style={{ borderLeft: '4px solid #3b82f6', paddingLeft: '1rem' }}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ 
                          fontSize: '0.875rem', 
                          fontWeight: '500', 
                          color: '#3b82f6',
                          textDecoration: 'none',
                          display: 'block',
                          marginBottom: '0.25rem'
                        }}
                      >
                        [{index + 1}] {source.title}
                      </a>
                      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0.25rem 0' }}>
                        {source.description}
                      </p>
                      <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                        {source.domain}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            style={styles.resetButton}
            onClick={() => {
              setResult(null);
              setQuery('');
            }}
          >
            New Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.logo}></div>
          <h1 style={styles.title}>QuantaFONS AI</h1>
        </div>
      </div>
      
      <div style={styles.main}>
        <div style={styles.heroSection}>
          <div style={styles.heroLogo}></div>
          <h1 style={styles.heroTitle}>Where knowledge begins</h1>
          <p style={styles.heroSubtitle}>
            Ask anything and get comprehensive AI-powered answers
          </p>
        </div>

        <div style={styles.searchContainer}>
          <input
            type="text"
            placeholder="Ask anything..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            style={styles.searchInput}
            onFocus={(e) => {
              e.target.style.borderColor = '#3b82f6';
              e.target.style.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.5)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#d1d5db';
              e.target.style.boxShadow = '0 1px 2px 0 rgba(0, 0, 0, 0.05)';
            }}
          />
          <button
            style={styles.searchButton}
            onClick={handleSearch}
            disabled={!query.trim() || loading}
            onMouseEnter={(e) => {
              if (!e.currentTarget.disabled) {
                e.currentTarget.style.backgroundColor = '#2563eb';
              }
            }}
            onMouseLeave={(e) => {
              if (!e.currentTarget.disabled) {
                e.currentTarget.style.backgroundColor = '#3b82f6';
              }
            }}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        <div style={styles.suggestions}>
          {[
            { label: 'Parenting', color: '#dbeafe' },
            { label: 'Perplexity 101', color: '#e9d5ff' },
            { label: 'Health', color: '#d1fae5' },
            { label: 'Fact Check', color: '#fed7aa' },
            { label: 'Analyze', color: '#fce7f3' },
          ].map((suggestion) => (
            <button
              key={suggestion.label}
              style={{
                ...styles.suggestionButton,
                backgroundColor: suggestion.color,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '0.8';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '1';
              }}
              onClick={() => {
                setQuery(suggestion.label);
              }}
            >
              {suggestion.label}
            </button>
          ))}
        </div>

        {loading && (
          <div style={{ textAlign: 'center', color: '#6b7280' }}>
            <p>🔍 Searching the web and analyzing results...</p>
          </div>
        )}

        {result?.error && (
          <div style={{
            ...styles.resultCard,
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#dc2626',
          }}>
            <p style={{ margin: 0 }}>Error: {result.error}</p>
          </div>
        )}

        <div style={{ 
          textAlign: 'center' as const, 
          marginTop: '3rem' 
        }}>
          <div style={{
            display: 'inline-block',
            padding: '1rem 1.5rem',
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '0.5rem',
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
          }}>
            <p style={{ 
              color: '#10b981', 
              fontSize: '0.875rem', 
              fontWeight: '500',
              margin: '0 0 0.5rem 0' 
            }}>
              ✓ Perplexity AI Clone Ready
            </p>
            <p style={{ 
              color: '#6b7280', 
              fontSize: '0.75rem',
              margin: 0
            }}>
              Backend API functional • Demo responses available • Ready for API keys
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}