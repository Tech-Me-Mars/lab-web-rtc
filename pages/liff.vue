<template>
  <div
    class="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4"
  >
    <div class="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-800 mb-2">🚀 Nuxt LIFF Labs</h1>
        <p class="text-gray-600">LINE Login Integration Demo</p>
      </div>

      <!-- LIFF Status -->
      <div class="mb-6 p-4 bg-gray-50 rounded-lg">
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-semibold text-gray-700">LIFF Status:</span>
          <span
            :class="isReady ? 'text-green-600' : 'text-red-600'"
            class="text-sm font-bold"
          >
            {{ isReady ? "✅ Ready" : "⏳ Initializing..." }}
          </span>
        </div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-semibold text-gray-700">Logged In:</span>
          <span
            :class="isLoggedIn ? 'text-green-600' : 'text-gray-400'"
            class="text-sm font-bold"
          >
            {{ isLoggedIn ? "✅ Yes" : "❌ No" }}
          </span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-sm font-semibold text-gray-700">LINE Client:</span>
          <span
            :class="isInClient ? 'text-green-600' : 'text-gray-400'"
            class="text-sm font-bold"
          >
            {{ isInClient ? "✅ Yes" : "🌐 External Browser" }}
          </span>
        </div>
      </div>

      <!-- Login Button -->
      <div v-if="isReady && !isLoggedIn" class="mb-6">
        <LiffLoginButton />
      </div>

      <!-- Already Logged In -->
      <div v-if="isLoggedIn" class="mb-6">
        <div
          class="p-4 bg-green-50 border-2 border-green-200 rounded-lg text-center mb-4"
        >
          <p class="text-green-800 font-semibold">✅ You are logged in!</p>
        </div>
        <NuxtLink
          to="/profile"
          class="block w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-center"
        >
          View Profile →
        </NuxtLink>
      </div>

      <!-- Info -->
      <div class="mt-8 p-4 bg-blue-50 rounded-lg text-sm text-gray-700">
        <p class="font-semibold mb-2">ℹ️ About this demo:</p>
        <ul class="list-disc list-inside space-y-1 text-xs">
          <li>LIFF (LINE Front-end Framework) integration</li>
          <li>LINE Login with profile access</li>
          <li>Voice/Video call deep links</li>
          <li>Works in LINE app & external browsers</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Page meta
definePageMeta({
  name: "liff-home",
});

const { isReady, isLoggedIn, isInClient, ensureLogin } = useLiff();
const router = useRouter();

// Auto-login if not logged in (only in external browser)
onMounted(async () => {
  // Wait for LIFF to be ready
  await nextTick();

  if (isReady.value && !isLoggedIn.value && !isInClient.value) {
    console.log("External browser detected, auto-login...");
    try {
      await ensureLogin();
    } catch (error) {
      console.error("Auto-login failed:", error);
    }
  }

  // If already logged in, could auto-redirect to profile
  // Uncomment the following lines if you want auto-redirect:
  // if (isLoggedIn.value) {
  //   router.push('/profile')
  // }
});
</script>
