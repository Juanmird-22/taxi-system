import jwt from "jsonwebtoken";

export const verificarToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ mensaje: "Token requerido" });
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = decoded;
    req.user    = decoded; // compatibilidad con rutas existentes
    next();
  } catch {
    res.status(401).json({ mensaje: "Token inválido o expirado" });
  }
};

// Alias para rutas existentes que importan { authenticate }
export const authenticate = verificarToken;

export const requireRole = (rol) => (req, res, next) => {
  const userRol = req.usuario?.rol ?? req.user?.role;
  if (userRol !== rol) {
    return res.status(403).json({ mensaje: "Acceso denegado" });
  }
  next();
};
