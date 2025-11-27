import type { Liff } from "@line/liff";

export default defineNuxtPlugin(async () => {
  // Only run on client side
  if (process.server) {
    return {
      provide: {
        liff: null,
      },
    };
  }

  const config = useRuntimeConfig();
  const liffId = config.public.liffId;

  if (!liffId) {
    console.error("LIFF ID is not configured");
    return {
      provide: {
        liff: null,
      },
    };
  }

  try {
    // Dynamically import LIFF only on client
    const liffModule = await import("@line/liff");
    const liff: Liff = liffModule.default;

    // Initialize LIFF
    await liff.init({ liffId });

    console.log("✅ LIFF initialized successfully");
    console.log("LIFF isLoggedIn:", liff.isLoggedIn());
    console.log("LIFF isInClient:", liff.isInClient());

    return {
      provide: {
        liff,
      },
    };
  } catch (error) {
    console.error("❌ LIFF initialization failed:", error);
    return {
      provide: {
        liff: null,
      },
    };
  }
});
