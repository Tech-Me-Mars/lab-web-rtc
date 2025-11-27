import { ref, computed, onUnmounted } from "vue";

export interface GroupWebRTCConfig {
  roomId: string;
  clientId: string;
  signalingUrl: string;
}

export interface PeerConnection {
  peerId: string;
  connection: RTCPeerConnection;
  stream: MediaStream | null;
  pendingCandidates: RTCIceCandidateInit[]; // Queue for ICE candidates
  makingOffer: boolean; // Track if currently creating an offer
  ignoreOffer: boolean; // Track if should ignore incoming offer (collision)
}

export const useGroupWebRTC = (config: GroupWebRTCConfig) => {
  const localStream = ref<MediaStream | null>(null);
  const peers = ref<Map<string, PeerConnection>>(new Map());
  const isVideoEnabled = ref(true);
  const isAudioEnabled = ref(true);
  const isConnected = ref(false);
  const isConnecting = ref(false);
  const error = ref<string | null>(null);
  const participantCount = computed(() => peers.value.size + 1); // +1 for self

  let websocket: WebSocket | null = null;
  let intentionalClose = false;
  let wsReconnectAttempts = 0;
  const maxWsReconnectAttempts = 5;

  const rtcConfig: RTCConfiguration = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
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

  // Send signaling message to specific peer
  const sendSignal = (message: any, targetId?: string) => {
    if (websocket?.readyState === WebSocket.OPEN) {
      const msg: any = {
        ...message,
        roomId: config.roomId,
        senderId: config.clientId,
      };

      // Add targetId for direct peer-to-peer messages
      if (targetId) {
        msg.targetId = targetId;
      }

      websocket.send(JSON.stringify(msg));
    }
  };

  // Create peer connection for a specific peer
  const createPeerConnection = (peerId: string): RTCPeerConnection => {
    console.log(`Creating peer connection for peer: ${peerId}`);

    const pc = new RTCPeerConnection(rtcConfig);

    // Add local tracks
    if (localStream.value) {
      localStream.value.getTracks().forEach((track) => {
        pc.addTrack(track, localStream.value!);
      });
    }

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log(`Sending ICE candidate to peer: ${peerId}`);
        sendSignal(
          {
            type: "ice-candidate",
            data: event.candidate.toJSON(),
          },
          peerId
        );
      }
    };

    // Handle remote stream
    pc.ontrack = (event) => {
      console.log(`Received track from peer ${peerId}:`, event.track.kind);

      const peer = peers.value.get(peerId);
      if (peer) {
        // Use the stream from event if available, otherwise create new
        const stream =
          event.streams && event.streams[0]
            ? event.streams[0]
            : peer.stream || new MediaStream();

        // If we're using existing stream, just add track if not already present
        if (!stream.getTracks().find((t) => t.id === event.track.id)) {
          stream.addTrack(event.track);
        }

        // Update peer stream
        peer.stream = stream;

        console.log(`Stream updated for peer ${peerId}:`, {
          streamId: stream.id,
          trackCount: stream.getTracks().length,
          active: stream.active,
          tracks: stream.getTracks().map((t) => ({ kind: t.kind, id: t.id })),
        });

        // Trigger reactivity by creating new Map
        peers.value = new Map(peers.value);
      }
    };

    // Connection state
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`🔌 Peer ${peerId} connection state:`, state);

      if (state === "connected") {
        console.log(`✅ CONNECTED to peer ${peerId}`);
        isConnected.value = true;
        isConnecting.value = false;
      } else if (state === "failed") {
        console.error(`❌ CONNECTION FAILED to peer ${peerId}`);
        removePeer(peerId);
      } else if (state === "closed") {
        console.log(`🚪 Connection closed to peer ${peerId}`);
        removePeer(peerId);
      }
    };

    // ICE connection state
    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log(`🧊 Peer ${peerId} ICE state:`, state);

      if (state === "connected" || state === "completed") {
        console.log(`✅✅✅ ICE CONNECTED to peer ${peerId}`);

        // Log stats for debugging
        pc.getStats().then((stats) => {
          stats.forEach((report) => {
            if (
              report.type === "candidate-pair" &&
              report.state === "succeeded"
            ) {
              console.log(`🎯 Active candidate pair for ${peerId}:`, {
                local: report.localCandidateId,
                remote: report.remoteCandidateId,
                state: report.state,
                type: report.type,
              });
            }
          });
        });
      } else if (state === "failed") {
        console.error(`❌ ICE FAILED for peer ${peerId}`);
      } else if (state === "disconnected") {
        console.warn(`⚠️ ICE DISCONNECTED for peer ${peerId}`);
      }
    };

    return pc;
  };

  // Create offer for a peer
  const createOffer = async (peerId: string) => {
    const peer = peers.value.get(peerId);
    if (!peer) return;

    try {
      // Set makingOffer flag to detect collisions
      peer.makingOffer = true;

      const offer = await peer.connection.createOffer({
        offerToReceiveVideo: true,
        offerToReceiveAudio: true,
      });
      await peer.connection.setLocalDescription(offer);

      console.log(`Sending offer to peer: ${peerId}`);
      sendSignal(
        {
          type: "offer",
          data: offer,
        },
        peerId
      );
    } catch (err) {
      console.error(`Error creating offer for peer ${peerId}:`, err);
    } finally {
      if (peer) {
        peer.makingOffer = false;
      }
    }
  };

  // Handle incoming offer
  const handleOffer = async (
    peerId: string,
    offer: RTCSessionDescriptionInit
  ) => {
    console.log(`Received offer from peer: ${peerId}`);

    let peer = peers.value.get(peerId);
    if (!peer) {
      const pc = createPeerConnection(peerId);
      peer = {
        peerId,
        connection: pc,
        stream: null,
        pendingCandidates: [],
        makingOffer: false,
        ignoreOffer: false,
      };
      peers.value.set(peerId, peer);
      // Trigger reactivity
      peers.value = new Map(peers.value);
    }

    try {
      // Determine if we should be "polite" - use string comparison for consistency
      const isPolite = config.clientId > peerId;

      // Detect offer collision
      const offerCollision =
        peer.makingOffer || peer.connection.signalingState !== "stable";

      // If collision and we're impolite, ignore this offer
      peer.ignoreOffer = !isPolite && offerCollision;

      if (peer.ignoreOffer) {
        console.log(
          `🚫 Ignoring offer from ${peerId} (offer collision, we are impolite)`
        );
        return;
      }

      // If collision and we're polite, rollback our offer
      if (isPolite && offerCollision) {
        console.log(
          `🔄 Rolling back our offer to accept offer from ${peerId} (we are polite)`
        );
        await peer.connection.setLocalDescription({ type: "rollback" });
      }

      await peer.connection.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      // Flush any queued ICE candidates
      await flushQueuedCandidates(peerId);

      const answer = await peer.connection.createAnswer();
      await peer.connection.setLocalDescription(answer);

      console.log(`Sending answer to peer: ${peerId}`);
      sendSignal(
        {
          type: "answer",
          data: answer,
        },
        peerId
      );
    } catch (err) {
      console.error(`Error handling offer from peer ${peerId}:`, err);
    }
  };

  // Handle incoming answer
  const handleAnswer = async (
    peerId: string,
    answer: RTCSessionDescriptionInit
  ) => {
    console.log(`Received answer from peer: ${peerId}`);

    const peer = peers.value.get(peerId);
    if (!peer) return;

    try {
      // Only set remote description if we're in the right state
      if (peer.connection.signalingState === "stable") {
        console.log(
          `⚠️ Ignoring answer from ${peerId} - already in stable state`
        );
        return;
      }

      await peer.connection.setRemoteDescription(
        new RTCSessionDescription(answer)
      );

      // Flush any queued ICE candidates
      await flushQueuedCandidates(peerId);
    } catch (err) {
      console.error(`Error handling answer from peer ${peerId}:`, err);
    }
  };

  // Handle ICE candidate
  const handleIceCandidate = async (
    peerId: string,
    candidate: RTCIceCandidateInit
  ) => {
    const peer = peers.value.get(peerId);
    if (!peer) {
      console.log(`Peer ${peerId} not found, ignoring ICE candidate`);
      return;
    }

    // Queue candidates if remote description not set yet
    if (!peer.connection.remoteDescription) {
      console.log(
        `Queueing ICE candidate for peer ${peerId} (no remote description yet)`
      );
      peer.pendingCandidates.push(candidate);
      return;
    }

    try {
      await peer.connection.addIceCandidate(new RTCIceCandidate(candidate));
      console.log(`Added ICE candidate from peer: ${peerId}`);
    } catch (err) {
      console.error(`Error handling ICE candidate from peer ${peerId}:`, err);
    }
  };

  // Flush queued ICE candidates for a peer
  const flushQueuedCandidates = async (peerId: string) => {
    const peer = peers.value.get(peerId);
    if (!peer || !peer.connection.remoteDescription) return;

    if (peer.pendingCandidates.length > 0) {
      console.log(
        `Flushing ${peer.pendingCandidates.length} queued candidates for peer ${peerId}`
      );
    }

    while (peer.pendingCandidates.length > 0) {
      const candidate = peer.pendingCandidates.shift();
      if (!candidate) continue;

      try {
        await peer.connection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error(
          `Error adding queued ICE candidate for peer ${peerId}:`,
          err
        );
      }
    }
  };

  // Remove peer connection
  const removePeer = (peerId: string) => {
    const peer = peers.value.get(peerId);
    if (peer) {
      peer.connection.close();
      peers.value.delete(peerId);
      peers.value = new Map(peers.value); // Trigger reactivity
      console.log(`Removed peer: ${peerId}`);
    }
  };

  // Connect to signaling server
  const connectSignaling = () => {
    const wsUrl = `${config.signalingUrl}?roomId=${config.roomId}&clientId=${config.clientId}`;
    websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log("WebSocket connected");
      wsReconnectAttempts = 0;
    };

    websocket.onmessage = async (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log(
          "Received signal:",
          message.type,
          "from:",
          message.senderId
        );

        // Ignore messages from self
        if (message.senderId === config.clientId) return;

        switch (message.type) {
          case "existing-peers":
            // Received list of peers already in the room
            console.log("Existing peers:", message.data);
            const existingPeerIds = JSON.parse(JSON.stringify(message.data));

            // Create peer connections for all existing peers
            for (const peerId of existingPeerIds) {
              if (peerId !== config.clientId) {
                console.log("Creating connection for existing peer:", peerId);
                const pc = createPeerConnection(peerId);
                peers.value.set(peerId, {
                  peerId: peerId,
                  connection: pc,
                  stream: null,
                  pendingCandidates: [],
                  makingOffer: false,
                  ignoreOffer: false,
                });

                // Create offer to existing peer
                setTimeout(() => {
                  createOffer(peerId);
                }, 500);
              }
            }

            // Trigger reactivity after adding all peers
            peers.value = new Map(peers.value);
            break;

          case "user-joined":
            // When new user joins, existing users create offers
            console.log("User joined:", message.senderId);
            const pc = createPeerConnection(message.senderId);
            peers.value.set(message.senderId, {
              peerId: message.senderId,
              connection: pc,
              stream: null,
              pendingCandidates: [],
              makingOffer: false,
              ignoreOffer: false,
            });

            // Trigger reactivity
            peers.value = new Map(peers.value);

            // Small delay to let new user initialize
            setTimeout(() => {
              createOffer(message.senderId);
            }, 500);
            break;

          case "user-left":
            console.log("User left:", message.senderId);
            removePeer(message.senderId);
            break;

          case "offer":
            await handleOffer(message.senderId, message.data);
            break;

          case "answer":
            await handleAnswer(message.senderId, message.data);
            break;

          case "ice-candidate":
            await handleIceCandidate(message.senderId, message.data);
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
        console.log("WebSocket closed intentionally");
      } else {
        console.warn("Max WebSocket reconnect attempts reached");
      }
    };
  };

  // Get user media
  const getUserMedia = async () => {
    try {
      isConnecting.value = true;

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

      if (err.name === "NotAllowedError") {
        error.value =
          "❌ Camera/microphone permission denied. Please allow access and refresh.";
      } else if (err.name === "NotFoundError") {
        error.value =
          "❌ No camera or microphone found. Please connect a device.";
      } else if (err.name === "NotReadableError") {
        error.value =
          "❌ Camera/microphone is already in use by another application.";
      } else if (err.name === "OverconstrainedError") {
        error.value = "❌ Camera/microphone doesn't meet requirements.";
      } else if (err.name === "SecurityError" || err.name === "TypeError") {
        error.value =
          "❌ Security error. Make sure you're using HTTPS or localhost.";
      } else {
        error.value = err.message || "❌ Failed to access camera/microphone.";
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

  // Initialize group call
  const initCall = async () => {
    try {
      intentionalClose = false;
      await getUserMedia();
      connectSignaling();
      console.log("✅ Group call initialized");
    } catch (err) {
      console.error("Error initializing group call:", err);
      error.value = "Failed to initialize call";
    }
  };

  // Leave call
  const leaveCall = () => {
    console.log("Leaving group call");
    intentionalClose = true;

    // Stop local stream
    if (localStream.value) {
      localStream.value.getTracks().forEach((track) => track.stop());
      localStream.value = null;
    }

    // Close all peer connections
    peers.value.forEach((peer) => {
      peer.connection.close();
    });
    peers.value.clear();

    // Close WebSocket
    if (websocket) {
      websocket.close();
      websocket = null;
    }

    isConnected.value = false;
    isConnecting.value = false;
    wsReconnectAttempts = 0;
  };

  // Cleanup on unmount
  onUnmounted(() => {
    leaveCall();
  });

  return {
    localStream,
    peers,
    participantCount,
    isVideoEnabled,
    isAudioEnabled,
    isConnected,
    isConnecting,
    error,
    initCall,
    toggleVideo,
    toggleAudio,
    leaveCall,
  };
};
