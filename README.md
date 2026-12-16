# Capital Flow

Capital Flow es una aplicación web para diseñar visualmente borradores de estrategias de trading y generar código Python orientado a Freqtrade. Incluye herramientas de análisis de mercado y visualización; varias partes siguen siendo prototipos y no deben considerarse un sistema de trading en producción.

> **Aviso de riesgo:** el trading de criptoactivos implica un riesgo elevado. Capital Flow no ofrece asesoría financiera. Revisa y prueba cualquier código generado en un entorno seguro antes de usarlo con fondos reales.

## Capturas

### Constructor visual

Explora indicadores, condiciones y acciones para componer un borrador de estrategia.

![Constructor visual de estrategias](./public/screenshots/builder.png)

### Asistente de redacción con IA

Describe una tesis de mercado para solicitar un borrador de estructura de estrategia. La generación consume créditos y requiere una clave de Gemini válida en el servidor.

![Asistente de redacción con IA](./public/screenshots/ai-drafting.png)

### Gráficos de mercado

Consulta gráficos integrados de TradingView y cambia el activo o el intervalo disponible.

![Vista Market Stream con gráfico BTC/USDT](./public/screenshots/market-stream.png)

### Backtesting

La pantalla actual es un punto de conexión informativo; todavía no ejecuta backtests desde la interfaz.

![Pantalla actual de backtesting](./public/screenshots/backtesting.png)

## Funcionalidades

- **Constructor visual:** biblioteca de indicadores técnicos, lógica, acciones y plantillas.
- **Asistente de redacción con IA:** convierte una descripción en un borrador de estrategia mediante la API de Gemini.
- **Vista de código:** muestra el código Python generado para inspección.
- **Market Stream:** gráficos de TradingView con selección de mercado, activo e intervalo.
- **Market Intelligence:** vista para noticias y contexto de mercado generados con Gemini.
- **Bubble Map y Analytics:** vistas sujetas a acceso Pro; las métricas de analytics del backend son datos de demostración.
- **Cuenta y planes:** flujo de inicio de sesión de demostración, créditos y niveles Hobbyist/Trader/Quant.

## Requisitos

- Node.js 18 o posterior.
- npm.
- Una clave válida de Gemini (`API_KEY`) para las funciones de IA del servidor.
- Credenciales de PayPal (`PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET`) solo si se configura esa integración.

## Inicio rápido

Instala las dependencias desde el lockfile:

```bash
npm ci
```

Para desarrollar la interfaz, inicia el servidor Express en una terminal:

```bash
npm start
```

En otra terminal, inicia Vite:

```bash
npm run dev
```

Abre la URL que muestra Vite (normalmente `http://localhost:5173`). El proxy de desarrollo de `/api` apunta a `http://localhost:3000`.

Para compilar y servir la aplicación con Express:

```bash
npm run build
npm start
```

La aplicación compilada estará disponible en `http://localhost:3000`.

## Configuración del servidor

El servidor carga variables desde `.env` y, si existe, `.env.local` (este último tiene prioridad). Crea uno de esos archivos localmente; no incluyas secretos en el repositorio.

```dotenv
API_KEY=tu_clave_de_gemini
PORT=3000
NODE_ENV=development

# Opcional: habilita la configuración de PayPal.
PAYPAL_CLIENT_ID=tu_client_id
PAYPAL_CLIENT_SECRET=tu_client_secret
```

Sin una clave de Gemini válida, los endpoints de IA no estarán disponibles. No configures claves privadas en el código del navegador.

## Estado y limitaciones conocidas

- El inicio de sesión social funciona como **demo/mock**; no es una autenticación social real. La sesión de demostración puede persistirse en `localStorage`.
- Usuarios, suscripciones, créditos y límites del backend se guardan en memoria; no hay una base de datos de usuarios persistente.
- Las analíticas de Freqtrade devuelven métricas de demostración. La pantalla Backtesting invita a conectar una instancia local o cargar datos, pero esa conexión aún no está implementada desde la interfaz.
- Algunos datos de mercado usan valores simulados o de respaldo. El widget de TradingView puede mostrar datos indicativos y depende de la disponibilidad del proveedor.
- Los pagos y la activación de planes tienen flujos de demostración; configura y valida las credenciales de PayPal antes de considerar cualquier integración real.
- Las vistas marcadas como Pro y sus límites son parte del prototipo y no sustituyen autorización ni facturación seguras en el servidor.

## Estructura principal

```text
.
├── App.tsx                  # Estado general, navegación y composición de vistas
├── components/              # Constructor, dashboards y pantallas de la aplicación
├── services/                # Clientes frontend para autenticación, IA y mercado
├── routes.js                # Endpoints Express bajo /api
├── server.js                # Servidor Express y entrega de la aplicación compilada
├── freqtrade/               # Estrategias, configuración y recursos de Freqtrade
└── public/screenshots/      # Capturas incluidas en este README
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite para el desarrollo de frontend. |
| `npm run build` | Ejecuta el chequeo de TypeScript y genera `dist/`. |
| `npm start` | Inicia Express y sirve `dist/` junto a la API. |

