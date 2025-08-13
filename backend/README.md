# Q-Eli S1 Normal Mode (Replit)

A backend-only implementation of Q-Eli S1 that provides intelligent web search, content analysis, and reasoning capabilities without requiring API keys.

## Features

- **Web Search**: Uses DuckDuckGo for open web search (no API keys required)
- **Content Fetching**: Downloads and analyzes actual web page content
- **Hybrid Ranking**: Combines BM25 and semantic embeddings for relevance
- **Abstractive Summarization**: Uses DistilBART for content synthesis
- **Mathematical Reasoning**: Solves equations using SymPy
- **Logical Analysis**: Evaluates arguments and identifies fallacies
- **Confidence Scoring**: Assesses source quality and agreement

## Installation

```bash
pip install -r backend/requirements.txt
```

## Running the Server

```bash
uvicorn backend.main:app --port 8000 --reload
```

## API Endpoints

### Health Check
```bash
curl http://127.0.0.1:8000/qf-core/health
```

### Ask Question (Normal Mode)
```bash
curl -X POST http://127.0.0.1:8000/qf-core/ask \
  -H 'Content-Type: application/json' \
  -d '{"query":"Summarize the main idea of reinforcement learning in 5 bullets, with short citations."}'
```

## Response Format

All responses return HTTP 200 with this JSON structure:

```json
{
  "answer": "string",               // Main answer text
  "bullets": ["..."],               // 3-7 key points
  "sources": [                      // Top 3-6 sources
    {"title":"", "url":"", "snippet":""}
  ],
  "reasoning_summary": "string",    // 1-2 sentence summary
  "confidence": 0.0,                // 0-1 confidence score
  "error": null                     // Error message if any
}
```

## Query Types

### Research Queries
General information seeking queries get comprehensive answers with sources.

### Mathematical Queries
Equations and calculations are solved step-by-step using SymPy.

### Logical Queries
Arguments are analyzed for validity and potential fallacies.

### Conversational Queries
Simple greetings and interactions get friendly responses.

## Configuration

Edit `backend/config/normal_mode.json` to adjust:
- Search result count
- Timeout values
- Model selections
- Ranking weights
- Chunk sizes

## Testing

```bash
# Run all tests
python backend/tests/test_health.py
python backend/tests/test_normal_mode.py
```

## Architecture

1. **Intent Detection**: Classifies query type
2. **Web Search**: DuckDuckGo search without API keys
3. **Content Fetching**: Downloads HTML with timeout limits
4. **Text Extraction**: Uses Trafilatura with BeautifulSoup fallback
5. **Chunk Ranking**: Hybrid BM25 + embeddings scoring
6. **Summarization**: DistilBART for abstractive summaries
7. **Reasoning**: SymPy for math, rule-based for logic
8. **Composition**: Structured answer generation
9. **Redaction**: Removes internal thoughts
10. **Confidence**: Multi-factor scoring

## Models Used

- **Embeddings**: all-MiniLM-L6-v2 (sentence-transformers)
- **Summarization**: sshleifer/distilbart-cnn-12-6
- **Math**: SymPy symbolic computation
- **Search**: DuckDuckGo (no API required)

## Performance

- Total pipeline: <30 seconds
- Search/fetch: <20 seconds
- Summarization: <6 seconds
- CPU-friendly models only

## Error Handling

- Never returns HTTP 500
- Graceful degradation on failures
- Always returns valid JSON structure
- Timeout protection at each stage

## Privacy

- No PII logging
- No API keys required
- Local model inference
- No external dependencies for core logic