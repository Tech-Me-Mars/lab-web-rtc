package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"sync"
	"github.com/gorilla/websocket"
)

// Message types
type SignalMessage struct {
	Type     string          `json:"type"`
	RoomID   string          `json:"roomId"`
	SenderID string          `json:"senderId"`
	TargetID string          `json:"targetId,omitempty"` // For direct peer-to-peer messages
	Data     json.RawMessage `json:"data,omitempty"`
}

// Client represents a WebSocket connection
type Client struct {
	ID     string
	RoomID string
	Conn   *websocket.Conn
	Send   chan []byte
}

// Room represents a call room with connected clients
type Room struct {
	ID      string
	Clients map[string]*Client
	mu      sync.RWMutex
}

// Hub maintains active rooms and clients
type Hub struct {
	rooms      map[string]*Room
	register   chan *Client
	unregister chan *Client
	broadcast  chan SignalMessage
	mu         sync.RWMutex
}

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		origin := r.Header.Get("Origin")
		// Allow Vercel deployment and localhost
		allowedOrigins := []string{
			"https://nuxt-liff-lab.vercel.app",
			"http://localhost:3000",
			"http://127.0.0.1:3000",
		}
		
		for _, allowed := range allowedOrigins {
			if origin == allowed {
				return true
			}
		}
		
		// Allow all origins in development (when no origin header)
		return origin == ""
	},
}

func newHub() *Hub {
	return &Hub{
		rooms:      make(map[string]*Room),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		broadcast:  make(chan SignalMessage),
	}
}

func (h *Hub) run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			room, exists := h.rooms[client.RoomID]
			if !exists {
				room = &Room{
					ID:      client.RoomID,
					Clients: make(map[string]*Client),
				}
				h.rooms[client.RoomID] = room
			}
			h.mu.Unlock()

			room.mu.Lock()
			// Check if client already exists (duplicate connection)
			if existingClient, exists := room.Clients[client.ID]; exists {
				log.Printf("Client %s already in room %s, replacing connection", client.ID, client.RoomID)
				// Close old WebSocket without closing channel (it will be removed by unregister)
				existingClient.Conn.Close()
			}
			room.Clients[client.ID] = client
			room.mu.Unlock()

			log.Printf("Client %s joined room %s. Total clients in room: %d",
				client.ID, client.RoomID, len(room.Clients))

			// Send list of existing peers to the new client
			room.mu.RLock()
			existingPeers := make([]string, 0)
			for _, otherClient := range room.Clients {
				if otherClient.ID != client.ID {
					existingPeers = append(existingPeers, otherClient.ID)
				}
			}
			
			if len(existingPeers) > 0 {
				peersData, _ := json.Marshal(existingPeers)
				peersMsg := SignalMessage{
					Type:     "existing-peers",
					RoomID:   client.RoomID,
					SenderID: "server",
					Data:     peersData,
				}
				peersMsgBytes, _ := json.Marshal(peersMsg)
				select {
				case client.Send <- peersMsgBytes:
				default:
				}
			}

			// Notify other clients that a new user joined
			for _, otherClient := range room.Clients {
				if otherClient.ID != client.ID {
					joinMsg := SignalMessage{
						Type:     "user-joined",
						RoomID:   client.RoomID,
						SenderID: client.ID,
					}
					msgBytes, _ := json.Marshal(joinMsg)
					select {
					case otherClient.Send <- msgBytes:
					default:
					}
				}
			}
			room.mu.RUnlock()

		case client := <-h.unregister:
			h.mu.RLock()
			room, exists := h.rooms[client.RoomID]
			h.mu.RUnlock()

			if exists {
				room.mu.Lock()
				if _, ok := room.Clients[client.ID]; ok {
					delete(room.Clients, client.ID)
					// Safely close channel
					select {
					case <-client.Send:
						// Channel already closed
					default:
						close(client.Send)
					}

					// Notify other clients that user left
					leaveMsg := SignalMessage{
						Type:     "user-left",
						RoomID:   client.RoomID,
						SenderID: client.ID,
					}
					msgBytes, _ := json.Marshal(leaveMsg)
					for _, otherClient := range room.Clients {
						select {
						case otherClient.Send <- msgBytes:
						default:
						}
					}

					// If room is empty, delete it
					if len(room.Clients) == 0 {
						h.mu.Lock()
						delete(h.rooms, client.RoomID)
						h.mu.Unlock()
						log.Printf("Room %s deleted (empty)", client.RoomID)
					}
				}
				room.mu.Unlock()
			}

			log.Printf("Client %s left room %s", client.ID, client.RoomID)

		case message := <-h.broadcast:
			h.mu.RLock()
			room, exists := h.rooms[message.RoomID]
			h.mu.RUnlock()

			if exists {
				room.mu.RLock()
				
				// If targetId is specified, send only to that peer (for group calls)
				if message.TargetID != "" {
					if targetClient, ok := room.Clients[message.TargetID]; ok {
						messageBytes, err := json.Marshal(message)
						if err != nil {
							log.Printf("Error marshaling message: %v", err)
						} else {
							select {
							case targetClient.Send <- messageBytes:
							default:
								log.Printf("Failed to send to target %s", message.TargetID)
							}
						}
					} else {
						log.Printf("Target client %s not found in room %s", message.TargetID, message.RoomID)
					}
				} else {
					// Broadcast to all clients except sender (for 1-on-1 calls)
					for clientID, client := range room.Clients {
						if clientID != message.SenderID {
							messageBytes, err := json.Marshal(message)
							if err != nil {
								log.Printf("Error marshaling message: %v", err)
								continue
							}

							select {
							case client.Send <- messageBytes:
							default:
								// Client send buffer is full, disconnect
								close(client.Send)
								delete(room.Clients, clientID)
							}
						}
					}
				}
				
				room.mu.RUnlock()
			}
		}
	}
}

