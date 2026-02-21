# --- Do not remove these libs ---
import numpy as np
import pandas as pd
from functools import reduce
from datetime import datetime
from typing import Optional

from pandas import DataFrame
from freqtrade.strategy import (IStrategy, DecimalParameter, IntParameter, informative)
import freqtrade.vendor.qtpylib.indicators as qtpylib

class SMC2_0_SmartMoney_v1(IStrategy):

    INTERFACE_VERSION = 3
    timeframe = '5m'
    can_short = False
    stoploss = -0.10
    startup_candle_count: int = 200

    # --- Hyperparameters ---
    lookback_candles = IntParameter(5, 20, default=10, space="buy")
    rr_ratio = DecimalParameter(2.0, 5.0, default=3.0, decimals=1, space="sell")

    # --- 1. THE INFORMATIVE 1H LOGIC ---
    # This decorator handles resampling and adds "_1h" to all columns automatically
    @informative('1h')
    def populate_indicators_1h(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        window = 3
        # In this function, columns are just 'high', 'low'
        dataframe['is_swing_high'] = (dataframe['high'] > dataframe['high'].shift(window)) & \
                                     (dataframe['high'] > dataframe['high'].shift(-window))
        
        # BOS Logic on 1h
        dataframe['swing_high_price'] = dataframe.loc[dataframe['is_swing_high'], 'high'].ffill()
        dataframe['bos'] = (dataframe['close'] > dataframe['swing_high_price'].shift(1))
        
        return dataframe

    # --- 2. MAIN 5M INDICATORS ---
    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        # Base Timeframe (5m) Swing Points
        window = int(self.lookback_candles.value)
        dataframe['is_swing_low'] = (dataframe['low'] < dataframe['low'].shift(window)) & \
                                     (dataframe['low'] < dataframe['low'].shift(-window))
        
        # Liquidity Sweep
        dataframe['swing_low_price'] = dataframe.loc[dataframe['is_swing_low'], 'low'].ffill()
        dataframe['liquidity_sweep'] = (dataframe['low'] < dataframe['swing_low_price'].shift(1))

        # FVG Logic
        dataframe['is_fvg_bull'] = dataframe['low'].shift(2) > dataframe['high']
        dataframe.loc[dataframe['is_fvg_bull'], 'fvg_mitigation'] = (dataframe['high'].shift(2) + dataframe['low']) / 2

        # MERGED DATA: The @informative decorator added 'bos_1h' to our main dataframe
        # We check for the FVG happening while the 1h BOS is active
        dataframe['valid_fvg'] = (dataframe['is_fvg_bull']) & (dataframe['bos_1h'] == True)
        dataframe['entry_price'] = dataframe.loc[dataframe['valid_fvg'], 'fvg_mitigation'].ffill()

        return dataframe

    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        dataframe.loc[
            (
                (dataframe['liquidity_sweep'] == True) &
                (dataframe['valid_fvg'] == True) &
                (dataframe['low'] <= dataframe['entry_price'])
            ),
            'enter_long'] = 1
        return dataframe

    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        dataframe.loc[:, 'exit_long'] = 0
        return dataframe

    # --- 3. CUSTOM EXIT & STOPLOSS ---
    def custom_exit(self, pair: str, trade: 'Trade', current_time: datetime, current_rate: float,
                    current_profit: float, **kwargs):
        risk = trade.open_rate - trade.stop_loss
        if risk > 0:
            tp_price = trade.open_rate + (risk * float(self.rr_ratio.value))
            if current_rate >= tp_price:
                return f"tp_rr_{self.rr_ratio.value}"
        return None

    def custom_stoploss(self, pair: str, trade: 'Trade', current_time: datetime,
                        current_rate: float, current_profit: float, **kwargs) -> float:
        dataframe, _ = self.dp.get_analyzed_dataframe(pair, self.timeframe)
        last_candle = dataframe.iloc[-1]
        sl_price = last_candle['swing_low_price']
        
        if pd.notna(sl_price) and sl_price > 0:
            # Buffer of 0.5%
            return (sl_price * 0.995 / current_rate) - 1
        return self.stoploss

    def custom_entry_price(self, pair: str, current_time: datetime, proposed_rate: float,
                           entry_tag: Optional[str], **kwargs) -> float:
        dataframe, _ = self.dp.get_analyzed_dataframe(pair, self.timeframe)
        last_candle = dataframe.iloc[-1]
        if pd.notna(last_candle['entry_price']) and last_candle['entry_price'] > 0:
            return last_candle['entry_price']
        return proposed_rate