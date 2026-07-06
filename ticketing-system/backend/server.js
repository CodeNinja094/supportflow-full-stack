const express = require("express");
const { connectdb, getdb } = require("./utils/database");
const authRouter = require("./routes/authRoutes");
const ticketRouter = require("./routes/ticketRoutes");
const msgRouter = require("./routes/msgRoutes");
const adminRouter = require("./routes/adminRoutes");
const seedData = require("./seed/seedData");
const { Server } = require("socket.io");
const { createServer } = require("http");
require("dotenv").config({ quiet: true });

const cors = require("cors");
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE"],
  },
});

const corsOptions = {
  origin: process.env.CLIENT_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api", ticketRouter);
app.use("/api/tickets/", msgRouter);
app.use("/api/admin", adminRouter);

async function startServer(MONGO_URI, PORT) {
  try {
    await connectdb(MONGO_URI);

    console.log("Starting data seeding...");
    await seedData.seedUser();
    await seedData.seedTicket();
    console.log("Seeding completed successfully!");

    io.on("connection", (socket) => {
      // console.log("a user connected");

      socket.on("join_room", ({ name, roomId }) => {
        socket.join(roomId);
        // console.log(`${name} joined roomId ${roomId}`);
      });

      socket.on("message", ({ roomId, msg }) => {
        socket.to(roomId).emit("message", msg);
      });

      socket.on("leaveRoom", ({ name, roomId }) => {
        socket.leave(roomId);
        // console.log(`${name} left room: ${roomId}`);
      });

      socket.on("disconnect", () => {
        // console.log("user disconnected");
      });
    });

    server.listen(PORT, async () => {
      console.log(`Server Running on PORT ${PORT}`);
    });
  } catch (error) {
    console.log(error);
  }
}

startServer(process.env.MONGO_URI, process.env.PORT);
