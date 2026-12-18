const express = require('express');
const {
  getApplications,
  getApplicationStats,
  createApplication,
  getApplicationById,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createApplicationSchema,
  updateApplicationSchema,
  applicationQuerySchema,
} = require('../middleware/applicationValidator');

const router = express.Router();

// Every application endpoint requires an authenticated user
router.use(protect);

// /stats must be registered before /:id so "stats" is not parsed as an ObjectId
router.get('/stats', getApplicationStats);

router.get('/', validate(applicationQuerySchema, 'query'), getApplications);
router.post('/', validate(createApplicationSchema), createApplication);
router.get('/:id', getApplicationById);
router.patch('/:id', validate(updateApplicationSchema), updateApplication);
router.delete('/:id', deleteApplication);

module.exports = router;
