"""
Metadata Analyzer - Builds maps of query classes and failure types
"""

import re
from collections import Counter, defaultdict
from typing import Dict, List, Tuple, Optional
from datetime import datetime
import json

class MetadataAnalyzer:
    def __init__(self):
        self.query_classes = {
            'factual': {'keywords': ['what is', 'define', 'who is', 'when did'], 'count': 0},
            'procedural': {'keywords': ['how to', 'steps to', 'process of'], 'count': 0},
            'comparative': {'keywords': ['difference between', 'compare', 'versus', 'vs'], 'count': 0},
            'analytical': {'keywords': ['why', 'analyze', 'explain'], 'count': 0},
            'evaluative': {'keywords': ['best', 'worst', 'should', 'recommend'], 'count': 0},
            'mathematical': {'keywords': ['calculate', 'solve', 'equation'], 'count': 0},
            'logical': {'keywords': ['if', 'then', 'therefore', 'prove'], 'count': 0}
        }
        
        self.failure_types = {
            'timeout': 0,
            'no_sources': 0,
            'contradiction': 0,
            'incomplete': 0,
            'logic_error': 0,
            'confidence_low': 0,
            'user_negative_feedback': 0
        }
        
        self.metadata_stats = defaultdict(lambda: defaultdict(int))
    
    def analyze_query_patterns(self, interactions: List[Dict]) -> List[Dict]:
        """Analyze patterns in queries"""
        patterns = []
        
        # Reset counters
        for qc in self.query_classes.values():
            qc['count'] = 0
        
        # Classify queries
        for interaction in interactions:
            query = interaction.get('query', '').lower()
            query_class = self._classify_query(query)
            
            if query_class:
                self.query_classes[query_class]['count'] += 1
        
        # Extract patterns
        for class_name, class_data in self.query_classes.items():
            if class_data['count'] > 0:
                # Calculate average success rate for this class
                class_interactions = [i for i in interactions 
                                    if self._classify_query(i.get('query', '').lower()) == class_name]
                
                avg_success = sum(i.get('success_score', 0.5) for i in class_interactions) / len(class_interactions)
                
                patterns.append({
                    'class': class_name,
                    'count': class_data['count'],
                    'percentage': class_data['count'] / len(interactions) * 100,
                    'avg_success_score': avg_success,
                    'sample_queries': [i['query'] for i in class_interactions[:3]]
                })
        
        # Identify query length patterns
        query_lengths = [len(i.get('query', '').split()) for i in interactions]
        if query_lengths:
            patterns.append({
                'class': 'query_length',
                'avg_length': sum(query_lengths) / len(query_lengths),
                'min_length': min(query_lengths),
                'max_length': max(query_lengths)
            })
        
        # Mode distribution
        mode_counts = Counter(i.get('mode', 'unknown') for i in interactions)
        patterns.append({
            'class': 'mode_distribution',
            'distribution': dict(mode_counts)
        })
        
        # Time patterns (hour of day)
        hour_counts = defaultdict(int)
        for interaction in interactions:
            timestamp = interaction.get('timestamp')
            if timestamp:
                try:
                    dt = datetime.fromisoformat(timestamp) if isinstance(timestamp, str) else timestamp
                    hour_counts[dt.hour] += 1
                except:
                    pass
        
        if hour_counts:
            patterns.append({
                'class': 'temporal_pattern',
                'peak_hours': sorted(hour_counts.items(), key=lambda x: x[1], reverse=True)[:3]
            })
        
        return patterns
    
    def analyze_failures(self, interactions: List[Dict]) -> Dict[str, int]:
        """Analyze failure patterns"""
        failure_analysis = self.failure_types.copy()
        
        for interaction in interactions:
            # Low success score indicates failure
            if interaction.get('success_score', 0.5) < 0.4:
                # Analyze failure type
                output = interaction.get('output', '').lower()
                sources = interaction.get('sources', [])
                feedback = interaction.get('feedback', '').lower()
                
                if not sources:
                    failure_analysis['no_sources'] += 1
                
                if 'timeout' in output or 'time limit' in output:
                    failure_analysis['timeout'] += 1
                
                if interaction.get('contradiction_detected', False):
                    failure_analysis['contradiction'] += 1
                
                if len(output) < 100:
                    failure_analysis['incomplete'] += 1
                
                if 'error' in output or 'failed' in output:
                    failure_analysis['logic_error'] += 1
                
                if interaction.get('confidence_level', 1.0) < 0.3:
                    failure_analysis['confidence_low'] += 1
                
                if feedback and any(neg in feedback for neg in ['bad', 'wrong', 'incorrect', 'poor']):
                    failure_analysis['user_negative_feedback'] += 1
        
        return failure_analysis
    
    def analyze_source_patterns(self, interactions: List[Dict]) -> Dict:
        """Analyze patterns in source usage"""
        source_analysis = {
            'domain_frequency': defaultdict(int),
            'source_count_distribution': defaultdict(int),
            'reliability_correlation': [],
            'contradiction_sources': []
        }
        
        for interaction in interactions:
            sources = interaction.get('sources', [])
            
            # Source count distribution
            source_analysis['source_count_distribution'][len(sources)] += 1
            
            # Domain frequency
            for source in sources:
                url = source.get('url', '')
                domain = self._extract_domain(url)
                if domain:
                    source_analysis['domain_frequency'][domain] += 1
            
            # Track sources involved in contradictions
            if interaction.get('contradiction_detected', False) and sources:
                source_analysis['contradiction_sources'].extend([
                    self._extract_domain(s.get('url', '')) for s in sources
                ])
        
        # Calculate domain reliability (success correlation)
        domain_success = defaultdict(list)
        for interaction in interactions:
            success_score = interaction.get('success_score', 0.5)
            for source in interaction.get('sources', []):
                domain = self._extract_domain(source.get('url', ''))
                if domain:
                    domain_success[domain].append(success_score)
        
        for domain, scores in domain_success.items():
            if scores:
                avg_score = sum(scores) / len(scores)
                source_analysis['reliability_correlation'].append({
                    'domain': domain,
                    'avg_success': avg_score,
                    'usage_count': len(scores)
                })
        
        # Sort by reliability
        source_analysis['reliability_correlation'].sort(
            key=lambda x: x['avg_success'], reverse=True
        )
        
        return source_analysis
    
    def analyze_reasoning_effectiveness(self, interactions: List[Dict]) -> Dict:
        """Analyze effectiveness of different reasoning approaches"""
        reasoning_analysis = {
            'trace_length_correlation': [],
            'thinking_enabled_performance': {'enabled': [], 'disabled': []},
            'confidence_accuracy': []
        }
        
        for interaction in interactions:
            success_score = interaction.get('success_score', 0.5)
            reasoning_trace = interaction.get('reasoning_trace', [])
            
            # Reasoning trace length correlation
            trace_length = len(reasoning_trace)
            reasoning_analysis['trace_length_correlation'].append({
                'length': trace_length,
                'success': success_score
            })
            
            # Thinking enabled performance
            metadata = interaction.get('metadata', {})
            thinking_enabled = metadata.get('thinking_enabled', True)
            
            if thinking_enabled:
                reasoning_analysis['thinking_enabled_performance']['enabled'].append(success_score)
            else:
                reasoning_analysis['thinking_enabled_performance']['disabled'].append(success_score)
            
            # Confidence vs actual success
            confidence = interaction.get('confidence_level', 0.5)
            reasoning_analysis['confidence_accuracy'].append({
                'stated_confidence': confidence,
                'actual_success': success_score,
                'accuracy_gap': abs(confidence - success_score)
            })
        
        return reasoning_analysis
    
    def generate_metadata_report(self, interactions: List[Dict]) -> Dict:
        """Generate comprehensive metadata analysis report"""
        report = {
            'timestamp': datetime.now().isoformat(),
            'total_interactions': len(interactions),
            'query_patterns': self.analyze_query_patterns(interactions),
            'failure_analysis': self.analyze_failures(interactions),
            'source_patterns': self.analyze_source_patterns(interactions),
            'reasoning_effectiveness': self.analyze_reasoning_effectiveness(interactions),
            'recommendations': []
        }
        
        # Generate recommendations based on analysis
        recommendations = []
        
        # Query pattern recommendations
        for pattern in report['query_patterns']:
            if pattern.get('class') in self.query_classes and pattern.get('avg_success_score', 0) < 0.5:
                recommendations.append(
                    f"Improve handling of {pattern['class']} queries (current success: {pattern.get('avg_success_score', 0):.2f})"
                )
        
        # Failure recommendations
        top_failures = sorted(report['failure_analysis'].items(), 
                            key=lambda x: x[1], reverse=True)[:3]
        for failure_type, count in top_failures:
            if count > 5:
                recommendations.append(f"Address {failure_type} failures ({count} occurrences)")
        
        # Source recommendations
        unreliable_sources = [s for s in report['source_patterns']['reliability_correlation']
                            if s['avg_success'] < 0.4 and s['usage_count'] > 3]
        if unreliable_sources:
            recommendations.append(
                f"Consider filtering unreliable sources: {', '.join(s['domain'] for s in unreliable_sources[:3])}"
            )
        
        report['recommendations'] = recommendations
        
        return report
    
    def _classify_query(self, query: str) -> Optional[str]:
        """Classify a query into predefined classes"""
        query_lower = query.lower()
        
        for class_name, class_data in self.query_classes.items():
            if any(keyword in query_lower for keyword in class_data['keywords']):
                return class_name
        
        return None
    
    def _extract_domain(self, url: str) -> str:
        """Extract domain from URL"""
        match = re.search(r'https?://([^/]+)', url)
        if match:
            return match.group(1).lower()
        return ''
    
    def export_analysis(self, report: Dict) -> str:
        """Export analysis report as formatted string"""
        return json.dumps(report, indent=2)