import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import MediaUpload from "@/components/MediaUpload";
import ImageGeneration from "@/components/ImageGeneration";
import VideoGeneration from "@/components/VideoGeneration";
import { Upload, Image, Video, FileText, Sparkles } from "lucide-react";

export default function MediaPage() {
  const { user } = useAuth();
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
            <p className="text-gray-600">Please log in to access media features.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleFilesUploaded = (files: any[]) => {
    setUploadedFiles(prev => [...prev, ...files]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Media Center</h1>
          <p className="text-gray-600">
            Upload, analyze, and generate multimedia content with AI assistance
          </p>
        </div>

        <Tabs defaultValue="upload" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="images" className="flex items-center gap-2">
              <Image className="h-4 w-4" />
              Generate Images
            </TabsTrigger>
            <TabsTrigger value="videos" className="flex items-center gap-2">
              <Video className="h-4 w-4" />
              Generate Videos
            </TabsTrigger>
            <TabsTrigger value="analysis" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Analysis
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <MediaUpload onFilesUploaded={handleFilesUploaded} />
              </div>
              
              <div className="space-y-4">
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="font-semibold mb-3">Upload Features</h3>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li className="flex items-center gap-2">
                        <Image className="h-4 w-4" />
                        Image analysis and thumbnail generation
                      </li>
                      <li className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Document text extraction
                      </li>
                      <li className="flex items-center gap-2">
                        <Video className="h-4 w-4" />
                        Video metadata extraction
                      </li>
                      <li className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        AI-powered content analysis
                      </li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <h3 className="font-semibold mb-3">Supported Formats</h3>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>
                        <strong>Images:</strong> JPG, PNG, GIF, WebP
                      </div>
                      <div>
                        <strong>Videos:</strong> MP4, AVI, MOV
                      </div>
                      <div>
                        <strong>Documents:</strong> PDF, DOC, DOCX, TXT
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="images">
            <ImageGeneration />
          </TabsContent>

          <TabsContent value="videos">
            <VideoGeneration />
          </TabsContent>

          <TabsContent value="analysis">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <FileText className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-semibold mb-2">Content Analysis</h3>
                  <p className="text-gray-600 mb-4">
                    Upload files to see detailed AI-powered analysis and insights
                  </p>
                  {uploadedFiles.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No files uploaded yet. Switch to the Upload tab to get started.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <h4 className="font-medium">Uploaded Files ({uploadedFiles.length})</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {uploadedFiles.map((file, index) => (
                          <Card key={index} className="text-left">
                            <CardContent className="pt-4">
                              <div className="space-y-2">
                                <h5 className="font-medium truncate">{file.originalName}</h5>
                                <p className="text-sm text-gray-600">
                                  Type: {file.mimetype}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Size: {(file.size / 1024).toFixed(1)} KB
                                </p>
                                {file.metadata?.analysis && (
                                  <div className="pt-2 border-t">
                                    <p className="text-xs text-gray-500">
                                      AI Analysis Available
                                    </p>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}