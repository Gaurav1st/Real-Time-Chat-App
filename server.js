// import express from "express";
// import http from "http";
// import { Server } from "socket.io";
// import cors from "cors";

// const app = express();

// app.use(cors());

// const server = http.createServer(app);

// const io = new Server(server, {
//   cors: {
//     origin: "*",
//   },
// });

// io.on(
//   "connection",
//   (
//     socket, //connection is a event which is triggered when a user connects to the server and socket is a object which is used to communicate with the user
//   ) => {
//     console.log("User Connected to server", socket.id);

//     socket.on(
//       "send-message",
//       (
//         message, //socket.on is listener which is used to listen to the event and message is a data which is sent by the user
//       ) => {
//         console.log("message recieved is ", message);

//         //.on is used to listen to the event and .emit is used to send the event to the user

//         io.emit("receive-message", message); //io.emit is used to send the message to all the users connected to the server
//         socket.emit("receive-message", message + "killing movies"); //socket.emit is used to send the message to the user who sent the message
//         socket.broadcast.emit("receive-message", message + "killer movies"); //socket.broadcast.emit is used to send the message to all the users except the user who sent the message
//       },
//     );

//     socket.on("join-room", (roomName) => {
//       socket.join(roomName);
//       console.log(`User ${socket.id} joined room: ${roomNae}`);
//       socket
//         .to(roomName)
//         .emit(`user-joined",'User ${socket.id} joined the room.`);
//       socket.to(roomName).emit("receive-room-message", {
//         senderName,
//         message,
//       });
//     });

//     socket.on("disconnect", () => {
//       console.log("User disconnected", socket.id);
//     });
//   },
// );

// server.listen(3000, () => {
//   console.log("Server is connected");
// });






//Normalized backend 


// import express from "express";
// import http from "http";
// import { Server } from "socket.io";
// import cors from "cors";

// const app = express();
// app.use(cors());

// const server = http.createServer(app);

// const io = new Server(server, {
//   cors: {
//     origin: "*",
//   },
// });

// io.on("connection", (socket) => {
//   console.log("User Connected to server:", socket.id);

//   // 1. Room join karne ke liye
//   socket.on("join-room", (roomName) => {
//     socket.join(roomName);
//     console.log(`User ${socket.id} joined room: ${roomName}`);

//     // Room ke baaki logo ko notify karo
//     socket.to(roomName).emit("user-joined", `User ${socket.id} joined the room.`);
//   });

//   // 2. Room me message bhejne ke liye
//   socket.on("send-room-message", (data) => {
//     // data = { roomName: "room-101", message: "Hello", senderName: "UserA" }
//     console.log(`Message in ${data.roomName}:`, data.message);

//     // Sender ko chhodkar room ke baaki logo ko message bhejna
//     socket.to(data.roomName).emit("receive-room-message", {
//       senderName: data.senderName,
//       message: data.message,
//     });
//   });

  

//   // 3. Simple broadcast (Bina room ke sabhi users ke liye)
//   socket.on("send-message", (message) => {
//     console.log("Message received:", message);
//     socket.broadcast.emit("receive-message", message);
//   });

//   // 4. Disconnect hone par
//   socket.on("disconnect", () => {
//     console.log("User disconnected:", socket.id);
//   });
// });

// server.listen(3000, () => {
//   console.log("Server is running on port 3000");
// });


import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import { fileURLToPath } from "url";
import path from "path";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());

app.use(express.static(path.join(__dirname, "Frontend")));

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

// Room users track karne ke liye: { "room-101": { socketId: "UserName" } }
const roomUsers = {};

io.on("connection", (socket) => {
  console.log("User Connected:", socket.id);

  // 1. Join Room
  socket.on("join-room", ({ roomName, userName }) => {
    socket.join(roomName);
    socket.roomName = roomName;
    socket.userName = userName;

    if (!roomUsers[roomName]) {
      roomUsers[roomName] = {};
    }
    roomUsers[roomName][socket.id] = userName;

    // Room ke updated members sabhi ko bhejo
    io.to(roomName).emit("update-user-list", Object.values(roomUsers[roomName]));
    socket.to(roomName).emit("user-joined", `${userName} joined the room.`);
  });

  // 2. Send Message
  socket.on("send-room-message", (data) => {
    socket.to(data.roomName).emit("receive-room-message", {
      senderName: data.senderName,
      message: data.message,
    });
  });

  // 3. Typing
  socket.on("typing", ({ roomName, userName }) => {
    socket.to(roomName).emit("user-typing", `${userName} is typing...`);
  });

  socket.on("stop-typing", ({ roomName }) => {
    socket.to(roomName).emit("user-stop-typing");
  });

  // 4. Leave Room helper
  const handleLeave = (socket) => {
    const { roomName, userName } = socket;
    if (roomName && roomUsers[roomName]) {
      delete roomUsers[roomName][socket.id];
      socket.leave(roomName);
      
      io.to(roomName).emit("update-user-list", Object.values(roomUsers[roomName]));
      socket.to(roomName).emit("user-left", `${userName || "A user"} left the room.`);
      
      socket.roomName = null;
      socket.userName = null;
    }
  };

  socket.on("leave-room", () => handleLeave(socket));
  socket.on("disconnect", () => handleLeave(socket));
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("Server running on port 3000");
});