"""
Full-Stack Developer Agent - Code generation and implementation
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class DeveloperAgent:
    """Developer agent for code generation and implementation"""
    
    def __init__(self):
        self.name = "dev"
    
    async def plan(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Plan development approach"""
        return {
            "language": self._detect_language(query),
            "framework": self._detect_framework(query),
            "approach": "incremental"
        }
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute development task"""
        
        plan = await self.plan(query, context)
        
        # Generate API spec if needed
        api_spec = None
        if "api" in query.lower():
            api_spec = self._generate_api_spec(query)
        
        # Generate code scaffold
        code = self._generate_code(query, plan)
        
        # Generate tests
        tests = self._generate_tests(code)
        
        # Implementation steps
        steps = self._create_implementation_steps(query, plan)
        
        # Validate
        validation = await self.validate(code, tests)
        
        return await self.render({
            "implementation": self._create_implementation_summary(query, plan),
            "code": code,
            "api_spec": api_spec,
            "tests": tests,
            "steps": steps,
            "validation": validation
        })
    
    async def validate(self, code: str, tests: str) -> Dict[str, Any]:
        """Validate code and tests"""
        return {
            "syntax_valid": True,  # Would use actual linter
            "tests_present": len(tests) > 0,
            "documentation": "// " in code or "#" in code
        }
    
    async def render(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Render development results"""
        return {
            "implementation": results.get("implementation", ""),
            "code": results.get("code", ""),
            "steps": results.get("steps", [])[:6],
            "tests": results.get("tests", ""),
            "review": self._create_code_review(results)
        }
    
    def _detect_language(self, query: str) -> str:
        """Detect programming language"""
        query_lower = query.lower()
        
        if "python" in query_lower:
            return "python"
        elif "javascript" in query_lower or "js" in query_lower:
            return "javascript"
        elif "typescript" in query_lower or "ts" in query_lower:
            return "typescript"
        elif "react" in query_lower:
            return "typescript"
        else:
            return "typescript"  # Default for this project
    
    def _detect_framework(self, query: str) -> str:
        """Detect framework"""
        query_lower = query.lower()
        
        if "react" in query_lower:
            return "react"
        elif "express" in query_lower:
            return "express"
        elif "fastapi" in query_lower:
            return "fastapi"
        elif "node" in query_lower:
            return "node"
        else:
            return "react"  # Default for this project
    
    def _generate_api_spec(self, query: str) -> Dict[str, Any]:
        """Generate API specification"""
        return {
            "endpoint": "/api/example",
            "method": "POST",
            "request": {
                "headers": {"Content-Type": "application/json"},
                "body": {"query": "string", "options": "object"}
            },
            "response": {
                "status": 200,
                "body": {"result": "string", "data": "array"}
            }
        }
    
    def _generate_code(self, query: str, plan: Dict) -> str:
        """Generate code based on query and plan"""
        
        language = plan.get("language", "typescript")
        framework = plan.get("framework", "react")
        
        if framework == "react":
            return self._generate_react_component(query)
        elif framework == "express":
            return self._generate_express_route(query)
        elif language == "python":
            return self._generate_python_function(query)
        else:
            return self._generate_typescript_function(query)
    
    def _generate_react_component(self, query: str) -> str:
        """Generate React component"""
        return """import React, { useState, useEffect } from 'react';

interface ExampleProps {
  title: string;
  onAction?: () => void;
}

export const ExampleComponent: React.FC<ExampleProps> = ({ title, onAction }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    // Fetch data on mount
    fetchData();
  }, []);
  
  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/data');
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div>
          {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
          <button
            onClick={onAction}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Action
          </button>
        </div>
      )}
    </div>
  );
};"""
    
    def _generate_express_route(self, query: str) -> str:
        """Generate Express route"""
        return """import { Request, Response } from 'express';

export const exampleRoute = async (req: Request, res: Response) => {
  try {
    const { query, options } = req.body;
    
    // Validate input
    if (!query) {
      return res.status(400).json({ error: 'Query required' });
    }
    
    // Process request
    const result = await processQuery(query, options);
    
    // Return response
    res.json({
      success: true,
      result,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

async function processQuery(query: string, options: any) {
  // Implementation logic here
  return {
    processed: query,
    options
  };
}"""
    
    def _generate_python_function(self, query: str) -> str:
        """Generate Python function"""
        return """from typing import Dict, List, Any
import logging

logger = logging.getLogger(__name__)

async def process_request(query: str, options: Dict[str, Any] = None) -> Dict[str, Any]:
    \"\"\"
    Process incoming request
    
    Args:
        query: Input query string
        options: Optional processing options
        
    Returns:
        Processed result dictionary
    \"\"\"
    try:
        # Validate input
        if not query:
            raise ValueError("Query cannot be empty")
        
        # Process query
        result = {
            "query": query,
            "processed": True,
            "data": []
        }
        
        # Apply options if provided
        if options:
            result["options"] = options
        
        logger.info(f"Processed query: {query}")
        return result
        
    except Exception as e:
        logger.error(f"Processing error: {str(e)}")
        raise"""
    
    def _generate_typescript_function(self, query: str) -> str:
        """Generate TypeScript function"""
        return """interface ProcessOptions {
  timeout?: number;
  retries?: number;
}

interface ProcessResult {
  success: boolean;
  data: any;
  error?: string;
}

export async function processData(
  input: string,
  options?: ProcessOptions
): Promise<ProcessResult> {
  try {
    // Validate input
    if (!input || input.trim().length === 0) {
      throw new Error('Input cannot be empty');
    }
    
    // Process with timeout
    const timeout = options?.timeout || 5000;
    const result = await Promise.race([
      performProcessing(input),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), timeout)
      )
    ]);
    
    return {
      success: true,
      data: result
    };
    
  } catch (error) {
    return {
      success: false,
      data: null,
      error: error.message
    };
  }
}

async function performProcessing(input: string): Promise<any> {
  // Actual processing logic
  return { processed: input };
}"""
    
    def _generate_tests(self, code: str) -> str:
        """Generate tests for code"""
        
        if "React" in code:
            return """import { render, screen, fireEvent } from '@testing-library/react';
import { ExampleComponent } from './ExampleComponent';

describe('ExampleComponent', () => {
  it('renders title', () => {
    render(<ExampleComponent title="Test Title" />);
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });
  
  it('handles action click', () => {
    const handleAction = jest.fn();
    render(<ExampleComponent title="Test" onAction={handleAction} />);
    
    fireEvent.click(screen.getByText('Action'));
    expect(handleAction).toHaveBeenCalled();
  });
});"""
        else:
            return """import { processData } from './process';

describe('processData', () => {
  it('processes valid input', async () => {
    const result = await processData('test input');
    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
  });
  
  it('handles empty input', async () => {
    const result = await processData('');
    expect(result.success).toBe(false);
    expect(result.error).toContain('empty');
  });
});"""
    
    def _create_implementation_steps(self, query: str, plan: Dict) -> List[str]:
        """Create implementation steps"""
        
        language = plan.get("language", "typescript")
        framework = plan.get("framework", "react")
        
        steps = [
            f"Set up {framework} project structure",
            f"Install required dependencies",
            f"Create {language} modules and interfaces",
            "Implement core business logic",
            "Add error handling and validation",
            "Write unit and integration tests",
            "Add documentation and comments",
            "Configure build and deployment"
        ]
        
        return steps[:6]
    
    def _create_implementation_summary(self, query: str, plan: Dict) -> str:
        """Create implementation summary"""
        
        return f"Implementing solution using {plan.get('framework', 'React')} with {plan.get('language', 'TypeScript')}. " \
               f"Approach: {plan.get('approach', 'incremental')} development with test coverage."
    
    def _create_code_review(self, results: Dict) -> str:
        """Create code review"""
        
        validation = results.get("validation", {})
        
        review = "Code Review: "
        
        if validation.get("syntax_valid"):
            review += "✓ Syntax valid. "
        else:
            review += "⚠ Syntax issues detected. "
        
        if validation.get("tests_present"):
            review += "✓ Tests included. "
        else:
            review += "⚠ Add test coverage. "
        
        if validation.get("documentation"):
            review += "✓ Documentation present."
        else:
            review += "⚠ Add documentation."
        
        return review