<template>
  <div class="space-y-4">
    <h2 class="text-xl font-bold text-gray-800 mb-4">
      📱 Test in LINE Browser (Not Recommended)
    </h2>

    <div
      class="p-4 bg-amber-50 border border-amber-300 rounded-lg text-sm text-gray-700"
    >
      <p class="font-semibold mb-2 text-amber-800">
        ⚠️ LINE Browser Requirements for WebRTC:
      </p>
      <ul class="list-disc list-inside space-y-2 text-xs">
        <li>
          <strong>Android:</strong> LIFF app must be set to "Full" screen size
          in LINE Developers Console
        </li>
        <li><strong>iOS:</strong> Requires iOS 14.3+ AND "Full" screen size</li>
        <li>
          <strong>Screen Size Check:</strong> Go to
          <a
            href="https://developers.line.biz/console/"
            target="_blank"
            class="underline font-semibold"
            >LINE Developers Console</a
          >
          → Select your channel → LIFF tab → Size setting must be "Full" (not
          "Compact" or "Tall")
        </li>
        <li>
          <strong>Permission Setting:</strong> In LINE app, tap action button
          (≡) → "Permission setting" to check camera/mic permissions
        </li>
        <li class="text-amber-900 font-semibold">
          For production: External browser is still recommended for reliability
        </li>
      </ul>
      <p class="mt-2 text-xs text-amber-700">
        📖
        <a
          href="https://developers.line.biz/en/docs/liff/overview/#screen-size"
          target="_blank"
          class="underline font-semibold"
          >LINE LIFF Docs - Screen Size Requirements</a
        >
      </p>
    </div>

    <button
      @click="startCallInLiff"
      :disabled="isStarting"
      class="w-full px-6 py-4 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-center"
    >
      <span v-if="isStarting">🔄 Checking requirements...</span>
      <span v-else>📱 Try LINE Browser (Requires "Full" Size)</span>
    </button>

    <div v-if="lastRoomUrl" class="p-4 bg-gray-50 rounded-lg">
      <p class="text-sm font-semibold text-gray-700 mb-2">Current room:</p>
      <p class="text-xs text-gray-600 break-all font-mono">
        {{ lastRoomUrl }}
      </p>
      <button
        @click="copyRoomLink"
        class="mt-2 text-xs text-blue-600 hover:text-blue-800 font-semibold"
      >
        📋 Copy Link
      </button>
      <span v-if="copied" class="ml-2 text-xs text-green-600">✓ Copied!</span>
    </div>

    <div v-if="error" class="p-4 bg-red-50 border border-red-200 rounded-lg">
      <p class="text-sm text-red-800">❌ {{ error }}</p>
    </div>

    <div
      v-if="warning"
      class="p-4 bg-amber-50 border border-amber-200 rounded-lg"
    >
      <p class="text-sm text-amber-800">⚠️ {{ warning }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { liff } = useLiff();
const router = useRouter();
const isStarting = ref(false);
const lastRoomUrl = ref<string | null>(null);
const error = ref<string | null>(null);
const warning = ref<string | null>(null);
const copied = ref(false);

// Generate random room ID
const generateRoomId = () => {
  return (
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
};

// Copy room link to clipboard
const copyRoomLink = async () => {
  if (!lastRoomUrl.value) return;

  try {
    await navigator.clipboard.writeText(lastRoomUrl.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch (err) {
    console.error("Failed to copy:", err);
  }
};

// Start call directly in LINE browser (no external browser)
const startCallInLiff = async () => {
  try {
    isStarting.value = true;
    error.value = null;
    warning.value = null;

    // Check if we're in LIFF context and get screen size
    if (liff && liff.isInClient()) {
      const context = liff.getContext();
      const viewType = context?.viewType; // 'compact', 'tall', or 'full'

      if (viewType !== "full") {
        error.value = `❌ WebRTC requires "Full" screen size. Current size: "${viewType}". Go to LINE Developers Console → LIFF tab → Change "Size" to "Full" and try again.`;
        isStarting.value = false;
        return;
      }

      warning.value = `⚠️ Running in LINE browser with "${viewType}" screen. WebRTC may work but external browser is recommended.`;
    }

    // Check if browser supports WebRTC
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      error.value =
        "❌ LINE browser doesn't support WebRTC API. Check: 1) LIFF screen size is 'Full' in LINE Developers Console, 2) LINE app is latest version, 3) Or use 'External Browser' button above.";
      isStarting.value = false;
      return;
    }

    const roomId = generateRoomId();
    const origin = window.location.origin;
    const callUrl = `${origin}/call/${roomId}?openExternalBrowser=0`;

    lastRoomUrl.value = callUrl;

    // Navigate directly to the call page (same browser/tab)
    await router.push(`/call/${roomId}?openExternalBrowser=0`);

    isStarting.value = false;
  } catch (err: any) {
    console.error("Error starting call in LIFF:", err);
    error.value = err.message || "Failed to start call in LINE browser";
    isStarting.value = false;
  }
};
</script>
