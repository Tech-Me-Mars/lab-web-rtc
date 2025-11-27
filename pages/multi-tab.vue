<template>
  <div class="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4">
    <div class="max-w-4xl mx-auto py-8">
      <!-- Header -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <div class="flex items-center justify-between mb-4">
          <h1 class="text-2xl font-bold text-gray-800">
            📑 LIFF Multi-Tab Demo
          </h1>
          <NuxtLink
            to="/"
            class="text-blue-600 hover:text-blue-800 text-sm font-semibold"
          >
            ← Home
          </NuxtLink>
        </div>
        <p class="text-gray-600 text-sm mb-2">
          Open multiple tabs in LINE browser and switch between them
        </p>
        <p class="text-xs text-gray-500">
          Works in LINE iOS 12.18.0+ and Android 15.0.0+ (Full size LIFF only)
        </p>
      </div>

      <!-- Status -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <h2 class="text-lg font-bold text-gray-800 mb-4">📊 LIFF Status</h2>
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div class="p-3 bg-gray-50 rounded-lg">
            <p class="text-gray-600 mb-1">LIFF Ready</p>
            <p
              :class="isReady ? 'text-green-600' : 'text-yellow-600'"
              class="font-bold"
            >
              {{ isReady ? "✅ Yes" : "⏳ Loading..." }}
            </p>
          </div>
          <div class="p-3 bg-gray-50 rounded-lg">
            <p class="text-gray-600 mb-1">In LINE Client</p>
            <p
              :class="isInClient ? 'text-green-600' : 'text-gray-600'"
              class="font-bold"
            >
              {{ isInClient ? "✅ Yes" : "❌ No" }}
            </p>
          </div>
          <div class="p-3 bg-gray-50 rounded-lg">
            <p class="text-gray-600 mb-1">Logged In</p>
            <p
              :class="isLoggedIn ? 'text-green-600' : 'text-gray-600'"
              class="font-bold"
            >
              {{ isLoggedIn ? "✅ Yes" : "❌ No" }}
            </p>
          </div>
          <div class="p-3 bg-gray-50 rounded-lg">
            <p class="text-gray-600 mb-1">LINE Browser</p>
            <p
              :class="inLINEBrowser ? 'text-green-600' : 'text-gray-600'"
              class="font-bold"
            >
              {{ inLINEBrowser ? "✅ Yes" : "❌ No" }}
            </p>
          </div>
        </div>
      </div>

      <!-- Multi-Tab Feature Check -->
      <div
        v-if="!isInClient"
        class="bg-red-50 border-2 border-red-300 rounded-2xl shadow-xl p-6 mb-6"
      >
        <div class="flex items-start gap-3">
          <span class="text-3xl">⚠️</span>
          <div>
            <h2 class="text-lg font-bold text-red-800 mb-2">Not in LINE App</h2>
            <p class="text-sm text-red-700 mb-3">
              Multi-tab view is only available in LINE's internal browser (LIFF
              browser). Please open this page in LINE app.
            </p>
            <p class="text-xs text-red-600">
              Open:
              <code class="bg-white px-2 py-1 rounded"
                >https://liff.line.me/2008574964-l498Ap71</code
              >
            </p>
          </div>
        </div>
      </div>

      <!-- Demo Tabs -->
      <div v-if="isInClient" class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <h2 class="text-lg font-bold text-gray-800 mb-4">
          🔗 Open Multiple Tabs
        </h2>
        <p class="text-sm text-gray-600 mb-4">
          Click buttons below to open different pages in new tabs. You can
          minimize this tab and switch between them.
        </p>

        <div class="grid gap-3">
          <!-- Tab 1: Profile -->
          <button
            @click="openTab('/profile')"
            class="w-full px-6 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-left flex items-center justify-between"
          >
            <div>
              <p class="font-bold">👤 Profile Page</p>
              <p class="text-sm text-blue-100">View your LINE profile</p>
            </div>
            <span class="text-2xl">→</span>
          </button>

          <!-- Tab 2: Video Call -->
          <button
            @click="openTab('/video-call')"
            class="w-full px-6 py-4 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors text-left flex items-center justify-between"
          >
            <div>
              <p class="font-bold">📹 Video Call</p>
              <p class="text-sm text-purple-100">Open video call page</p>
            </div>
            <span class="text-2xl">→</span>
          </button>

          <!-- Tab 3: LIFF Demo -->
          <button
            @click="openTab('/liff')"
            class="w-full px-6 py-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors text-left flex items-center justify-between"
          >
            <div>
              <p class="font-bold">🔐 LIFF Demo</p>
              <p class="text-sm text-green-100">LINE login page</p>
            </div>
            <span class="text-2xl">→</span>
          </button>

          <!-- Tab 4: Debug -->
          <button
            @click="openTab('/env-debug')"
            class="w-full px-6 py-4 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-colors text-left flex items-center justify-between"
          >
            <div>
              <p class="font-bold">🔍 Debug Info</p>
              <p class="text-sm text-gray-100">Environment debug page</p>
            </div>
            <span class="text-2xl">→</span>
          </button>

          <!-- Tab 5: External URL -->
          <button
            @click="
              openExternalTab(
                'https://developers.line.biz/en/docs/liff/overview/'
              )
            "
            class="w-full px-6 py-4 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 transition-colors text-left flex items-center justify-between"
          >
            <div>
              <p class="font-bold">📚 LIFF Docs (External)</p>
              <p class="text-sm text-orange-100">
                Open LINE Developers documentation
              </p>
            </div>
            <span class="text-2xl">↗</span>
          </button>
        </div>

        <!-- Success Message -->
        <div
          v-if="successMessage"
          class="mt-4 p-4 bg-green-100 border border-green-300 rounded-lg"
        >
          <p class="text-sm text-green-800">{{ successMessage }}</p>
        </div>

        <!-- Error Message -->
        <div
          v-if="errorMessage"
          class="mt-4 p-4 bg-red-100 border border-red-300 rounded-lg"
        >
          <p class="text-sm text-red-800">{{ errorMessage }}</p>
        </div>
      </div>

      <!-- Instructions -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-6">
        <h2 class="text-lg font-bold text-gray-800 mb-4">📖 How to Use</h2>
        <div class="space-y-3 text-sm text-gray-700">
          <div class="flex items-start gap-3">
            <span class="text-xl">1️⃣</span>
            <div>
              <p class="font-semibold">Open in LINE</p>
              <p class="text-gray-600">
                Make sure you're viewing this page in LINE app
              </p>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <span class="text-xl">2️⃣</span>
            <div>
              <p class="font-semibold">Click a button</p>
              <p class="text-gray-600">
                Each button opens a new tab in LINE browser
              </p>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <span class="text-xl">3️⃣</span>
            <div>
              <p class="font-semibold">Minimize this tab</p>
              <p class="text-gray-600">
                Swipe down or tap action button → "Minimize browser"
              </p>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <span class="text-xl">4️⃣</span>
            <div>
              <p class="font-semibold">Switch between tabs</p>
              <p class="text-gray-600">
                Tap the floating icon to maximize any tab
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Requirements -->
      <div class="bg-blue-50 rounded-2xl shadow-xl p-6">
        <h2 class="text-lg font-bold text-blue-800 mb-4">✅ Requirements</h2>
        <ul class="space-y-2 text-sm text-blue-700">
          <li class="flex items-start gap-2">
            <span>•</span>
            <span>LINE iOS 12.18.0+ or LINE Android 15.0.0+</span>
          </li>
          <li class="flex items-start gap-2">
            <span>•</span>
            <span>LIFF app size must be <strong>"Full"</strong></span>
          </li>
          <li class="flex items-start gap-2">
            <span>•</span>
            <span>chat_message.write scope must be <strong>OFF</strong></span>
          </li>
          <li class="flex items-start gap-2">
            <span>•</span>
            <span>Android: "Display over other apps" permission enabled</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";

