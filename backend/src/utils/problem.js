const TITLES = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

export class AppError extends Error {
  constructor(status, detail, title = TITLES[status] || 'Error') {
    super(detail);
    this.status = status;
    this.title = title;
    this.detail = detail;
  }
}

export function sendProblem(res, status, detail, title = TITLES[status] || 'Error') {
  return res
    .status(status)
    .type('application/problem+json')
    .json({
      type: 'about:blank',
      title,
      status,
      detail,
    });
}