// ---------------------------------------------------------------
// Swap the dummy content here. Files live in /public/media.
// Keep the same file names and you only need to replace the files.
// ---------------------------------------------------------------

// Set to false once every dummy has been replaced (hides the sample note).
export const preview = true;

export const contact = {
  email: 'marqverse@gmail.com',
  phone: '+91 94297 39106',
  instagram: 'https://www.instagram.com/marqverse_/',
};

export const showreel = { video: 'media/showreel/showreel.mp4', poster: 'media/showreel/showreel.jpg' };

export const services = [
  ['Social media management', 'Plan, create, engage'],
  ['Content creation', 'Posts, reels, stories'],
  ['Paid advertising', 'Meta Ads, Google Ads'],
  ['Branding and visual identity', 'Logo, design, templates'],
  ['Website design', 'Design, build, launch'],
  ['Influencer marketing', 'Collabs, outreach, campaigns'],
  ['Content writing', 'Blogs, captions, copy'],
  ['Growth strategy', 'Organic, paid, analytics'],
  ['Business consultation', 'Ideas, planning, scaling'],
];

// Client logos: SVG, or PNG with a transparent background (needed for dark mode, which shows them in white)
export const clients = [
  { name: 'Saffron House', logo: 'media/brands/brand-1.svg' },
  { name: 'Ovela Skin', logo: 'media/brands/brand-2.svg' },
  { name: 'Forge Gym', logo: 'media/brands/brand-3.svg' },
  { name: 'Terrace Homes', logo: 'media/brands/brand-4.svg' },
];

// Vertical 9:16
export const reels = [1, 2, 3, 4].map((n, i) => ({
  video: `media/reels/reel-${n}.mp4`,
  poster: `media/reels/reel-${n}.jpg`,
  brand: clients[i].name,
}));

// Portrait 4:5
export const posts = [
  ['post-1.jpg', 'Saffron House'],
  ['post-2.jpg', 'Ovela Skin'],
  ['post-3.jpg', 'Forge Gym'],
  ['post-4.jpg', 'Terrace Homes'],
  ['post-5.jpg', 'Saffron House'],
].map(([f, brand]) => ({ image: `media/posts/${f}`, brand }));

// Tall full-page screenshots; they scroll inside the laptop and phone shapes.
export const site = {
  desktop: 'media/site/site-desktop.jpg',
  mobile: 'media/site/site-mobile.jpg',
  name: 'Terrace Homes',
};

// Real overall figures for all clients together, given by the agency on 25 December 2026
// The number counts up from zero; before and after are the text around it
export const results = [
  { before: '₹', number: 61, after: ' lakh+', label: 'Sales generated' },
  { before: '₹', number: 86000, after: '', label: 'Total marketing budget' },
  { before: '', number: 6, after: ' months', label: 'Time taken, till now' },
];
