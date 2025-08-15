"""
Content Ranker - Ranks chunks using BM25 and embeddings
"""

import logging
import numpy as np
from typing import List, Dict, Any
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

logger = logging.getLogger(__name__)

class ContentRanker:
    """Ranks content chunks using hybrid BM25 + semantic approach"""
    
    def __init__(self):
        self.tfidf = TfidfVectorizer(max_features=1000, stop_words='english')
        self.min_domains = 3
        self.top_k = 6
    
    async def rank(self, query: str, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Rank chunks by relevance to query
        
        Args:
            query: Search query
            chunks: List of text chunks
            
        Returns:
            Ranked list of chunks
        """
        if not chunks:
            return []
        
        # Extract texts
        texts = [chunk.get("text", "") for chunk in chunks]
        
        # BM25-like scoring using TF-IDF
        try:
            # Fit TF-IDF on all texts including query
            all_texts = [query] + texts
            tfidf_matrix = self.tfidf.fit_transform(all_texts)
            
            # Calculate similarity scores
            query_vector = tfidf_matrix[0:1]
            chunk_vectors = tfidf_matrix[1:]
            
            scores = cosine_similarity(query_vector, chunk_vectors)[0]
            
            # Add scores to chunks
            for i, chunk in enumerate(chunks):
                chunk["score"] = float(scores[i])
            
            # Sort by score
            ranked_chunks = sorted(chunks, key=lambda x: x.get("score", 0), reverse=True)
            
            # Ensure domain diversity
            diverse_chunks = self._ensure_domain_diversity(ranked_chunks)
            
            logger.info(f"Ranked {len(diverse_chunks)} chunks from {len(chunks)} total")
            return diverse_chunks[:self.top_k]
            
        except Exception as e:
            logger.error(f"Ranking error: {str(e)}")
            # Fallback to simple keyword matching
            return self._fallback_ranking(query, chunks)
    
    def _ensure_domain_diversity(self, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Ensure results come from diverse domains"""
        diverse_chunks = []
        seen_domains = set()
        domain_counts = {}
        
        # First pass: get at least one from each domain
        for chunk in chunks:
            domain = chunk.get("domain", "")
            if domain and domain not in seen_domains:
                diverse_chunks.append(chunk)
                seen_domains.add(domain)
                domain_counts[domain] = 1
                
                if len(seen_domains) >= self.min_domains:
                    break
        
        # Second pass: add remaining high-scoring chunks
        for chunk in chunks:
            if chunk not in diverse_chunks:
                domain = chunk.get("domain", "")
                # Allow max 2 per domain
                if domain_counts.get(domain, 0) < 2:
                    diverse_chunks.append(chunk)
                    domain_counts[domain] = domain_counts.get(domain, 0) + 1
                    
                    if len(diverse_chunks) >= self.top_k * 2:
                        break
        
        return diverse_chunks
    
    def _fallback_ranking(self, query: str, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Simple keyword-based ranking as fallback"""
        query_words = set(query.lower().split())
        
        for chunk in chunks:
            text = chunk.get("text", "").lower()
            score = sum(1 for word in query_words if word in text)
            chunk["score"] = score
        
        return sorted(chunks, key=lambda x: x.get("score", 0), reverse=True)