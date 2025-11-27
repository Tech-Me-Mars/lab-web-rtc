import type { Liff } from "@line/liff";

export interface LiffProfile {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
  email?: string;
}

export const useLiff = () => {
  const { $liff } = useNuxtApp();
  const liff = $liff as Liff | null;

  const isReady = computed(() => !!liff);
  const isLoggedIn = computed(() => {
    if (!liff) return false;
    return liff.isLoggedIn();
  });
  const isInClient = computed(() => {
    if (!liff) return false;
    return liff.isInClient();
  });

  /**
   * Login to LINE via LIFF
   */
  const login = async (redirectUri?: string) => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    if (liff.isLoggedIn()) {
      console.log("Already logged in");
      return;
    }

    try {
      // LINE browser doesn't support popup (subwindow), always use redirect
      const loginRedirect = redirectUri || window.location.href;
      liff.login({ redirectUri: loginRedirect });
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  };

  /**
   * Logout from LINE
   */
  const logout = () => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    try {
      liff.logout();
      console.log("Logged out successfully");
    } catch (error) {
      console.error("Logout failed:", error);
      throw error;
    }
  };

  /**
   * Get user profile
   */
  const getProfile = async (): Promise<LiffProfile | null> => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    if (!liff.isLoggedIn()) {
      throw new Error("User is not logged in");
    }

    try {
      const profile = await liff.getProfile();
      return profile;
    } catch (error) {
      console.error("Failed to get profile:", error);
      throw error;
    }
  };

  /**
   * Get ID Token (JWT)
   */
  const getIdToken = (): string | null => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    if (!liff.isLoggedIn()) {
      return null;
    }

    try {
      return liff.getIDToken();
    } catch (error) {
      console.error("Failed to get ID token:", error);
      return null;
    }
  };

  /**
   * Get decoded ID Token
   */
  const getDecodedIdToken = () => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    if (!liff.isLoggedIn()) {
      return null;
    }

    try {
      return liff.getDecodedIDToken();
    } catch (error) {
      console.error("Failed to get decoded ID token:", error);
      return null;
    }
  };

  /**
   * Ensure user is logged in, auto-login if not
   */
  const ensureLogin = async (redirectUri?: string) => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    if (!liff.isLoggedIn()) {
      console.log("User not logged in, initiating login...");
      // Always pass redirect URI to avoid subwindow error
      const loginRedirect = redirectUri || window.location.href;
      await login(loginRedirect);
    }
  };

  /**
   * Close LIFF window
   */
  const closeLiff = () => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    liff.closeWindow();
  };

  /**
   * Open URL in external browser
   */
  const openExternalWindow = (url: string) => {
    if (!liff) {
      throw new Error("LIFF is not initialized");
    }

    liff.openWindow({
      url,
      external: true,
    });
  };

  return {
    liff,
    isReady,
    isLoggedIn,
    isInClient,
    login,
    logout,
    getProfile,
    getIdToken,
    getDecodedIdToken,
    ensureLogin,
    closeLiff,
    openExternalWindow,
  };
};
