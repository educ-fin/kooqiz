/**
 * src/utils/apiResponse.js
 * Helpers pour des réponses JSON cohérentes sur toute l'API
 */

/**
 * Réponse succès
 * @param {Response} res
 * @param {number}   statusCode
 * @param {string}   message
 * @param {*}        data
 * @param {Object}   meta  - pagination, etc.
 */
const sendSuccess = (res, statusCode = 200, message = 'Succès', data = null, meta = null) => {
  const body = { success: true, message };
  if (data !== null)  body.data = data;
  if (meta !== null)  body.meta = meta;
  return res.status(statusCode).json(body);
};

/**
 * Réponse erreur
 */
const sendError = (res, statusCode = 500, message = 'Erreur serveur', errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (process.env.NODE_ENV === 'development') body.statusCode = statusCode;
  return res.status(statusCode).json(body);
};

/**
 * Meta pagination
 */
const paginationMeta = (total, page, limit) => ({
  total,
  page:       parseInt(page),
  limit:      parseInt(limit),
  totalPages: Math.ceil(total / limit),
  hasNext:    page * limit < total,
  hasPrev:    page > 1,
});

module.exports = { sendSuccess, sendError, paginationMeta };
