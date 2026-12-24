import {z} from 'zod';

/** Host with a dot; optional http(s):// — same rule as legacy `isValidWebsite`. */
export function isValidWebsiteHost(value: string): boolean {
    const v = value.trim().replace(/^https?:\/\//i, '');
    return /^[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(v);
}

export const optionalWebsiteSchema = z
    .string()
    .trim()
    .refine((v) => v.length === 0 || isValidWebsiteHost(v), {
        message: 'Enter a valid website (e.g. acme.com)',
    });

export const contactEmailSchema = z
    .string()
    .trim()
    .min(1, 'Add a valid email')
    .email('Add a valid email');

/**
 * Sectioned / step intake Contact (names, email and company name required; phone and website
 * optional). Company name is required on every request since 2026-12-22 (PLAT-259 AC 5: the
 * platform Request API refuses a request without one). Yearly packaging budget lives on Project
 * summary. A filled website must look like a host.
 */
export const contactCompanyNameSchema = z
    .string()
    .trim()
    .min(1, 'Add your company name')
    .max(200, 'Company name is too long (200 characters at most)');

export const contactIntakeSchema = z.object({
    contactFirstName: z.string().trim().min(1, 'Add your first name'),
    contactLastName: z.string().trim().min(1, 'Add your last name'),
    contactEmail: contactEmailSchema,
    contactCompany: contactCompanyNameSchema,
    contactPhone: z.string(),
    contactWebsite: optionalWebsiteSchema,
});

export type ContactIntakeValues = z.infer<typeof contactIntakeSchema>;

/** Brief Builder Your information: names + email; optional phone / company / industry (no website). */
export const contactBriefBuilderSchema = contactIntakeSchema
    .omit({
        contactWebsite: true,
    })
    .extend({
        contactCompany: z.string().optional(),
        contactIndustry: z.string().optional(),
    });

export type ContactBriefBuilderValues = z.infer<typeof contactBriefBuilderSchema>;

export function contactBriefBuilderFromDraft(draft: {
    contactFirstName: string;
    contactLastName: string;
    contactEmail: string;
    contactPhone: string;
    contactCompany?: string;
    contactIndustry?: string;
}): ContactBriefBuilderValues {
    return {
        contactFirstName: draft.contactFirstName,
        contactLastName: draft.contactLastName,
        contactEmail: draft.contactEmail,
        contactPhone: draft.contactPhone,
        contactCompany: draft.contactCompany ?? '',
        contactIndustry: draft.contactIndustry ?? '',
    };
}

export function contactIntakeFromDraft(draft: {
    contactFirstName: string;
    contactLastName: string;
    contactEmail: string;
    contactPhone: string;
    contactWebsite?: string;
    contactCompany?: string;
}): ContactIntakeValues {
    return {
        contactFirstName: draft.contactFirstName,
        contactLastName: draft.contactLastName,
        contactEmail: draft.contactEmail,
        contactCompany: draft.contactCompany ?? '',
        contactPhone: draft.contactPhone,
        contactWebsite: draft.contactWebsite ?? '',
    };
}

export function isContactIntakeValid(draft: {
    contactFirstName: string;
    contactLastName: string;
    contactEmail: string;
    contactPhone: string;
    contactWebsite?: string;
    contactCompany?: string;
}): boolean {
    return contactIntakeSchema.safeParse(contactIntakeFromDraft(draft)).success;
}
