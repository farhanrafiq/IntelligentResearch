"""
Heuristic Updater - Modifies reasoning strategies based on learning
"""

import json
from typing import Dict, List, Any
from datetime import datetime
from pathlib import Path

class HeuristicUpdater:
    def __init__(self, rules_path: str = "qf_core_engine/architecture_engine/rules/"):
        self.rules_path = Path(rules_path)
        self.rules_path.mkdir(parents=True, exist_ok=True)
        self.current_rules = self._load_rules()
        self.update_history = []
    
    def _load_rules(self) -> Dict:
        """Load current heuristic rules"""
        default_rules = {
            'reasoning_strategies': {
                'completeness': {
                    'min_length': {'research': 200, 'summary': 50, 'eli5': 100},
                    'required_sections': ['introduction', 'analysis', 'conclusion'],
                    'weight': 1.0
                },
                'coherence': {
                    'transition_words_min': 2,
                    'logical_connectors_min': 1,
                    'weight': 1.0
                },
                'source_quality': {
                    'min_sources': 3,
                    'preferred_domains': ['wikipedia.org', 'arxiv.org', '.edu', '.gov'],
                    'weight': 1.0
                }
            },
            'logic_patterns': {
                'syllogistic': {'priority': 0.8, 'templates': []},
                'conditional': {'priority': 0.7, 'templates': []},
                'causal': {'priority': 0.9, 'templates': []},
                'mathematical': {'priority': 0.95, 'templates': []},
                'definitional': {'priority': 0.85, 'templates': []}
            },
            'error_handlers': {
                'no_sources': 'Use reasoning from knowledge base',
                'contradiction': 'Present all viewpoints with confidence levels',
                'insufficient_data': 'Acknowledge limitations and provide best effort'
            },
            'source_filters': {
                'blacklist': [],
                'boost_keywords': [],
                'penalty_keywords': []
            }
        }
        
        rules_file = self.rules_path / 'heuristic_rules.json'
        if rules_file.exists():
            try:
                with open(rules_file, 'r') as f:
                    loaded_rules = json.load(f)
                    # Merge with defaults
                    return self._merge_rules(default_rules, loaded_rules)
            except Exception as e:
                print(f"Error loading rules: {e}")
        
        return default_rules
    
    def _merge_rules(self, defaults: Dict, loaded: Dict) -> Dict:
        """Merge loaded rules with defaults"""
        merged = defaults.copy()
        
        for key, value in loaded.items():
            if key in merged and isinstance(merged[key], dict) and isinstance(value, dict):
                merged[key].update(value)
            else:
                merged[key] = value
        
        return merged
    
    def apply_updates(self, updates: List[Dict]) -> List[Dict]:
        """Apply heuristic updates based on learning"""
        applied_updates = []
        
        for update in updates:
            try:
                if update['type'] == 'reasoning_strategy':
                    self._update_reasoning_strategy(update)
                    applied_updates.append(update)
                
                elif update['type'] == 'logic_pattern':
                    self._update_logic_pattern(update)
                    applied_updates.append(update)
                
                elif update['type'] == 'error_handler':
                    self._update_error_handler(update)
                    applied_updates.append(update)
                
                elif update['type'] == 'source_filter':
                    self._update_source_filter(update)
                    applied_updates.append(update)
                
                # Record update
                update['applied_at'] = datetime.now().isoformat()
                self.update_history.append(update)
                
            except Exception as e:
                print(f"Error applying update {update}: {e}")
        
        # Save updated rules
        if applied_updates:
            self._save_rules()
        
        return applied_updates
    
    def _update_reasoning_strategy(self, update: Dict):
        """Update reasoning strategy weights or parameters"""
        if update['action'] == 'enhance':
            target = update['target']
            if target in self.current_rules['reasoning_strategies']:
                # Increase weight for declining metrics
                current_weight = self.current_rules['reasoning_strategies'][target].get('weight', 1.0)
                self.current_rules['reasoning_strategies'][target]['weight'] = min(2.0, current_weight * 1.1)
    
    def _update_logic_pattern(self, update: Dict):
        """Update logic pattern priorities"""
        if update['action'] == 'prioritize':
            pattern = update['pattern']
            if pattern in self.current_rules['logic_patterns']:
                self.current_rules['logic_patterns'][pattern]['priority'] = min(
                    1.0, 
                    self.current_rules['logic_patterns'][pattern]['priority'] * 1.1
                )
    
    def _update_error_handler(self, update: Dict):
        """Add or update error handling strategies"""
        if update['action'] == 'add_fallback':
            failure_type = update['failure_type']
            # Generate appropriate fallback based on failure type
            fallbacks = {
                'timeout': 'Provide partial results with clear indication',
                'no_consensus': 'Present multiple viewpoints with sources',
                'logic_error': 'Simplify reasoning and show step-by-step',
                'source_conflict': 'Highlight conflicts and evaluate source reliability'
            }
            
            if failure_type in fallbacks:
                self.current_rules['error_handlers'][failure_type] = fallbacks[failure_type]
    
    def _update_source_filter(self, update: Dict):
        """Update source filtering rules"""
        if update['action'] == 'add_keywords':
            keywords = update.get('keywords', [])
            # Add to penalty keywords for low-performing topics
            self.current_rules['source_filters']['penalty_keywords'].extend(keywords[:3])
            # Keep list unique
            self.current_rules['source_filters']['penalty_keywords'] = list(
                set(self.current_rules['source_filters']['penalty_keywords'])
            )
    
    def _save_rules(self):
        """Save current rules to file"""
        rules_file = self.rules_path / 'heuristic_rules.json'
        try:
            with open(rules_file, 'w') as f:
                json.dump(self.current_rules, f, indent=2)
        except Exception as e:
            print(f"Error saving rules: {e}")
    
    def get_current_rules(self) -> Dict:
        """Get current heuristic rules"""
        return self.current_rules.copy()
    
    def get_rule(self, category: str, rule_name: str) -> Any:
        """Get a specific rule value"""
        if category in self.current_rules:
            if rule_name in self.current_rules[category]:
                return self.current_rules[category][rule_name]
        return None
    
    def get_reasoning_weight(self, strategy: str) -> float:
        """Get weight for a reasoning strategy"""
        return self.current_rules['reasoning_strategies'].get(strategy, {}).get('weight', 1.0)
    
    def get_logic_priority(self, pattern: str) -> float:
        """Get priority for a logic pattern"""
        return self.current_rules['logic_patterns'].get(pattern, {}).get('priority', 0.5)
    
    def should_filter_source(self, source_text: str) -> bool:
        """Check if a source should be filtered based on keywords"""
        source_lower = source_text.lower()
        
        # Check blacklist
        for blacklisted in self.current_rules['source_filters']['blacklist']:
            if blacklisted in source_lower:
                return True
        
        # Check penalty keywords (soft filter)
        penalty_count = sum(1 for keyword in self.current_rules['source_filters']['penalty_keywords']
                          if keyword in source_lower)
        
        return penalty_count > 2  # Filter if too many penalty keywords
    
    def get_error_handler(self, error_type: str) -> str:
        """Get error handling strategy"""
        return self.current_rules['error_handlers'].get(
            error_type, 
            'Acknowledge the issue and provide best available information'
        )
    
    def export_rules(self) -> str:
        """Export rules as formatted string for debugging"""
        return json.dumps(self.current_rules, indent=2)
    
    def get_update_history(self, limit: int = 10) -> List[Dict]:
        """Get recent update history"""
        return self.update_history[-limit:] if self.update_history else []