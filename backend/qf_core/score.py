"""
Confidence Scorer - Calculates confidence scores
"""

import logging
from typing import List, Dict, Any
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

logger = logging.getLogger(__name__)

class ConfidenceScorer:
    """Calculates confidence scores for responses"""
    
    def __init__(self):
        self.tfidf = TfidfVectorizer(max_features=100, stop_words='english')
        
        # Weights for confidence calculation
        self.weights = {
            "domain_diversity": 0.35,
            "agreement": 0.35,
            "validation": 0.30
        }
    
    async def calculate(self, sources: List[Dict[str, Any]], answer: str) -> float:
        """
        Calculate confidence score
        
        Args:
            sources: List of sources used
            answer: Generated answer
            
        Returns:
            Confidence score between 0 and 1
        """
        if not sources:
            return 0.3  # Low confidence without sources
        
        # Calculate domain diversity
        domain_diversity = self._calculate_domain_diversity(sources)
        
        # Calculate agreement between sources
        agreement = self._calculate_agreement(sources)
        
        # Calculate validation flag
        validation = self._calculate_validation(sources, answer)
        
        # Weighted average
        confidence = (
            self.weights["domain_diversity"] * domain_diversity +
            self.weights["agreement"] * agreement +
            self.weights["validation"] * validation
        )
        
        # Ensure within bounds
        confidence = max(0.0, min(1.0, confidence))
        
        logger.info(f"Confidence score: {confidence:.2f} (diversity:{domain_diversity:.2f}, agreement:{agreement:.2f}, validation:{validation:.2f})")
        
        return confidence
    
    def _calculate_domain_diversity(self, sources: List[Dict[str, Any]]) -> float:
        """Calculate domain diversity score"""
        
        domains = set()
        for source in sources:
            domain = source.get("domain", source.get("url", ""))
            if domain:
                domains.add(domain)
        
        # Normalize to 0-1 (cap at 4 unique domains for full score)
        diversity_score = min(len(domains) / 4, 1.0)
        
        return diversity_score
    
    def _calculate_agreement(self, sources: List[Dict[str, Any]]) -> float:
        """Calculate agreement between sources"""
        
        if len(sources) < 2:
            return 0.5  # Neutral if only one source
        
        try:
            # Extract text from sources
            texts = []
            for source in sources[:5]:  # Limit to top 5
                text = source.get("snippet", source.get("text", ""))
                if text:
                    texts.append(text)
            
            if len(texts) < 2:
                return 0.5
            
            # Calculate pairwise similarity
            tfidf_matrix = self.tfidf.fit_transform(texts)
            similarities = cosine_similarity(tfidf_matrix)
            
            # Get average similarity (excluding diagonal)
            n = len(similarities)
            total_similarity = 0
            count = 0
            
            for i in range(n):
                for j in range(i+1, n):
                    total_similarity += similarities[i][j]
                    count += 1
            
            avg_similarity = total_similarity / count if count > 0 else 0.5
            
            # High similarity means high agreement
            return float(avg_similarity)
            
        except Exception as e:
            logger.error(f"Error calculating agreement: {str(e)}")
            return 0.5
    
    def _calculate_validation(self, sources: List[Dict[str, Any]], answer: str) -> float:
        """Calculate validation score"""
        
        # Base validation on source count and answer length
        validation_score = 0.0
        
        # More sources = higher validation
        if len(sources) >= 3:
            validation_score += 0.5
        elif len(sources) >= 2:
            validation_score += 0.3
        elif len(sources) >= 1:
            validation_score += 0.1
        
        # Substantial answer = higher validation
        if len(answer) > 200:
            validation_score += 0.3
        elif len(answer) > 100:
            validation_score += 0.2
        elif len(answer) > 50:
            validation_score += 0.1
        
        # Check if answer references sources
        if any(domain in answer.lower() for source in sources for domain in [source.get("domain", "").lower()]):
            validation_score += 0.2
        
        return min(validation_score, 1.0)