import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuthSimple";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Search, Settings, Brain, Sparkles, Loader2, User } from "lucide-react";
import AuthForm from "@/components/AuthForm";
import UserProfile from "@/components/UserProfile";
import logoUrl from "@assets/logo qf_1753103354193.png";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  // Search mutation with OpenAI integration
  const searchMutation = useMutation({
    mutationFn: async (searchQuery: string) => {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: searchQuery }),
      });
      
      if (!response.ok) {
        throw new Error("Search failed");
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Search Complete",
        description: "AI has analyzed your query and provided results.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Search Failed",
        description: error.message || "Failed to process search query",
        variant: "destructive",
      });
    },
  });

  // Get search history for authenticated users
  const { data: searchHistory } = useQuery({
    queryKey: ["/api/history"],
    enabled: isAuthenticated,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    searchMutation.mutate(query);
  };

  const handleQuickQuery = (quickQuery: string) => {
    setQuery(quickQuery);
    searchMutation.mutate(quickQuery);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <img 
              src={logoUrl} 
              alt="QuantaFONS AI" 
              className="h-8 w-8 object-contain"
            />
            <h1 className="text-xl font-light text-gray-800">
              QuantaFONS AI
            </h1>
          </div>

          {/* Auth/User Section */}
          <div className="flex items-center gap-2">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : isAuthenticated && user ? (
              <>
                <UserProfile />
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthDialogOpen(true);
                  }}
                >
                  Login
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthDialogOpen(true);
                  }}
                >
                  Sign Up
                </Button>
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Search Interface */}
      <main className="flex-1 px-6 py-12">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Search Form */}
          <div className="text-center space-y-6">
            <div className="space-y-2">
              <h2 className="text-3xl font-light text-gray-900">
                AI-Powered Research Assistant
              </h2>
              <p className="text-gray-600">
                Search with ChatGPT and multiple AI models. Get comprehensive analysis and insights.
              </p>
            </div>

            <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Ask anything... What would you like to research today?"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pr-12 h-12 text-lg"
                />
                <Button 
                  type="submit" 
                  size="sm"
                  disabled={searchMutation.isPending || !query.trim()}
                  className="absolute right-1 top-1 h-10"
                >
                  {searchMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </form>

            {/* Quick Query Suggestions */}
            <div className="flex flex-wrap justify-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleQuickQuery("Explain quantum computing in simple terms")}
              >
                <Brain className="h-3 w-3 mr-1" />
                Quantum Computing
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleQuickQuery("Latest AI research breakthroughs 2025")}
              >
                <Sparkles className="h-3 w-3 mr-1" />
                AI Breakthroughs
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleQuickQuery("Climate change solutions and technologies")}
              >
                <Sparkles className="h-3 w-3 mr-1" />
                Climate Tech
              </Button>
            </div>
          </div>

          {/* Search Results */}
          {searchMutation.data && (
            <Card className="max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  AI Analysis Results
                </CardTitle>
                <CardDescription>
                  Powered by ChatGPT (GPT-4o) and multi-AI model analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap">{searchMutation.data?.response || "No response available"}</div>
                  
                  {searchMutation.data?.sources && Array.isArray(searchMutation.data.sources) && searchMutation.data.sources.length > 0 && (
                    <div className="mt-6 pt-4 border-t">
                      <h4 className="font-medium mb-2">Sources:</h4>
                      <div className="space-y-1">
                        {searchMutation.data.sources.map((source: any, index: number) => (
                          <div key={index} className="text-sm text-blue-600 hover:underline">
                            <a href={source.url} target="_blank" rel="noopener noreferrer">
                              {source.title || source.url}
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Searches for Authenticated Users */}
          {isAuthenticated && searchHistory && Array.isArray(searchHistory) && searchHistory.length > 0 && (
            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle className="text-lg">Recent Searches</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {searchHistory.slice(0, 5).map((search: any) => (
                    <Button
                      key={search.id}
                      variant="ghost"
                      className="w-full justify-start text-left h-auto p-3"
                      onClick={() => {
                        setQuery(search.query);
                        searchMutation.mutate(search.query);
                      }}
                    >
                      <div className="truncate">{search.query || ""}</div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Features for New Users */}
          {!isAuthenticated && (
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Create an account to unlock advanced features
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="text-center">
                  <CardContent className="pt-6">
                    <Brain className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <h4 className="font-medium mb-1">Personal AI Training</h4>
                    <p className="text-sm text-gray-600">
                      Your AI learns from interactions to provide better results
                    </p>
                  </CardContent>
                </Card>
                <Card className="text-center">
                  <CardContent className="pt-6">
                    <Search className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <h4 className="font-medium mb-1">Search History</h4>
                    <p className="text-sm text-gray-600">
                      Access your previous searches and build on research
                    </p>
                  </CardContent>
                </Card>
                <Card className="text-center">
                  <CardContent className="pt-6">
                    <Sparkles className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <h4 className="font-medium mb-1">Advanced Analysis</h4>
                    <p className="text-sm text-gray-600">
                      Multi-model AI analysis with detailed insights
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Auth Dialog */}
      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {authMode === "login" ? "Welcome Back" : "Get Started"}
            </DialogTitle>
            <DialogDescription>
              {authMode === "login" 
                ? "Sign in to access your AI research assistant" 
                : "Create your account to unlock AI-powered research"}
            </DialogDescription>
          </DialogHeader>
          <AuthForm mode={authMode} onSuccess={() => setAuthDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}