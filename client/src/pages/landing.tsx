import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Settings } from "lucide-react";
import AuthForm from "@/components/AuthForm";
import logoUrl from "@assets/logo qf_1753103354193.png";

export default function Landing() {
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  return (
    <div className="min-h-screen bg-white">
      {/* Header with Logo and Auth Buttons */}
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

          {/* Auth Buttons */}
          <div className="flex items-center gap-2">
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="text-center space-y-8 max-w-3xl">
          <div className="space-y-4">
            <h2 className="text-4xl font-light text-gray-900">
              Revolutionary AI Research Assistant
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Experience unmatched AI capabilities with multi-LLM orchestration, 
              deep document intelligence, and contextual search powered by ChatGPT.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            <div className="p-6 rounded-lg bg-gray-50">
              <h3 className="font-medium text-gray-900 mb-2">Multi-AI Models</h3>
              <p className="text-gray-600 text-sm">
                ChatGPT, Claude, and other AI models working together for comprehensive research.
              </p>
            </div>
            <div className="p-6 rounded-lg bg-gray-50">
              <h3 className="font-medium text-gray-900 mb-2">Intelligent Search</h3>
              <p className="text-gray-600 text-sm">
                AI-powered search with intent prediction and personalized responses.
              </p>
            </div>
            <div className="p-6 rounded-lg bg-gray-50">
              <h3 className="font-medium text-gray-900 mb-2">Background Training</h3>
              <p className="text-gray-600 text-sm">
                Your personal AI model learns from interactions to provide better results.
              </p>
            </div>
          </div>

          <div className="pt-8">
            <Button 
              size="lg"
              onClick={() => {
                setAuthMode("signup");
                setAuthDialogOpen(true);
              }}
            >
              Get Started with AI Research
            </Button>
          </div>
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