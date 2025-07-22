"""Vector store module for QF Core Engine's memory system"""

import faiss
import numpy as np
import json
import pickle
from pathlib import Path
from typing import List, Dict, Tuple, Optional
import logging
from datetime import datetime
from config import VECTOR_DB_PATH, EMBEDDING_DIMENSION

logger = logging.getLogger(__name__)

class VectorStore:
    def __init__(self):
        self.index_path = Path(VECTOR_DB_PATH)
        self.index_path.mkdir(parents=True, exist_ok=True)
        
        self.index_file = self.index_path / "faiss.index"
        self.metadata_file = self.index_path / "metadata.json"
        self.id_map_file = self.index_path / "id_map.pkl"
        
        self.load_or_create_index()

    def load_or_create_index(self):
        """Load existing index or create new one"""
        if self.index_file.exists() and self.metadata_file.exists():
            logger.info("Loading existing vector index...")
            self.index = faiss.read_index(str(self.index_file))
            with open(self.metadata_file, 'r') as f:
                self.metadata = json.load(f)
            with open(self.id_map_file, 'rb') as f:
                self.id_to_idx = pickle.load(f)
        else:
            logger.info("Creating new vector index...")
            self.index = faiss.IndexFlatL2(EMBEDDING_DIMENSION)
            self.metadata = {}
            self.id_to_idx = {}
            self.save_index()

    def save_index(self):
        """Save index and metadata to disk"""
        faiss.write_index(self.index, str(self.index_file))
        with open(self.metadata_file, 'w') as f:
            json.dump(self.metadata, f, indent=2)
        with open(self.id_map_file, 'wb') as f:
            pickle.dump(self.id_to_idx, f)

    def add_memory(self, 
                   memory_id: str,
                   embedding: np.ndarray,
                   query: str,
                   response: str,
                   sources: List[Dict],
                   feedback: Optional[str] = None):
        """Add a memory to the vector store"""
        # Ensure embedding is the right shape
        if embedding.ndim == 1:
            embedding = embedding.reshape(1, -1)
        
        # Add to FAISS index
        idx = self.index.ntotal
        self.index.add(embedding.astype('float32'))
        
        # Store metadata
        self.metadata[str(idx)] = {
            'id': memory_id,
            'query': query,
            'response': response,
            'sources': sources,
            'feedback': feedback,
            'timestamp': datetime.now().isoformat(),
            'access_count': 0
        }
        
        # Update ID mapping
        self.id_to_idx[memory_id] = idx
        
        # Save periodically
        if idx % 10 == 0:
            self.save_index()

    def search_similar(self, 
                      query_embedding: np.ndarray,
                      k: int = 5,
                      threshold: float = 0.8) -> List[Dict]:
        """Search for similar memories"""
        if self.index.ntotal == 0:
            return []
        
        # Ensure embedding is the right shape
        if query_embedding.ndim == 1:
            query_embedding = query_embedding.reshape(1, -1)
        
        # Search
        distances, indices = self.index.search(query_embedding.astype('float32'), 
                                             min(k, self.index.ntotal))
        
        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx >= 0:  # Valid index
                similarity = 1 / (1 + dist)  # Convert distance to similarity
                if similarity >= threshold:
                    metadata = self.metadata.get(str(idx), {})
                    metadata['similarity'] = float(similarity)
                    # Increment access count
                    metadata['access_count'] = metadata.get('access_count', 0) + 1
                    results.append(metadata)
        
        # Save updated access counts
        self.save_index()
        
        return results

    def update_feedback(self, memory_id: str, feedback: str):
        """Update feedback for a memory"""
        if memory_id in self.id_to_idx:
            idx = self.id_to_idx[memory_id]
            if str(idx) in self.metadata:
                self.metadata[str(idx)]['feedback'] = feedback
                self.metadata[str(idx)]['feedback_timestamp'] = datetime.now().isoformat()
                self.save_index()

    def get_statistics(self) -> Dict:
        """Get statistics about the vector store"""
        total_memories = self.index.ntotal
        
        if total_memories == 0:
            return {
                'total_memories': 0,
                'memories_with_feedback': 0,
                'average_access_count': 0
            }
        
        feedback_count = sum(1 for m in self.metadata.values() if m.get('feedback'))
        total_access = sum(m.get('access_count', 0) for m in self.metadata.values())
        
        return {
            'total_memories': total_memories,
            'memories_with_feedback': feedback_count,
            'average_access_count': total_access / total_memories if total_memories > 0 else 0,
            'feedback_rate': feedback_count / total_memories if total_memories > 0 else 0
        }

    def get_popular_queries(self, limit: int = 10) -> List[Dict]:
        """Get most accessed queries"""
        memories = list(self.metadata.values())
        memories.sort(key=lambda x: x.get('access_count', 0), reverse=True)
        
        return [
            {
                'query': m['query'],
                'access_count': m['access_count'],
                'feedback': m.get('feedback', 'none')
            }
            for m in memories[:limit]
        ]

    def cleanup_old_memories(self, days: int = 30, min_access: int = 1):
        """Remove old memories with low access"""
        from datetime import datetime, timedelta
        
        cutoff_date = datetime.now() - timedelta(days=days)
        indices_to_remove = []
        
        for idx_str, metadata in list(self.metadata.items()):
            timestamp = datetime.fromisoformat(metadata['timestamp'])
            access_count = metadata.get('access_count', 0)
            
            if timestamp < cutoff_date and access_count < min_access:
                indices_to_remove.append(int(idx_str))
                del self.metadata[idx_str]
        
        # Note: Actually removing vectors from FAISS is complex
        # For now, we just remove metadata
        # In production, you'd want to rebuild the index periodically
        
        logger.info(f"Cleaned up {len(indices_to_remove)} old memories")
        self.save_index()