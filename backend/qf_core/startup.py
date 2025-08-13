"""Startup checks and model warming"""
import json
import os
from pathlib import Path
from sentence_transformers import SentenceTransformer
from transformers import pipeline
import torch

# Singleton instances
_embeddings_model = None
_summarizer_model = None
_config = None

def load_config():
    """Load configuration from JSON file"""
    global _config
    if _config is None:
        config_path = Path(__file__).parent.parent / "config" / "normal_mode.json"
        with open(config_path, 'r') as f:
            _config = json.load(f)
    return _config

def get_embeddings_model():
    """Get or initialize embeddings model"""
    global _embeddings_model
    if _embeddings_model is None:
        config = load_config()
        model_name = config["embeddings"]["model"]
        print(f"Loading embeddings model: {model_name}")
        _embeddings_model = SentenceTransformer(model_name)
    return _embeddings_model

def get_summarizer():
    """Get or initialize summarizer model"""
    global _summarizer_model
    if _summarizer_model is None:
        config = load_config()
        model_name = config["summarize"]["model"]
        print(f"Loading summarizer model: {model_name}")
        device = 0 if torch.cuda.is_available() else -1
        _summarizer_model = pipeline(
            "summarization",
            model=model_name,
            device=device,
            max_length=config["summarize"]["max_tokens"],
            min_length=config["summarize"]["min_length"]
        )
    return _summarizer_model

def warmup():
    """Warm up all models and check environment"""
    print("Warming up Q-Eli S1 Normal Mode...")
    
    # Load config
    config = load_config()
    print("✓ Configuration loaded")
    
    # Warm up embeddings
    embeddings = get_embeddings_model()
    test_embedding = embeddings.encode("test query")
    print(f"✓ Embeddings model ready (dim={len(test_embedding)})")
    
    # Warm up summarizer
    summarizer = get_summarizer()
    test_summary = summarizer("This is a test document for warming up the model.", max_length=50, min_length=10)
    print("✓ Summarizer model ready")
    
    print("Q-Eli S1 Normal Mode ready!")
    return True

def health():
    """Check health status of all components"""
    status = {
        "status": "ok",
        "retriever": "ok" if _embeddings_model is not None else "not_loaded",
        "summarizer": "ok" if _summarizer_model is not None else "not_loaded",
        "reasoner": "ok"  # SymPy doesn't need initialization
    }
    return status