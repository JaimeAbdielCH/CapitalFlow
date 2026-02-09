import { auth } from "../firebaseConfig";
import { UserProfile } from "../types";

export const STORAGE_KEY_USER = 'capital_flow_user';

export const loginWithSocial = async (providerName: 'GOOGLE' | 'FACEBOOK' | 'TWITTER'): Promise<UserProfile> => {
  console.log("Firebase Auth not configured. Using Mock Login strategy.");
  
  // 1. Create the Fallback User immediately to ensure we have a valid object
  const fallbackUser: UserProfile = {
    id: 'user_1',
    name: 'Demo Trader',
    email: `demo@${providerName.toLowerCase()}.com`,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${providerName}`,
    subscriptionTier: 'HOBBYIST',
    provider: providerName,
    credits: 3,
    dailyBacktestsUsed: 0,
    maxDailyBacktests: 3
  };

  // 2. Simulate network delay for realism (shortened for better UX)
  await new Promise(resolve => setTimeout(resolve, 800));
  
  let user: UserProfile = fallbackUser;

  // 3. Attempt Backend Handshake (Optional)
  // If this fails, we strictly fall back to the client-side mock object.
  try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500); // Short timeout
      
      const res = await fetch('/api/auth/login', { 
          method: 'POST',
          signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (res.ok) {
          const data = await res.json();
          user = {
            id: data.id,
            name: data.name,
            email: `demo@${providerName.toLowerCase()}.com`,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${providerName}`,
            subscriptionTier: data.subscriptionTier,
            provider: providerName,
            credits: data.credits,
            dailyBacktestsUsed: data.dailyBacktestsUsed,
            maxDailyBacktests: data.maxDailyBacktests
          };
      }
  } catch (e) {
      console.warn("Backend unavailable or network error. Proceeding with offline mock session.", e);
      // Keep using fallbackUser
      user = fallbackUser;
  }

  // 4. Persist Session (Robustly)
  if (!auth) {
      try {
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
      } catch (storageError) {
          console.error("Failed to persist mock session to LocalStorage:", storageError);
          // We continue anyway so the user can log in for this session instance
      }
  }

  return user;
};

export const logoutUser = async (): Promise<void> => {
    if (!auth) {
         try {
            localStorage.removeItem(STORAGE_KEY_USER);
         } catch(e) {}
         console.log("Mock session cleared");
         return; 
    }
    try { console.log("Logged out"); } catch (error) {}
};

export const upgradeUserSubscription = async (userId: string, plan: string = 'TRADER'): Promise<boolean> => {
  let success = false;
  
  // Try Backend
  try {
    const response = await fetch('/api/auth/upgrade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, plan })
    });
    if (response.ok) {
        const data = await response.json();
        success = data.success;
    }
  } catch (error) {
    console.warn('Backend upgrade failed, falling back to local simulation');
  }

  // Mock / Local Fallback
  if (!auth) {
      try {
        const stored = localStorage.getItem(STORAGE_KEY_USER);
        if (stored) {
            const user = JSON.parse(stored);
            user.subscriptionTier = plan;
            localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
            success = true;
        }
      } catch (e) {}
  }

  return success;
};

export const buyCredits = async (userId: string, credits: number): Promise<boolean> => {
    let success = false;
    
    // Try Backend
    try {
      const response = await fetch('/api/auth/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, credits })
      });
      if (response.ok) success = true;
    } catch (e) {}

    // Mock / Local Fallback
    if (!auth) {
        try {
            const stored = localStorage.getItem(STORAGE_KEY_USER);
            if (stored) {
                const user = JSON.parse(stored);
                user.credits += credits;
                localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
                success = true;
            }
        } catch(e) {}
    }
    
    return success; // Return optimistic success for demo
};

export const syncUserData = async (): Promise<UserProfile | null> => {
    // If mock mode, try to get from local storage first for speed
    if (!auth) {
        const stored = localStorage.getItem(STORAGE_KEY_USER);
        if (stored) {
            try {
                const localUser = JSON.parse(stored);
                // Background sync attempt
                fetch('/api/auth/user').then(async (res) => {
                    if (res.ok) {
                        const data = await res.json();
                        const freshUser = { ...localUser, credits: data.credits, subscriptionTier: data.subscriptionTier };
                        if (JSON.stringify(freshUser) !== JSON.stringify(localUser)) {
                             localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(freshUser));
                        }
                    }
                }).catch(() => {});
                
                return localUser;
            } catch(e) {}
        }
    }

    // Direct backend fetch attempt
    try {
        const res = await fetch('/api/auth/user');
        if (!res.ok) return null;
        const data = await res.json();
        return {
            id: data.id,
            name: data.name,
            email: 'demo@google.com',
            subscriptionTier: data.subscriptionTier,
            provider: 'GOOGLE',
            credits: data.credits,
            dailyBacktestsUsed: data.dailyBacktestsUsed,
            maxDailyBacktests: data.maxDailyBacktests
        }
    } catch(e) { return null; }
}