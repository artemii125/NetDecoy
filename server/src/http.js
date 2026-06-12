export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function asyncHandler(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

export function notFoundHandler(request, _response, next) {
  next(new HttpError(404, `Маршрут ${request.method} ${request.path} не найден`));
}

export function errorHandler(error, _request, response, _next) {
  const status = error.status || 500;

  if (status >= 500) {
    console.error(error);
  }

  response.status(status).json({
    message: status >= 500 ? "Внутренняя ошибка сервера" : error.message,
    details: error.details || null,
  });
}
