import numpy as np
import pandas as pd
from pandas import DataFrame
from freqtrade.strategy import IStrategy
import talib.abstract as talib
import freqtrade.vendor.qtpylib.indicators as qtpylib

class SMCDraftStrategy(IStrategy):
    """
    SMC Strategy: Liquidity Sweep -> BOS -> FVG Entry
    """
    INTERFACE_VERSION = 3
    
    # Strategy parameters
    minimal_roi = {
        "0": 0.05,  # 5% Take Profit
    }
    stoploss = -0.03  # 3% Stop Loss
    timeframe = '1h'

    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        # 1. Identify Swing Highs and Lows (Window of 5 candles)
        dataframe['swing_low'] = dataframe['low'].rolling(window=11, center=True).min()
        dataframe['swing_high'] = dataframe['high'].rolling(window=11, center=True).max()

        # 2. Liquidity Sweep Detection
        # Low is lower than previous swing low, but Close is higher (Stop hunt)
        dataframe['liquidity_sweep'] = (
            (dataframe['low'] < dataframe['swing_low'].shift(1)) & 
            (dataframe['close'] > dataframe['swing_low'].shift(1))
        ).astype(int)

        # 3. Break of Structure (BOS)
        # Price closes above the previous swing high
        dataframe['bos'] = (
            (dataframe['close'] > dataframe['swing_high'].shift(1))
        ).astype(int)

        # 4. Fair Value Gap (FVG)
        # Bullish FVG: Candle 1 High < Candle 3 Low
        dataframe['fvg_detected'] = (
            (dataframe['high'].shift(2) < dataframe['low'])
        ).astype(int)
        
        # Store FVG bottom (High of candle 1) as entry zone
        dataframe['fvg_low'] = dataframe['high'].shift(2)
        dataframe['fvg_high'] = dataframe['low']

        return dataframe

    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        """
        Entry Logic:
        - Liquidity sweep occurred within the last 15 candles
        - BOS occurred after the sweep
        - Current price is within a recent FVG zone
        """
        dataframe.loc[
            (
                # Look back for Liquidity Sweep
                (dataframe['liquidity_sweep'].rolling(window=15).max() > 0) &
                # Look back for BOS
                (dataframe['bos'].rolling(window=10).max() > 0) &
                # Price is currently retracing into an FVG
                (dataframe['fvg_detected'].shift(1) > 0) &
                (dataframe['close'] <= dataframe['fvg_high'].shift(1)) &
                (dataframe['close'] >= dataframe['fvg_low'].shift(1)) &
                (dataframe['volume'] > 0)
            ),
            'enter_long'] = 1

        return dataframe

    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        """
        Exit logic is primarily handled by static Stop Loss and ROI.
        Optional: Exit if a Bearish BOS occurs.
        """
        dataframe.loc[
            (
                (dataframe['close'] < dataframe['swing_low'].shift(1))
            ),
            'exit_long'] = 1
        
        return dataframe