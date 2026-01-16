import { auth } from "../firebaseConfig";
import { UserProfile } from "../types";

// Firebase imports removed to prevent "no exported member" errors in current environment.
// All auth functions now default to Mock/Demo behavior.

export const loginWithSocial = async (providerName: 'GOOGLE' | 'FACEBOOK' | 'TWITTER'): Promise<UserProfile> => {
  // Always use Demo/Mock logic since real auth modules are unavailable
  console.log("Firebase Auth not configured. Using Mock Login.");
  
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  return {
    id: `mock_user_${Math.random().toString(36).substr(2, 9)}`,
    name: 'Demo Trader',
    email: `demo@${providerName.toLowerCase()}.com`,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${providerName}`,
    subscriptionTier: 'FREE',
    provider: providerName
  };
};

export const logoutUser = async (): Promise<void> => {
    // Mock logout - nothing to do for server side
    if (!auth) return; 
    try {
        console.log("Logged out from mock session");
    } catch (error) {
        console.error("Logout failed:", error);
    }
};

// This stays as a mock/backend call for now
export const upgradeUserSubscription = async (userId: string): Promise<boolean> => {
  try {
    const response = await fetch('/api/auth/upgrade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    
    if (!response.ok) throw new Error('Upgrade failed');
    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('Upgrade Error:', error);
    return false;
  }
};