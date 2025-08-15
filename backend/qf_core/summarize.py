"""
Summarizer - Generates fact packs from chunks
"""

import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class Summarizer:
    """Summarizes chunks into fact packs"""
    
    def __init__(self):
        self.max_summary_length = 150  # words
    
    async def summarize_chunks(self, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Summarize chunks into fact packs
        
        Args:
            chunks: List of text chunks
            
        Returns:
            List of summaries
        """
        summaries = []
        
        for chunk in chunks:
            summary = await self._summarize_single(chunk)
            chunk["summary"] = summary
            summaries.append(chunk)
        
        logger.info(f"Generated {len(summaries)} summaries")
        return summaries
    
    async def _summarize_single(self, chunk: Dict[str, Any]) -> str:
        """Summarize a single chunk"""
        text = chunk.get("text", "")
        
        # Simple extractive summarization
        # In production, this would use a model like DistilBART or T5
        sentences = text.split('. ')
        
        # Take first 2-4 sentences as summary
        summary_sentences = []
        word_count = 0
        
        for sentence in sentences[:6]:
            words = sentence.split()
            if word_count + len(words) <= self.max_summary_length:
                summary_sentences.append(sentence)
                word_count += len(words)
            else:
                break
        
        summary = '. '.join(summary_sentences)
        if summary and not summary.endswith('.'):
            summary += '.'
        
        return summary