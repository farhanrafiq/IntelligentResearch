import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  Download, 
  FileText, 
  FileImage, 
  Globe, 
  Instagram, 
  Code2,
  Loader2 
} from "lucide-react";

interface ExportOptionsProps {
  title: string;
  content: string;
  sources?: any[];
  metadata?: any;
}

interface ExportFormat {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  fileType: string;
}

const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: "markdown",
    name: "Markdown",
    description: "Clean markdown format for documentation",
    icon: <FileText className="h-4 w-4" />,
    fileType: ".md"
  },
  {
    id: "pdf",
    name: "PDF Document",
    description: "Professional print-ready document",
    icon: <FileImage className="h-4 w-4" />,
    fileType: ".pdf"
  },
  {
    id: "blog",
    name: "Blog Post",
    description: "Engaging blog post with SEO optimization",
    icon: <Globe className="h-4 w-4" />,
    fileType: ".html"
  },
  {
    id: "carousel",
    name: "Instagram Carousel",
    description: "Social media slides for Canva import",
    icon: <Instagram className="h-4 w-4" />,
    fileType: ".json"
  },
  {
    id: "html",
    name: "HTML Report",
    description: "Interactive web page with styling",
    icon: <Code2 className="h-4 w-4" />,
    fileType: ".html"
  },
  {
    id: "json",
    name: "JSON Data",
    description: "Structured data export",
    icon: <Code2 className="h-4 w-4" />,
    fileType: ".json"
  }
];

export default function ExportOptions({
  title,
  content,
  sources,
  metadata
}: ExportOptionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string>("markdown");
  const { toast } = useToast();

  const exportMutation = useMutation({
    mutationFn: async (format: string) => {
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          title,
          content,
          sources,
          metadata
        }),
      });
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Export Successful",
        description: `Your content has been exported as ${data.format}`,
      });
      
      // Create download link
      const link = document.createElement('a');
      link.href = data.downloadUrl;
      link.download = data.downloadUrl.split('/').pop() || 'export';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    onError: (error) => {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export content. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleExport = () => {
    exportMutation.mutate(selectedFormat);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Export Content</DialogTitle>
          <DialogDescription>
            Choose your preferred export format
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Format Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {EXPORT_FORMATS.map((format) => (
              <div
                key={format.id}
                className={`p-4 border rounded-lg cursor-pointer transition-all ${
                  selectedFormat === format.id
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setSelectedFormat(format.id)}
              >
                <div className="flex items-center gap-3 mb-2">
                  {format.icon}
                  <h3 className="font-medium">{format.name}</h3>
                  <Badge variant="outline" className="text-xs ml-auto">
                    {format.fileType}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600">
                  {format.description}
                </p>
              </div>
            ))}
          </div>
          
          {/* Export Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Export Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Title:</span>
                <span className="font-medium">{title}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Content Length:</span>
                <span className="font-medium">{content.length.toLocaleString()} characters</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Sources:</span>
                <span className="font-medium">{sources?.length || 0} references</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Format:</span>
                <span className="font-medium">
                  {EXPORT_FORMATS.find(f => f.id === selectedFormat)?.name}
                </span>
              </div>
            </CardContent>
          </Card>
          
          {/* Export Button */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleExport} 
              disabled={exportMutation.isPending}
              className="flex items-center gap-2"
            >
              {exportMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {exportMutation.isPending ? "Exporting..." : "Export"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}