import * as Clipboard from 'expo-clipboard';
import { Platform } from 'react-native';

class ClipboardService {
  // Copy text to clipboard
  async copyToClipboard(text: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        // For web platform
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          // Fallback for non-secure contexts
          const textArea = document.createElement('textarea');
          textArea.value = text;
          textArea.style.position = 'fixed';
          textArea.style.left = '-999999px';
          textArea.style.top = '-999999px';
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          document.execCommand('copy');
          textArea.remove();
        }
      } else {
        // For mobile platforms
        await Clipboard.setStringAsync(text);
      }
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      throw error;
    }
  }

  // Get text from clipboard
  async getFromClipboard(): Promise<string> {
    try {
      if (Platform.OS === 'web') {
        // For web platform
        if (navigator.clipboard && window.isSecureContext) {
          return await navigator.clipboard.readText();
        } else {
          // Web fallback - cannot read clipboard in non-secure contexts
          return '';
        }
      } else {
        // For mobile platforms
        return await Clipboard.getStringAsync();
      }
    } catch (error) {
      console.error('Failed to read from clipboard:', error);
      return '';
    }
  }

  // Check if clipboard contains TON address
  async hasTonAddress(): Promise<boolean> {
    try {
      const clipboardContent = await this.getFromClipboard();
      const tonAddressRegex = /^EQ[A-Za-z0-9_-]{46}$/;
      return tonAddressRegex.test(clipboardContent.trim());
    } catch (error) {
      return false;
    }
  }

  // Check if clipboard has content
  async hasContent(): Promise<boolean> {
    try {
      const content = await this.getFromClipboard();
      return content.length > 0;
    } catch (error) {
      return false;
    }
  }
}

export const clipboardService = new ClipboardService();