<template>
  <div class="h-screen bg-gray-900 flex flex-col">
    <!-- Header -->
    <div class="bg-gray-800 text-white px-4 py-3 shadow-lg">
      <div class="flex items-center justify-between mb-3">
        <div>
          <h1 class="text-lg font-bold">👥 Group Call</h1>
          <p class="text-xs text-gray-400">Room: {{ roomId }}</p>
          <p class="text-xs text-gray-500">
            Participants: {{ participantCount }}
          </p>
        </div>
      </div>

      <!-- Share Buttons -->
      <div class="flex flex-wrap gap-2">
        <!-- Copy Browser Link -->
        <button
          @click="copyBrowserLink"
          :class="[
            'flex-1 min-w-[140px] px-4 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2',
            copiedBrowser
              ? 'bg-green-600 hover:bg-green-700'
              : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg',
          ]"
        >
          <span class="text-base">{{ copiedBrowser ? "✅" : "📋" }}</span>
          <span>{{ copiedBrowser ? "Copied!" : "Copy Link" }}</span>
        </button>

        <!-- Copy LIFF Link -->
        <button
          @click="copyLiffLink"
          :class="[
            'flex-1 min-w-[140px] px-4 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2',
            copiedLiff
              ? 'bg-green-600 hover:bg-green-700'
              : 'bg-[#06C755] hover:bg-[#05b34c] hover:shadow-lg',
          ]"
        >
          <span class="text-base">{{ copiedLiff ? "✅" : "📱" }}</span>
          <span>{{ copiedLiff ? "Copied!" : "LINE Link" }}</span>
        </button>

        <!-- Native Share -->
        <button
          v-if="canShare"
          @click="shareLink"
          class="flex-1 min-w-[140px] px-4 py-2.5 bg-purple-600 hover:bg-purple-700 hover:shadow-lg rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2"
        >
          <span class="text-base">🔗</span>
          <span>Share</span>
        </button>
      </div>

      <!-- Share Success Message -->
      <div
        v-if="shareSuccess"
        class="mt-2 p-2 bg-green-900/50 border border-green-500 rounded-lg text-xs text-green-200 animate-fade-in"
      >
        ✅ {{ shareSuccessMessage }}
      </div>
    </div>

    <!-- Loading State -->
    <div
      v-if="isInitializing"
      class="flex-1 flex items-center justify-center text-white"
    >
      <div class="text-center">
        <div class="text-4xl mb-4">🔄</div>
        <p class="text-lg">Initializing group call...</p>
        <p class="text-sm text-gray-400 mt-2">
          Requesting camera and microphone access
        </p>
      </div>
    </div>

    <!-- Error State -->
    <div
      v-else-if="error"
      class="flex-1 flex items-center justify-center text-white overflow-y-auto"
    >
      <div class="text-center max-w-2xl px-4 py-8">
        <div class="text-4xl mb-4">❌</div>
        <p class="text-lg mb-2">Failed to initialize call</p>
        <p class="text-sm text-gray-400 mb-6">{{ error }}</p>

        <!-- Diagnostics -->
        <div class="mb-6">
          <WebRTCDiagnostics />
        </div>

        <button
          @click="retry"
          class="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors"
        >
          🔄 Retry
        </button>
      </div>
    </div>

    <!-- Group Call UI -->
    <div v-else class="flex-1 flex flex-col overflow-hidden">
      <!-- Video Grid -->
      <div class="flex-1 overflow-y-auto p-4 grid gap-4" :class="gridClass">
        <!-- Local Video -->
        <div class="relative bg-black rounded-lg overflow-hidden shadow-lg">
          <video
            v-if="localStream"
            ref="localVideoRef"
            autoplay
            playsinline
            muted
            class="w-full h-full object-cover mirror-video"
          />
          <div
            v-if="!isVideoEnabled"
            class="absolute inset-0 flex items-center justify-center bg-gray-800"
          >
            <div class="text-white text-center">
              <div class="text-4xl mb-2">📹</div>
              <p class="text-sm">Camera Off</p>
            </div>
          </div>
          <div
            class="absolute bottom-2 left-2 bg-black/70 px-3 py-1 rounded-full text-white text-xs font-semibold"
          >
            You
          </div>
        </div>

        <!-- Remote Videos -->
        <template v-for="[peerId, peer] in peersArray" :key="peerId">
          <RemoteVideoCard :peer-id="peerId" :peer="peer" />
        </template>
      </div>

      <!-- Controls -->
      <div class="bg-gray-800 p-4 flex justify-center items-center gap-4">
        <!-- Toggle Video -->
        <button
          @click="toggleVideo"
          :class="[
            'w-14 h-14 rounded-full font-semibold transition-all shadow-lg',
            isVideoEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white',
          ]"
        >
          <span class="text-2xl">{{ isVideoEnabled ? "📹" : "🚫" }}</span>
        </button>

        <!-- Toggle Audio -->
        <button
          @click="toggleAudio"
          :class="[
            'w-14 h-14 rounded-full font-semibold transition-all shadow-lg',
            isAudioEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white',
          ]"
        >
          <span class="text-2xl">{{ isAudioEnabled ? "🎤" : "🔇" }}</span>
        </button>

        <!-- Leave Call -->
        <button
          @click="handleLeaveCall"
          class="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold transition-all shadow-lg"
        >
          <span class="text-2xl">📞</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const config = useRuntimeConfig();

