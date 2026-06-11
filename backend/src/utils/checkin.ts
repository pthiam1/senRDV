export const generateCheckInCode = () => {
  const now = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `CHK-${now}-${random}`;
};

export const buildQrPayload = (checkInCode: string) => {
  return `SENRDV-CHECKIN:${checkInCode}`;
};
