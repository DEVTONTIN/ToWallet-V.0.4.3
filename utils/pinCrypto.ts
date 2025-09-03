import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

interface PinHashResult {
  hash: string;
  salt: string;
}

class PinCrypto {
  // Générer un sel aléatoire
  private async generateSalt(): Promise<string> {
    try {
      if (Platform.OS === 'web') {
        // Pour le web, utiliser crypto.getRandomValues
        const array = new Uint8Array(32);
        crypto.getRandomValues(array);
        return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
      } else {
        // Pour mobile, utiliser expo-crypto
        const randomBytes = await Crypto.getRandomBytesAsync(32);
        return Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('');
      }
    } catch (error) {
      console.error('Erreur génération sel:', error);
      // Fallback avec Math.random (moins sécurisé mais fonctionnel)
      return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    }
  }

  // Hacher un PIN avec un sel
  async hashPin(pin: string): Promise<PinHashResult> {
    try {
      // Valider le PIN
      if (!this.isValidPin(pin)) {
        throw new Error('PIN invalide. Doit contenir exactement 4 chiffres.');
      }

      // Générer un sel unique
      const salt = await this.generateSalt();
      
      // Combiner PIN et sel
      const pinWithSalt = pin + salt;
      
      // Hacher avec SHA-256
      const hash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        pinWithSalt,
        { encoding: Crypto.CryptoEncoding.HEX }
      );

      return {
        hash,
        salt
      };
    } catch (error) {
      console.error('Erreur hachage PIN:', error);
      throw new Error('Impossible de sécuriser le code PIN');
    }
  }

  // Vérifier un PIN contre son hash
  async verifyPin(pin: string, storedHash: string, storedSalt: string): Promise<boolean> {
    try {
      // Valider le PIN
      if (!this.isValidPin(pin)) {
        return false;
      }

      // Recréer le hash avec le PIN fourni et le sel stocké
      const pinWithSalt = pin + storedSalt;
      const computedHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        pinWithSalt,
        { encoding: Crypto.CryptoEncoding.HEX }
      );

      // Comparaison sécurisée
      return this.secureCompare(computedHash, storedHash);
    } catch (error) {
      console.error('Erreur vérification PIN:', error);
      return false;
    }
  }

  // Validation du format PIN
  isValidPin(pin: string): boolean {
    // PIN doit être exactement 4 chiffres
    const pinRegex = /^\d{4}$/;
    return pinRegex.test(pin);
  }

  // Comparaison sécurisée pour éviter les attaques de timing
  private secureCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return result === 0;
  }

  // Générer un PIN aléatoire (pour les tests ou suggestions)
  generateRandomPin(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  // Valider la force du PIN (éviter les séquences évidentes)
  validatePinStrength(pin: string): { isStrong: boolean; message?: string } {
    if (!this.isValidPin(pin)) {
      return { isStrong: false, message: 'Le PIN doit contenir exactement 4 chiffres' };
    }

    // Vérifier les patterns faibles
    const weakPatterns = [
      '0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', // Répétitions
      '1234', '2345', '3456', '4567', '5678', '6789', // Séquences croissantes
      '9876', '8765', '7654', '6543', '5432', '4321', // Séquences décroissantes
      '0123', '1230', '2301', '3012', // Rotations de 0123
    ];

    if (weakPatterns.includes(pin)) {
      return { 
        isStrong: false, 
        message: 'Ce code PIN est trop prévisible. Choisissez une combinaison plus sécurisée.' 
      };
    }

    // Vérifier les dates communes (MMDD format)
    const commonDates = [
      '0101', '0214', '0317', '0401', '0704', '1031', '1225', '1231' // Nouvel An, St-Valentin, etc.
    ];

    if (commonDates.includes(pin)) {
      return { 
        isStrong: false, 
        message: 'Évitez d\'utiliser des dates communes comme code PIN.' 
      };
    }

    return { isStrong: true };
  }
}

export const pinCrypto = new PinCrypto();
export type { PinHashResult };