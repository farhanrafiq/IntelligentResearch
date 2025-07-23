"""Reranker - BM25 + semantic reranking"""

import math
from typing import List, Dict, Tuple
from collections import Counter
import numpy as np

class Reranker:
    """Rerank search results using BM25 and semantic similarity"""
    
    def __init__(self):
        self.k1 = 1.2  # BM25 parameter
        self.b = 0.75  # BM25 parameter
        
    def rerank(self, query: str, results: List[Dict[str, str]], top_k: int = 5) -> List[Dict[str, str]]:
        """Rerank results using BM25 + relevance signals"""
        if not results:
            return []
            
        # Tokenize query
        query_tokens = self._tokenize(query.lower())
        
        # Calculate BM25 scores
        scores = []
        for i, result in enumerate(results):
            # Combine title and snippet for scoring
            doc_text = f"{result.get('title', '')} {result.get('snippet', '')}".lower()
            doc_tokens = self._tokenize(doc_text)
            
            # Calculate BM25 score
            bm25_score = self._calculate_bm25(query_tokens, doc_tokens, results)
            
            # Add relevance signals
            relevance_score = self._calculate_relevance(query, result)
            
            # Combine scores
            final_score = 0.7 * bm25_score + 0.3 * relevance_score
            
            scores.append((i, final_score))
            
        # Sort by score
        scores.sort(key=lambda x: x[1], reverse=True)
        
        # Return top k results
        reranked = []
        for i, score in scores[:top_k]:
            result = results[i].copy()
            result['relevance_score'] = score
            reranked.append(result)
            
        return reranked
        
    def _tokenize(self, text: str) -> List[str]:
        """Simple tokenization"""
        # Remove punctuation and split
        import re
        tokens = re.findall(r'\b\w+\b', text.lower())
        return tokens
        
    def _calculate_bm25(self, query_tokens: List[str], doc_tokens: List[str], 
                       all_docs: List[Dict]) -> float:
        """Calculate BM25 score"""
        doc_freq = Counter(doc_tokens)
        doc_len = len(doc_tokens)
        
        # Calculate average document length
        avg_doc_len = sum(len(self._tokenize(f"{d.get('title', '')} {d.get('snippet', '')}")) 
                         for d in all_docs) / len(all_docs)
        
        score = 0.0
        
        for term in query_tokens:
            if term in doc_freq:
                # Document frequency (how many docs contain this term)
                df = sum(1 for d in all_docs 
                        if term in self._tokenize(f"{d.get('title', '')} {d.get('snippet', '')}".lower()))
                
                # Inverse document frequency
                idf = math.log((len(all_docs) - df + 0.5) / (df + 0.5))
                
                # Term frequency in document
                tf = doc_freq[term]
                
                # BM25 formula
                numerator = idf * tf * (self.k1 + 1)
                denominator = tf + self.k1 * (1 - self.b + self.b * doc_len / avg_doc_len)
                
                score += numerator / denominator
                
        return score
        
    def _calculate_relevance(self, query: str, result: Dict[str, str]) -> float:
        """Calculate additional relevance signals"""
        score = 0.0
        query_lower = query.lower()
        
        # Title match bonus
        title = result.get('title', '').lower()
        if query_lower in title:
            score += 0.5
        elif all(word in title for word in query_lower.split()):
            score += 0.3
            
        # Domain quality bonus
        domain = result.get('domain', '').lower()
        quality_domains = ['wikipedia.org', 'edu', 'gov', 'arxiv.org', 'nature.com', 
                          'sciencedirect.com', 'ieee.org', 'acm.org']
        
        if any(qd in domain for qd in quality_domains):
            score += 0.3
            
        # Snippet relevance
        snippet = result.get('snippet', '').lower()
        query_words = query_lower.split()
        matched_words = sum(1 for word in query_words if word in snippet)
        score += (matched_words / len(query_words)) * 0.2 if query_words else 0
        
        return min(score, 1.0)  # Cap at 1.0