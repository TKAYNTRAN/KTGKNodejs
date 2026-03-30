# Messaging System API

A Node.js messaging system with support for text and file messages.

## Schema

```javascript
message: {
  from: String,      // User ID of sender
  to: String,        // User ID of recipient
  contentMessage: {
    type: String,    // 'file' or 'text'
    content: String  // File URL or text content
  },
  createdAt: Date    // Timestamp
}
```

## API Endpoints

### 1. GET /api/messages/user/:userID
Get all messages between current user and specified user.

**Headers:**
- `x-user-id`: Current user ID (or use query param `currentUserId`)

**Example:**
```bash
curl -H "x-user-id: user1" http://localhost:3000/api/messages/user/user2
```

### 2. POST /api/messages
Send a new message (text or file).

**Headers:**
- `x-user-id`: Current user ID

**For text messages:**
```bash
curl -X POST \
  -H "x-user-id: user1" \
  -H "Content-Type: application/json" \
  -d '{"to": "user2", "type": "text", "content": "Hello!"}' \
  http://localhost:3000/api/messages
```

**For file messages:**
```bash
curl -X POST \
  -H "x-user-id: user1" \
  -F "to=user2" \
  -F "type=file" \
  -F "file=@/path/to/file.jpg" \
  http://localhost:3000/api/messages
```

### 3. GET /api/messages
Get the last message from each conversation.

**Headers:**
- `x-user-id`: Current user ID

**Example:**
```bash
curl -H "x-user-id: user1" http://localhost:3000/api/messages
```

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your MongoDB connection string
```

3. Start the server:
```bash
npm start
# or for development:
npm run dev
```

## Features

- ✅ Text and file message support
- ✅ Get conversation history between two users
- ✅ Get last message from each conversation
- ✅ File upload with unique naming
- ✅ MongoDB integration with Mongoose
- ✅ Error handling and validation
- ✅ CORS support

## Notes

- Current authentication uses `x-user-id` header for simplicity
- In production, implement proper JWT-based authentication
- Files are stored in `/uploads` directory
- MongoDB indexes for efficient message queries
