# Q-Eli S1 Normal Mode - Production Backend

## Overview

Production-ready backend for Q-Eli S1 that provides:
- Key-less web search using DuckDuckGo
- Six specialized agents (Researcher, Strategist, Evaluator, UX/UI, Developer, Creative)
- Advanced cognitive capabilities (self-critique, worldview simulation, ethics sliders)
- Replayable reasoning timeline
- Scheduled autonomy with local job scheduler
- Answer-first responses for definitional queries
- No self-introduction unless explicitly asked

## Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Start the backend
uvicorn backend.main:app --port 8000

# Health check
curl http://127.0.0.1:8000/qf-core/health

# Ask a question
curl -X POST http://127.0.0.1:8000/qf-core/ask \
  -H 'Content-Type: application/json' \
  -d '{"query":"what is artificial intelligence?"}'
```

## API Endpoints

### POST /qf-core/ask

Main query endpoint with agent orchestration.

Request:
```json
{
  "query": "string",
  "roles": ["researcher", "strategist"],
  "worldview": "scientific",
  "sliders": {
    "ethics": 0.5,
    "emotion": 0.5,
    "aggression": 0.3,
    "logic_depth": 0.7
  }
}
```

Response:
```json
{
  "answer": "Direct answer first...",
  "bullets": ["Key point 1", "Key point 2"],
  "sources": [{"title": "...", "url": "...", "snippet": "..."}],
  "reasoning_summary": "Brief reasoning explanation",
  "confidence": 0.75,
  "replay_timeline": [{"stage": "search", "note": "..."}],
  "bias_disclosure": "Note about any detected bias",
  "used_roles": ["researcher", "strategist"],
  "error": null
}
```

### GET /qf-core/health

Health check endpoint.

Response:
```json
{
  "status": "ok",
  "retriever": "ok",
  "summarizer": "ok",
  "reasoner": "ok",
  "agents": ["researcher", "strategist", "evaluator", "uiux", "dev", "creative"]
}
```

### POST /qf-core/save-job

Schedule a query to run periodically.

Request:
```json
{
  "query": "string",
  "cron": "*/30 * * * *",
  "roles": ["researcher"]
}
```

## Agents

### Researcher
- Fact extraction and validation
- Source credibility assessment
- Gap identification

### Strategist
- SWOT, PEST, Porter analysis
- Strategic recommendations
- Competitive analysis

### Evaluator
- Risk assessment
- Contradiction detection
- Flaw identification

### UX/UI Designer
- Layout tree generation
- Accessibility checks
- Tailwind/React hints

### Developer
- Code generation
- API specification
- Test creation

### Creative Director
- Concept generation
- Narrative development
- Brand guardrails

## Advanced Features

### Worldviews
- Scientific: Evidence-based, peer-reviewed preference
- Business: ROI-focused, risk-averse
- Creative: Unconventional, originality-focused
- Academic: Citation-heavy, formal language
- Pragmatic: Results-oriented, efficiency-focused

### Ethics Sliders
- **Ethics (0-1)**: Caution level in recommendations
- **Emotion (0-1)**: Warmth and empathy in responses
- **Aggression (0-1)**: Directness of language
- **Logic Depth (0-1)**: Structural complexity

### Self-Critique
- Automatic quality analysis
- Accuracy checking against sources
- Gap identification
- Improvement suggestions
- Maximum 2 revision passes

### Bias Detection
- Source monoculture detection
- Confirmation bias checking
- Balance assessment
- Automatic disclosure generation

## Testing

Run tests:
```bash
# All tests
pytest backend/tests/

# Individual tests
python backend/tests/test_health.py
python backend/tests/test_definition_no_selfintro.py
```

## Key Behaviors

1. **Answer-First**: Definition queries start directly with the answer
2. **No Self-Intro**: Never introduces itself unless asked
3. **Source Diversity**: Requires minimum 3 domains for high confidence
4. **Sanitized Timeline**: Replay timeline excludes chain-of-thought
5. **Adaptive Style**: Learns from user feedback patterns

## Architecture

```
backend/
  main.py                 # FastAPI application
  qf_core/               # Core modules
    runner.py            # Main orchestrator
    plan.py              # Intent detection
    search.py            # DuckDuckGo search
    fetch.py             # Content fetching
    extract.py           # Text extraction
    rank.py              # BM25 + embedding ranking
    summarize.py         # Fact pack generation
    reason.py            # Math/logic reasoning
    compose.py           # Response composition
    redact.py            # Self-intro stripping
    score.py             # Confidence scoring
  agents/                # Six specialized agents
  cognition/             # Advanced capabilities
    reflection.py        # Self-critique
    replay.py            # Timeline recording
    worldview.py         # Perspective simulation
    ethics.py            # Slider controls
    bias.py              # Bias detection
    persona.py           # Style adaptation
    memory/              # Agent memories
  jobs/                  # Scheduled queries
    scheduler.py         # Local job scheduler
```

## Production Notes

- No API keys required for search (uses DuckDuckGo)
- All processing is local except web fetching
- Scheduler runs in-process (no external dependencies)
- Results saved to local filesystem
- Automatic model fallbacks for resilience

## License

Proprietary - QuantaFONS AI Platform