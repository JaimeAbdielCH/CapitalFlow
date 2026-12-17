const express = require('express');
const { GoogleGenAI, Type } = require('@google/genai');
const { Client, Environment, OrdersController } = require('@paypal/paypal-server-sdk');

const NEWS_CACHE_TTL = 24 * 60 * 60 * 1000; // 1 day
const HarmCategory = {
    HARM_CATEGORY_HARASSMENT: 'HARM_CATEGORY_HARASSMENT',
    HARM_CATEGORY_HATE_SPEECH: 'HARM_CATEGORY_HATE_SPEECH',
    HARM_CATEGORY_SEXUALLY_EXPLICIT: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
    HARM_CATEGORY_DANGEROUS_CONTENT: 'HARM_CATEGORY_DANGEROUS_CONTENT',
};

const HarmBlockThreshold = {
    BLOCK_NONE: 'BLOCK_NONE',
    BLOCK_LOW_AND_ABOVE: 'BLOCK_LOW_AND_ABOVE',
    BLOCK_MEDIUM_AND_ABOVE: 'BLOCK_MEDIUM_AND_ABOVE',
    BLOCK_ONLY_HIGH: 'BLOCK_ONLY_HIGH',
};

const router = express.Router();

// --- IN-MEMORY DATA STORE (MOCK DB) ---
const cache = new Map();
const userLedger = new Map(); // Store credits and usage
const GEMINI_MODEL = 'gemini-2.5-flash';

// Initialize Mock User Data
userLedger.set('user_1', {
    credits: 3, // Start with 3 free credits
    dailyBacktests: 0,
    subscription: 'HOBBYIST'
});

// ==========================================
// 2. CONFIGURATION & CONTEXT
// ==========================================

const FREQTRADE_CONTEXT = `
You are an AI Drafting Assistant for Freqtrade strategies.
Your goal is to generate syntactically correct Python code based on the user's visual blocks.

ANATOMY OF A STRATEGY:
1. Candle data in OHLCV format
2. Indicators
3. Entry Logic
    3.1 Signals
4. Exit Logic
    4.1 Signals
    4.2 Minimal ROI
    4.3 Callbacks ("Custom Functions")
5. Stop Loss
    5.1 Fixed/absolute
    5.2 Trailing
    5.3 Callbacks ("Custom Fucntions")
6. Pricing [Optional]
7. Position adjustment [Optional]

SECURITY RULES:
1. NO Malicious Imports: Do NOT import 'os', 'sys', 'subprocess', 'shutil', 'socket', or 'requests'.
2. NO Exec/Eval: Do NOT use exec() or eval().
3. Sandbox Mode: The code will be reviewed by a human.
4. Structure: Must inherit from IStrategy.

Technical Context:
- Use TA-Lib, pandas-ta and technical for indicators.
- Indicators go in populate_indicators(dataframe, metadata).
- Entry logic in populate_entry_trend(dataframe, metadata).
- Exit logic in populate_exit_trend(dataframe, metadata).
- DataFrame columns are accessed like dataframe[<column_name>].

Strategy startup period: Some indicators have an unstable startup period in which there isn't enough candle data to calculate any values (NaN), or the calculation is incorrect. This can lead to inconsistencies, since Freqtrade does not know how long this unstable period is and uses whatever indicator values are in the dataframe. To account for this, the strategy can be assigned the {startup_candle_count} attribute. Example: this example strategy, this should be set to 400 (startup_candle_count = 400), since the minimum needed history for ema100 calculation to make sure the value is correct is 400 candles. dataframe['ema100'] = ta.EMA(dataframe, timeperiod=100).
`;

// --- SECURITY: DENY LIST ---
const PYTHON_DENY_LIST = [
    'import os', 'import sys', 'import subprocess',
    'eval(', 'exec(', '__import__', 'open(',
    'shutil', 'pickle', 'requests.get', 'urllib'
];

// --- MIDDLEWARE: CREDIT CHECK ---
const checkCredits = (req, res, next) => {
    // In a real app, get ID from Auth Token. Here we mock 'user_1'
    const userId = 'user_1';
    const userData = userLedger.get(userId);

    if (userData.credits <= 0) {
        return res.status(402).json({
            error: "Insufficient Credits",
            message: "You have run out of AI Credits. Please top up or upgrade."
        });
    }

    // Deduct Credit
    userData.credits -= 1;
    userLedger.set(userId, userData);
    console.log(`[Billing] User ${userId} used 1 credit. Remaining: ${userData.credits}`);
    next();
};

