import { PaymentMethod } from '../types';

export const getUserLocation = async (): Promise<{ country: string }> => {
  try {
    const response = await fetch('/api/payment/location');
    if (!response.ok) throw new Error('Location fetch failed');
    return await response.json();
  } catch (error) {
    console.warn("Location service failed, defaulting to US");
    return { country: 'US' };
  }
};

export const getStoredPaymentMethods = async (): Promise<PaymentMethod[]> => {
  try {
    const response = await fetch('/api/payment/methods');
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    return [];
  }
};

export const processPayment = async (amount: number, method: string, details?: any): Promise<{ success: boolean; message: string }> => {
  try {
    const response = await fetch('/api/payment/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, method, details })
    });

    if (!response.ok) throw new Error('Transaction failed');
    const data = await response.json();
    return { success: data.success, message: 'Transaction Approved' };
  } catch (error) {
    console.error("Payment Error:", error);
    throw error;
  }
}