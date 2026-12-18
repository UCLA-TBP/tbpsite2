const express = require('express');
const reviewSessionRouter = express.Router();
const multer = require('multer');
const passport = require('passport');
const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');
const ReviewSession = require('../schemas/ReviewSessionSchema');
const User = require('../schemas/UserSchema');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Recordings can be large; Cloudinary's video limit on the free plan is 100MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const STATUSES = ['upcoming', 'live', 'past'];
const MATERIAL_KEYS = ['slides', 'solutions', 'recording'];
const HOST_FIELDS = 'name.first name.last headshot.url';

// Only logged-in officers/admins may change review sessions.
const requireOfficer = [
  passport.authenticate('jwt', { session: false }),
  (req, res, next) => {
    if (['officer', 'admin'].includes(req.user?.position)) return next();
    res.status(403).json({ message: 'Officers only' });
  },
];

const isHttpUrl = (val) => typeof val === 'string' && /^https?:\/\//i.test(val.trim());
const isYouTubeUrl = (val) =>
  typeof val === 'string' && /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(val.trim());

// Build a clean update object from the request body, ignoring unknown fields.
function parseSessionBody(body) {
  const data = {};
  ['course', 'title'].forEach((key) => {
    if (typeof body[key] === 'string') data[key] = body[key].trim();
  });
  ['startTime', 'endTime'].forEach((key) => {
    if (body[key]) data[key] = new Date(body[key]);
  });
  if (STATUSES.includes(body.status)) data.status = body.status;
  if ('host' in body) data.host = body.host || null;

  ['attendanceFormUrl', 'feedbackFormUrl', 'zoomUrl'].forEach((key) => {
    if (key in body) data[key] = isHttpUrl(body[key]) ? body[key].trim() : '';
  });

  if (body.materials) {
    data.materials = {};
    MATERIAL_KEYS.forEach((key) => {
      const m = body.materials[key];
      if (key === 'recording') {
        // Recordings are YouTube links only, never uploaded files.
        if (m && isYouTubeUrl(m.url)) data.materials.recording = { url: m.url.trim() };
        return;
      }
      if (m && isHttpUrl(m.url)) {
        data.materials[key] = {
          url: m.url.trim(),
          public_id: m.public_id,
          resourceType: m.resourceType,
          filename: m.filename,
        };
      }
    });
  }
  return data;
}

function destroyMaterial(material) {
  if (!material?.public_id) return Promise.resolve();
  return cloudinary.uploader
    .destroy(material.public_id, { resource_type: material.resourceType || 'image' })
    .catch((err) => console.log('Could not delete review session file', err));
}

// ---------- Public ----------

reviewSessionRouter.get('/get-all', (req, res) => {
  ReviewSession.find()
    .populate('host', HOST_FIELDS)
    .sort({ startTime: -1 })
    .then((sessions) => res.send(sessions))
    .catch((err) => {
      console.log(err);
      res.status(500).send('Could not retrieve review sessions');
    });
});

reviewSessionRouter.get('/get/:id', (req, res) => {
  ReviewSession.findById(req.params.id)
    .populate('host', HOST_FIELDS)
    .then((session) => {
      if (!session) return res.status(404).send('Review session not found');
      res.send(session);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send('Could not retrieve review session');
    });
});

// ---------- Officer only ----------

// Officers that can be picked as a host (only public profile fields).
reviewSessionRouter.get('/hosts', requireOfficer, (req, res) => {
  User.find({ position: { $in: ['officer', 'admin'] } })
    .select(HOST_FIELDS)
    .sort('name.first')
    .then((users) => res.send(users))
    .catch((err) => {
      console.log(err);
      res.status(500).send('Could not retrieve officers');
    });
});

const uploadSingleFile = (req, res, next) =>
  upload.single('file')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'File too large' });
    if (err) return next(err);
    next();
  });

reviewSessionRouter.post('/upload-material', requireOfficer, uploadSingleFile, (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file provided' });

  const stream = cloudinary.uploader.upload_stream(
    { folder: 'ReviewSessions', resource_type: 'auto' },
    (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: 'Error uploading file' });
      }
      res.status(200).json({
        url: result.secure_url,
        public_id: result.public_id,
        resourceType: result.resource_type,
        filename: req.file.originalname,
      });
    }
  );
  streamifier.createReadStream(req.file.buffer).pipe(stream);
});

reviewSessionRouter.post('/create', requireOfficer, (req, res) => {
  new ReviewSession(parseSessionBody(req.body))
    .save()
    .then((session) => session.populate('host', HOST_FIELDS))
    .then((session) => res.status(201).send(session))
    .catch((err) => {
      console.log(err);
      res.status(400).send('Could not create review session');
    });
});

reviewSessionRouter.put('/update/:id', requireOfficer, async (req, res) => {
  try {
    const existing = await ReviewSession.findById(req.params.id);
    if (!existing) return res.status(404).send('Review session not found');

    const data = parseSessionBody(req.body);

    // Remove Cloudinary files that were replaced or removed.
    if (data.materials) {
      await Promise.all(
        MATERIAL_KEYS.map((key) => {
          const old = existing.materials?.[key];
          const next = data.materials[key];
          if (old?.public_id && old.public_id !== next?.public_id) return destroyMaterial(old);
          return null;
        })
      );
    }

    existing.set(data);
    await existing.save();
    await existing.populate('host', HOST_FIELDS);
    res.send(existing);
  } catch (err) {
    console.log(err);
    res.status(400).send('Could not update review session');
  }
});

reviewSessionRouter.put('/set-status/:id', requireOfficer, (req, res) => {
  if (!STATUSES.includes(req.body.status)) return res.status(400).send('Invalid status');
  ReviewSession.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true })
    .populate('host', HOST_FIELDS)
    .then((session) => {
      if (!session) return res.status(404).send('Review session not found');
      res.send(session);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send('Could not update status');
    });
});

reviewSessionRouter.delete('/delete/:id', requireOfficer, async (req, res) => {
  try {
    const session = await ReviewSession.findByIdAndDelete(req.params.id);
    if (!session) return res.status(404).send('Review session not found');
    await Promise.all(MATERIAL_KEYS.map((key) => destroyMaterial(session.materials?.[key])));
    res.status(200).send('Successful deletion');
  } catch (err) {
    console.log(err);
    res.status(500).send('Could not delete review session');
  }
});

module.exports = reviewSessionRouter;
