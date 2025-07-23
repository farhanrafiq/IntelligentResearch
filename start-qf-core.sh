#!/bin/bash
# Start QF Core Engine

echo "Starting QF Core Engine (Minimal Version)..."

# Kill any existing process on port 8001
lsof -ti:8001 | xargs kill -9 2>/dev/null

# Start the minimal server
cd qf_core_engine
nohup python3 api_server.py > qf-core.log 2>&1 &

echo "QF Core Engine started on port 8001"
echo "Check logs: tail -f qf_core_engine/qf-core.log"