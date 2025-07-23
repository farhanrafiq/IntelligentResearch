"""
Training Loop - Core retrainer for logic and summaries
"""

import time
from datetime import datetime, timedelta
import json
import threading
from typing import Dict, List, Optional
from .memory_manager import MemoryManager
from .embedding_clusterer import EmbeddingClusterer
from .reasoning_evaluator import ReasoningEvaluator
from .heuristic_updater import HeuristicUpdater
from .metadata_analyzer import MetadataAnalyzer

class TrainingLoop:
    def __init__(self, interval_hours: int = 1):
        self.interval_hours = interval_hours
        self.memory_manager = MemoryManager()
        self.clusterer = EmbeddingClusterer()
        self.evaluator = ReasoningEvaluator()
        self.heuristic_updater = HeuristicUpdater()
        self.metadata_analyzer = MetadataAnalyzer()
        self.is_running = False
        self.last_training = None
        self.training_thread = None
        self.training_history = []
    
    def start(self):
        """Start the automatic training loop"""
        if not self.is_running:
            self.is_running = True
            self.training_thread = threading.Thread(target=self._training_loop, daemon=True)
            self.training_thread.start()
            print(f"QF Architecture Engine: Training loop started (interval: {self.interval_hours} hours)")
    
    def stop(self):
        """Stop the training loop"""
        self.is_running = False
        if self.training_thread:
            self.training_thread.join(timeout=5)
            print("QF Architecture Engine: Training loop stopped")
    
    def _training_loop(self):
        """Main training loop that runs periodically"""
        while self.is_running:
            try:
                # Check if it's time to train
                if self._should_train():
                    self.execute_training_cycle()
                
                # Sleep for a shorter interval to check more frequently
                time.sleep(60)  # Check every minute
            except Exception as e:
                print(f"Error in training loop: {e}")
                time.sleep(300)  # Wait 5 minutes on error
    
    def _should_train(self) -> bool:
        """Check if enough time has passed for training"""
        if self.last_training is None:
            return True
        
        time_since_last = datetime.now() - self.last_training
        return time_since_last >= timedelta(hours=self.interval_hours)
    
    def execute_training_cycle(self) -> Dict:
        """Execute a complete training cycle"""
        print("QF Architecture Engine: Starting training cycle...")
        training_report = {
            'timestamp': datetime.now().isoformat(),
            'phase_results': {},
            'improvements': [],
            'insights': []
        }
        
        try:
            # Phase 1: Data Collection
            interactions, source_stats = self.memory_manager.get_training_data()
            training_report['phase_results']['data_collection'] = {
                'interactions_count': len(interactions),
                'sources_analyzed': len(source_stats)
            }
            
            if len(interactions) < 10:
                print("Not enough data for training yet")
                return training_report
            
            # Phase 2: Pattern Analysis
            clusters = self.clusterer.cluster_queries(interactions)
            logical_patterns = self.clusterer.identify_logical_patterns(interactions)
            training_report['phase_results']['pattern_analysis'] = {
                'clusters_found': len(clusters),
                'logical_patterns': {k: len(v) for k, v in logical_patterns.items()}
            }
            
            # Phase 3: Performance Evaluation
            performance_trends = self.evaluator.get_performance_trends()
            cluster_insights = self.clusterer.get_cluster_insights()
            training_report['phase_results']['evaluation'] = {
                'performance_trends': performance_trends,
                'cluster_insights': len(cluster_insights)
            }
            
            # Phase 4: Metadata Analysis
            query_patterns = self.metadata_analyzer.analyze_query_patterns(interactions)
            failure_analysis = self.metadata_analyzer.analyze_failures(interactions)
            training_report['phase_results']['metadata_analysis'] = {
                'query_patterns': len(query_patterns),
                'failure_types': len(failure_analysis)
            }
            
            # Phase 5: Heuristic Updates
            updates = self._generate_updates(
                performance_trends, 
                cluster_insights, 
                query_patterns,
                failure_analysis,
                logical_patterns
            )
            
            applied_updates = self.heuristic_updater.apply_updates(updates)
            training_report['phase_results']['heuristic_updates'] = {
                'updates_generated': len(updates),
                'updates_applied': len(applied_updates)
            }
            
            # Phase 6: Model Persistence
            self.clusterer.save_model()
            self._save_training_insights(training_report, cluster_insights, performance_trends)
            
            # Generate actionable insights
            training_report['insights'] = self._generate_insights(
                interactions, clusters, performance_trends, failure_analysis
            )
            
            # Record training completion
            self.last_training = datetime.now()
            self.training_history.append(training_report)
            
            print(f"QF Architecture Engine: Training cycle completed. {len(training_report['insights'])} insights generated.")
            
        except Exception as e:
            print(f"Error during training cycle: {e}")
            training_report['error'] = str(e)
        
        return training_report
    
    def _generate_updates(self, performance_trends: Dict, cluster_insights: List[Dict],
                         query_patterns: List[Dict], failure_analysis: Dict,
                         logical_patterns: Dict) -> List[Dict]:
        """Generate heuristic updates based on analysis"""
        updates = []
        
        # Update reasoning strategies based on performance
        if performance_trends.get('declining_metrics'):
            for metric in performance_trends['declining_metrics']:
                updates.append({
                    'type': 'reasoning_strategy',
                    'action': 'enhance',
                    'target': metric,
                    'reason': f"Performance declining in {metric}"
                })
        
        # Update source priorities based on reliability
        for insight in cluster_insights:
            if insight['type'] == 'low_performing_cluster':
                updates.append({
                    'type': 'source_filter',
                    'action': 'add_keywords',
                    'keywords': insight['keywords'],
                    'reason': 'Low performance on these topics'
                })
        
        # Update logic patterns based on success
        for pattern_type, queries in logical_patterns.items():
            if queries:
                avg_score = sum(q.get('success_score', 0.5) for q in queries) / len(queries)
                if avg_score > 0.7:
                    updates.append({
                        'type': 'logic_pattern',
                        'action': 'prioritize',
                        'pattern': pattern_type,
                        'reason': f"High success rate ({avg_score:.2f})"
                    })
        
        # Update based on failure analysis
        for failure_type, count in failure_analysis.items():
            if count > 5:
                updates.append({
                    'type': 'error_handler',
                    'action': 'add_fallback',
                    'failure_type': failure_type,
                    'reason': f"Frequent failure type ({count} occurrences)"
                })
        
        return updates
    
    def _generate_insights(self, interactions: List[Dict], clusters: Dict,
                          performance_trends: Dict, failure_analysis: Dict) -> List[str]:
        """Generate human-readable insights from training"""
        insights = []
        
        # Insight: Most successful query types
        mode_perf = performance_trends.get('mode_performance', {})
        if mode_perf:
            best_mode = max(mode_perf.items(), key=lambda x: x[1]['average_score'])
            insights.append(f"{best_mode[1]['count']} users prefer {best_mode[0]} mode")
        
        # Insight: Common failure patterns
        if failure_analysis:
            top_failure = max(failure_analysis.items(), key=lambda x: x[1])
            insights.append(f"Recurring issue: {top_failure[0]}")
        
        # Insight: Improving areas
        if performance_trends.get('improving_metrics'):
            insights.append(f"Improving in: {', '.join(performance_trends['improving_metrics'])}")
        
        # Insight: Source diversity
        unique_sources = set()
        for interaction in interactions:
            for source in interaction.get('sources', []):
                domain = source.get('url', '').split('/')[2] if '/' in source.get('url', '') else ''
                if domain:
                    unique_sources.add(domain)
        
        if len(unique_sources) < 10:
            insights.append("Include more diverse sources")
        
        return insights
    
    def _save_training_insights(self, report: Dict, cluster_insights: List[Dict],
                               performance_trends: Dict):
        """Save training insights for future reference"""
        insights_file = "qf_core_engine/architecture_engine/training_insights.json"
        
        try:
            with open(insights_file, 'w') as f:
                json.dump({
                    'last_training': self.last_training.isoformat() if self.last_training else None,
                    'report': report,
                    'cluster_insights': cluster_insights,
                    'performance_trends': performance_trends,
                    'training_count': len(self.training_history)
                }, f, indent=2)
        except Exception as e:
            print(f"Error saving training insights: {e}")
    
    def manual_trigger(self) -> Dict:
        """Manually trigger a training cycle"""
        print("QF Architecture Engine: Manual training triggered")
        return self.execute_training_cycle()
    
    def get_status(self) -> Dict:
        """Get current training loop status"""
        return {
            'is_running': self.is_running,
            'last_training': self.last_training.isoformat() if self.last_training else None,
            'next_training': (self.last_training + timedelta(hours=self.interval_hours)).isoformat() 
                           if self.last_training else 'Now',
            'training_count': len(self.training_history),
            'interval_hours': self.interval_hours
        }