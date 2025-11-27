<template>
  <div class="min-h-screen bg-gray-900 text-white p-8">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold mb-8">WebRTC Connection Diagnostics</h1>

      <!-- Room Selection -->
      <div class="mb-8 bg-gray-800 p-6 rounded-lg">
        <h2 class="text-xl font-semibold mb-4">Room Setup</h2>
        <div class="flex gap-4">
          <input
            v-model="roomId"
            type="text"
            placeholder="Enter room ID"
            class="flex-1 px-4 py-2 bg-gray-700 rounded-lg"
          />
          <button
            @click="joinRoom"
            :disabled="isConnecting || isConnected"
            class="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded-lg transition"
          >
            {{
              isConnected
                ? "Connected"
                : isConnecting
                ? "Joining..."
                : "Join Room"
            }}
          </button>
        </div>
      </div>

      <!-- Connection Status -->
      <div class="grid grid-cols-2 gap-4 mb-8">
        <!-- WebSocket Status -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-2">WebSocket</h3>
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-4 h-4 rounded-full',
                wsConnected ? 'bg-green-500' : 'bg-red-500',
              ]"
            ></div>
            <span>{{ wsConnected ? "Connected" : "Disconnected" }}</span>
          </div>
        </div>

        <!-- Peer Connection Status -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-2">Peer Connection</h3>
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-4 h-4 rounded-full',
                peerState === 'connected'
                  ? 'bg-green-500'
                  : peerState === 'connecting'
                  ? 'bg-yellow-500'
                  : peerState === 'failed'
                  ? 'bg-red-500'
                  : 'bg-gray-500',
              ]"
            ></div>
            <span>{{ peerState || "Not started" }}</span>
          </div>
        </div>

        <!-- ICE Connection Status -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-2">ICE Connection</h3>
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-4 h-4 rounded-full',
                iceState === 'connected'
                  ? 'bg-green-500'
                  : iceState === 'checking'
                  ? 'bg-yellow-500'
                  : iceState === 'failed'
                  ? 'bg-red-500'
                  : 'bg-gray-500',
              ]"
            ></div>
            <span>{{ iceState || "Not started" }}</span>
          </div>
        </div>

        <!-- ICE Gathering Status -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-2">ICE Gathering</h3>
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-4 h-4 rounded-full',
                iceGatheringState === 'complete'
                  ? 'bg-green-500'
                  : iceGatheringState === 'gathering'
                  ? 'bg-yellow-500'
                  : 'bg-gray-500',
              ]"
            ></div>
            <span>{{ iceGatheringState || "Not started" }}</span>
          </div>
        </div>
      </div>

      <!-- Tracks Info -->
      <div class="grid grid-cols-2 gap-4 mb-8">
        <!-- Local Tracks -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-4">Local Tracks</h3>
          <div class="space-y-2">
            <div
              v-for="track in localTracks"
              :key="track.id"
              class="flex items-center gap-2"
            >
              <div
                :class="[
                  'w-3 h-3 rounded-full',
                  track.enabled ? 'bg-green-500' : 'bg-red-500',
                ]"
              ></div>
              <span>{{ track.kind }} - {{ track.readyState }}</span>
            </div>
            <div v-if="localTracks.length === 0" class="text-gray-500">
              No tracks
            </div>
          </div>
        </div>

        <!-- Remote Tracks -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-4">Remote Tracks</h3>
          <div class="space-y-2">
            <div
              v-for="track in remoteTracks"
              :key="track.id"
              class="flex items-center gap-2"
            >
              <div
                :class="[
                  'w-3 h-3 rounded-full',
                  track.enabled ? 'bg-green-500' : 'bg-red-500',
                ]"
              ></div>
              <span>{{ track.kind }} - {{ track.readyState }}</span>
            </div>
            <div v-if="remoteTracks.length === 0" class="text-gray-500">
              No tracks
            </div>
          </div>
        </div>
      </div>

      <!-- ICE Candidates -->
      <div class="grid grid-cols-2 gap-4 mb-8">
        <!-- Local Candidates -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-4">Local ICE Candidates</h3>
          <div class="space-y-1 max-h-40 overflow-y-auto text-sm">
            <div v-for="(candidate, idx) in localCandidates" :key="idx">
              <span
                :class="[
                  'inline-block px-2 py-1 rounded',
                  candidate.type === 'host'
                    ? 'bg-blue-900'
                    : candidate.type === 'srflx'
                    ? 'bg-green-900'
                    : candidate.type === 'relay'
                    ? 'bg-purple-900'
                    : 'bg-gray-700',
                ]"
              >
                {{ candidate.type }}
              </span>
              {{ candidate.ip }}
            </div>
            <div v-if="localCandidates.length === 0" class="text-gray-500">
              No candidates yet
            </div>
          </div>
        </div>

        <!-- Remote Candidates -->
        <div class="bg-gray-800 p-6 rounded-lg">
          <h3 class="text-lg font-semibold mb-4">Remote ICE Candidates</h3>
          <div class="space-y-1 max-h-40 overflow-y-auto text-sm">
            <div v-for="(candidate, idx) in remoteCandidates" :key="idx">
              <span
                :class="[
                  'inline-block px-2 py-1 rounded',
                  candidate.type === 'host'
                    ? 'bg-blue-900'
                    : candidate.type === 'srflx'
                    ? 'bg-green-900'
                    : candidate.type === 'relay'
                    ? 'bg-purple-900'
                    : 'bg-gray-700',
                ]"
              >
                {{ candidate.type }}
              </span>
              {{ candidate.ip }}
            </div>
            <div v-if="remoteCandidates.length === 0" class="text-gray-500">
              No candidates yet
            </div>
          </div>
        </div>
      </div>

      <!-- Console Logs -->
      <div class="bg-gray-800 p-6 rounded-lg">
        <h3 class="text-lg font-semibold mb-4">Event Log</h3>
        <div class="space-y-1 max-h-96 overflow-y-auto text-sm font-mono">
          <div v-for="(log, idx) in logs" :key="idx" class="py-1">
            <span class="text-gray-500">{{ log.time }}</span>
            <span
              :class="[
                'ml-2',
                log.type === 'error'
                  ? 'text-red-400'
                  : log.type === 'success'
                  ? 'text-green-400'
                  : log.type === 'warning'
                  ? 'text-yellow-400'
                  : 'text-gray-300',
              ]"
            >
              {{ log.message }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";

const roomId = ref("debug-room-" + Math.random().toString(36).substr(2, 9));
const isConnecting = ref(false);
const isConnected = ref(false);

// Connection states
const wsConnected = ref(false);
const peerState = ref<string>("");
const iceState = ref<string>("");
const iceGatheringState = ref<string>("");

// Tracks
const localTracks = ref<any[]>([]);
const remoteTracks = ref<any[]>([]);

// ICE Candidates
const localCandidates = ref<any[]>([]);
const remoteCandidates = ref<any[]>([]);

// Logs
const logs = ref<{ time: string; type: string; message: string }[]>([]);

const addLog = (message: string, type: string = "info") => {
  const time = new Date().toLocaleTimeString();
  logs.value.push({ time, type, message });
  // Auto-scroll to bottom
  setTimeout(() => {
    const logContainer = document.querySelector(".space-y-1.max-h-96");
    if (logContainer) {
      logContainer.scrollTop = logContainer.scrollHeight;
    }
  }, 50);
};

// WebRTC references
let peerConnection: RTCPeerConnection | null = null;
let websocket: WebSocket | null = null;
let localStream: MediaStream | null = null;

const parseCandidate = (candidateStr: string) => {
  const parts = candidateStr.split(" ");
  const type = parts[7];
  const ip = parts[4];
  return { type, ip };
};

const joinRoom = async () => {
  try {
    isConnecting.value = true;
    addLog("🚀 Starting connection...", "info");

    // Get user media
    addLog("📷 Requesting camera/microphone access...", "info");
    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    localTracks.value = localStream.getTracks().map((track) => ({
      id: track.id,
      kind: track.kind,
      enabled: track.enabled,
      readyState: track.readyState,
    }));

    addLog(`✅ Got local media: ${localTracks.value.length} tracks`, "success");

    // Create peer connection
    peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        {
          urls: "turn:openrelay.metered.ca:80",
          username: "openrelayproject",
          credential: "openrelayproject",
        },
      ],
    });

    addLog("🔗 Created peer connection", "success");

    // Add tracks
    localStream.getTracks().forEach((track) => {
      peerConnection?.addTrack(track, localStream!);
    });

    addLog(
      `➕ Added ${localStream.getTracks().length} tracks to peer connection`,
      "info"
    );

    // Event listeners
    peerConnection.onconnectionstatechange = () => {
      peerState.value = peerConnection?.connectionState || "";
      addLog(`🔌 Peer state: ${peerState.value}`, "info");
    };

    peerConnection.oniceconnectionstatechange = () => {
      iceState.value = peerConnection?.iceConnectionState || "";
      addLog(`🧊 ICE state: ${iceState.value}`, "info");
    };

    peerConnection.onicegatheringstatechange = () => {
      iceGatheringState.value = peerConnection?.iceGatheringState || "";
      addLog(`🔍 ICE gathering: ${iceGatheringState.value}`, "info");
    };

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        const parsed = parseCandidate(event.candidate.candidate);
        localCandidates.value.push(parsed);
        addLog(`📤 Local ICE candidate: ${parsed.type}`, "info");

        // Send via websocket
        if (websocket?.readyState === WebSocket.OPEN) {
          websocket.send(
            JSON.stringify({
              type: "ice-candidate",
              roomId: roomId.value,
              senderId: "debug-client",
              data: event.candidate.toJSON(),
            })
          );
        }
      }
    };

    peerConnection.ontrack = (event) => {
      addLog(`🎥 Received remote track: ${event.track.kind}`, "success");
      remoteTracks.value = event.streams[0].getTracks().map((track) => ({
        id: track.id,
        kind: track.kind,
        enabled: track.enabled,
        readyState: track.readyState,
      }));
    };

    // Connect WebSocket
    const wsUrl = "wss://lab-production-6581.up.railway.app/ws";
    addLog(`🌐 Connecting to ${wsUrl}...`, "info");

    websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      wsConnected.value = true;
      addLog("✅ WebSocket connected", "success");

      // Join room
      websocket?.send(
        JSON.stringify({
          type: "join",
          roomId: roomId.value,
          clientId: "debug-client",
        })
      );
      addLog(`🚪 Joined room: ${roomId.value}`, "success");
      isConnected.value = true;
      isConnecting.value = false;
    };

    websocket.onclose = () => {
      wsConnected.value = false;
      addLog("❌ WebSocket disconnected", "error");
    };

    websocket.onerror = (error) => {
      addLog("❌ WebSocket error", "error");
      console.error("WebSocket error:", error);
    };

    websocket.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      addLog(`📥 Received: ${message.type}`, "info");

      switch (message.type) {
        case "user-joined":
          addLog(`👤 User joined: ${message.senderId}`, "info");
          // Create offer
          if (peerConnection) {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            websocket?.send(
              JSON.stringify({
                type: "offer",
                roomId: roomId.value,
                senderId: "debug-client",
                data: offer,
              })
            );
            addLog("📨 Sent offer", "success");
          }
          break;

        case "offer":
          if (peerConnection) {
            await peerConnection.setRemoteDescription(
              new RTCSessionDescription(message.data)
            );
            const answer = await peerConnection.createAnswer();
            await peerConnection.setLocalDescription(answer);
            websocket?.send(
              JSON.stringify({
                type: "answer",
                roomId: roomId.value,
                senderId: "debug-client",
                data: answer,
              })
            );
            addLog("📨 Sent answer", "success");
          }
          break;

        case "answer":
          if (peerConnection) {
            await peerConnection.setRemoteDescription(
              new RTCSessionDescription(message.data)
            );
            addLog("✅ Set remote description (answer)", "success");
          }
          break;

        case "ice-candidate":
          if (peerConnection) {
            await peerConnection.addIceCandidate(
              new RTCIceCandidate(message.data)
            );
            const parsed = parseCandidate(message.data.candidate);
            remoteCandidates.value.push(parsed);
            addLog(`📥 Remote ICE candidate: ${parsed.type}`, "info");
          }
          break;
      }
    };
  } catch (error: any) {
    addLog(`❌ Error: ${error.message}`, "error");
    console.error(error);
    isConnecting.value = false;
  }
};
</script>
