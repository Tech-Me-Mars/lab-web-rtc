import { ref, computed, onUnmounted } from "vue";

export interface WebRTCConfig {
  roomId: string;
  clientId: string;
  signalingUrl: string;
}

export interface MediaStreamState {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
}

export const useWebRTC = (config: WebRTCConfig) => {
  const localStream = ref<MediaStream | null>(null);
  const remoteStream = ref<MediaStream | null>(null);
  const isVideoEnabled = ref(true);
  const isAudioEnabled = ref(true);
  const isConnected = ref(false);
  const isConnecting = ref(false);
  const error = ref<string | null>(null);

  let peerConnection: RTCPeerConnection | null = null;
  let websocket: WebSocket | null = null;
  let pendingRemoteCandidates: RTCIceCandidateInit[] = [];
  let pendingLocalCandidates: RTCIceCandidateInit[] = [];
  let pendingOffer: RTCSessionDescriptionInit | null = null;
  let reconnecting = false;
  let wsReconnectAttempts = 0;
  const maxWsReconnectAttempts = 5;
  let intentionalClose = false;
  let isCreatingOffer = false;
  let isInitializing = false;
  let iceCheckingTimeout: ReturnType<typeof setTimeout> | null = null;
  let connectionStuckTimeout: ReturnType<typeof setTimeout> | null = null;

  const rtcConfig: RTCConfiguration = {
    iceServers: [
      // STUN servers (for discovering public IP)
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },

      // Free public TURN servers (for relaying when direct connection fails)
      // Note: These are public and may be unreliable. For production, use a dedicated TURN service.
      {
        urls: "turn:openrelay.metered.ca:80",
        username: "openrelayproject",
        credential: "openrelayproject",
      },
      {
        urls: "turn:openrelay.metered.ca:443",
        username: "openrelayproject",
        credential: "openrelayproject",
      },
    ],
  };

  // Send signaling message
  const sendSignal = (message: any) => {
    if (websocket?.readyState === WebSocket.OPEN) {
      websocket.send(JSON.stringify(message));
    }
  };

  const flushQueuedLocalCandidates = () => {
    if (pendingLocalCandidates.length === 0) return;

    if (websocket?.readyState === WebSocket.OPEN) {
      console.log(
        `Sending ${pendingLocalCandidates.length} queued local ICE candidates`
      );
    }

    while (
      websocket?.readyState === WebSocket.OPEN &&
      pendingLocalCandidates.length > 0
    ) {
      const candidate = pendingLocalCandidates.shift();
      if (candidate) {
        sendSignal({
          type: "ice-candidate",
          roomId: config.roomId,
          senderId: config.clientId,
          data: candidate,
        });
      }
    }
  };

  const flushQueuedRemoteCandidates = async () => {
    if (!peerConnection?.remoteDescription) return;

    if (pendingRemoteCandidates.length > 0) {
      console.log(
        `Processing ${pendingRemoteCandidates.length} queued remote ICE candidates`
      );
    }

    while (pendingRemoteCandidates.length > 0) {
      const candidate = pendingRemoteCandidates.shift();
      if (!candidate) continue;

      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Error adding queued ICE candidate:", err);
      }
    }
  };

  // Reset connection when stuck
  const resetConnection = async () => {
    console.log("🔄 Resetting connection...");

    // Clear timeouts
    if (iceCheckingTimeout) clearTimeout(iceCheckingTimeout);
    if (connectionStuckTimeout) clearTimeout(connectionStuckTimeout);

    // Close existing connection
    if (peerConnection) {
      peerConnection.close();
      peerConnection = null;
    }

    // Reset remote stream
    remoteStream.value = null;

    // Short delay before reinitializing
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Reinitialize with local stream
    if (localStream.value) {
      console.log("Reinitializing peer connection after reset");
      initPeerConnection();

      // Add tracks again
      localStream.value.getTracks().forEach((track) => {
        if (peerConnection && localStream.value) {
          peerConnection.addTrack(track, localStream.value);
        }
      });

      // Create new offer
      await createOffer();
    }
  };

  // Initialize peer connection
  const initPeerConnection = () => {
    peerConnection = new RTCPeerConnection(rtcConfig);

    // Handle negotiation needed (for renegotiation)
    peerConnection.onnegotiationneeded = async () => {
      console.log("Negotiation needed");
      // Only create offer if we're the offerer and already have remote description
      // This prevents unwanted renegotiation loops
      if (peerConnection?.signalingState !== "stable") {
        console.log("Skipping negotiation - not stable");
        return;
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (!event.candidate) {
        console.log("🏁 ICE gathering complete (null candidate)");
        return;
      }

      const candidateInit = event.candidate.toJSON();
      const candidateType = event.candidate.candidate?.includes("host")
        ? "host"
        : event.candidate.candidate?.includes("srflx")
        ? "srflx"
        : event.candidate.candidate?.includes("relay")
        ? "relay"
        : "unknown";

      if (websocket?.readyState === WebSocket.OPEN) {
        console.log("📤 Sending local ICE candidate:", candidateType);
        sendSignal({
          type: "ice-candidate",
          roomId: config.roomId,
          senderId: config.clientId,
          data: candidateInit,
        });
      } else {
        console.log(
          "⏸️ Queuing local ICE candidate (WebSocket not open):",
          candidateType
        );
        pendingLocalCandidates.push(candidateInit);
      }
    };

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      console.log("🎥 Received remote track:", {
        kind: event.track.kind,
        id: event.track.id,
        enabled: event.track.enabled,
        readyState: event.track.readyState,
        muted: event.track.muted,
        streams: event.streams.length,
      });

      // Some browsers may not include the stream in event.streams.
      // Build/merge a remote stream manually when needed.
      const streamFromEvent =
        (event.streams && event.streams[0]) || remoteStream.value;
      const targetStream = streamFromEvent || new MediaStream();
      if (!targetStream.getTracks().find((t) => t.id === event.track.id)) {
        targetStream.addTrack(event.track);
      }

      console.log(
        "Setting remote stream with",
        targetStream.getTracks().length,
        "tracks"
      );
      console.log("Remote stream details:", {
        id: targetStream.id,
        active: targetStream.active,
        tracks: targetStream.getTracks().map((t) => ({
          kind: t.kind,
          id: t.id,
          enabled: t.enabled,
          readyState: t.readyState,
          muted: t.muted,
        })),
      });

      remoteStream.value = targetStream;
      isConnected.value = true;
      isConnecting.value = false;

      console.log("✅ Remote stream assigned to ref");
    };

    // Connection state
    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection?.connectionState;
      console.log("🔌 Peer connection state changed:", state);

      if (state === "connected") {
        console.log("✅ Peer connection CONNECTED");
        isConnected.value = true;
        isConnecting.value = false;
      } else if (state === "disconnected" || state === "failed") {
        console.error("❌ Peer connection", state.toUpperCase());
        isConnected.value = false;
        isConnecting.value = false;
      }
    };

    // ICE gathering state
    peerConnection.onicegatheringstatechange = () => {
      const state = peerConnection?.iceGatheringState;
      console.log("🔍 ICE gathering state changed:", state);
    };

    // ICE connection state
    peerConnection.oniceconnectionstatechange = () => {
      const state = peerConnection?.iceConnectionState;
      console.log("🧊 ICE connection state changed:", state);

      // Clear any existing timeouts
      if (iceCheckingTimeout) clearTimeout(iceCheckingTimeout);
      if (connectionStuckTimeout) clearTimeout(connectionStuckTimeout);

      if (state === "connected" || state === "completed") {
        console.log("✅✅✅ ICE CONNECTED! Checking active candidate pair...");

        // Log which candidate pair is being used
        peerConnection?.getStats().then((stats) => {
          stats.forEach((report) => {
            if (
              report.type === "candidate-pair" &&
              report.state === "succeeded"
            ) {
              console.log("Active candidate pair:", report);
            }
          });
        });
      } else if (state === "checking") {
        console.log("🔍 ICE checking connectivity...");

        // Set timeout: if still checking after 15 seconds, reset connection
        iceCheckingTimeout = setTimeout(() => {
          console.warn(
            "⚠️ ICE stuck in checking state for 15s - resetting connection"
          );
          resetConnection();
        }, 15000);
      } else if (state === "disconnected" || state === "failed") {
        // Try a graceful renegotiation once
        if (!reconnecting && peerConnection?.signalingState === "stable") {
          reconnecting = true;
          console.log("Attempting renegotiation after ICE loss");
          // Recreate offer to reestablish media
          setTimeout(async () => {
            try {
              await createOffer();
            } catch (e) {
              console.error("Renegotiation failed", e);
            } finally {
              reconnecting = false;
            }
          }, 500);
        }
      }
    };

    // Add local stream tracks
    if (localStream.value) {
      console.log("Adding local tracks to peer connection:", {
        video: localStream.value.getVideoTracks().length,
        audio: localStream.value.getAudioTracks().length,
      });

      localStream.value.getTracks().forEach((track) => {
        console.log(`Adding ${track.kind} track:`, {
          id: track.id,
          enabled: track.enabled,
          readyState: track.readyState,
        });
        peerConnection?.addTrack(track, localStream.value!);
      });
    }
  };

  // Connect to signaling server
  const connectSignaling = () => {
    const wsUrl = `${config.signalingUrl}?roomId=${config.roomId}&clientId=${config.clientId}`;
    websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log("WebSocket connected");
      flushQueuedLocalCandidates();
    };

    websocket.onmessage = async (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log("Received signal:", message.type);

        switch (message.type) {
          case "user-joined":
            console.log("User joined:", message.senderId);
            // When someone joins, existing user creates offer
            // New user waits for offer (don't create duplicate)
            if (
              localStream.value &&
              peerConnection &&
              peerConnection.signalingState === "stable" &&
              !isCreatingOffer
            ) {
              console.log("Creating offer for new user:", message.senderId);
              isCreatingOffer = true;
              // Small delay to ensure new user is ready
              setTimeout(() => {
                createOffer().finally(() => {
                  isCreatingOffer = false;
                });
              }, 500);
            }
            break;
          case "user-left":
            console.log("User left:", message.senderId);
            // Clear remote stream when user leaves
            remoteStream.value = null;
            isConnected.value = false;
            break;
          case "offer":
            await handleOffer(message.data);
            break;
          case "answer":
            await handleAnswer(message.data);
            break;
          case "ice-candidate":
            await handleIceCandidate(message.data);
            break;
        }
      } catch (err) {
        console.error("Error handling message:", err);
      }
    };

    websocket.onerror = (err) => {
      console.error("WebSocket error:", err);
      error.value = "Connection error";
    };

    websocket.onclose = (event) => {
      console.log("WebSocket disconnected", {
        code: event.code,
        intentional: intentionalClose,
      });
      isConnected.value = false;

      // Only reconnect if not intentionally closed and haven't exceeded attempts
      if (!intentionalClose && wsReconnectAttempts < maxWsReconnectAttempts) {
        const delay = Math.min(2000 * (wsReconnectAttempts + 1), 8000);
        wsReconnectAttempts++;
        console.log(
          `Reconnecting WebSocket in ${delay}ms (attempt ${wsReconnectAttempts})`
        );
        setTimeout(() => {
          if (!intentionalClose) {
            connectSignaling();
          }
        }, delay);
      } else if (intentionalClose) {
        console.log("WebSocket closed intentionally, not reconnecting");
      } else {
        console.warn("Max WebSocket reconnect attempts reached");
      }
    };
  };

  // Create offer
  const createOffer = async () => {
    if (!peerConnection) return;

    try {
      const senders = peerConnection.getSenders();
      console.log("Creating offer with existing senders:", {
        senderCount: senders.length,
        senders: senders.map((s) => ({
          kind: s.track?.kind,
          enabled: s.track?.enabled,
          readyState: s.track?.readyState,
        })),
      });

      const offer = await peerConnection.createOffer({
        offerToReceiveVideo: true,
        offerToReceiveAudio: true,
      });
      await peerConnection.setLocalDescription(offer);

      // Check if SDP has media tracks
      const hasVideo = offer.sdp?.includes("m=video");
      const hasAudio = offer.sdp?.includes("m=audio");

      // Check if tracks are sendrecv or sendonly
      const videoDirection = offer.sdp?.match(
        /a=sendrecv|a=sendonly|a=recvonly|a=inactive/g
      );
      const hasActiveSend =
        offer.sdp?.includes("a=sendrecv") || offer.sdp?.includes("a=sendonly");

      console.log("📨 Sending offer:", {
        type: offer.type,
        hasVideo,
        hasAudio,
        hasActiveSend,
        directions: videoDirection,
        sdpPreview: offer.sdp?.substring(0, 150) + "...",
      });

      sendSignal({
        type: "offer",
        roomId: config.roomId,
        senderId: config.clientId,
        data: offer,
      });
    } catch (err) {
      console.error("❌ Error creating offer:", err);
      error.value = "Failed to create offer";
    }
  };

  // Handle incoming offer
  const handleOffer = async (offer: RTCSessionDescriptionInit) => {
    if (!peerConnection) {
      console.log("⏸️ Peer connection not ready, queuing offer");
      pendingOffer = offer;
      return;
    }

    try {
      console.log("📥 Received offer, setting remote description");

      const senders = peerConnection.getSenders();
      console.log("Current senders before answer:", {
        senderCount: senders.length,
        senders: senders.map((s) => ({
          kind: s.track?.kind,
          enabled: s.track?.enabled,
          readyState: s.track?.readyState,
        })),
      });

      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(offer)
      );
      await flushQueuedRemoteCandidates();

      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      // Check if SDP has media tracks
      const hasVideo = answer.sdp?.includes("m=video");
      const hasAudio = answer.sdp?.includes("m=audio");
      const hasActiveSend =
        answer.sdp?.includes("a=sendrecv") ||
        answer.sdp?.includes("a=sendonly");

      console.log("📨 Sending answer:", {
        type: answer.type,
        hasVideo,
        hasAudio,
        hasActiveSend,
        sdpPreview: answer.sdp?.substring(0, 150) + "...",
      });

      sendSignal({
        type: "answer",
        roomId: config.roomId,
        senderId: config.clientId,
        data: answer,
      });
    } catch (err) {
      console.error("❌ Error handling offer:", err);
      error.value = "Failed to handle offer";
    }
  };

  // Handle incoming answer
  const handleAnswer = async (answer: RTCSessionDescriptionInit) => {
    if (!peerConnection) return;

    try {
      console.log("📥 Received answer, setting remote description");
      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(answer)
      );
      await flushQueuedRemoteCandidates();
      console.log("✅ Answer processed, remote description set");
    } catch (err) {
      console.error("❌ Error handling answer:", err);
      error.value = "Failed to handle answer";
    }
  };

  // Handle ICE candidate
  const handleIceCandidate = async (candidate: RTCIceCandidateInit) => {
    if (!peerConnection) return;

    try {
      if (peerConnection.remoteDescription) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        console.log("✅ Added remote ICE candidate:", {
          type: candidate.candidate?.includes("host")
            ? "host"
            : candidate.candidate?.includes("srflx")
            ? "srflx"
            : candidate.candidate?.includes("relay")
            ? "relay"
            : "unknown",
          candidate: candidate.candidate?.substring(0, 50) + "...",
        });
      } else {
        console.log("⏸️ Queuing ICE candidate (no remote description yet)");
        pendingRemoteCandidates.push(candidate);
      }
    } catch (err) {
      console.error("❌ Error handling ICE candidate:", err);
    }
  };

  // Get user media
  const getUserMedia = async () => {
    try {
      isConnecting.value = true;

      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "Camera/microphone not supported. This browser may not support WebRTC or requires HTTPS."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      localStream.value = stream;
      isVideoEnabled.value = true;
      isAudioEnabled.value = true;

      return stream;
    } catch (err: any) {
      console.error("Error getting user media:", err);

      // Provide specific error messages based on error type
      if (err.name === "NotAllowedError") {
        error.value =
          "❌ Camera/microphone permission denied. Please allow access and refresh the page.";
      } else if (err.name === "NotFoundError") {
        error.value =
          "❌ No camera or microphone found. Please connect a device and refresh.";
      } else if (err.name === "NotReadableError") {
        error.value =
          "❌ Camera/microphone is already in use by another application.";
      } else if (err.name === "OverconstrainedError") {
        error.value =
          "❌ Camera/microphone doesn't meet requirements. Try a different device.";
      } else if (err.name === "SecurityError" || err.name === "TypeError") {
        error.value =
          "❌ Security error. Make sure you're using HTTPS (not HTTP) or localhost.";
      } else {
        error.value =
          err.message ||
          "❌ Failed to access camera/microphone. Check browser permissions.";
      }

      isConnecting.value = false;
      throw err;
    }
  };

  // Toggle video
  const toggleVideo = () => {
    if (localStream.value) {
      const videoTrack = localStream.value.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        isVideoEnabled.value = videoTrack.enabled;
      }
    }
  };

  // Toggle audio
  const toggleAudio = () => {
    if (localStream.value) {
      const audioTrack = localStream.value.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        isAudioEnabled.value = audioTrack.enabled;
      }
    }
  };

  // Initialize call
  const initCall = async () => {
    if (isInitializing) {
      console.log("⏸️ Already initializing, skipping duplicate call");
      return;
    }

    if (peerConnection && localStream.value) {
      console.log("✅ Already initialized");
      return;
    }

    try {
      isInitializing = true;
      intentionalClose = false;

      await getUserMedia();
      initPeerConnection();

      // Add local tracks to peer connection immediately (check for existing senders)
      if (localStream.value && peerConnection) {
        const existingSenders = peerConnection.getSenders();

        localStream.value.getTracks().forEach((track) => {
          // Only add track if no sender exists for this track kind
          const hasSender = existingSenders.some(
            (sender) => sender.track?.kind === track.kind
          );

          if (!hasSender) {
            console.log(
              "➕ Adding track to peer connection on init:",
              track.kind
            );
            peerConnection?.addTrack(track, localStream.value!);
          } else {
            console.log(`⏭️ Sender for ${track.kind} already exists, skipping`);
          }
        });
      }

      // Log track info
      console.log("Local stream tracks:", {
        video: localStream.value?.getVideoTracks().length,
        audio: localStream.value?.getAudioTracks().length,
        addedToPeer: peerConnection?.getSenders().length,
      });

      // Process any pending offer that arrived before peer connection was ready
      if (pendingOffer && peerConnection) {
        console.log("✅ Processing pending offer");
        const offer = pendingOffer;
        pendingOffer = null;
        await handleOffer(offer);
      }

      connectSignaling();
      wsReconnectAttempts = 0;

      console.log(
        "✅ Call initialized. Waiting for other participant or user-joined event."
      );
    } catch (err) {
      console.error("Error initializing call:", err);
      error.value = "Failed to initialize call";
    } finally {
      isInitializing = false;
    }
  };

  // Hang up
  const hangUp = () => {
    console.log("Hanging up - intentional close");
    intentionalClose = true;

    // Stop local stream
    if (localStream.value) {
      localStream.value.getTracks().forEach((track) => track.stop());
      localStream.value = null;
    }

    // Close peer connection
    if (peerConnection) {
      peerConnection.close();
      peerConnection = null;
    }

    // Close WebSocket
    if (websocket) {
      websocket.close();
      websocket = null;
    }

    remoteStream.value = null;
    isConnected.value = false;
    isConnecting.value = false;
    reconnecting = false;
    wsReconnectAttempts = 0;
    isCreatingOffer = false;
    isInitializing = false;
    pendingRemoteCandidates = [];
    pendingLocalCandidates = [];
    pendingOffer = null;
  };

  // Cleanup on unmount
  onUnmounted(() => {
    hangUp();
  });

  return {
    localStream,
    remoteStream,
    isVideoEnabled,
    isAudioEnabled,
    isConnected,
    isConnecting,
    error,
    initCall,
    toggleVideo,
    toggleAudio,
    hangUp,
  };
};
