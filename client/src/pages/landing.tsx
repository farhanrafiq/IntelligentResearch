import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AuthForm from "@/components/AuthForm";
import logoUrl from "@assets/logo qf_1753103354193.png";

export default function Landing() {
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8">
        {/* Logo and Title */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <img 
              src={logoUrl} 
              alt="QuantaFONS AI" 
              className="h-16 w-16 object-contain"
            />
            <h1 className="text-3xl font-light text-gray-800">
              QuantaFONS AI
            </h1>
          </div>
          <p className="text-lg text-gray-600 max-w-md mx-auto">
            Revolutionary AI Research Assistant with unmatched capabilities
          </p>
        </div>

        {/* Authentication Card */}
        <Card className="w-full">
          <CardHeader className="text-center">
            <CardTitle>{authMode === "login" ? "Welcome Back" : "Get Started"}</CardTitle>
            <CardDescription>
              {authMode === "login" 
                ? "Sign in to access your AI research assistant" 
                : "Create your account to unlock AI-powered research"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={authMode} onValueChange={(value) => setAuthMode(value as "login" | "signup")} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
              <TabsContent value="login">
                <AuthForm />
              </TabsContent>
              <TabsContent value="signup">
                <AuthForm />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Features */}
        <div className="text-center space-y-4">
          <h3 className="text-lg font-medium text-gray-800">Key Features</h3>
          <div className="grid grid-cols-1 gap-3 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
              <span>Multi-AI model support (ChatGPT, Claude, DeepSeek)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
              <span>Personalized AI training from your interactions</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
              <span>Advanced search with comprehensive analysis</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}