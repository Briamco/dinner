import {
  removeUploadedFile,
  toWebUploadPath,
} from "../middlewares/upload.js";
import Commerce from "../models/commerce.model.js";
import User from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { cleanText, isObjectId, normalizeKey } from "../utils/validation.js";

function resolveAuthenticatedUserId(reqUser) {
  return reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
}

function formatCommerceSummary(commerce) {
  if (!commerce) return null;

  const populatedType =
    commerce.commerceTypeId &&
    typeof commerce.commerceTypeId === "object" &&
    commerce.commerceTypeId._id
      ? commerce.commerceTypeId
      : null;

  return {
    id: String(commerce._id),
    userId: String(commerce.userId),
    commerceTypeId: populatedType
      ? String(populatedType._id)
      : String(commerce.commerceTypeId),
    commerceType: populatedType
      ? {
          id: String(populatedType._id),
          name: populatedType.name,
          description: populatedType.description || "",
          icon: populatedType.icon,
          isActive: Boolean(populatedType.isActive),
        }
      : null,
    name: commerce.name,
    description: commerce.description || "",
    phone: commerce.phone,
    openingTime: commerce.openingTime,
    closingTime: commerce.closingTime,
    logo: commerce.logo,
    createdAt: commerce.createdAt,
    updatedAt: commerce.updatedAt,
  };
}

function formatAccountProfile(user, commerce = null) {
  const profile = {
    id: String(user._id),
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    userName: user.userName,
    email: user.email,
    phone: user.phone || "",
    profileImage: user.profileImage || null,
    role: user.role,
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  if (user.role === USER_ROLES.DELIVERY) {
    profile.isAvailable = Boolean(user.isAvailable);
  }

  if (user.role === USER_ROLES.COMMERCE) {
    profile.commerce = formatCommerceSummary(commerce);
  }

  return profile;
}

async function updateCommerceProfile(user, data, file) {
  const commerce = await Commerce.findOne({ userId: user._id });
  if (!commerce) {
    throw new AppError("Commerce profile not found", 404);
  }

  if (data.email !== undefined) {
    const normalizedEmail = normalizeKey(data.email);
    if (normalizedEmail !== user.email) {
      const existingEmail = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      })
        .select("_id")
        .lean();
      if (existingEmail) {
        throw new AppError("Email is already registered", 409);
      }
      user.email = normalizedEmail;
    }
  }

  if (data.phone !== undefined) {
    const cleanedPhone = cleanText(data.phone);
    user.phone = cleanedPhone;
    commerce.phone = cleanedPhone;
  }

  if (data.openingTime !== undefined) {
    commerce.openingTime = cleanText(data.openingTime);
  }

  if (data.closingTime !== undefined) {
    commerce.closingTime = cleanText(data.closingTime);
  }

  const previousLogo = commerce.logo;
  if (file) {
    commerce.logo = toWebUploadPath("commerces", file.filename);
  }

  await user.validate();
  await commerce.validate();
  await user.save();
  await commerce.save();

  if (file && previousLogo && previousLogo !== commerce.logo) {
    removeUploadedFile(previousLogo);
  }
}

async function updateStandardProfile(user, data, file) {
  if (data.firstName !== undefined) {
    user.firstName = cleanText(data.firstName);
  }

  if (data.lastName !== undefined) {
    user.lastName = cleanText(data.lastName);
  }

  if (data.phone !== undefined) {
    user.phone = cleanText(data.phone);
  }

  const previousProfileImage = user.profileImage;
  if (file) {
    user.profileImage = toWebUploadPath("profiles", file.filename);
  }

  await user.save();

  if (
    file &&
    previousProfileImage &&
    previousProfileImage !== user.profileImage
  ) {
    removeUploadedFile(previousProfileImage);
  }
}

export async function getMyProfile(reqUser) {
  const userId = resolveAuthenticatedUserId(reqUser);
  if (!userId || !isObjectId(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }

  let commerce = null;
  if (user.role === USER_ROLES.COMMERCE) {
    commerce = await Commerce.findOne({ userId: user._id })
      .populate("commerceTypeId", "name description icon isActive")
      .lean();
  }

  return formatAccountProfile(user, commerce);
}

export async function updateMyProfile(reqUser, data = {}, file = null) {
  const userId = resolveAuthenticatedUserId(reqUser);
  if (!userId || !isObjectId(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.isDefaultAdmin) {
    throw new AppError("Default administrator cannot be modified", 403);
  }

  if (user.role === USER_ROLES.COMMERCE) {
    await updateCommerceProfile(user, data, file);
  } else {
    await updateStandardProfile(user, data, file);
  }

  return getMyProfile({ sub: String(user._id) });
}
