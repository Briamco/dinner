import { defaultAdminConfig } from "../config/env.js";
import Address from "../models/address.model.js";
import Category from "../models/category.model.js";
import Commerce from "../models/commerce.model.js";
import CommerceType from "../models/commerceType.model.js";
import Configuration from "../models/configuration.model.js";
import Product from "../models/product.model.js";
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

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || "Demo123!";

const DEMO_USERS = [
  {
    firstName: "María",
    lastName: "González",
    cedula: "001-1000001-1",
    userName: "admin2",
    email: "admin.demo@eventia.com.do",
    phone: "8095550101",
    role: USER_ROLES.ADMIN,
    profileImage:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
  },
  {
    firstName: "Carlos",
    lastName: "Pérez",
    cedula: "001-2000001-2",
    userName: "cliente1",
    email: "cliente1@eventia.com.do",
    phone: "8095550201",
    role: USER_ROLES.CLIENT,
    profileImage:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    addresses: [
      {
        label: "Casa",
        street: "Av. Winston Churchill #45",
        sector: "Piantini",
        city: "Santo Domingo",
        reference: "Edificio Torre Azul, Apto 4B",
      },
      {
        label: "Oficina",
        street: "Av. Abraham Lincoln #102",
        sector: "Naco",
        city: "Santo Domingo",
        reference: "Frente a la plaza comercial",
      },
    ],
  },
  {
    firstName: "Laura",
    lastName: "Martínez",
    cedula: "001-2000002-3",
    userName: "cliente2",
    email: "cliente2@eventia.com.do",
    phone: "8095550202",
    role: USER_ROLES.CLIENT,
    profileImage:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
    addresses: [
      {
        label: "Casa",
        street: "Calle El Conde #28",
        sector: "Zona Colonial",
        city: "Santo Domingo",
        reference: "Portón verde al lado de la cafetería",
      },
    ],
  },
  {
    firstName: "Luis",
    lastName: "Ramírez",
    cedula: "001-3000001-4",
    userName: "delivery1",
    email: "delivery1@eventia.com.do",
    phone: "8095550301",
    role: USER_ROLES.DELIVERY,
    isAvailable: true,
    profileImage:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
  },
  {
    firstName: "Pedro",
    lastName: "Santos",
    cedula: "001-3000002-5",
    userName: "delivery2",
    email: "delivery2@eventia.com.do",
    phone: "8095550302",
    role: USER_ROLES.DELIVERY,
    isAvailable: true,
    profileImage:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",
  },
];

const DEMO_COMMERCE_TYPES = [
  {
    name: "Pizzería",
    description: "Pizzas artesanales al horno de piedra, calzones y pastas",
    icon: "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Hamburguesas",
    description: "Hamburguesas gourmet, smash burgers y papas artesanales",
    icon: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Comida Saludable",
    description: "Bowls frescos, ensaladas proteicas y jugos naturales",
    icon: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Postres y Panadería",
    description: "Pastelería artesanal, donas, cafés y postres recién horneados",
    icon: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Comida Criolla",
    description: "Platos dominicanos tradicionales hechos al día",
    icon: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=400&q=80",
  },
];

