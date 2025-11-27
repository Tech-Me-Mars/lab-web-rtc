<template>
  <div class="space-y-4">
    <h2 class="text-xl font-bold text-gray-800 mb-4">📞 LINE Call Buttons</h2>

    <div class="grid gap-3">
      <!-- Voice Call -->
      <button
        @click="makeVoiceCall"
        class="block w-full px-6 py-4 bg-[#06C755] text-white font-semibold rounded-lg hover:bg-[#05b34c] transition-colors text-center"
      >
        🎤 Voice Call to {{ config.public.lineCallId }}
      </button>

      <!-- Video Call -->
      <button
        @click="makeVideoCall"
        class="block w-full px-6 py-4 bg-[#06C755] text-white font-semibold rounded-lg hover:bg-[#05b34c] transition-colors text-center"
      >
        📹 Video Call to {{ config.public.lineCallId }}
      </button>

      <!-- Official Account Call -->
      <button
        @click="callOfficialAccount"
        class="block w-full px-6 py-4 bg-[#00B900] text-white font-semibold rounded-lg hover:bg-[#00a000] transition-colors text-center"
      >
        🏢 Call Official Account
      </button>
    </div>

    <div
      class="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-gray-700"
    >
      <p class="font-semibold mb-2 text-blue-800">ℹ️ How it works:</p>
      <ul class="list-disc list-inside space-y-2 text-xs">
        <li>
          These buttons use
          <code class="bg-white px-1 rounded">line://call/</code> deep links
        </li>
        <li><strong>In LINE app:</strong> Opens call interface directly</li>
        <li>
          <strong>In browser:</strong> Prompts to open LINE app, then shows call
          history
        </li>
        <li>
          <strong>Note:</strong> You must be friends with the user to actually
          call them
        </li>
      </ul>
    </div>

    <div class="mt-4 p-4 bg-gray-100 rounded-lg text-sm text-gray-600">
      <p class="font-semibold mb-2">🔗 Deep Link URLs:</p>
      <ul class="list-disc list-inside space-y-1 text-xs break-all">
        <li>
          Voice:
          <code class="bg-white px-2 py-1 rounded">{{ voiceCallUrl }}</code>
        </li>
        <li>
          Video:
          <code class="bg-white px-2 py-1 rounded">{{ videoCallUrl }}</code>
        </li>
        <li>
          Official:
          <code class="bg-white px-2 py-1 rounded">{{ officialCallUrl }}</code>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig();
const { liff, openExternalWindow } = useLiff();

// LINE call deep link URLs
const voiceCallUrl = computed(() => `line://call/${config.public.lineCallId}`);
const videoCallUrl = computed(
  () => `line://call/${config.public.lineCallId}?video=1`
);
const officialCallUrl = computed(
  () => `line://call/${config.public.lineOfficialId}`
);

// Voice Call
const makeVoiceCall = () => {
  if (liff && liff.isInClient()) {
    // Inside LINE app - open directly
    liff.openWindow({
      url: voiceCallUrl.value,
      external: false,
    });
  } else {
    // In browser - open in new window/tab
    window.open(voiceCallUrl.value, "_blank");
  }
};

// Video Call
const makeVideoCall = () => {
  if (liff && liff.isInClient()) {
    // Inside LINE app - open directly
    liff.openWindow({
      url: videoCallUrl.value,
      external: false,
    });
  } else {
    // In browser - open in new window/tab
    window.open(videoCallUrl.value, "_blank");
  }
};

// Call Official Account
const callOfficialAccount = () => {
  if (liff && liff.isInClient()) {
    // Inside LINE app - open directly
    liff.openWindow({
      url: officialCallUrl.value,
      external: false,
    });
  } else {
    // In browser - open in new window/tab
    window.open(officialCallUrl.value, "_blank");
  }
};
</script>
