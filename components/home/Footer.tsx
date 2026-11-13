import Link from "next/link";
import { Logo } from "@/components/ui/icons";
import { prettyPhone, telHref, whatsappHref, type Contact } from "@/lib/site";

export function Footer({ contact }: { contact: Contact }) {
  const link = "inline-flex min-h-11 items-center text-white no-underline hover:underline";

  return (
    <footer className="border-t border-sky/15 bg-night pb-[calc(48px+env(safe-area-inset-bottom,0px))] pt-12 text-[#AFC0EE]">
      <div className="wrap flex flex-wrap items-start justify-between gap-8">
        <Link href="/" className="flex min-h-11 items-center gap-3 text-white no-underline">
          <Logo size={26} />
          <b className="font-display text-[19px] font-bold tracking-[0.14em]">MAU LODGE</b>
        </Link>

        <div className="flex flex-wrap gap-12">
          <div>
            <h4 className="m-0 mb-1 text-[15px] font-bold text-white">Contact</h4>
            <ul className="m-0 grid list-none p-0">
              {contact.phones.map((p) => (
                <li key={p}>
                  <a href={telHref(p)} className={link}>{prettyPhone(p)}</a>
                </li>
              ))}
              <li>
                <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className={link}>
                  WhatsApp
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="m-0 mb-1 text-[15px] font-bold text-white">Info</h4>
            <ul className="m-0 grid list-none p-0">
              <li><Link href="/faq" className={link}>FAQ and house rules</Link></li>
              <li><Link href="/inspection" className={link}>Book an inspection</Link></li>
            </ul>
          </div>
        </div>

        <p className="m-0 w-full text-sm">
          © {new Date().getFullYear()} Mau Lodge. Comfort, security and convenience for students.
          <br />
          {contact.address}
        </p>
      </div>
    </footer>
  );
}
