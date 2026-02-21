# --- Do not remove these libs ---
from freqtrade.strategy import IStrategy, CategoricalParameter, DecimalParameter, IntParameter
from pandas import DataFrame
import talib.abstract as ta
import freqtrade.vendor.qtpylib.indicators as qtpylib
import pandas as pd
from functools import reduce

# --------------------------------
# --- Strategy Description ---
#
# Name: SMC2.0(SmartMoney)_v1
# Author: AI Drafting Assistant
#
# This strategy is based on Smart Money Concepts (SMC) and aims to trade reversals.
#
# The logic follows these steps:
# 1.  Liquidity Sweep: Identify when the price sweeps below a recent swing low,
#     taking out liquidity.
# 2.  Break of Structure (BOS): After the sweep, confirm a change in market
#     character by identifying a Break of Structure on a higher timeframe (1h).
# 3.  Fair Value Gap (FVG): Look for a price imbalance (FVG) that forms after
#     the BOS.
# 4.  Entry: Place a limit order to enter a long position at the 50% mitigation
#     level of the detected FVG.
# 5.  Stop Loss: Place the stop loss below the swing low that was formed before
#     the entry signal.
# 6.  Take Profit: Target a 1:3 Risk-to-Reward ratio based on the entry and
#     stop loss levels.
#
# --------------------------------


