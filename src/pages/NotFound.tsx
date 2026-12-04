import { Link } from "react-router-dom";
import { Button } from "../components/ui";

export function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-24 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-cream-2 text-4xl">🍽️</span>
      <h1 className="mt-6 font-display text-5xl">404</h1>
      <p className="mt-2 text-sm text-ink-soft">
        This page slipped off the tray. Let's get you back to the menu.
      </p>
      <Link to="/" className="mt-6">
        <Button size="lg">Back to home</Button>
      </Link>
    </div>
  );
}
