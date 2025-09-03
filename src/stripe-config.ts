export interface StripeProduct {
  id: string;
  priceId: string;
  name: string;
  description: string;
  mode: 'payment' | 'subscription';
}

export const stripeProducts: StripeProduct[] = [
  {
    id: 'prod_SWbM8RC8R52Ljw',
    priceId: 'price_1RbY9lBQyP03v08ai6BCSsSf',
    name: 'Franc Numerique',
    description: 'Acheter directement des FRE avec vos EUROS',
    mode: 'payment',
  },
];

export const getProductById = (id: string): StripeProduct | undefined => {
  return stripeProducts.find(product => product.id === id);
};

export const getProductByPriceId = (priceId: string): StripeProduct | undefined => {
  return stripeProducts.find(product => product.priceId === priceId);
};