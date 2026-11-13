import { SITE, type Contact } from "@/lib/site";

/** Structured data so Google can show Mau Lodge as a place, with its address and phone numbers. */
export function JsonLd({ contact }: { contact: Contact }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: "Mau Lodge",
    description:
      "Off-campus boys’ student hostel in Ochacho Estate, Idu, Abuja. Fully furnished rooms with steady electricity, constant water, Wi‑Fi and 24/7 security.",
    url: SITE.url,
    image: `${SITE.url}/images/building.jpg`,
    telephone: contact.phones.map((p) => `+234${p.replace(/\D/g, "").replace(/^0/, "")}`),
    address: {
      "@type": "PostalAddress",
      streetAddress: "67 Alhaji Ibrahim Suleiman Street, Ochacho Estate",
      addressLocality: "Idu",
      addressRegion: "Federal Capital Territory",
      addressCountry: "NG",
    },
    amenityFeature: ["Electricity", "Running water", "Wi‑Fi", "24/7 security", "Furnished rooms", "Parking", "Campus shuttle"].map(
      (name) => ({ "@type": "LocationFeatureSpecification", name, value: true }),
    ),
  };

  return (
    <script
      type="application/ld+json"
      // Escaping "<" keeps the JSON from ever closing the script tag early.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
