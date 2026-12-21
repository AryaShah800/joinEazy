import * as analyticsService from '../services/analyticsService.js';

export async function studentProgress(req, res) {
  res.json(await analyticsService.studentProgress(req.user));
}

export async function adminOverview(_req, res) {
  res.json(await analyticsService.adminOverview());
}
