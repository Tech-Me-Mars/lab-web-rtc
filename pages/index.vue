<template>
  <div
    class="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center p-4"
  >
    <div class="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8">
      <div class="text-center mb-8">
        <h1 class="text-4xl font-bold text-gray-800 mb-4">🚀 Nuxt LIFF Labs</h1>
        <p class="text-gray-600 mb-2">LINE Login + WebRTC Video Calling</p>
        <p class="text-sm text-gray-500">
          Built with Nuxt 4 + TypeScript + LIFF v2 + WebRTC
        </p>
      </div>

      <div class="grid gap-4 mb-8">
        <NuxtLink
          to="/liff"
          class="block px-8 py-4 bg-[#06C755] text-white font-semibold rounded-lg hover:bg-[#05b34c] transition-colors text-center"
        >
          🔐 LINE Login Demo →
        </NuxtLink>

        <NuxtLink
          to="/video-call"
          class="block px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-center"
        >
          📹 WebRTC Video Call (1-on-1) →
        </NuxtLink>

        <NuxtLink
          to="/group-call"
          class="block px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all shadow-lg text-center"
        >
          👥 WebRTC Group Call (2+ People) →
        </NuxtLink>

        <NuxtLink
          to="/multi-tab"
          class="block px-8 py-4 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors text-center"
        >
          📑 Multi-Tab Demo (LINE Browser) →
        </NuxtLink>
      </div>

      <!-- LINE Browser Detection -->
      <div
        v-if="inLINEBrowser"
        class="mb-4 p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg"
      >
        <div class="flex items-start gap-2 mb-3">
          <span class="text-2xl">⚠️</span>
          <div class="flex-1">
            <h3 class="font-semibold text-yellow-800 mb-1">
              LINE Browser Detected
            </h3>
            <div class="text-sm text-yellow-700 mb-2 space-y-1">
              <p>
                LIFF Status:
                <span class="font-semibold">{{
                  isReady ? "✅ Ready" : "⏳ Loading..."
                }}</span>
              </p>
              <p>
                Login Status:
                <span class="font-semibold">{{
                  isLoggedIn ? "✅ Logged In" : "❌ Not Logged In"
                }}</span>
              </p>
              <p>
                Camera Permission:
                <span class="font-semibold">{{ cameraPermission }}</span>
              </p>
            </div>
            <p class="text-xs text-yellow-600 mb-3">
              LINE's internal browser may block camera access for WebRTC. You
              can test the camera using QR scanner (uses liff.scanCodeV2) or
              open in external browser.
            </p>
          </div>
        </div>

        <!-- Login Required Notice -->
        <div
          v-if="!isLoggedIn"
          class="mb-3 p-3 bg-white border-2 border-yellow-400 rounded-lg"
        >
          <p class="text-sm font-semibold text-yellow-800 mb-1">
            🔐 Login Required
          </p>
          <p class="text-xs text-yellow-700 mb-2">
            QR scanner requires LIFF authentication. Please login first.
          </p>
          <NuxtLink
            to="/liff"
            class="block text-center px-4 py-2 bg-[#06C755] text-white text-sm font-semibold rounded hover:bg-[#05b34c] transition-colors"
          >
            Go to LINE Login →
          </NuxtLink>
        </div>

        <!-- QR Scanner Test Button -->
        <button
          @click="testQRScanner"
          :disabled="isScanning || !isLoggedIn"
          class="w-full px-4 py-3 bg-[#06C755] text-white font-semibold rounded-lg hover:bg-[#05b34c] transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <span v-if="isScanning">🔄 Opening Scanner...</span>
          <span v-else-if="!isLoggedIn">🔒 Login Required</span>
          <span v-else>📷 Test QR Scanner (LIFF Camera)</span>
        </button>

        <!-- QR Result -->
        <div
          v-if="qrResult"
          class="mt-3 p-3 bg-green-100 border border-green-300 rounded text-sm"
        >
          <p class="font-semibold text-green-800 mb-1">✅ Scan Result:</p>
          <p class="text-green-700 break-all">{{ qrResult }}</p>
        </div>

        <!-- QR Error -->
        <div
          v-if="qrError"
          class="mt-3 p-3 bg-red-100 border border-red-300 rounded text-sm"
        >
          <p class="font-semibold text-red-800 mb-1">❌ Error:</p>
          <p class="text-red-700">{{ qrError }}</p>
        </div>
      </div>

      <div class="p-4 bg-gray-50 rounded-lg">
        <h2 class="font-semibold text-gray-800 mb-2">Features:</h2>
        <ul class="text-sm text-gray-600 space-y-1">
          <li>✅ LINE LIFF login integration</li>
          <li>✅ User profile display</li>
          <li>✅ WebRTC 1-on-1 video calling</li>
          <li>✅ WebRTC group calls (2+ participants)</li>
          <li>✅ Open external browser from LINE app</li>
          <li>✅ Room-based calling with shareable links</li>
          <li>✅ Camera/Mic controls</li>
          <li>✅ LINE browser camera workaround (QR scanner test)</li>
          <li>✅ Multi-tab view (LINE browser minimization)</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";

// Page meta
definePageMeta({
  name: "home",
});

const { isLINEBrowser, isLIFFAvailable, openQRScanner, checkCameraPermission } =
  useLINEBrowser();
const { isReady, isLoggedIn, login } = useLiff();

const inLINEBrowser = ref(false);
const cameraPermission = ref<string>("unknown");
const qrResult = ref<string>("");
const qrError = ref<string>("");
const isScanning = ref(false);

onMounted(async () => {
  inLINEBrowser.value = isLINEBrowser();

  if (inLINEBrowser.value) {
    const permission = await checkCameraPermission();
    cameraPermission.value = permission;
  }
});

const testQRScanner = async () => {
  qrResult.value = "";
  qrError.value = "";

  // Check if LIFF is ready and user is logged in
  if (!isReady.value) {
    qrError.value = "LIFF is not initialized yet. Please wait...";
    return;
  }

  if (!isLoggedIn.value) {
    qrError.value = "Please login first via LINE Login Demo page";
    // Optionally trigger login
    setTimeout(() => {
      login(window.location.href);
    }, 2000);
    return;
  }

  isScanning.value = true;

  try {
    const result = await openQRScanner();

    if (result.cancelled) {
      qrError.value = "Scan cancelled by user";
    } else {
      qrResult.value = result.value || "No QR code detected";
    }
  } catch (error: any) {
    console.error("QR Scanner error:", error);
    qrError.value = error.message || "Failed to open QR scanner";
  } finally {
    isScanning.value = false;
  }
};
</script>
