const express = require('express');
const { GoogleGenAI, Type } = require('@google/genai');
const { Client, Environment, OrdersController } = require('@paypal/paypal-server-sdk');

const router = express.Router();

// --- PayPal Configuration ---
let ordersController = null;
if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
    const client = new Client({
        clientCredentialsAuthCredentials: {
            oAuthClientId: process.env.PAYPAL_CLIENT_ID,
            oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET
        },
        environment: process.env.NODE_ENV === 'production' ? Environment.Production : Environment.Sandbox
    });
    ordersController = new OrdersController(client);
    console.log(`[PayPal] Initialized via @paypal/paypal-server-sdk in ${process.env.NODE_ENV === 'production' ? 'LIVE' : 'SANDBOX'} mode.`);
} else {
    console.warn("[PayPal] Keys not found. PayPal payments will use mock simulation.");
}

// --- Yappy Configuration (Banco General) ---
const YAPPY_ENABLED = true; // In prod, check process.env.YAPPY_SECRET_KEY
console.log(`[Yappy] Payment Gateway initialized for Panama region.`);

// Helper to initialize AI dynamically based on request or env
const getAI = (req) => {
    // Check custom header first (case-insensitive in Express)
    const clientKey = req.headers['x-gemini-api-key'];
    const serverKey = process.env.API_KEY;
    
    const apiKey = clientKey || serverKey;

    if (!apiKey || apiKey.trim() === '') {
        console.error("[AI Init] Failed: Missing API Key. Client provided: " + (!!clientKey) + ", Server has env: " + (!!serverKey));
        throw new Error('NO_API_KEY');
    }
    
    return new GoogleGenAI({ apiKey: apiKey.trim() });
};

// --- API ENDPOINTS ---

// MARKET DATA PROXY (Bubbles)
router.get('/market/bubbles', async (req, res) => {
    try {
        // Use Binance API for accurate, real-time crypto data
        // This endpoint doesn't require an API key and matches TradingView data sources
        const response = await fetch('https://api.binance.com/api/v3/ticker/24hr');
        
        if (!response.ok) throw new Error(`Binance API returned ${response.status}`);
        
        const allTickers = await response.json();
        
        // Filter: Only USDT pairs, exclude UP/DOWN leverage tokens, bear/bull tokens, and stablecoins
        const usdtPairs = allTickers.filter(t => 
            t.symbol.endsWith('USDT') && 
            !t.symbol.includes('UP') && 
            !t.symbol.includes('DOWN') && 
            !t.symbol.includes('BEAR') && 
            !t.symbol.includes('BULL') &&
            !t.symbol.startsWith('USDC') && 
            !t.symbol.startsWith('FDUSD') &&
            !t.symbol.startsWith('TUSD') &&
            !t.symbol.startsWith('DAI') &&
            !t.symbol.startsWith('USDP')
        );

        // Sort by Volume (quoteVolume is in USDT) to get the most relevant "Bubbles"
        const topPairs = usdtPairs
            .sort((a, b) => parseFloat(b.quoteVolume) - parseFloat(a.quoteVolume))
            .slice(0, 60);

        // Map to frontend schema
        const mappedData = {
            data: topPairs.map((t, index) => ({
                id: t.symbol,
                symbol: t.symbol.replace('USDT', '/USDT'), // Format for UI
                name: t.symbol.replace('USDT', ''), // Simple name
                priceUsd: t.lastPrice,
                changePercent24Hr: t.priceChangePercent,
                marketCapUsd: t.quoteVolume, // Use Volume as proxy for Size in Bubble Map
                rank: index + 1
            }))
        };
        
        return res.json(mappedData);

    } catch (error) {
        console.error("[Market Proxy] Binance API failed:", error.message);
        // If Binance fails, try CoinGecko as backup
        try {
             console.log("[Market Proxy] Attempting backup (CoinGecko)...");
             const cgResponse = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=60&page=1&sparkline=false');
             
             if (!cgResponse.ok) throw new Error(`CoinGecko API returned ${cgResponse.status}`);
             
             const cgData = await cgResponse.json();
             
             const mappedData = {
                 data: cgData.map(coin => ({
                     id: coin.id,
                     symbol: coin.symbol.toUpperCase() + '/USDT',
                     name: coin.name,
                     priceUsd: String(coin.current_price),
                     changePercent24Hr: String(coin.price_change_percentage_24h),
                     marketCapUsd: String(coin.market_cap),
                     rank: String(coin.market_cap_rank)
                 }))
             };
             return res.json(mappedData);
        } catch (backupError) {
             console.error("[Market Proxy] Backup API failed:", backupError.message);
             res.status(500).json({ error: "Market data unavailable." });
        }
    }
});

