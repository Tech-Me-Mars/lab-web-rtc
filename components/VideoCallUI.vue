<template>
  <div class="flex flex-col h-full">
    <!-- Video Grid -->
    <div class="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-900">
      <!-- Local Video -->
      <div class="relative bg-black rounded-lg overflow-hidden aspect-video">
        <video
          ref="localVideoRef"
          autoplay
          playsinline
          muted
          class="w-full h-full object-cover"
        ></video>
        <div
          class="absolute bottom-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm"
        >
          You {{ !isVideoEnabled ? "(camera off)" : "" }}
        </div>
      </div>

      <!-- Remote Video -->
      <div class="relative bg-gray-800 rounded-lg overflow-hidden aspect-video">
        <!-- Always render video element to ensure ref exists -->
        <video
          ref="remoteVideoRef"
          autoplay
          playsinline
          :class="[
            'w-full h-full object-cover',
            remoteStream ? 'visible' : 'invisible',
          ]"
        ></video>
        <!-- Waiting message overlay -->
        <div
          v-if="!remoteStream"
          class="absolute inset-0 flex items-center justify-center text-white text-center p-4"
        >
          <div>
            <div class="text-4xl mb-2">⏳</div>
            <p class="text-lg">Waiting for other participant...</p>
            <p class="text-sm text-gray-400 mt-2">
              Share the room link to invite someone
            </p>
          </div>
        </div>
        <!-- Remote user label -->
        <div
          v-if="remoteStream"
          class="absolute bottom-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm"
        >
          Remote User
        </div>
      </div>
    </div>

    <!-- Controls -->
    <div class="bg-gray-800 p-6">
      <div class="max-w-md mx-auto flex items-center justify-center gap-4">
        <!-- Toggle Video -->
        <button
          @click="toggleVideo"
          :class="[
            'p-4 rounded-full transition-colors',
            isVideoEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white',
          ]"
          title="Toggle Camera"
        >
          <svg
            v-if="isVideoEnabled"
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
          <svg
            v-else
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
            />
          </svg>
        </button>

        <!-- Toggle Audio -->
        <button
          @click="toggleAudio"
          :class="[
            'p-4 rounded-full transition-colors',
            isAudioEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white',
          ]"
          title="Toggle Microphone"
        >
          <svg
            v-if="isAudioEnabled"
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
            />
          </svg>
          <svg
            v-else
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
            />
          </svg>
        </button>

        <!-- Hang Up -->
        <button
          @click="onHangUp"
          class="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors"
          title="Hang Up"
        >
          <svg
            class="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z"
            />
          </svg>
        </button>
      </div>

      <!-- Status -->
      <div class="text-center mt-4">
        <p v-if="isConnecting" class="text-gray-400 text-sm">
          🔄 Connecting...
        </p>
        <p v-else-if="isConnected" class="text-green-400 text-sm">
          ✅ Connected
        </p>
        <p v-else class="text-gray-400 text-sm">⏳ Waiting to connect...</p>
      </div>

      <div v-if="error" class="text-center mt-2">
        <p class="text-red-400 text-sm">❌ {{ error }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
}

interface Emits {
  (e: "toggle-video"): void;
  (e: "toggle-audio"): void;
  (e: "hang-up"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const localVideoRef = ref<HTMLVideoElement | null>(null);
const remoteVideoRef = ref<HTMLVideoElement | null>(null);

// Set local stream
watch(
  () => props.localStream,
  (stream) => {
    if (localVideoRef.value && stream) {
      localVideoRef.value.srcObject = stream;
    }
  }
);

// Set remote stream
watch(
  () => props.remoteStream,
  (stream) => {
    console.log("🎬 Remote stream watch triggered:", {
      hasStream: !!stream,
      hasVideoRef: !!remoteVideoRef.value,
      trackCount: stream?.getTracks().length || 0,
    });

    if (stream && remoteVideoRef.value) {
      console.log(
        "✅ Setting remote video srcObject with",
        stream.getTracks().length,
        "tracks"
      );
      remoteVideoRef.value.srcObject = stream;

      // Force play in case autoplay is blocked
      remoteVideoRef.value
        .play()
        .then(() => {
          console.log("✅ Remote video playing");
        })
        .catch((e) => {
          console.error("❌ Remote video autoplay blocked:", e);
        });
    } else if (stream && !remoteVideoRef.value) {
      console.error("❌ Remote stream received but video ref not ready!");
    }
  },
  { immediate: true }
);

const toggleVideo = () => emit("toggle-video");
const toggleAudio = () => emit("toggle-audio");
const onHangUp = () => emit("hang-up");

// Set video sources on mount
onMounted(() => {
  if (localVideoRef.value && props.localStream) {
    localVideoRef.value.srcObject = props.localStream;
    localVideoRef.value
      .play()
      .catch((e) => console.warn("Local autoplay blocked:", e));
  }
  if (remoteVideoRef.value && props.remoteStream) {
    console.log("Mounting with remote stream");
    remoteVideoRef.value.srcObject = props.remoteStream;
    remoteVideoRef.value
      .play()
      .catch((e) => console.warn("Remote autoplay blocked:", e));
  }
});
</script>
