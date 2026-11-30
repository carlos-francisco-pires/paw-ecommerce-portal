const User = require("../models/User");

// Rejects users whose account has not been approved by an administrator.
// The approval state is read from the database on every request, so a token
// issued before approval (or before an approval is revoked) cannot bypass it.
// Must run after the auth middleware.
module.exports = async function requireApproved(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select("aprovado");
    if (!user) {
      return res.status(401).json({ message: "Utilizador não encontrado" });
    }

    if (!user.aprovado) {
      return res.status(403).json({
        message: "A tua conta de estafeta ainda não foi aprovada pelo administrador",
      });
    }

    next();
  } catch (err) {
    next(err);
  }
};
