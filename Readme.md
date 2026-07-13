# Syncly - Real-Time Collaborative Text Editor

## Overview

Syncly is a production-oriented real-time collaborative text editor built from scratch using a custom Character-based CRDT (Conflict-free Replicated Data Type). The project demonstrates how distributed systems can achieve eventual consistency without relying on external CRDT libraries.

Unlike editors that depend on frameworks such as Yjs or Automerge, Syncly implements its own synchronization algorithm, offline support, acknowledgement mechanism, operation retry logic, and persistent storage.

This project was built to gain a deep understanding of distributed systems, real-time synchronization, conflict resolution, and collaborative editing.

---

## Features

* Real-time collaborative editing
* Custom Character-based CRDT implementation
* Multiple users editing the same document simultaneously
* Offline editing support
* Automatic synchronization after reconnection
* Eventual consistency across all clients
* Reliable message delivery using acknowledgements
* Automatic retry for unacknowledged operations
* Idempotent operation processing
* Persistent document storage using MongoDB
* WebSocket communication using Socket.IO
* React frontend with live updates

---

## Tech Stack

### Frontend

* React
* Vite
* Socket.IO Client

### Backend

* Node.js
* Express.js
* Socket.IO
* MongoDB
* Mongoose

---

## Architecture

```
React Client
      │
      │ WebSocket
      ▼
Express + Socket.IO Server
      │
      ▼
Custom CRDT Engine
      │
      ▼
MongoDB
```

---

## How It Works

Every character inserted into the document is stored as an independent object instead of a simple string.

Each character contains:

* Unique ID
* Character value
* Parent (afterId)
* Actor ID
* Sequence number
* Tombstone flag

Example:

```
[
  {
    id: "a1",
    value: "H",
    afterId: null,
    deleted: false
  },
  {
    id: "a2",
    value: "i",
    afterId: "a1",
    deleted: false
  }
]
```

The visible document is reconstructed by traversing these character relationships.

---

## CRDT Operations

### Insert

Creates a new character object and links it to the previous character using `afterId`.

Example:

```
Insert 'A'

id: c101
afterId: c100
```

---

### Delete

Characters are never physically removed.

Instead they are marked as deleted.

```
deleted = true
```

This preserves operation history and guarantees convergence.

---

## Offline Synchronization

Syncly allows users to continue editing while disconnected.

During offline mode:

* Operations are stored locally
* Every operation receives a unique operation ID
* Operations remain in the pending queue

When the client reconnects:

* Pending operations are resent
* Missing server operations are fetched
* Both operation streams merge automatically
* Every client converges to the same document state

---

## Reliable Messaging

Each operation is acknowledged by the server.

Workflow:

```
Client
   │
Send Operation
   │
   ▼
Server
   │
Apply Operation
   │
Persist to MongoDB
   │
Broadcast
   │
Send ACK
   │
   ▼
Client removes operation from pending queue
```

If an acknowledgement is not received within the retry interval, the client automatically retransmits the operation.

---

## Duplicate Protection

Every operation contains a globally unique operation ID.

The server maintains a set of processed operations.

If the same operation is received multiple times, it is ignored.

This guarantees idempotent processing.

---

## Persistence

Every document is stored in MongoDB.

The database stores:

* Character state
* Operation history
* Processed operation IDs
* Global server sequence number

This enables recovery after server restarts without losing document state.

---

## Project Structure

```
syncly/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── server.js
│   ├── models/
│   └── package.json
│
└── README.md
```

---

## Installation

### Clone the repository

```bash
git clone <repository-url>
cd syncly
```

### Install frontend

```bash
cd client
npm install
```

### Install backend

```bash
cd ../server
npm install
```

---

## Environment Variables

Create a `.env` file inside the server directory.

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
```

---

## Running the Project

### Start the backend

```bash
cd server
npm start
```

### Start the frontend

```bash
cd client
npm run dev
```

---

## Current Capabilities

* Custom Character-based CRDT
* Real-time synchronization
* Socket.IO communication
* Offline editing
* Automatic reconnection
* Operation acknowledgement
* Retry mechanism
* Idempotent processing
* MongoDB persistence
* Multi-user collaboration

---

## Future Improvements

* User authentication (JWT)
* Presence indicators
* Snapshots for faster document loading
* Undo / Redo support
* Redis Pub/Sub for horizontal scaling
* Rich text editing
* Document permissions
* Cursor presence
* Typing indicators
* Version history

---

## Learning Outcomes

This project covers concepts commonly used in distributed systems and collaborative applications, including:

* CRDTs
* Eventual Consistency
* Conflict Resolution
* Distributed Data Structures
* WebSockets
* Offline Synchronization
* Reliable Messaging
* Idempotency
* Persistence
* Real-Time Systems Design

---

## License

This project is intended for educational purposes and serves as a practical implementation of real-time collaborative editing concepts.
