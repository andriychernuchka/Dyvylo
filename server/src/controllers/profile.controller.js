import { asyncHandler } from "../utils/asyncHandler.js";
import * as profileService from "../services/profile.service.js";

export const getProfile = asyncHandler(async (req, res) => {
  res.json(await profileService.getProfile(req.user.id));
});

export const updateProfile = asyncHandler(async (req, res) => {
  res.json(await profileService.updateProfile(req.user.id, req.body));
});

export const changePassword = asyncHandler(async (req, res) => {
  res.json(await profileService.changePassword(req.user.id, req.body));
});
