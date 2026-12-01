const Admin = require("../models/admin");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

exports.signup = async (req, res, next) => {
  try {
    // Vérifier si un administrateur existe déjà
    const adminExist = await Admin.findOne();

    if (adminExist) {
      return res.status(403).json({
        message: "Un administrateur existe déjà. Création interdite."
      });
    }

    // Vérifier si le nom d'utilisateur est déjà utilisé
    const usernameExist = await Admin.findOne({
      username: req.body.username
    });

    if (usernameExist) {
      return res.status(400).json({
        message: "Nom d'utilisateur déjà utilisé"
      });
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    const admin = new Admin({
      username: req.body.username,
      password: hashedPassword
    });

    await admin.save();

    res.status(201).json({
      message: "Administrateur créé avec succès !"
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.login = async (req, res, next) => {
  try {
    const admin = await Admin.findOne({ username: req.body.username });
    if (!admin) {
      return res.status(401).json({ message: "mot de passe incorrecte" });
    }
    const comparaison = await bcrypt.compare(req.body.password, admin.password);
    if (!comparaison) {
      return res.status(401).json({ message: "mot de passe incorrecte" });
    }
    res.status(200).json({
        userId: admin._id,
        token: jwt.sign({userId: admin._id },
            process.env.JWT_SECRET, 
            {expiresIn: '2h' }
        )
    })
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
