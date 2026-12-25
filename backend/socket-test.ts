import { io } from "socket.io-client";

const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJvcmdhbml6YXRpb25JZCI6IjYzMjJmODZhLWNlMzUtNDYyOS1hNjczLTcyZmNhODFlZDkyMiIsInJvbGUiOiJBR0VOVCIsImlhdCI6MTc5ODIwNzg0MSwiZXhwIjoxNzk4MjA4NzQxLCJzdWIiOiJjNjMwYjg1My02NDg4LTRmMWQtOGQ3NC1iOWRjMDhjYTNhZDAifQ.9waGxzcJ0HA2vS6uIjC9ki9Nag1eAOSNCuDULm84-0w";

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