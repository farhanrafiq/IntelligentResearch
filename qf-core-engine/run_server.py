#!/usr/bin/env python3
"""Simple wrapper to run the QF Core Engine server"""

import subprocess
import time
import sys

def run_server():
    """Run the QF Core Engine server with restart on failure"""
    while True:
        try:
            print("Starting QF Core Engine on port 8001...")
            subprocess.run([sys.executable, "minimal_api_server.py"], check=True)
        except KeyboardInterrupt:
            print("\nStopping QF Core Engine...")
            break
        except Exception as e:
            print(f"Server crashed: {e}")
            print("Restarting in 5 seconds...")
            time.sleep(5)

if __name__ == "__main__":
    run_server()