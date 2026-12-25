import * as groupService from '../services/groupService.js';

export async function list(req, res) {
  res.json({ groups: await groupService.listForCourse(req.user, req.valid.params.courseId) });
}

export async function create(req, res) {
  res.status(201).json({ group: await groupService.createGroup(req.user, req.valid.params.courseId, req.valid.body) });
}

export async function addMember(req, res) {
  res.status(201).json({ group: await groupService.addMember(req.user, req.valid.params.groupId, req.valid.body) });
}

export async function removeMember(req, res) {
  const { groupId, userId } = req.valid.params;
  res.json({ group: await groupService.removeMember(req.user, groupId, userId) });
}