func (c *Client) readPump(hub *Hub) {
	defer func() {
		hub.unregister <- c
		c.Conn.Close()
	}()

	for {
		_, messageBytes, err := c.Conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("WebSocket error: %v", err)
			}
			break
		}

		var msg SignalMessage
		if err := json.Unmarshal(messageBytes, &msg); err != nil {
			log.Printf("Error unmarshaling message: %v", err)
			continue
		}

		// Add sender info
		msg.SenderID = c.ID
		msg.RoomID = c.RoomID

		log.Printf("Received %s from %s in room %s", msg.Type, c.ID, c.RoomID)

		// Broadcast to other clients in the room
		hub.broadcast <- msg
	}
}

func (c *Client) writePump() {
	defer func() {
		c.Conn.Close()
	}()

	for {
		message, ok := <-c.Send
		if !ok {
			c.Conn.WriteMessage(websocket.CloseMessage, []byte{})
			return
		}

		if err := c.Conn.WriteMessage(websocket.TextMessage, message); err != nil {
			return
		}
	}
}

func serveWs(hub *Hub, w http.ResponseWriter, r *http.Request) {
	roomID := r.URL.Query().Get("roomId")
	clientID := r.URL.Query().Get("clientId")

	if roomID == "" || clientID == "" {
		http.Error(w, "roomId and clientId are required", http.StatusBadRequest)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade error: %v", err)
		return
	}

	client := &Client{
		ID:     clientID,
		RoomID: roomID,
		Conn:   conn,
		Send:   make(chan []byte, 256),
	}

	hub.register <- client

	// Start goroutines
	go client.writePump()
	go client.readPump(hub)
}

func main() {
	hub := newHub()
	go hub.run()

	http.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) {
		serveWs(hub, w, r)
	})

	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("OK"))
	})

	// Use PORT environment variable (required by Railway, Render, etc.)
	// Falls back to 8080 for local development
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("WebRTC signaling server starting on port %s", port)
	if err := http.ListenAndServe(":"+port, nil); err != nil {
		log.Fatal("ListenAndServe error: ", err)
	}
}
