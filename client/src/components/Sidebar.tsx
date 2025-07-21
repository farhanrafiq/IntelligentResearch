import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Search, Bookmark, Trash2, Clock, X, Image, Video, Upload } from "lucide-react";
import { Link, useLocation } from "wouter";
import type { SearchQuery } from "@shared/schema";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  searchMode: "research" | "summary" | "eli5";
  setSearchMode: (mode: "research" | "summary" | "eli5") => void;
  aiModel: "gpt-4o" | "claude" | "deepseek";
  setAiModel: (model: "gpt-4o" | "claude" | "deepseek") => void;
}

export default function Sidebar({ 
  isOpen, 
  onClose, 
  searchMode, 
  setSearchMode, 
  aiModel, 
  setAiModel 
}: SidebarProps) {
  const [location] = useLocation();
  const { data: history = [] } = useQuery<SearchQuery[]>({
    queryKey: ['/api/history'],
  });

  const formatTimeAgo = (timestamp: Date | string | null) => {
    if (!timestamp) return "Unknown";
    const date = typeof timestamp === "string" ? new Date(timestamp) : timestamp;
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays === 1) return "1 day ago";
    return `${diffDays} days ago`;
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      <aside className={`
        w-80 glass-morphism border-r border-white/10 p-6 overflow-y-auto scrollbar-hidden
        ${isOpen ? 'fixed inset-y-0 left-0 z-50' : 'hidden'} lg:block
      `}>
        <div className="space-y-6">
          {/* Close button for mobile */}
          <div className="flex items-center justify-between lg:hidden">
            <h2 className="text-lg font-semibold text-gray-200">Menu</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="p-2"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Navigation */}
          <div className="space-y-2">
            <Link href="/">
              <Button 
                variant={location === "/" ? "default" : "ghost"} 
                className="w-full justify-start"
                onClick={onClose}
              >
                <Search className="h-4 w-4 mr-2" />
                Research Assistant
              </Button>
            </Link>
            <Link href="/media">
              <Button 
                variant={location === "/media" ? "default" : "ghost"} 
                className="w-full justify-start"
                onClick={onClose}
              >
                <Upload className="h-4 w-4 mr-2" />
                Media Center
              </Button>
            </Link>
          </div>

          {/* Search History Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-200">Search History</h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-neon-cyan transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button className="p-3 rounded-lg glass-morphism hover:shadow-neon transition-all duration-300 text-center group bg-transparent border border-white/10">
              <div className="flex flex-col items-center">
                <Search className="text-neon-cyan mb-2 h-5 w-5 group-hover:animate-pulse" />
                <div className="text-xs text-gray-300">New Search</div>
              </div>
            </Button>
            <Button className="p-3 rounded-lg glass-morphism hover:shadow-purple-glow transition-all duration-300 text-center group bg-transparent border border-white/10">
              <div className="flex flex-col items-center">
                <Bookmark className="text-neon-purple mb-2 h-5 w-5 group-hover:animate-pulse" />
                <div className="text-xs text-gray-300">Saved</div>
              </div>
            </Button>
          </div>
          
          {/* History Items */}
          <div className="space-y-3">
            {history.slice(0, 10).map((item) => (
              <div 
                key={item.id}
                className="p-3 rounded-lg glass-morphism hover:bg-white/5 cursor-pointer group transition-all duration-300 border border-transparent hover:border-neon-cyan/30"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-gray-200 group-hover:text-white transition-colors line-clamp-2">
                      {item.query}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {formatTimeAgo(item.timestamp)}
                    </p>
                  </div>
                  <Clock className="text-gray-500 h-3 w-3 mt-1 flex-shrink-0" />
                </div>
              </div>
            ))}
            
            {history.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <Search className="mx-auto h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">No search history yet</p>
              </div>
            )}
          </div>
          
          {/* AI Model Selection */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-sm font-medium text-gray-300 mb-3">AI Models</h3>
            <RadioGroup value={aiModel} onValueChange={setAiModel} className="space-y-2">
              <div className="flex items-center space-x-3 cursor-pointer group">
                <RadioGroupItem value="gpt-4o" id="gpt-4o" className="border-neon-cyan data-[state=checked]:bg-neon-cyan" />
                <Label htmlFor="gpt-4o" className="text-sm text-gray-300 group-hover:text-white transition-colors cursor-pointer">
                  GPT-4 Turbo
                </Label>
              </div>
              <div className="flex items-center space-x-3 cursor-pointer group">
                <RadioGroupItem value="claude" id="claude" className="border-gray-500 data-[state=checked]:bg-neon-purple" />
                <Label htmlFor="claude" className="text-sm text-gray-300 group-hover:text-white transition-colors cursor-pointer">
                  Claude 3 Opus
                </Label>
              </div>
              <div className="flex items-center space-x-3 cursor-pointer group">
                <RadioGroupItem value="deepseek" id="deepseek" className="border-gray-500 data-[state=checked]:bg-neon-green" />
                <Label htmlFor="deepseek" className="text-sm text-gray-300 group-hover:text-white transition-colors cursor-pointer">
                  DeepSeek V2
                </Label>
              </div>
            </RadioGroup>
          </div>
        </div>
      </aside>
    </>
  );
}
