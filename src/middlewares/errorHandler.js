// Middleware de manejo centralizado de errores
// Captura errores lanzados con next(err) en cualquier controlador
// Diferencia errores operacionales (esperados) de errores de programación

export const errorHandler = (err, _req, res, _next) => {
  // Errores de constraint de PostgreSQL (ej. email duplicado)
  if (err.code === "23505") {
    return res.status(409).json({ message: "El recurso ya existe" });
  }

  const statusCode = err.statusCode ?? 500;
  const message =
    process.env.NODE_ENV === "production" && statusCode === 500
      ? "Error interno del servidor"
      : err.message;

  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({ message });
};
