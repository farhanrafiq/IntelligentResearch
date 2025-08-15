"""
Normal Mode Runner - Main orchestrator for Q-Eli S1
"""

import asyncio
import logging
from typing import List, Dict, Optional, Any
from datetime import datetime

from .plan import IntentPlanner
from .search import WebSearcher
from .fetch import ContentFetcher
from .extract import ContentExtractor
from .rank import ContentRanker
from .summarize import Summarizer
from .reason import Reasoner
from .compose import ResponseComposer
from .redact import Redactor
from .score import ConfidenceScorer

from backend.agents.researcher import ResearcherAgent
from backend.agents.strategist import StrategistAgent
from backend.agents.evaluator import EvaluatorAgent
from backend.agents.uiux import UIUXAgent
from backend.agents.dev import DeveloperAgent
from backend.agents.creative import CreativeAgent
from backend.agents.fusion import AgentFusion

from backend.cognition.reflection import SelfCritique
from backend.cognition.replay import ReplayRecorder
from backend.cognition.persona import PersonaAdapter
from backend.cognition.worldview import WorldviewManager
from backend.cognition.ethics import EthicsSliders
from backend.cognition.bias import BiasDetector

logger = logging.getLogger(__name__)

class NormalModeRunner:
    """Main orchestrator for Normal Mode processing"""
    
    def __init__(self):
        # Core components
        self.planner = IntentPlanner()
        self.searcher = WebSearcher()
        self.fetcher = ContentFetcher()
        self.extractor = ContentExtractor()
        self.ranker = ContentRanker()
        self.summarizer = Summarizer()
        self.reasoner = Reasoner()
        self.composer = ResponseComposer()
        self.redactor = Redactor()
        self.scorer = ConfidenceScorer()
        
        # Agents
        self.agents = {
            "researcher": ResearcherAgent(),
            "strategist": StrategistAgent(),
            "evaluator": EvaluatorAgent(),
            "uiux": UIUXAgent(),
            "dev": DeveloperAgent(),
            "creative": CreativeAgent()
        }
        self.fusion = AgentFusion(self.agents)
        
        # Cognition modules
        self.critique = SelfCritique()
        self.replay = ReplayRecorder()
        self.persona = PersonaAdapter()
        self.worldview = WorldviewManager()
        self.ethics = EthicsSliders()
        self.bias = BiasDetector()
    
    async def process(
        self,
        query: str,
        roles: Optional[List[str]] = None,
        worldview: Optional[str] = None,
        sliders: Optional[Dict[str, float]] = None
    ) -> Dict[str, Any]:
        """
        Main processing pipeline for Normal Mode
        """
        start_time = datetime.now()
        
        # Initialize replay timeline
        self.replay.start_recording()
        
        try:
            # Step 1: Intent analysis and planning
            self.replay.record("plan", "Analyzing query intent")
            intent_data = await self.planner.analyze(query, worldview, sliders)
            
            # Step 2: Determine which agents to use
            if not roles:
                roles = intent_data.get("recommended_roles", ["researcher"])
            
            # Step 3: Retrieval pipeline (if needed)
            sources = []
            chunks = []
            
            if intent_data.get("retrieval_required", True):
                # Search
                self.replay.record("search", f"Searching web with {intent_data.get('search_count', 15)} results")
                search_results = await self.searcher.search(query, max_results=intent_data.get("search_count", 15))
                
                # Fetch content
                self.replay.record("fetch", f"Fetching content from {len(search_results)} sources")
                fetched_content = await self.fetcher.fetch_all(search_results)
                
                # Extract and clean
                self.replay.record("extract", "Extracting and cleaning content")
                chunks = await self.extractor.extract_all(fetched_content)
                
                # Rank
                self.replay.record("rank", f"Ranking {len(chunks)} chunks")
                ranked_chunks = await self.ranker.rank(query, chunks)
                
                # Summarize
                self.replay.record("summarize", "Generating fact pack from top chunks")
                summaries = await self.summarizer.summarize_chunks(ranked_chunks[:6])
                
                # Prepare sources
                sources = [
                    {
                        "title": chunk.get("title", ""),
                        "url": chunk.get("url", ""),
                        "snippet": chunk.get("summary", chunk.get("text", "")[:200])
                    }
                    for chunk in ranked_chunks[:6]
                ]
            
            # Step 4: Agent execution
            self.replay.record("agents", f"Executing agents: {', '.join(roles)}")
            
            agent_results = {}
            if len(roles) > 1:
                # Use fusion for multi-agent pipeline
                agent_results = await self.fusion.execute_pipeline(
                    query=query,
                    roles=roles,
                    context={
                        "intent": intent_data,
                        "sources": sources,
                        "sliders": sliders or {}
                    }
                )
            else:
                # Single agent execution
                for role in roles:
                    if role in self.agents:
                        agent_results[role] = await self.agents[role].execute(
                            query=query,
                            context={
                                "intent": intent_data,
                                "sources": sources,
                                "sliders": sliders or {}
                            }
                        )
            
            # Step 5: Reasoning (if applicable)
            reasoning_result = None
            if intent_data.get("reasoning_type"):
                self.replay.record("reason", f"Applying {intent_data['reasoning_type']} reasoning")
                reasoning_result = await self.reasoner.process(query, intent_data["reasoning_type"])
            
            # Step 6: Compose response
            self.replay.record("compose", "Composing final response")
            composed = await self.composer.compose(
                query=query,
                intent=intent_data,
                agent_results=agent_results,
                sources=sources,
                reasoning=reasoning_result,
                sliders=sliders or {}
            )
            
            # Step 7: Self-critique (if confidence < 0.75)
            initial_confidence = await self.scorer.calculate(sources, composed["answer"])
            
            if initial_confidence < 0.75:
                self.replay.record("critique", f"Self-critique triggered (confidence: {initial_confidence:.2f})")
                critique_result = await self.critique.critique(composed["answer"], sources)
                
                if critique_result.get("needs_revision"):
                    self.replay.record("revise", "Revising based on critique")
                    composed = await self.composer.revise(
                        original=composed,
                        critique=critique_result,
                        sources=sources
                    )
            
            # Step 8: Redaction
            self.replay.record("redact", "Applying redaction and answer-first enforcement")
            final_answer = await self.redactor.redact(
                text=composed["answer"],
                intent=intent_data["intent_type"]
            )
            
            # Step 9: Final scoring
            final_confidence = await self.scorer.calculate(sources, final_answer)
            
            # Step 10: Bias detection
            bias_disclosure = await self.bias.detect(sources, final_answer)
            
            # Build final response
            response = {
                "answer": final_answer,
                "bullets": composed.get("bullets", []),
                "sources": sources,
                "reasoning_summary": composed.get("reasoning_summary", "Analysis completed using retrieval and reasoning."),
                "confidence": final_confidence,
                "replay_timeline": self.replay.get_timeline(),
                "bias_disclosure": bias_disclosure,
                "used_roles": roles,
                "error": None
            }
            
            return response
            
        except Exception as e:
            logger.error(f"Error in NormalModeRunner: {str(e)}")
            return {
                "answer": "An error occurred during processing.",
                "bullets": [],
                "sources": [],
                "reasoning_summary": "Processing failed",
                "confidence": 0.0,
                "replay_timeline": self.replay.get_timeline(),
                "bias_disclosure": None,
                "used_roles": roles or [],
                "error": str(e)
            }