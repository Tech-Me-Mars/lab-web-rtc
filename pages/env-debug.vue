<template>
  <div class="min-h-screen bg-gray-900 text-white p-8">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold mb-6">🔍 Environment Debug</h1>

      <!-- Runtime Config -->
      <div class="bg-gray-800 rounded-lg p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4 text-green-400">
          Runtime Config (Public)
        </h2>
        <pre class="bg-gray-900 p-4 rounded overflow-x-auto text-sm">{{
          JSON.stringify(runtimeConfig, null, 2)
        }}</pre>
      </div>

      <!-- LIFF Status -->
      <div class="bg-gray-800 rounded-lg p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4 text-blue-400">LIFF Status</h2>
        <div class="space-y-2 text-sm">
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">LIFF ID:</span>
            <span
              :class="runtimeConfig.liffId ? 'text-green-400' : 'text-red-400'"
            >
              {{ runtimeConfig.liffId || "❌ NOT SET" }}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">LIFF Ready:</span>
            <span :class="isReady ? 'text-green-400' : 'text-yellow-400'">
              {{ isReady ? "✅ Yes" : "⏳ Loading..." }}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">Logged In:</span>
            <span :class="isLoggedIn ? 'text-green-400' : 'text-gray-400'">
              {{ isLoggedIn ? "✅ Yes" : "❌ No" }}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">In LINE Client:</span>
            <span :class="isInClient ? 'text-green-400' : 'text-gray-400'">
              {{ isInClient ? "✅ Yes" : "🌐 External Browser" }}
            </span>
          </div>
        </div>
      </div>

      <!-- WebRTC Config -->
      <div class="bg-gray-800 rounded-lg p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4 text-purple-400">
          WebRTC Config
        </h2>
        <div class="space-y-2 text-sm">
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">Signaling URL:</span>
            <span
              :class="
                runtimeConfig.signalingUrl ? 'text-green-400' : 'text-red-400'
              "
            >
              {{ runtimeConfig.signalingUrl || "❌ NOT SET" }}
            </span>
          </div>
        </div>
      </div>

      <!-- LINE IDs -->
      <div class="bg-gray-800 rounded-lg p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4 text-yellow-400">LINE IDs</h2>
        <div class="space-y-2 text-sm">
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">Call ID:</span>
            <span class="text-gray-300">
              {{ runtimeConfig.lineCallId || "Not set" }}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">Official ID:</span>
            <span class="text-gray-300">
              {{ runtimeConfig.lineOfficialId || "Not set" }}
            </span>
          </div>
        </div>
      </div>

      <!-- Browser Info -->
      <div class="bg-gray-800 rounded-lg p-6 mb-6">
        <h2 class="text-xl font-semibold mb-4 text-orange-400">Browser Info</h2>
        <div class="space-y-2 text-sm">
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">User Agent:</span>
            <span class="text-gray-300 break-all">{{ userAgent }}</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-semibold w-32">LINE Browser:</span>
            <span :class="isLINEBrowser ? 'text-yellow-400' : 'text-green-400'">
              {{ isLINEBrowser ? "⚠️ Yes (Limited)" : "✅ No (Full Support)" }}
            </span>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-4">
        <NuxtLink
          to="/"
          class="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold"
        >
          ← Back to Home
        </NuxtLink>
        <button
          @click="copyToClipboard"
          class="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold"
        >
          📋 Copy Debug Info
        </button>
      </div>

      <!-- Copy Feedback -->
      <div
        v-if="copied"
        class="mt-4 p-4 bg-green-900 border border-green-600 rounded-lg text-sm"
      >
        ✅ Debug info copied to clipboard!
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";

definePageMeta({
  name: "env-debug",
});

const config = useRuntimeConfig();
const { isReady, isLoggedIn, isInClient } = useLiff();
const { isLINEBrowser: checkIsLINEBrowser } = useLINEBrowser();

const runtimeConfig = computed(() => config.public);
const userAgent = ref("");
const isLINEBrowser = ref(false);
const copied = ref(false);

onMounted(() => {
  userAgent.value = navigator.userAgent;
  isLINEBrowser.value = checkIsLINEBrowser();
});

const copyToClipboard = async () => {
  const debugInfo = {
    timestamp: new Date().toISOString(),
    runtimeConfig: runtimeConfig.value,
    liff: {
      isReady: isReady.value,
      isLoggedIn: isLoggedIn.value,
      isInClient: isInClient.value,
    },
    browser: {
      userAgent: userAgent.value,
      isLINEBrowser: isLINEBrowser.value,
    },
  };

  try {
    await navigator.clipboard.writeText(JSON.stringify(debugInfo, null, 2));
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 3000);
  } catch (error) {
    console.error("Failed to copy:", error);
  }
};
</script>
