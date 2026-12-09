/**
 * Typed Profile API seam (PLAT-124 / PLAT-126).
 * Backed by an in-memory mock store until Business Services integration in PLAT-127.
 */

export type ProfileContact = {
  name: string;
  email: string;
  phone: string;
  company: string;
  industry: string;
};

export type ProfileAddress = {
  id: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
};

export type BuyerProfile = {
  contact: ProfileContact;
  companyAddress: ProfileAddress | null;
  shippingAddresses: ProfileAddress[];
  marketingEmail: boolean;
};

const globalForMockProfile = globalThis as unknown as {
  __pfWorkspaceMockProfile?: BuyerProfile;
};

function getStore(): BuyerProfile {
  if (!globalForMockProfile.__pfWorkspaceMockProfile) {
    globalForMockProfile.__pfWorkspaceMockProfile = {
      contact: {
        name: "Alex Buyer",
        email: "alex.buyer@example.com",
        phone: "+1 (555) 010-2000",
        company: "Example Brand Co.",
        industry: "Beauty & personal care",
      },
      companyAddress: null,
      shippingAddresses: [],
      marketingEmail: true,
    };
  }
  return globalForMockProfile.__pfWorkspaceMockProfile;
}

export async function getProfile(): Promise<BuyerProfile> {
  return structuredClone(getStore());
}

export async function updateContact(contact: ProfileContact): Promise<BuyerProfile> {
  const store = getStore();
  store.contact = { ...contact };
  return structuredClone(store);
}

export async function updateCompanyAddress(
  address: Omit<ProfileAddress, "id" | "isDefault">,
): Promise<BuyerProfile> {
  const store = getStore();
  store.companyAddress = {
    id: store.companyAddress?.id ?? "company-address",
    ...address,
  };
  return structuredClone(store);
}

export async function upsertShippingAddress(
  address: Omit<ProfileAddress, "id"> & { id?: string },
): Promise<BuyerProfile> {
  const store = getStore();
  const id = address.id ?? `addr-${Date.now()}`;
  const isFirst = store.shippingAddresses.length === 0;
  const makeDefault = Boolean(address.isDefault || isFirst);

  const nextList = store.shippingAddresses.map((item) =>
    makeDefault ? { ...item, isDefault: false } : item,
  );
  const existingIdx = nextList.findIndex((item) => item.id === id);
  const record: ProfileAddress = {
    id,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    country: address.country,
    isDefault: makeDefault,
  };

  if (existingIdx >= 0) {
    nextList[existingIdx] = record;
  } else {
    nextList.push(record);
  }

  store.shippingAddresses = nextList;
  return structuredClone(store);
}

export async function setDefaultShippingAddress(id: string): Promise<BuyerProfile> {
  const store = getStore();
  store.shippingAddresses = store.shippingAddresses.map((item) => ({
    ...item,
    isDefault: item.id === id,
  }));
  return structuredClone(store);
}

export async function updateMarketingPreferences(
  marketingEmail: boolean,
): Promise<BuyerProfile> {
  const store = getStore();
  store.marketingEmail = marketingEmail;
  return structuredClone(store);
}
