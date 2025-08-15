"""
Agent Memory - Per-agent memory storage
"""

import logging
import json
from typing import Dict, Any, List, Optional
from pathlib import Path
from datetime import datetime

logger = logging.getLogger(__name__)

class AgentMemory:
    """Per-agent vector and key-value memory storage"""
    
    def __init__(self):
        self.memory_path = Path("backend/cognition/memory/agent_storage")
        self.memory_path.mkdir(exist_ok=True, parents=True)
        self.memories = {}
        self._load_memories()
    
    def store(self, agent_id: str, key: str, value: Any, metadata: Optional[Dict] = None):
        """
        Store memory for an agent
        
        Args:
            agent_id: Agent identifier
            key: Memory key
            value: Memory value
            metadata: Optional metadata
        """
        if agent_id not in self.memories:
            self.memories[agent_id] = {}
        
        self.memories[agent_id][key] = {
            "value": value,
            "metadata": metadata or {},
            "timestamp": datetime.now().isoformat()
        }
        
        self._save_agent_memory(agent_id)
    
    def retrieve(self, agent_id: str, key: str) -> Optional[Any]:
        """
        Retrieve memory for an agent
        
        Args:
            agent_id: Agent identifier
            key: Memory key
            
        Returns:
            Memory value if exists
        """
        if agent_id in self.memories and key in self.memories[agent_id]:
            return self.memories[agent_id][key]["value"]
        return None
    
    def search(self, agent_id: str, query: str, limit: int = 5) -> List[Dict]:
        """
        Search agent memories
        
        Args:
            agent_id: Agent identifier
            query: Search query
            limit: Maximum results
            
        Returns:
            List of matching memories
        """
        if agent_id not in self.memories:
            return []
        
        results = []
        query_lower = query.lower()
        
        for key, memory in self.memories[agent_id].items():
            # Simple keyword search
            if query_lower in key.lower() or query_lower in str(memory["value"]).lower():
                results.append({
                    "key": key,
                    "value": memory["value"],
                    "timestamp": memory["timestamp"]
                })
        
        # Sort by timestamp (most recent first)
        results.sort(key=lambda x: x["timestamp"], reverse=True)
        
        return results[:limit]
    
    def get_agent_context(self, agent_id: str) -> Dict[str, Any]:
        """
        Get full context for an agent
        
        Args:
            agent_id: Agent identifier
            
        Returns:
            Agent's full memory context
        """
        if agent_id not in self.memories:
            return {}
        
        # Get recent memories
        recent = []
        for key, memory in self.memories[agent_id].items():
            recent.append({
                "key": key,
                "value": memory["value"],
                "timestamp": memory["timestamp"]
            })
        
        # Sort by timestamp
        recent.sort(key=lambda x: x["timestamp"], reverse=True)
        
        return {
            "total_memories": len(self.memories[agent_id]),
            "recent": recent[:10]
        }
    
    def clear_agent_memory(self, agent_id: str):
        """Clear all memories for an agent"""
        if agent_id in self.memories:
            del self.memories[agent_id]
            
            # Delete file
            agent_file = self.memory_path / f"{agent_id}.json"
            if agent_file.exists():
                agent_file.unlink()
    
    def _load_memories(self):
        """Load all agent memories from storage"""
        for agent_file in self.memory_path.glob("*.json"):
            agent_id = agent_file.stem
            try:
                with open(agent_file, 'r') as f:
                    self.memories[agent_id] = json.load(f)
            except Exception as e:
                logger.error(f"Failed to load memory for {agent_id}: {str(e)}")
    
    def _save_agent_memory(self, agent_id: str):
        """Save memory for specific agent"""
        if agent_id not in self.memories:
            return
        
        agent_file = self.memory_path / f"{agent_id}.json"
        
        try:
            with open(agent_file, 'w') as f:
                json.dump(self.memories[agent_id], f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save memory for {agent_id}: {str(e)}")