# Capital Flow Strategy Builder

## Objective
Capital Flow is a professional-grade visual strategy builder designed for algorithmic trading. It bridges the gap between visual logic design and production-ready code for the Freqtrade crypto-trading bot ecosystem. The goal is to democratize algorithmic trading by allowing users to construct, test, and deploy complex trading strategies without deep programming knowledge, while leveraging GenAI to ensure mathematical soundness.

## Functionality
*   **Visual Strategy Builder**: Drag-and-drop interface to compose strategies using Indicators, Conditions, and Actions. Includes logic blocks for SMC (Smart Money Concepts), ICT, and standard technical analysis.
*   **AI Architect**: GenAI-powered module that converts natural language descriptions (e.g., "Buy when RSI < 30") into a complete visual strategy pipeline.
*   **Code Generation**: Compiles visual strategies into syntactically correct Python code compatible with Freqtrade.
*   **Market Intelligence**: Real-time news aggregation, sentiment analysis, and market trend dashboards powered by Google Gemini and search grounding.
*   **Live Charts**: Integrated TradingView widgets for real-time technical analysis.
*   **Crypto Bubble Map**: Visual representation of market volatility and asset performance using physics-based nodes.
*   **Analytics Dashboard**: Simulation of strategy performance metrics (Win Rate, Profit Factor, Drawdown).
*   **Pro Features**: Subscription gating, mock payment processing (PayPal, Crypto, Yappy), and cloud deployment simulation.

## Module Structure

### Core Application
*   **`App.tsx`**: The main application controller that handles routing (ViewModes), authentication state, and layout orchestration.
*   **`index.tsx`**: The React application entry point.
*   **`types.ts`**: Centralized TypeScript definitions for Strategy Blocks, User Profiles, and Market Data interfaces.

### Components
*   **`components/BuilderCanvas.tsx`**: The core workspace. Handles the logic library, drag-and-drop mechanics, and strategy template management.
*   **`components/AIStrategyBuilder.tsx`**: Interface for the "AI Architect" feature, allowing text-to-strategy generation via Gemini.
*   **`components/Sidebar.tsx`**: Main navigation component adapting to Mobile and Desktop layouts.
*   **`components/SettingsScreen.tsx`**: User account management, API Key configuration, Subscription handling, and embedded Documentation.
*   **`components/MarketDashboard.tsx`**: Displays AI-curated news, global market sentiment, and top gainers/losers.
*   **`components/AnalyticsDashboard.tsx`**: Visualizes backtest results and performance metrics using Recharts.
*   **`components/CryptoBubbleMap.tsx`**: An interactive physics-based visualization of crypto market movements.
*   **`components/MarketStream.tsx`**: A focused view for live streaming charts via TradingView.
*   **`components/MarketPreview.tsx`**: A sidebar widget for quick chart reference.
*   **`components/CodeViewer.tsx`**: Displays the generated Python strategy code with syntax highlighting and copy functionality.
*   **`components/LoginScreen.tsx`**: Authentication entry point supporting mock social logins.
*   **`components/PaywallModal.tsx`**: UI component for gating Pro features.
*   **`components/OnboardingTour.tsx`**: Application-wide welcome tour for new users.
*   **`components/BuilderOnboarding.tsx`**: Context-aware walkthrough specifically for the Strategy Builder interface.
*   **`components/TradingViewWidget.tsx`**: Wrapper component for the TradingView charting library.

### Services (Frontend)
*   **`services/geminiService.ts`**: Client-side service interacting with the backend AI endpoints for strategy generation and market news. Handles API key encryption.
*   **`services/marketDataService.ts`**: Manages static and live market data for charts and the bubble map.
*   **`services/authService.ts`**: Handles user authentication logic (Mocked for prototype).
*   **`services/paymentService.ts`**: Manages mock payment flows (Card, PayPal, Crypto, Yappy).
*   **`services/freqtradeService.ts`**: Fetches simulated backtesting data.
*   **`services/trackingService.ts`**: Handles anonymous user session tracking and onboarding state.

### Backend (Node/Express)
*   **`server.js`**: The Express server entry point. Configures middleware, static file serving, and starts the listener.
*   **`routes.js`**: Defines API endpoints. Contains the core logic for:
    *   **AI Integration**: Calls Google Gemini API with specific prompts and schemas.
    *   **Market Proxy**: Proxies requests to external APIs (e.g., Binance) to avoid CORS issues.
    *   **Payments**: Simulates payment gateway interactions for various providers.

### Configuration
*   **`metadata.json`**: Application metadata descriptions.
*   **`firebaseConfig.ts`**: Placeholder configuration for Firebase services.
*   **`vite.config.ts`**: Build configuration for Vite, setting up proxies for the development server.
