import sys
import time
import pandas as pd
from collections import deque
from binance import ThreadedWebsocketManager, Client


# ==========================================
# CONFIGURACIÓN
# ==========================================
API_KEY = '4aH2qxomP8JE9udJV870cUuhMF4Ji4rg2yppPEEkKkuBXOuIrV7jzJdKHLK4Os9c'       # Opcional para datos públicos, necesario para órdenes reales
API_SECRET = '4X9VKJVwUTyBo9omEwCLzUY4rg13OfkFlEtuKp97otILXeoqd0UlbKyD1ycMz2op' # Opcional para datos públicos, necesario para órdenes reales
SYMBOL = 'DOGEUSDT'
INTERVAL = Client.KLINE_INTERVAL_1MINUTE 

# Niveles clave extraídos del análisis técnico inicial
# Estrategia 1 (SHORT): Entrada en 0.0845 - 0.0855
# Estrategia 2 (LONG):  Entrada en 0.0828 - 0.0830
LONG_TRIGGER  = 0.0830   # Zona de soporte  -> dispara LONG
SHORT_TRIGGER = 0.0845   # Zona de resistencia -> dispara SHORT
RESET_MARGIN  = 0.0003   # Margen para rearmar la señal tras un trigger

# ==========================================
# ESTADO GLOBAL
# ==========================================
live_precio      = 0.0
signal_triggered = None      # None | 'LONG' | 'SHORT'
BAR_LENGTH       = 30
LINE_WIDTH       = 110

# ==========================================
# 1. HUD: Línea que se actualiza con cada tick
# ==========================================
def draw_hud():
    global live_precio, signal_triggered

    if live_precio == 0:
        return

    # ratio: 0.0 = extremo LONG (derecha) | 1.0 = extremo SHORT (izquierda)
    ratio = (live_precio - LONG_TRIGGER) / (SHORT_TRIGGER - LONG_TRIGGER)
    ratio = max(0.0, min(1.0, ratio))

    # El puntero se mueve de derecha (LONG) a izquierda (SHORT)
    pos = int((1 - ratio) * (BAR_LENGTH - 1))
    bar = "░" * pos + "●" + "░" * (BAR_LENGTH - pos - 1)

    if signal_triggered:
        estado = f"*** ORDEN {signal_triggered} ENVIADA ***"
    elif live_precio >= SHORT_TRIGGER:
        estado = ">>> EN ZONA SHORT <<<"
    elif live_precio <= LONG_TRIGGER:
        estado = ">>> EN ZONA LONG  <<<"
    else:
        dist_short = SHORT_TRIGGER - live_precio
        dist_long  = live_precio - LONG_TRIGGER
        if dist_short < dist_long:
            estado = f"acercandose a SHORT ({dist_short:.5f})"
        else:
            estado = f"acercandose a LONG  ({dist_long:.5f})"

    line = f"\r{SYMBOL} || {live_precio:.5f} || SHORT [{bar}] LONG || {estado}"
    sys.stdout.write(line.ljust(LINE_WIDTH)[:LINE_WIDTH])
    sys.stdout.flush()

# ==========================================
# 2. EJECUCIÓN DE LAS ESTRATEGIAS ORIGINALES
# ==========================================
def ejecutar_short():
    sys.stdout.write("\r" + " " * LINE_WIDTH + "\r")
    sys.stdout.flush()
    print("=" * 75)
    print("🔴 [SHORT] Estrategia 1 - Rechazo en Resistencia Dinámica")
    print(f"   Precio entrada : {live_precio:.5f}")
    print(f"   Stop Loss      : 0.08650")
    print(f"   TP1 (parcial)  : 0.08300  -> mover SL a Breakeven")
    print(f"   TP2 (final)    : 0.08150  -> barrido de liquidez")
    print(f"   R:R            : 1:2")
    print("=" * 75)

def ejecutar_long():
    sys.stdout.write("\r" + " " * LINE_WIDTH + "\r")
    sys.stdout.flush()
    print("=" * 75)
    print("🟢 [LONG] Estrategia 2 - Rebote en Soporte / Order Block")
    print(f"   Precio entrada : {live_precio:.5f}")
    print(f"   Stop Loss      : 0.08150")
    print(f"   TP1 (parcial)  : 0.08420  -> mover SL a Breakeven")
    print(f"   TP2 (final)    : 0.08550  -> techo del rango")
    print(f"   R:R            : 1:2")
    print("=" * 75)

# ==========================================
# 3. LÓGICA DE TRIGGERS (Cuándo disparar)
# ==========================================
def check_trigger():
    global signal_triggered, live_precio

    if signal_triggered is None:
        if live_precio >= SHORT_TRIGGER:
            signal_triggered = 'SHORT'
            ejecutar_short()
        elif live_precio <= LONG_TRIGGER:
            signal_triggered = 'LONG'
            ejecutar_long()
    else:
        # Rearmar la señal cuando el precio regrese a zona neutral
        if signal_triggered == 'SHORT' and live_precio < SHORT_TRIGGER - RESET_MARGIN:
            signal_triggered = None
        elif signal_triggered == 'LONG' and live_precio > LONG_TRIGGER + RESET_MARGIN:
            signal_triggered = None

# ==========================================
# 4. CALLBACK DEL WEBSOCKET (Se ejecuta con cada tick)
# ==========================================
def manejar_mensaje(msg):
    global live_precio

    if msg['e'] == 'error':
        return

    kline = msg['k']
    live_precio = float(kline['c'])

    # Dibujar el HUD en tiempo real
    draw_hud()

    # Verificar si debemos disparar una orden
    check_trigger()

# ==========================================
# 5. INICIO DEL BOT
# ==========================================
def iniciar_bot():
    print(f"Monitor en vivo para {SYMBOL}")
    print(f"SHORT cuando precio >= {SHORT_TRIGGER}  |  LONG cuando precio <= {LONG_TRIGGER}")
    print("-" * 75)

    twm = ThreadedWebsocketManager()
    twm.start()
    twm.start_kline_socket(callback=manejar_mensaje, symbol=SYMBOL, interval=INTERVAL)

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        sys.stdout.write("\r" + " " * LINE_WIDTH + "\r")
        print("Bot detenido correctamente.")
        twm.stop()

if __name__ == "__main__":
    iniciar_bot()