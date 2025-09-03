import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, ActivityIndicator, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { priceService } from '@/services/priceService';
import { Svg, Line, Rect, Text as SvgText } from 'react-native-svg';
import { RefreshCw, ZoomIn, ZoomOut, RotateCcw, Calendar } from 'lucide-react-native';

interface CandlestickData {
  timestamp: number;
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface CandlestickChartProps {
  asset: string;
  timeframe?: 'minute' | 'hour' | 'day';
  height?: number;
  onClose?: () => void;
}

export function CandlestickChart({ 
  asset, 
  timeframe = 'hour', 
  height = 300,
  onClose
}: CandlestickChartProps) {
  const { theme } = useTheme();
  const [data, setData] = useState<CandlestickData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'minute' | 'hour' | 'day'>(timeframe);
  const [candlesPerView, setCandlesPerView] = useState(20); // Nombre de bougies visibles
  const [startIndex, setStartIndex] = useState(0); // Index de début pour la vue
  
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 60; // Plus de marge pour les contrôles
  
  useEffect(() => {
    loadChartData();
  }, [asset, selectedTimeframe]);
  
  useEffect(() => {
    // Ajuster l'index de début quand les données changent
    if (data.length > 0) {
      const maxStartIndex = Math.max(0, data.length - candlesPerView);
      setStartIndex(maxStartIndex); // Commencer par les données les plus récentes
    }
  }, [data, candlesPerView]);
  
  const loadChartData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      if (asset.toUpperCase() === 'FRE') {
        const ohlcvData = await priceService.fetchFREOHLCVFromGeckoTerminal(selectedTimeframe);
        if (ohlcvData.length > 0) {
          setData(ohlcvData);
        } else {
          setError('Aucune donnée disponible pour ce timeframe');
        }
      } else {
        setError('Graphique en chandelier disponible uniquement pour FRE');
      }
    } catch (error) {
      console.error('Erreur chargement données graphique:', error);
      setError('Erreur lors du chargement des données');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRefresh = () => {
    loadChartData();
  };
  
  const handleTimeframeChange = (newTimeframe: 'minute' | 'hour' | 'day') => {
    setSelectedTimeframe(newTimeframe);
  };
  
  const handleZoomIn = () => {
    if (candlesPerView > 10) {
      setCandlesPerView(prev => Math.max(10, prev - 5));
    }
  };
  
  const handleZoomOut = () => {
    if (candlesPerView < 50) {
      setCandlesPerView(prev => Math.min(50, prev + 5));
    }
  };
  
  const handleReset = () => {
    setCandlesPerView(20);
    if (data.length > 0) {
      setStartIndex(Math.max(0, data.length - 20));
    }
  };
  
  const handlePanLeft = () => {
    setStartIndex(prev => Math.max(0, prev - 5));
  };
  
  const handlePanRight = () => {
    setStartIndex(prev => Math.min(data.length - candlesPerView, prev + 5));
  };
  
  if (isLoading) {
    return (
      <View style={[styles.container, { height, backgroundColor: theme.colors.surface }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Chargement du graphique...
        </Text>
      </View>
    );
  }
  
  if (error) {
    return (
      <View style={[styles.container, { height, backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.errorText, { color: theme.colors.error }]}>
          {error}
        </Text>
        <TouchableOpacity 
          style={[styles.refreshButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleRefresh}
        >
          <RefreshCw size={16} color="white" />
          <Text style={styles.refreshButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }
  
  if (data.length === 0) {
    return (
      <View style={[styles.container, { height, backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.noDataText, { color: theme.colors.textSecondary }]}>
          Aucune donnée disponible
        </Text>
      </View>
    );
  }
  
  // Filtrer les données pour la plage visible
  const endIndex = Math.min(startIndex + candlesPerView, data.length);
  const visibleData = data.slice(startIndex, endIndex);
  
  // Calculer les valeurs min/max pour l'échelle
  const minPrice = Math.min(...visibleData.map(d => d.low));
  const maxPrice = Math.max(...visibleData.map(d => d.high));
  const priceRange = maxPrice - minPrice;
  const paddedMinPrice = minPrice - priceRange * 0.1;
  const paddedMaxPrice = maxPrice + priceRange * 0.1;
  
  // Calculer la largeur d'une bougie
  const candleWidth = Math.max(3, (chartWidth - 40) / visibleData.length - 2);
  const candleSpacing = 2;
  
  // Fonctions de conversion pour les coordonnées
  const priceToY = (price: number) => {
    return 40 + ((paddedMaxPrice - price) / (paddedMaxPrice - paddedMinPrice)) * (height - 120);
  };
  
  const indexToX = (index: number) => {
    return 30 + index * (candleWidth + candleSpacing);
  };
  
  // Formater les dates selon le timeframe
  const formatDate = (date: Date) => {
    if (selectedTimeframe === 'minute') {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (selectedTimeframe === 'hour') {
      return `${date.getDate()}/${date.getMonth() + 1} ${date.getHours()}h`;
    } else {
      return `${date.getDate()}/${date.getMonth() + 1}`;
    }
  };
  
  // Formater les prix
  const formatPrice = (price: number) => {
    if (price < 0.001) {
      return price.toFixed(8);
    } else if (price < 0.01) {
      return price.toFixed(6);
    } else if (price < 1) {
      return price.toFixed(4);
    } else {
      return price.toFixed(2);
    }
  };
  
  // Calculer le changement de prix
  const firstCandle = visibleData[0];
  const lastCandle = visibleData[visibleData.length - 1];
  const priceChange = lastCandle.close - firstCandle.open;
  const priceChangePercent = (priceChange / firstCandle.open) * 100;
  const isPriceUp = priceChange >= 0;
  
  return (
    <View style={[styles.container, { height, backgroundColor: theme.colors.surface }]}>
      {/* Header avec contrôles */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {asset}/USD
          </Text>
          <Text style={[
            styles.priceChange, 
            { color: isPriceUp ? theme.colors.success : theme.colors.error }
          ]}>
            {isPriceUp ? '+' : ''}{priceChange.toFixed(8)} ({isPriceUp ? '+' : ''}{priceChangePercent.toFixed(2)}%)
          </Text>
        </View>
        
        <TouchableOpacity 
          style={[styles.iconButton, { backgroundColor: theme.colors.surface }]}
          onPress={onClose}
        >
          <Text style={[styles.closeText, { color: theme.colors.primary }]}>✕</Text>
        </TouchableOpacity>
      </View>
      
      {/* Contrôles de timeframe */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.timeframeContainer}
        contentContainerStyle={styles.timeframeContent}
      >
        {(['minute', 'hour', 'day'] as const).map((tf) => (
          <TouchableOpacity 
            key={tf}
            style={[
              styles.timeframeButton, 
              selectedTimeframe === tf && { backgroundColor: theme.colors.primary + '20' }
            ]}
            onPress={() => handleTimeframeChange(tf)}
          >
            <Text style={[
              styles.timeframeText, 
              { color: selectedTimeframe === tf ? theme.colors.primary : theme.colors.textSecondary }
            ]}>
              {tf === 'minute' ? '1m' : tf === 'hour' ? '1h' : '1j'}
            </Text>
          </TouchableOpacity>
        ))}
        
        <View style={styles.separator} />
        
        {/* Contrôles de zoom et navigation */}
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleZoomOut}
          disabled={candlesPerView >= 50}
        >
          <ZoomOut size={16} color={candlesPerView >= 50 ? theme.colors.border : theme.colors.primary} />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleZoomIn}
          disabled={candlesPerView <= 10}
        >
          <ZoomIn size={16} color={candlesPerView <= 10 ? theme.colors.border : theme.colors.primary} />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleReset}
        >
          <RotateCcw size={16} color={theme.colors.primary} />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.controlButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleRefresh}
        >
          <RefreshCw size={16} color={theme.colors.primary} />
        </TouchableOpacity>
      </ScrollView>
      
      {/* Graphique */}
      <View style={styles.chartContainer}>
        <View style={styles.yAxis}>
          <Text style={[styles.axisLabel, { color: theme.colors.textSecondary }]}>
            {formatPrice(paddedMaxPrice)}
          </Text>
          <Text style={[styles.axisLabel, { color: theme.colors.textSecondary }]}>
            {formatPrice((paddedMaxPrice + paddedMinPrice) / 2)}
          </Text>
          <Text style={[styles.axisLabel, { color: theme.colors.textSecondary }]}>
            {formatPrice(paddedMinPrice)}
          </Text>
        </View>
        
        <Svg width={chartWidth} height={height - 100}>
          {/* Lignes horizontales de grille */}
          <Line 
            x1="0" 
            y1={priceToY(paddedMaxPrice)} 
            x2={chartWidth} 
            y2={priceToY(paddedMaxPrice)} 
            stroke={theme.colors.border} 
            strokeWidth="0.5" 
          />
          <Line 
            x1="0" 
            y1={priceToY((paddedMaxPrice + paddedMinPrice) / 2)} 
            x2={chartWidth} 
            y2={priceToY((paddedMaxPrice + paddedMinPrice) / 2)} 
            stroke={theme.colors.border} 
            strokeWidth="0.5" 
          />
          <Line 
            x1="0" 
            y1={priceToY(paddedMinPrice)} 
            x2={chartWidth} 
            y2={priceToY(paddedMinPrice)} 
            stroke={theme.colors.border} 
            strokeWidth="0.5" 
          />
          
          {/* Bougies */}
          {visibleData.map((candle, index) => {
            const x = indexToX(index);
            const open = priceToY(candle.open);
            const close = priceToY(candle.close);
            const high = priceToY(candle.high);
            const low = priceToY(candle.low);
            const isUp = candle.close >= candle.open;
            const candleColor = isUp ? theme.colors.success : theme.colors.error;
            
            return (
              <React.Fragment key={index}>
                {/* Mèche (high-low) */}
                <Line 
                  x1={x + candleWidth / 2} 
                  y1={high} 
                  x2={x + candleWidth / 2} 
                  y2={low} 
                  stroke={candleColor} 
                  strokeWidth="1" 
                />
                
                {/* Corps de la bougie */}
                <Rect 
                  x={x} 
                  y={isUp ? close : open} 
                  width={candleWidth} 
                  height={Math.max(1, Math.abs(close - open))} 
                  fill={candleColor} 
                />
              </React.Fragment>
            );
          })}
          
          {/* Étiquettes de l'axe X (dates) */}
          {visibleData.filter((_, i) => i % Math.max(1, Math.floor(visibleData.length / 4)) === 0).map((candle, index) => {
            const actualIndex = visibleData.indexOf(candle);
            const x = indexToX(actualIndex);
            return (
              <SvgText 
                key={index} 
                x={x} 
                y={height - 80} 
                fontSize="10" 
                fill={theme.colors.textSecondary} 
                textAnchor="middle"
              >
                {formatDate(candle.date)}
              </SvgText>
            );
          })}
        </Svg>
      </View>
      
      {/* Contrôles de navigation */}
      <View style={styles.navigationControls}>
        <TouchableOpacity 
          style={[styles.navButton, { backgroundColor: theme.colors.surface }]}
          onPress={handlePanLeft}
          disabled={startIndex <= 0}
        >
          <Text style={[styles.navButtonText, { 
            color: startIndex <= 0 ? theme.colors.border : theme.colors.primary 
          }]}>
            ‹‹
          </Text>
        </TouchableOpacity>
        
        <View style={styles.navInfo}>
          <Text style={[styles.navText, { color: theme.colors.textSecondary }]}>
            {startIndex + 1}-{endIndex} / {data.length}
          </Text>
          <Text style={[styles.navSubtext, { color: theme.colors.textSecondary }]}>
            {candlesPerView} bougies
          </Text>
        </View>
        
        <TouchableOpacity 
          style={[styles.navButton, { backgroundColor: theme.colors.surface }]}
          onPress={handlePanRight}
          disabled={endIndex >= data.length}
        >
          <Text style={[styles.navButtonText, { 
            color: endIndex >= data.length ? theme.colors.border : theme.colors.primary 
          }]}>
            ››
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  priceChange: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  timeframeContainer: {
    marginBottom: 10,
  },
  timeframeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  timeframeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
  },
  timeframeText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  separator: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    marginHorizontal: 8,
  },
  controlButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  iconButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  yAxis: {
    width: 50,
    height: '100%',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  axisLabel: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    textAlign: 'right',
    paddingRight: 5,
  },
  navigationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingHorizontal: 10,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  navButtonText: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  navInfo: {
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  navText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  navSubtext: {
    fontSize: 10,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  errorText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    marginBottom: 10,
  },
  noDataText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginTop: 10,
    gap: 6,
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
});