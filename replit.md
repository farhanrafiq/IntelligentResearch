# QuantaFONS AI - Revolutionary AI Research Assistant

## Overview

QuantaFONS AI is a revolutionary full-stack AI research assistant with unmatched features not available in any public AI tool. It features multi-LLM orchestration, framework-to-output transforms, deep document intelligence, role-based AI agents, contextual image generation, and comprehensive export capabilities. The platform combines cutting-edge AI models with innovative user interfaces to create the most powerful research and development experience available.

## User Preferences

Preferred communication style: Simple, everyday language.
UI Design Preference: Minimalist white theme with clean, simple design.
Logo: QuantaFONS circular logo with purple/blue gradient - integrated throughout the interface on landing page, main search interface, and all user-facing components.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **Styling**: Tailwind CSS with custom futuristic design system
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **State Management**: TanStack Query (React Query) for server state
- **Build Tool**: Vite for development and bundling

### Backend Architecture
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js for REST API
- **WebSocket**: Native WebSocket Server for real-time collaboration
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Storage**: DatabaseStorage class for persistent data management

### Key Components

#### 1. Revolutionary Search System
- **AI Intent Prediction**: Analyzes user queries to predict search intent and suggest optimal modes
- **Adaptive Search Algorithm**: Learns from user patterns to personalize search results
- **Multi-Source Integration**: Web search + Enterprise data integration (Confluence, SharePoint, Slack, etc.)
- **Voice Search**: Advanced browser-based speech recognition with natural language processing
- **Search Pattern Learning**: Tracks user behavior to improve future searches

