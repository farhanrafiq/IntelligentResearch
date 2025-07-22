"""Main QF Core Engine - Independent AI without external LLMs"""

import logging
import uuid
from typing import List, Dict, Optional
from datetime import datetime
import asyncio
import json

from web_search import WebSearcher
from nlp_processor import NLPProcessor
from vector_store import VectorStore
from feedback_manager import FeedbackManager
from training_engine import TrainingEngine

logger = logging.getLogger(__name__)

class QFCoreEngine:
    """
    QF Core Engine - The heart of QuantaFONS AI
    "Every Brain. One Interface."
    
    A fully independent AI engine that operates without any external LLM APIs.
    Features continuous self-training based on user feedback and usage patterns.
    """
    
    def __init__(self):
        logger.info("Initializing QF Core Engine...")
        
        # Initialize components
        self.web_searcher = WebSearcher()
        self.nlp_processor = NLPProcessor()
        self.vector_store = VectorStore()
        self.feedback_manager = FeedbackManager()
        self.training_engine = TrainingEngine(
            self.vector_store, 
            self.feedback_manager, 
            self.nlp_processor
        )
        
        # Session management
        self.active_sessions = {}
        
        logger.info("QF Core Engine initialized successfully!")

    async def ask(self, query: str, session_id: Optional[str] = None) -> Dict:
        """
        Process a user query and return structured response
        
        Args:
            query: User's question or search query
            session_id: Optional session ID for tracking
            
        Returns:
            Structured response with summary, facts, sources, and contradictions
        """
        # Generate session ID if not provided
        if not session_id:
            session_id = str(uuid.uuid4())
        
        # Store session
        self.active_sessions[session_id] = {
            'query': query,
            'timestamp': datetime.now().isoformat()
        }
        
        try:
            # Check for similar previous queries
            query_embedding = self.nlp_processor.embed_text(query)
            similar_memories = self.vector_store.search_similar(query_embedding, k=3)
            
            # If we have a very similar previous response, use it
            if similar_memories and similar_memories[0]['similarity'] > 0.95:
                logger.info(f"Found highly similar previous query: {similar_memories[0]['query']}")
                return {
                    'session_id': session_id,
                    'query': query,
                    'summary': similar_memories[0]['response'],
                    'key_facts': self._extract_facts_from_response(similar_memories[0]['response']),
                    'sources': similar_memories[0]['sources'],
                    'contradictions': [],
                    'cached': True,
                    'confidence': similar_memories[0]['similarity']
                }
            
            # Search the web for information
            logger.info(f"Searching web for: {query}")
            search_results = await self._async_search(query)
            
            if not search_results:
                return self._empty_response(session_id, query, "No search results found")
            
            # Apply learned patterns to improve source selection
            learning_improvements = self.training_engine.apply_learning(query, search_results)
            if 'ranked_sources' in learning_improvements:
                search_results = learning_improvements['ranked_sources'][:5]
            
            # Extract content from sources
            contents = [r.get('content', '') for r in search_results if r.get('content')]
            
            if not contents:
                return self._empty_response(session_id, query, "Could not extract content from sources")
            
            # Generate summary using local model
            logger.info("Generating summary...")
            combined_content = '\n\n'.join(contents[:3])  # Use top 3 sources
            summary = self.nlp_processor.summarize(combined_content, max_length=200)
            
            # Extract key facts
            logger.info("Extracting key facts...")
            key_facts = self.nlp_processor.extract_key_facts(contents)
            
            # Find contradictions
            logger.info("Finding contradictions...")
            contradictions = self.nlp_processor.find_contradictions(contents)
            
            # Rank sources by relevance
            logger.info("Ranking sources...")
            ranked_sources = self.nlp_processor.rank_sources(search_results, query)
            
            # Prepare response
            response = {
                'session_id': session_id,
                'query': query,
                'summary': summary,
                'key_facts': key_facts,
                'sources': ranked_sources,
                'contradictions': contradictions,
                'cached': False,
                'confidence': self._calculate_confidence(ranked_sources, contradictions)
            }
            
            # Store in vector database for future use
            memory_id = str(uuid.uuid4())
            self.vector_store.add_memory(
                memory_id=memory_id,
                embedding=query_embedding,
                query=query,
                response=summary,
                sources=ranked_sources
            )
            
            # Update session with memory ID
            self.active_sessions[session_id]['memory_id'] = memory_id
            
            return response
            
        except Exception as e:
            logger.error(f"Error processing query: {e}", exc_info=True)
            return self._empty_response(session_id, query, f"Error: {str(e)}")

    async def _async_search(self, query: str) -> List[Dict]:
        """Perform asynchronous web search"""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self.web_searcher.search_and_extract, query)

    def feedback(self, session_id: str, feedback_type: str, comment: Optional[str] = None) -> Dict:
        """
        Record user feedback for a session
        
        Args:
            session_id: Session ID from the ask() response
            feedback_type: 'positive' or 'negative'
            comment: Optional user comment
            
        Returns:
            Confirmation response
        """
        if session_id not in self.active_sessions:
            return {'error': 'Invalid session ID'}
        
        session = self.active_sessions[session_id]
        
        # Add feedback to database
        self.feedback_manager.add_feedback(
            session_id=session_id,
            query=session['query'],
            response=session.get('response', ''),
            sources=session.get('sources', []),
            feedback_type=feedback_type,
            user_comment=comment
        )
        
        # Update vector store if we have a memory ID
        if 'memory_id' in session:
            self.vector_store.update_feedback(session['memory_id'], feedback_type)
        
        # Check if we should trigger training
        if self.training_engine.should_retrain():
            logger.info("Triggering background training...")
            # In production, this would be async
            self._trigger_background_training()
        
        return {
            'status': 'success',
            'message': f'Thank you for your {feedback_type} feedback!',
            'session_id': session_id
        }

    def train(self) -> Dict:
        """
        Manually trigger training cycle
        
        Returns:
            Training statistics
        """
        logger.info("Manual training triggered...")
        
        # Get current stats before training
        pre_stats = self.vector_store.get_statistics()
        
        # Run training
        self.training_engine.train()
        
        # Get insights after training
        insights = self.feedback_manager.get_learning_insights()
        
        return {
            'status': 'completed',
            'pre_training_stats': pre_stats,
            'insights': insights,
            'timestamp': datetime.now().isoformat()
        }

    def get_stats(self) -> Dict:
        """Get engine statistics"""
        vector_stats = self.vector_store.get_statistics()
        feedback_stats = self.feedback_manager.get_feedback_stats()
        
        return {
            'engine': 'QF Core Engine',
            'version': '1.0.0',
            'tagline': 'Every Brain. One Interface.',
            'vector_store': vector_stats,
            'feedback': feedback_stats,
            'active_sessions': len(self.active_sessions),
            'capabilities': {
                'web_search': True,
                'local_summarization': True,
                'fact_extraction': True,
                'contradiction_detection': True,
                'continuous_learning': True,
                'no_external_llms': True
            }
        }

    def _empty_response(self, session_id: str, query: str, message: str) -> Dict:
        """Generate empty response structure"""
        return {
            'session_id': session_id,
            'query': query,
            'summary': message,
            'key_facts': [],
            'sources': [],
            'contradictions': [],
            'cached': False,
            'confidence': 0.0
        }

    def _extract_facts_from_response(self, response: str) -> List[str]:
        """Extract facts from a cached response"""
        # Simple extraction - can be enhanced
        sentences = response.split('.')
        facts = [s.strip() for s in sentences if len(s.strip()) > 20]
        return facts[:5]

    def _calculate_confidence(self, sources: List[Dict], contradictions: List[Dict]) -> float:
        """Calculate confidence score for the response"""
        if not sources:
            return 0.0
        
        # Base confidence on source relevance scores
        avg_relevance = sum(s.get('relevance_score', 0.5) for s in sources) / len(sources)
        
        # Reduce confidence if there are contradictions
        contradiction_penalty = min(0.3, len(contradictions) * 0.1)
        
        confidence = max(0.0, min(1.0, avg_relevance - contradiction_penalty))
        
        return round(confidence, 2)

    def _trigger_background_training(self):
        """Trigger background training (in production, this would be async)"""
        try:
            # For now, run synchronously
            # In production, use Celery or similar job queue
            self.training_engine.train()
        except Exception as e:
            logger.error(f"Background training failed: {e}")

# Singleton instance
_engine_instance = None

def get_engine() -> QFCoreEngine:
    """Get or create the QF Core Engine instance"""
    global _engine_instance
    if _engine_instance is None:
        _engine_instance = QFCoreEngine()
    return _engine_instance