// Curated discovery metadata. Supplier IDs, rates, ratings and property photos
// are deliberately empty until matched against a verified provider record.
const TAJ = "https://www.tajhotels.com/en-in/destination/hotels-in-india";
const ITC = "https://www.itchotels.com/in/en/destinations";
const MARRIOTT = "https://www.marriott.com/en-us/hotel-sitemap/india-hotel-sitemap";
const OBEROI = "https://www.oberoihotels.com/";
const LEELA = "https://www.theleela.com/";
const OTHER = "https://www.hotelassociationofindia.com/";
const PROPERTY_IMAGES = {
  "Udaipur|Taj Lake Palace": "https://cdn.sanity.io/images/ocl5w36p/ihcl_prod/3d010a1e5876782d43c0a1f4c79df391e977a0ee-3840x1860.jpg?auto=format&dpr=2&w=1200",
  "Jodhpur|RAAS Jodhpur": "https://www.raashotels.com/wp-content/uploads/2021/07/RAAS-Jodhpur.jpg",
  "Delhi|The Leela Palace New Delhi": "https://www.theleela.com/prod/content/assets/2025-05/Leela-Palace-New-Delhi.jpg?VersionId=ja4UultuIjvSZBtb97irUbrPBkQoLryG",
};
const PROPERTY_IMAGE_SOURCES = {
  "Udaipur|Taj Lake Palace": "https://www.tajhotels.com/en-in/destination/hotels-in-udaipur",
  "Jodhpur|RAAS Jodhpur": "https://www.raashotels.com/jodhpur/",
  "Delhi|The Leela Palace New Delhi": "https://www.theleela.com/contact-us",
};

