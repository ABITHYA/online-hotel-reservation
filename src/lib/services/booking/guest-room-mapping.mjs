export function validateGuestRoomMapping(guests, rooms) {
  const invalid = () => {
    const error = new Error("Provide exactly one primary guest for each reserved room");
    error.code = "INVALID_GUESTS";
    return error;
  };

  if (!Array.isArray(rooms) || rooms.length < 1 || !Array.isArray(guests) || guests.length !== rooms.length) {
    throw invalid();
  }

  const roomNumbers = new Set();
  for (const room of rooms) {
    const occupancyNumber = Number(room?.occupancyNumber);
    const occupants = Number(room?.adults) + (Array.isArray(room?.childrenAges) ? room.childrenAges.length : 0);
    if (!Number.isInteger(occupancyNumber) || occupancyNumber < 1 || roomNumbers.has(occupancyNumber) || !Number.isInteger(occupants) || occupants < 1) {
      const error = new Error("The reservation guest details are incomplete");
      error.code = "INVALID_PREBOOK";
      throw error;
    }
    roomNumbers.add(occupancyNumber);
  }

  const seen = new Set();
  for (const guest of guests) {
    const occupancyNumber = Number(guest?.occupancyNumber);
    if (!Number.isInteger(occupancyNumber) || !roomNumbers.has(occupancyNumber) || seen.has(occupancyNumber)) {
      throw invalid();
    }
    seen.add(occupancyNumber);
  }

  if (seen.size !== roomNumbers.size) throw invalid();
}
