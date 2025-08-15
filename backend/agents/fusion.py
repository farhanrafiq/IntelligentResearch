"""
Agent Fusion - Multi-agent pipeline orchestration
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class AgentFusion:
    """Orchestrates multi-agent pipelines"""
    
    def __init__(self, agents: Dict[str, Any]):
        self.agents = agents
    
    async def execute_pipeline(
        self,
        query: str,
        roles: List[str],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute multi-agent pipeline with typed handoffs
        
        Args:
            query: User query
            roles: List of agent roles to execute
            context: Shared context
            
        Returns:
            Combined results from all agents
        """
        results = {}
        accumulated_context = context.copy()
        
        for role in roles:
            if role not in self.agents:
                logger.warning(f"Agent {role} not found")
                continue
            
            agent = self.agents[role]
            
            # Execute agent with accumulated context
            try:
                agent_result = await agent.execute(query, accumulated_context)
                results[role] = agent_result
                
                # Update context for next agent
                accumulated_context = self._update_context(
                    accumulated_context,
                    role,
                    agent_result
                )
                
            except Exception as e:
                logger.error(f"Agent {role} failed: {str(e)}")
                results[role] = {"error": str(e)}
        
        # Compose final result
        return self._compose_results(results, roles)
    
    def _update_context(
        self,
        context: Dict[str, Any],
        role: str,
        result: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Update context with agent results for next agent"""
        updated = context.copy()
        
        # Add agent results to context
        if "agent_results" not in updated:
            updated["agent_results"] = {}
        
        updated["agent_results"][role] = result
        
        # Special handoffs based on role
        if role == "researcher":
            # Researcher provides facts for others
            updated["research_facts"] = result.get("facts", [])
            updated["research_summary"] = result.get("summary", "")
            
        elif role == "strategist":
            # Strategist provides framework analysis
            updated["strategic_analysis"] = result.get("analysis", "")
            updated["strategic_recommendations"] = result.get("recommendations", [])
            
        elif role == "evaluator":
            # Evaluator provides risks and fixes
            updated["identified_risks"] = result.get("risks", [])
            updated["proposed_fixes"] = result.get("fixes", [])
            
        elif role == "creative":
            # Creative provides concepts
            updated["creative_concepts"] = result.get("concepts", [])
            
        elif role == "dev":
            # Developer provides implementation
            updated["implementation"] = result.get("implementation", "")
            updated["code_snippets"] = result.get("code", "")
        
        return updated
    
    def _compose_results(
        self,
        results: Dict[str, Dict],
        roles: List[str]
    ) -> Dict[str, Any]:
        """Compose results from multiple agents"""
        
        # Merge results based on agent order
        composed = {}
        
        # Primary agent (first in pipeline) provides base
        if roles and roles[0] in results:
            primary = results[roles[0]]
            composed.update(primary)
        
        # Add unique contributions from other agents
        for role in roles[1:]:
            if role in results:
                agent_result = results[role]
                
                # Merge specific fields
                if "recommendations" in agent_result:
                    if "recommendations" not in composed:
                        composed["recommendations"] = []
                    composed["recommendations"].extend(agent_result["recommendations"])
                
                if "risks" in agent_result:
                    if "risks" not in composed:
                        composed["risks"] = []
                    composed["risks"].extend(agent_result["risks"])
                
                if "code" in agent_result:
                    composed["code"] = agent_result["code"]
                
                if "analysis" in agent_result and "analysis" not in composed:
                    composed["analysis"] = agent_result["analysis"]
        
        # Add metadata
        composed["pipeline_metadata"] = {
            "agents_used": roles,
            "successful_agents": [r for r in roles if r in results and "error" not in results[r]],
            "failed_agents": [r for r in roles if r in results and "error" in results[r]]
        }
        
        return composed