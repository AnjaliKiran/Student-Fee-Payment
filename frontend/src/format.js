const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const asMinor = value => Math.round(value * 100);
export const money = value => rupees.format(value / 100);
const campusDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});
export const date = value => campusDate.format(new Date(value));
export const billRef = id => `INV-${String(id).padStart(4, '0')}`;
