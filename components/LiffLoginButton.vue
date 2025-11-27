<template>
  <button
    @click="handleLogin"
    :disabled="loading || isLoggedIn"
    class="px-6 py-3 bg-[#06C755] text-white font-semibold rounded-lg hover:bg-[#05b34c] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
  >
    <span v-if="loading">Logging in...</span>
    <span v-else-if="isLoggedIn">Already Logged In</span>
    <span v-else>Login with LINE</span>
  </button>
</template>

<script setup lang="ts">
const { isLoggedIn, login } = useLiff();
const loading = ref(false);

const handleLogin = async () => {
  if (isLoggedIn.value) {
    console.log("Already logged in");
    return;
  }

  try {
    loading.value = true;
    await login();
  } catch (error) {
    console.error("Login failed:", error);
    alert("Login failed. Please try again.");
  } finally {
    loading.value = false;
  }
};
</script>
