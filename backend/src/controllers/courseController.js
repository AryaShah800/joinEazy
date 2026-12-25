import * as courseService from '../services/courseService.js';

export async function list(req, res) {
  res.json(await courseService.listForUser(req.user));
}

export async function getOne(req, res) {
  res.json(await courseService.getForUser(req.user, req.valid.params.courseId));
}

export async function create(req, res) {
  res.status(201).json({ course: await courseService.create(req.user, req.valid.body) });
}

export async function enroll(req, res) {
  res.json({ course: await courseService.enroll(req.user, req.valid.params.courseId) });
}
