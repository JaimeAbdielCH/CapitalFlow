import os
import json
import time
from google.cloud import aiplatform

# --- NUEVA IMPORTACIÓN PARA GEMINI ---
# Esta sintaxis específica proviene de conocimiento externo a las fuentes.
from vertexai.generative_models import GenerativeModel, Tool, grounding

# --- CONFIGURACIÓN ---
PROJECT_ID = "tu-proyecto-gcp-id"
LOCATION = "us-central1" 
OUTPUT_FILE = "/freqtrade/user_data/ai_sentiment.json"
PAIRS_TO_ANALYZE = ["BTC/USDT", "ETH/USDT", "SOL/USDT", "BNB/USDT"] 

def inicializar_vertex():
    """Inicializa la conexión con Vertex AI."""
    # Uso del SDK de Vertex AI para Python, según las fuentes
    aiplatform.init(project=PROJECT_ID, location=LOCATION)

def obtener_noticias(pair):
    """
    Obtiene noticias y análisis reales utilizando Gemini fundamentado en la Búsqueda de Google.
    Devuelve un arreglo de noticias/análisis (máx. 350 tokens cada uno) conectados al par.
    """
    try:
        # Se instancia un modelo Gemini moderno con capacidad de razonamiento (ej. gemini-3-flash)
        model = GenerativeModel("gemini-3-flash") 
        
        # Configuramos la Fundamentación (Grounding) con la Búsqueda de Google
        # para acceder a noticias financieras recientes y externas a los datos de entrenamiento.
        google_search_tool = Tool.from_google_search_retrieval(grounding.GoogleSearchRetrieval())
        
        prompt = f"""
        Busca las noticias y análisis financieros más recientes y relevantes en la web sobre el par de criptomonedas {pair}.
        Extrae un máximo de 3 artículos o análisis.
        
        Reglas estrictas:
        1. Cada noticia o análisis NO debe superar los 350 tokens (aproximadamente 250 palabras).
        2. Devuelve tu respuesta ÚNICAMENTE como un arreglo (array) en formato JSON válido.
        3. Cada elemento del arreglo debe ser un objeto donde la clave sea exactamente el texto "{pair}" y el valor sea el resumen de la noticia o análisis.
        
        Ejemplo de formato esperado:
        [
            {{"{pair}": "Resumen de la noticia 1..."}},
            {{"{pair}": "Análisis de mercado 2..."}}
        ]
        """
        
        # Generamos el contenido habilitando la herramienta de Búsqueda de Google
        response = model.generate_content(
            prompt,
            tools=[google_search_tool],
            generation_config={
                "temperature": 0.2, # Temperatura baja para mantener la estructura JSON
            }
        )
        
        # Limpiamos el texto por si el modelo incluye bloques de código markdown (ej. ```json ... ```)
        texto_respuesta = response.text.replace('```json', '').replace('```', '').strip()
        
        # Parseamos el JSON a un array de Python
        noticias_array = json.loads(texto_respuesta)
        return noticias_array
        
    except json.JSONDecodeError:
        print(f"Error de formato al decodificar las noticias para {pair}. Respuesta cruda: {response.text}")
        return []
    except Exception as e:
        print(f"Error al obtener noticias para {pair} usando Vertex AI: {e}")
        return []

def analizar_sentimiento_vertex(texto, pair):
    """
    Utiliza el modelo Gemini de Vertex AI para calificar el sentimiento.
    """
    try:
        # Instanciamos un modelo Gemini moderno (ej. Gemini 3 Flash), 
        # que es la recomendación actual de Vertex AI.
        model = GenerativeModel("gemini-3-flash")
        
        prompt = f"""
        Analiza el sentimiento de las siguientes noticias financieras sobre la criptomoneda {pair}.
        Tu tarea es asignar una puntuación numérica estricta:
        1: Sentimiento general positivo o alcista.
        0: Sentimiento general neutral o mixto.
        -1: Sentimiento general negativo, bajista o de pánico.
        
        Noticias: "{texto}"
        
        Responde ÚNICAMENTE con el número (1, 0 o -1). No incluyas texto adicional.
        """
        
        # Llamada adaptada a la sintaxis del SDK de Gemini (conocimiento externo)
        response = model.generate_content(
            prompt,
            generation_config={
                "temperature": 0.1, 
                "max_output_tokens": 7,
            }
        )
        
        # Procesar la respuesta
        score = int(response.text.strip())
        if score not in [1, 0, -1]:
            return 0 
            
        return score
        
    except Exception as e:
        print(f"Error analizando {pair} con Vertex AI: {e}")
        return 0 

def ciclo_principal():
    inicializar_vertex()
    
    while True:
        print("Iniciando análisis de sentimiento con Vertex AI...")
        resultados = {}
        
        for pair in PAIRS_TO_ANALYZE:
            noticias = obtener_noticias(pair)
            if noticias:
                score = analizar_sentimiento_vertex(noticias, pair)
                resultados[pair] = score
                print(f"[{pair}] Score: {score}")
            else:
                resultados[pair] = 0
                
            # Pequeña pausa para gestionar cuotas de la API
            time.sleep(2) 
            
        temp_file = OUTPUT_FILE + ".tmp"
        with open(temp_file, 'w') as f:
            json.dump(resultados, f)
        os.replace(temp_file, OUTPUT_FILE)
        
        print("Análisis completado. Esperando 1 hora...")
        time.sleep(3600) 

if __name__ == "__main__":
    ciclo_principal()