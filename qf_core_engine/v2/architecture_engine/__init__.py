"""Architecture Engine - Self-training components"""

from .memory_manager import MemoryManager
from .embedding_clusterer import EmbeddingClusterer
from .training_loop import TrainingLoop
from .heuristic_updater import HeuristicUpdater

__all__ = [
    "MemoryManager",
    "EmbeddingClusterer",
    "TrainingLoop",
    "HeuristicUpdater"
]