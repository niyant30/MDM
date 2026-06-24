// require('dotenv').config();
// const express = require('express');
// const cors = require('cors');
// const apiRouter = require("./api");

// const app = express();
// const PORT = process.env.PORT || 3000;

// app.use(cors());
// app.use(express.json());

// // Mount at root so paths in Angular (e.g. /api/mdm/systems) work correctly
// app.use('/', apiRouter);
// app.use('/MDMAPI', apiRouter);
// app.use('/portal/mdmapi', apiRouter);
// app.use('/Applications/mdmapi', apiRouter);



// app.listen(PORT, () => {
//     console.log(`🚀 API Service Backend running on http://localhost:${PORT}`);
// });


const dotenv = require('dotenv');
const path = require('path');

// 🟢 Dynamically load the .env file
const envFile = `.env.${process.env.NODE_ENV || 'production'}`;
dotenv.config({ path: path.resolve(process.cwd(), envFile) });
console.log('.env',envFile,process.env.NODE_ENV)
const express = require('express');
const cors = require('cors');
const http = require('http'); // 🟢 Required for Socket.io
const { Server } = require('socket.io'); // 🟢 Required for Socket.io
const util = require('util'); 
const apiRouter = require("./api");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Mount API routes
app.use('/', apiRouter);
app.use('/MDMAPI', apiRouter);
app.use('/portal/mdmapi', apiRouter);
app.use('/Applications/mdmapi', apiRouter);

// ---------------------------------------------------------
// 🟢 LIVE TERMINAL (SOCKET.IO) SETUP
// ---------------------------------------------------------
const server = http.createServer(app);
// const io = new Server(server, {
//     cors: { origin: 'https://ecomapplication.lthed.com', methods:["GET", "POST"] } ,
//     path:"/MDMAPI/socket.io"    
// });
// server.js

// ... after your dotenv.config() call ...

const io = new Server(server, {
    cors: { 
        // 🟢 Dynamically allow the Angular URL from .env
        origin: process.env.CORS_ORIGIN || 'dev', 
        methods: ["GET", "POST"] 
    },
    // 🟢 Dynamically set the path (e.g., /MDMAPI/socket.io)
    path: process.env.SOCKET_PATH || '/socket.io'
});

console.log(`📡 Socket.io configured for origin: ${process.env.CORS_ORIGIN}`);
console.log(`🛣️ Socket path set to: ${process.env.SOCKET_PATH}`);

// Intercept console.log and console.error
const originalLog = console.log;
const originalError = console.error;

console.log = function (...args) {
    originalLog.apply(console, args); 
    const message = util.format(...args); 
    io.emit('backend-log', { type: 'info', message, time: new Date() }); 
};

console.error = function (...args) {
    originalError.apply(console, args);
    const message = util.format(...args);
    io.emit('backend-log', { type: 'error', message, time: new Date() });
};

// ---------------------------------------------------------
// START SERVER
// ---------------------------------------------------------
server.listen(PORT, () => {
    console.log(`🚀 API Service Backend running on http://localhost:${PORT}`);
});
