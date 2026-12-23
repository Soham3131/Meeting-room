const reportService = require('../services/reportService');

async function getUsageReport(req, res, next) {
  try {
    const report = await reportService.getUsageReport(
      req.user.organisationId,
      req.query.from,
      req.query.to
    );
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

module.exports = { getUsageReport };
