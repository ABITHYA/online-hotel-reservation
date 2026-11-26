"use client";

import { useState } from "react";
import ProfileHeader from "@/components/profile/ProfileHeader";
import IdentitySection from "@/components/profile/IdentitySection";
import ContactSection from "@/components/profile/ContactSection";
import PreferencesSection from "@/components/profile/PreferencesSection";
import SavedTravelersSection from "@/components/profile/SavedTravelersSection";
import VerificationCard from "@/components/profile/VerificationCard";
import SecuritySection from "@/components/profile/SecuritySection";
import BookingsTab from "@/components/profile/BookingsTab";
import PaymentMethodsSection from "@/components/profile/PaymentMethodsSection";
import LoyaltyAndNotificationsSection from "@/components/profile/LoyaltyAndNotificationsSection";
import OtpVerificationModal from "@/components/profile/OtpVerificationModal";
import PhoneVerificationModal from "@/components/profile/PhoneVerificationModal";
import Footer from "@/components/layout/Footer";
import { useUser } from "@/context/UserContext";

export default function ProfilePage() {
  const { profile, updateProfile, isSyncing } = useUser();
  const [activeTab, setActiveTab] = useState("details");
  const [toastMessage, setToastMessage] = useState(null);

  // Verification Modals State
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpType, setOtpType] = useState("email");
  const [otpTarget, setOtpTarget] = useState("");

  const [phoneModalOpen, setPhoneModalOpen] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Profile update handlers connecting to Backend & Global Context
  const handleUpdateIdentity = async (identityData) => {
    await updateProfile(identityData);
    showToast("Identity updated and synced to backend!");
  };

  const handleUpdateContact = async (contactData) => {
    await updateProfile(contactData);
    showToast("Contact & GST details synced to backend!");
  };

  const handleUpdatePreferences = async (prefsData) => {
    await updateProfile(prefsData);
    showToast("Travel preferences saved and synced to backend!");
  };

  const handleUpdateTravelers = async (travelersList) => {
    await updateProfile({ savedTravelers: travelersList });
    showToast("Co-travelers list updated and synced to backend!");
  };

  const handleUpdateVerificationStatus = async (status) => {
    await updateProfile({
      verification: {
        ...profile.verification,
        status,
        verifiedAt: status === "verified" ? "Today" : profile.verification?.verifiedAt,
      },
    });
    showToast(
      status === "verified"
        ? "Trust shield activated! Verified Patron status is now active across all pages."
        : status === "in_review"
        ? "Documents submitted to backend review team."
        : "Verification reset."
    );
  };

  // Verification triggers
  const handleVerifyEmail = (email) => {
    setOtpType("email");
    setOtpTarget(email);
    setOtpModalOpen(true);
  };

  const handleVerifyPhone = () => {
    setPhoneModalOpen(true);
  };

  const handlePhoneProceedToOtp = (phoneWithCode) => {
    setPhoneModalOpen(false);
    setOtpType("phone");
    setOtpTarget(phoneWithCode);
    setOtpModalOpen(true);
  };

  const handleOtpSuccess = async () => {
    if (otpType === "email") {
      await updateProfile({ emailVerified: true });
      showToast("Email verified and saved to backend!");
    } else {
      await updateProfile({
        phoneVerified: true,
        phoneMasked: otpTarget.replace(/(\+\d{2}\s*\d{2})\d{5}(\d{3})/, "$1•• ••• $2"),
      });
      showToast("Phone verified via WhatsApp/SMS and saved to backend!");
    }
  };

  const handleDownloadInvoice = (bookingId) => {
    showToast(`Generating official Indian GST Tax Invoice for Booking ${bookingId}...`);
  };

  return (
    <div className="flex flex-col w-full min-h-screen">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 bg-on-surface text-surface-card px-5 py-3 rounded-full text-xs font-semibold shadow-2xl flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Backend Sync Indicator */}
      {isSyncing && (
        <div className="fixed top-20 right-6 z-50 bg-surface-card border border-primary/30 text-primary px-3 py-1.5 rounded-full text-xs font-semibold shadow-md flex items-center gap-2 animate-pulse">
          <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
          <span>Saving to backend...</span>
        </div>
      )}

      {/* Main Container */}
      <div className="max-w-6xl mx-auto w-full px-4 md:px-8 py-6 flex flex-col gap-8">
        {/* Profile Header Card */}
        <ProfileHeader
          profile={profile}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          completionPercent={profile.verification?.status === "verified" ? 100 : 75}
        />

        {/* Tab 1: Profile & Identity */}
        {activeTab === "details" && (
          <div className="flex flex-col gap-8">
            <IdentitySection profile={profile} onSave={handleUpdateIdentity} />
            <ContactSection
              profile={profile}
              onVerifyEmail={handleVerifyEmail}
              onVerifyPhone={handleVerifyPhone}
              onSave={handleUpdateContact}
            />
            <PreferencesSection profile={profile} onSave={handleUpdatePreferences} />
            <SavedTravelersSection
              travelers={profile.savedTravelers}
              onSaveTravelers={handleUpdateTravelers}
            />
          </div>
        )}

        {/* Tab 2: Identity Verification */}
        {activeTab === "verification" && (
          <div className="flex flex-col gap-8">
            <VerificationCard
              verification={profile.verification}
              onUpdateStatus={handleUpdateVerificationStatus}
            />
          </div>
        )}

        {/* Tab 3: Bookings & Trips */}
        {activeTab === "bookings" && (
          <div className="flex flex-col gap-8">
            <BookingsTab
              bookings={profile.bookings}
              onDownloadInvoice={handleDownloadInvoice}
            />
          </div>
        )}

        {/* Tab 4: Security & 2FA */}
        {activeTab === "security" && (
          <div className="flex flex-col gap-8">
            <SecuritySection security={profile.security} onShowToast={showToast} />
          </div>
        )}

        {/* Tab 5: Payment & UPI */}
        {activeTab === "payments" && (
          <div className="flex flex-col gap-8">
            <PaymentMethodsSection
              paymentMethods={profile.paymentMethods}
              onShowToast={showToast}
            />
          </div>
        )}

        {/* Tab 6: Loyalty & Alerts */}
        {activeTab === "loyalty" && (
          <div className="flex flex-col gap-8">
            <LoyaltyAndNotificationsSection
              loyalty={profile.loyalty}
              onShowToast={showToast}
            />
          </div>
        )}
      </div>

      {/* Verification Modals */}
      <OtpVerificationModal
        isOpen={otpModalOpen}
        type={otpType}
        targetValue={otpTarget}
        onClose={() => setOtpModalOpen(false)}
        onSuccess={handleOtpSuccess}
      />

      <PhoneVerificationModal
        isOpen={phoneModalOpen}
        initialPhone={profile.phone}
        onClose={() => setPhoneModalOpen(false)}
        onProceedToOtp={handlePhoneProceedToOtp}
      />

      <Footer />
    </div>
  );
}
