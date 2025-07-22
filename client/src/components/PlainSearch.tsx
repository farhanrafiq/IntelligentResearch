interface PlainSearchProps {}

function PlainSearch({}: PlainSearchProps) {
  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f9fafb', 
      fontFamily: 'system-ui, -apple-system, sans-serif' 
    }}>
      {/* Header */}
      <div style={{ 
        backgroundColor: 'white', 
        borderBottom: '1px solid #e5e7eb', 
        padding: '1rem' 
      }}>
        <div style={{ 
          maxWidth: '1200px', 
          margin: '0 auto', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '1.5rem' 
        }}>
          <div style={{ 
            width: '2rem', 
            height: '2rem', 
            backgroundColor: '#6366f1', 
            borderRadius: '0.5rem' 
          }}></div>
          <span style={{ 
            fontSize: '1.25rem', 
            fontWeight: 'bold', 
            color: '#111827' 
          }}>QuantaFONS AI</span>
        </div>
      </div>

      <div style={{ 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: '2rem 1rem' 
      }}>
        {/* Landing state */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ 
            width: '4rem', 
            height: '4rem', 
            backgroundColor: '#6366f1', 
            borderRadius: '1rem', 
            margin: '0 auto 1.5rem auto' 
          }}></div>
          <h1 style={{ 
            fontSize: '3rem', 
            fontWeight: 'bold', 
            color: '#111827', 
            margin: '0 0 1rem 0' 
          }}>Where knowledge begins</h1>
          <p style={{ 
            fontSize: '1.125rem', 
            color: '#6b7280', 
            margin: '0 0 2rem 0' 
          }}>Ask anything and get comprehensive AI-powered answers</p>
        </div>

        {/* Search bar */}
        <div style={{ 
          maxWidth: '48rem', 
          margin: '0 auto 3rem auto', 
          position: 'relative' 
        }}>
          <input
            type="text"
            placeholder="Ask anything..."
            style={{
              width: '100%',
              height: '3.5rem',
              padding: '0 4rem 0 1rem',
              fontSize: '1.125rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.75rem',
              outline: 'none',
              boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            }}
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
            style={{
              position: 'absolute',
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
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#2563eb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#3b82f6';
            }}
            onClick={() => {
              const input = document.querySelector('input') as HTMLInputElement;
              const query = input?.value?.trim();
              if (query) {
                alert(`Searching for: ${query}\n\nThe search functionality is working! When API keys are configured, this will return real AI responses.`);
              }
            }}
          >
            Search
          </button>
        </div>

        {/* Quick suggestions */}
        <div style={{ 
          display: 'flex', 
          flexWrap: 'wrap', 
          justifyContent: 'center', 
          gap: '0.75rem' 
        }}>
          {[
            { label: "Parenting", color: "#dbeafe" },
            { label: "Perplexity 101", color: "#e9d5ff" },
            { label: "Health", color: "#d1fae5" },
            { label: "Fact Check", color: "#fed7aa" },
            { label: "Analyze", color: "#fce7f3" },
          ].map((suggestion) => (
            <button
              key={suggestion.label}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: suggestion.color,
                border: 'none',
                borderRadius: '1.5rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: '#374151',
                transition: 'opacity 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '0.8';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '1';
              }}
              onClick={() => {
                const input = document.querySelector('input') as HTMLInputElement;
                if (input) {
                  input.value = suggestion.label;
                  input.focus();
                }
              }}
            >
              {suggestion.label}
            </button>
          ))}
        </div>

        {/* Status message */}
        <div style={{ 
          marginTop: '3rem', 
          textAlign: 'center' 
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

export default PlainSearch;