const roomId = computed(() => route.params.roomId as string);
const clientId = computed(() => Math.random().toString(36).substring(2, 15));

const isInitializing = ref(true);
const copiedBrowser = ref(false);
const copiedLiff = ref(false);
const shareSuccess = ref(false);
const shareSuccessMessage = ref("");
const canShare = ref(false);
const localVideoRef = ref<HTMLVideoElement | null>(null);

// Check if native share is available
onMounted(() => {
  canShare.value = typeof navigator !== "undefined" && !!navigator.share;
});

// Group WebRTC composable
const {
  localStream,
  peers,
  participantCount,
  isVideoEnabled,
  isAudioEnabled,
  isConnected,
  isConnecting,
  error,
  initCall,
  toggleVideo,
  toggleAudio,
  leaveCall,
} = useGroupWebRTC({
  roomId: roomId.value,
  clientId: clientId.value,
  signalingUrl: config.public.signalingUrl || "ws://localhost:8080/ws",
});

// Convert peers Map to array for v-for iteration
const peersArray = computed(() => Array.from(peers.value.entries()));

// Watch local stream and assign to video element
watch(localStream, (newStream) => {
  if (localVideoRef.value && newStream) {
    console.log("Assigning local stream to video element");
    localVideoRef.value.srcObject = newStream;
  }
});

// Also watch for video ref becoming available
watch(localVideoRef, (videoEl) => {
  if (videoEl && localStream.value) {
    console.log("Video element mounted, assigning local stream");
    videoEl.srcObject = localStream.value;
  }
});

// Dynamic grid layout based on participant count
const gridClass = computed(() => {
  const count = participantCount.value;
  if (count === 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-1 md:grid-cols-2";
  if (count <= 4) return "grid-cols-2";
  if (count <= 6) return "grid-cols-2 md:grid-cols-3";
  return "grid-cols-2 md:grid-cols-3 lg:grid-cols-4";
});

// Copy browser link to clipboard
const copyBrowserLink = async () => {
  const link = window.location.href;
  try {
    await navigator.clipboard.writeText(link);
    copiedBrowser.value = true;
    showShareSuccess("Browser link copied to clipboard!");
    setTimeout(() => {
      copiedBrowser.value = false;
    }, 2000);
  } catch (err) {
    console.error("Failed to copy browser link:", err);
    showShareSuccess("Failed to copy link", true);
  }
};

// Copy LIFF link to clipboard
const copyLiffLink = async () => {
  const liffUrl =
    config.public.liffUrl || "https://liff.line.me/2008574964-l498Ap71";
  const callPath = `/group/${roomId.value}`;
  const fullLiffLink = `${liffUrl}${callPath}`;

  try {
    await navigator.clipboard.writeText(fullLiffLink);
    copiedLiff.value = true;
    showShareSuccess("LINE LIFF link copied to clipboard!");
    setTimeout(() => {
      copiedLiff.value = false;
    }, 2000);
  } catch (err) {
    console.error("Failed to copy LIFF link:", err);
    showShareSuccess("Failed to copy LIFF link", true);
  }
};

// Native share API
const shareLink = async () => {
  const browserLink = window.location.href;
  const liffUrl =
    config.public.liffUrl || "https://liff.line.me/2008574964-l498Ap71";
  const callPath = `/group/${roomId.value}`;
  const liffLink = `${liffUrl}${callPath}`;

  try {
    await navigator.share({
      title: "👥 Join my Group Call",
      text: `Join my group video call in room: ${roomId.value}\n\nBrowser: ${browserLink}\n\nLINE: ${liffLink}`,
      url: browserLink,
    });
    showShareSuccess("Link shared successfully!");
  } catch (err: any) {
    if (err.name !== "AbortError") {
      console.error("Failed to share:", err);
    }
  }
};

// Show share success message
const showShareSuccess = (message: string, isError = false) => {
  shareSuccessMessage.value = message;
  shareSuccess.value = true;
  setTimeout(() => {
    shareSuccess.value = false;
  }, 3000);
};

// Handle leave call
const handleLeaveCall = () => {
  leaveCall();
  router.push("/group-call");
};

// Retry initialization
const retry = () => {
  isInitializing.value = true;
  error.value = null;
  initialize();
};

// Initialize call
const initialize = async () => {
  try {
    await initCall();
    isInitializing.value = false;
  } catch (err) {
    console.error("Initialization error:", err);
    isInitializing.value = false;
  }
};

// Initialize on mount
onMounted(() => {
  if (!roomId.value) {
    router.push("/group-call");
    return;
  }
  initialize();
});

definePageMeta({
  name: "group-call-room",
});
</script>

<style scoped>
.mirror-video {
  transform: scaleX(-1);
}
</style>
