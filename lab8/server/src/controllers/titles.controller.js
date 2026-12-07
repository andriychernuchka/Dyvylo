import { asyncHandler } from "../utils/asyncHandler.js";
import * as titlesService from "../services/titles.service.js";

export const list = asyncHandler(async (req, res) => {
  res.json(await titlesService.listTitles(req.query));
});

export const getOne = asyncHandler(async (req, res) => {
  res.json(
    await titlesService.getTitleWithEpisodes(
      req.params.id,
      req.user?.id || null,
    ),
  );
});

export const getEpisodes = asyncHandler(async (req, res) => {
  res.json(
    await titlesService.getEpisodes(req.params.id, req.user?.id || null),
  );
});
