import { ArrowUpRight, Globe, Heart, MessageCircle, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "./Navbar";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-plum text-cream/80">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="[&_span.text-ink]:text-cream">
            <Logo light />
          </div>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/60">
            Real kitchens, honest food and a delivery you can watch from pan to doorstep. Built with
            encrypted sessions and tamper-proof order records.
          </p>
          <div className="mt-6 flex gap-2">
            {[Globe, MessageCircle, Play].map((Icon, index) => (
              <span
                key={index}
                className="grid size-9 place-items-center rounded-full border border-white/15 text-cream/70 transition hover:border-ember hover:text-ember"
              >
                <Icon className="size-4" />
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-cream/40">Order</h4>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link to="/restaurants" className="transition hover:text-ember">Browse restaurants</Link></li>
            <li><Link to="/orders" className="transition hover:text-ember">Track an order</Link></li>
            <li><a href="/#offers" className="transition hover:text-ember">Coupons & offers</a></li>
            <li><Link to="/signup" className="transition hover:text-ember">Create an account</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-cream/40">Partners</h4>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link to="/partner" className="transition hover:text-ember">Restaurant sign in</Link></li>
            <li><Link to="/partner?tab=register" className="transition hover:text-ember">List your kitchen</Link></li>
            <li><Link to="/partner/dashboard" className="transition hover:text-ember">Partner dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-cream/40">Support</h4>
          <ul className="mt-4 space-y-3 text-sm">
            <li><a href="mailto:help@foodiescart.test" className="transition hover:text-ember">help@foodiescart.test</a></li>
            <li><a href="tel:+918000000000" className="transition hover:text-ember">+91 80000 00000</a></li>
            <li className="flex items-center gap-1.5">
              <Heart className="size-3.5 text-ember" /> Made for hungry people
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-cream/45 sm:flex-row">
          <p>© {new Date().getFullYear()} FoodiesCart. All orders are logged and immutable.</p>
          <div className="flex items-center gap-5">
            <Link to="/credits" className="transition hover:text-ember">
              Photo credits
            </Link>
            <Link to="/privacy" className="transition hover:text-ember">
              Privacy
            </Link>
            <Link to="/terms" className="transition hover:text-ember">
              Terms
            </Link>
            <span className="inline-flex items-center gap-1 text-cream/70">
              Secured checkout <ArrowUpRight className="size-3" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
