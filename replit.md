# QuantaFONS AI - Revolutionary AI Research Assistant

## Overview

QuantaFONS AI is a revolutionary full-stack AI research assistant designed to provide unmatched features for research and development. It orchestrates multiple LLMs, transforms frameworks to output, offers deep document intelligence, utilizes role-based AI agents, generates contextual images, and provides comprehensive export capabilities. The platform aims to be the most powerful research and development experience available by combining cutting-edge AI models with innovative user interfaces.

## User Preferences

Preferred communication style: Simple, everyday language.
UI Design Preference: Minimalist white theme with clean, simple design.
Logo: Custom purple/blue "Q" logo integrated into the interface.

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

### Recent Changes (August 15, 2025)

#### Q-Eli S1 Backend Engine Implementation
- **Created**: Complete backend-only Q-Eli S1 Normal Mode engine
- **Agents**: All 6 agents implemented (Researcher, Strategist, Evaluator, UX/UI, Developer, Creative)
- **Cognition**: Self-critique, worldview simulation, ethics sliders, bias detection, persona adaptation, agent memory
- **Features**: Key-less web search (DuckDuckGo), answer-first responses, no self-introduction
- **Architecture**: FastAPI backend with job scheduler, replayable timeline, multi-agent fusion
- **Implementation Date**: August 15, 2025

#### Developer Agent Role Enhancement
- **Updated**: Developer role now works exactly like Replit's AI agent
- **Capabilities**: Autonomous development, multi-file project management, full-stack expertise
- **Behavior**: Natural language processing without structured prompts
- **Workflow**: Independent decision-making, proactive improvements, comprehensive testing
- **Implementation Date**: August 14, 2025

### Key Features and Design Decisions

#### 1. Revolutionary Search System
- AI Intent Prediction: Analyzes user queries to predict search intent.
- Adaptive Search Algorithm: Learns from user patterns for personalized results.
- Multi-Source Integration: Combines web search with enterprise data (Confluence, SharePoint, Slack, etc.).
- Voice Search: Advanced browser-based speech recognition.

#### 2. Advanced AI Processing
- Multi-Model Support: Orchestrates GPT-4o (primary), Claude, Gemini 2.5 Pro, and DeepSeek with intelligent model selection.
- Q-Eli s1 (Local AI): Complete backend implementation with:
  * Web search using DuckDuckGo (no API keys required)
  * Content fetching and extraction from actual web pages
  * Hybrid BM25 + embeddings ranking for relevance
  * Abstractive summarization using small models
  * Mathematical reasoning with SymPy
  * Logical analysis and fallacy detection
  * Structured JSON responses with bullets, sources, and confidence scores
  * **FixPack V2 Implementation**: Direct answer-first responses for definition queries
  * **No self-introduction**: System never introduces itself unless explicitly asked
  * **Enhanced intent detection**: Strict definition query handling for immediate answers
  * Fallback to TypeScript implementation with full FixPack V2 features when backend unavailable
- Intent Analysis & Predictive Suggestions: Real-time analysis of search context and AI-powered next query predictions.
- Contextual Enhancement: Queries are enhanced with user history and preferences.
- Mode Differentiation: Provides distinct outputs for Normal, Research, Summary, and ELI5 modes.
- Conversational AI: Natural, friendly responses with true adaptive thinking capability, not pre-saved responses.

#### 3. Real-time Collaboration & Communication
- WebSocket Architecture: Enables ultra-low latency real-time communication.
- Collaborative Search Rooms: Shared search sessions with live updates.

#### 4. AR/VR Interface Innovation
- Spatial Search: 3D spatial query processing with gesture recognition.
- Holographic Display: 3D visualization of search results and AI responses.
- Immersive Timeline: Interactive timeline visualization in AR/VR space.
- Multi-Device Support: Designed for AR/VR headsets, mobile AR, and web AR.

#### 5. Enterprise Automation & Integration
- Workflow Automation: Supports scheduled searches, automated reports, and notifications.
- Enterprise Data Sources: Deep integration with corporate systems.
- API Marketplace: Allows custom search extensions and integrations.

#### 6. Multimedia Generation
- AI Image Generation: Creates concept diagrams, search visualizations, and infographics.
- Video Creation: Generates explanation videos and concept animations.
- Visual Analytics: Supports data visualization and mind map generation.

#### 7. Advanced User Interface
- Minimalist Design: Clean white interface with modern typography.
- Intent Prediction Display & Smart Suggestions: Real-time intent analysis and AI-powered follow-up questions.
- Adaptive Complexity: Interface adjusts based on user expertise level.
- Multi-Modal Interaction: Supports voice search and traditional input methods.

#### 8. Autonomous Self-Training System (QF Architecture Engine)
- Backend-only system that continuously learns from user interactions.
- Stores query-output-feedback data, clusters similar queries, and evaluates reasoning quality.
- Automatically updates reasoning heuristics based on successful patterns.

#### 9. Universal Content Fetching (Q-Eli s1)
- Fetches and analyzes content from all URLs returned by search results, replacing hardcoded API calls for specific sites.
- Extracts definitions, facts, identifies patterns, and detects consensus/contradictions across sources.

#### 10. File Interpretation
- Universal file upload with AI analysis for PDFs, Word docs, Excel, images, and text files.
- Intelligent content extraction and summarization.

## External Dependencies

### Required APIs
- **OpenAI API**: For primary AI models (e.g., GPT-4o).
- **Gemini API**: For Google's Gemini 2.5 Pro model (configured and working).
- **Bing Search API**: For web search functionality.
- **SerpAPI**: For alternative search provider functionality.

### Database
- **Neon Database**: Serverless PostgreSQL for persistent data storage.
- **Drizzle ORM**: For type-safe database operations and migrations.

### Development Tools
- **Replit Integration**: Custom development environment plugins.
- **Vite Plugins**: For development workflow (hot reload, error overlay).