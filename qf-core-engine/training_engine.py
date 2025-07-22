"""Training engine for continuous learning in QF Core Engine"""

import logging
import numpy as np
from sklearn.cluster import KMeans, DBSCAN
from sklearn.decomposition import PCA
from typing import List, Dict, Tuple
from datetime import datetime, timedelta
import json
from pathlib import Path
import pickle
from config import MIN_QUERIES_FOR_TRAINING, TRAINING_BATCH_SIZE, CLUSTERING_MIN_SAMPLES, DATA_DIR

logger = logging.getLogger(__name__)

class TrainingEngine:
    def __init__(self, vector_store, feedback_manager, nlp_processor):
        self.vector_store = vector_store
        self.feedback_manager = feedback_manager
        self.nlp_processor = nlp_processor
        
        self.model_path = DATA_DIR / "trained_models"
        self.model_path.mkdir(exist_ok=True)
        
        self.clustering_model = None
        self.query_clusters = {}
        self.source_rankings = {}
        self.response_patterns = {}
        
        self.load_trained_models()

    def load_trained_models(self):
        """Load previously trained models if they exist"""
        try:
            cluster_file = self.model_path / "query_clusters.pkl"
            if cluster_file.exists():
                with open(cluster_file, 'rb') as f:
                    self.query_clusters = pickle.load(f)
                logger.info(f"Loaded {len(self.query_clusters)} query clusters")
            
            ranking_file = self.model_path / "source_rankings.json"
            if ranking_file.exists():
                with open(ranking_file, 'r') as f:
                    self.source_rankings = json.load(f)
                logger.info(f"Loaded source rankings for {len(self.source_rankings)} domains")
            
            pattern_file = self.model_path / "response_patterns.json"
            if pattern_file.exists():
                with open(pattern_file, 'r') as f:
                    self.response_patterns = json.load(f)
                logger.info(f"Loaded {len(self.response_patterns)} response patterns")
                
        except Exception as e:
            logger.error(f"Error loading trained models: {e}")

    def save_trained_models(self):
        """Save trained models to disk"""
        try:
            # Save query clusters
            with open(self.model_path / "query_clusters.pkl", 'wb') as f:
                pickle.dump(self.query_clusters, f)
            
            # Save source rankings
            with open(self.model_path / "source_rankings.json", 'w') as f:
                json.dump(self.source_rankings, f, indent=2)
            
            # Save response patterns
            with open(self.model_path / "response_patterns.json", 'w') as f:
                json.dump(self.response_patterns, f, indent=2)
                
            logger.info("Saved trained models to disk")
            
        except Exception as e:
            logger.error(f"Error saving trained models: {e}")

    def train(self):
        """Run a training cycle based on accumulated data"""
        logger.info("Starting training cycle...")
        
        stats = self.vector_store.get_statistics()
        if stats['total_memories'] < MIN_QUERIES_FOR_TRAINING:
            logger.info(f"Not enough data for training: {stats['total_memories']} < {MIN_QUERIES_FOR_TRAINING}")
            return
        
        # Get learning insights
        insights = self.feedback_manager.get_learning_insights()
        
        # Train on different aspects
        self.train_query_clusters()
        self.train_source_rankings(insights)
        self.train_response_patterns()
        
        # Save models
        self.save_trained_models()
        
        # Log training results
        logger.info(f"Training completed. Clusters: {len(self.query_clusters)}, "
                   f"Ranked sources: {len(self.source_rankings)}, "
                   f"Response patterns: {len(self.response_patterns)}")

    def train_query_clusters(self):
        """Cluster similar queries to understand user intent patterns"""
        logger.info("Training query clusters...")
        
        # Get all queries from vector store
        popular_queries = self.vector_store.get_popular_queries(limit=1000)
        
        if len(popular_queries) < CLUSTERING_MIN_SAMPLES:
            logger.info("Not enough queries for clustering")
            return
        
        # Embed queries
        query_texts = [q['query'] for q in popular_queries]
        embeddings = self.nlp_processor.embed_texts(query_texts)
        
        # Reduce dimensions for clustering
        if embeddings.shape[0] > 50:
            pca = PCA(n_components=min(50, embeddings.shape[0]))
            embeddings_reduced = pca.fit_transform(embeddings)
        else:
            embeddings_reduced = embeddings
        
        # Cluster queries
        n_clusters = min(10, len(query_texts) // 10)
        if n_clusters > 1:
            kmeans = KMeans(n_clusters=n_clusters, random_state=42)
            cluster_labels = kmeans.fit_predict(embeddings_reduced)
            
            # Store clusters with representative queries
            self.query_clusters = {}
            for i in range(n_clusters):
                cluster_queries = [query_texts[j] for j in range(len(query_texts)) 
                                 if cluster_labels[j] == i]
                if cluster_queries:
                    # Find most representative query (closest to centroid)
                    cluster_embeddings = embeddings[cluster_labels == i]
                    centroid = cluster_embeddings.mean(axis=0)
                    distances = np.linalg.norm(cluster_embeddings - centroid, axis=1)
                    representative_idx = np.argmin(distances)
                    
                    self.query_clusters[f"cluster_{i}"] = {
                        'representative_query': cluster_queries[representative_idx],
                        'query_count': len(cluster_queries),
                        'sample_queries': cluster_queries[:5],
                        'centroid': centroid.tolist()
                    }

    def train_source_rankings(self, insights: Dict):
        """Update source rankings based on feedback"""
        logger.info("Training source rankings...")
        
        # Get source reliability stats
        if 'overall_stats' in insights and 'top_reliable_sources' in insights['overall_stats']:
            for source_info in insights['overall_stats']['top_reliable_sources']:
                domain = source_info['domain']
                score = source_info['score']
                count = source_info['count']
                
                # Weighted score based on count
                weight = min(1.0, count / 50)  # Cap weight at 50 interactions
                weighted_score = score * weight + 0.5 * (1 - weight)
                
                self.source_rankings[domain] = {
                    'reliability_score': weighted_score,
                    'interaction_count': count,
                    'last_updated': datetime.now().isoformat()
                }

    def train_response_patterns(self):
        """Learn patterns in successful responses"""
        logger.info("Training response patterns...")
        
        # Analyze query patterns from feedback
        patterns = self.feedback_manager.analyze_query_patterns()
        
        # Group patterns by score ranges
        high_success_patterns = [p for p in patterns if p['score'] > 0.7]
        low_success_patterns = [p for p in patterns if p['score'] < 0.3]
        
        self.response_patterns = {
            'high_success_keywords': [p['pattern'] for p in high_success_patterns],
            'low_success_keywords': [p['pattern'] for p in low_success_patterns],
            'optimal_response_length': self._estimate_optimal_length(),
            'preferred_fact_count': 5,  # Can be learned from feedback
            'timestamp': datetime.now().isoformat()
        }

    def _estimate_optimal_length(self) -> int:
        """Estimate optimal response length based on feedback"""
        # This is a simplified version - in production, you'd analyze
        # response lengths correlated with positive feedback
        return 500  # Default to 500 characters

    def get_query_cluster(self, query: str) -> Optional[Dict]:
        """Find which cluster a query belongs to"""
        if not self.query_clusters:
            return None
        
        query_embedding = self.nlp_processor.embed_text(query)
        
        # Find closest cluster
        min_distance = float('inf')
        closest_cluster = None
        
        for cluster_id, cluster_info in self.query_clusters.items():
            centroid = np.array(cluster_info['centroid'])
            distance = np.linalg.norm(query_embedding - centroid)
            
            if distance < min_distance:
                min_distance = distance
                closest_cluster = cluster_info
        
        return closest_cluster

    def get_source_ranking(self, domain: str) -> float:
        """Get reliability ranking for a source domain"""
        if domain in self.source_rankings:
            return self.source_rankings[domain]['reliability_score']
        return 0.5  # Default neutral score

    def should_retrain(self) -> bool:
        """Check if retraining is needed"""
        # Check if we have enough new data
        stats = self.vector_store.get_statistics()
        
        # Check last training time
        if self.response_patterns and 'timestamp' in self.response_patterns:
            last_training = datetime.fromisoformat(self.response_patterns['timestamp'])
            days_since_training = (datetime.now() - last_training).days
            
            # Retrain if:
            # - More than 7 days have passed
            # - We have 50+ new queries
            # - Feedback rate has changed significantly
            if days_since_training > 7 or stats['total_memories'] > MIN_QUERIES_FOR_TRAINING * 1.5:
                return True
        
        # First time training
        if not self.response_patterns:
            return stats['total_memories'] >= MIN_QUERIES_FOR_TRAINING
        
        return False

    def apply_learning(self, query: str, sources: List[Dict]) -> Dict:
        """Apply learned patterns to improve results"""
        improvements = {}
        
        # Check query cluster
        cluster = self.get_query_cluster(query)
        if cluster:
            improvements['query_cluster'] = cluster['representative_query']
            improvements['similar_queries'] = cluster['sample_queries']
        
        # Rank sources based on learning
        ranked_sources = []
        for source in sources:
            domain = self._extract_domain(source.get('url', ''))
            if domain:
                score = self.get_source_ranking(domain)
                source['learned_reliability'] = score
                ranked_sources.append(source)
        
        # Sort by learned reliability
        ranked_sources.sort(key=lambda x: x.get('learned_reliability', 0.5), reverse=True)
        improvements['ranked_sources'] = ranked_sources
        
        # Apply response patterns
        if self.response_patterns:
            improvements['optimal_length'] = self.response_patterns.get('optimal_response_length', 500)
            improvements['success_keywords'] = self.response_patterns.get('high_success_keywords', [])
            improvements['avoid_keywords'] = self.response_patterns.get('low_success_keywords', [])
        
        return improvements

    def _extract_domain(self, url: str) -> Optional[str]:
        """Extract domain from URL"""
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            return parsed.netloc.lower()
        except:
            return None