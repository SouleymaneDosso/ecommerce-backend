const mongoose = require("mongoose");

/* =========================
   ÉTAPES DE PAIEMENT (THÉORIQUE)
   ========================= */
const PaiementStepSchema = new mongoose.Schema(
  {
    step: {
      type: Number,
      required: true,
    },

    amountExpected: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["UNPAID", "PENDING", "PAID"],
      default: "UNPAID",
    },

    validatedAt: {
      type: Date,
    },
  },
  { _id: false },
);

/* =========================
   PAIEMENT ENVOYÉ PAR LE CLIENT
   ========================= */
const PaiementRecuSchema = new mongoose.Schema(
  {
    step: {
      type: Number,
      required: true,
    },

    service: {
      type: String,
      enum: ["orange", "wave"],
      required: true,
    },

    numeroClient: {
      type: String,
      required: true,
    },

    reference: {
      type: String,
      required: true,
    },

    montantEnvoye: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "REJECTED"],
      default: "PENDING",
    },

    adminComment: {
      type: String,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },

    confirmedAt: {
      type: Date,
    },
  },
  { timestamps: false },
);

/* =========================
   PRODUITS COMMANDÉS
   ========================= */
/* =========================
   PRODUITS COMMANDÉS
   ========================= */
const PanierItemSchema = new mongoose.Schema(
  {
    produitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Produits",
      required: true,
    },
    nom: { type: String, required: true }, // snapshot du nom
    prix: { type: Number, required: true }, // snapshot du prix
    image: { type: String }, // snapshot image
    quantite: { type: Number, required: true, min: 1 },
    couleur: String,
    taille: String,
  },
  { _id: false },
);

/* =========================
   COMMANDE
   ========================= */
const CommandeSchema = new mongoose.Schema(
  {
    /* ---------- CLIENT ---------- */
    client: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      nom: { type: String, required: true },
      prenom: { type: String, required: true },
      adresse: { type: String, required: true },
      ville: { type: String, required: true },
      codePostal: { type: String, required: true },
      pays: { type: String, required: true },
      numero: {
        type: String,
        required: true,
        trim: true,
      },
      // ==============================
      // POSITION GPS CLIENT
      // ==============================
      localisation: {
        latitude: {
          type: Number,
          default: null,
        },

        longitude: {
          type: Number,
          default: null,
        },

        derniereMiseAJour: {
          type: Date,
          default: null,
        },
      },
    },

    numeroCommande: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    /* ---------- PANIER ---------- */
    panier: {
      type: [PanierItemSchema],
      required: true,
      validate: (v) => v.length > 0,
    },

    total: {
      type: Number,
      required: true,
      min: 0,
    },
    fraisLivraison: {
      type: Number,
      default: 0,
    },

    /* ---------- LIVRAISON ---------- */
    livraison: {
      livreurId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Livreur",
        default: null,
      },

      prixTrajet: {
        type: Number,
        default: 0,
        min: 0,
      },

      prixChoisiParLivreur: {
        type: Boolean,
        default: false,
      },

      assigneeAt: {
        type: Date,
        default: null,
      },

      prixTrajetChoisiAt: {
        type: Date,
        default: null,
      },

      accepteAt: {
        type: Date,
        default: null,
      },

      livreAt: {
        type: Date,
        default: null,
      },

      statut: {
        type: String,
        enum: [
          "NOT_STARTED",
          "SEARCHING",
          "REQUESTED",
          "ACCEPTED",
          "PICKING_UP",
          "IN_DELIVERY",
          "DELIVERED",
          "CANCELLED",
        ],
        default: "NOT_STARTED",
      },
      abandons: [
        {
          _id: false,
          livreurId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Livreur",
          },
          motif: { type: String, trim: true, maxlength: 300 },
          etape: String,
          date: { type: Date, default: Date.now },
        },
      ],
    },

    /* =========================
   DEMANDE D'ANNULATION LIVRAISON
   ========================= */

    demandeAnnulation: {
      statut: {
        type: String,
        enum: ["NONE", "PENDING", "APPROVED", "REJECTED"],
        default: "NONE",
      },

      motif: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },

      livreurId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Livreur",
        default: null,
      },
      etape: {
        type: String,
        enum: ["ACCEPTED", "PICKING_UP", "IN_DELIVERY"],
        default: null,
      },

      date: {
        type: Date,
        default: null,
      },

      traiteAt: {
        type: Date,
        default: null,
      },

      commentaireAdmin: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },
    },

    totalProduits: {
      type: Number,
      required: true,
    },
    /* ---------- CONFIG PAIEMENT ---------- */
    modePaiement: {
      type: String,
      enum: ["full", "installments", "cod"],
      default: "full",
    },

    servicePaiement: {
      type: String,
      enum: ["orange", "wave", "livraison"],
      required: false,
    },

    /* ---------- PAIEMENTS ---------- */
    paiements: {
      type: [PaiementStepSchema],
      required: true,
    },

    paiementsRecus: {
      type: [PaiementRecuSchema],
      default: [],
    },

    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date },

    /* ---------- STATUT ---------- */
    statusCommande: {
      type: String,
      enum: [
        "PENDING",
        "PARTIALLY_PAID",
        "PAID",
        "CONFIRMED",
        "DELIVERED",
        "SHIPPED",
        "CANCELLED",
      ],
      default: "PENDING",
    },
    // Suivi de la réservation du stock
    stockReserve: {
      type: Boolean,
      default: false,
    },

    // Empêche de restituer le stock plusieurs fois
    stockRestitue: {
      type: Boolean,
      default: false,
    },
    commentaireAnnulation: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

/* =========================
   INDEXES PERFORMANCE
   ========================= */
CommandeSchema.index({ "client.userId": 1 });
CommandeSchema.index({ statusCommande: 1 });
CommandeSchema.index({ "paiementsRecus._id": 1 });
CommandeSchema.index({ numeroCommande: 1 }, { unique: true, sparse: true });
CommandeSchema.index({ "demandeAnnulation.statut": 1 });
CommandeSchema.index({ "demandeAnnulation.livreurId": 1 });

module.exports = mongoose.model("Commandeapi", CommandeSchema);
