import "server-only";
import { accessToken, loadMe } from "@/lib/auth/session";
import { customerApi, type CustomerProfile } from "@/lib/customer-api/client";

/**
 * Typed Profile API seam (PLAT-124 / PLAT-126).
 *
 * Contact details are real: read from `GET /customer/me` and saved with `PUT /customer/profile`
 * (name, phone). The company is read-only: the organization of the buyer's membership. Email is the sign-in address and is never changed here.
 * Industry, addresses and marketing preferences have no API yet: they stay in an in-memory
 * mock per buyer, which resets when the server restarts (demo only, PLAT-127 replaces it).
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

/** The parts of the profile the API does not have yet. */
type MockExtras = Omit<BuyerProfile, "contact"> & { industry: string };

const globalForMockProfile = globalThis as unknown as {
  __pfWorkspaceMockProfiles?: Map<string, MockExtras>;
};

async function getStore(): Promise<MockExtras> {
  const me = await loadMe();
  const key = me.user?.id ?? "anonymous";
  const stores = (globalForMockProfile.__pfWorkspaceMockProfiles ??= new Map());
  let store = stores.get(key);
  if (!store) {
    store = { industry: "", companyAddress: null, shippingAddresses: [], marketingEmail: true };
    stores.set(key, store);
  }
  return store;
}

async function compose(store: MockExtras): Promise<BuyerProfile> {
  const me = await loadMe();
  return structuredClone({
    contact: {
      name: me.profile?.fullName ?? "",
      email: me.user?.email ?? "",
      phone: me.profile?.phone ?? "",
      company: me.profile?.companyName ?? "",
      industry: store.industry,
    },
    companyAddress: store.companyAddress,
    shippingAddresses: store.shippingAddresses,
    marketingEmail: store.marketingEmail,
  });
}

export async function getProfile(): Promise<BuyerProfile> {
  return compose(await getStore());
}

export async function updateContact(contact: ProfileContact): Promise<BuyerProfile> {
  const me = await loadMe();
  const current = me.profile;
  const { profile } = await customerApi<{ profile: CustomerProfile }>("PUT", "/customer/profile", {
    accessToken: await accessToken(),
    // No company fields: the API refuses them (the company is the membership's organization,
    // ADR-0016.5 A5.6 rev 3). First and last name are left out, so the API keeps them.
    body: {
      fullName: contact.name,
      phone: contact.phone.trim() || null,
      country: current?.country ?? null,
      termsVersion: current?.termsVersion,
    },
  });
  const store = await getStore();
  store.industry = contact.industry;
  const result = await compose(store);
  // `loadMe` is cached for this request, so return what the API saved.
  result.contact = { ...result.contact, name: profile.fullName, company: profile.companyName ?? "", phone: profile.phone ?? "" };
  return result;
}

export async function updateCompanyAddress(
  address: Omit<ProfileAddress, "id" | "isDefault">,
): Promise<BuyerProfile> {
  const store = await getStore();
  store.companyAddress = {
    id: store.companyAddress?.id ?? "company-address",
    ...address,
  };
  return compose(store);
}

export async function upsertShippingAddress(
  address: Omit<ProfileAddress, "id"> & { id?: string },
): Promise<BuyerProfile> {
  const store = await getStore();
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
  return compose(store);
}

export async function setDefaultShippingAddress(id: string): Promise<BuyerProfile> {
  const store = await getStore();
  store.shippingAddresses = store.shippingAddresses.map((item) => ({
    ...item,
    isDefault: item.id === id,
  }));
  return compose(store);
}

export async function updateMarketingPreferences(
  marketingEmail: boolean,
): Promise<BuyerProfile> {
  const store = await getStore();
  store.marketingEmail = marketingEmail;
  return compose(store);
}
