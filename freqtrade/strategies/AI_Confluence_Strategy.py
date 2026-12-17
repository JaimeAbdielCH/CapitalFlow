# pragma pylint: disable=missing-docstring, invalid-name, pointless-string-statement
import numpy as np
import pandas as pd
from pandas import DataFrame
from datetime import datetime
import json
import os
import torch
import torch.nn as nn
import talib.abstract as ta
from freqtrade.strategy import IStrategy, IntParameter, DecimalParameter

class CryptoPredictor(nn.Module):
    def __init__(self, input_size):
        super(CryptoPredictor, self).__init__()
        self.layer1 = nn.Linear(input_size, 64)
        self.relu = nn.ReLU()
        self.layer2 = nn.Linear(64, 32)
        self.output = nn.Linear(32, 1)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x):
        x = self.relu(self.layer1(x))
        x = self.relu(self.layer2(x))
        x = self.sigmoid(self.output(x))
        return x

class AI_Confluence_Strategy(IStrategy):
    """
    Estrategia de Confluencia con Soporte para IA y Volatilidad (ATR)
    Diseñada para temporalidades de 1H.
    """
    
    # ROI: Desactivado porque usaremos Trailing Stop dinámico
    minimal_roi = {
        "0": 100
    }

    # Stoploss inicial de seguridad estático (será sobrescrito por custom_stoploss)
    stoploss = -0.99

    # Activar Trailing Stop nativo de Freqtrade para asegurar ganancias
    trailing_stop = True
    trailing_stop_positive = 0.02  # Activa el trailing stop al 2% de ganancia
    trailing_stop_positive_offset = 0.04  # Comienza a seguir el precio cuando llegue al 4%
    trailing_only_offset_is_reached = True

    # Temporalidad principal de la estrategia
    timeframe = '1h'

    # Parámetros para optimización (Hyperopt)
    rsi_entry = IntParameter(20, 40, default=30, space="buy")
    atr_multiplier = DecimalParameter(1.0, 3.0, default=1.5, space="sell")

    # RUTA AL ARCHIVO JSON GENERADO POR VERTEX AI
    sentiment_file = '/freqtrade/user_data/ai_sentiment.json'
    
    cached_sentiment = {}
    last_cache_update = None

    def __init__(self, config: dict) -> None:
        """
        Inicializador de la estrategia. 
        Cargamos el modelo PyTorch AQUÍ para no colapsar la RAM recargándolo en cada vela.
        """
        super().__init__(config)
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        
        # Instanciar modelo
        self.model = CryptoPredictor(input_size=3).to(self.device)
        
        # Cargar pesos pre-entrenados
        model_path = os.path.join(config['user_data_dir'], 'crypto_model_weights.pth')
        if os.path.exists(model_path):
            self.model.load_state_dict(torch.load(model_path, map_location=self.device))
            self.model.eval() # Poner en modo predicción (desactiva Dropout/BatchNorm)
            self.pytorch_ready = True
        else:
            self.pytorch_ready = False
            print("ADVERTENCIA: Modelo PyTorch no encontrado.")

    def _load_sentiment_data(self):
        """Lee el JSON de forma eficiente solo si cambió."""
        if not os.path.exists(self.sentiment_file):
            return

        file_mtime = os.path.getmtime(self.sentiment_file)
        
        if self.last_cache_update is None or file_mtime > self.last_cache_update:
            try:
                with open(self.sentiment_file, 'r') as f:
                    self.cached_sentiment = json.load(f)
                self.last_cache_update = file_mtime
            except Exception:
                pass 

    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        # Capa 1 y 2: Indicadores Técnicos
        dataframe['ema_50'] = ta.EMA(dataframe, timeperiod=50)
        dataframe['ema_200'] = ta.EMA(dataframe, timeperiod=200)
        dataframe['rsi'] = ta.RSI(dataframe, timeperiod=14)
        dataframe['atr'] = ta.ATR(dataframe, timeperiod=14)

        # Preparar datos para PyTorch (Deben coincidir con los features del entrenamiento)
        # Ejemplo: Distancia del precio a la EMA 50, RSI normalizado
        dataframe['dist_ema'] = (dataframe['close'] - dataframe['ema_50']) / dataframe['ema_50']
        dataframe['rsi_norm'] = dataframe['rsi'] / 100.0
        dataframe['volatilidad'] = dataframe['atr'] / dataframe['close']

        # Capa 4: Inferencia PyTorch
        dataframe['pytorch_weight'] = 0.5 # Neutral por defecto

        if self.pytorch_ready:
            # Extraer las columnas como matriz numpy para la inferencia rápida
            # Se limpia de NaNs para evitar que PyTorch explote
            features = dataframe[['dist_ema', 'rsi_norm', 'volatilidad']].fillna(0).values
            
            # Convertir a Tensores
            tensor_features = torch.tensor(features, dtype=torch.float32).to(self.device)
            
            # Predecir sin calcular gradientes (ultra rápido)
            with torch.no_grad():
                predicciones = self.model(tensor_features).cpu().numpy()
            
            # Asignar la probabilidad (0.0 a 1.0) de vuelta al DataFrame
            dataframe['pytorch_weight'] = predicciones.flatten()

        return dataframe

    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        """
        Ejecución final basada en el ensamblaje (Confluence)
        """
        dataframe.loc[
            (
                # Análisis Técnico: Tendencia + Sobrevendido
                (dataframe['close'] > dataframe['ema_200']) &
                (dataframe['rsi'] < self.rsi_entry.value) &
                
                # Sentimiento IA (Si tuvieras Vertex conectado)
                # (dataframe['vertex_sentiment'] >= 0) & 
                
                # PESO DE PYTORCH: Requiere más de 65% de probabilidad alcista del modelo
                (dataframe['pytorch_weight'] > 0.65) &
                
                (dataframe['volume'] > 0)
            ),
            'enter_long'] = 1

        return dataframe
    
    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        dataframe.loc[(), 'exit_long'] = 0
        return dataframe

    def custom_stoploss(self, pair: str, trade: 'Trade', current_time: datetime,
                        current_rate: float, current_profit: float, **kwargs) -> float:
        """
        Fase 3: Stop Loss Dinámico basado en Volatilidad (ATR).
        Calcula la distancia de seguridad usando la fórmula: 1.5 * ATR.
        """
        dataframe, _ = self.dp.get_analyzed_dataframe(pair, self.timeframe)
        last_candle = dataframe.iloc[-1].squeeze()

        # Si el ATR no se ha calculado (falta de datos), usar un SL de emergencia del 10%
        if pd.isna(last_candle['atr']):
            return -0.10

        # Multiplicador de volatilidad (por defecto 1.5x)
        atr_value = last_candle['atr']
        
        # Calcular cuánto representa el ATR en porcentaje respecto al precio de entrada
        # (Freqtrade requiere que el stop loss sea un porcentaje negativo, ej: -0.05 para 5%)
        stoploss_percent = (atr_value * self.atr_multiplier.value) / trade.open_rate

        # Retornar el valor negativo
        return -stoploss_percent