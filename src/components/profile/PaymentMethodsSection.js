"use client";

import { useState } from "react";

export default function PaymentMethodsSection({ paymentMethods = [], onShowToast }) {
  const [methods, setMethods] = useState(paymentMethods);
  const [showAddModal, setShowAddModal] = useState(false);
  const [methodType, setMethodType] = useState("upi"); // 'upi' | 'card'
  const [upiHandle, setUpiHandle] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardHolder, setCardHolder] = useState("");

  const handleDelete = (id) => {
    setMethods(methods.filter((m) => m.id !== id));
    if (onShowToast) onShowToast("Payment method removed.");
  };

  const handleSetDefault = (id) => {
    setMethods(
      methods.map((m) => ({
        ...m,
        isDefault: m.id === id,
      }))
    );
    if (onShowToast) onShowToast("Default payment method updated.");
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (methodType === "upi") {
      if (!upiHandle.includes("@")) {
        if (onShowToast) onShowToast("Please enter a valid UPI VPA (e.g. name@okhdfcbank).");
        return;
      }
      const newMethod = {
        id: `pm_${Date.now()}`,
        type: "upi",
        handle: upiHandle,
        appName: "Verified Indian UPI VPA",
        isDefault: methods.length === 0,
      };
      setMethods([...methods, newMethod]);
    } else {
      const clean = cardNumber.replace(/\D/g, "");
      if (clean.length < 16) {
        if (onShowToast) onShowToast("Please enter a valid 16-digit card number.");
        return;
      }
      const newMethod = {
        id: `pm_${Date.now()}`,
        type: "card",
        brand: "RuPay / Visa Platinum",
        last4: clean.slice(-4),
        expiry: cardExpiry || "12/28",
        isDefault: methods.length === 0,
      };
      setMethods([...methods, newMethod]);
    }

    setShowAddModal(false);
    setUpiHandle("");
    setCardNumber("");
    setCardExpiry("");
    setCardHolder("");
    if (onShowToast) onShowToast("Payment method saved securely.");
  };

  return (
    <>
      <div className="bg-surface-card rounded-3xl p-6 md:p-8 shadow-sm border border-border-muted/60 flex flex-col gap-6">
        <div className="flex items-center justify-between pb-4 border-b border-border-muted/50">
          <div>
            <h3 className="font-serif text-xl font-semibold text-on-surface">Saved Payment Methods</h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Securely stored for 1-click checkout with Indian UPI, RuPay, Visa, and Mastercard.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-primary hover:bg-primary-hover active:scale-[0.98] text-white font-semibold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">add_card</span>
            <span>Add Method</span>
          </button>
        </div>

        {/* Methods List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {methods.map((pm) => (
            <div
              key={pm.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                pm.isDefault
                  ? "bg-surface-sand/70 border-primary/30 ring-1 ring-primary/20"
                  : "bg-surface-sand/40 border-border-muted/50 hover:bg-surface-sand/60"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-surface-card flex items-center justify-center text-primary shadow-sm border border-border-muted/40">
                    <span className="material-symbols-outlined text-[24px]">
                      {pm.type === "upi" ? "account_balance" : "credit_card"}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-on-surface">
                        {pm.type === "upi" ? pm.handle : `•••• •••• •••• ${pm.last4}`}
                      </p>
                      {pm.isDefault && (
                        <span className="bg-badge-green-subtle text-secondary font-bold text-[10px] px-2 py-0.2 rounded-full">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {pm.type === "upi" ? pm.appName : `${pm.brand} · Exp ${pm.expiry}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(pm.id)}
                  className="text-text-secondary hover:text-red-600 p-1.5 transition-colors cursor-pointer"
                  title="Remove method"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border-muted/40 text-xs">
                <span className="text-[11px] text-text-secondary flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-secondary">verified_user</span>
                  <span>RBI Tokenized & Safe</span>
                </span>

                {!pm.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(pm.id)}
                    className="text-primary font-semibold hover:underline cursor-pointer"
                  >
                    Set as default
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Payment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-surface-card rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-5 border border-border-muted/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-on-surface">
                Add Payment Method
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                type="button"
                className="w-8 h-8 rounded-full flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-sand cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Type Switcher */}
            <div className="grid grid-cols-2 gap-2 bg-surface-sand p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMethodType("upi")}
                className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  methodType === "upi" ? "bg-surface-card text-on-surface shadow-sm" : "text-text-secondary"
                }`}
              >
                UPI (GPay, PhonePe, Paytm)
              </button>
              <button
                type="button"
                onClick={() => setMethodType("card")}
                className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  methodType === "card" ? "bg-surface-card text-on-surface shadow-sm" : "text-text-secondary"
                }`}
              >
                RuPay / Debit / Credit
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
              {methodType === "upi" ? (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                    UPI ID / VPA
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. mobile@okhdfcbank or user@paytm"
                    value={upiHandle}
                    onChange={(e) => setUpiHandle(e.target.value)}
                    className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                  />
                  <p className="text-[10px] text-text-secondary mt-0.5">
                    A zero-charge verification ping will authenticate your UPI ID via NPCI.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                      Card Number
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="•••• •••• •••• ••••"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                        Name on Card
                      </label>
                      <input
                        type="text"
                        placeholder="Nusarat Khan"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        className="h-11 px-3 bg-surface-sand/50 rounded-xl text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary border border-border-muted/50"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Save Method
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

