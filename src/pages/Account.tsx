import { motion } from "motion/react";
import { LogOut, MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Field, TextArea } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import type { User } from "../lib/types";

export function Account() {
  const { user, setUser, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [busy, setBusy] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api<{ user: User }>("/auth/me", {
        method: "PATCH",
        json: { name: name.trim(), phone: phone.trim(), address: address.trim() },
      });
      setUser(data.user);
      toast("Profile saved. Your next checkout is prefilled.");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Couldn't save your profile.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast("Signed out.");
    navigate("/");
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">Your account</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">Profile & address</h1>
          <p className="mt-2 text-sm text-ink-soft">Saved addresses speed up every checkout.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <LogOut className="size-4" /> Sign out
        </Button>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6"
        >
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-ember-soft text-ember-600">
              <UserRound className="size-4" />
            </span>
            <h2 className="font-display text-xl">Personal details</h2>
          </div>

          <form onSubmit={save} className="mt-5 space-y-4">
            <Field label="Full name" value={name} onChange={(event) => setName(event.target.value)} required />
            <Field label="Email" value={user?.email ?? ""} readOnly className="bg-cream-2/60" />
            <Field
              label="Phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+91 98765 43210"
            />
            <TextArea
              label="Default delivery address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Flat, building, street, area, city and pincode"
              maxLength={240}
            />
            <Button type="submit" loading={busy}>
              Save changes
            </Button>
          </form>
        </motion.section>

        <aside className="space-y-5">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-ink text-lg font-bold text-cream">
                {user?.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold">{user?.name}</p>
                <p className="truncate text-xs text-ink-soft">{user?.email}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5 border-t border-line pt-4 text-xs text-ink-soft">
              <p className="flex items-start gap-2">
                <Phone className="mt-0.5 size-3.5 shrink-0" /> {user?.phone || "No phone saved yet"}
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-3.5 shrink-0" />
                {user?.address || "No delivery address saved yet"}
              </p>
            </div>
          </div>

          <div className="card p-5 text-xs leading-relaxed text-ink-soft">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <ShieldCheck className="size-4 text-herb" /> Account security
            </div>
            <ul className="mt-3 space-y-2">
              <li>• Signed in with a 256-bit session token stored as a hash.</li>
              <li>• Cookie is HttpOnly + SameSite, so scripts can't read it.</li>
              <li>• Cross-origin writes are rejected by the server.</li>
              <li>• Signing out destroys the session server-side.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
