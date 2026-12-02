import Address from "../models/address.model.js";
import AppError from "../utils/AppError.js";
import { buildPaginatedResponse, parseListQuery } from "../utils/pagination.js";
import { cleanText, isObjectId } from "../utils/validation.js";

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function resolveClientIdOrFail(reqUser) {
  const clientId =
    reqUser?.sub || reqUser?.id || reqUser?._id || reqUser?.userId || null;
  if (!clientId || !isObjectId(clientId)) {
    throw new AppError("Unauthorized", 401);
  }
  return clientId;
}

function formatAddress(address) {
  return {
    id: String(address._id),
    clientId: String(address.clientId),
    label: address.label,
    description: address.description || "",
    street: address.street,
    sector: address.sector,
    city: address.city,
    reference: address.reference,
    createdAt: address.createdAt,
    updatedAt: address.updatedAt,
  };
}

function buildAddressDescription({ street, sector, city, reference }) {
  return [street, sector, city, reference].filter(Boolean).join(", ");
}

export async function listMyAddresses(query = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  const { page, pageSize, skip, search, sort } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "updatedAt", "label", "city", "sector"],
    defaultSortBy: "createdAt",
    defaultSortDirection: "desc",
  });

  const filter = { clientId };
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { label: regex },
      { description: regex },
      { street: regex },
      { sector: regex },
      { city: regex },
      { reference: regex },
    ];
  }

  const [addresses, total] = await Promise.all([
    Address.find(filter)
      .sort({ ...sort, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Address.countDocuments(filter),
  ]);

  return buildPaginatedResponse({
    items: addresses.map(formatAddress),
    total,
    page,
    pageSize,
  });
}

export async function getMyAddressById(addressId, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  if (!isObjectId(addressId)) {
    throw new AppError("Address not found", 404);
  }

  const address = await Address.findOne({ _id: addressId, clientId }).lean();
  if (!address) {
    throw new AppError("Address not found", 404);
  }

  return formatAddress(address);
}

export async function createAddress(data = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);

  const label = cleanText(data.label);
  const street = cleanText(data.street);
  const sector = cleanText(data.sector);
  const city = cleanText(data.city);
  const reference = cleanText(data.reference);
  const description = cleanText(data.description);

  const created = await Address.create({
    clientId,
    label,
    street,
    sector,
    city,
    reference,
    ...(description ? { description } : {}),
  });

  return formatAddress(created.toObject());
}

export async function updateMyAddress(addressId, data = {}, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  if (!isObjectId(addressId)) {
    throw new AppError("Address not found", 404);
  }

  const address = await Address.findOne({ _id: addressId, clientId });
  if (!address) {
    throw new AppError("Address not found", 404);
  }

  address.label = cleanText(data.label);
  address.street = cleanText(data.street);
  address.sector = cleanText(data.sector);
  address.city = cleanText(data.city);
  address.reference = cleanText(data.reference);

  const customDescription = cleanText(data.description);
  address.description =
    customDescription || buildAddressDescription(address);

  await address.save();
  return formatAddress(address.toObject());
}

export async function deleteMyAddress(addressId, reqUser = null) {
  const clientId = resolveClientIdOrFail(reqUser);
  if (!isObjectId(addressId)) {
    throw new AppError("Address not found", 404);
  }

  const deleted = await Address.findOneAndDelete({ _id: addressId, clientId });
  if (!deleted) {
    throw new AppError("Address not found", 404);
  }
}
