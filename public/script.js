class MessagingApp {
    constructor() {
        this.currentUser = 'user1';
        this.selectedUser = null;
        this.conversations = [];
        this.messages = [];
        
        this.initializeElements();
        this.bindEvents();
        this.loadConversations();
    }

    initializeElements() {
        // User selector
        this.currentUserSelect = document.getElementById('currentUser');
        
        // Conversations
        this.newConversationBtn = document.getElementById('newConversationBtn');
        this.conversationsList = document.getElementById('conversationsList');
        
        // Chat
        this.chatTitle = document.getElementById('chatTitle');
        this.messagesContainer = document.getElementById('messagesContainer');
        
        // Input
        this.messageInput = document.getElementById('messageInput');
        this.fileInput = document.getElementById('fileInput');
        this.attachBtn = document.getElementById('attachBtn');
        this.sendBtn = document.getElementById('sendBtn');
        
        // UI helpers
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.toast = document.getElementById('toast');
    }

    bindEvents() {
        // User change
        this.currentUserSelect.addEventListener('change', () => {
            this.currentUser = this.currentUserSelect.value;
            this.selectedUser = null;
            this.loadConversations();
        });

        // New conversation
        this.newConversationBtn.addEventListener('click', () => {
            this.showNewConversationDialog();
        });

        // Send message
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // File attachment
        this.attachBtn.addEventListener('click', () => {
            this.fileInput.click();
        });

        this.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.sendFile(e.target.files[0]);
            }
        });
    }

    showLoading(show = true) {
        this.loadingIndicator.style.display = show ? 'flex' : 'none';
    }

    showToast(message, type = 'success') {
        this.toast.textContent = message;
        this.toast.className = `toast ${type}`;
        this.toast.style.display = 'block';
        
        setTimeout(() => {
            this.toast.style.display = 'none';
        }, 3000);
    }

    async apiCall(url, options = {}) {
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': this.currentUser,
                    ...options.headers
                },
                ...options
            });

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            this.showToast(error.message, 'error');
            throw error;
        }
    }

    async loadConversations() {
        try {
            this.showLoading(true);
            const response = await this.apiCall('/api/messages');
            this.conversations = response.data;
            this.renderConversations();
        } catch (error) {
            console.error('Failed to load conversations:', error);
        } finally {
            this.showLoading(false);
        }
    }

    renderConversations() {
        this.conversationsList.innerHTML = '';

        if (this.conversations.length === 0) {
            this.conversationsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">💬</div>
                    <p>No conversations yet</p>
                </div>
            `;
            return;
        }

        this.conversations.forEach(conv => {
            const partner = conv.from === this.currentUser ? conv.to : conv.from;
            const lastMessage = conv.contentMessage.content;
            const time = this.formatTime(conv.createdAt);
            
            const conversationEl = document.createElement('div');
            conversationEl.className = 'conversation-item';
            conversationEl.dataset.userId = partner;
            
            conversationEl.innerHTML = `
                <div class="conversation-avatar">${partner.charAt(0).toUpperCase()}</div>
                <div class="conversation-info">
                    <div class="conversation-name">${partner}</div>
                    <div class="conversation-last-message">
                        ${conv.contentMessage.type === 'file' ? '📎 File' : lastMessage}
                    </div>
                </div>
                <div class="conversation-time">${time}</div>
            `;
            
            conversationEl.addEventListener('click', () => {
                this.selectConversation(partner);
            });
            
            this.conversationsList.appendChild(conversationEl);
        });
    }

    async selectConversation(userId) {
        this.selectedUser = userId;
        
        // Update active state
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-user-id="${userId}"]`)?.classList.add('active');
        
        // Update chat title
        this.chatTitle.textContent = `Chat with ${userId}`;
        
        // Load messages
        await this.loadMessages();
    }

    async loadMessages() {
        if (!this.selectedUser) return;
        
        try {
            this.showLoading(true);
            const response = await this.apiCall(`/api/messages/user/${this.selectedUser}`);
            this.messages = response.data;
            this.renderMessages();
        } catch (error) {
            console.error('Failed to load messages:', error);
        } finally {
            this.showLoading(false);
        }
    }

    renderMessages() {
        this.messagesContainer.innerHTML = '';

        if (this.messages.length === 0) {
            this.messagesContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <p>No messages yet. Start a conversation!</p>
                </div>
            `;
            return;
        }

        this.messages.forEach(message => {
            const isSent = message.from === this.currentUser;
            const messageEl = document.createElement('div');
            messageEl.className = `message ${isSent ? 'sent' : 'received'}`;
            
            const content = this.renderMessageContent(message.contentMessage);
            
            messageEl.innerHTML = `
                <div class="message-content">${content}</div>
                <div class="message-time">${this.formatTime(message.createdAt)}</div>
            `;
            
            this.messagesContainer.appendChild(messageEl);
        });
        
        // Scroll to bottom
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    renderMessageContent(contentMessage) {
        if (contentMessage.type === 'file') {
            const fileName = contentMessage.content.split('/').pop();
            return `
                <div class="file-message">
                    <span class="file-icon">📎</span>
                    <a href="${contentMessage.content}" target="_blank" class="file-link">
                        ${fileName}
                    </a>
                </div>
            `;
        } else {
            return contentMessage.content;
        }
    }

    showNewConversationDialog() {
        const users = ['user1', 'user2', 'user3'].filter(u => u !== this.currentUser);
        
        const userOptions = users.map(user => `
            <option value="${user}">${user.charAt(0).toUpperCase() + user.slice(1)}</option>
        `).join('');

        const dialogHTML = `
            <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
                <div style="background: white; padding: 2rem; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); min-width: 300px;">
                    <h3 style="margin-bottom: 1rem; color: #333;">Start New Conversation</h3>
                    <select id="userSelect" style="width: 100%; padding: 0.5rem; margin-bottom: 1rem; border: 1px solid #ddd; border-radius: 5px;">
                        ${userOptions}
                    </select>
                    <div style="display: flex; gap: 0.5rem; justify-content: flex-end;">
                        <button id="cancelBtn" class="btn btn-secondary">Cancel</button>
                        <button id="startChatBtn" class="btn btn-primary">Start Chat</button>
                    </div>
                </div>
            </div>
        `;

        const dialogContainer = document.createElement('div');
        dialogContainer.innerHTML = dialogHTML;
        document.body.appendChild(dialogContainer);

        // Bind events
        document.getElementById('cancelBtn').addEventListener('click', () => {
            document.body.removeChild(dialogContainer);
        });

        document.getElementById('startChatBtn').addEventListener('click', () => {
            const selectedUser = document.getElementById('userSelect').value;
            document.body.removeChild(dialogContainer);
            this.selectConversation(selectedUser);
        });

        // Close on outside click
        dialogContainer.addEventListener('click', (e) => {
            if (e.target === dialogContainer) {
                document.body.removeChild(dialogContainer);
            }
        });
    }

    async sendMessage() {
        const content = this.messageInput.value.trim();
        if (!content || !this.selectedUser) return;

        try {
            const response = await this.apiCall('/api/messages', {
                method: 'POST',
                body: JSON.stringify({
                    to: this.selectedUser,
                    type: 'text',
                    content: content
                })
            });

            this.messageInput.value = '';
            await this.loadMessages();
            await this.loadConversations(); // Update conversations list
            
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    }

    async sendFile(file) {
        if (!this.selectedUser) {
            this.showToast('Please select a conversation first', 'error');
            return;
        }

        try {
            this.showLoading(true);
            
            const formData = new FormData();
            formData.append('file', file);
            formData.append('to', this.selectedUser);
            formData.append('type', 'file');

            const response = await fetch('/api/messages', {
                method: 'POST',
                headers: {
                    'x-user-id': this.currentUser
                },
                body: formData
            });

            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.message || 'Failed to send file');
            }

            this.fileInput.value = '';
            await this.loadMessages();
            await this.loadConversations();
            
            this.showToast('File sent successfully', 'success');
            
        } catch (error) {
            console.error('Failed to send file:', error);
            this.showToast(error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    formatTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        
        return date.toLocaleDateString();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MessagingApp();
});