definePageMeta({
  name: "multi-tab",
});

const { isReady, isLoggedIn, isInClient, liff } = useLiff();
const { isLINEBrowser } = useLINEBrowser();

const inLINEBrowser = ref(false);
const successMessage = ref("");
const errorMessage = ref("");

onMounted(() => {
  inLINEBrowser.value = isLINEBrowser();
});

/**
 * Open internal page in new tab
 */
const openTab = (path: string) => {
  successMessage.value = "";
  errorMessage.value = "";

  if (!liff) {
    errorMessage.value = "LIFF is not initialized";
    return;
  }

  if (!isInClient.value) {
    errorMessage.value = "Multi-tab is only available in LINE app";
    return;
  }

  try {
    // Get full URL
    const baseUrl = window.location.origin;
    const fullUrl = `${baseUrl}${path}`;

    // Open in LIFF browser (new tab)
    liff.openWindow({
      url: fullUrl,
      external: false, // Open in LIFF browser (not external browser)
    });

    successMessage.value = `Opening ${path} in new tab... You can now minimize this tab and switch between them!`;

    // Clear message after 5 seconds
    setTimeout(() => {
      successMessage.value = "";
    }, 5000);
  } catch (error: any) {
    console.error("Failed to open tab:", error);
    errorMessage.value = `Failed to open tab: ${error.message}`;
  }
};

/**
 * Open external URL in new tab
 */
const openExternalTab = (url: string) => {
  successMessage.value = "";
  errorMessage.value = "";

  if (!liff) {
    errorMessage.value = "LIFF is not initialized";
    return;
  }

  if (!isInClient.value) {
    errorMessage.value = "Multi-tab is only available in LINE app";
    return;
  }

  try {
    // Open external URL in LIFF browser
    liff.openWindow({
      url: url,
      external: false, // Still in LIFF browser
    });

    successMessage.value = "Opening external page in new tab...";

    setTimeout(() => {
      successMessage.value = "";
    }, 5000);
  } catch (error: any) {
    console.error("Failed to open external tab:", error);
    errorMessage.value = `Failed to open tab: ${error.message}`;
  }
};
</script>
