"""Hybrid ranking using BM25 and embeddings"""
import numpy as np
from rank_bm25 import BM25Okapi
from typing import List, Dict, Any
from .startup import get_embeddings_model, load_config

def rank_chunks(query: str, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Rank chunks using hybrid BM25 + embeddings approach
    Returns sorted list with scores added
    """
    if not chunks:
        return []
    
    config = load_config()
    rank_config = config["rank"]
    
    # Extract texts
    texts = [c['text'] for c in chunks]
    
    # BM25 scoring
    tokenized_texts = [text.lower().split() for text in texts]
    bm25 = BM25Okapi(tokenized_texts)
    query_tokens = query.lower().split()
    bm25_scores = bm25.get_scores(query_tokens)
    
    # Normalize BM25 scores
    if max(bm25_scores) > 0:
        bm25_scores = bm25_scores / max(bm25_scores)
    
    # Embeddings scoring
    embeddings_model = get_embeddings_model()
    query_embedding = embeddings_model.encode(query)
    text_embeddings = embeddings_model.encode(texts)
    
    # Cosine similarity
    cosine_scores = []
    for text_emb in text_embeddings:
        cos_sim = np.dot(query_embedding, text_emb) / (
            np.linalg.norm(query_embedding) * np.linalg.norm(text_emb)
        )
        cosine_scores.append(cos_sim)
    
    # Hybrid scoring
    hybrid_scores = []
    for i in range(len(chunks)):
        hybrid_score = (
            rank_config["bm25_weight"] * bm25_scores[i] +
            rank_config["cosine_weight"] * cosine_scores[i]
        )
        chunks[i]['score'] = float(hybrid_score)
        chunks[i]['bm25_score'] = float(bm25_scores[i])
        chunks[i]['cosine_score'] = float(cosine_scores[i])
        hybrid_scores.append(hybrid_score)
    
    # Sort by score
    ranked_chunks = sorted(chunks, key=lambda x: x['score'], reverse=True)
    
    # Ensure diversity (at least min_domains different sources)
    diverse_chunks = ensure_diversity(ranked_chunks, rank_config["min_domains"])
    
    # Return top_k
    return diverse_chunks[:rank_config["top_k"]]

def ensure_diversity(chunks: List[Dict[str, Any]], min_domains: int) -> List[Dict[str, Any]]:
    """
    Ensure we have chunks from at least min_domains different sources
    """
    selected = []
    domains_seen = set()
    
    # First pass: add best from each domain
    for chunk in chunks:
        domain = chunk['url'].split('/')[2] if '/' in chunk['url'] else chunk['url']
        if domain not in domains_seen:
            selected.append(chunk)
            domains_seen.add(domain)
            if len(domains_seen) >= min_domains:
                break
    
    # Second pass: add remaining high-scoring chunks
    for chunk in chunks:
        if chunk not in selected:
            selected.append(chunk)
    
    return selected