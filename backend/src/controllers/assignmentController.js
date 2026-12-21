import * as assignmentService from '../services/assignmentService.js';
import * as submissionService from '../services/submissionService.js';

export async function list(req, res) {
  res.json(await assignmentService.listForUser(req.user));
}

export async function getOne(req, res) {
  res.json(await assignmentService.getWithGroupStatuses(req.valid.params.id));
}

export async function create(req, res) {
  res.status(201).json({ assignment: await assignmentService.create(req.user, req.valid.body) });
}

export async function update(req, res) {
  res.json({ assignment: await assignmentService.update(req.valid.params.id, req.valid.body) });
}

export async function remove(req, res) {
  await assignmentService.remove(req.valid.params.id);
  res.status(204).end();
}

export async function acknowledge(req, res) {
  res.json({ submission: (await submissionService.acknowledge(req.user, req.valid.params.id)).submission });
}

export async function confirm(req, res) {
  const result = await submissionService.confirm(req.user, req.valid.params.id, req.valid.body);
  res.json({ submission: result.submission });
}
