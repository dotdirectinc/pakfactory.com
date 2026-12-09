"use server";

import { revalidatePath } from "next/cache";
import {
  setDefaultShippingAddress,
  updateCompanyAddress,
  updateContact,
  updateMarketingPreferences,
  upsertShippingAddress,
  type BuyerProfile,
} from "@/lib/api/profile";
import {
  profileAddressSchema,
  profileContactSchema,
  type ProfileAddressValues,
  type ProfileContactValues,
} from "@/lib/settings/profile-schemas";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export async function saveProfileContactAction(
  values: ProfileContactValues,
): Promise<BuyerProfile> {
  const parsed = profileContactSchema.parse(values);
  const next = await updateContact(parsed);
  revalidatePath(WORKSPACE_ROUTES.settingsProfile);
  return next;
}

export async function saveCompanyAddressAction(
  values: ProfileAddressValues,
): Promise<BuyerProfile> {
  const parsed = profileAddressSchema.parse(values);
  const next = await updateCompanyAddress(parsed);
  revalidatePath(WORKSPACE_ROUTES.settingsProfile);
  return next;
}

export async function addShippingAddressAction(
  values: ProfileAddressValues,
): Promise<BuyerProfile> {
  const parsed = profileAddressSchema.parse(values);
  const next = await upsertShippingAddress(parsed);
  revalidatePath(WORKSPACE_ROUTES.settingsProfile);
  return next;
}

export async function setDefaultShippingAddressAction(
  id: string,
): Promise<BuyerProfile> {
  const next = await setDefaultShippingAddress(id);
  revalidatePath(WORKSPACE_ROUTES.settingsProfile);
  return next;
}

export async function toggleMarketingEmailAction(
  enabled: boolean,
): Promise<BuyerProfile> {
  const next = await updateMarketingPreferences(enabled);
  revalidatePath(WORKSPACE_ROUTES.settingsProfile);
  return next;
}
