import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import SearchBar from '@/components/search/SearchBar';
import MessageList from '@/components/chat/MessageList';
import HistorySidebar from '@/components/sidebar/HistorySidebar';
import SettingsSidebar from '@/components/sidebar/SettingsSidebar';
import { Menu, History, Settings } from 'lucide-react';
import { useChatStore } from '@/store/chatStore';

export default function MainInterface() {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { messages, isLoading } = useChatStore();

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Mobile Menu Trigger */}
      <div className="lg:hidden fixed top-20 left-4 z-40">
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80">
            <HistorySidebar />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Left Sidebar */}
      <div className="hidden lg:block w-80 border-r bg-card">
        <HistorySidebar />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Search Section */}
        <div className="border-b bg-card p-6">
          <div className="max-w-4xl mx-auto">
            <SearchBar />
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full max-w-4xl mx-auto">
            <MessageList />
          </div>
        </div>
      </div>

      {/* Desktop Right Sidebar */}
      <div className="hidden xl:block w-80 border-l bg-card">
        <SettingsSidebar />
      </div>

      {/* Mobile Settings Trigger */}
      <div className="xl:hidden fixed top-20 right-4 z-40">
        <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Settings className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80">
            <SettingsSidebar />
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}