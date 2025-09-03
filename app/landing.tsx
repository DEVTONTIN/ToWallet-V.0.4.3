import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Platform,
  Animated,
  ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { useLegal } from '@/contexts/LegalContext';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { LegalModal } from '@/components/LegalModal';
import { CookieBanner } from '@/components/CookieBanner';
import { Wallet, ArrowRight, Shield, Zap, Globe, CreditCard, TrendingUp, Users, Lock, Smartphone, Star, CircleCheck as CheckCircle, ArrowUpRight, Coins, DollarSign, Clock, Award, Target, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { authService } from '@/services/authService';
import { supabase } from '@/services/supabaseClient';

const { width, height } = Dimensions.get('window');

export default function LandingScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { 
    hasAcceptedLegal, 
    showLegalModal, 
    showCookieBanner, 
    acceptLegal, 
    declineLegal, 
    updateCookiePreferences 
  } = useLegal();
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    checkAuthAndRedirect();
    startAnimations();
    
    // Auto-advance feature slides every 4 seconds
    const featureInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % features.length);
    }, 4000);
    
    // Auto-advance testimonials every 6 seconds
    const testimonialInterval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    
    return () => {
      clearInterval(featureInterval);
      clearInterval(testimonialInterval);
    };
  }, []);

  const checkAuthAndRedirect = async () => {
    try {
      // Vérifier d'abord la session Supabase
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('❌ Erreur vérification session:', error);
        setIsAuthenticated(false);
        return;
      }

      if (session?.user) {
        console.log('✅ Session Supabase active pour:', session.user.email);
        
        // Initialiser authService avec la session
        const hasInitialized = await authService.initializeFromSession();
        
        if (hasInitialized) {
          setIsAuthenticated(true);
          // Rediriger automatiquement vers l'app si authentifié
          router.replace('/(tabs)');
          return;
        }
      }
      
      // Pas de session ou échec d'initialisation
      console.log('ℹ️ Aucune session active');
      setIsAuthenticated(false);
      
    } catch (error) {
      console.error('❌ Erreur vérification auth:', error);
      setIsAuthenticated(false);
    }
  };

  const startAnimations = () => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    // Slide in animation
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  };

  const handleLogin = () => {
    router.push('/auth');
  };

  const handleSignUp = () => {
    router.push('/auth?mode=signup');
  };

  const handleContinueToApp = () => {
    if (hasAcceptedLegal) {
      router.replace('/(tabs)');
    }
  };

  const features = [
    {
      title: "Portefeuille Multi-Crypto Sécurisé",
      description: "Gérez FRE, TON, USDT et BTC dans un seul portefeuille ultra-sécurisé avec chiffrement 256-bit",
      icon: Wallet,
      color: theme.colors.primary,
      stats: "4 cryptos supportées",
    },
    {
      title: "Transferts Instantanés Gratuits",
      description: "Envoyez des cryptos instantanément et sans frais entre utilisateurs ToWalletToWallet",
      icon: Zap,
      color: theme.colors.success,
      stats: "0€ de frais",
    },
    {
      title: "Staking Ultra-Rentable",
      description: "Faites fructifier vos FRE avec des taux d'intérêt jusqu'à 7.5% APY garantis",
      icon: TrendingUp,
      color: theme.colors.warning,
      stats: "Jusqu'à 7.5% APY",
    },
    {
      title: "Achat Direct par Carte",
      description: "Achetez des FRE directement avec votre carte bancaire en quelques secondes",
      icon: CreditCard,
      color: theme.colors.accent,
      stats: "Achat en 30s",
    },
  ];

  const benefits = [
    {
      icon: Shield,
      title: "Sécurité Militaire",
      description: "Chiffrement AES-256, authentification 2FA et stockage sécurisé",
      color: theme.colors.success,
    },
    {
      icon: Zap,
      title: "Ultra-Rapide",
      description: "Transferts instantanés et interface optimisée pour la vitesse",
      color: theme.colors.warning,
    },
    {
      icon: DollarSign,
      title: "Frais Réduits",
      description: "Économisez jusqu'à 90% sur les frais de transaction",
      color: theme.colors.primary,
    },
    {
      icon: Globe,
      title: "Mondial",
      description: "Utilisable dans 180+ pays avec support 24/7",
      color: theme.colors.accent,
    },
    {
      icon: Smartphone,
      title: "Multi-Plateforme",
      description: "Web, iOS, Android - synchronisation parfaite",
      color: theme.colors.error,
    },
    {
      icon: Award,
      title: "Récompenses",
      description: "Gagnez des FRE quotidiennement avec notre programme de fidélité",
      color: theme.colors.success,
    },
  ];

  const testimonials = [
    {
      name: "Marie L.",
      role: "Investisseuse",
      comment: "Interface incroyable ! J'ai pu acheter mes premiers FRE en moins de 2 minutes.",
      rating: 5,
      avatar: "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=2",
    },
    {
      name: "Thomas K.",
      role: "Entrepreneur",
      comment: "Le staking à 7.5% APY est fantastique. Mes FRE travaillent pour moi !",
      rating: 5,
      avatar: "https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=2",
    },
    {
      name: "Sophie M.",
      role: "Développeuse",
      comment: "Enfin un portefeuille crypto simple et sécurisé. Je recommande à 100% !",
      rating: 5,
      avatar: "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=2",
    },
  ];

  const stats = [
    { value: "50K+", label: "Utilisateurs actifs" },
    { value: "€2M+", label: "Volume traité" },
    { value: "99.9%", label: "Uptime" },
    { value: "24/7", label: "Support" },
  ];

  const cryptoLogos = [
    { 
      name: "FRE", 
      url: "https://www.dextools.io/resources/tokens/logos/ton/EQASw-4YMyp3HDLLTgjDlU1EB9d1R5cKgVzUPQbizHWABz6U.jpg?1739759294816",
      price: "$0.000275"
    },
    { 
      name: "TON", 
      url: "https://s2.coinmarketcap.com/static/img/coins/64x64/11419.png",
      price: "$3.00"
    },
    { 
      name: "USDT", 
      url: "https://s2.coinmarketcap.com/static/img/coins/64x64/825.png",
      price: "$1.00"
    },
    { 
      name: "BTC", 
      url: "https://s2.coinmarketcap.com/static/img/coins/64x64/1.png",
      price: "$105,000"
    },
  ];

  const renderFeatureSlide = () => {
    const feature = features[currentSlide];
    const IconComponent = feature.icon;

    return (
      <Animated.View 
        style={[
          styles.featureSlide,
          {
            opacity: fadeAnim,
            transform: [{
              translateY: slideAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            }],
          }
        ]}
      >
        <LinearGradient
          colors={[feature.color + '20', feature.color + '10']}
          style={styles.featureGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={[styles.featureIconContainer, { backgroundColor: feature.color + '20' }]}>
            <IconComponent size={40} color={feature.color} />
          </View>
          
          <View style={styles.featureContent}>
            <Text style={[styles.featureTitle, { color: theme.colors.text }]}>
              {feature.title}
            </Text>
            <Text style={[styles.featureDescription, { color: theme.colors.textSecondary }]}>
              {feature.description}
            </Text>
            
            <View style={[styles.featureStats, { backgroundColor: feature.color + '15' }]}>
              <Sparkles size={16} color={feature.color} />
              <Text style={[styles.featureStatsText, { color: feature.color }]}>
                {feature.stats}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderTestimonial = () => {
    const testimonial = testimonials[currentTestimonial];

    return (
      <View style={[styles.testimonialCard, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.testimonialHeader}>
          <Image
            source={{ uri: testimonial.avatar }}
            style={styles.testimonialAvatar}
          />
          <View style={styles.testimonialInfo}>
            <Text style={[styles.testimonialName, { color: theme.colors.text }]}>
              {testimonial.name}
            </Text>
            <Text style={[styles.testimonialRole, { color: theme.colors.textSecondary }]}>
              {testimonial.role}
            </Text>
            <View style={styles.testimonialRating}>
              {[...Array(testimonial.rating)].map((_, i) => (
                <Star key={i} size={12} color={theme.colors.warning} fill={theme.colors.warning} />
              ))}
            </View>
          </View>
        </View>
        <Text style={[styles.testimonialComment, { color: theme.colors.text }]}>
          "{testimonial.comment}"
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Animated.ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* Hero Section */}
        <LinearGradient
          colors={[theme.colors.primary, theme.colors.accent]}
          style={styles.heroSection}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Animated.View 
            style={[
              styles.heroContent,
              {
                opacity: fadeAnim,
                transform: [{
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [100, 0],
                  }),
                }],
              }
            ]}
          >
            <View style={styles.heroHeader}>
              <Image
                source={{ uri: 'https://0d20715ab7.clvaw-cdnwnd.com/33ae15b445e1f4c8edc400f1cd92e4c5/200000095-a8640a8641/ChatGPT%20Image%2012%20juin%202025%2C%2020_01_09.webp?ph=0d20715ab7' }}
                style={styles.heroLogo}
                resizeMode="contain"
              />
              <Text style={styles.heroTitle}>
                ToWalletToWallet
              </Text>
              <Text style={styles.heroSubtitle}>
                Le portefeuille crypto nouvelle génération
              </Text>
            </View>

            <View style={styles.heroFeatures}>
              <View style={styles.heroFeature}>
                <CheckCircle size={16} color="white" />
                <Text style={styles.heroFeatureText}>Sécurité militaire</Text>
              </View>
              <View style={styles.heroFeature}>
                <CheckCircle size={16} color="white" />
                <Text style={styles.heroFeatureText}>Transferts gratuits</Text>
              </View>
              <View style={styles.heroFeature}>
                <CheckCircle size={16} color="white" />
                <Text style={styles.heroFeatureText}>Staking 7.5% APY</Text>
              </View>
            </View>

            <View style={styles.heroStats}>
              {stats.map((stat, index) => (
                <View key={index} style={styles.heroStat}>
                  <Text style={styles.heroStatValue}>{stat.value}</Text>
                  <Text style={styles.heroStatLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Feature Carousel */}
        <View style={styles.featuresSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Fonctionnalités Révolutionnaires
            </Text>
            <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
              Découvrez pourquoi ToWalletToWallet change la donne
            </Text>
          </View>

          {renderFeatureSlide()}
          
          <View style={styles.indicators}>
            {features.map((_, index) => (
              <TouchableOpacity 
                key={index}
                style={[
                  styles.indicator, 
                  { 
                    backgroundColor: index === currentSlide 
                      ? features[currentSlide].color 
                      : theme.colors.border,
                    transform: [{ scale: index === currentSlide ? 1.2 : 1 }],
                  }
                ]}
                onPress={() => setCurrentSlide(index)}
              />
            ))}
          </View>
        </View>

        {/* Supported Cryptos with Prices */}
        <View style={styles.cryptosSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Cryptomonnaies Supportées
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Prix en temps réel et trading optimisé
          </Text>
          
          <View style={styles.cryptoGrid}>
            {cryptoLogos.map((crypto, index) => (
              <View key={index} style={[styles.cryptoCard, { backgroundColor: theme.colors.surface }]}>
                <Image 
                  source={{ uri: crypto.url }}
                  style={styles.cryptoLogo}
                />
                <Text style={[styles.cryptoName, { color: theme.colors.text }]}>
                  {crypto.name}
                </Text>
                <Text style={[styles.cryptoPrice, { color: theme.colors.success }]}>
                  {crypto.price}
                </Text>
                <View style={[styles.cryptoBadge, { backgroundColor: theme.colors.success + '20' }]}>
                  <TrendingUp size={10} color={theme.colors.success} />
                  <Text style={[styles.cryptoBadgeText, { color: theme.colors.success }]}>
                    +2.4%
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Benefits Grid */}
        <View style={styles.benefitsSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Pourquoi Choisir ToWalletToWallet ?
          </Text>
          
          <View style={styles.benefitsGrid}>
            {benefits.map((benefit, index) => {
              const IconComponent = benefit.icon;
              return (
                <View key={index} style={[styles.benefitCard, { backgroundColor: theme.colors.surface }]}>
                  <View style={[styles.benefitIcon, { backgroundColor: benefit.color + '20' }]}>
                    <IconComponent size={24} color={benefit.color} />
                  </View>
                  <Text style={[styles.benefitTitle, { color: theme.colors.text }]}>
                    {benefit.title}
                  </Text>
                  <Text style={[styles.benefitDescription, { color: theme.colors.textSecondary }]}>
                    {benefit.description}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Staking Showcase */}
        <View style={[styles.stakingSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.stakingHeader}>
            <View style={[styles.stakingIcon, { backgroundColor: theme.colors.warning + '20' }]}>
              <Coins size={32} color={theme.colors.warning} />
            </View>
            <Text style={[styles.stakingTitle, { color: theme.colors.text }]}>
              Staking Ultra-Rentable
            </Text>
            <Text style={[styles.stakingSubtitle, { color: theme.colors.textSecondary }]}>
              Faites travailler vos FRE pour vous
            </Text>
          </View>

          <View style={styles.stakingPacks}>
            <View style={[styles.stakingPack, { backgroundColor: theme.colors.background }]}>
              <View style={styles.stakingPackHeader}>
                <Text style={[styles.stakingPackTitle, { color: theme.colors.text }]}>
                  Pack Standard
                </Text>
                <View style={[styles.stakingPackBadge, { backgroundColor: theme.colors.primary + '20' }]}>
                  <Text style={[styles.stakingPackBadgeText, { color: theme.colors.primary }]}>
                    3% APY
                  </Text>
                </View>
              </View>
              <Text style={[styles.stakingPackDuration, { color: theme.colors.textSecondary }]}>
                3 ans • 10M FRE disponibles
              </Text>
            </View>

            <View style={[styles.stakingPack, styles.stakingPackFeatured, { backgroundColor: theme.colors.warning + '10' }]}>
              <View style={styles.stakingPackHeader}>
                <Text style={[styles.stakingPackTitle, { color: theme.colors.text }]}>
                  Pack Elite
                </Text>
                <View style={[styles.stakingPackBadge, { backgroundColor: theme.colors.warning }]}>
                  <Star size={12} color="white" />
                  <Text style={[styles.stakingPackBadgeText, { color: "white" }]}>
                    7.5% APY
                  </Text>
                </View>
              </View>
              <Text style={[styles.stakingPackDuration, { color: theme.colors.textSecondary }]}>
                3 ans • 5M FRE disponibles
              </Text>
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>POPULAIRE</Text>
              </View>
            </View>

            <View style={[styles.stakingPack, { backgroundColor: theme.colors.background }]}>
              <View style={styles.stakingPackHeader}>
                <Text style={[styles.stakingPackTitle, { color: theme.colors.text }]}>
                  Pack Premium
                </Text>
                <View style={[styles.stakingPackBadge, { backgroundColor: theme.colors.success + '20' }]}>
                  <Text style={[styles.stakingPackBadgeText, { color: theme.colors.success }]}>
                    5% APY
                  </Text>
                </View>
              </View>
              <Text style={[styles.stakingPackDuration, { color: theme.colors.textSecondary }]}>
                3 ans • 7.5M FRE disponibles
              </Text>
            </View>
          </View>

          <View style={styles.stakingCTA}>
            <Text style={[styles.stakingCTAText, { color: theme.colors.text }]}>
              Commencez à gagner dès aujourd'hui
            </Text>
            <TouchableOpacity
              style={[styles.stakingCTAButton, { backgroundColor: theme.colors.warning }]}
              onPress={handleSignUp}
            >
              <Text style={styles.stakingCTAButtonText}>
                Découvrir le Staking
              </Text>
              <ArrowRight size={16} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Testimonials */}
        <View style={styles.testimonialsSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Ce Que Disent Nos Utilisateurs
          </Text>
          
          {renderTestimonial()}
          
          <View style={styles.testimonialIndicators}>
            {testimonials.map((_, index) => (
              <TouchableOpacity 
                key={index}
                style={[
                  styles.testimonialIndicator, 
                  { 
                    backgroundColor: index === currentTestimonial 
                      ? theme.colors.primary 
                      : theme.colors.border 
                  }
                ]}
                onPress={() => setCurrentTestimonial(index)}
              />
            ))}
          </View>
        </View>

        {/* Security Section */}
        <View style={[styles.securitySection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.securityHeader}>
            <View style={[styles.securityIcon, { backgroundColor: theme.colors.success + '20' }]}>
              <Shield size={32} color={theme.colors.success} />
            </View>
            <Text style={[styles.securityTitle, { color: theme.colors.text }]}>
              Sécurité de Niveau Bancaire
            </Text>
            <Text style={[styles.securitySubtitle, { color: theme.colors.textSecondary }]}>
              Vos fonds sont protégés par les meilleures technologies
            </Text>
          </View>

          <View style={styles.securityFeatures}>
            <View style={styles.securityFeature}>
              <Lock size={20} color={theme.colors.success} />
              <Text style={[styles.securityFeatureText, { color: theme.colors.text }]}>
                Chiffrement AES-256
              </Text>
            </View>
            <View style={styles.securityFeature}>
              <Shield size={20} color={theme.colors.success} />
              <Text style={[styles.securityFeatureText, { color: theme.colors.text }]}>
                Authentification 2FA
              </Text>
            </View>
            <View style={styles.securityFeature}>
              <Target size={20} color={theme.colors.success} />
              <Text style={[styles.securityFeatureText, { color: theme.colors.text }]}>
                Audit de sécurité
              </Text>
            </View>
          </View>
        </View>

        {/* App Preview */}
        <View style={styles.previewSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Interface Intuitive
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.colors.textSecondary }]}>
            Conçue pour les débutants, appréciée par les experts
          </Text>
          
          <View style={styles.previewContainer}>
            <LinearGradient
              colors={[theme.colors.primary + '20', theme.colors.accent + '20']}
              style={styles.previewGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Image
                source={{ uri: 'https://images.pexels.com/photos/6771607/pexels-photo-6771607.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&dpr=2' }}
                style={styles.previewImage}
                resizeMode="contain"
              />
              <View style={styles.previewOverlay}>
                <View style={[styles.previewBadge, { backgroundColor: theme.colors.success }]}>
                  <Smartphone size={16} color="white" />
                  <Text style={styles.previewBadgeText}>
                    Interface Mobile-First
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>
        </View>

        {/* Final CTA Section */}
        <View style={styles.ctaSection}>
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.accent]}
            style={styles.ctaGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.ctaTitle}>
              Prêt à Révolutionner Vos Cryptos ?
            </Text>
            <Text style={styles.ctaSubtitle}>
              Rejoignez 50,000+ utilisateurs qui font confiance à ToWalletToWallet
            </Text>
            
            <View style={styles.ctaFeatures}>
              <View style={styles.ctaFeature}>
                <Clock size={16} color="white" />
                <Text style={styles.ctaFeatureText}>Inscription en 2 minutes</Text>
              </View>
              <View style={styles.ctaFeature}>
                <Shield size={16} color="white" />
                <Text style={styles.ctaFeatureText}>100% sécurisé</Text>
              </View>
              <View style={styles.ctaFeature}>
                <Award size={16} color="white" />
                <Text style={styles.ctaFeatureText}>Bonus de bienvenue</Text>
              </View>
            </View>
          </LinearGradient>
        </View>
      </Animated.ScrollView>

      {/* Floating Action Buttons */}
      <Animated.View 
        style={[
          styles.floatingActions,
          { 
            backgroundColor: theme.colors.background,
            transform: [{
              translateY: scrollY.interpolate({
                inputRange: [0, 100],
                outputRange: [0, -10],
                extrapolate: 'clamp',
              }),
            }],
          }
        ]}
      >
        {isAuthenticated ? (
          <PrimaryButton
            title="Continuer vers l'application"
            onPress={handleContinueToApp}
            icon={ArrowRight}
          />
        ) : (
          <View style={styles.authButtons}>
            <SecondaryButton
              title="Se connecter"
              onPress={handleLogin}
            />
            <PrimaryButton
              title="Créer un compte"
              onPress={handleSignUp}
              icon={ArrowUpRight}
            />
          </View>
        )}
        
        <View style={styles.securityNote}>
          <Shield size={14} color={theme.colors.success} />
          <Text style={[styles.securityNoteText, { color: theme.colors.success }]}>
            Chiffrement sécurisé 256-bit • Conforme RGPD
          </Text>
        </View>
      </Animated.View>

      {/* Legal Modal */}
      <LegalModal
        visible={showLegalModal}
        onAccept={acceptLegal}
        onDecline={declineLegal}
      />

      {/* Cookie Banner */}
      {hasAcceptedLegal && showCookieBanner && (
        <CookieBanner onAccept={updateCookiePreferences} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120, // Space for floating actions
  },
  
  // Hero Section
  heroSection: {
    paddingTop: 60,
    paddingBottom: 80,
    paddingHorizontal: 20,
    minHeight: height * 0.7,
    justifyContent: 'center',
  },
  heroContent: {
    alignItems: 'center',
  },
  heroHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  heroLogo: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 36,
    fontFamily: 'Inter-Bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  heroSubtitle: {
    fontSize: 18,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 26,
  },
  heroFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 40,
  },
  heroFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  heroFeatureText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  heroStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: 400,
  },
  heroStat: {
    alignItems: 'center',
  },
  heroStatValue: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 4,
  },
  heroStatLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.8)',
  },

  // Features Section
  featuresSection: {
    paddingHorizontal: 20,
    paddingVertical: 60,
  },
  sectionHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  featureSlide: {
    marginBottom: 30,
  },
  featureGradient: {
    borderRadius: 20,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
    marginBottom: 12,
  },
  featureStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
    alignSelf: 'flex-start',
  },
  featureStatsText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Cryptos Section
  cryptosSection: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  cryptoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 24,
  },
  cryptoCard: {
    width: (width - 60) / 2,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cryptoLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 8,
  },
  cryptoName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  cryptoPrice: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 6,
  },
  cryptoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  cryptoBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },

  // Benefits Section
  benefitsSection: {
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  benefitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 24,
  },
  benefitCard: {
    width: (width - 60) / 2,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  benefitIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  benefitTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  benefitDescription: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Staking Section
  stakingSection: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 24,
    marginVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  stakingHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  stakingIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stakingTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  stakingSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  stakingPacks: {
    gap: 12,
    marginBottom: 24,
  },
  stakingPack: {
    padding: 16,
    borderRadius: 12,
    position: 'relative',
  },
  stakingPackFeatured: {
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  stakingPackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stakingPackTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  stakingPackBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  stakingPackBadgeText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  stakingPackDuration: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  featuredBadge: {
    position: 'absolute',
    top: -8,
    right: 16,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  featuredBadgeText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'Inter-Bold',
  },
  stakingCTA: {
    alignItems: 'center',
    gap: 16,
  },
  stakingCTAText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
  stakingCTAButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 8,
  },
  stakingCTAButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },

  // Testimonials Section
  testimonialsSection: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  testimonialCard: {
    padding: 24,
    borderRadius: 16,
    marginTop: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    maxWidth: 350,
  },
  testimonialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  testimonialAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  testimonialInfo: {
    flex: 1,
  },
  testimonialName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 2,
  },
  testimonialRole: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 4,
  },
  testimonialRating: {
    flexDirection: 'row',
    gap: 2,
  },
  testimonialComment: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    lineHeight: 22,
    fontStyle: 'italic',
  },
  testimonialIndicators: {
    flexDirection: 'row',
    gap: 8,
  },
  testimonialIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Security Section
  securitySection: {
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 24,
    marginVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  securityHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  securityIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  securityTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  securitySubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
  securityFeatures: {
    gap: 16,
  },
  securityFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  securityFeatureText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },

  // Preview Section
  previewSection: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  previewContainer: {
    marginTop: 24,
    width: '100%',
    maxWidth: 350,
  },
  previewGradient: {
    borderRadius: 20,
    padding: 20,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: 250,
    borderRadius: 16,
  },
  previewOverlay: {
    position: 'absolute',
    top: 30,
    right: 30,
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  previewBadgeText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },

  // CTA Section
  ctaSection: {
    marginHorizontal: 20,
    borderRadius: 20,
    overflow: 'hidden',
    marginVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  ctaGradient: {
    padding: 32,
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 12,
  },
  ctaSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  ctaFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
  },
  ctaFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  ctaFeatureText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },

  // Floating Actions
  floatingActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  authButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  securityNoteText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
});