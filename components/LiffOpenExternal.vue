<template>
  <div class="space-y-4">
    <h2 class="text-xl font-bold text-gray-800 mb-4">📞 Start Video Call</h2>

    <div
      class="p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-gray-700"
    >
      <p class="font-semibold mb-2 text-blue-800">ℹ️ How it works:</p>
      <ul class="list-disc list-inside space-y-2 text-xs">
        <li>Click the button below to start a video call</li>
        <li>A unique room will be created</li>
        <li>The call will open in an external browser (not LINE's browser)</li>
        <li>Share the room link with others to join the call</li>
        <li>WebRTC works peer-to-peer with camera and microphone</li>
      </ul>
    </div>

    <button
      @click="startCall"
      :disabled="isOpening"
      class="w-full px-6 py-4 bg-[#06C755] text-white font-semibold rounded-lg hover:bg-[#05b34c] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-center"
    >
      <span v-if="isOpening">🔄 Opening external browser...</span>
      <span v-else>🎥 Start Video Call in Browser</span>
    </button>

    <div v-if="lastRoomUrl" class="p-4 bg-gray-50 rounded-lg">
      <p class="text-sm font-semibold text-gray-700 mb-2">Last created room:</p>
      <a
        :href="lastRoomUrl"
        target="_blank"
        class="text-xs text-blue-600 hover:text-blue-800 break-all underline"
      >
        {{ lastRoomUrl }}
      </a>
    </div>

    <div v-if="error" class="p-4 bg-red-50 border border-red-200 rounded-lg">
      <p class="text-sm text-red-800">❌ {{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { liff } = useLiff();
const isOpening = ref(false);
const lastRoomUrl = ref<string | null>(null);
const error = ref<string | null>(null);

// Generate random room ID
const generateRoomId = () => {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
};

// Start call in external browser
const startCall = () => {
  try {
    isOpening.value = true;
    error.value = null;

    const roomId = generateRoomId();
    const origin = window.location.origin;
    const callUrl = `${origin}/call/${roomId}?openExternalBrowser=1`;

    lastRoomUrl.value = callUrl;

    if (liff && liff.isInClient()) {
      // Inside LINE app - open in external browser
      liff.openWindow({
        url: callUrl,
        external: true,
      });
    } else {
      // Already in external browser - just navigate
      window.open(callUrl, "_blank");
    }

    // Reset opening state after a delay
    setTimeout(() => {
      isOpening.value = false;
    }, 2000);
  } catch (err: any) {
    console.error("Error starting call:", err);
    error.value = err.message || "Failed to start call";
    isOpening.value = false;
  }
};
</script>
