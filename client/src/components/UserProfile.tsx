import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuthSimple";
import { useToast } from "@/hooks/use-toast";
import { User, LogOut, Settings, BarChart3, Brain, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function UserProfile() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [profileOpen, setProfileOpen] = useState(false);

  const { data: trainingInsights } = useQuery({
    queryKey: ["/api/training/insights"],
    enabled: !!user,
  });

  const { data: preferences } = useQuery({
    queryKey: ["/api/preferences"],
    enabled: !!user,
  });

  const { data: searchHistory } = useQuery({
    queryKey: ["/api/history"],
    enabled: !!user,
  });

  const handleLogout = () => {
    logout();
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    });
  };

  if (!user) return null;

  return (
    <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="flex items-center gap-2">
          <User className="h-4 w-4" />
          {user.firstName || user.username}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            User Profile
          </DialogTitle>
          <DialogDescription>
            Manage your account and view AI training insights
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-6">
          {/* User Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Username</p>
                  <p className="text-base">{user.username}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Email</p>
                  <p className="text-base">{user.email}</p>
                </div>
                {user.firstName && (
                  <div>
                    <p className="text-sm font-medium text-gray-600">First Name</p>
                    <p className="text-base">{user.firstName}</p>
                  </div>
                )}
                {user.lastName && (
                  <div>
                    <p className="text-sm font-medium text-gray-600">Last Name</p>
                    <p className="text-base">{user.lastName}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* AI Training Insights */}
          {trainingInsights && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  AI Training Contribution
                </CardTitle>
                <CardDescription>
                  Your searches help improve our AI models
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{trainingInsights.pendingTrainingItems || 0}</p>
                    <p className="text-sm text-blue-600">Interactions Collected</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">Active</p>
                    <p className="text-sm text-green-600">Training Status</p>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Training Message:</p>
                  <p className="text-sm">{trainingInsights.message}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* User Preferences */}
          {preferences && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Default Search Mode</span>
                  <Badge variant="outline">{preferences.defaultSearchMode || "research"}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Preferred AI Model</span>
                  <Badge variant="outline">{preferences.preferredAiModel || "gpt-4o"}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Thinking Mode</span>
                  <Badge variant={preferences.thinkingEnabledByDefault ? "default" : "secondary"}>
                    {preferences.thinkingEnabledByDefault ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Default Sources</span>
                  <Badge variant="outline">{preferences.defaultSearchSources || 10} sources</Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Search Statistics */}
          {searchHistory && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Search Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{searchHistory.length}</p>
                    <p className="text-sm text-gray-600">Total Searches</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {searchHistory.filter((s: any) => s.mode === "research").length}
                    </p>
                    <p className="text-sm text-gray-600">Research Queries</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {searchHistory.filter((s: any) => s.aiModel === "gpt-4o").length}
                    </p>
                    <p className="text-sm text-gray-600">GPT-4o Queries</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Separator />

          {/* Actions */}
          <div className="flex justify-between">
            <Button variant="outline" size="sm" onClick={() => setProfileOpen(false)}>
              Close
            </Button>
            <Button variant="destructive" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}