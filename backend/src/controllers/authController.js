import * as authService from '../services/authService.js';

export async function register(req, res) {
  res.status(201).json(await authService.register(req.valid.body));
}

export async function login(req, res) {
  res.json(await authService.login(req.valid.body));
}

export async function google(req, res) {
  const { created, ...session } = await authService.google(req.valid.body);
  res.status(created ? 201 : 200).json(session);
}

export async function logout(req, res) {
  await authService.logout(req.session);
  res.status(204).end();
}

export async function me(req, res) {
  res.json({ user: await authService.me(req.user.id) });
}
