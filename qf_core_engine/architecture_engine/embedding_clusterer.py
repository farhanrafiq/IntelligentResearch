"""
Embedding Clusterer - Creates semantic and logical clusters of knowledge
"""

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans, DBSCAN
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.decomposition import PCA
import json
from typing import List, Dict, Tuple, Optional
import pickle
from pathlib import Path

class EmbeddingClusterer:
    def __init__(self, model_path: str = "qf_core_engine/architecture_engine/models/"):
        self.model_path = Path(model_path)
        self.model_path.mkdir(parents=True, exist_ok=True)
        self.vectorizer = TfidfVectorizer(max_features=1000, ngram_range=(1, 3))
        self.clusters = {}
        self.cluster_model = None
        self.pca = PCA(n_components=50)
    
    def create_embeddings(self, texts: List[str]) -> np.ndarray:
        """Create TF-IDF embeddings for texts"""
        if len(texts) < 2:
            return np.array([[0.0] * 100])  # Return dummy embedding
        
        try:
            embeddings = self.vectorizer.fit_transform(texts)
            return embeddings.toarray()
        except Exception as e:
            print(f"Error creating embeddings: {e}")
            return np.zeros((len(texts), 100))
    
    def cluster_queries(self, queries: List[Dict], method: str = "kmeans", 
                       n_clusters: int = None) -> Dict[int, List[int]]:
        """Cluster queries based on semantic similarity"""
        if not queries:
            return {}
        
        # Extract text for clustering
        texts = []
        for q in queries:
            text = f"{q['query']} {q.get('mode', '')} {q.get('output', '')[:200]}"
            texts.append(text)
        
        # Create embeddings
        embeddings = self.create_embeddings(texts)
        
        if embeddings.shape[0] < 2:
            return {0: list(range(len(queries)))}
        
        # Reduce dimensions if necessary
        if embeddings.shape[1] > 50 and embeddings.shape[0] > 50:
            embeddings = self.pca.fit_transform(embeddings)
        
        # Perform clustering
        if method == "kmeans":
            if n_clusters is None:
                n_clusters = min(max(3, len(queries) // 10), 20)
            n_clusters = min(n_clusters, len(queries))
            self.cluster_model = KMeans(n_clusters=n_clusters, random_state=42)
        else:  # DBSCAN
            self.cluster_model = DBSCAN(eps=0.3, min_samples=2)
        
        labels = self.cluster_model.fit_predict(embeddings)
        
        # Group by cluster
        clusters = {}
        for idx, label in enumerate(labels):
            if label not in clusters:
                clusters[label] = []
            clusters[label].append(idx)
        
        # Store cluster information
        self._analyze_clusters(clusters, queries)
        
        return clusters
    
    def find_similar(self, query_text: str, reference_texts: List[str], 
                    top_k: int = 5) -> List[Tuple[int, float]]:
        """Find most similar texts to a query"""
        if not reference_texts:
            return []
        
        # Create embeddings for all texts
        all_texts = [query_text] + reference_texts
        embeddings = self.create_embeddings(all_texts)
        
        if embeddings.shape[0] < 2:
            return [(0, 1.0)]
        
        # Calculate similarities
        query_embedding = embeddings[0:1]
        ref_embeddings = embeddings[1:]
        
        similarities = cosine_similarity(query_embedding, ref_embeddings)[0]
        
        # Get top-k most similar
        top_indices = np.argsort(similarities)[-top_k:][::-1]
        results = [(idx, similarities[idx]) for idx in top_indices]
        
        return results
    
    def identify_logical_patterns(self, queries: List[Dict]) -> Dict[str, List[Dict]]:
        """Identify logical reasoning patterns in queries"""
        patterns = {
            'syllogistic': [],
            'conditional': [],
            'comparative': [],
            'causal': [],
            'definitional': [],
            'mathematical': [],
            'contradictory': []
        }
        
        for query in queries:
            q_text = query['query'].lower()
            
            # Syllogistic patterns
            if any(word in q_text for word in ['all', 'some', 'no', 'every']) and \
               any(word in q_text for word in ['is', 'are', 'therefore']):
                patterns['syllogistic'].append(query)
            
            # Conditional patterns
            if any(phrase in q_text for phrase in ['if', 'then', 'when', 'unless']):
                patterns['conditional'].append(query)
            
            # Comparative patterns
            if any(word in q_text for word in ['more', 'less', 'better', 'worse', 'than']):
                patterns['comparative'].append(query)
            
            # Causal patterns
            if any(word in q_text for word in ['because', 'cause', 'effect', 'result', 'why']):
                patterns['causal'].append(query)
            
            # Definitional patterns
            if any(phrase in q_text for phrase in ['what is', 'define', 'meaning of']):
                patterns['definitional'].append(query)
            
            # Mathematical patterns
            if any(char in q_text for char in ['+', '-', '*', '/', '=']) or \
               any(word in q_text for word in ['calculate', 'solve', 'equation']):
                patterns['mathematical'].append(query)
            
            # Contradictory patterns
            if query.get('contradiction_detected', False) or \
               'contradiction' in query.get('output', '').lower():
                patterns['contradictory'].append(query)
        
        return patterns
    
    def _analyze_clusters(self, clusters: Dict[int, List[int]], queries: List[Dict]):
        """Analyze cluster characteristics"""
        cluster_analysis = {}
        
        for cluster_id, indices in clusters.items():
            cluster_queries = [queries[i] for i in indices]
            
            # Calculate cluster statistics
            avg_success = np.mean([q.get('success_score', 0.5) for q in cluster_queries])
            modes = [q.get('mode', 'unknown') for q in cluster_queries]
            mode_dist = {mode: modes.count(mode) / len(modes) for mode in set(modes)}
            
            # Find common keywords
            all_words = ' '.join([q['query'] for q in cluster_queries]).lower().split()
            word_freq = {}
            for word in all_words:
                if len(word) > 3:  # Skip short words
                    word_freq[word] = word_freq.get(word, 0) + 1
            
            top_words = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)[:10]
            
            cluster_analysis[cluster_id] = {
                'size': len(indices),
                'avg_success_score': avg_success,
                'mode_distribution': mode_dist,
                'top_keywords': [word for word, _ in top_words],
                'query_indices': indices
            }
        
        self.clusters = cluster_analysis
    
    def save_model(self):
        """Save clustering models and analysis"""
        model_data = {
            'vectorizer': self.vectorizer,
            'cluster_model': self.cluster_model,
            'clusters': self.clusters,
            'pca': self.pca
        }
        
        with open(self.model_path / 'clustering_model.pkl', 'wb') as f:
            pickle.dump(model_data, f)
    
    def load_model(self):
        """Load saved clustering models"""
        model_file = self.model_path / 'clustering_model.pkl'
        if model_file.exists():
            with open(model_file, 'rb') as f:
                model_data = pickle.load(f)
                self.vectorizer = model_data['vectorizer']
                self.cluster_model = model_data['cluster_model']
                self.clusters = model_data['clusters']
                self.pca = model_data.get('pca', self.pca)
                return True
        return False
    
    def get_cluster_insights(self) -> List[Dict]:
        """Get actionable insights from clustering analysis"""
        insights = []
        
        for cluster_id, analysis in self.clusters.items():
            if analysis['avg_success_score'] > 0.7:
                insights.append({
                    'type': 'high_performing_cluster',
                    'cluster_id': cluster_id,
                    'keywords': analysis['top_keywords'][:5],
                    'recommendation': f"Pattern successful for queries about: {', '.join(analysis['top_keywords'][:3])}"
                })
            elif analysis['avg_success_score'] < 0.3:
                insights.append({
                    'type': 'low_performing_cluster',
                    'cluster_id': cluster_id,
                    'keywords': analysis['top_keywords'][:5],
                    'recommendation': f"Needs improvement for queries about: {', '.join(analysis['top_keywords'][:3])}"
                })
        
        return insights