const rows = [
  // Rajasthan heritage
  ["Jaipur", "Rambagh Palace", "Palace hotel", TAJ], ["Jaipur", "Jai Mahal Palace", "Palace hotel", TAJ],
  ["Jaipur", "ITC Rajputana", "Luxury hotel", ITC], ["Jaipur", "The Leela Palace Jaipur", "Luxury hotel", LEELA],
  ["Jaipur", "Alsisar Haveli", "Heritage hotel", "https://www.alsisarhaveli.com/"],
  ["Udaipur", "Taj Lake Palace", "Palace hotel", TAJ], ["Udaipur", "The Leela Palace Udaipur", "Palace hotel", LEELA],
  ["Udaipur", "The Oberoi Udaivilas", "Luxury resort", OBEROI], ["Udaipur", "Udaipur Marriott Hotel", "Hotel", MARRIOTT],
  ["Udaipur", "Mementos by ITC Hotels, Ekaaya", "Resort", ITC],
  ["Jodhpur", "Umaid Bhawan Palace", "Palace hotel", TAJ], ["Jodhpur", "RAAS Jodhpur", "Boutique hotel", "https://www.raashotels.com/"],
  ["Jodhpur", "Welcomhotel by ITC Hotels, Jodhpur", "Hotel", ITC], ["Jodhpur", "Ajit Bhawan Palace", "Heritage hotel", OTHER],
  ["Jodhpur", "Indana Palace Jodhpur", "Palace hotel", OTHER],
  // Coast and backwaters. Kerala is a state-wide destination; locality is retained where known.
  ["Goa", "Taj Fort Aguada Resort & Spa", "Beach resort", TAJ], ["Goa", "ITC Grand Goa Resort & Spa", "Beach resort", ITC],
  ["Goa", "The Westin Goa", "Resort", MARRIOTT], ["Goa", "JW Marriott Goa", "Resort", MARRIOTT],
  ["Goa", "The LaLiT Golf & Spa Resort Goa", "Resort", "https://www.thelalit.com/"],
  ["Kerala", "Taj Malabar Resort & Spa, Cochin", "Heritage resort", TAJ], ["Kerala", "Kumarakom Lake Resort", "Backwater resort", OTHER],
  ["Kerala", "Marari Beach Resort", "Beach resort", "https://www.cghearth.com/"], ["Kerala", "Brunton Boatyard", "Heritage hotel", "https://www.cghearth.com/"],
  ["Kerala", "Taj Green Cove Resort & Spa, Kovalam", "Beach resort", TAJ],
  // Mountains and lakes
  ["Manali", "Welcomhotel by ITC Hotels Hamsa, Manali", "Resort", ITC], ["Manali", "Storii by ITC Hotels, Urvashi's Retreat", "Retreat", ITC],
  ["Manali", "The Himalayan", "Boutique resort", OTHER], ["Manali", "Span Resort and Spa", "Resort", OTHER], ["Manali", "Manuallaya Resort", "Resort", OTHER],
  ["Shimla", "The Oberoi Cecil", "Heritage hotel", OBEROI], ["Shimla", "Clarkes Hotel", "Heritage hotel", "https://www.clarkesshimla.com/"],
  ["Shimla", "Welcomhotel by ITC Hotels, Shimla", "Hotel", ITC], ["Shimla", "Wildflower Hall, An Oberoi Resort", "Resort", OBEROI],
  ["Shimla", "Fortune Park Kufri, Shimla", "Hotel", ITC],
  ["Srinagar", "The Lalit Grand Palace Srinagar", "Palace hotel", "https://www.thelalit.com/"],
  ["Srinagar", "Vivanta Dal View, Srinagar", "Hotel", TAJ], ["Srinagar", "Fortune Resort Heevan, Srinagar", "Resort", ITC],
  ["Srinagar", "Hotel Metropolis Srinagar", "Hotel", OTHER], ["Srinagar", "The Vintage Srinagar at Dal Lake", "Boutique hotel", OTHER],
  ["Rishikesh", "Taj Rishikesh Resort & Spa", "Riverside resort", TAJ], ["Rishikesh", "Ananda in the Himalayas", "Wellness retreat", "https://www.anandaspa.com/"],
  ["Rishikesh", "Aloha on the Ganges", "Resort", OTHER], ["Rishikesh", "Ganga Kinare - A Riverside Boutique Resort", "Riverside hotel", OTHER],
  ["Rishikesh", "EllBee Ganga View", "Hotel", OTHER],
  ["Darjeeling", "Mayfair Darjeeling", "Heritage hotel", "https://www.mayfairhotels.com/"], ["Darjeeling", "Windamere Hotel", "Heritage hotel", "https://www.windamerehotel.com/"],
  ["Darjeeling", "The Elgin, Darjeeling", "Heritage hotel", "https://www.elginhotels.com/"], ["Darjeeling", "Glenburn Tea Estate", "Tea estate stay", "https://www.glenburnteaestate.com/"],
  ["Darjeeling", "Sinclairs Darjeeling", "Hotel", "https://www.sinclairshotels.com/"],
  ["Ooty", "Taj Savoy Hotel, Ooty", "Heritage hotel", TAJ], ["Ooty", "WelcomHeritage Fernhills Royal Palace", "Heritage hotel", ITC],
  ["Ooty", "Fortune Resort Sullivan Court", "Resort", ITC], ["Ooty", "Sterling Ooty Elk Hill", "Resort", "https://www.sterlingholidays.com/"],
  ["Ooty", "Accord Highland Hotel Ooty", "Resort", "https://www.accordhotels.in/"],
  // Cities and culture
  ["Delhi", "The Taj Mahal Hotel, New Delhi", "Luxury hotel", TAJ], ["Delhi", "The Oberoi, New Delhi", "Luxury hotel", OBEROI],
  ["Delhi", "ITC Maurya, New Delhi", "Luxury hotel", ITC], ["Delhi", "The Leela Palace New Delhi", "Luxury hotel", LEELA],
  ["Delhi", "The Imperial New Delhi", "Heritage hotel", "https://www.theimperialindia.com/"],
  ["Mumbai", "The Taj Mahal Palace, Mumbai", "Heritage hotel", TAJ], ["Mumbai", "The Oberoi Mumbai", "Luxury hotel", OBEROI],
  ["Mumbai", "ITC Maratha, Mumbai", "Luxury hotel", ITC], ["Mumbai", "The St. Regis Mumbai", "Luxury hotel", MARRIOTT],
  ["Mumbai", "JW Marriott Mumbai Juhu", "Hotel", MARRIOTT],
  ["Bengaluru", "The Oberoi Bengaluru", "Luxury hotel", OBEROI], ["Bengaluru", "ITC Gardenia, Bengaluru", "Luxury hotel", ITC],
  ["Bengaluru", "ITC Windsor, Bengaluru", "Heritage hotel", ITC], ["Bengaluru", "The Leela Palace Bengaluru", "Luxury hotel", LEELA],
  ["Bengaluru", "JW Marriott Hotel Bengaluru", "Hotel", MARRIOTT],
  ["Hyderabad", "Taj Falaknuma Palace", "Palace hotel", TAJ], ["Hyderabad", "ITC Kohenur, Hyderabad", "Luxury hotel", ITC],
  ["Hyderabad", "ITC Kakatiya, Hyderabad", "Luxury hotel", ITC], ["Hyderabad", "The Leela Hyderabad", "Luxury hotel", LEELA],
  ["Hyderabad", "Hyderabad Marriott Hotel & Convention Centre", "Hotel", MARRIOTT],
  ["Chennai", "Taj Coromandel, Chennai", "Luxury hotel", TAJ], ["Chennai", "ITC Grand Chola, Chennai", "Luxury hotel", ITC],
  ["Chennai", "The Leela Palace Chennai", "Luxury hotel", LEELA], ["Chennai", "The Park Chennai", "Boutique hotel", "https://www.theparkhotels.com/"],
  ["Chennai", "Hyatt Regency Chennai", "Hotel", "https://www.hyatt.com/"],
  ["Agra", "The Oberoi Amarvilas", "Luxury hotel", OBEROI], ["Agra", "ITC Mughal, Agra", "Resort", ITC],
  ["Agra", "Taj Hotel & Convention Centre, Agra", "Hotel", TAJ], ["Agra", "Trident, Agra", "Hotel", "https://www.tridenthotels.com/"],
  ["Agra", "Courtyard by Marriott Agra", "Hotel", MARRIOTT],
  ["Varanasi", "Taj Ganges, Varanasi", "Hotel", TAJ], ["Varanasi", "BrijRama Palace, Varanasi", "Heritage hotel", "https://www.brijrama.com/"],
  ["Varanasi", "Taj Nadesar Palace", "Palace hotel", TAJ], ["Varanasi", "Ramada Plaza by Wyndham JHV Varanasi", "Hotel", "https://www.wyndhamhotels.com/"],
  ["Varanasi", "Hotel Madin, Varanasi", "Hotel", "https://www.hotelmadin.com/"],
  ["Amritsar", "Taj Swarna, Amritsar", "Luxury hotel", TAJ], ["Amritsar", "Welcomhotel by ITC Hotels, Raja Sansi, Amritsar", "Hotel", ITC],
  ["Amritsar", "Hyatt Regency Amritsar", "Hotel", "https://www.hyatt.com/"], ["Amritsar", "Ramada by Wyndham Amritsar", "Hotel", "https://www.wyndhamhotels.com/"],
  ["Amritsar", "Fortune Inn Heritage Walk, Amritsar", "Hotel", ITC],
  ["Lucknow", "Taj Mahal Lucknow", "Luxury hotel", TAJ], ["Lucknow", "Renaissance Lucknow Hotel", "Hotel", MARRIOTT],
  ["Lucknow", "Hyatt Regency Lucknow", "Hotel", "https://www.hyatt.com/"], ["Lucknow", "Fortune Park BBD, Lucknow", "Hotel", ITC],
  ["Lucknow", "Lebua Lucknow", "Heritage hotel", "https://www.lebua.com/"],
];

const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const CURATED_HOTELS = rows.map(([destination, name, category, sourceUrl]) => ({
  id: slugify(`${destination}-${name}`),
  slug: slugify(`${destination}-${name}`),
  destination,
  name,
  category,
  address: null,
  description: null,
  imageUrl: PROPERTY_IMAGES[`${destination}|${name}`] || null,
  imageSourceUrl: PROPERTY_IMAGE_SOURCES[`${destination}|${name}`] || null,
  images: PROPERTY_IMAGES[`${destination}|${name}`] ? [PROPERTY_IMAGES[`${destination}|${name}`]] : [],
  amenities: [],
  stars: null,
  rating: null,
  price: null,
  supplierHotelId: null,
  source: { label: "Official property or operator source", url: sourceUrl },
}));

export const CURATED_DESTINATIONS = [...new Set(CURATED_HOTELS.map((hotel) => hotel.destination))];
export const getCuratedHotels = (destination) => CURATED_HOTELS.filter((hotel) => hotel.destination.toLowerCase() === String(destination || "").trim().toLowerCase());
export const getCuratedHotel = (slug) => CURATED_HOTELS.find((hotel) => hotel.slug === slug);