const checkBacktestLimit = (req, res, next) => {
    const userId = 'user_1';
    const userData = userLedger.get(userId);

    // Quant/Trader have unlimited
    if (userData.subscription !== 'HOBBYIST') return next();

    if (userData.dailyBacktests >= 3) {
        return res.status(403).json({
            error: "Daily Limit Reached",
            message: "Hobbyist plan is limited to 3 simulations per day. Upgrade to Trader for unlimited access."
        });
    }

    userData.dailyBacktests += 1;
    userLedger.set(userId, userData);
    next();
};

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
}

// ==========================================
// 3. HELPER FUNCTIONS
// ==========================================

const getUserData = (req) => {
    const userIdHeader = req.headers['x-user-id'];
    const userIdBody = req.body && req.body.userId;
    const userId = userIdHeader || userIdBody || 'user_1';
    let userData = userLedger.get(userId);

    if (!userData) {
        userData = { credits: 999999, dailyBacktests: 0, subscription: 'QUANT' };
        userLedger.set(userId, userData);
    }
    return { userId, userData };
};

const getCache = (key) => {
    const item = cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) {
        cache.delete(key);
        return null;
    }
    return item.value;
};

const setCache = (key, value, ttl = NEWS_CACHE_TTL) => {
    const cacheValue = { value: value, expiry: Date.now() + ttl };
    cache.set(key, cacheValue);
};

// --- AI Helper ---
const getAI = (req) => {
    const apiKey = process.env.API_KEY;
    if (!apiKey || apiKey.trim() === '') {
        console.error("[AI Init] Failed: Missing Server API Key.");
        throw new Error('NO_API_KEY');
    }
    return new GoogleGenAI({ apiKey: apiKey.trim() });
};

// Security Sanitizer
const sanitizeCode = (code) => {
    const denyList = [
        'import os', 'from os',
        'import sys', 'from sys',
        'import subprocess', 'from subprocess',
        'exec(', 'eval(', '__import__',
        'shutil', 'socket'
    ];

    for (const term of denyList) {
        if (code.includes(term)) {
            throw new Error(`Security Violation: Illegal term '${term}' detected in generated code.`);
        }
    }
    return code;
};

// Semantic Layer: Validation
const validateTickerData = (ticker) => {
    if (!ticker) return false;
    const invalidValues = ['N/A', 'n/a', 'Unknown', 'unknown', '', null, undefined];
    const isInvalid = (val) => invalidValues.includes(val);
    if (isInvalid(ticker.symbol)) return false;
    if (isInvalid(ticker.price)) return false;
    if (isInvalid(ticker.change)) return false;
    return true;
};

// Semantic Layer: Normalization
const normalizeTickerData = (ticker) => {
    let change = String(ticker.change).trim();
    let price = String(ticker.price).trim();

    if (!change.includes('%') && !isNaN(parseFloat(change))) {
        change = `${change}%`;
    }

    if (!change.startsWith('+') && !change.startsWith('-') && change !== '0%') {
        if (ticker.direction === 'UP') change = `+${change}`;
        else if (ticker.direction === 'DOWN') change = `-${change}`;
    }

    if (!price.startsWith('$') && !price.startsWith('€') && !price.startsWith('£') && !isNaN(parseFloat(price))) {
        price = `$${price}`;
    }

    return {
        symbol: ticker.symbol,
        price: price,
        change: change,
        direction: change.startsWith('-') ? 'DOWN' : 'UP'
    };
};

// --- DETERMINISTIC CODE GENERATOR ---
const generateDeterministicStrategy = (blocks, strategyName) => {
    const safeName = strategyName.replace(/[^a-zA-Z0-9]/g, '');
    let indicators = [];
    let entryConditions = [];

    blocks.forEach(block => {
        if (block.type === 'INDICATOR') {
            if (block.name === 'RSI') indicators.push(`dataframe['rsi'] = ta.RSI(dataframe, timeperiod=${block.params.period || 14})`);
            if (block.name === 'SMA') indicators.push(`dataframe['sma'] = ta.SMA(dataframe, timeperiod=${block.params.period || 20})`);
        }
        if (block.type === 'CONDITION') {
            if (block.name === 'Is Less Than') entryConditions.push(`(dataframe['rsi'] < ${block.params.value})`);
            if (block.name === 'Is Greater Than') entryConditions.push(`(dataframe['rsi'] > ${block.params.value})`);
        }
    });

    if (entryConditions.length === 0) entryConditions.push("(dataframe['volume'] > 0)");

    return `
# Generated by Capital Flow Deterministic Engine v2.1
import talib.abstract as ta
from freqtrade.strategy import IStrategy
from pandas import DataFrame

class ${safeName}(IStrategy):
    INTERFACE_VERSION = 3
    timeframe = '5m'
    minimal_roi = { "0": 0.05 }
    stoploss = -0.10

    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        ${indicators.length > 0 ? indicators.join('\n        ') : "dataframe['rsi'] = ta.RSI(dataframe)"}
        return dataframe

    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        dataframe.loc[
            (
                ${entryConditions.join(' & \n                ')}
            ),
            'enter_long'] = 1
        return dataframe

    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        dataframe.loc[((dataframe['volume'] > 0)), 'exit_long'] = 1
        return dataframe
`;
};

