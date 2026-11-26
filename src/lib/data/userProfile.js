export const INITIAL_USER_PROFILE = {
  id: "usr_99182a",
  firstName: "Nusarat",
  lastName: "Khan",
  displayName: "Nusarat K.",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
  dob: "2002-04-18",
  gender: "Woman",
  
  // Contact
  email: "nusarat.khan@example.com",
  emailVerified: true,
  phone: "+91 98765 43210",
  phoneMasked: "+91 98•• ••• 210",
  phoneVerified: true,
  backupEmail: "nusarat.travels@gmail.com",

  // Location
  country: "India",
  city: "Jaipur",
  address: "402, Civil Lines, Jaipur, Rajasthan 302006",
  gstin: "08AABCN1234F1Z9",

  // Preferences
  preferredCurrency: "INR (₹)",
  preferredLanguage: "English (India)",
  dietaryPreference: "Vegetarian",
  accessibilityNeeds: "None",
  roomPreferences: ["High floor", "Quiet courtyard", "Heritage King Bed", "Non-smoking"],

  // Saved Co-Travelers
  savedTravelers: [
    {
      id: "trav_1",
      firstName: "Ayesha",
      lastName: "Khan",
      relationship: "Sister",
      dob: "1999-08-14",
      passportNumber: "T9281729",
    },
    {
      id: "trav_2",
      firstName: "Kabir",
      lastName: "Sharma",
      relationship: "Friend",
      dob: "1996-03-22",
      passportNumber: "",
    }
  ],

  // Verification & Trust
  verification: {
    status: "verified", // 'not_started' | 'in_review' | 'verified'
    documentType: "Aadhaar Card",
    documentNumber: "•••• •••• 8821",
    verifiedAt: "12 Oct 2025",
    trustTier: "Verified Staylane Patron",
  },

  // Security
  security: {
    twoFactorEnabled: true,
    twoFactorMethod: "SMS to +91 98•• ••• 210",
    lastPasswordChange: "3 months ago",
    activeSessions: [
      {
        id: "sess_1",
        device: "Chrome on macOS (MacBook Pro)",
        location: "Jaipur, Rajasthan, India",
        ip: "103.212.14.90",
        isCurrent: true,
        lastActive: "Active now",
      },
      {
        id: "sess_2",
        device: "Staylane Mobile App (iPhone 15)",
        location: "Mumbai, Maharashtra, India",
        ip: "49.36.182.11",
        isCurrent: false,
        lastActive: "Yesterday at 9:15 PM",
      }
    ]
  },

  // Loyalty & Points
  loyalty: {
    points: 12450,
    tier: "Gold Heritage Patron",
    nextTier: "Royal Club Member",
    nextTierTarget: 15000,
    progressPercentage: 83,
    benefits: [
      "Guaranteed early check-in at all Indian Heritage Forts",
      "Complimentary high-tea & resident mezcal/chai tasting",
      "Zero concierge fee waived forever",
    ]
  },

  // Payment Methods
  paymentMethods: [
    {
      id: "pm_upi_1",
      type: "upi",
      handle: "nusarat@okhdfcbank",
      appName: "Google Pay / HDFC UPI",
      isDefault: true,
    },
    {
      id: "pm_card_1",
      type: "card",
      brand: "HDFC Regalia RuPay",
      last4: "4242",
      expiry: "09/28",
      isDefault: false,
    }
  ],

  // Bookings
  bookings: [
    {
      id: "res_in_9021",
      hotelName: "Fateh Garh Heritage Palace",
      location: "Sisarma Hills · Udaipur, Rajasthan",
      suite: "Heritage Renaissance Suite",
      image: "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?w=600&auto=format&fit=crop&q=80",
      checkIn: "24 Nov 2026",
      checkOut: "27 Nov 2026",
      nights: 3,
      guests: "2 Adults",
      amountPaid: 50400,
      currency: "₹",
      status: "upcoming", // 'upcoming' | 'completed' | 'cancelled'
      statusLabel: "Confirmed & Guaranteed",
      invoiceUrl: "#",
    },
    {
      id: "res_in_8122",
      hotelName: "Cabo Serai Ocean Sanctuary",
      location: "Canacona · South Goa",
      suite: "Ocean Clifftop Cottage",
      image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&auto=format&fit=crop&q=80",
      checkIn: "14 Oct 2026",
      checkOut: "17 Oct 2026",
      nights: 3,
      guests: "2 Adults",
      amountPaid: 42600,
      currency: "₹",
      status: "completed",
      statusLabel: "Completed",
      invoiceUrl: "#",
    },
    {
      id: "res_intl_4011",
      hotelName: "Hoshinoya Riverside Ryokan",
      location: "Arashiyama · Kyoto, Japan",
      suite: "Tsukimi River Pavilion",
      image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&auto=format&fit=crop&q=80",
      checkIn: "10 Aug 2026",
      checkOut: "13 Aug 2026",
      nights: 3,
      guests: "2 Adults",
      amountPaid: 85500,
      currency: "₹",
      status: "cancelled",
      statusLabel: "Cancelled & Full Refund Processed",
      invoiceUrl: "#",
    }
  ]
};

