const http = require("http");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const app = require("./app");
const { Server } = require("socket.io");

// Modèles
const Livreur = require("./models/livreur");
const Admin = require("./models/admin");
const Commande = require("./models/paiementmodel");

// ======================================================
// PORT
// ======================================================

const portNormal = (val) => {
  const port = parseInt(val, 10);

  if (isNaN(port)) return val;
  if (port >= 0) return port;

  return false;
};

const port = portNormal(process.env.PORT || "3000");

app.set("port", port);

const server = http.createServer(app);

// ======================================================
// ORIGINES AUTORISÉES
// ======================================================

const allowedOrigins = [
  "http://localhost:5173",
  "https://ecommer-numa.vercel.app",
  "https://numa.luxe",
  "https://www.numa.luxe",
];

// ======================================================
// SOCKET.IO
// ======================================================

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  },
});

app.set("io", io);

// ======================================================
// AUTHENTIFICATION SOCKET.IO
// ======================================================

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentification requise"));
    }

    // CLIENT
    try {
      if (process.env.JWT_SECRET_CLIENT) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_CLIENT);

        if (!decoded.userId) {
          return next(new Error("Token client invalide"));
        }

        socket.data.role = "client";
        socket.data.userId = String(decoded.userId);

        return next();
      }
    } catch (error) {
      // Essayer le rôle suivant
    }

    // LIVREUR
    try {
      if (process.env.JWT_SECRET_LIVREUR) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_LIVREUR);

        if (!decoded.userId) {
          return next(new Error("Token livreur invalide"));
        }

        const livreur = await Livreur.findById(decoded.userId);

        if (!livreur || !livreur.actif) {
          return next(new Error("Compte livreur invalide ou désactivé"));
        }

        socket.data.role = "livreur";
        socket.data.userId = String(livreur._id);

        return next();
      }
    } catch (error) {
      // Essayer le rôle suivant
    }

    // ADMINISTRATEUR
    try {
      if (process.env.JWT_SECRET) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded.userId) {
          return next(new Error("Token administrateur invalide"));
        }

        const admin = await Admin.findById(decoded.userId);

        if (!admin) {
          return next(new Error("Administrateur introuvable"));
        }

        socket.data.role = "admin";
        socket.data.userId = String(admin._id);

        return next();
      }
    } catch (error) {
      // Aucun rôle valide
    }

    return next(new Error("Token invalide ou expiré"));
  } catch (error) {
    console.error("SOCKET AUTH ERROR:", error.message);
    return next(new Error("Erreur d'authentification"));
  }
});

// ======================================================
// CONNEXION SOCKET
// ======================================================

io.on("connection", (socket) => {
  console.log(`🟢 Socket connecté : ${socket.id} | Rôle : ${socket.data.role}`);

  // ====================================================
  // SALON UTILISATEUR
  // ====================================================

  socket.on("join_room", (userId) => {
    if (!userId) return;

    // Un utilisateur ne peut rejoindre que son propre salon.
    if (String(userId) !== socket.data.userId) {
      return socket.emit("socket_error", "Accès au salon refusé");
    }

    const room = `user:${socket.data.userId}`;

    socket.join(room);

    console.log(`👤 ${socket.id} rejoint ${room}`);
  });


  // ====================================================
// SALON ADMINISTRATEUR
// ====================================================

if (socket.data.role === "admin") {
  socket.join("admin");
  console.log(`👑 Administrateur connecté au salon admin : ${socket.id}`);
}

if (socket.data.role === "livreur") {
  socket.join("livreurs");
  console.log(`🛵 Livreur connecté au salon livreurs : ${socket.id}`);
}

  // ====================================================
  // SALON COMMANDE
  // ====================================================

  socket.on("join_commande", async (commandeId) => {
    try {
      if (!commandeId || !mongoose.Types.ObjectId.isValid(commandeId)) {
        return socket.emit("socket_error", "Identifiant de commande invalide");
      }

      const commande = await Commande.findById(commandeId)
        .select("client.userId livraison.livreurId")
        .lean();

      if (!commande) {
        return socket.emit("socket_error", "Commande introuvable");
      }

      const userId = socket.data.userId;

      const estClient =
        socket.data.role === "client" &&
        String(commande.client?.userId) === userId;

      const estLivreur =
        socket.data.role === "livreur" &&
        String(commande.livraison?.livreurId) === userId;

      const estAdmin = socket.data.role === "admin";

      if (!estClient && !estLivreur && !estAdmin) {
        return socket.emit("socket_error", "Accès à cette commande refusé");
      }

      const room = `commande:${commandeId}`;

      socket.join(room);

      console.log(`📦 ${socket.id} rejoint ${room}`);
    } catch (error) {
      console.error("JOIN COMMANDE ERROR:", error.message);
      socket.emit("socket_error", "Impossible de rejoindre cette commande");
    }
  });

  // ====================================================
  // QUITTER UN SALON COMMANDE
  // ====================================================

  socket.on("leave_commande", (commandeId) => {
    if (!commandeId) return;

    const room = `commande:${commandeId}`;

    socket.leave(room);

    console.log(`📦 ${socket.id} quitte ${room}`);
  });

  // ====================================================
  // DÉCONNEXION
  // ====================================================

  socket.on("disconnect", () => {
    console.log("🔴 Socket déconnecté :", socket.id);
  });
});

// ======================================================
// ERREURS SERVEUR
// ======================================================

const erreur = (error) => {
  if (error.syscall !== "listen") {
    throw error;
  }

  const message = `port ${port}`;

  switch (error.code) {
    case "EACCES":
      console.error(message + " : authentification nécessaire");
      process.exit(1);
      break;

    case "EADDRINUSE":
      console.error(message + " : port déjà utilisé");
      process.exit(1);
      break;

    default:
      throw error;
  }
};

server.on("error", erreur);

server.on("listening", () => {
  console.log(`🚀 Serveur lancé sur le port ${port}`);
});

// ======================================================
// DÉMARRAGE APRÈS CONNEXION MONGODB
// ======================================================

const startServer = async () => {
  try {
    console.log("⏳ Attente de la connexion MongoDB...");

    await mongoose.connection.asPromise();

    console.log("✅ MongoDB est prêt.");

    server.listen(port);
  } catch (error) {
    console.error(
      "❌ Impossible de démarrer le serveur : MongoDB indisponible.",
      error,
    );

    process.exit(1);
  }
};

startServer();
