<template>
  <div class="relative bg-black rounded-lg overflow-hidden shadow-lg">
    <video
      v-if="peer.stream"
      ref="videoRef"
      autoplay
      playsinline
      class="w-full h-full object-cover"
    />
    <div
      v-else
      class="absolute inset-0 flex items-center justify-center bg-gray-800"
    >
      <div class="text-white text-center">
        <div class="text-4xl mb-2">👤</div>
        <p class="text-sm">Connecting...</p>
      </div>
    </div>
    <div
      class="absolute bottom-2 left-2 bg-black/70 px-3 py-1 rounded-full text-white text-xs font-semibold"
    >
      Participant {{ peerId.substring(0, 6) }}
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PeerConnection } from "~/composables/useGroupWebRTC";

const props = defineProps<{
  peerId: string;
  peer: PeerConnection;
}>();

const videoRef = ref<HTMLVideoElement | null>(null);

// Watch for stream changes and assign to video element
watch(
  () => props.peer.stream,
  (newStream) => {
    if (videoRef.value && newStream) {
      console.log(`Setting stream for peer ${props.peerId}:`, {
        streamId: newStream.id,
        tracks: newStream.getTracks().length,
        active: newStream.active,
      });
      videoRef.value.srcObject = newStream;
    }
  },
  { immediate: true }
);

// Also handle when videoRef becomes available
watch(videoRef, (videoElement) => {
  if (videoElement && props.peer.stream) {
    console.log(
      `Video element mounted for peer ${props.peerId}, setting stream`
    );
    videoElement.srcObject = props.peer.stream;
  }
});
</script>