const DEMO_COMMERCES = [
  {
    owner: {
      firstName: "Marco",
      lastName: "Rossi",
      cedula: "001-4000001-1",
      userName: "pizzeria_roma",
      email: "roma@eventia.com.do",
      phone: "8095550401",
      profileImage:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80",
    },
    commerceTypeName: "Pizzería",
    name: "Pizzería Roma",
    description: "Masa madre fermentada 48 horas con ingredientes italianos.",
    phone: "8095550401",
    openingTime: "11:00",
    closingTime: "23:00",
    logo: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=720&q=80",
    categories: [
      {
        name: "Pizzas Clásicas",
        description: "Nuestras pizzas artesanales más pedidas",
        products: [
          {
            name: "Pizza Margherita",
            description: "Salsa de tomate San Marzano, mozzarella fresca y albahaca",
            price: 650,
            image:
              "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=720&q=80",
          },
          {
            name: "Pizza Pepperoni",
            description: "Queso mozzarella fundido y pepperoni crujiente",
            price: 750,
            image:
              "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
      {
        name: "Entradas",
        description: "Acompañantes recién salidos del horno",
        products: [
          {
            name: "Pan de Ajo con Queso",
            description: "Baguette horneada con mantequilla de ajo y mozzarella",
            price: 290,
            image:
              "https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
    ],
  },
  {
    owner: {
      firstName: "Andrés",
      lastName: "Mejía",
      cedula: "001-4000002-2",
      userName: "burger_house",
      email: "burger@eventia.com.do",
      phone: "8095550402",
      profileImage:
        "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80",
    },
    commerceTypeName: "Hamburguesas",
    name: "Burger House RD",
    description: "Smash burgers de carne Angus 100% y papas crujientes.",
    phone: "8095550402",
    openingTime: "11:30",
    closingTime: "23:30",
    logo: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=720&q=80",
    categories: [
      {
        name: "Hamburguesas",
        description: "Carne Angus a la plancha en pan brioche",
        products: [
          {
            name: "Double Smash Classic",
            description: "Doble carne Angus, queso cheddar, pepinillos y salsa de la casa",
            price: 520,
            image:
              "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=720&q=80",
          },
          {
            name: "BBQ Bacon Burger",
            description: "Carne Angus, tocineta ahumada, aros de cebolla y salsa BBQ",
            price: 590,
            image:
              "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
      {
        name: "Acompañantes",
        description: "Papas y snacks para compartir",
        products: [
          {
            name: "Papas Fritas con Cheddar",
            description: "Papas crujientes cubiertas con queso cheddar y tocineta",
            price: 260,
            image:
              "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
    ],
  },
  {
    owner: {
      firstName: "Sofía",
      lastName: "Vargas",
      cedula: "001-4000003-3",
      userName: "green_bowl",
      email: "greenbowl@eventia.com.do",
      phone: "8095550403",
      profileImage:
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=400&q=80",
    },
    commerceTypeName: "Comida Saludable",
    name: "Green Bowl Kitchen",
    description: "Bowls balanceados, proteínas frescas y aderezos artesanales.",
    phone: "8095550403",
    openingTime: "08:00",
    closingTime: "21:00",
    logo: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=720&q=80",
    categories: [
      {
        name: "Bowls",
        description: "Combinaciones nutritivas listas para disfrutar",
        products: [
          {
            name: "Bowl Mediterráneo",
            description: "Quinoa, pollo a la parrilla, aguacate, tomate cherry y hummus",
            price: 495,
            image:
              "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=720&q=80",
          },
          {
            name: "Poke Bowl de Salmón",
            description: "Arroz de sushi, salmón fresco, edamame, mango y salsa ponzu",
            price: 620,
            image:
              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
      {
        name: "Bebidas Naturales",
        description: "Jugos prensados en frío sin azúcar añadida",
        products: [
          {
            name: "Jugo Verde Detox",
            description: "Espinaca, piña, pepino, limón y jengibre fresco",
            price: 195,
            image:
              "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
    ],
  },
  {
    owner: {
      firstName: "Elena",
      lastName: "Castillo",
      cedula: "001-4000004-4",
      userName: "dulce_horno",
      email: "dulcehorno@eventia.com.do",
      phone: "8095550404",
      profileImage:
        "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=400&q=80",
    },
    commerceTypeName: "Postres y Panadería",
    name: "Dulce Horno Bakery",
    description: "Repostería artesanal, brownies y café de especialidad.",
    phone: "8095550404",
    openingTime: "07:30",
    closingTime: "21:30",
    logo: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=720&q=80",
    categories: [
      {
        name: "Postres",
        description: "Horneados cada mañana",
        products: [
          {
            name: "Cheesecake de Frutos Rojos",
            description: "Porción cremosa de cheesecake con coulis de fresas y moras",
            price: 340,
            image:
              "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=720&q=80",
          },
          {
            name: "Caja de 4 Donas Glaseadas",
            description: "Surtido artesanal de chocolate, vainilla, fresa y caramelo",
            price: 380,
            image:
              "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
      {
        name: "Café",
        description: "Café dominicano recién molido",
        products: [
          {
            name: "Iced Latte Vainilla",
            description: "Espresso doble, leche fría y toque de vainilla natural",
            price: 210,
            image:
              "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
    ],
  },
  {
    owner: {
      firstName: "Rafael",
      lastName: "Núñez",
      cedula: "001-4000005-5",
      userName: "sabor_criollo",
      email: "criollo@eventia.com.do",
      phone: "8095550405",
      profileImage:
        "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=400&q=80",
    },
    commerceTypeName: "Comida Criolla",
    name: "Sabor Criollo Express",
    description: "El auténtico sabor dominicano servido caliente hasta tu puerta.",
    phone: "8095550405",
    openingTime: "10:00",
    closingTime: "22:00",
    logo: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=720&q=80",
    categories: [
      {
        name: "Platos Fuertes",
        description: "Comida casera dominicana del día",
        products: [
          {
            name: "Pollo Guisado con Moro",
            description: "Pollo criollo guisado acompañado de moro de guandules y tostones",
            price: 420,
            image:
              "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=720&q=80",
          },
          {
            name: "Mofongo de Chicharrón",
            description: "Plátano majado con ajo, chicharrón crujiente y caldo de pollo",
            price: 480,
            image:
              "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
      {
        name: "Bebidas",
        description: "Refrescantes tradicionales",
        products: [
          {
            name: "Morir Soñando 16oz",
            description: "Jugo de naranja natural bien frío batido con leche evaporada",
            price: 165,
            image:
              "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=720&q=80",
          },
        ],
      },
    ],
  },
];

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

export async function seedDemoData(rolesMap) {
  const roles = rolesMap || (await seedRoles());
  const summary = {
    usersCreated: 0,
    addressesCreated: 0,
    commerceTypesCreated: 0,
    commercesCreated: 0,
    categoriesCreated: 0,
    productsCreated: 0,
  };

  for (const item of DEMO_USERS) {
    let user = await User.findOne({
      $or: [{ userName: item.userName }, { email: item.email }],
    });

    if (!user) {
      user = await User.create({
        firstName: item.firstName,
        lastName: item.lastName,
        cedula: item.cedula,
        userName: item.userName,
        email: item.email,
        password: DEMO_PASSWORD,
        phone: item.phone,
        profileImage: item.profileImage || null,
        roleId: roles[item.role]._id,
        role: item.role,
        isActive: true,
        isAvailable: item.isAvailable ?? true,
      });
      summary.usersCreated += 1;
    }

    if (item.addresses?.length) {
      for (const addr of item.addresses) {
        const existingAddress = await Address.findOne({
          clientId: user._id,
          label: addr.label,
        });
        if (!existingAddress) {
          await Address.create({
            clientId: user._id,
            ...addr,
          });
          summary.addressesCreated += 1;
        }
      }
    }
  }

  const commerceTypesByName = {};
  for (const typeData of DEMO_COMMERCE_TYPES) {
    let commerceType = await CommerceType.findOne({ name: typeData.name });
    if (!commerceType) {
      commerceType = await CommerceType.create({
        ...typeData,
        isActive: true,
      });
      summary.commerceTypesCreated += 1;
    }
    commerceTypesByName[typeData.name] = commerceType;
  }

  for (const commerceData of DEMO_COMMERCES) {
    const { owner, commerceTypeName, categories, ...commerceFields } =
      commerceData;

    let ownerUser = await User.findOne({
      $or: [{ userName: owner.userName }, { email: owner.email }],
    });

    if (!ownerUser) {
      ownerUser = await User.create({
        ...owner,
        password: DEMO_PASSWORD,
        roleId: roles[USER_ROLES.COMMERCE]._id,
        role: USER_ROLES.COMMERCE,
        isActive: true,
      });
      summary.usersCreated += 1;
    }

    let commerce = await Commerce.findOne({ userId: ownerUser._id });
    if (!commerce) {
      commerce = await Commerce.create({
        userId: ownerUser._id,
        commerceTypeId: commerceTypesByName[commerceTypeName]._id,
        ...commerceFields,
      });
      summary.commercesCreated += 1;
    }

    for (const categoryData of categories) {
      let category = await Category.findOne({
        commerceId: commerce._id,
        name: categoryData.name,
      });
      if (!category) {
        category = await Category.create({
          commerceId: commerce._id,
          name: categoryData.name,
          description: categoryData.description,
        });
        summary.categoriesCreated += 1;
      }

      for (const productData of categoryData.products) {
        const existingProduct = await Product.findOne({
          commerceId: commerce._id,
          name: productData.name,
        });
        if (!existingProduct) {
          await Product.create({
            commerceId: commerce._id,
            categoryId: category._id,
            ...productData,
            isActive: true,
          });
          summary.productsCreated += 1;
        }
      }
    }
  }

  return summary;
}

export async function seedDatabase({ includeDemo = false } = {}) {
  const roles = await seedRoles();
  const [defaultAdmin, itbis] = await Promise.all([
    seedDefaultAdmin(roles[USER_ROLES.ADMIN]),
    seedConfigurations(),
  ]);

  const demo = includeDemo ? await seedDemoData(roles) : null;

  return {
    roles,
    defaultAdmin,
    itbis,
    demo,
  };
}
