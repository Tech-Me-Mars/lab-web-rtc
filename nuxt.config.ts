// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2024-11-01",
  devtools: { enabled: true },

  modules: ["@nuxtjs/tailwindcss"],

  css: ["~/assets/css/main.css"],

  typescript: {
    strict: true,
    typeCheck: false,
  },

  runtimeConfig: {
    public: {
      liffId: process.env.NUXT_PUBLIC_LIFF_ID || "",
      liffUrl: process.env.NUXT_PUBLIC_LIFF_URL || "",
      lineCallId: process.env.NUXT_PUBLIC_LINE_CALL_ID || "",
      lineOfficialId: process.env.NUXT_PUBLIC_LINE_OFFICIAL_ID || "",
      signalingUrl:
        process.env.NUXT_PUBLIC_SIGNALING_URL || "ws://localhost:8080/ws",
    },
  },

  // Allow additional hosts (e.g. ngrok tunnels) for the Vite dev server
  vite: {
    server: {
      // whitelist host used by the user's ngrok tunnel
      allowedHosts: ["unique-internally-ewe.ngrok-free.app"],
      // Override HMR websocket port to avoid "port already in use" errors
      hmr: {
        port: 24679,
      },
      // Also set websocket server port explicitly (some environments use ws)
      ws: {
        port: 24679,
      },
    },
  },

  app: {
    head: {
      title: "Nuxt LIFF Labs",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
      ],
    },
  },
});
