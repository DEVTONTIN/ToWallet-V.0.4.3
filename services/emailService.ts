interface EmailVerificationResult {
  success: boolean;
  error?: string;
}

interface WalletCreationResult {
  success: boolean;
  wallet?: {
    address: string;
    mnemonic: string[];
    privateKey: string;
  };
  error?: string;
}

class EmailService {
  private verificationCodes: Map<string, { code: string; timestamp: number }> = new Map();
  private readonly CODE_EXPIRY_TIME = 10 * 60 * 1000; // 10 minutes

  // Send verification code to email
  async sendVerificationCode(email: string): Promise<EmailVerificationResult> {
    // Simulate API delay
    await this.delay(1000);

    try {
      // Generate 6-digit verification code
      const code = this.generateVerificationCode();
      
      // Store code with timestamp
      this.verificationCodes.set(email, {
        code,
        timestamp: Date.now()
      });

      // In a real implementation, send email via service like SendGrid, AWS SES, etc.
      console.log(`Verification code for ${email}: ${code}`);
      
      // For demo purposes, show the code in console
      // In production, this would be sent via email
      
      return { success: true };
    } catch (error) {
      console.error('Error sending verification code:', error);
      return { success: false, error: 'Failed to send verification email' };
    }
  }

  // Verify code and create wallet
  async verifyCodeAndCreateWallet(email: string, code: string): Promise<WalletCreationResult> {
    // Simulate API delay
    await this.delay(800);

    try {
      const storedData = this.verificationCodes.get(email);
      
      if (!storedData) {
        return { success: false, error: 'No verification code found for this email' };
      }

      // Check if code has expired
      const now = Date.now();
      if (now - storedData.timestamp > this.CODE_EXPIRY_TIME) {
        this.verificationCodes.delete(email);
        return { success: false, error: 'Verification code has expired' };
      }

      // Verify code
      if (storedData.code !== code) {
        return { success: false, error: 'Invalid verification code' };
      }

      // Code is valid, create wallet
      const wallet = await this.createEmailWallet(email);
      
      // Clean up verification code
      this.verificationCodes.delete(email);
      
      return { success: true, wallet };
    } catch (error) {
      console.error('Error verifying code and creating wallet:', error);
      return { success: false, error: 'Failed to create wallet' };
    }
  }

  // Create wallet associated with email
  private async createEmailWallet(email: string) {
    // Import wallet service class and instantiate it
    const WalletService = (await import('./walletService')).default;
    const walletService = new WalletService();
    
    // Generate mnemonic
    const mnemonic = await walletService.generateSeedPhrase();
    
    // Create wallet from mnemonic
    const walletData = await walletService.createWallet(mnemonic);
    
    // In a real implementation, you would:
    // 1. Store the wallet data securely on your backend
    // 2. Associate it with the email address
    // 3. Implement proper encryption and security measures
    // 4. Allow recovery via email verification
    
    return walletData;
  }

  // Check if email already has a wallet
  async checkEmailExists(email: string): Promise<boolean> {
    // Simulate API delay
    await this.delay(300);
    
    // In a real implementation, check your backend database
    // For demo purposes, return false (no existing wallets)
    return false;
  }

  // Recover wallet by email
  async recoverWalletByEmail(email: string, verificationCode: string): Promise<WalletCreationResult> {
    // Simulate API delay
    await this.delay(1000);
    
    // In a real implementation:
    // 1. Verify the code
    // 2. Retrieve the wallet data from your backend
    // 3. Return the wallet information
    
    return { success: false, error: 'Wallet recovery not implemented in demo' };
  }

  // Private helper methods
  private generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Validate email format
  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

export const emailService = new EmailService();