import { z } from "zod";

export const firstNameField = z
  .string()
  .trim()
  .min(1, "Add your first name")
  .max(100, "First name must be 100 characters or fewer");

export const lastNameField = z
  .string()
  .trim()
  .min(1, "Add your last name")
  .max(100, "Last name must be 100 characters or fewer");
