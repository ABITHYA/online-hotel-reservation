"use client";

import { useState } from "react";

export default function VerificationCard({ verification, onUpdateStatus }) {
  const [docType, setDocType] = useState("Aadhaar Card");
  const [docFile, setDocFile] = useState(null);
  const [selfieTaken, setSelfieTaken] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const status = verification?.status || "not_started";

  const handleStartVerification = () => {
    setShowModal(true);
  };

  const handleSubmitVerification = (e) => {
    e.preventDefault();
    setIsUploading(true);

    setTimeout(() => {
      setIsUploading(false);
      setShowModal(false);
      onUpdateStatus("in_review");

      // Simulate review completion after 4 seconds
      setTimeout(() => {
        onUpdateStatus("verified");
      }, 4000);
    }, 1200);
  };

  return (
    <>
      <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${
                status === "verified"
                  ? "bg-badge-green-subtle text-secondary"
                  : status === "in_review"
                  ? "bg-badge-amber-subtle text-tertiary"
                  : "bg-surface-sand text-text-secondary"
              }`}
            >
              <span className="material-symbols-outlined text-[26px]">
                {status === "verified"
                  ? "verified_user"
                  : status === "in_review"
                  ? "hourglass_top"
                  : "shield"}
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-xl font-semibold text-on-surface">
                  Identity Verification & Trust Badge
                </h3>
                {status === "verified" && (
                  <span className="bg-badge-green-subtle text-secondary text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">verified</span>
                    <span>Verified</span>
                  </span>
                )}
                {status === "in_review" && (
                  <span className="bg-badge-amber-subtle text-tertiary text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] animate-spin">refresh</span>
                    <span>In Review</span>
                  </span>
                )}
                {status === "not_started" && (
                  <span className="bg-surface-sand text-text-secondary text-[11px] font-semibold px-2 py-0.5 rounded-full">
                    Not started
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Properties across India and abroad prioritize verified guests. Some heritage forts & luxury retreats exclusively host verified members.
              </p>
            </div>
          </div>

          {/* Action button based on state */}
          {status === "not_started" && (
            <button
              onClick={handleStartVerification}
              type="button"
              className="px-5 py-2.5 bg-primary hover:bg-primary-hover active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              <span>Verify Identity</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          )}

          {status === "verified" && (
            <button
              onClick={() => onUpdateStatus("not_started")}
              type="button"
              className="px-4 py-2 bg-surface-sand hover:bg-surface-container text-text-secondary text-xs font-medium rounded-xl transition-all shrink-0 cursor-pointer"
            >
              Update ID Document
            </button>
          )}
        </div>

        {/* State Banners */}
        {status === "verified" && (
          <div className="p-4 bg-badge-green-subtle/80 rounded-2xl border border-secondary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-secondary text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">done</span>
              </span>
              <div>
                <p className="font-semibold text-secondary">
                  Your government ID is verified ({verification?.documentType || "Aadhaar"} {verification?.documentNumber})
                </p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  Verified Staylane Shield is displayed next to your name at checkout and on host message threads.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-[11px] text-secondary font-semibold shrink-0">
              <span className="material-symbols-outlined text-[14px]">lock</span>
              <span>Encrypted & Encapsulated</span>
            </div>
          </div>
        )}

        {status === "in_review" && (
          <div className="p-4 bg-badge-amber-subtle/70 rounded-2xl border border-tertiary/20 flex items-center gap-3 text-xs">
            <span className="material-symbols-outlined text-tertiary text-[22px] animate-spin shrink-0">
              progress_activity
            </span>
            <div className="flex-1">
              <p className="font-semibold text-tertiary">
                Your ID & Selfie are currently under review
              </p>
              <p className="text-[11px] text-text-secondary mt-0.5">
                Our verification team verifies documents securely within ~10 minutes. Your badge will appear automatically.
              </p>
            </div>
          </div>
        )}

        {/* Perks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-3.5 bg-surface-sand/60 rounded-2xl flex items-start gap-2.5">
            <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">shield</span>
            <div>
              <p className="text-xs font-semibold text-on-surface">Instant Host Trust</p>
              <p className="text-[11px] text-text-secondary leading-snug mt-0.5">
                Bypass manual security deposit checks upon arrival at Indian & overseas properties.
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-surface-sand/60 rounded-2xl flex items-start gap-2.5">
            <span className="material-symbols-outlined text-secondary text-[20px] shrink-0 mt-0.5">castle</span>
            <div>
              <p className="text-xs font-semibold text-on-surface">Heritage Access</p>
              <p className="text-[11px] text-text-secondary leading-snug mt-0.5">
                Access members-only suites at Udaipur palaces, Goa sanctuaries, and Kyoto ryokans.
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-surface-sand/60 rounded-2xl flex items-start gap-2.5">
            <span className="material-symbols-outlined text-tertiary text-[20px] shrink-0 mt-0.5">lock</span>
            <div>
              <p className="text-xs font-semibold text-on-surface">Data Privacy Assurance</p>
              <p className="text-[11px] text-text-secondary leading-snug mt-0.5">
                Your government ID numbers are encrypted and never shown to hosts or third parties.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Verification Modal Flow */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-surface-card rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-6 relative border border-border-muted/60 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowModal(false)}
              type="button"
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-sand transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
                Step 1 of 2 · Document Verification
              </span>
              <h3 className="font-serif text-2xl font-semibold text-on-surface">
                Verify Your Identity
              </h3>
              <p className="text-xs text-text-secondary">
                Upload a clear photo of an official Indian or international photo ID.
              </p>
            </div>

            <form onSubmit={handleSubmitVerification} className="flex flex-col gap-5">
              {/* Document Type Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Select Document Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {["Aadhaar Card", "Indian Passport", "Voter ID", "Driving License"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDocType(type)}
                      className={`p-2.5 rounded-xl text-xs font-semibold text-center transition-all cursor-pointer ${
                        docType === type
                          ? "bg-primary text-white shadow-sm"
                          : "bg-surface-sand text-on-surface hover:bg-surface-container"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* ID Upload Box */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  Upload Front of {docType}
                </label>
                <label className="w-full border-2 border-dashed border-border-muted hover:border-primary rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer bg-surface-sand/30 hover:bg-surface-sand/60 transition-colors">
                  <span className="material-symbols-outlined text-3xl text-text-secondary">upload_file</span>
                  <div className="text-center">
                    <span className="text-xs font-semibold text-primary">
                      {docFile ? docFile.name : "Click to select or drag photo"}
                    </span>
                    <p className="text-[10px] text-text-secondary mt-0.5">JPG, PNG or PDF up to 10MB</p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => setDocFile(e.target.files[0] || null)}
                  />
                </label>
              </div>

              {/* Selfie Step */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                    Step 2 · Quick Selfie Liveness Check
                  </label>
                  {selfieTaken && (
                    <span className="text-xs text-secondary font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">done</span>
                      <span>Selfie captured</span>
                    </span>
                  )}
                </div>

                <div className="p-4 bg-surface-sand/50 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-card flex items-center justify-center text-primary shadow-sm">
                      <span className="material-symbols-outlined text-[20px]">photo_camera</span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-on-surface">Face Match Verification</p>
                      <p className="text-[10px] text-text-secondary">Match face with photo on {docType}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelfieTaken(true)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      selfieTaken
                        ? "bg-badge-green-subtle text-secondary"
                        : "bg-primary text-white hover:bg-primary-hover"
                    }`}
                  >
                    {selfieTaken ? "Retake" : "Take Selfie"}
                  </button>
                </div>
              </div>

              {/* Security Privacy Reassurance */}
              <div className="p-3 bg-surface-sand/60 rounded-xl flex items-center gap-2 text-[11px] text-text-secondary">
                <span className="material-symbols-outlined text-[16px] text-secondary">lock</span>
                <span>
                  Protected under 256-bit encryption. Your document is purged after verification.
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isUploading}
                className="w-full py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-semibold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isUploading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Submitting for Verification...</span>
                  </>
                ) : (
                  <span>Submit for Verification</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