#### 2. Advanced AI Processing
- **Primary Model**: GPT-4o (OpenAI's latest model) with enhanced prompts
- **Multi-Model Support**: GPT-4o, Claude, DeepSeek with intelligent model selection
- **Intent Analysis**: Real-time analysis of search complexity, context, and user expertise level
- **Predictive Suggestions**: AI-powered next query predictions and related topic suggestions
- **Contextual Enhancement**: Queries enhanced with user history and preferences

#### 3. Real-time Collaboration & Communication
- **WebSocket Architecture**: Ultra-low latency real-time communication
- **Collaborative Search Rooms**: Shared search sessions with live updates
- **Real-time Intent Sharing**: Share AI insights and predictions across teams
- **Live Progress Broadcasting**: Real-time search progress and result sharing

#### 4. AR/VR Interface Innovation
- **Spatial Search**: 3D spatial query processing with gesture recognition
- **Holographic Display**: 3D visualization of search results and AI responses
- **Immersive Timeline**: Interactive timeline visualization in AR/VR space
- **Gesture Interaction**: Air tap, pinch zoom, swipe, and voice command support
- **Multi-Device Support**: AR headsets, VR headsets, mobile AR, web AR

#### 5. Enterprise Automation & Integration
- **Workflow Automation**: Scheduled searches, automated reports, and notifications
- **Enterprise Data Sources**: Deep integration with corporate systems
- **API Marketplace**: Custom search extensions and integrations
- **Automated Actions**: Email summaries, Slack notifications, data exports
- **Permission Management**: Role-based access control for enterprise data

#### 6. Multimedia Generation
- **AI Image Generation**: Concept diagrams, search visualizations, infographics
- **Video Creation**: Explanation videos, concept animations, search summaries
- **Visual Analytics**: Data visualization and mind map generation
- **Content Analysis**: Image and video analysis capabilities

#### 7. Advanced User Interface
- **Minimalist Design**: Clean white interface with subtle shadows and modern typography
- **Intent Prediction Display**: Real-time intent analysis and confidence scoring
- **Smart Suggestions**: AI-powered follow-up questions and related topics
- **Adaptive Complexity**: Interface adjusts based on user expertise level
- **Multi-Modal Interaction**: Voice search and traditional input methods
- **Custom Branding**: Integrated user logo and consistent visual identity

## Data Flow

1. **Search Initiation**: User enters query through search interface
2. **Web Search**: Application fetches relevant sources from configured search APIs
3. **AI Processing**: Search results are sent to selected AI model for analysis
4. **Response Generation**: AI generates structured response with citations
5. **Real-time Updates**: Results are broadcast to collaboration room participants
6. **Data Persistence**: Query, response, and sources are stored in database
7. **History Management**: Users can access previous searches through sidebar

## External Dependencies

### Required APIs
- **OpenAI API**: Primary AI model (GPT-4o) - requires OPENAI_API_KEY
- **Bing Search API**: Web search functionality - requires BING_SEARCH_API_KEY
- **SerpAPI**: Alternative search provider - requires SERP_API_KEY

### Database
- **Neon Database**: Serverless PostgreSQL - requires DATABASE_URL
- **Drizzle ORM**: Type-safe database operations with migrations

### Development Tools
- **Replit Integration**: Custom development environment plugins
- **Vite Plugins**: Hot reload, error overlay, and development cartographer

## Deployment Strategy

### Development Environment
- **Development Server**: `npm run dev` - starts both frontend (Vite) and backend (tsx)
- **Database Management**: `npm run db:push` - applies schema changes to database
- **Type Checking**: `npm run check` - validates TypeScript across the project

### Production Build
- **Frontend Build**: Vite builds optimized React application
- **Backend Build**: esbuild bundles Express server for Node.js
- **Static Serving**: Express serves built frontend files in production
- **Environment Variables**: Secure API key management for production deployment

### Architecture Decisions

#### Database Choice
- **Problem**: Need for reliable, scalable PostgreSQL database
- **Solution**: Neon Database (serverless PostgreSQL)
- **Rationale**: Serverless architecture reduces operational overhead while providing full PostgreSQL compatibility

#### AI Model Strategy
- **Problem**: Need for high-quality AI responses with model flexibility
- **Solution**: Multi-model support with GPT-4o as primary
- **Rationale**: GPT-4o provides excellent reasoning capabilities while alternative models offer backup options

#### Real-time Communication
- **Problem**: Enable collaborative search sessions
- **Solution**: Native WebSocket implementation
- **Rationale**: Direct WebSocket integration provides low-latency communication without additional dependencies

#### UI Framework Choice
- **Problem**: Need for modern, accessible, and customizable UI components
- **Solution**: Radix UI + shadcn/ui + Tailwind CSS
- **Rationale**: Combines accessibility-first primitives with utility-first styling and pre-built components

#### State Management
- **Problem**: Efficient server state management and caching
- **Solution**: TanStack Query (React Query)
- **Rationale**: Provides powerful caching, background updates, and optimistic updates for API interactions

#### Database Integration
- **Problem**: Need for persistent data storage for users, searches, and collaboration
- **Solution**: PostgreSQL with Drizzle ORM and DatabaseStorage implementation
- **Rationale**: PostgreSQL provides ACID compliance and complex query support, while Drizzle ORM ensures type safety and migration management

## Recent Changes

### Complete Perplexity AI Clone with All Advanced Features - July 22, 2025
✓ Built comprehensive Perplexity AI clone with all advanced features requested
✓ Fixed React hook conflicts by removing problematic dependencies and simplifying architecture
✓ Implemented full AI-powered answer engine with web search integration
✓ Added all advanced features: voice search, citation system, search history, export functionality
✓ Created responsive interface matching Perplexity's design with QuantaFONS branding
✓ Integrated settings panel with AI model selection and search customization
✓ Added follow-up question suggestions and related query recommendations
✓ Implemented reasoning display for agent-style AI responses
✓ Built comprehensive history management with localStorage persistence
✓ Added copy, share, and export functionality for search results
✓ Optimized for mobile and desktop with clean, professional interface
✓ Backend API fully functional with demo responses when API keys aren't configured

**All Perplexity AI Features Implemented:**
- Multi-mode search (Research/Summary/Simple) like Perplexity
- Real-time voice search using browser speech recognition
- Citation system with clickable source links and metadata
- Search history sidebar with previous queries and results
- Settings panel for AI model selection and search parameters
- Export functionality (PDF, copy, share) for search results
- Follow-up question suggestions and related queries
- Agent-style reasoning breakdown display
- Quick suggestion badges for common queries
- Real-time loading states and comprehensive error handling

### Full AI-Powered Answer Engine Implementation - July 22, 2025
✓ Built complete AI-powered answer engine similar to Perplexity AI
✓ Implemented web search integration with top 3 results feeding into GPT-4
✓ Added comprehensive API routes: `/ask`, `/history`, `/sources`
✓ Created full-featured React frontend with Tailwind CSS
✓ Integrated search modes: Research / Summary / Explain Like I'm 5
✓ Added citation links and source display
✓ Implemented history sidebar and session storage
✓ Added PDF download capability and export options
✓ Built responsive mobile view with dark/light mode toggle
✓ Added agent-style reasoning breakdown display
✓ Implemented markdown formatting in answer box
✓ Added loading spinners and comprehensive error handling

**System Requirements:**
- OpenAI API key for GPT-4 integration
- Bing Search API key or SerpAPI key for web search functionality
- All features work with proper API keys configured

**Features Implemented:**
- Full-stack AI answer engine with web search
- Citation system with clickable source links
- History management and search query storage
- Multiple response modes (Research/Summary/ELI5)
- Real-time loading states and error handling
- Export functionality for PDF downloads
- Mobile-responsive design
- Dark/light mode toggle
- Agent reasoning display
- Markdown-formatted responses

### Media Integration Enhancement - July 21, 2025
✓ Integrated media upload functionality directly into search interface
✓ Added file attachment capability next to microphone in search panel
✓ Supports images, videos, PDFs, and documents with drag-and-drop
✓ Auto-generates query suggestions based on uploaded file types
✓ Enhanced search interface with file preview and removal options
✓ Removed separate media page in favor of integrated approach

**Technical Details:**
- Enhanced SearchInterface.tsx with file upload state management
- Added paperclip icon button next to microphone for file selection
- Implemented file type detection and smart query generation
- Added visual file preview with removal functionality
- Maintained consistent glass-morphism design with existing interface