<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-4">
    <div class="max-w-2xl mx-auto py-8">
      <!-- Header -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <div class="flex items-center justify-between mb-4">
          <h1 class="text-2xl font-bold text-gray-800">👤 LINE Profile</h1>
          <NuxtLink
            to="/liff"
            class="text-blue-600 hover:text-blue-800 text-sm font-semibold"
          >
            ← Back
          </NuxtLink>
        </div>
      </div>

      <!-- Loading State -->
      <div
        v-if="loading"
        class="bg-white rounded-2xl shadow-xl p-8 text-center"
      >
        <div class="animate-pulse">
          <div class="h-24 w-24 bg-gray-200 rounded-full mx-auto mb-4"></div>
          <div class="h-4 bg-gray-200 rounded w-3/4 mx-auto mb-2"></div>
          <div class="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
        </div>
        <p class="mt-4 text-gray-600">Loading profile...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="bg-white rounded-2xl shadow-xl p-8">
        <div class="text-center text-red-600">
          <p class="text-xl font-bold mb-2">❌ Error</p>
          <p class="text-sm">{{ error }}</p>
          <button
            @click="loadProfile"
            class="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>

      <!-- Profile Data -->
      <div v-else-if="profile" class="space-y-6">
        <!-- Profile Card -->
        <div class="bg-white rounded-2xl shadow-xl p-8">
          <div class="flex flex-col items-center mb-6">
            <img
              v-if="profile.pictureUrl"
              :src="profile.pictureUrl"
              :alt="profile.displayName"
              class="w-24 h-24 rounded-full border-4 border-green-500 mb-4"
            />
            <div
              v-else
              class="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center mb-4"
            >
              <span class="text-4xl">👤</span>
            </div>
            <h2 class="text-2xl font-bold text-gray-800">
              {{ profile.displayName }}
            </h2>
            <p
              v-if="profile.statusMessage"
              class="text-gray-600 text-sm mt-2 text-center"
            >
              "{{ profile.statusMessage }}"
            </p>
          </div>

          <!-- Profile Details -->
          <div class="space-y-3">
            <div class="p-3 bg-gray-50 rounded-lg">
              <span class="text-xs font-semibold text-gray-500 uppercase"
                >User ID</span
              >
              <p class="text-sm text-gray-800 font-mono break-all">
                {{ profile.userId }}
              </p>
            </div>
            <div v-if="profile.email" class="p-3 bg-gray-50 rounded-lg">
              <span class="text-xs font-semibold text-gray-500 uppercase"
                >Email</span
              >
              <p class="text-sm text-gray-800">{{ profile.email }}</p>
            </div>
          </div>
        </div>

        <!-- ID Token -->
        <div class="bg-white rounded-2xl shadow-xl p-6">
          <h3 class="text-lg font-bold text-gray-800 mb-3">🔑 ID Token</h3>
          <div class="p-3 bg-gray-50 rounded-lg">
            <p class="text-xs text-gray-800 font-mono break-all">
              {{ idToken || "No ID token available" }}
            </p>
          </div>
        </div>

        <!-- Call Buttons -->
        <div class="bg-white rounded-2xl shadow-xl p-6">
          <CallButtons />
        </div>

        <!-- Actions -->
        <div class="bg-white rounded-2xl shadow-xl p-6">
          <div class="grid grid-cols-2 gap-4">
            <button
              @click="loadProfile"
              class="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              🔄 Refresh
            </button>
            <button
              @click="handleLogout"
              class="px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
            >
              🚪 Logout
            </button>
          </div>
        </div>

        <!-- Debug Info -->
        <div class="bg-white rounded-2xl shadow-xl p-6">
          <h3 class="text-lg font-bold text-gray-800 mb-3">🐛 Debug Info</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-600">Is in LINE client:</span>
              <span class="font-semibold">{{ isInClient ? "Yes" : "No" }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">Is logged in:</span>
              <span class="font-semibold">{{ isLoggedIn ? "Yes" : "No" }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LiffProfile } from "~/composables/useLiff";

// Page meta
definePageMeta({
  name: "profile",
  middleware: "auth",
});

const { isLoggedIn, isInClient, getProfile, getIdToken, logout } = useLiff();
const router = useRouter();

const profile = ref<LiffProfile | null>(null);
const idToken = ref<string | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

// Load profile data
const loadProfile = async () => {
  loading.value = true;
  error.value = null;

  try {
    if (!isLoggedIn.value) {
      throw new Error("Not logged in");
    }

    profile.value = await getProfile();
    idToken.value = getIdToken();
  } catch (err: any) {
    error.value = err.message || "Failed to load profile";
    console.error("Profile load error:", err);
  } finally {
    loading.value = false;
  }
};

// Logout handler
const handleLogout = () => {
  try {
    logout();
    router.push("/liff");
  } catch (err) {
    console.error("Logout error:", err);
    alert("Failed to logout");
  }
};

// Load profile on mount
onMounted(async () => {
  // Wait a bit for LIFF to be ready
  await nextTick();

  if (!isLoggedIn.value) {
    console.log("Not logged in, redirecting...");
    router.push("/liff");
    return;
  }

  await loadProfile();
});
</script>
