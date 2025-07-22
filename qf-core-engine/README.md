# QF Core Engine - Independent AI for QuantaFONS

**"Every Brain. One Interface."**

## Overview

QF Core Engine is a completely independent AI engine that operates without any external LLM APIs. It features:

- ✅ **No External Dependencies**: Works without OpenAI, Anthropic, Gemini, or any paid APIs
- ✅ **Web Search**: Real-time web scraping from DuckDuckGo, Google, and Brave
- ✅ **Local NLP**: Uses HuggingFace models for summarization and analysis
- ✅ **Self-Training**: Continuously learns from user feedback
- ✅ **Vector Memory**: Stores and retrieves past queries efficiently
- ✅ **Contradiction Detection**: Identifies conflicting information across sources

## Installation

1. **Install Python 3.8+** if not already installed

2. **Start the QF Core Engine server**:
   ```bash
   cd qf-core-engine
   python start_server.py
   ```

   The server will:
   - Install all required dependencies automatically
   - Download necessary NLP models
   - Start on http://localhost:8001

## Usage

Once the server is running, you can:

1. **Select "QF Core Engine (Local AI)"** from the model dropdown in QuantaFONS AI
2. Ask any question - the engine will:
   - Search the web for relevant information
   - Extract and analyze content
   - Generate a summary with key facts
   - Identify any contradictions
   - Learn from your feedback

## API Endpoints

- `POST /qf-core/ask` - Process a query
- `POST /qf-core/feedback` - Submit feedback (positive/negative)
- `POST /qf-core/train` - Manually trigger training
- `GET /qf-core/stats` - Get engine statistics

## How It Works

1. **Web Search**: Searches multiple engines and extracts content from top results
2. **Content Analysis**: Uses local NLP models to analyze and summarize
3. **Fact Extraction**: Identifies key facts and entities
4. **Contradiction Detection**: Finds conflicting statements across sources
5. **Learning**: Stores queries and feedback to improve over time

## Training System

The engine trains itself based on:
- User feedback (thumbs up/down)
- Query patterns and clusters
- Source reliability scores
- Response effectiveness

Training happens automatically when enough data is collected.

## Requirements

- Python 3.8+
- 4GB+ RAM for NLP models
- Internet connection for web search
- ~2GB disk space for models and data

## Troubleshooting

If the engine doesn't start:
1. Check Python version: `python --version`
2. Install pip if missing: `python -m ensurepip`
3. Check port 8001 is not in use
4. View logs in `qf-core-engine/logs/`

## Privacy

- All processing happens locally
- No data is sent to external AI services
- Web searches are the only external requests
- All learned data stays on your machine