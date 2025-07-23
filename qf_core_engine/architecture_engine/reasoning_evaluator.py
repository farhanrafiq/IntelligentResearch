"""
Reasoning Evaluator - Evaluates which outputs were strongest
"""

import re
from typing import Dict, List, Tuple, Optional
import json
from datetime import datetime
import numpy as np

class ReasoningEvaluator:
    def __init__(self):
        self.evaluation_metrics = {
            'completeness': 0.2,
            'coherence': 0.2,
            'source_quality': 0.15,
            'logical_consistency': 0.25,
            'confidence_clarity': 0.1,
            'contradiction_handling': 0.1
        }
        self.evaluation_history = []
    
    def evaluate_output(self, query: str, output: str, sources: List[Dict],
                       reasoning_trace: List[str], mode: str = "research") -> Dict:
        """Comprehensive evaluation of an output's quality"""
        evaluation = {
            'timestamp': datetime.now().isoformat(),
            'query': query,
            'mode': mode,
            'scores': {},
            'total_score': 0.0,
            'strengths': [],
            'weaknesses': [],
            'recommendations': []
        }
        
        # Evaluate each aspect
        evaluation['scores']['completeness'] = self._evaluate_completeness(output, query, mode)
        evaluation['scores']['coherence'] = self._evaluate_coherence(output)
        evaluation['scores']['source_quality'] = self._evaluate_source_quality(sources)
        evaluation['scores']['logical_consistency'] = self._evaluate_logical_consistency(
            output, reasoning_trace)
        evaluation['scores']['confidence_clarity'] = self._evaluate_confidence_clarity(output)
        evaluation['scores']['contradiction_handling'] = self._evaluate_contradiction_handling(output)
        
        # Calculate weighted total score
        total_score = 0.0
        for metric, weight in self.evaluation_metrics.items():
            score = evaluation['scores'].get(metric, 0.0)
            total_score += score * weight
        
        evaluation['total_score'] = total_score
        
        # Identify strengths and weaknesses
        for metric, score in evaluation['scores'].items():
            if score >= 0.8:
                evaluation['strengths'].append(f"Strong {metric} (score: {score:.2f})")
            elif score < 0.5:
                evaluation['weaknesses'].append(f"Weak {metric} (score: {score:.2f})")
        
        # Generate recommendations
        evaluation['recommendations'] = self._generate_recommendations(evaluation)
        
        # Store in history
        self.evaluation_history.append(evaluation)
        
        return evaluation
    
    def _evaluate_completeness(self, output: str, query: str, mode: str) -> float:
        """Evaluate if the output completely addresses the query"""
        score = 0.5  # Base score
        
        # Check output length appropriateness for mode
        output_length = len(output.split())
        if mode == "summary" and 50 <= output_length <= 200:
            score += 0.2
        elif mode == "research" and output_length >= 200:
            score += 0.2
        elif mode == "eli5" and 100 <= output_length <= 300:
            score += 0.2
        
        # Check if key query terms are addressed
        query_keywords = set(word.lower() for word in query.split() if len(word) > 3)
        output_lower = output.lower()
        addressed_keywords = sum(1 for kw in query_keywords if kw in output_lower)
        
        if query_keywords:
            coverage = addressed_keywords / len(query_keywords)
            score += coverage * 0.3
        
        # Check for structured response
        if any(indicator in output for indicator in ['1.', '2.', '•', '-', '\n\n']):
            score += 0.1
        
        # Check for conclusion/summary
        if any(phrase in output_lower for phrase in ['in conclusion', 'in summary', 'overall']):
            score += 0.1
        
        return min(1.0, score)
    
    def _evaluate_coherence(self, output: str) -> float:
        """Evaluate the logical flow and coherence of the output"""
        score = 0.6  # Base score
        
        sentences = re.split(r'[.!?]+', output)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if len(sentences) < 2:
            return 0.5
        
        # Check for transition words
        transition_words = ['however', 'therefore', 'moreover', 'furthermore', 
                          'additionally', 'consequently', 'thus', 'hence']
        transition_count = sum(1 for word in transition_words if word in output.lower())
        
        if transition_count > 0:
            score += min(0.2, transition_count * 0.05)
        
        # Check for logical connectors
        connectors = ['because', 'since', 'as', 'due to', 'resulting in']
        connector_count = sum(1 for conn in connectors if conn in output.lower())
        
        if connector_count > 0:
            score += min(0.2, connector_count * 0.05)
        
        # Penalize repetition
        unique_sentences = len(set(sentences))
        if unique_sentences < len(sentences) * 0.9:
            score -= 0.1
        
        return max(0.0, min(1.0, score))
    
    def _evaluate_source_quality(self, sources: List[Dict]) -> float:
        """Evaluate the quality and diversity of sources"""
        if not sources:
            return 0.1
        
        score = 0.3  # Base score for having sources
        
        # Check number of sources
        if len(sources) >= 3:
            score += 0.2
        elif len(sources) >= 5:
            score += 0.3
        
        # Check source diversity (different domains)
        domains = set()
        for source in sources:
            url = source.get('url', '')
            domain = re.findall(r'https?://([^/]+)', url)
            if domain:
                domains.add(domain[0])
        
        if len(domains) >= 3:
            score += 0.2
        elif len(domains) >= 5:
            score += 0.3
        
        # Check for authoritative sources
        authoritative_domains = ['wikipedia.org', 'arxiv.org', 'pubmed', 'ieee.org', 
                               'nature.com', 'science.org', '.edu', '.gov']
        auth_count = sum(1 for source in sources 
                        if any(auth in source.get('url', '').lower() 
                              for auth in authoritative_domains))
        
        if auth_count > 0:
            score += min(0.2, auth_count * 0.05)
        
        return min(1.0, score)
    
    def _evaluate_logical_consistency(self, output: str, reasoning_trace: List[str]) -> float:
        """Evaluate logical consistency in reasoning"""
        score = 0.7  # Base score
        
        # Check for contradictory statements
        contradiction_phrases = ['but also', 'on the other hand', 'however', 'contradicts']
        contradiction_count = sum(1 for phrase in contradiction_phrases 
                                if phrase in output.lower())
        
        # Some contradiction is good (shows balanced view)
        if 1 <= contradiction_count <= 2:
            score += 0.1
        elif contradiction_count > 3:
            score -= 0.1
        
        # Check reasoning trace coherence
        if reasoning_trace and len(reasoning_trace) > 2:
            score += 0.1
        
        # Check for logical fallacies
        fallacy_indicators = ['always', 'never', 'everyone', 'no one', 'proves']
        fallacy_count = sum(1 for indicator in fallacy_indicators 
                          if indicator in output.lower())
        
        if fallacy_count > 2:
            score -= 0.2
        
        # Check for causal reasoning
        causal_words = ['because', 'therefore', 'thus', 'causes', 'leads to']
        causal_count = sum(1 for word in causal_words if word in output.lower())
        
        if causal_count > 0:
            score += min(0.1, causal_count * 0.03)
        
        return max(0.0, min(1.0, score))
    
    def _evaluate_confidence_clarity(self, output: str) -> float:
        """Evaluate how clearly confidence levels are communicated"""
        score = 0.5  # Base score
        
        output_lower = output.lower()
        
        # Check for explicit confidence statements
        confidence_phrases = ['confidence:', 'confident', 'certainty', 'likely', 
                            'probably', 'possibly', 'uncertain']
        confidence_count = sum(1 for phrase in confidence_phrases if phrase in output_lower)
        
        if confidence_count > 0:
            score += min(0.3, confidence_count * 0.1)
        
        # Check for hedging language (appropriate uncertainty)
        hedging_words = ['may', 'might', 'could', 'appears', 'suggests', 'seems']
        hedging_count = sum(1 for word in hedging_words if word in output_lower)
        
        if 1 <= hedging_count <= 3:
            score += 0.2  # Appropriate hedging
        elif hedging_count > 5:
            score -= 0.1  # Too uncertain
        
        return min(1.0, score)
    
    def _evaluate_contradiction_handling(self, output: str) -> float:
        """Evaluate how well contradictions are handled"""
        score = 0.7  # Base score
        
        output_lower = output.lower()
        
        # Check if contradictions are acknowledged
        if 'contradiction' in output_lower or 'conflicting' in output_lower:
            score += 0.1
        
        # Check if contradictions are explained
        if 'however' in output_lower and ('source' in output_lower or 'states' in output_lower):
            score += 0.1
        
        # Check for consensus building
        consensus_phrases = ['most sources', 'majority', 'consensus', 'generally accepted']
        if any(phrase in output_lower for phrase in consensus_phrases):
            score += 0.1
        
        return min(1.0, score)
    
    def _generate_recommendations(self, evaluation: Dict) -> List[str]:
        """Generate improvement recommendations based on evaluation"""
        recommendations = []
        scores = evaluation['scores']
        
        # Completeness recommendations
        if scores.get('completeness', 0) < 0.6:
            recommendations.append("Improve completeness by addressing all aspects of the query")
        
        # Coherence recommendations
        if scores.get('coherence', 0) < 0.6:
            recommendations.append("Enhance coherence with better transitions and logical flow")
        
        # Source quality recommendations
        if scores.get('source_quality', 0) < 0.5:
            recommendations.append("Include more diverse and authoritative sources")
        
        # Logical consistency recommendations
        if scores.get('logical_consistency', 0) < 0.6:
            recommendations.append("Strengthen logical reasoning and avoid fallacies")
        
        # Confidence clarity recommendations
        if scores.get('confidence_clarity', 0) < 0.5:
            recommendations.append("Be more explicit about confidence levels and uncertainty")
        
        return recommendations
    
    def get_performance_trends(self, last_n: int = 50) -> Dict:
        """Analyze performance trends over recent evaluations"""
        if not self.evaluation_history:
            return {}
        
        recent_evals = self.evaluation_history[-last_n:]
        
        trends = {
            'average_scores': {},
            'improving_metrics': [],
            'declining_metrics': [],
            'mode_performance': {}
        }
        
        # Calculate average scores per metric
        for metric in self.evaluation_metrics:
            scores = [e['scores'].get(metric, 0) for e in recent_evals]
            trends['average_scores'][metric] = np.mean(scores) if scores else 0
        
        # Analyze trends (simple linear regression would be better)
        if len(recent_evals) > 10:
            for metric in self.evaluation_metrics:
                early_scores = [e['scores'].get(metric, 0) for e in recent_evals[:10]]
                late_scores = [e['scores'].get(metric, 0) for e in recent_evals[-10:]]
                
                early_avg = np.mean(early_scores) if early_scores else 0
                late_avg = np.mean(late_scores) if late_scores else 0
                
                if late_avg > early_avg + 0.1:
                    trends['improving_metrics'].append(metric)
                elif late_avg < early_avg - 0.1:
                    trends['declining_metrics'].append(metric)
        
        # Mode-specific performance
        for mode in ['research', 'summary', 'eli5']:
            mode_evals = [e for e in recent_evals if e.get('mode') == mode]
            if mode_evals:
                mode_scores = [e['total_score'] for e in mode_evals]
                trends['mode_performance'][mode] = {
                    'average_score': np.mean(mode_scores),
                    'count': len(mode_evals)
                }
        
        return trends