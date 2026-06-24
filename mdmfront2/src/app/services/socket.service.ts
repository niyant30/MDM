// src/app/services/socket.service.ts

import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket;

  constructor() {
    // 🟢 Connect to the Node.js backend
    // Make sure the URL and path match where your Node server is hosted
    // this.socket = io("https://ecomapplication.lthed.com", {
    //   path: "/MDMAPI/socket.io",   // This must match your server proxy setup
    //   transports:["websocket"],   // Force websockets for faster connection
    //   withCredentials: true
    // });
    this.socket = io(environment.socketUrl, {
      path: environment.socketPath,
      transports: ["websocket"],
      withCredentials: true
    });
  }

  // 🟢 Method to listen for logs coming from Node.js (server.js)
  onBackendLog(callback: (data: any) => void) {
    this.socket.on('backend-log', callback);
  }

  // 🟢 Method to cleanly close the connection when leaving the page
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}