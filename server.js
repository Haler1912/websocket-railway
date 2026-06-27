const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;

const wss = new WebSocket.Server({ port: PORT });

console.log(`WebSocket Server running on port ${PORT}`);
console.log(`URL: ws://localhost:${PORT}`);

let connectionCount = 0;

wss.on('connection', (ws, req) => {
  connectionCount++;
  const clientIP = req.socket.remoteAddress;
  const connectionId = connectionCount;
  
  console.log(`[${connectionId}] Client connected from ${clientIP}`);
  console.log(`Total connections: ${wss.clients.size}`);

  // Welcome message
  ws.send(JSON.stringify({ 
    type: 'welcome',
    connectionId: connectionId,
    message: 'Connected to Railway WebSocket Server!',
    serverTime: new Date().toISOString()
  }));

  // Handle incoming messages
  ws.on('message', (data) => {
    const message = data.toString();
    console.log(`[${connectionId}] Received: ${message}`);
    
    let response;
    try {
      const parsed = JSON.parse(message);
      
      // Broadcast to all clients
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'broadcast',
            connectionId: connectionId,
            data: parsed,
            timestamp: new Date().toISOString()
          }));
        }
      });
    } catch (e) {
      // Plain text message
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'broadcast',
            connectionId: connectionId,
            data: message,
            timestamp: new Date().toISOString()
          }));
        }
      });
    }
  });

  ws.on('close', () => {
    console.log(`[${connectionId}] Client disconnected`);
    console.log(`Remaining connections: ${wss.clients.size}`);
  });

  ws.on('error', (error) => {
    console.log(`[${connectionId}] Error:`, error.message);
  });
});

// Heartbeat every 30 seconds
setInterval(() => {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({
        type: 'heartbeat',
        time: new Date().toISOString(),
        connections: wss.clients.size
      }));
    }
  });
}, 30000);

console.log('Waiting for connections...');
