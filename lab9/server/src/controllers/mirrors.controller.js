import { asyncHandler } from "../utils/asyncHandler.js";
import * as mirrorsService from "../services/mirrors.service.js";

export const list = asyncHandler(async (_req, res) => {
  res.json(await mirrorsService.listMirrors());
});

export const getSelection = asyncHandler(async (req, res) => {
  res.json(await mirrorsService.getSelection(req.user.id, req.params.titleId));
});

export const setSelection = asyncHandler(async (req, res) => {
  res.json(
    await mirrorsService.setSelection(
      req.user.id,
      req.params.titleId,
      req.body,
    ),
  );
});
