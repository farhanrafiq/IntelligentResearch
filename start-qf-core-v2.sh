#!/bin/bash
# Start QF Core Engine v2

echo "Starting QF Core Engine v2..."

# Kill any existing process on port 8001
pkill -f "simple_api.py" 2>/dev/null
sleep 1

# Start the v2 server
cd qf_core_engine/v2
nohup python3 simple_api.py > ../qf-core-v2.log 2>&1 &

echo "QF Core Engine v2 started on port 8001"
echo "Check logs: tail -f qf_core_engine/qf-core-v2.log"