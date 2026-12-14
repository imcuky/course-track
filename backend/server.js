const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const distDir = path.join(__dirname, '..', 'dist');
app.use(cors(), express.json());

const models = {
  assignments: mongoose.model('Assignment', new mongoose.Schema({ title: String, dueDate: String, course: String, type: String, detail: String, completed: Boolean })),
  events: mongoose.model('Event', new mongoose.Schema({ title: String, start: Date, end: Date, startTime: String, endTime: String })),
};

let mongo = false;
const store = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : { assignments: [], events: [] };
const cache = { assignments: null, events: null, bootstrap: null };
const clear = (k) => { cache[k] = cache.bootstrap = null; };
const save = () => fs.promises.writeFile(DATA_FILE, JSON.stringify(store)).catch(() => {});
const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => res.status(500).json({ error: e.message }));
const list = (k) => (mongo ? models[k].find().lean() : store[k]);

if (process.env.STORAGE_MODE !== 'local') {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/course-track', { serverSelectionTimeoutMS: 1200 })
    .then(() => { mongo = true; clear('assignments'); clear('events'); }).catch(() => {});
}

app.get('/api/health', (_, res) => res.json({ ok: true, storage: mongo ? 'mongodb' : 'local' }));
app.get('/api/bootstrap', wrap(async (_, res) => {
  if (!cache.bootstrap) {
    const [assignments, events] = await Promise.all([list('assignments'), list('events')]);
    cache.bootstrap = Buffer.from(JSON.stringify({ assignments, events }));
  }
  res.type('json').send(cache.bootstrap);
}));

['assignments', 'events'].forEach((k) => {
  app.get(`/api/${k}`, wrap(async (_, res) => {
    if (!cache[k]) cache[k] = Buffer.from(JSON.stringify(await list(k)));
    res.type('json').send(cache[k]);
  }));
  app.post(`/api/${k}`, wrap(async (req, res) => {
    const doc = mongo ? (await models[k].create(req.body)).toObject() : { _id: randomUUID(), ...req.body };
    if (!mongo) { store[k].push(doc); save(); }
    clear(k); res.status(201).json(doc);
  }));
  app.put(`/api/${k}/:id`, wrap(async (req, res) => {
    const i = mongo ? -1 : store[k].findIndex((d) => d._id === req.params.id);
    const doc = mongo ? await models[k].findByIdAndUpdate(req.params.id, req.body, { new: true }).lean()
      : (i < 0 ? null : (store[k][i] = { ...store[k][i], ...req.body, _id: req.params.id }));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    if (!mongo) save();
    clear(k); res.json(doc);
  }));
  app.delete(`/api/${k}/:id`, wrap(async (req, res) => {
    if (mongo) await models[k].findByIdAndDelete(req.params.id);
    else { store[k] = store[k].filter((d) => d._id !== req.params.id); save(); }
    clear(k); res.sendStatus(200);
  }));
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1d' }));
  app.get('*', (_, res) => res.sendFile(path.join(distDir, 'index.html')));
}
if (require.main === module) app.listen(PORT, () => console.log(`CourseTrack API :${PORT}`));
module.exports = app;
