import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, TrendingUp, Database, Activity } from "lucide-react";

interface ArchitectureStatus {
  isRunning: boolean;
  trainingCycles: number;
  totalInteractions: number;
  modelUsage: Record<string, number>;
  queryPatterns: Record<string, number>;
  performanceMetrics: {
    totalQueries: number;
    avgResponseLength: number;
    avgSourcesUsed: number;
    popularTopics: Array<{topic: string; count: number}>;
  };
  lastInsights: string[];
  message: string;
  description: string;
}

export function TrainingStatus() {
  const { data: status, isLoading } = useQuery<ArchitectureStatus>({
    queryKey: ["/api/qf-architecture/status"],
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  if (isLoading || !status) {
    return null;
  }

  return (
    <Card className="w-full max-w-2xl mx-auto mb-4 bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-purple-600" />
          AI Self-Training Status
        </CardTitle>
        <CardDescription>
          {status.message}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex flex-col items-center p-3 bg-white rounded-lg shadow-sm">
            <Activity className="h-8 w-8 text-blue-500 mb-1" />
            <span className="text-2xl font-bold">{status.totalInteractions || 0}</span>
            <span className="text-xs text-gray-600">Interactions Learned</span>
          </div>
          
          <div className="flex flex-col items-center p-3 bg-white rounded-lg shadow-sm">
            <TrendingUp className="h-8 w-8 text-green-500 mb-1" />
            <span className="text-2xl font-bold">{status.trainingCycles || 0}</span>
            <span className="text-xs text-gray-600">Training Cycles</span>
          </div>
          
          <div className="flex flex-col items-center p-3 bg-white rounded-lg shadow-sm">
            <Database className="h-8 w-8 text-purple-500 mb-1" />
            <span className="text-2xl font-bold">{Object.keys(status.modelUsage || {}).length}</span>
            <span className="text-xs text-gray-600">Models Tracked</span>
          </div>
          
          <div className="flex flex-col items-center p-3 bg-white rounded-lg shadow-sm">
            <Brain className="h-8 w-8 text-orange-500 mb-1" />
            <span className="text-2xl font-bold">{status.lastInsights?.length || 0}</span>
            <span className="text-xs text-gray-600">Active Insights</span>
          </div>
        </div>
        
        {status.lastInsights && status.lastInsights.length > 0 && (
          <div className="mt-4 p-3 bg-white rounded-lg">
            <h4 className="text-sm font-semibold mb-2 text-gray-700">Latest Learning Insights:</h4>
            <ul className="text-xs space-y-1">
              {status.lastInsights.slice(0, 3).map((insight: string, idx: number) => (
                <li key={idx} className="text-gray-600 flex items-start">
                  <span className="text-purple-500 mr-1">•</span>
                  {insight}
                </li>
              ))}
            </ul>
          </div>
        )}
        
        <div className="mt-3 text-xs text-gray-500 text-center">
          The AI learns from every query and response to improve future interactions
        </div>
      </CardContent>
    </Card>
  );
}