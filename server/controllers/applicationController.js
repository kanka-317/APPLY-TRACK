const mongoose = require('mongoose');
const Application = require('../models/Application');
const { APPLICATION_STATUSES } = require('../models/Application');
const { AppError } = require('../middleware/errorHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Loads an application by ID and enforces that it belongs to the requesting user.
 * Distinguishes malformed ID (400), missing record (404), and cross-user access (403).
 */
async function findOwnedApplication(applicationId, userId) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new AppError('Invalid application ID', 400);
  }

  const application = await Application.findById(applicationId);
  if (!application) {
    throw new AppError('Application not found', 404);
  }

  if (application.user.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to access this application', 403);
  }

  return application;
}

/**
 * GET /api/applications
 * Lists only the authenticated user's applications, with optional status filter,
 * case-insensitive company/role search, and deadline or createdAt sorting.
 */
async function getApplications(req, res) {
  const { status, search, sort } = req.validatedQuery || {};
  const match = { user: req.user._id };

  if (status) {
    match.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    match.$or = [{ company: regex }, { role: regex }];
  }

  const normalizedSort =
    sort === 'deadline' ? 'deadline_asc' : sort === '-deadline' ? 'deadline_desc' : sort;

  if (normalizedSort === 'deadline_asc' || normalizedSort === 'deadline_desc') {
    const direction = normalizedSort === 'deadline_asc' ? 1 : -1;

    // Sort applications with a deadline before null-deadline entries in both directions
    const applications = await Application.aggregate([
      { $match: match },
      {
        $addFields: {
          hasDeadline: { $cond: [{ $ne: ['$deadline', null] }, 0, 1] },
        },
      },
      { $sort: { hasDeadline: 1, deadline: direction, createdAt: -1 } },
      {
        $project: {
          id: '$_id',
          _id: 0,
          user: 1,
          company: 1,
          role: 1,
          link: 1,
          status: 1,
          appliedDate: 1,
          deadline: 1,
          notes: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  }

  const sortOrder = normalizedSort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
  const applications = await Application.find(match).sort(sortOrder);

  return res.status(200).json({
    success: true,
    count: applications.length,
    applications,
  });
}

/**
 * GET /api/applications/stats
 * Returns per-status counts and applications with deadlines in the next 7 days
 * scoped strictly to the authenticated user.
 */
async function getApplicationStats(req, res) {
  const statusCountsAgg = await Application.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const countsByStatus = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});

  let total = 0;
  for (const entry of statusCountsAgg) {
    if (entry._id in countsByStatus) {
      countsByStatus[entry._id] = entry.count;
    }
    total += entry.count;
  }

  // Anchor window at UTC start-of-today so date-only deadlines due today (00:00Z) stay included
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const sevenDaysEnd = new Date(startOfToday);
  sevenDaysEnd.setUTCDate(sevenDaysEnd.getUTCDate() + 7);
  sevenDaysEnd.setUTCHours(23, 59, 59, 999);

  const upcomingDeadlines = await Application.find({
    user: req.user._id,
    deadline: { $gte: startOfToday, $lte: sevenDaysEnd },
  }).sort({ deadline: 1, createdAt: -1 });

  return res.status(200).json({
    success: true,
    total,
    countsByStatus,
    upcomingDeadlines,
  });
}

/**
 * POST /api/applications
 * Creates an application owned by the authenticated user.
 */
async function createApplication(req, res) {
  const application = await Application.create({
    ...req.body,
    user: req.user._id,
  });

  return res.status(201).json({
    success: true,
    application,
  });
}

/**
 * GET /api/applications/:id
 */
async function getApplicationById(req, res) {
  const application = await findOwnedApplication(req.params.id, req.user._id);

  return res.status(200).json({
    success: true,
    application,
  });
}

/**
 * PATCH /api/applications/:id
 */
async function updateApplication(req, res) {
  const application = await findOwnedApplication(req.params.id, req.user._id);

  Object.assign(application, req.body);
  await application.save();

  return res.status(200).json({
    success: true,
    application,
  });
}

/**
 * DELETE /api/applications/:id
 */
async function deleteApplication(req, res) {
  const application = await findOwnedApplication(req.params.id, req.user._id);

  await application.deleteOne();

  return res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
  });
}

module.exports = {
  getApplications,
  getApplicationStats,
  createApplication,
  getApplicationById,
  updateApplication,
  deleteApplication,
};
