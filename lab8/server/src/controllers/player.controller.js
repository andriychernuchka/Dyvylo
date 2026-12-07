import { asyncHandler } from "../utils/asyncHandler.js";
import * as playerService from "../services/player.service.js";

export const list = asyncHandler(async (req, res) => {
  res.json(await playerService.listProgress(req.user.id, req.query));
});

export const getOne = asyncHandler(async (req, res) => {
  res.json(
    await playerService.getProgress(
      req.user.id,
      req.params.titleId,
      req.query.episodeId,
    ),
  );
});

export const save = asyncHandler(async (req, res) => {
  res.json(await playerService.saveProgress(req.user.id, req.body));
});

export const remove = asyncHandler(async (req, res) => {
  res.json(await playerService.deleteProgress(req.user.id, req.params.titleId));
});
