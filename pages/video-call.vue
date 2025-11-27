<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
    <div class="max-w-2xl mx-auto py-8">
      <!-- Header -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <div class="flex items-center justify-between mb-4">
          <h1 class="text-2xl font-bold text-gray-800">📹 WebRTC Video Call</h1>
          <NuxtLink
            to="/"
            class="text-blue-600 hover:text-blue-800 text-sm font-semibold"
          >
            ← Home
          </NuxtLink>
        </div>
        <p class="text-gray-600 text-sm">
          Start a video call that opens in an external browser (not LINE's
          internal browser)
        </p>
      </div>

      <!-- LINE Browser Warning -->
      <div
        v-if="inLINEBrowser"
        class="bg-red-50 border-2 border-red-300 rounded-2xl shadow-xl p-6 mb-6"
      >
        <div class="flex items-start gap-3">
          <span class="text-3xl">⚠️</span>
          <div class="flex-1">
            <h2 class="text-lg font-bold text-red-800 mb-2">
              LINE Browser Detected
            </h2>
            <p class="text-sm text-red-700 mb-2">
              <strong>Camera Permission Status:</strong> {{ cameraPermission }}
            </p>
            <p class="text-sm text-red-600 mb-3">
              LINE's internal browser blocks camera/microphone access for
              WebRTC. The video call may not work properly.
            </p>
            <div class="bg-white p-3 rounded-lg mb-3">
              <p class="text-xs font-semibold text-gray-700 mb-2">
                📱 Recommended Solutions:
              </p>
              <ol
                class="text-xs text-gray-600 space-y-1 list-decimal list-inside"
              >
                <li>
                  Use the "Open External Browser" button above to use your
                  phone's default browser
                </li>
                <li>
                  Or test camera access with the QR scanner on the home page
                </li>
                <li>Share the room link to open directly in Chrome/Safari</li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      <!-- LIFF Open External Component -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <LiffOpenExternal />
      </div>

      <!-- LIFF Internal Call Component (Experimental) -->
      <div class="bg-white rounded-2xl shadow-xl p-6">
        <LiffInternalCall />
      </div>

      <!-- Diagnostics Section -->
      <div class="mt-6 bg-white rounded-2xl shadow-xl p-6">
        <WebRTCDiagnostics />
      </div>

      <!-- Info Section -->
      <div class="mt-6 bg-white rounded-2xl shadow-xl p-6">
        <h2 class="text-lg font-bold text-gray-800 mb-3">
          🔧 Technical Details
        </h2>
        <div class="space-y-2 text-sm text-gray-600">
          <p><strong>WebRTC:</strong> Peer-to-peer video/audio streaming</p>
          <p>
            <strong>Signaling:</strong> Go WebSocket server for connection
            negotiation
          </p>
          <p>
            <strong>STUN:</strong> Google's public STUN servers for NAT
            traversal
          </p>
          <p>
            <strong>External Browser:</strong> Recommended because LINE's
            browser may block WebRTC
          </p>
          <p>
            <strong>LINE Internal Browser:</strong> Experimental - stays in LINE
            app but may have limitations
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";

definePageMeta({
  name: "video-call",
});

const { isLINEBrowser, checkCameraPermission } = useLINEBrowser();

const inLINEBrowser = ref(false);
const cameraPermission = ref<string>("unknown");

onMounted(async () => {
  inLINEBrowser.value = isLINEBrowser();

  if (inLINEBrowser.value) {
    const permission = await checkCameraPermission();
    cameraPermission.value = permission;
  }
});
</script>
