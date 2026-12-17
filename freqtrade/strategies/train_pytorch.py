import os
import json
import torch
import torch.nn as nn
import torch.optim as optim
import pandas as pd
import numpy as np
import talib.abstract as ta

# --- CONFIGURACIÓN ---
# Ruta exacta al archivo JSON descargado por Freqtrade
JSON_FILE_PATH = "./user_data/data/binance/ETH_USDT-1h.json"
MODEL_PATH = './user_data/crypto_model_weights_eth.pth'

# 1. Definición de la Arquitectura de PyTorch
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

# 2. Función para cargar JSON puro y convertirlo a DataFrame
def cargar_json_a_dataframe(ruta_archivo):
    """
    Lee el archivo JSON nativo de Freqtrade.
    El formato típico es un array de arrays:
    [
      [timestamp, open, high, low, close, volume],
      ...
    ]
    """
    if not os.path.exists(ruta_archivo):
        raise FileNotFoundError(f"No se encontró el archivo: {ruta_archivo}")

    with open(ruta_archivo, 'r') as f:
        datos_crudos = json.load(f)

    # Convertir a Pandas DataFrame asignando las columnas correctas
    df = pd.DataFrame(datos_crudos, columns=['date', 'open', 'high', 'low', 'close', 'volume'])
    
    # Freqtrade guarda el timestamp en milisegundos
    df['date'] = pd.to_datetime(df['date'], unit='ms')
    
    return df

# 3. Función para preparar los datos de entrenamiento
def preparar_datos_entrenamiento():
    print(f"Cargando historial desde JSON: {JSON_FILE_PATH}...")
    
    dataframe = cargar_json_a_dataframe(JSON_FILE_PATH)
    print(f"Datos cargados: {len(dataframe)} velas. Calculando indicadores...")

    # A. Calcular Indicadores con TA-Lib (Nombres de columnas en minúscula)
    dataframe['ema_50'] = ta.EMA(dataframe, timeperiod=50)
    dataframe['ema_200'] = ta.EMA(dataframe, timeperiod=200)
    dataframe['rsi'] = ta.RSI(dataframe, timeperiod=14)
    dataframe['atr'] = ta.ATR(dataframe, timeperiod=14)

    # B. Crear Features (Entradas para la red neuronal)
    dataframe['dist_ema'] = (dataframe['close'] - dataframe['ema_50']) / dataframe['ema_50']
    dataframe['rsi_norm'] = dataframe['rsi'] / 100.0
    dataframe['volatilidad'] = dataframe['atr'] / dataframe['close']

    # C. Variable Objetivo (Predecir la vela futura)
    dataframe['future_close'] = dataframe['close'].shift(-1)
    dataframe['target'] = np.where(dataframe['future_close'] > dataframe['close'], 1.0, 0.0)

    # D. Limpieza: Eliminar nulos
    dataframe = dataframe.dropna()
    print(f"Datos limpios y listos: {len(dataframe)} muestras.")

    # E. Separar Features y Target
    X = dataframe[['dist_ema', 'rsi_norm', 'volatilidad']].values
    y = dataframe[['target']].values

    # Convertir a Tensores de PyTorch
    X_tensor = torch.tensor(X, dtype=torch.float32)
    y_tensor = torch.tensor(y, dtype=torch.float32)

    return X_tensor, y_tensor

# 4. Función Principal de Entrenamiento
def entrenar_modelo():
    try:
        X_train, y_train = preparar_datos_entrenamiento()
    except Exception as e:
        print(f"Error preparando datos: {e}")
        return

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Entrenando en: {device}")
    
    X_train = X_train.to(device)
    y_train = y_train.to(device)

    input_size = X_train.shape[1]
    model = CryptoPredictor(input_size=input_size).to(device)
    
    criterio = nn.BCELoss()
    optimizador = optim.Adam(model.parameters(), lr=0.001)

    epochs = 500
    batch_size = 64
    num_samples = len(X_train)

    print("Iniciando entrenamiento...")
    model.train()
    
    for epoch in range(epochs):
        indices = torch.randperm(num_samples)
        X_train = X_train[indices]
        y_train = y_train[indices]
        
        epoch_loss = 0
        
        for i in range(0, num_samples, batch_size):
            X_batch = X_train[i:i+batch_size]
            y_batch = y_train[i:i+batch_size]

            optimizador.zero_grad()
            predicciones = model(X_batch)
            
            loss = criterio(predicciones, y_batch)
            epoch_loss += loss.item()
            
            loss.backward()
            optimizador.step()

        if (epoch + 1) % 50 == 0:
            print(f'Epoch [{epoch+1}/{epochs}], Pérdida Promedio: {epoch_loss/(num_samples/batch_size):.4f}')

    # Guardar el modelo
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    torch.save(model.state_dict(), MODEL_PATH)
    print(f"Entrenamiento completado. Modelo guardado en: {MODEL_PATH}")

if __name__ == "__main__":
    entrenar_modelo()