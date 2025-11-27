/**
 * composables/useLINEBrowser.ts
 * Detect LINE browser and handle camera workarounds
 */

export const useLINEBrowser = () => {
  /**
   * Check if running in LINE's internal browser
   */
  const isLINEBrowser = (): boolean => {
    if (typeof window === "undefined") return false;

    const ua = window.navigator.userAgent.toLowerCase();
    return ua.includes("line/") || ua.includes("line-lite/");
  };

  /**
   * Check if LIFF is available
   */
  const isLIFFAvailable = (): boolean => {
    return (
      typeof window !== "undefined" &&
      typeof (window as any).liff !== "undefined"
    );
  };

  /**
   * Open QR code scanner using LIFF
   * Note: Only works in LIFF "Full" size (not Tall, Compact)
   */
  const openQRScanner = async (): Promise<{
    value: string;
    cancelled: boolean;
  }> => {
    if (!isLIFFAvailable()) {
      throw new Error("LIFF is not initialized");
    }

    const liff = (window as any).liff;

    // Check if user is logged in (required for scanCodeV2)
    if (!liff.isLoggedIn()) {
      throw new Error(
        "Please login first. QR scanner requires LIFF authentication."
      );
    }

    // Check if liff.scanCodeV2 is available
    if (!liff.scanCodeV2) {
      throw new Error(
        'scanCodeV2 is not available. Make sure your LIFF app is set to "Full" size.'
      );
    }

    try {
      // Open QR scanner
      const result = await liff.scanCodeV2();

      return {
        value: result.value || "",
        cancelled: false,
      };
    } catch (error: any) {
      // User cancelled or error occurred
      if (error.code === "EXCEPTION" && error.message === "CANCEL") {
        return {
          value: "",
          cancelled: true,
        };
      }

      throw error;
    }
  };

  /**
   * Check camera permission status (browser API)
   */
  const checkCameraPermission = async (): Promise<
    PermissionState | "unknown"
  > => {
    try {
      if (!navigator.permissions) return "unknown";

      const result = await navigator.permissions.query({
        name: "camera" as PermissionName,
      });
      return result.state;
    } catch (error) {
      console.error("Error checking camera permission:", error);
      return "unknown";
    }
  };

  /**
   * Request camera permission (fallback attempt)
   */
  const requestCameraPermission = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      // Success - stop tracks immediately
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch (error) {
      console.error("Camera permission denied:", error);
      return false;
    }
  };

  return {
    isLINEBrowser,
    isLIFFAvailable,
    openQRScanner,
    checkCameraPermission,
    requestCameraPermission,
  };
};
