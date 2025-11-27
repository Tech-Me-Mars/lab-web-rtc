export default defineNuxtRouteMiddleware((to, from) => {
  // Only run on client side
  if (process.server) {
    return;
  }

  const { isLoggedIn, isReady } = useLiff();

  // Wait for LIFF to be ready
  if (!isReady.value) {
    console.log("LIFF not ready yet");
    return;
  }

  // Check if user is logged in
  if (!isLoggedIn.value) {
    console.log("Not logged in, redirecting to /liff");
    return navigateTo("/liff");
  }
});
