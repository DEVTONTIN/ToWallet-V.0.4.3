interface Transaction {
  id: string;
  type: 'sent' | 'received';
  amount: number;
  address: string;
  timestamp: number;
  status: 'confirmed' | 'pending' | 'failed';
  hash?: string;
}

class TonService {
  private mockTransactions: Transaction[] = [
    {
      id: '1',
      type: 'received',
      amount: 12.5,
      address: 'EQDxyz123...abc789',
      timestamp: Date.now() - 3600000, // 1 hour ago
      status: 'confirmed',
      hash: 'abc123def456',
    },
    {
      id: '2',
      type: 'sent',
      amount: 5.2,
      address: 'EQAbc456...def123',
      timestamp: Date.now() - 7200000, // 2 hours ago
      status: 'confirmed',
      hash: 'def456ghi789',
    },
    {
      id: '3',
      type: 'received',
      amount: 25.0,
      address: 'EQGhi789...jkl012',
      timestamp: Date.now() - 86400000, // 1 day ago
      status: 'confirmed',
      hash: 'ghi789jkl012',
    },
  ];

  // Get wallet balance
  async getBalance(address: string): Promise<number> {
    // Simulate API delay
    await this.delay(500);
    
    // Return mock balance (in real implementation, query TON blockchain)
    return 47.83;
  }

  // Get transaction history
  async getTransactions(address: string, limit?: number): Promise<Transaction[]> {
    // Simulate API delay
    await this.delay(300);
    
    // Return mock transactions (in real implementation, query TON blockchain)
    const transactions = [...this.mockTransactions];
    
    if (limit) {
      return transactions.slice(0, limit);
    }
    
    return transactions;
  }

  // Send TON to address
  async sendTransaction(
    fromAddress: string,
    toAddress: string,
    amount: number,
    privateKey: string,
    comment?: string
  ): Promise<{ success: boolean; hash?: string; error?: string }> {
    // Simulate API delay
    await this.delay(1000);
    
    // Basic validation
    if (!this.isValidTonAddress(toAddress)) {
      return { success: false, error: 'Invalid TON address' };
    }
    
    if (amount <= 0) {
      return { success: false, error: 'Amount must be greater than 0' };
    }
    
    // Check if sender has enough balance
    const balance = await this.getBalance(fromAddress);
    if (amount > balance) {
      return { success: false, error: 'Insufficient balance' };
    }
    
    // Simulate transaction creation
    const hash = this.generateTransactionHash();
    
    // Add transaction to mock history
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type: 'sent',
      amount,
      address: toAddress,
      timestamp: Date.now(),
      status: 'pending',
      hash,
    };
    
    this.mockTransactions.unshift(newTransaction);
    
    // Simulate confirmation after delay
    setTimeout(() => {
      const tx = this.mockTransactions.find(t => t.hash === hash);
      if (tx) {
        tx.status = 'confirmed';
      }
    }, 3000);
    
    return { success: true, hash };
  }

  // Get transaction details
  async getTransaction(hash: string): Promise<Transaction | null> {
    // Simulate API delay
    await this.delay(200);
    
    return this.mockTransactions.find(tx => tx.hash === hash) || null;
  }

  // Validate TON address format
  isValidTonAddress(address: string): boolean {
    if (!address || address.length === 0) return false;
    
    // Nettoyer l'adresse
    const cleanAddress = address.trim();
    
    // Format EQ... (Raw format - 48 caractères)
    const rawFormatRegex = /^EQ[A-Za-z0-9_-]{46}$/;
    
    // Format UQ... (Bounceable format - 48 caractères)
    const bounceableFormatRegex = /^UQ[A-Za-z0-9_-]{46}$/;
    
    // Format 0:... (Workchain format)
    const workchainFormatRegex = /^0:[a-fA-F0-9]{64}$/;
    
    // Format -1:... (Masterchain format)
    const masterchainFormatRegex = /^-1:[a-fA-F0-9]{64}$/;
    
    // Vérifier tous les formats possibles
    return rawFormatRegex.test(cleanAddress) || 
           bounceableFormatRegex.test(cleanAddress) ||
           workchainFormatRegex.test(cleanAddress) ||
           masterchainFormatRegex.test(cleanAddress);
  }

  // Estimate transaction fee
  async estimateFee(toAddress: string, amount: number): Promise<number> {
    // Simulate API delay
    await this.delay(100);
    
    // Return mock fee (in real implementation, calculate based on network conditions)
    return 0.01; // ~0.01 TON fee
  }

  // Get current TON price in USD
  async getTonPrice(): Promise<number> {
    // Simulate API delay
    await this.delay(200);
    
    // Return mock price (in real implementation, fetch from price API)
    return 2.45; // $2.45 per TON
  }

  // Private helper methods
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateTransactionHash(): string {
    const chars = 'abcdef0123456789';
    let result = '';
    for (let i = 0; i < 64; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

export const tonService = new TonService();