/**
 * Standardized API Response Helper for SevaGap REST Services (Nandurbar District - LGD 486)
 */

export function successResponse(res, {
  message = 'Data retrieved successfully',
  data = null,
  statusCode = 200,
  dataStatus = 'AUDITED_PROCESSED',
  source = 'Nandurbar Audited Processed Datasets',
  reportingYear = 'UDISE+ 2025-26 / Audited 2026',
  extraMeta = {},
}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta: {
      district: 'Nandurbar (LGD 486)',
      dataStatus,
      source,
      reportingYear,
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
  });
}

export function errorResponse(res, {
  message = 'An unexpected error occurred',
  statusCode = 500,
  errors = null,
  errorCode = 'INTERNAL_ERROR',
}) {
  return res.status(statusCode).json({
    success: false,
    message,
    error: {
      code: errorCode,
      details: errors,
      timestamp: new Date().toISOString(),
    },
  });
}
