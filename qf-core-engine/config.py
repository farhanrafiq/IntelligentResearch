"""Configuration for QF Core Engine"""

import os
from pathlib import Path

# Base paths
BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"
LOGS_DIR = BASE_DIR / "logs"

# Create directories if they don't exist
for dir_path in [DATA_DIR, MODELS_DIR, LOGS_DIR]:
    dir_path.mkdir(parents=True, exist_ok=True)

# Model configurations
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
SUMMARIZATION_MODEL = "facebook/bart-large-cnn"
FALLBACK_SUMMARIZATION_MODEL = "t5-small"

# Search configuration
SEARCH_ENGINES = {
    "duckduckgo": "https://duckduckgo.com/html/?q=",
    "google": "https://www.google.com/search?q=",
    "brave": "https://search.brave.com/search?q="
}
MAX_SEARCH_RESULTS = 5
REQUEST_TIMEOUT = 10
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

# Vector database configuration
VECTOR_DB_PATH = str(DATA_DIR / "vector_store")
EMBEDDING_DIMENSION = 384

# Feedback database
FEEDBACK_DB_PATH = str(DATA_DIR / "feedback.db")

# Training configuration
MIN_QUERIES_FOR_TRAINING = 100
TRAINING_BATCH_SIZE = 32
CLUSTERING_MIN_SAMPLES = 5

# API configuration
API_PREFIX = "/qf-core"