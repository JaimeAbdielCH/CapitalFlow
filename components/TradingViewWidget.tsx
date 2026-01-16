import React, { useEffect, useRef } from 'react';

interface TradingViewWidgetProps {
  symbol: string;
  theme?: 'Light' | 'Dark';
  interval?: string;
}

declare global {
  interface Window {
    TradingView: any;
  }
}

const TradingViewWidget: React.FC<TradingViewWidgetProps> = ({ symbol, theme = 'Dark', interval = 'D' }) => {
  const containerId = useRef(`tv-widget-${Math.random().toString(36).substring(7)}`);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // If the widget script is already loaded, we can init directly, 
    // otherwise we wait for the script to load.
    
    // We will clean up the previous widget if it exists by emptying the container
    if (containerRef.current) {
        containerRef.current.innerHTML = '';
        const div = document.createElement('div');
        div.id = containerId.current;
        div.style.width = '100%';
        div.style.height = '100%';
        containerRef.current.appendChild(div);
    }

    const initWidget = () => {
       if (window.TradingView && document.getElementById(containerId.current)) {
        new window.TradingView.widget({
          autosize: true,
          symbol: symbol,
          interval: interval,
          timezone: 'Etc/UTC',
          theme: theme,
          style: '1',
          locale: 'en',
          toolbar_bg: '#f1f3f6',
          enable_publishing: false,
          hide_side_toolbar: true,
          hide_top_toolbar: true,
          allow_symbol_change: false,
          container_id: containerId.current,
          studies: [], 
        });
      }
    };

    if (!window.TradingView) {
        const script = document.createElement('script');
        script.src = 'https://s3.tradingview.com/tv.js';
        script.async = true;
        script.onload = initWidget;
        document.head.appendChild(script);
    } else {
        initWidget();
    }

  }, [symbol, theme, interval]);

  return (
    <div className="w-full h-full relative" ref={containerRef}>
      {/* The container div is re-created in useEffect to ensure clean remounts */}
    </div>
  );
};

export default TradingViewWidget;