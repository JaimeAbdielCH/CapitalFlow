
// Keys for Local Storage
const STORAGE_KEY_VISIT = 'capital_flow_visited';
const STORAGE_KEY_ANON_ID = 'capital_flow_anon_id';
const STORAGE_KEY_CACHED_IP = 'capital_flow_cached_ip';
const STORAGE_KEY_BUILDER_TOUR = 'capital_flow_builder_tour_seen';

export interface AnonymousSession {
    isFirstVisit: boolean;
    anonymousId: string;
    ip?: string;
    email?: string; // Attempted retrieval from previous session storage
}

// Generate a simple UUID-like string for anonymous tracking
const generateUUID = (): string => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

export const checkFirstVisit = (): boolean => {
    const visited = localStorage.getItem(STORAGE_KEY_VISIT);
    return !visited;
};

export const markAsVisited = (): void => {
    localStorage.setItem(STORAGE_KEY_VISIT, 'true');
};

export const checkBuilderTourSeen = (): boolean => {
    return !!localStorage.getItem(STORAGE_KEY_BUILDER_TOUR);
};

export const markBuilderTourSeen = (): void => {
    localStorage.setItem(STORAGE_KEY_BUILDER_TOUR, 'true');
};

export const captureAnonymousSession = async (): Promise<AnonymousSession> => {
    let anonId = localStorage.getItem(STORAGE_KEY_ANON_ID);
    if (!anonId) {
        anonId = generateUUID();
        localStorage.setItem(STORAGE_KEY_ANON_ID, anonId);
    }

    const isFirstVisit = checkFirstVisit();
    
    // Attempt to retrieve IP (Cached to avoid spamming public APIs)
    let ip = localStorage.getItem(STORAGE_KEY_CACHED_IP) || undefined;
    
    if (!ip) {
        try {
            const res = await fetch('https://api.ipify.org?format=json');
            if (res.ok) {
                const data = await res.json();
                ip = data.ip;
                if(ip) localStorage.setItem(STORAGE_KEY_CACHED_IP, ip);
            }
        } catch (e) {
            console.warn("Could not fetch IP for anonymous tracking.");
        }
    }

    // Attempt to retrieve email from potentially saved previous session data
    // Note: We cannot read cookies from other domains or browser profile data due to security.
    // We can only read what WE have saved previously.
    // For this prototype, we check if a user object was ever saved in a different key.
    const savedUser = localStorage.getItem('capital_flow_user_data');
    let email: string | undefined = undefined;
    if (savedUser) {
        try {
            const parsed = JSON.parse(savedUser);
            email = parsed.email;
        } catch (e) {}
    }

    return {
        isFirstVisit,
        anonymousId: anonId,
        ip,
        email
    };
};