// --- API ENDPOINTS ---

router.get('/market/bubbles', async (req, res) => {
    const cached = getCache('bubbles');
    if (cached) return res.json(cached);

    try {
        const response = await fetch('https://api.binance.com/api/v3/ticker/24hr');
        if (!response.ok) throw new Error(`Binance API returned ${response.status}`);
        const allTickers = await response.json();
        const usdtPairs = allTickers.filter(t => t.symbol.endsWith('USDT'));
        const topPairs = usdtPairs.sort((a, b) => parseFloat(b.quoteVolume) - parseFloat(a.quoteVolume)).slice(0, 60);

        const mappedData = {
            data: topPairs.map((t, index) => ({
                id: t.symbol,
                symbol: t.symbol.replace('USDT', '/USDT'),
                name: t.symbol.replace('USDT', ''),
                priceUsd: t.lastPrice,
                changePercent24Hr: t.priceChangePercent,
                marketCapUsd: t.quoteVolume,
                rank: index + 1
            }))
        };
        setCache('bubbles', mappedData, 30 * 1000);
        return res.json(mappedData);
    } catch (error) {
        res.status(500).json({ error: "Market data unavailable." });
    }
});

// AI STRATEGY GENERATION (COSTS 1 CREDIT)
router.post('/ai/generate-strategy', checkCredits, async (req, res) => {
    const { blocks, strategyName } = req.body;
    const safeCode = generateDeterministicStrategy(blocks, strategyName);
    const BLOCK_USED = blocks.map(b => b.name).join(', ');
    console.log("Block Used: ", BLOCK_USED);
    console.log("FREQTRADE CONTEXT: ", FREQTRADE_CONTEXT);
    // Use AI for explanation
    const prompt = `create a ${strategyName}.py for freqtrade from this json payload: ${blocks}
        Explain this strategy logic in markdown.
        Blocks used: ${BLOCK_USED}.
    `;

    const config = {
        thinkingConfig: {
            thinkingBudget: -1,
        },
        systemInstruction: [
            { text: FREQTRADE_CONTEXT }
        ]
    };
    const content = [
        {
            role: 'user',
            text: prompt
        }
    ]

    try {
        const ai = getAI(req);
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            config: config,
            contents: prompt,
        });

        // Return remaining credits in header or body
        res.json({
            code: safeCode,
            explanation: response.text,
            remainingCredits: userLedger.get('user_1').credits
        });
    } catch (error) {
        res.json({
            code: safeCode,
            explanation: "## Automated Analysis\nAI service unavailable. Strategy generated.",
            remainingCredits: userLedger.get('user_1').credits
        });
    }
});

