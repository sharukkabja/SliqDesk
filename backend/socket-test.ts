import { io } from "socket.io-client";

const token = process.env.SOCKET_TEST_TOKEN;

if (!token) {
  throw new Error("SOCKET_TEST_TOKEN environment variable is required");
}

const socket = io("http://localhost:5000", {
  auth: {
    token,
  },
});

socket.on("connect", () => {
  console.log("Connected:", socket.id);
});

socket.on("connect_error", (error) => {
  console.log("Connection error:", error.message);
});

socket.on("notification:new", (notification) => {
  console.log("New notification received:", notification);
});
