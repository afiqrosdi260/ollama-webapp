package models

import "time"

type Conversation struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Model     string    `json:"model"`
	Summary   string    `json:"summary,omitempty"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type Message struct {
	ID             string    `json:"id"`
	ConversationID string    `json:"conversationId"`
	Role           string    `json:"role"` // system, user, assistant
	Content        string    `json:"content"`
	Images         []string  `json:"images,omitempty"`  // Base64 images for vision
	Files          []string  `json:"files,omitempty"`   // File IDs
	Model          string    `json:"model,omitempty"`
	CreatedAt      time.Time `json:"createdAt"`
}

type OllamaModel struct {
	Name           string `json:"name"`
	Size           int64  `json:"size"`
	Digest         string `json:"digest"`
	ModifiedAt     string `json:"modified_at"`
	SupportsVision bool   `json:"supportsVision"` // Added by our backend
}

