"""Confidence scoring based on source quality and agreement"""
from typing import List, Dict, Any
import numpy as np

def calculate_confidence(
    sources: List[Dict[str, Any]],
    chunks: List[Dict[str, Any]],
    reasoning_result: Dict[str, Any] = None
) -> float:
    """
    Calculate confidence score (0-1) based on:
    - Source diversity
    - Content agreement
    - Reasoning validation
    """
    
    # Base confidence
    confidence = 0.5
    
    # Source diversity score (0.3 weight)
    if sources:
        unique_domains = set()
        for source in sources:
            url = source.get('url', '')
            if '/' in url:
                domain = url.split('/')[2]
                unique_domains.add(domain)
        
        diversity_score = min(len(unique_domains) / 3.0, 1.0)  # Max at 3+ domains
        confidence += 0.3 * diversity_score
    
    # Content agreement score (0.4 weight)
    if chunks and len(chunks) > 1:
        # Check similarity of top chunks
        scores = [c.get('score', 0) for c in chunks[:3]]
        if scores:
            # High agreement if top scores are similar
            score_variance = np.var(scores) if len(scores) > 1 else 0
            agreement_score = 1.0 - min(score_variance * 2, 1.0)  # Lower variance = higher agreement
            confidence += 0.4 * agreement_score
    
    # Reasoning validation (0.3 weight)
    if reasoning_result:
        if reasoning_result.get('type') == 'math':
            # Math problems have high confidence if solved
            if reasoning_result.get('result') and reasoning_result['result'] != "Unable to solve":
                confidence += 0.3
        elif reasoning_result.get('type') == 'logic':
            # Logic problems have confidence based on validity
            if reasoning_result.get('validity') in ['valid', 'potentially valid']:
                confidence += 0.3
            elif reasoning_result.get('validity') == 'invalid':
                confidence += 0.15  # Still some confidence in identifying invalidity
    else:
        # Default validation score for research queries
        if sources and len(sources) >= 2:
            confidence += 0.15
    
    # Ensure confidence is in [0, 1]
    return min(max(confidence, 0.1), 0.95)  # Never 0 or 1

def assess_source_quality(source: Dict[str, Any]) -> float:
    """
    Assess quality of individual source
    Returns score 0-1
    """
    score = 0.5  # Base score
    
    url = source.get('url', '')
    
    # Trusted domains get higher scores
    trusted_domains = [
        '.gov', '.edu', '.org',
        'wikipedia.org', 'britannica.com',
        'nature.com', 'science.org',
        'arxiv.org', 'pubmed.gov'
    ]
    
    for domain in trusted_domains:
        if domain in url:
            score += 0.3
            break
    
    # Check for HTTPS
    if url.startswith('https://'):
        score += 0.1
    
    # Check snippet quality
    snippet = source.get('snippet', '')
    if len(snippet) > 50:
        score += 0.1
    
    return min(score, 1.0)