import { asyncHandler } from "../utils/asyncHandler.js";
import * as bookmarksService from "../services/bookmarks.service.js";

export const list = asyncHandler(async (req, res) => {
  res.json(await bookmarksService.listBookmarks(req.user.id));
});

export const add = asyncHandler(async (req, res) => {
  res.status(201).json(await bookmarksService.addBookmark(req.user.id, req.body));
});

export const remove = asyncHandler(async (req, res) => {
  res.json(await bookmarksService.removeBookmark(req.user.id, req.params.titleId));
});

export const clear = asyncHandler(async (req, res) => {
  await bookmarksService.clearBookmarks(req.user.id);
  res.status(204).end();
});