class SMC2_0_SmartMonev1(IStrategy):

    # --- Strategy Configuration ---
    INTERFACE_VERSION = 3
    # Optimal timeframe for the strategy
    timeframe = '5m'
    # Can this strategy go short?
    can_short: bool = False
    # Minimal ROI table:
    # This is a fallback in case the custom exit logic fails.
    minimal_roi = {
        "0": 100
    }
    # Stoploss:
    # The strategy uses a dynamic stop loss placed below the swing low.
    # This value is a fallback (e.g., in case of an exchange error).
    stoploss = -0.10
    # Trailing stop:
    # Disabled, as we use a fixed R:R take-profit.
    trailing_stop = False
    # startup_candle_count:
    # How many candles the strategy needs to start producing valid signals.
    # We need a longer period for the 1h timeframe data and swing points.
    startup_candle_count: int = 200

    # --- Hyperoptable Parameters ---
    # These are just examples. You can expand them for optimization.
    lookback_candles = IntParameter(5, 20, default=10, space="buy")
    rr_ratio = DecimalParameter(2.0, 5.0, default=3.0, decimals=1, space="sell")

    # --- Strategy Logic ---

    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        """
        Adds several indicators to the dataframe.
        """
        # --- Helper Functions for SMC ---

        def get_swing_points(df: DataFrame, window: int):
            """Identifies swing highs and lows"""
            df['is_swing_high'] = (df['high'] > df['high'].shift(window)) & (df['high'] > df['high'].shift(-window))
            df['is_swing_low'] = (df['low'] < df['low'].shift(window)) & (df['low'] < df['low'].shift(-window))
            return df

        def get_fvg(df: DataFrame):
            """Identifies Fair Value Gaps (FVG)"""
            df['fvg_high'] = df['high'].shift(1)
            df['fvg_low'] = df['low'].shift(1)
            # Bullish FVG: Low of candle 1 is higher than High of candle 3
            df['is_fvg_bull'] = df['low'].shift(2) > df['high']
            # We care about the FVG created on the middle candle (shift(1))
            df.loc[df['is_fvg_bull'], 'fvg_mitigation'] = (df['fvg_high'] + df['fvg_low']) / 2
            df.loc[df['is_fvg_bull'], 'fvg_top'] = df['high'].shift(2)
            df.loc[df['is_fvg_bull'], 'fvg_bottom'] = df['low']
            return df

        # --- Base Timeframe Indicators ---
        dataframe = get_swing_points(dataframe, self.lookback_candles.value)

        # Store the low of the most recent swing low for stop loss placement
        dataframe['swing_low_price'] = dataframe.loc[dataframe['is_swing_low'], 'low'].ffill()

        # Detect a sweep of the previous swing low
        dataframe['liquidity_sweep'] = (dataframe['low'] < dataframe['swing_low_price'].shift(1))

        # --- Higher Timeframe (HTF) Indicators for Break of Structure ---
        htf_timeframe = '1h'
        htf_dataframe = self.dp.resample_dataframe(dataframe, htf_timeframe)
        window_val = int(self.lookback_candles.value)
        
        htf_dataframe = get_swing_points(htf_dataframe, 3) # Shorter window for HTF swings

        # Store the high of the most recent HTF swing high
        htf_dataframe['htf_swing_high_price'] = htf_dataframe.loc[htf_dataframe['is_swing_high'], 'high'].ffill()

        # Detect a Break of Structure (BOS) on the HTF
        htf_dataframe['htf_bos'] = (htf_dataframe['close'] > htf_dataframe['htf_swing_high_price'].shift(1))

        # --- Merge HTF Indicators back to Base Timeframe ---
        # We use ffill to carry the last known HTF signal forward
        dataframe = self.dp.merge_informative_pair(dataframe, htf_dataframe, self.timeframe, htf_timeframe, ffill=True)

        # --- Identify FVG after BOS ---
        # We need to run FVG detection after merging HTF data
        dataframe = get_fvg(dataframe)

        # An FVG is only valid if it occurs after a BOS event
        dataframe['valid_fvg'] = (dataframe['is_fvg_bull']) & (dataframe['htf_bos_1h'])

        # Get the mitigation price of the last valid FVG
        dataframe['entry_price'] = dataframe.loc[dataframe['valid_fvg'], 'fvg_mitigation'].ffill()

        return dataframe

    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        """
        Based on TA indicators, populates the entry signal for the given dataframe
        """
        conditions = []
        # --- Entry Conditions ---
        # 1. A liquidity sweep must have happened recently.
        conditions.append(dataframe['liquidity_sweep'])
        # 2. A valid FVG (after a BOS) must be present.
        conditions.append(dataframe['valid_fvg'])
        # 3. The current price must be close to the FVG mitigation level for the limit order.
        conditions.append(dataframe['low'] <= dataframe['entry_price'])

        # If all conditions are met, set the enter_long signal
        if conditions:
            dataframe.loc[
                reduce(lambda x, y: x & y, conditions),
                'enter_long'] = 1

        # --- Limit Order Price ---
        # Set the price for the limit order to the 50% FVG mitigation level.
        dataframe.loc[dataframe['enter_long'] == 1, 'order_buy_price'] = dataframe['entry_price']

        return dataframe

    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        """
        Based on TA indicators, populates the exit signal for the given dataframe
        """
        # We use a custom exit (1:3 RR), so this is not needed.
        # Set exit_long to 0 to prevent premature exits.
        dataframe.loc[:, 'exit_long'] = 0
        return dataframe

    def custom_exit(self, pair: str, trade: 'Trade', current_time: 'datetime', current_rate: float,
                    current_profit: float, **kwargs):
        """
        Custom exit logic for Risk-to-Reward based take profit.
        """
        dataframe, _ = self.dp.get_analyzed_dataframe(pair, self.timeframe)
        last_candle = dataframe.iloc[-1].squeeze()

        # Calculate the risk (distance from entry to stop loss)
        entry_price = trade.open_rate
        stop_loss_price = trade.stop_loss

        if stop_loss_price >= entry_price:
            return None # Should not happen in a long trade

        risk_amount = entry_price - stop_loss_price
        
        # Calculate take profit price based on R:R ratio
        take_profit_price = entry_price + (risk_amount * self.rr_ratio.value)

        # Check if the current high has crossed the take profit price
        if current_rate >= take_profit_price:
            return f'take_profit_rr ({self.rr_ratio.value}:1)'

        return None

    def custom_stoploss(self, pair: str, trade: 'Trade', current_time: 'datetime',
                        current_rate: float, current_profit: float, **kwargs) -> float:
        """
        Custom stop loss logic, placing SL below the entry swing low.
        """
        dataframe, _ = self.dp.get_analyzed_dataframe(pair, self.timeframe)
        
        # Get the swing low price at the time the trade was opened
        trade_open_date = pd.to_datetime(trade.open_date_utc, utc=True)
        
        # Find the candle corresponding to the trade's open date
        trade_candle = dataframe.loc[dataframe['date'] == trade_open_date]

        if not trade_candle.empty:
            swing_low_price = trade_candle.iloc[0]['swing_low_price']
            # Return the identified swing low as the stop loss price.
            # Adding a small buffer can sometimes be useful.
            return swing_low_price * 0.995
        
        # Fallback in case the swing low cannot be determined.
        return self.stoploss

    # --- Pricing Configuration ---
    # Use the limit order price defined in populate_entry_trend
    order_types = {
        'entry': 'limit',
        'exit': 'market',
        'stoploss': 'market',
        'stoploss_on_exchange': False
    }

    use_exit_signal = True
    exit_profit_only = False
    ignore_roi_if_entry_signal = False

    # Tell freqtrade to use the custom price set in the dataframe
    def custom_entry_price(self, pair: str, current_time: 'datetime', proposed_rate: float,
                           entry_tag: 'Optional[str]', **kwargs) -> float:
        dataframe, _ = self.dp.get_analyzed_dataframe(pair, self.timeframe)
        last_candle = dataframe.iloc[-1].squeeze()
        # Use the 'order_buy_price' column calculated in populate_entry_trend
        if 'order_buy_price' in last_candle and last_candle['order_buy_price'] > 0:
            return last_candle['order_buy_price']
        return proposed_rate