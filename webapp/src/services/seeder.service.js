import { defaultAdminConfig } from "../config/env.js";
import Configuration from "../models/configuration.model.js";
import Role from "../models/role.model.js";
import User from "../models/user.model.js";
import {
  CONFIG_KEYS,
  CONFIG_VALUE_TYPES,
  DEFAULT_ITBIS,
  ROLE_DESCRIPTIONS,
  USER_ROLES,
  USER_ROLE_VALUES,
} from "../utils/constants.js";

export async function seedRoles() {
  const rolesByName = {};

  for (const name of USER_ROLE_VALUES) {
    const roleDoc = await Role.findOneAndUpdate(
      { name },
      {
        $setOnInsert: {
          name,
          description: ROLE_DESCRIPTIONS[name] || "",
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    );
    rolesByName[name] = roleDoc;
  }

  return rolesByName;
}

export async function seedDefaultAdmin(adminRole) {
  const existing = await User.findOne({ isDefaultAdmin: true });
  if (existing) {
    return { created: false, user: existing };
  }

  const resolvedAdminRole =
    adminRole || (await Role.findOne({ name: USER_ROLES.ADMIN }));
  if (!resolvedAdminRole) {
    throw new Error("El rol Admin debe existir antes de crear el administrador por defecto.");
  }

  const user = await User.create({
    firstName: defaultAdminConfig.firstName,
    lastName: defaultAdminConfig.lastName,
    cedula: defaultAdminConfig.cedula,
    userName: defaultAdminConfig.userName,
    email: defaultAdminConfig.email,
    password: defaultAdminConfig.password,
    phone: defaultAdminConfig.phone,
    roleId: resolvedAdminRole._id,
    role: USER_ROLES.ADMIN,
    isActive: true,
    isDefaultAdmin: true,
  });

  return { created: true, user };
}

export async function seedConfigurations() {
  return Configuration.findOneAndUpdate(
    { key: CONFIG_KEYS.ITBIS },
    {
      $setOnInsert: {
        key: CONFIG_KEYS.ITBIS,
        value: String(DEFAULT_ITBIS),
        type: CONFIG_VALUE_TYPES.NUMBER,
        description: "Porcentaje de ITBIS aplicado a los pedidos",
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  );
}

export async function seedDatabase() {
  const roles = await seedRoles();
  const [defaultAdmin, itbis] = await Promise.all([
    seedDefaultAdmin(roles[USER_ROLES.ADMIN]),
    seedConfigurations(),
  ]);

  return {
    roles,
    defaultAdmin,
    itbis,
  };
}
