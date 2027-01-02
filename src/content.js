// ---------------------------------------------------------------
// All the text, prices, reviews and media lists. Files live in /public/media.
// ---------------------------------------------------------------

export const contact = {
  email: 'marqverse@gmail.com',
  phone: '+91 94297 39106',
  instagram: 'https://www.instagram.com/marqverse_/',
};

export const showreel = { video: 'media/showreel/marqverse.mp4', poster: 'media/showreel/marqverse.jpg' };

export const services = [
  ['Social media management', 'Plan, create, engage'],
  ['Content creation', 'Posts, reels, stories'],
  ['Paid advertising', 'Meta Ads, Google Ads'],
  ['Branding and visual identity', 'Logo, design, templates'],
  ['Designing and printing', 'Cards, brochures, banners'],
  ['Website design', 'Design, build, launch'],
  ['Influencer marketing', 'Collabs, outreach, campaigns'],
  ['Content writing', 'Blogs, captions, copy'],
  ['Growth strategy', 'Organic, paid, analytics'],
  ['Business consultation', 'Ideas, planning, scaling'],
];

// Logos sit on white tiles in both themes. dark: the logo has its own black background
export const clients = [
  { name: 'Angel Travels', logo: 'angel-travels' },
  { name: 'Delta Trips', logo: 'delta-trips' },
  { name: 'Adinath Travels', logo: 'adinath-travels' },
  { name: 'Bal Gopal Collection', logo: 'bal-gopal' },
  { name: 'Ujwal Glass', logo: 'ujwal-glass' },
  { name: 'MeraCraft', logo: 'meracraft' },
  { name: 'Krisha Hospital', logo: 'krisha-hospital' },
  { name: 'Fitfinity', logo: 'fitfinity', dark: true },
];

// Vertical 9:16. file.mp4 is the full reel with sound, file-loop.mp4 a short silent preview, file.jpg the still
export const reels = [
  ['angel-travels', 'Angel Travels'],
  ['bal-gopal', 'Bal Gopal Collection'],
  ['jaipuri-house', 'Jaipuri House'],
  ['choco-berry-bowls', 'Choco Berry Bowls'],
];

// file, brand, width divided by height, what it shows (for Google Images and screen readers)
export const posts = [
  ['angel-rajasthan', 'Angel Travels', 2 / 3, 'Rajasthan tour package'],
  ['delta-kedarnath', 'Delta Trips', 0.8, 'Kedarnath tour package'],
  ['meracraft-mandala', 'MeraCraft', 0.75, 'handmade lotus mandala wall art'],
  ['adinath-mercedes', 'Adinath Travels', 1, 'Mercedes-Benz E-Class car hire'],
  ['bal-gopal-about', 'Bal Gopal Collection', 0.75, 'about the store'],
  ['ujwal-mandir', 'Ujwal Glass', 0.75, 'premium glass mandir'],
  ['marqverse-plus-four', 'Marqverse', 0.8, 'four things every brand needs'],
];

export const sites = [
  { file: 'delta-trips-flow', name: 'Delta Trips', text: 'A travel site with a map of India to explore, and trips that play out day by day.', link: 'https://delta-trips.cbhavsar36.workers.dev/' },
  { file: 'shreeji-studio-phone', name: 'Shreeji Studio', text: 'A photographer’s portfolio, shown here on a phone.', link: 'https://chiragbhavsar.photography/', phone: true },
];

// Word for word as the clients gave them
export const reviews = [
  { name: 'Angel Travels', logo: 'angel-travels', note: 'Working together for 8+ months', text: 'We have been working with MARQVERSE for the past 8 months, and the experience has been excellent. Their consistent efforts, creative content, and marketing strategies have helped strengthen our brand’s online presence. Impressed with their work, we have now partnered with MARQVERSE for our second brand, DELTA TRIPS, as well.' },
  { name: 'Bal Gopal Collection', logo: 'bal-gopal', note: 'Working together for 3+ months', text: 'Our journey with MARQVERSE over the last 3 months has been incredible. We have witnessed remarkable growth in both sales and social media presence. Today, approximately 50–60% of our customers discover us through Instagram Reels. Their content strategies have helped us reach a much wider audience, generate customer interest, and grow our business. Their packages are also among the most affordable in Ahmedabad.' },
  { name: 'Adinath Travels', logo: 'adinath-travels', note: 'A strong start from day one', text: 'MARQVERSE has an amazing team and a highly supportive founder. What impressed us the most was the outcome from the very first reel itself. Their understanding of content, creativity, and marketing made a noticeable difference right from the beginning. Looking forward to achieving more milestones together.' },
  { name: 'Fitfinity', logo: 'fitfinity', dark: true, note: 'YouTube thumbnails and video editing', text: 'MARQVERSE manages our YouTube thumbnails and video editing, and the quality of their work is truly unmatchable. Their attention to detail, creative approach, and consistency bring a professional touch to our content. We are extremely satisfied with the overall quality and service.' },
];

// Real overall figures for all clients together, given by the agency on 25 December 2026
// The number counts up from zero; before and after are the text around it
export const results = [
  { before: '₹', number: 61, after: ' lakh+', label: 'Sales generated' },
  { before: '₹', number: 86000, after: '', label: 'Total marketing budget' },
  { before: '', number: 6, after: ' months', label: 'Time taken, till now' },
];

// The photos and reels above as the dashboard keeps them. Once the dashboard has been opened, its own list is used
// on marqverse.com and this is only the fallback, so change photos and reels there, not here.
export const builtInMedia = () => [
  { kind: 'showreel', name: 'Brand video', src: showreel.video, poster: showreel.poster },
  ...reels.map(([f, name]) => ({ kind: 'reel', name, src: `media/reels/${f}.mp4`, preview: `media/reels/${f}-loop.mp4?v=2`, poster: `media/reels/${f}.jpg?v=2` })),
  ...posts.map(([f, name, ratio, about]) => ({ kind: 'post', name, about, ratio: +ratio.toFixed(4), src: `media/posts/${f}.webp` })),
  ...clients.map(c => ({ kind: 'logo', name: c.name, src: `media/clients/${c.logo}.webp`, dark: c.dark ? 1 : 0 })),
].map((m, i) => ({ id: `site-${i}`, pos: i, ...m }));
