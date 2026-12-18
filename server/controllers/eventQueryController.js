/**
 * Module Owner: Jayavarapu Navya Sree (Event Query API, CSV Export & Integration)
 */
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');

async function queryEvents(req, res, next) {
  try {
    const repos = getRepos();
    const {
      search,
      club,
      category,
      startDate,
      endDate,
      status,
      sortBy = 'date',
      order = 'asc',
      page = '1',
      limit = '10',
    } = req.query;

    const result = await repos.events.queryEvents({
      search,
      club,
      category,
      startDate,
      endDate,
      status,
      sortBy,
      order,
      page: Number(page),
      limit: Number(limit),
      viewerRole: req.user.role,
      viewerId: req.user.id,
    });

    return sendSuccess(
      res,
      200,
      'Events fetched successfully.',
      { events: result.events },
      { pagination: result.pagination }
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = { queryEvents };
