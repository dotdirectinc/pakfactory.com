"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Badge } from "@pakfactory/ui/components/badge";
import { Button } from "@pakfactory/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pakfactory/ui/components/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@pakfactory/ui/components/form";
import { Input } from "@pakfactory/ui/components/input";
import { Switch } from "@pakfactory/ui/components/switch";
import { SettingsSection } from "@/components/settings/settings-section";
import type { BuyerProfile, ProfileAddress } from "@/lib/api/profile";
import { SETTINGS_COPY } from "@/lib/copy/settings";
import {
  addShippingAddressAction,
  saveCompanyAddressAction,
  saveProfileContactAction,
  setDefaultShippingAddressAction,
  toggleMarketingEmailAction,
} from "@/lib/settings/profile-actions";
import {
  profileAddressSchema,
  profileContactSchema,
  type ProfileAddressValues,
  type ProfileContactValues,
} from "@/lib/settings/profile-schemas";

type ProfileViewProps = {
  initialProfile: BuyerProfile;
};

function formatAddress(address: ProfileAddress): string {
  const parts = [
    address.line1,
    address.line2,
    `${address.city}, ${address.region} ${address.postalCode}`.trim(),
    address.country,
  ].filter(Boolean);
  return parts.join(" · ");
}

export function ProfileView({ initialProfile }: ProfileViewProps) {
  const [profile, setProfile] = useState<BuyerProfile>(initialProfile);
  const [contactOpen, setContactOpen] = useState(false);
  const [companyOpen, setCompanyOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const contactForm = useForm<ProfileContactValues>({
    resolver: zodResolver(profileContactSchema),
    mode: "onBlur",
    defaultValues: profile.contact,
  });

  const companyForm = useForm<ProfileAddressValues>({
    resolver: zodResolver(profileAddressSchema),
    mode: "onBlur",
    defaultValues: profile.companyAddress ?? {
      line1: "",
      line2: "",
      city: "",
      region: "",
      postalCode: "",
      country: "",
    },
  });

  const shippingForm = useForm<ProfileAddressValues>({
    resolver: zodResolver(profileAddressSchema),
    mode: "onBlur",
    defaultValues: {
      line1: "",
      line2: "",
      city: "",
      region: "",
      postalCode: "",
      country: "",
    },
  });

  function handleSaveContact(values: ProfileContactValues) {
    startTransition(async () => {
      const updated = await saveProfileContactAction(values);
      setProfile(updated);
      setContactOpen(false);
    });
  }

  function handleSaveCompanyAddress(values: ProfileAddressValues) {
    startTransition(async () => {
      const updated = await saveCompanyAddressAction(values);
      setProfile(updated);
      setCompanyOpen(false);
    });
  }

  function handleAddShippingAddress(values: ProfileAddressValues) {
    startTransition(async () => {
      const updated = await addShippingAddressAction(values);
      setProfile(updated);
      shippingForm.reset();
      setShippingOpen(false);
    });
  }

  function handleSetDefaultAddress(id: string) {
    startTransition(async () => {
      const updated = await setDefaultShippingAddressAction(id);
      setProfile(updated);
    });
  }

  function handleMarketingToggle(checked: boolean) {
    setProfile((prev) => ({ ...prev, marketingEmail: checked }));
    startTransition(async () => {
      const updated = await toggleMarketingEmailAction(checked);
      setProfile(updated);
    });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <SettingsSection
        title={SETTINGS_COPY.contactTitle}
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              contactForm.reset(profile.contact);
              setContactOpen(true);
            }}
          >
            {SETTINGS_COPY.edit}
          </Button>
        }
      >
        <dl className="grid gap-4 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">{SETTINGS_COPY.fieldName}</dt>
            <dd className="text-foreground">{profile.contact.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{SETTINGS_COPY.fieldEmail}</dt>
            <dd className="text-foreground">{profile.contact.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{SETTINGS_COPY.fieldPhone}</dt>
            <dd className="text-foreground">{profile.contact.phone || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{SETTINGS_COPY.fieldCompany}</dt>
            <dd className="text-foreground">{profile.contact.company || "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">{SETTINGS_COPY.fieldIndustry}</dt>
            <dd className="text-foreground">{profile.contact.industry || "—"}</dd>
          </div>
        </dl>
      </SettingsSection>

      <SettingsSection
        title={SETTINGS_COPY.companyAddressTitle}
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              companyForm.reset(
                profile.companyAddress ?? {
                  line1: "",
                  line2: "",
                  city: "",
                  region: "",
                  postalCode: "",
                  country: "",
                },
              );
              setCompanyOpen(true);
            }}
          >
            {profile.companyAddress ? SETTINGS_COPY.edit : SETTINGS_COPY.add}
          </Button>
        }
      >
        <div className="p-4 text-sm">
          {profile.companyAddress ? (
            <p className="text-foreground">{formatAddress(profile.companyAddress)}</p>
          ) : (
            <p className="text-muted-foreground">{SETTINGS_COPY.noCompanyAddress}</p>
          )}
        </div>
      </SettingsSection>

      <SettingsSection
        title={SETTINGS_COPY.addressesTitle}
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              shippingForm.reset();
              setShippingOpen(true);
            }}
          >
            {SETTINGS_COPY.add}
          </Button>
        }
      >
        <div className="divide-y divide-border text-sm">
          {profile.shippingAddresses.length === 0 ? (
            <p className="p-4 text-muted-foreground">{SETTINGS_COPY.noAddresses}</p>
          ) : (
            profile.shippingAddresses.map((addr) => (
              <div
                key={addr.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="text-foreground">{formatAddress(addr)}</span>
                  {addr.isDefault ? (
                    <Badge variant="secondary" className="font-normal">
                      {SETTINGS_COPY.defaultLabel}
                    </Badge>
                  ) : null}
                </div>
                {!addr.isDefault ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleSetDefaultAddress(addr.id)}
                  >
                    {SETTINGS_COPY.setDefault}
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </div>
      </SettingsSection>

      <SettingsSection title={SETTINGS_COPY.marketingTitle}>
        <div className="flex items-center justify-between gap-4 p-4 text-sm">
          <span className="text-foreground">{SETTINGS_COPY.marketingDescription}</span>
          <Switch
            checked={profile.marketingEmail}
            disabled={isPending}
            onCheckedChange={handleMarketingToggle}
            aria-label={SETTINGS_COPY.marketingTitle}
          />
        </div>
      </SettingsSection>

      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{SETTINGS_COPY.editContactTitle}</DialogTitle>
          </DialogHeader>
          <Form {...contactForm}>
            <form
              onSubmit={contactForm.handleSubmit(handleSaveContact)}
              className="flex flex-col gap-4"
            >
              <FormField
                control={contactForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldName}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={contactForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldEmail}</FormLabel>
                    <FormControl>
                      <Input type="email" readOnly aria-readonly {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={contactForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldPhone}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={contactForm.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldCompany}</FormLabel>
                    <FormControl>
                      {/* Read-only: the company is the organization PakFactory links you to (ADR-0016.5 A5.6 rev 3). */}
                      <Input {...field} placeholder="—" readOnly disabled />
                    </FormControl>
                    <p className="text-xs text-muted-foreground">{SETTINGS_COPY.companyReadOnlyHint}</p>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={contactForm.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldIndustry}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setContactOpen(false)}
                >
                  {SETTINGS_COPY.cancel}
                </Button>
                <Button type="submit" disabled={isPending}>
                  {SETTINGS_COPY.save}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AddressDialog
        open={companyOpen}
        onOpenChange={setCompanyOpen}
        title={SETTINGS_COPY.editCompanyAddressTitle}
        form={companyForm}
        isPending={isPending}
        onSubmit={handleSaveCompanyAddress}
      />

      <AddressDialog
        open={shippingOpen}
        onOpenChange={setShippingOpen}
        title={SETTINGS_COPY.addAddressTitle}
        form={shippingForm}
        isPending={isPending}
        onSubmit={handleAddShippingAddress}
      />
    </div>
  );
}

function AddressDialog({
  open,
  onOpenChange,
  title,
  form,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  form: ReturnType<typeof useForm<ProfileAddressValues>>;
  isPending: boolean;
  onSubmit: (values: ProfileAddressValues) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="line1"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{SETTINGS_COPY.fieldLine1}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="line2"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{SETTINGS_COPY.fieldLine2}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldCity}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="region"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldRegion}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="postalCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldPostal}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{SETTINGS_COPY.fieldCountry}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {SETTINGS_COPY.cancel}
              </Button>
              <Button type="submit" disabled={isPending}>
                {SETTINGS_COPY.save}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
