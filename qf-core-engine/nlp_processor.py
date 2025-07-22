"""NLP processing module for QF Core Engine"""

import logging
from typing import List, Dict, Tuple, Optional
import numpy as np
from sentence_transformers import SentenceTransformer
from transformers import pipeline, AutoTokenizer, AutoModelForSeq2SeqLM
import torch
import spacy
import nltk
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import re
from collections import Counter
from config import EMBEDDING_MODEL, SUMMARIZATION_MODEL, FALLBACK_SUMMARIZATION_MODEL

logger = logging.getLogger(__name__)

class NLPProcessor:
    def __init__(self):
        logger.info("Initializing NLP Processor...")
        
        # Download required NLTK data
        try:
            nltk.download('punkt', quiet=True)
            nltk.download('stopwords', quiet=True)
            nltk.download('averaged_perceptron_tagger', quiet=True)
        except:
            pass
        
        # Initialize models
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Using device: {self.device}")
        
        # Embedding model
        self.embedder = SentenceTransformer(EMBEDDING_MODEL)
        
        # Summarization model
        try:
            self.summarizer = pipeline(
                "summarization",
                model=SUMMARIZATION_MODEL,
                device=0 if self.device == "cuda" else -1
            )
        except Exception as e:
            logger.warning(f"Failed to load primary summarization model: {e}")
            # Fallback to smaller model
            self.summarizer = pipeline(
                "summarization",
                model=FALLBACK_SUMMARIZATION_MODEL,
                device=0 if self.device == "cuda" else -1
            )
        
        # Load spaCy model
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except:
            # Download if not available
            import subprocess
            subprocess.run(["python", "-m", "spacy", "download", "en_core_web_sm"])
            self.nlp = spacy.load("en_core_web_sm")
        
        self.tfidf = TfidfVectorizer(stop_words='english', max_features=1000)

    def embed_text(self, text: str) -> np.ndarray:
        """Convert text to embedding vector"""
        return self.embedder.encode(text, convert_to_numpy=True)

    def embed_texts(self, texts: List[str]) -> np.ndarray:
        """Convert multiple texts to embedding vectors"""
        return self.embedder.encode(texts, convert_to_numpy=True)

    def summarize(self, text: str, max_length: int = 150, min_length: int = 50) -> str:
        """Generate summary of text"""
        try:
            # Split text into chunks if too long
            max_chunk_length = 1024
            if len(text) > max_chunk_length:
                chunks = self._split_text_into_chunks(text, max_chunk_length)
                summaries = []
                for chunk in chunks[:3]:  # Limit to first 3 chunks
                    summary = self.summarizer(
                        chunk,
                        max_length=max_length,
                        min_length=min_length,
                        do_sample=False
                    )
                    summaries.append(summary[0]['summary_text'])
                return " ".join(summaries)
            else:
                summary = self.summarizer(
                    text,
                    max_length=max_length,
                    min_length=min_length,
                    do_sample=False
                )
                return summary[0]['summary_text']
        except Exception as e:
            logger.error(f"Summarization error: {e}")
            # Fallback to extractive summarization
            return self._extractive_summarize(text, max_length)

    def _split_text_into_chunks(self, text: str, max_length: int) -> List[str]:
        """Split text into chunks of maximum length"""
        sentences = nltk.sent_tokenize(text)
        chunks = []
        current_chunk = ""
        
        for sentence in sentences:
            if len(current_chunk) + len(sentence) < max_length:
                current_chunk += " " + sentence
            else:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                current_chunk = sentence
        
        if current_chunk:
            chunks.append(current_chunk.strip())
        
        return chunks

    def _extractive_summarize(self, text: str, max_length: int) -> str:
        """Fallback extractive summarization"""
        sentences = nltk.sent_tokenize(text)
        if len(sentences) <= 3:
            return text
        
        # Use TF-IDF to find important sentences
        try:
            tfidf_matrix = self.tfidf.fit_transform(sentences)
            sentence_scores = tfidf_matrix.sum(axis=1).A1
            top_indices = sentence_scores.argsort()[-3:][::-1]
            summary_sentences = [sentences[i] for i in sorted(top_indices)]
            summary = " ".join(summary_sentences)
            
            if len(summary) > max_length:
                summary = summary[:max_length] + "..."
            
            return summary
        except:
            # Ultimate fallback
            return " ".join(sentences[:3])

    def extract_key_facts(self, texts: List[str]) -> List[str]:
        """Extract key facts from multiple texts"""
        all_facts = []
        
        for text in texts:
            doc = self.nlp(text[:1000000])  # Limit text length for spaCy
            
            # Extract entities as facts
            entities = [(ent.text, ent.label_) for ent in doc.ents]
            for entity, label in entities:
                if label in ['PERSON', 'ORG', 'GPE', 'DATE', 'MONEY', 'PERCENT']:
                    fact = f"{label}: {entity}"
                    all_facts.append(fact)
            
            # Extract sentences with numbers as potential facts
            sentences = nltk.sent_tokenize(text)
            for sent in sentences[:50]:  # Limit to first 50 sentences
                if re.search(r'\d+', sent) and len(sent) < 200:
                    all_facts.append(sent.strip())
        
        # Deduplicate and rank facts
        fact_counts = Counter(all_facts)
        unique_facts = []
        seen = set()
        
        for fact, count in fact_counts.most_common(20):
            fact_lower = fact.lower()
            if fact_lower not in seen:
                seen.add(fact_lower)
                unique_facts.append(fact)
        
        return unique_facts[:10]  # Return top 10 facts

    def find_contradictions(self, texts: List[str]) -> List[Dict[str, str]]:
        """Find contradictory statements across texts"""
        contradictions = []
        sentences_by_source = []
        
        for i, text in enumerate(texts):
            sentences = nltk.sent_tokenize(text)[:20]  # Limit sentences per source
            sentences_by_source.append([(sent, i) for sent in sentences])
        
        # Flatten all sentences with source indices
        all_sentences = []
        for source_sentences in sentences_by_source:
            all_sentences.extend(source_sentences)
        
        if len(all_sentences) < 2:
            return contradictions
        
        # Compute embeddings for all sentences
        sentence_texts = [sent for sent, _ in all_sentences]
        embeddings = self.embed_texts(sentence_texts)
        
        # Find sentences with high similarity but from different sources
        for i in range(len(all_sentences)):
            for j in range(i + 1, len(all_sentences)):
                sent1, source1 = all_sentences[i]
                sent2, source2 = all_sentences[j]
                
                if source1 != source2:
                    similarity = cosine_similarity(
                        embeddings[i].reshape(1, -1),
                        embeddings[j].reshape(1, -1)
                    )[0][0]
                    
                    # Check for negation or opposite numbers
                    if 0.6 < similarity < 0.9:
                        if self._contains_negation_or_opposite(sent1, sent2):
                            contradictions.append({
                                'statement1': sent1,
                                'source1': f"Source {source1 + 1}",
                                'statement2': sent2,
                                'source2': f"Source {source2 + 1}",
                                'similarity': float(similarity)
                            })
        
        return contradictions[:5]  # Return top 5 contradictions

    def _contains_negation_or_opposite(self, sent1: str, sent2: str) -> bool:
        """Check if sentences contain negation or opposite information"""
        negation_words = ['not', 'no', 'never', 'neither', 'nor', 'none', "n't", 'without']
        
        # Check for negation
        words1 = sent1.lower().split()
        words2 = sent2.lower().split()
        
        has_negation1 = any(neg in words1 for neg in negation_words)
        has_negation2 = any(neg in words2 for neg in negation_words)
        
        if has_negation1 != has_negation2:
            return True
        
        # Check for different numbers
        numbers1 = re.findall(r'\d+\.?\d*', sent1)
        numbers2 = re.findall(r'\d+\.?\d*', sent2)
        
        if numbers1 and numbers2 and numbers1 != numbers2:
            return True
        
        return False

    def rank_sources(self, sources: List[Dict[str, str]], query: str) -> List[Dict[str, any]]:
        """Rank sources by relevance to query"""
        query_embedding = self.embed_text(query)
        ranked_sources = []
        
        for source in sources:
            content = source.get('content', '')
            if content:
                content_embedding = self.embed_text(content[:1000])  # Use first 1000 chars
                relevance_score = cosine_similarity(
                    query_embedding.reshape(1, -1),
                    content_embedding.reshape(1, -1)
                )[0][0]
                
                ranked_sources.append({
                    'url': source['url'],
                    'title': source['title'],
                    'relevance_score': float(relevance_score),
                    'snippet': source.get('snippet', '')[:200]
                })
        
        # Sort by relevance
        ranked_sources.sort(key=lambda x: x['relevance_score'], reverse=True)
        
        return ranked_sources