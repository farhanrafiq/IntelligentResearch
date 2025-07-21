import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Search, Microscope, List, Baby, Mic, Send, Upload, Paperclip, X, File, Image, Video } from "lucide-react";

interface SearchInterfaceProps {
  searchMode: "research" | "summary" | "eli5";
  setSearchMode: (mode: "research" | "summary" | "eli5") => void;
  onVoiceSearch: () => void;
  onSearch: (query: string) => void;
}

interface UploadedFile {
  name: string;
  size: number;
  type: string;
  file: File;
}

export default function SearchInterface({ 
  searchMode, 
  setSearchMode, 
  onVoiceSearch, 
  onSearch 
}: SearchInterfaceProps) {
  const [query, setQuery] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim() && uploadedFiles.length === 0) {
      toast({
        title: "Input required",
        description: "Please enter a query or upload a file",
        variant: "destructive"
      });
      return;
    }

    // If files are uploaded, process them first
    if (uploadedFiles.length > 0) {
      await handleFileUpload();
    }
    
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (uploadedFiles.length + files.length > 3) {
      toast({
        title: "Too many files",
        description: "Maximum 3 files allowed",
        variant: "destructive"
      });
      return;
    }

    const newFiles: UploadedFile[] = files.map(file => ({
      name: file.name,
      size: file.size,
      type: file.type,
      file
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);
    
    // Auto-generate query suggestion based on file type
    if (query.trim() === "" && files.length > 0) {
      const fileTypes = files.map(f => {
        if (f.type.startsWith('image/')) return 'image';
        if (f.type.startsWith('video/')) return 'video';
        if (f.type.includes('pdf')) return 'document';
        return 'file';
      });
      
      const uniqueTypes = Array.from(new Set(fileTypes));
      setQuery(`Analyze this ${uniqueTypes.join(' and ')} and provide insights`);
    }
  };

  const handleFileUpload = async () => {
    if (uploadedFiles.length === 0) return;

    const formData = new FormData();
    uploadedFiles.forEach(({ file }) => {
      formData.append('files', file);
    });

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      
      toast({
        title: "Files uploaded",
        description: `${result.count} files uploaded successfully`
      });

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload files. Please try again.",
        variant: "destructive"
      });
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (type.startsWith('video/')) return <Video className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const suggestions = [
    "Latest AI breakthroughs",
    "Climate solutions 2024", 
    "Web development trends"
  ];

  return (
    <div className="p-6 border-b border-white/10 glass-morphism">
      <div className="max-w-4xl mx-auto">
        {/* Mode Selection */}
        <div className="flex items-center space-x-4 mb-6">
          <Button
            variant={searchMode === "research" ? "default" : "ghost"}
            onClick={() => setSearchMode("research")}
            className={`px-4 py-2 rounded-lg glass-morphism transition-all duration-300 ${
              searchMode === "research" 
                ? "border border-neon-cyan text-neon-cyan shadow-neon" 
                : "hover:border-neon-cyan hover:text-neon-cyan"
            }`}
          >
            <Microscope className="mr-2 h-4 w-4" />
            Research
          </Button>
          
          <Button
            variant={searchMode === "summary" ? "default" : "ghost"}
            onClick={() => setSearchMode("summary")}
            className={`px-4 py-2 rounded-lg glass-morphism transition-all duration-300 ${
              searchMode === "summary" 
                ? "border border-neon-purple text-neon-purple shadow-purple-glow" 
                : "hover:border-neon-purple hover:text-neon-purple"
            }`}
          >
            <List className="mr-2 h-4 w-4" />
            Summary
          </Button>
          
          <Button
            variant={searchMode === "eli5" ? "default" : "ghost"}
            onClick={() => setSearchMode("eli5")}
            className={`px-4 py-2 rounded-lg glass-morphism transition-all duration-300 ${
              searchMode === "eli5" 
                ? "border border-neon-green text-neon-green shadow-green-glow" 
                : "hover:border-neon-green hover:text-neon-green"
            }`}
          >
            <Baby className="mr-2 h-4 w-4" />
            ELI5
          </Button>
          
          <Button
            variant="ghost"
            onClick={onVoiceSearch}
            className="px-4 py-2 rounded-lg glass-morphism hover:border-yellow-400 hover:text-yellow-400 transition-all duration-300"
          >
            <Mic className="mr-2 h-4 w-4" />
            Voice
          </Button>
        </div>
        
        {/* Search Input */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* File Upload Area */}
          {uploadedFiles.length > 0 && (
            <div className="glass-morphism rounded-lg border border-white/10 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300">Attached files ({uploadedFiles.length})</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="flex items-center gap-2 bg-white/5 rounded-lg p-2 border border-white/10">
                    {getFileIcon(file.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-200 truncate max-w-24">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      className="h-6 w-6 p-0 text-gray-400 hover:text-red-400"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-neon-cyan/20 to-neon-purple/20 rounded-xl blur-xl opacity-60 animate-glow"></div>
            <div className="relative glass-morphism rounded-xl border border-neon-cyan/50 shadow-neon">
              <div className="flex items-center p-4">
                <Search className="text-neon-cyan text-lg mr-4" />
                <Input
                  type="text"
                  placeholder="Ask me anything... (e.g., 'Explain quantum computing in simple terms')"
                  className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none text-lg border-none focus:ring-0"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*,application/pdf,.doc,.docx,.txt"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 w-8 p-0 rounded-full mr-2 hover:bg-white/10 text-gray-400 hover:text-neon-purple transition-colors"
                  title="Upload files"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onVoiceSearch}
                  className="h-8 w-8 p-0 rounded-full mr-2 hover:bg-white/10 text-neon-cyan hover:text-neon-cyan transition-colors"
                  title="Voice search"
                >
                  <Mic className="h-4 w-4" />
                </Button>
                
                <Button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-neon-cyan to-neon-purple rounded-lg hover:shadow-neon-lg transition-all duration-300 font-medium"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Ask
                </Button>
              </div>
            </div>
          </div>
        </form>
        
        {/* Quick Suggestions */}
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="text-sm text-gray-400">Try asking:</span>
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              variant="ghost"
              size="sm"
              onClick={() => setQuery(suggestion)}
              className="px-3 py-1 text-sm glass-morphism rounded-full hover:border-neon-cyan hover:text-neon-cyan transition-all duration-300"
            >
              {suggestion}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
