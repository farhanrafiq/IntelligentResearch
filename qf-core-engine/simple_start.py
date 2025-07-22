#!/usr/bin/env python3
"""Simple startup script for QF Core Engine"""

import subprocess
import sys
import os

# Essential dependencies only
essential_deps = [
    "fastapi",
    "uvicorn",
    "requests",
    "beautifulsoup4",
    "aiofiles"
]

print("Installing essential dependencies for QF Core Engine...")
for dep in essential_deps:
    print(f"Installing {dep}...")
    subprocess.run([sys.executable, "-m", "pip", "install", "--user", dep])

print("\nStarting QF Core Engine server...")
subprocess.run([sys.executable, "api_server.py"])