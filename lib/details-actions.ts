"use server";

import { refresh } from "next/cache";

import { saveDetail } from "@/lib/details";
import { isAllowed } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import type { Details, FormResult } from "@/types";

const minAge = 18;

function fail(error: string): FormResult {
  return { ok: false, error };
}

function getText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, 200) : "";
}

// "+92 300 1234567" becomes "+923001234567". Returns null when it isn't a phone number.
function cleanPhone(text: string) {
  const phone = text.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

const phoneHelp = "Start with + and the country code, such as +92 300 1234567.";

async function save<Name extends keyof Details>(name: Name, value: Details[Name] | null) {
  const session = await getSession();
  if (!session) return fail("Please log in again.");
  if (!(await isAllowed({ name: "details", who: session.user.id, max: 30, minutes: 10 }))) {
    return fail("Too many changes. Please wait a few minutes.");
  }
  if (!(await saveDetail(name, value))) return fail("We couldn't save that. Please try again.");
  refresh();
  return { ok: true } as const;
}

export async function savePhone(form: FormData): Promise<FormResult> {
  const phone = cleanPhone(getText(form, "phone"));
  return phone ? save("phone", phone) : fail(phoneHelp);
}

export async function saveBirthDate(form: FormData): Promise<FormResult> {
  const text = getText(form, "birthDate");
  const date = new Date(`${text}T00:00:00Z`);
  // The second check refuses dates that don't exist, such as February 30.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !date.getTime() || !date.toISOString().startsWith(text)) {
    return fail("Please enter your full date of birth.");
  }
  const birthday = new Date(date);
  birthday.setUTCFullYear(date.getUTCFullYear() + minAge);
  if (birthday > new Date()) return fail(`You need to be at least ${minAge} to use BookIN.`);
  if (date.getUTCFullYear() < 1900) return fail("Please check the year.");
  return save("birthDate", text);
}

export async function saveAddress(form: FormData): Promise<FormResult> {
  const address = {
    street: getText(form, "street"),
    city: getText(form, "city"),
    region: getText(form, "region"),
    postalCode: getText(form, "postalCode"),
    country: getText(form, "country"),
  };
  if (!address.street || !address.city || !address.country) {
    return fail("Please fill in the street, city and country.");
  }
  return save("address", address);
}

export async function saveEmergencyContact(form: FormData): Promise<FormResult> {
  const name = getText(form, "contactName");
  const phone = cleanPhone(getText(form, "contactPhone"));
  if (!name) return fail("Please enter their name.");
  if (!phone) return fail(phoneHelp);
  return save("emergencyContact", { name, relationship: getText(form, "relationship"), phone });
}

export async function savePrivateEmail(form: FormData): Promise<FormResult> {
  const email = getText(form, "privateEmail").toLowerCase();
  if (email.length > 200 || !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email)) {
    return fail("Please check the email address.");
  }
  return save("privateEmail", email);
}

export async function removeDetail(name: string): Promise<FormResult> {
  switch (name) {
    case "phone":
    case "birthDate":
    case "address":
    case "emergencyContact":
    case "privateEmail":
      return save(name, null);
    default:
      return fail("Unknown detail.");
  }
}
