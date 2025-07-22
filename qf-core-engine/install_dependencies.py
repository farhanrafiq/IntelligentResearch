#!/usr/bin/env python
"""Install all dependencies for QF Core Engine"""

import subprocess
import sys
import os

def install_dependencies():
    """Install all required dependencies"""
    print("Installing QF Core Engine dependencies...")
    
    # Core dependencies
    core_deps = [
        "fastapi>=0.109.0",
        "uvicorn>=0.27.0",
        "requests>=2.31.0",
        "beautifulsoup4>=4.12.3",
        "html2text>=2020.1.16",
        "aiofiles>=23.2.1",
        "python-multipart>=0.0.6",
        "httpx>=0.26.0",
        "lxml>=5.1.0"
    ]
    
    # NLP dependencies
    nlp_deps = [
        "nltk>=3.8.1",
        "spacy>=3.7.2",
        "sentence-transformers>=2.2.2",
        "scikit-learn>=1.3.2",
        "faiss-cpu>=1.7.4"
    ]
    
    # Install each dependency group
    for dep in core_deps:
        print(f"Installing {dep}...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", dep])
    
    print("\nInstalling NLP dependencies (this may take a few minutes)...")
    for dep in nlp_deps:
        print(f"Installing {dep}...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", dep])
    
    # Download NLTK data
    print("\nDownloading NLTK data...")
    import nltk
    nltk.download('punkt')
    nltk.download('stopwords')
    nltk.download('wordnet')
    
    # Download spaCy model
    print("\nDownloading spaCy English model...")
    subprocess.check_call([sys.executable, "-m", "spacy", "download", "en_core_web_sm"])
    
    print("\nAll dependencies installed successfully!")
    print("\nTo start the QF Core Engine server, run:")
    print("  python start_server.py")

if __name__ == "__main__":
    install_dependencies()