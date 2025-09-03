import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '@/contexts/ThemeContext';
import { X, RefreshCw } from 'lucide-react-native';

interface GeckoTerminalChartProps {
  poolAddress?: string;
  coinId?: string;
  coinMarketCapId?: string;
  height?: number;
  onClose?: () => void;
}

export function GeckoTerminalChart({ 
  poolAddress = 'EQA5rtnJriNtvKo4WyqJ4xN9r9P1zFivF0iVEYyYRScntdyk', 
  coinId,
  coinMarketCapId,
  height = 500,
  onClose
}: GeckoTerminalChartProps) {
  const { theme } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const webViewRef = React.useRef<WebView>(null);
  const screenWidth = Dimensions.get('window').width;

  // Déterminer l'URL en fonction du type de crypto
  let chartUrl = '';
  
  if (coinMarketCapId) {
    // Pour les cryptos avec un ID CoinMarketCap
    chartUrl = `https://widgets.coinmarketcap.com/v2/ticker-widget.html?coinId=${coinMarketCapId}`;
  } else if (poolAddress === 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c') {
    // URL spécifique pour TON
    chartUrl = `https://widgets.coinmarketcap.com/v2/ticker-widget.html?coinId=688`;
  } else if (coinId) {
    // Pour les cryptos standard comme BTC, ETH, etc.
    chartUrl = `https://www.coingecko.com/en/coins/${coinId}/embed-chart?theme=${theme.isDark ? 'dark' : 'light'}`;
  } else if (poolAddress) {
    // Pour FRE ou autres tokens sur TON
    chartUrl = `https://www.geckoterminal.com/ton/pools/${poolAddress}?embed=1&info=0&swaps=0`;
  }

  // Injection CSS pour masquer les éléments indésirables et ne garder que le graphique
  const injectedJavaScript = `
    (function() {
      // Créer une feuille de style
      var style = document.createElement('style');
      style.textContent = \`
        /* Masquer tous les éléments sauf le graphique */
        body { background: transparent !important; overflow: hidden; }
        .tw-flex.tw-flex-col.tw-min-h-screen { padding: 0 !important; }
        .tw-container, .tw-mx-auto { padding: 0 !important; margin: 0 !important; max-width: 100% !important; }
        
        /* Masquer les éléments indésirables */
        nav, footer, header, .tw-mt-4, .tw-mb-4, .tw-py-4, .tw-px-4,
        .tw-flex.tw-items-center.tw-justify-between,
        .tw-grid.tw-grid-cols-1.tw-gap-4.md\\:tw-grid-cols-3.lg\\:tw-grid-cols-4,
        .tw-hidden.md\\:tw-block.tw-w-full.md\\:tw-w-72.lg\\:tw-w-80,
        .tw-flex.tw-flex-col.tw-gap-4.tw-w-full,
        .tw-flex.tw-flex-col.tw-gap-2.tw-w-full,
        .tw-flex.tw-items-center.tw-gap-2.tw-text-sm,
        .tw-flex.tw-items-center.tw-gap-1,
        .tw-flex.tw-flex-col.tw-gap-1,
        .tw-flex.tw-flex-col.tw-gap-3,
        .tw-grid.tw-grid-cols-2.tw-gap-4,
        .tw-flex.tw-flex-col.md\\:tw-flex-row.tw-gap-4,
        .tw-flex.tw-flex-col.tw-gap-4.tw-w-full.md\\:tw-w-72.lg\\:tw-w-80,
        .tw-flex.tw-flex-col.tw-gap-4.tw-w-full.md\\:tw-w-72.lg\\:tw-w-80 > div,
        .tw-flex.tw-items-center.tw-justify-between.tw-mb-4,
        .tw-flex.tw-items-center.tw-justify-between.tw-mb-2,
        .tw-flex.tw-items-center.tw-justify-between.tw-mb-3,
        .tw-flex.tw-items-center.tw-justify-between.tw-mb-1,
        .tw-flex.tw-items-center.tw-justify-between.tw-mt-4,
        .tw-flex.tw-items-center.tw-justify-between.tw-mt-2,
        .tw-flex.tw-items-center.tw-justify-between.tw-mt-3,
        .tw-flex.tw-items-center.tw-justify-between.tw-mt-1,
        .tw-flex.tw-items-center.tw-gap-2.tw-mb-4,
        .tw-flex.tw-items-center.tw-gap-2.tw-mb-2,
        .tw-flex.tw-items-center.tw-gap-2.tw-mb-3,
        .tw-flex.tw-items-center.tw-gap-2.tw-mb-1,
        .tw-flex.tw-items-center.tw-gap-2.tw-mt-4,
        .tw-flex.tw-items-center.tw-gap-2.tw-mt-2,
        .tw-flex.tw-items-center.tw-gap-2.tw-mt-3,
        .tw-flex.tw-items-center.tw-gap-2.tw-mt-1,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mt-4,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mt-2,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mt-3,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mt-1,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mb-4,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mb-2,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mb-3,
        .tw-flex.tw-flex-col.tw-gap-4.tw-mb-1,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mt-4,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mt-2,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mt-3,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mt-1,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mb-4,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mb-2,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mb-3,
        .tw-flex.tw-flex-col.tw-gap-2.tw-mb-1,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mt-4,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mt-2,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mt-3,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mt-1,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mb-4,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mb-2,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mb-3,
        .tw-flex.tw-flex-col.tw-gap-3.tw-mb-1,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mt-4,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mt-2,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mt-3,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mt-1,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mb-4,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mb-2,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mb-3,
        .tw-flex.tw-flex-col.tw-gap-1.tw-mb-1,
        .tw-flex.tw-items-center.tw-gap-1.tw-mt-4,
        .tw-flex.tw-items-center.tw-gap-1.tw-mt-2,
        .tw-flex.tw-items-center.tw-gap-1.tw-mt-3,
        .tw-flex.tw-items-center.tw-gap-1.tw-mt-1,
        .tw-flex.tw-items-center.tw-gap-1.tw-mb-4,
        .tw-flex.tw-items-center.tw-gap-1.tw-mb-2,
        .tw-flex.tw-items-center.tw-gap-1.tw-mb-3,
        .tw-flex.tw-items-center.tw-gap-1.tw-mb-1,
        .tw-flex.tw-items-center.tw-justify-between.tw-gap-4,
        .tw-flex.tw-items-center.tw-justify-between.tw-gap-2,
        .tw-flex.tw-items-center.tw-justify-between.tw-gap-3,
        .tw-flex.tw-items-center.tw-justify-between.tw-gap-1 {
          display: none !important;
        }
        
        /* Ne garder que le graphique */
        #chart-container, #chart-container > div, #chart-container > div > div {
          width: 100% !important;
          height: ${height}px !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        
        /* Ajuster la taille du graphique */
        .tv-lightweight-charts {
          width: 100% !important;
          height: ${height}px !important;
        }
        
        /* Pour CoinGecko */
        .coin-chart {
          width: 100% !important;
          height: ${height}px !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        
        /* Pour CoinMarketCap */
        .cmc-ticker-widget {
          width: 100% !important;
          height: ${height}px !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
        }
        
        /* Masquer les éléments CoinGecko et CoinMarketCap */
        .coin-chart-header, .coin-chart-footer, .coin-chart-controls, 
        .coin-info, .coin-stats, .coin-links, .coin-description,
        header, footer, nav, .navbar, .footer, .header, .ad, .ads,
        .banner, .cookie-banner, .notification, .alert, .modal,
        .cmc-footer, .cmc-header, .cmc-nav, .cmc-disclaimer {
          display: none !important;
        }
      \`;
      document.head.appendChild(style);
      
      // Observer pour s'assurer que le style est appliqué même après chargement dynamique
      const observer = new MutationObserver(() => {
        // Pour GeckoTerminal
        const chartContainer = document.getElementById('chart-container');
        if (chartContainer) {
          chartContainer.style.width = '100%';
          chartContainer.style.height = '${height}px';
        }
        
        // Pour CoinGecko
        const coinChart = document.querySelector('.coin-chart');
        if (coinChart) {
          coinChart.style.width = '100%';
          coinChart.style.height = '${height}px';
        }
        
        // Pour CoinMarketCap
        const cmcWidget = document.querySelector('.cmc-ticker-widget');
        if (cmcWidget) {
          cmcWidget.style.width = '100%';
          cmcWidget.style.height = '${height}px';
          cmcWidget.style.border = 'none';
        }
      });
      
      observer.observe(document.body, { childList: true, subtree: true });
      
      // Masquer les éléments indésirables
      setTimeout(() => {
        const elements = document.querySelectorAll('nav, footer, header, .navbar, .footer, .header');
        elements.forEach(el => {
          if (el) el.style.display = 'none';
        });
        
        // Ajuster la taille du graphique
        const chartContainer = document.getElementById('chart-container');
        if (chartContainer) {
          chartContainer.style.width = '100%';
          chartContainer.style.height = '${height}px';
        }
        
        // Pour CoinGecko
        const coinChart = document.querySelector('.coin-chart');
        if (coinChart) {
          coinChart.style.width = '100%';
          coinChart.style.height = '${height}px';
        }
        
        // Pour CoinMarketCap
        const cmcWidget = document.querySelector('.cmc-ticker-widget');
        if (cmcWidget) {
          cmcWidget.style.width = '100%';
          cmcWidget.style.height = '${height}px';
          cmcWidget.style.border = 'none';
        }
      }, 1000);
    })();
  `;

  const handleLoadStart = () => {
    setIsLoading(true);
    setHasError(false);
  };

  const handleLoadEnd = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  const handleRefresh = () => {
    setHasError(false);
    setIsLoading(true);
    if (webViewRef.current) {
      webViewRef.current.reload();
    }
  };

  // Vérifier si on est sur le web
  const isWeb = Platform.OS === 'web';

  if (isWeb) {
    // Pour le web, on utilise un iframe directement
    return (
      <View style={[styles.container, { height, backgroundColor: theme.colors.surface }]}>
        <View style={styles.chartContainer}>
          <iframe
            src={chartUrl}
            width="100%"
            height={height - 10}
            style={{ border: 0 }}
            allowFullScreen
          />
        </View>
        
        {onClose && (
          <TouchableOpacity 
            style={[styles.closeButtonWeb, { backgroundColor: theme.colors.surface }]}
            onPress={onClose}
          >
            <X size={20} color={theme.colors.text} />
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { height, backgroundColor: theme.colors.surface }]}>
      <View style={styles.chartContainer}>
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
              Chargement du graphique...
            </Text>
          </View>
        )}
        
        {hasError ? (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              Impossible de charger le graphique
            </Text>
            <TouchableOpacity 
              style={[styles.refreshButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleRefresh}
            >
              <RefreshCw size={16} color="white" />
              <Text style={styles.refreshButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            ref={webViewRef}
            source={{ uri: chartUrl }}
            style={styles.webView}
            onLoadStart={handleLoadStart}
            onLoadEnd={handleLoadEnd}
            onError={handleError}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            renderLoading={() => null}
            injectedJavaScript={injectedJavaScript}
            scalesPageToFit={true}
            scrollEnabled={false}
            bounces={false}
          />
        )}
      </View>
      
      {onClose && (
        <TouchableOpacity 
          style={[styles.closeButton, { backgroundColor: theme.colors.surface }]}
          onPress={onClose}
        >
          <X size={20} color={theme.colors.text} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  chartContainer: {
    flex: 1,
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    marginBottom: 16,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    zIndex: 20,
  },
  closeButtonWeb: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  }
});