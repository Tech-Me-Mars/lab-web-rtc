<template>
  <div
    class="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4"
  >
    <div class="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8">
      <div class="text-center mb-8">
        <h1 class="text-4xl font-bold text-gray-800 mb-4">
          👥 Group Video Call
        </h1>
        <p class="text-gray-600 mb-2">
          Create or join a group video call with multiple people
        </p>
        <p class="text-sm text-gray-500">
          Support for 2+ participants simultaneously
        </p>
      </div>

      <!-- Quick Join Form -->
      <div
        class="mb-6 p-6 bg-gradient-to-r from-purple-100 to-blue-100 rounded-xl"
      >
        <h2 class="text-lg font-semibold text-gray-800 mb-4">🚀 Quick Join</h2>
        <div class="flex gap-2">
          <input
            v-model="roomIdInput"
            type="text"
            placeholder="Enter room code..."
            class="flex-1 px-4 py-3 border-2 border-purple-300 rounded-lg focus:outline-none focus:border-purple-500 transition-colors"
            @keyup.enter="joinRoom"
          />
          <button
            @click="joinRoom"
            :disabled="!roomIdInput.trim()"
            class="px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Join
          </button>
        </div>
      </div>

      <!-- Create New Room -->
      <div class="mb-6">
        <button
          @click="createRoom"
          class="w-full px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all shadow-lg hover:shadow-xl"
        >
          ✨ Create New Group Room
        </button>
      </div>

      <!-- Features -->
      <div class="p-6 bg-gray-50 rounded-lg">
        <h2 class="font-semibold text-gray-800 mb-3">Features:</h2>
        <ul class="text-sm text-gray-600 space-y-2">
          <li class="flex items-start gap-2">
            <span class="text-green-500 mt-0.5">✅</span>
            <span>Support for multiple participants (2+ people)</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-green-500 mt-0.5">✅</span>
            <span>Real-time video and audio streaming</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-green-500 mt-0.5">✅</span>
            <span>Shareable room links (Browser + LINE LIFF)</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-green-500 mt-0.5">✅</span>
            <span>Camera and microphone controls</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-green-500 mt-0.5">✅</span>
            <span>Responsive grid layout (adapts to participant count)</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-green-500 mt-0.5">✅</span>
            <span>Native share API for mobile devices</span>
          </li>
        </ul>
      </div>

      <!-- Back to Home -->
      <div class="mt-6 text-center">
        <NuxtLink
          to="/"
          class="text-purple-600 hover:text-purple-700 font-semibold transition-colors"
        >
          ← Back to Home
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const router = useRouter();
const roomIdInput = ref("");

// Create a new room with random ID
const createRoom = () => {
  const roomId = Math.random().toString(36).substring(2, 10);
  router.push(`/group/${roomId}`);
};

// Join existing room
const joinRoom = () => {
  const roomId = roomIdInput.value.trim();
  if (roomId) {
    router.push(`/group/${roomId}`);
  }
};

definePageMeta({
  name: "group-call",
});
</script>