// AUTH
router.post('/auth/login', (req, res) => {
  const { provider } = req.body;
  setTimeout(() => {
    res.json({
      id: `user_${Math.random().toString(36).substr(2, 9)}`,
      name: provider === 'GOOGLE' ? 'Google User' : provider === 'FACEBOOK' ? 'Facebook User' : 'X User',
      email: `demo@${provider.toLowerCase()}.com`,
      subscriptionTier: 'FREE',
      provider: provider,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${provider}`
    });
  }, 1000);
});

router.post('/auth/upgrade', (req, res) => {
  setTimeout(() => {
    res.json({ success: true, newTier: 'PRO' });
  }, 1000);
});

// PAYMENT
router.get('/payment/location', (req, res) => {
  // Simulating GeoIP detection. 
  // In production, use req.ip and a library like 'geoip-lite' to detect real country.
  // For this prototype, we return 'PA' (Panama) to enable Yappy.
  setTimeout(() => {
    res.json({ country: 'PA' }); 
  }, 500);
});

router.get('/payment/methods', (req, res) => {
  setTimeout(() => {
    res.json([
       { id: 'pm_visa_1', type: 'CREDIT_CARD', last4: '4242', brand: 'Visa', isDefault: true }
    ]);
  }, 500);
});

router.post('/payment/process', async (req, res) => {
  const { amount, method, details } = req.body;
  console.log(`[Server] Processing ${method} charge for $${amount}`);

  // --- Real PayPal Integration ---
  if (method === 'PAYPAL' && ordersController) {
    try {
        // SCENARIO 1: Capture Order
        if (details && details.orderID) {
            console.log(`[PayPal] Capturing order: ${details.orderID}`);
            
            const { result } = await ordersController.ordersCapture({
                id: details.orderID,
                prefer: 'return=representation'
            });
            
            if (result.status === 'COMPLETED') {
                return res.json({ 
                    success: true, 
                    transactionId: result.id,
                    status: 'COMPLETED'
                });
            } else {
                return res.status(400).json({ success: false, error: `Status: ${result.status}` });
            }
        } 
        
        // SCENARIO 2: Create Order
        else {
            console.log(`[PayPal] Creating new order for $${amount}`);
            
            const { result } = await ordersController.ordersCreate({
                body: {
                    intent: 'CAPTURE',
                    purchaseUnits: [{
                        amount: {
                            currencyCode: 'USD',
                            value: String(amount)
                        }
                    }],
                    applicationContext: {
                        returnUrl: `https://${req.get('host')}/payment/success`,
                        cancelUrl: `https://${req.get('host')}/payment/cancel`,
                        userAction: "PAY_NOW"
                    }
                }
            });

            const approvalLink = result.links.find(link => link.rel === 'approve')?.href;

            return res.json({ 
                success: true, 
                orderID: result.id,
                approvalLink: approvalLink,
                action: 'REDIRECT_REQUIRED' 
            });
        }
    } catch (err) {
        console.error("[PayPal Error]", err);
        // Fallthrough to mock if error for demo purposes, or return error
        // return res.status(500).json({ success: false, error: "PayPal Error" });
    }
  }

  // --- Yappy (Banco General) Integration ---
  if (method === 'YAPPY') {
      const { phone } = details || {};
      
      // 1. Validation: Panama Mobile Numbers start with 6 and are 8 digits long.
      const cleanPhone = phone ? phone.replace(/\D/g, '') : '';
      
      if (!cleanPhone || !/^6\d{7}$/.test(cleanPhone)) {
          return res.status(400).json({ 
              success: false, 
              error: "Invalid Yappy number. Must be a valid Panama mobile number (e.g., 6xxx-xxxx)." 
          });
      }

      console.log(`[Yappy] Initiating payment request for ${cleanPhone} ($${amount})`);

      try {
        // 2. Integration Logic
        // In a real scenario, you would perform a POST request to Banco General's Yappy API.
        // Documentation typically requires: MerchantID, SecretKey, Amount, Phone.
        
        // 3. Simulation
        // Simulating the time it takes for BG to validate the user and for the user to confirm notification.
        // We assume auto-confirmation for this "Live Prototype" to allow you to test the flow.
        await new Promise(resolve => setTimeout(resolve, 2000));

        return res.json({ 
            success: true, 
            transactionId: `BG-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            provider: 'Banco General',
            message: 'Yappy payment confirmed successfully.'
        });

      } catch (e) {
          console.error("[Yappy Error]", e);
          return res.status(500).json({ success: false, error: "Payment gateway error." });
      }
  }

  // --- Crypto Integration ---
  if (method === 'CRYPTO') {
      const { currency, txHash } = details || {};
      
      console.log(`[Crypto] Processing ${currency} payment. TxHash: ${txHash}`);

      // Simulation of blockchain verification
      // In production, use standard libs like 'ethers' or specific blockchain explorers APIs
      await new Promise(resolve => setTimeout(resolve, 3000));

      if (!txHash || txHash.length < 10) {
          return res.status(400).json({ success: false, error: "Invalid Transaction Hash." });
      }

      return res.json({ 
          success: true, 
          transactionId: `TX-${txHash.substr(0, 8)}`,
          provider: 'Blockchain',
          message: 'Crypto payment verified.'
      });
  }

  // --- Mock Fallback for Card or missing keys ---
  setTimeout(() => {
    res.json({ success: true, transactionId: `tx_${Math.random().toString(36).substr(2, 9)}` });
  }, 2000);
});

// ANALYTICS
router.get('/freqtrade/analytics', (req, res) => {
  setTimeout(() => {
    res.json({
      metrics: {
        totalProfit: 4200.50,
        winRate: 68.4,
        profitFactor: 2.15,
        maxDrawdown: -12.3,
        totalTrades: 142
      },
      equity: [
        { date: '01/01', value: 10000 },
        { date: '01/05', value: 10250 },
        { date: '01/10', value: 10100 },
        { date: '01/15', value: 10800 },
        { date: '01/20', value: 11200 },
        { date: '01/25', value: 10900 },
        { date: '01/30', value: 11500 },
        { date: '02/05', value: 12100 },
        { date: '02/10', value: 12800 },
        { date: '02/15', value: 12600 },
        { date: '02/20', value: 13400 },
        { date: '02/25', value: 14200 },
      ],
      monthly: [
        { name: 'Jan', profit: 1500, positive: true },
        { name: 'Feb', profit: 2700, positive: true },
        { name: 'Mar', profit: -800, positive: false },
        { name: 'Apr', profit: 1200, positive: true },
        { name: 'May', profit: 3100, positive: true },
        { name: 'Jun', profit: -400, positive: false },
      ],
      trades: [
        { id: 101, pair: 'BTC/USDT', type: 'LONG', entry: 64200, exit: 65800, profitPct: '+2.49%', profitAbs: 160, date: '2024-02-24', status: 'CLOSED' },
        { id: 102, pair: 'ETH/USDT', type: 'SHORT', entry: 3450, exit: 3380, profitPct: '+2.03%', profitAbs: 70, date: '2024-02-23', status: 'CLOSED' },
        { id: 103, pair: 'SOL/USDT', type: 'LONG', entry: 142.5, exit: 140.0, profitPct: '-1.75%', profitAbs: -25, date: '2024-02-23', status: 'CLOSED' },
        { id: 104, pair: 'BTC/USDT', type: 'LONG', entry: 63800, exit: 0, profitPct: '+0.85%', profitAbs: 54, date: '2024-02-25', status: 'OPEN' },
        { id: 105, pair: 'XRP/USDT', type: 'LONG', entry: 0.55, exit: 0.58, profitPct: '+5.45%', profitAbs: 30, date: '2024-02-26', status: 'CLOSED' }
      ]
    });
  }, 700);
});

// AI endpoints
router.post('/ai/generate-strategy', async (req, res) => {
  const { blocks, strategyName } = req.body;
  const blockDescription = blocks.map(b => `${b.type}: ${b.name} (${JSON.stringify(b.params)})`).join('\n -> ');
  
  const prompt = `
    You are Capital Flow, an expert Algorithmic Trading Strategist using Freqtrade.
    Generate a complete Python Freqtrade strategy class based on the following logic pipeline:
    
    Strategy Name: ${strategyName}
    Logic Flow:
    ${blockDescription}
    
    Requirements:
    - Use standard Freqtrade structure (IStrategy).
    - Implement populate_indicators, populate_entry_trend, and populate_exit_trend.
    - Include comments explaining the logic.
    - If the logic is incomplete, make reasonable assumptions to create a valid file.
    - Add a brief explanation of the strategy at the end.
    
    Output Format:
    Return strictly a JSON object with two keys: "code" (the python code string) and "explanation" (a markdown string).
    Do not use markdown code blocks for the JSON output itself.
  `;

  try {
    const ai = getAI(req);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    
    const text = response.text;
    const cleanText = text.replace(/```json\n?|```/g, '').trim();
    res.json(JSON.parse(cleanText));
  } catch (error) {
    console.error("AI Error:", error);
    if (error.message === 'NO_API_KEY') {
        res.status(401).json({ error: "Gemini API Key missing. Please configure it in Settings." });
    } else {
        res.status(500).json({ error: "Failed to generate strategy" });
    }
  }
});

router.post('/ai/analyze-backtest', async (req, res) => {
  const { metrics } = req.body;
  const prompt = `
    Analyze these backtest metrics:
    ${JSON.stringify(metrics)}
    Provide a concise, 3-bullet point summary of the strengths and weaknesses.
   `;

   try {
     const ai = getAI(req);
     const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
     });
     res.json({ analysis: response.text });
   } catch (error) {
     if (error.message === 'NO_API_KEY') {
        res.status(401).json({ error: "Gemini API Key missing." });
     } else {
        res.status(500).json({ error: "Analysis failed" });
     }
   }
});

router.post('/ai/market-strategy', async (req, res) => {
  const { context } = req.body;
  
  // Strategy Rules context
  const rules = `
  1. Trend Analysis (Highest Priority): Always trade in the direction of the prevailing trend.
  2. News & Market Sentiment: Major news events can override technical setups.
  3. Candlestick Patterns: Use reversal/continuation patterns.
  4. Fibonacci Levels: Identify key retracement levels.
  5. Volume Profile: Confirm strength with volume.
  6. Sentiment Indicators: Fear and Greed Index context.
  7. Divergences: Confirmation only.
  `;

  // Schema for robust JSON generation - Relaxed types for better compatibility
  const strategySchema = {
    type: Type.OBJECT,
    properties: {
        blocks: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    type: { type: Type.STRING, description: "One of: INDICATOR, CONDITION, ACTION" },
                    name: { type: Type.STRING },
                    params: { type: Type.OBJECT },
                    description: { type: Type.STRING }
                },
                required: ['type', 'name', 'params', 'description']
            }
        },
        reasoning: { type: Type.STRING }
    },
    required: ['blocks', 'reasoning']
  };

  const prompt = `
    Act as an elite Trading Strategy Architect. 
    Create a trading strategy based on the user's market context, STRICTLY applying the following priority rules:
    ${rules}

    User Market Context: "${context}"

    Task:
    1. Analyze the context against the rules.
    2. Construct a linear strategy pipeline (Indicators -> Conditions -> Actions).
    3. Return a JSON object matching the schema.
  `;

  try {
    const ai = getAI(req);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
          responseMimeType: 'application/json',
          responseSchema: strategySchema
      }
    });

    const text = response.text;
    const cleanText = text.replace(/```json\n?|```/g, '').trim();
    let result;
    try {
        result = JSON.parse(cleanText);
    } catch (parseError) {
        console.error("Strategy Parse Error", parseError);
        throw new Error("Failed to parse AI response");
    }

    const hydratedBlocks = result.blocks.map(b => ({
      ...b,
      id: Math.random().toString(36).substr(2, 9)
    }));

    res.json({ blocks: hydratedBlocks, reasoning: result.reasoning });
  } catch (error) {
    console.error("Strategy Architect Error Full Details:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    if (error.message === 'NO_API_KEY') {
        res.status(401).json({ error: "Gemini API Key missing. Please configure it in Settings." });
    } else {
        res.status(500).json({ error: "Strategy generation failed. Please try again." });
    }
  }
});

router.post('/ai/market-news', async (req, res) => {
  const { customInstruction } = req.body;
  
  // Revised Schema: Removed enums to prevent validation errors and ensure stability.
  const schema = {
    type: Type.OBJECT,
    properties: {
        news: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    source: { type: Type.STRING },
                    url: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    sentiment: { type: Type.STRING, description: "Bullish, Bearish, or Neutral" }
                },
                required: ['title', 'source', 'summary', 'sentiment']
            }
        },
        marketSummary: { type: Type.STRING },
        trending: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    symbol: { type: Type.STRING },
                    price: { type: Type.STRING },
                    change: { type: Type.STRING },
                    direction: { type: Type.STRING, description: "UP or DOWN" }
                },
                required: ['symbol', 'price', 'change', 'direction']
            }
        },
        losers: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    symbol: { type: Type.STRING },
                    price: { type: Type.STRING },
                    change: { type: Type.STRING },
                    direction: { type: Type.STRING, description: "UP or DOWN" }
                },
                required: ['symbol', 'price', 'change', 'direction']
            }
        }
    },
    required: ['news', 'marketSummary', 'trending', 'losers']
  };

  const defaultPrompt = `
    You are a financial news analyst.
    1. Use Google Search to find the top 5 most important and recent news headlines (last 24 hours) affecting Crypto and Global Financial markets.
    2. Use Google Search to identify 3 currently trending/gaining financial instruments and 3 top losing instruments.
    3. Generate a JSON response matching the schema provided.
  `;
  
  const finalPrompt = customInstruction ? `${customInstruction}` : defaultPrompt;

  try {
    const ai = getAI(req);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: finalPrompt,
      config: {
        systemInstruction: "You are a fast financial analyst. You MUST use the `googleSearch` tool to find real-time data.",
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema: schema
      }
    });

    const text = response.text;
    const cleanText = text.replace(/```json\n?|```/g, '').trim();
    let data;
    try {
        data = JSON.parse(cleanText);
    } catch (e) {
        console.error("JSON Parse Error on server:", e);
        throw new Error("Invalid JSON response from AI");
    }
    
    // Fill URLs from Grounding Chunks if missing
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    if (data.news && Array.isArray(data.news)) {
        data.news = data.news.map((item, index) => {
            let url = item.url;
            if (!url || url.trim() === '') {
                 // Try to map by index, though imperfect, is a reasonable fallback
                 const chunk = chunks[index];
                 url = chunk?.web?.uri || '';
            }
            return { ...item, url };
        });
    }

    res.json({
        ...data,
        tokenUsage: response.usageMetadata?.totalTokenCount || 0
    });
  } catch (error) {
    console.error("News Error Full Details:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    if (error.message === 'NO_API_KEY') {
        res.status(401).json({ error: "Gemini API Key missing. Please configure it in Settings." });
    } else {
        res.status(500).json({ error: "Failed to fetch news. Please try again." });
    }
  }
});

module.exports = router;