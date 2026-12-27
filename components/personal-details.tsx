import { DetailRow } from "@/components/detail-row";
import { TextField } from "@/components/form-parts";
import {
  removeDetail,
  saveAddress,
  saveBirthDate,
  saveEmergencyContact,
  savePhone,
  savePrivateEmail,
} from "@/lib/details-actions";
import type { Details } from "@/types";

// The rows for details that are encrypted in the database.
export function PersonalDetails({ details }: { details: Details }) {
  const { phone, birthDate, address, emergencyContact: contact, privateEmail } = details;
  return (
    <>
      <DetailRow
        label="Phone number"
        value={phone}
        save={savePhone}
        remove={removeDetail.bind(null, "phone")}
      >
        <TextField
          label="Phone, such as +92 300 1234567"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          autoFocus
          defaultValue={phone}
        />
      </DetailRow>

      <DetailRow
        label="Date of birth"
        value={
          birthDate && new Date(birthDate).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })
        }
        save={saveBirthDate}
        remove={removeDetail.bind(null, "birthDate")}
      >
        <TextField
          label="Date of birth"
          name="birthDate"
          type="date"
          autoComplete="bday"
          required
          autoFocus
          defaultValue={birthDate}
        />
      </DetailRow>

      <DetailRow
        label="Address"
        value={
          address &&
          [address.street, address.city, address.region, address.postalCode, address.country]
            .filter(Boolean)
            .join(", ")
        }
        save={saveAddress}
        remove={removeDetail.bind(null, "address")}
      >
        <TextField
          label="Street and house number"
          name="street"
          autoComplete="street-address"
          required
          maxLength={200}
          autoFocus
          defaultValue={address?.street}
        />
        <TextField
          label="City"
          name="city"
          autoComplete="address-level2"
          required
          maxLength={200}
          defaultValue={address?.city}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Province or state (optional)"
            name="region"
            autoComplete="address-level1"
            maxLength={200}
            defaultValue={address?.region}
          />
          <TextField
            label="Postal code (optional)"
            name="postalCode"
            autoComplete="postal-code"
            maxLength={20}
            defaultValue={address?.postalCode}
          />
        </div>
        <TextField
          label="Country"
          name="country"
          autoComplete="country-name"
          required
          maxLength={200}
          defaultValue={address?.country}
        />
      </DetailRow>

      <DetailRow
        label="Emergency contact"
        value={contact && [contact.name, contact.relationship, contact.phone].filter(Boolean).join(", ")}
        save={saveEmergencyContact}
        remove={removeDetail.bind(null, "emergencyContact")}
      >
        <TextField
          label="Their name"
          name="contactName"
          required
          maxLength={200}
          autoFocus
          autoComplete="off"
          defaultValue={contact?.name}
        />
        <TextField
          label="Relationship, such as brother (optional)"
          name="relationship"
          maxLength={200}
          autoComplete="off"
          defaultValue={contact?.relationship}
        />
        <TextField
          label="Their phone, such as +92 300 1234567"
          name="contactPhone"
          type="tel"
          required
          autoComplete="off"
          defaultValue={contact?.phone}
        />
      </DetailRow>

      <DetailRow
        label="Private email"
        value={privateEmail}
        save={savePrivateEmail}
        remove={removeDetail.bind(null, "privateEmail")}
      >
        <TextField
          label="Another email, only for you"
          name="privateEmail"
          type="email"
          autoComplete="off"
          required
          maxLength={200}
          autoFocus
          defaultValue={privateEmail}
        />
      </DetailRow>
    </>
  );
}
