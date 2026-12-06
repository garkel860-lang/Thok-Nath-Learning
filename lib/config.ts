export const courseConfig = {
  courseName: process.env.COURSE_NAME || 'Thok Nath learning',
  fee: process.env.COURSE_FEE || '25 USD',
  paymentInstructions: process.env.PAYMENT_INSTRUCTIONS || 'Bank: Commercial Bank of Ethiopia (CBE)\nAccount number: 1000734401394\nTelebirr: +251994822308',
  zoomUrl: process.env.ZOOM_MEETING_URL || 'https://zoom.us/j/86204509788',
  zoomMeetingId: process.env.ZOOM_MEETING_ID || '862 0450 9788',
  zoomPasscode: process.env.ZOOM_PASSCODE || '0tnL6w',
  whatsappNumber: (process.env.WHATSAPP_NUMBER || '25194822308').replace(/\D/g, ''),
};
