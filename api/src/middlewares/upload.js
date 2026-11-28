import { randomUUID } from "node:crypto";
import { mkdirSync, unlinkSync } from "node:fs";
import path from "node:path";
import multer from "multer";
import { getUploadsPath } from "../config/env.js";
import AppError from "../utils/AppError.js";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIMES,
  IMAGE_MAX_BYTES,
  UPLOAD_FOLDERS,
} from "../utils/constants.js";

export function ensureUploadDirs() {
  const root = getUploadsPath();
  for (const folder of UPLOAD_FOLDERS) {
    mkdirSync(path.join(root, folder), { recursive: true });
  }
  return root;
}

function getNormalizedExtension(originalname) {
  return path.extname(String(originalname || "")).toLowerCase();
}

function createMulterInstance(folder, maxFileSize) {
  ensureUploadDirs();
  const targetDir = path.join(getUploadsPath(), folder);

  const storage = multer.diskStorage({
    destination(_req, _file, cb) {
      mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename(_req, file, cb) {
      const ext = getNormalizedExtension(file.originalname);
      cb(null, `${randomUUID()}${ext}`);
    },
  });

  function fileFilter(req, file, cb) {
    const ext = getNormalizedExtension(file.originalname);
    const mime = String(file.mimetype || "").toLowerCase();
    if (
      !ALLOWED_IMAGE_EXTENSIONS.includes(ext) ||
      !ALLOWED_IMAGE_MIMES.includes(mime)
    ) {
      return cb(
        new AppError(
          "Only .jpg, .jpeg, .png, or .webp image files are allowed",
          400,
        ),
      );
    }
    return cb(null, true);
  }

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxFileSize,
    },
  });
}

function deleteDiskFile(filePath) {
  if (!filePath) return;
  try {
    unlinkSync(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Failed to remove temporary file:", error.message);
    }
  }
}

export function cleanupRequestFiles(req) {
  if (req.file?.path) {
    deleteDiskFile(req.file.path);
  }
  if (Array.isArray(req.files)) {
    for (const file of req.files) {
      deleteDiskFile(file?.path);
    }
  }
}

export function toWebUploadPath(folder, filename) {
  return `/uploads/${folder}/${filename}`;
}

export function removeUploadedFile(webPath) {
  if (!webPath || typeof webPath !== "string") return;
  if (!webPath.startsWith("/uploads/")) return;

  const relative = webPath.slice("/uploads/".length);
  const root = path.resolve(getUploadsPath());
  const resolved = path.resolve(root, relative);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    return;
  }

  deleteDiskFile(resolved);
}

function wrapUploadMiddleware(middleware) {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!req.body) req.body = {};
      if (!err) return next();

      cleanupRequestFiles(req);

      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new AppError("Image size must not exceed 5 MB", 400));
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return next(new AppError("Invalid file field or file count", 400));
        }
        return next(new AppError("Unable to process uploaded file", 400));
      }

      return next(err);
    });
  };
}

export function createSingleImageUpload(folder, fieldName = "image") {
  const upload = createMulterInstance(folder, IMAGE_MAX_BYTES);
  return wrapUploadMiddleware(upload.single(fieldName));
}
