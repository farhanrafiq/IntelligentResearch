"""Abstractive summarization using small models"""
from typing import List, Dict, Any
from .startup import get_summarizer

def summarize_chunks(chunks: List[Dict[str, Any]]) -> List[str]:
    """
    Summarize each chunk to 2-4 sentences
    Returns list of summaries
    """
    if not chunks:
        return []
    
    summarizer = get_summarizer()
    summaries = []
    
    for chunk in chunks:
        text = chunk.get('text', '')
        if len(text) < 50:
            summaries.append(text)
            continue
        
        try:
            # Summarize the chunk
            summary_result = summarizer(
                text[:1024],  # Limit input length
                max_length=150,
                min_length=30,
                do_sample=False
            )
            
            summary = summary_result[0]['summary_text'] if summary_result else text[:200]
            summaries.append(summary)
            
        except Exception as e:
            print(f"Summarization error: {e}")
            # Fallback to truncation
            summaries.append(text[:200] + "...")
    
    return summaries

def create_fact_pack(summaries: List[str], chunks: List[Dict[str, Any]]) -> List[str]:
    """
    Create a fact pack (6-10 bullet points) from summaries
    """
    facts = []
    
    # Extract key sentences from summaries
    for i, summary in enumerate(summaries[:6]):  # Limit to top 6
        # Split into sentences
        sentences = summary.replace('!', '.').replace('?', '.').split('.')
        
        # Take the most informative sentence
        for sentence in sentences:
            sentence = sentence.strip()
            if len(sentence) > 20 and len(sentence) < 200:
                # Add source attribution
                source = chunks[i]['source_title'] if i < len(chunks) else ""
                if source:
                    facts.append(f"{sentence} [{source}]")
                else:
                    facts.append(sentence)
                break
    
    # Ensure we have at least 3 facts
    while len(facts) < 3 and len(summaries) > 0:
        facts.append(summaries[len(facts)][:150])
    
    # Limit to 10 facts
    return facts[:10]