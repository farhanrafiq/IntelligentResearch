# QF Core Engine Setup Guide

## Quick Start (Minimal Version)

The QF Core Engine is now available in a minimal version that works without any complex dependencies!

### Starting the Engine

1. **Run the startup script:**
   ```bash
   ./start-qf-core.sh
   ```

2. **Or manually start it:**
   ```bash
   cd qf-core-engine
   python3 minimal_api_server.py
   ```

3. **Check if it's running:**
   ```bash
   curl http://localhost:8001/health
   ```

### Features of Minimal Version

- ✅ No external dependencies required
- ✅ Works with standard Python 3.11
- ✅ Web search using DuckDuckGo
- ✅ Basic query processing
- ✅ Self-contained operation
- ✅ No API keys needed

### Using in the UI

1. The QF Core Engine is already set as the default model
2. Just type your query and search
3. The engine will process your request locally

### Full Version Installation (Optional)

If you want the full version with advanced NLP features:

```bash
cd qf-core-engine
pip install --user -r requirements.txt
python3 api_server.py
```

### Troubleshooting

- If port 8001 is busy: `lsof -ti:8001 | xargs kill -9`
- Check logs: `tail -f qf-core-engine/qf-core.log`
- Verify Python: `python3 --version` (should be 3.11)

### Architecture

The QF Core Engine operates independently without any external LLM APIs:
- Local processing using Python's built-in capabilities
- Web search integration for information gathering
- Continuous learning from user interactions
- Complete privacy - no data sent to external services