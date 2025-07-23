"""Chunk Summariser - Summarize text chunks"""

import re
from typing import List, Dict
from collections import Counter

class ChunkSummariser:
    """Summarize text chunks using extractive summarization"""
    
    def __init__(self):
        self.chunk_size = 512  # tokens
        self.sentence_min_length = 10
        self.sentence_max_length = 300
        
    def summarise(self, text: str, max_sentences: int = 5) -> Dict[str, any]:
        """Summarize text using extractive method"""
        if not text:
            return {"summary": "", "key_points": [], "sentences": 0}
            
        # Split into sentences
        sentences = self._split_sentences(text)
        
        if not sentences:
            return {"summary": text[:200], "key_points": [], "sentences": 0}
            
        # Score sentences
        scores = self._score_sentences(sentences)
        
        # Select top sentences
        top_sentences = self._select_top_sentences(sentences, scores, max_sentences)
        
        # Extract key points
        key_points = self._extract_key_points(sentences)
        
        return {
            "summary": " ".join(top_sentences),
            "key_points": key_points,
            "sentences": len(sentences),
            "compression_ratio": len(" ".join(top_sentences)) / len(text) if text else 0
        }
        
    def _split_sentences(self, text: str) -> List[str]:
        """Split text into sentences"""
        # Simple sentence splitter
        sentences = re.split(r'[.!?]+', text)
        
        # Clean and filter sentences
        cleaned = []
        for sent in sentences:
            sent = sent.strip()
            if self.sentence_min_length < len(sent) < self.sentence_max_length:
                cleaned.append(sent)
                
        return cleaned
        
    def _score_sentences(self, sentences: List[str]) -> List[float]:
        """Score sentences by importance"""
        # Calculate word frequencies
        all_words = []
        for sent in sentences:
            words = re.findall(r'\b\w+\b', sent.lower())
            all_words.extend(words)
            
        word_freq = Counter(all_words)
        
        # Remove very common words
        common_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 
                       'for', 'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were'}
        
        for word in common_words:
            word_freq.pop(word, None)
            
        # Score sentences
        scores = []
        for sent in sentences:
            words = re.findall(r'\b\w+\b', sent.lower())
            score = 0
            
            for word in words:
                if word in word_freq:
                    score += word_freq[word]
                    
            # Normalize by sentence length
            scores.append(score / len(words) if words else 0)
            
        return scores
        
    def _select_top_sentences(self, sentences: List[str], scores: List[float], 
                            max_sentences: int) -> List[str]:
        """Select top scoring sentences"""
        # Get indices of top sentences
        indexed_scores = [(i, score) for i, score in enumerate(scores)]
        indexed_scores.sort(key=lambda x: x[1], reverse=True)
        
        # Get top sentences in original order
        top_indices = sorted([i for i, _ in indexed_scores[:max_sentences]])
        
        return [sentences[i] for i in top_indices]
        
    def _extract_key_points(self, sentences: List[str]) -> List[str]:
        """Extract key points from text"""
        key_points = []
        
        # Look for sentences with key indicators
        indicators = ['important', 'key', 'main', 'primary', 'essential', 'critical',
                     'first', 'second', 'third', 'finally', 'conclusion', 'summary']
        
        for sent in sentences:
            sent_lower = sent.lower()
            if any(indicator in sent_lower for indicator in indicators):
                key_points.append(sent)
                
            # Also look for numbered points
            if re.match(r'^\d+\.?\s+', sent):
                key_points.append(sent)
                
        return key_points[:3]  # Limit to 3 key points