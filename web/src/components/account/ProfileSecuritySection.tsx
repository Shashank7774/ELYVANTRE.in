"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Save,
  UserPen,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { changePassword, updateProfile } from "@/services/authService";

export default function ProfileSecuritySection() {
  const { user, refreshUser } = useAuth();

  // Edit Profile state
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  if (!user) return null;

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    if (!firstName.trim() || !lastName.trim() || !phone.trim()) {
      setProfileError("First name, last name, and phone number are required.");
      return;
    }

    try {
      setProfileSaving(true);
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      });
      await refreshUser();
      setProfileSuccess("Profile updated successfully.");
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Unable to update your profile."
      );
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from your current password.");
      return;
    }

    try {
      setPasswordSaving(true);
      const res = await changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess(res.message || "Password updated successfully.");
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Unable to update your password."
      );
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <section className="mt-8 grid gap-6 lg:grid-cols-2">
      {/* Edit Profile Card */}
      <div className="rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4efe7] text-[#9a8060]">
            <UserPen size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#171717]">Edit Profile</h2>
            <p className="text-xs text-muted">
              Update your name and contact phone number.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-first-name"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
              >
                First Name
              </label>
              <input
                id="profile-first-name"
                type="text"
                required
                maxLength={100}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#dfd8cc] bg-[#fcfbf9] px-3.5 text-sm text-[#171717] outline-none transition focus:border-[#9a8060] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-last-name"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
              >
                Last Name
              </label>
              <input
                id="profile-last-name"
                type="text"
                required
                maxLength={100}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#dfd8cc] bg-[#fcfbf9] px-3.5 text-sm text-[#171717] outline-none transition focus:border-[#9a8060] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              Email Address (Read-only)
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              readOnly
              className="h-11 w-full cursor-not-allowed rounded-xl border border-[#e7e1d7] bg-[#f4f1eb] px-3.5 text-sm text-neutral-500"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              Phone Number
            </label>
            <input
              id="profile-phone"
              type="tel"
              required
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="h-11 w-full rounded-xl border border-[#dfd8cc] bg-[#fcfbf9] px-3.5 text-sm text-[#171717] outline-none transition focus:border-[#9a8060] focus:bg-white"
            />
          </div>

          {profileError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {profileError}
            </p>
          )}

          {profileSuccess && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 size={14} className="shrink-0" />
              {profileSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={profileSaving}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#2c2a27] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {profileSaving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={14} />
                Save Changes
              </>
            )}
          </button>
        </form>
      </div>

      {/* Change Password Card */}
      <div className="rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4efe7] text-[#9a8060]">
            <Lock size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#171717]">
              Change Password
            </h2>
            <p className="text-xs text-muted">
              Keep your account secure with a strong password.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
          <PasswordField
            id="current-password"
            label="Current Password"
            value={currentPassword}
            onChange={setCurrentPassword}
            visible={showCurrent}
            onToggle={() => setShowCurrent((prev) => !prev)}
            autoComplete="current-password"
          />

          <PasswordField
            id="new-password"
            label="New Password (min 8 chars)"
            value={newPassword}
            onChange={setNewPassword}
            visible={showNew}
            onToggle={() => setShowNew((prev) => !prev)}
            autoComplete="new-password"
          />

          <PasswordField
            id="confirm-password"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            visible={showConfirm}
            onToggle={() => setShowConfirm((prev) => !prev)}
            autoComplete="new-password"
          />

          {passwordError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {passwordError}
            </p>
          )}

          {passwordSuccess && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 size={14} className="shrink-0" />
              {passwordSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordSaving}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#2c2a27] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {passwordSaving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <Lock size={14} />
                Update Password
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
};

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
}: PasswordFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full rounded-xl border border-[#dfd8cc] bg-[#fcfbf9] pl-3.5 pr-11 text-sm text-[#171717] outline-none transition focus:border-[#9a8060] focus:bg-white"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:text-[#171717]"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}