router.post('/ai/market-news', async (req, res) => {
    
    
    const cacheKey = `news_default`;
    const cached = getCache(cacheKey);
    console.log(cached);
    if (cached)
    {
        return res.json({ ...cached, cached: true });
    }
    const customInstruction = req.body.customInstruction;
    // ... (Existing News Logic) ...
    // Simplified for brevity, assume returns news
    const ai = getAI();

    const prompt = `
            Use Google Search to find real-time data.
            Rules:
            1. If exact price or change % is not available, DO NOT include the ticker.
            2. Never use "N/A" or "Unknown" for price or change. 
            3. Ensure values are numeric strings (e.g., "$50,000", "+5.2%").
            4. Show information in USD, if information is in another currency, convert to USD.

            Based on the search results, generate a response in this strict JSON format:
            {
                "marketSummary": "A concise paragraph summarizing the global market sentiment based on the news.",
                "news": [
                    {
                        "title": "Headline",
                        "source": "Publisher Name",
                        "url": "Source URL (must be a valid link from the search result)",
                        "summary": "One sentence summary",
                        "sentiment": "Bullish, Bearish, or Neutral"
                    }
                ],
                "trending": [
                    { "symbol": "BTC", "price": "Current Price", "change": "Percent Change", "direction": "UP" }
                ],
                "losers": [
                    { "symbol": "ETH", "price": "Current Price", "change": "Percent Change", "direction": "DOWN" }
                ]
            }
            Do not include any markdown formatting, just return the raw JSON string.
        `;
    const aiConfig = {
            tools: [{ googleSearch: {} }],
            systemInstruction: [
                { text: customInstruction }
            ],
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    marketSummary: { type: Type.STRING },
                    news: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                title: { type: Type.STRING },
                                source: { type: Type.STRING },
                                url: { type: Type.STRING },
                                summary: { type: Type.STRING },
                                sentiment: { type: Type.STRING }
                            },
                            required: ["title", "summary"]
                        }
                    },
                    trending: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                symbol: { type: Type.STRING },
                                price: { type: Type.STRING },
                                change: { type: Type.STRING },
                                direction: { type: Type.STRING }
                            }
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
                                direction: { type: Type.STRING }
                            }
                        }
                    }
                },
                required: ["marketSummary", "news", "trending", "losers"]
            },
            safetySettings: [
                { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            ],
        };
    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        thinkingBudget: 1000,
        maxOutputTokens: 7000,
        contents: prompt,
        config: aiConfig
    });

    // Robust Parsing: Strip potential markdown wrapping if the model ignores MIME type
    console.log('********response Text: **************');
    console.log(response.text);
    console.log('********response Text: **************');
    const text = (response.text || '').replace(/```json\n?|\n?```/g, '').trim();
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        console.error("JSON Parse Error on Server:", e);
        throw new Error("Failed to parse AI response");
    }

    // --- Semantic Layer Application ---
    const cleanTrending = (data.trending || [])
        .filter(validateTickerData)
        .map(normalizeTickerData);
    

    const cleanLosers = (data.losers || [])
        .filter(validateTickerData)
        .map(normalizeTickerData);

    const responsePayload = {
        news: data.news,
        marketSummary: data.marketSummary,
        trending: cleanTrending,
        losers: cleanLosers,
        tokenUsage: response.usageMetadata?.totalTokenCount
    }

    setCache(cacheKey, responsePayload);

    res.json(responsePayload);

});

// USER SYNC ENDPOINT (Poll for credits)
router.get('/auth/user', (req, res) => {
    const data = userLedger.get('user_1');
    res.json({
        id: 'user_1',
        name: 'Demo Trader',
        subscriptionTier: data.subscription,
        credits: data.credits,
        dailyBacktestsUsed: data.dailyBacktests,
        maxDailyBacktests: data.subscription === 'HOBBYIST' ? 3 : 9999
    });
});

router.post('/auth/login', (req, res) => {
    // Reset Ledger for Demo Login
    userLedger.set('user_1', { credits: 3, dailyBacktests: 0, subscription: 'HOBBYIST' });
    const data = userLedger.get('user_1');
    res.json({
        id: 'user_1',
        name: 'Demo Trader',
        subscriptionTier: 'HOBBYIST',
        credits: data.credits,
        dailyBacktestsUsed: 0,
        maxDailyBacktests: 3
    });
});

// UPGRADE ENDPOINT
router.post('/auth/upgrade', (req, res) => {
    const { userId, plan, credits } = req.body;
    const data = userLedger.get(userId || 'user_1');

    if (plan) data.subscription = plan;
    if (credits) data.credits += credits;

    userLedger.set(userId || 'user_1', data);
    res.json({ success: true, ...data });
});

// ANALYTICS (GATED)
router.get('/freqtrade/analytics', checkBacktestLimit, (req, res) => res.json({
    metrics: { totalProfit: 4200, winRate: 68, profitFactor: 2.1, maxDrawdown: 12, totalTrades: 142 },
    equity: [{ date: '1/1', value: 10000 }, { date: '1/2', value: 10500 }],
    monthly: [],
    trades: []
}));

// ARCHITECT (COSTS 1 CREDIT)
router.post('/ai/market-strategy', checkCredits, async (req, res) => {
    const prompt = `
        ${FREQTRADE_CONTEXT}
        Act as a Trading Architect. Convert this user context into a strategy pipeline:
        "${req.body.context}"
        Output strictly JSON matching the block structure.
    `;
    console.log('Prompt: ', prompt)
    try {
        const ai = getAI(req);
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        const clean = response.text.replace(/```json\n?|```/g, '').trim();
        res.json(JSON.parse(clean));
    } catch (e) {
        res.status(500).json({ error: "Architect failed" });
    }
});

module.exports = router;