# Whiteboard Collaboration Application

A real-time collaborative whiteboard application that allows users to collaborate in shared spaces.

## Project Structure

The project is organized into two main directories:

```
whiteboard-app/
├── client/             # Frontend React application
│   ├── public/         # Static files
│   ├── src/            # React source code
│   │   ├── components/ # React components
│   │   ├── services/   # API services
│   │   ├── context/    # React context providers
│   │   └── pages/      # Page components
│   └── package.json    # Frontend dependencies
│
├── server/             # Backend Node.js application
│   ├── middleware/     # Express middleware
│   ├── models/         # Data models
│   ├── routes/         # API routes
│   ├── scripts/        # Utility scripts
│   └── index.js        # Main server file
│
└── package.json        # Project-wide scripts and dependencies
```

## Features

- Real-time collaborative whiteboard
- User authentication and authorization
- Room management for group collaboration
- WebSocket-based communication
- Drawing tools and shape management

## Setup Instructions

### Prerequisites

- Node.js (v14 or later)
- npm (v6 or later)
- MongoDB (local or Atlas connection)

### Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/whiteboard-app.git
   cd whiteboard-app
   ```

2. Install dependencies:
   ```
   npm run install-all
   ```
   This will install dependencies for the root project, client, and server.

3. Create a `.env` file in the server directory with the following variables:
   ```
   PORT=3001
   MONGO_URI=mongodb://localhost:27017/whiteboard
   JWT_SECRET=your-secret-key
   ```

### Running the Application

#### Development Mode

Run both client and server in development mode:
```
npm run dev
```

Run just the server:
```
npm run server
```

Run just the client:
```
npm run client
```

#### Production Mode

Build the client:
```
npm run build
```

Start the production server (which will serve the built client files):
```
npm start
```

### Admin Setup

To create an admin user:
```
npm run create-admin
```

## Testing

To test WebSocket functionality:
```
npm run test-ws
```

## License

MIT 