<template>
  <div class="p-4 bg-gray-50 rounded-lg space-y-3">
    <h3 class="font-bold text-gray-800">🔍 WebRTC Diagnostics</h3>

    <div class="space-y-2 text-sm">
      <!-- HTTPS Check -->
      <div class="flex items-start gap-2">
        <span v-if="isSecure" class="text-green-600">✅</span>
        <span v-else class="text-red-600">❌</span>
        <div>
          <strong>HTTPS:</strong>
          <span class="ml-1">{{ protocol }}</span>
          <p v-if="!isSecure" class="text-xs text-red-600 mt-1">
            Camera/mic requires HTTPS (or localhost). Deploy to Vercel/Netlify
            for HTTPS.
          </p>
        </div>
      </div>

      <!-- getUserMedia API Check -->
      <div class="flex items-start gap-2">
        <span v-if="hasGetUserMedia" class="text-green-600">✅</span>
        <span v-else class="text-red-600">❌</span>
        <div>
          <strong>getUserMedia API:</strong>
          <span class="ml-1">{{
            hasGetUserMedia ? "Supported" : "Not supported"
          }}</span>
          <p v-if="!hasGetUserMedia" class="text-xs text-red-600 mt-1">
            Your browser doesn't support camera/microphone access. Update to
            latest version.
          </p>
        </div>
      </div>

      <!-- WebRTC Support -->
      <div class="flex items-start gap-2">
        <span v-if="hasWebRTC" class="text-green-600">✅</span>
        <span v-else class="text-red-600">❌</span>
        <div>
          <strong>WebRTC:</strong>
          <span class="ml-1">{{
            hasWebRTC ? "Supported" : "Not supported"
          }}</span>
        </div>
      </div>

      <!-- Browser Info -->
      <div class="flex items-start gap-2">
        <span class="text-blue-600">ℹ️</span>
        <div>
          <strong>Browser:</strong>
          <span class="ml-1 text-xs">{{ userAgent }}</span>
        </div>
      </div>

      <!-- Camera Permission Status -->
      <div v-if="permissionStatus" class="flex items-start gap-2">
        <span v-if="permissionStatus === 'granted'" class="text-green-600"
          >✅</span
        >
        <span v-else-if="permissionStatus === 'denied'" class="text-red-600"
          >❌</span
        >
        <span v-else class="text-amber-600">⚠️</span>
        <div>
          <strong>Camera Permission:</strong>
          <span class="ml-1">{{ permissionStatus }}</span>
          <p
            v-if="permissionStatus === 'denied'"
            class="text-xs text-red-600 mt-1"
          >
            Permission blocked. Go to browser settings → Site permissions →
            Camera → Allow.
          </p>
        </div>
      </div>

      <!-- Test Button -->
      <button
        v-if="hasGetUserMedia && !testResult"
        @click="testCameraAccess"
        :disabled="isTesting"
        class="mt-2 px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {{ isTesting ? "Testing..." : "🎥 Test Camera Access" }}
      </button>

      <!-- Test Result -->
      <div v-if="testResult" class="mt-2 p-3 rounded" :class="testResultClass">
        <strong>Test Result:</strong>
        <p class="text-xs mt-1">{{ testResult }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const isBrowser = typeof window !== "undefined";
const protocol = ref("unknown");
const isSecure = computed(() => {
  if (!isBrowser) return false;
  return protocol.value === "https:" || window.location.hostname === "localhost";
});

const hasGetUserMedia = computed(() => {
  if (!isBrowser) return false;
  return !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;
});

const hasWebRTC = computed(() => {
  if (!isBrowser) return false;
  return typeof RTCPeerConnection !== "undefined" && !!RTCPeerConnection;
});

const userAgent = ref("Unknown");

const permissionStatus = ref<string | null>(null);
const isTesting = ref(false);
const testResult = ref<string | null>(null);

const testResultClass = computed(() => {
  if (testResult.value?.includes("✅")) {
    return "bg-green-50 border border-green-200 text-green-800";
  }
  return "bg-red-50 border border-red-200 text-red-800";
});

// Check camera permission on mount
onMounted(async () => {
  if (isBrowser) {
    protocol.value = window.location.protocol;
    userAgent.value = navigator.userAgent;
  }

  if (isBrowser && navigator.permissions && navigator.permissions.query) {
    try {
      const result = await navigator.permissions.query({
        name: "camera" as PermissionName,
      });
      permissionStatus.value = result.state;

      result.addEventListener("change", () => {
        permissionStatus.value = result.state;
      });
    } catch (err) {
      console.log("Permission query not supported:", err);
    }
  }
});

// Test camera access
const testCameraAccess = async () => {
  isTesting.value = true;
  testResult.value = null;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    // Success - stop tracks immediately
    stream.getTracks().forEach((track) => track.stop());

    testResult.value = "✅ Camera and microphone access successful!";

    // Update permission status
    if (permissionStatus.value !== "granted") {
      permissionStatus.value = "granted";
    }
  } catch (err: any) {
    console.error("Camera test failed:", err);

    if (err.name === "NotAllowedError") {
      testResult.value =
        "❌ Permission denied. Please allow camera/microphone access in browser settings.";
      permissionStatus.value = "denied";
    } else if (err.name === "NotFoundError") {
      testResult.value =
        "❌ No camera or microphone found. Please connect a device.";
    } else if (err.name === "NotReadableError") {
      testResult.value =
        "❌ Device is already in use by another application. Close other apps using camera/mic.";
    } else if (err.name === "SecurityError" || err.name === "TypeError") {
      testResult.value =
        "❌ Security error. Make sure site is using HTTPS or running on localhost.";
    } else {
      testResult.value = `❌ Error: ${err.message || "Unknown error"}`;
    }
  } finally {
    isTesting.value = false;
  }
};
</script>
