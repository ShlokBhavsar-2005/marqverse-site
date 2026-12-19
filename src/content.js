// ---------------------------------------------------------------
// Swap the dummy content here. Files live in /public/media.
// Keep the same file names and you only need to replace the files.
// ---------------------------------------------------------------

// Set to false once every dummy has been replaced (hides the preview label and sample note).
export const preview = true;

export const contact = {
  email: 'marqverse@gmail.com',
  instagram: 'https://www.instagram.com/marqverse_',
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

// 3 to 5 brands. image: at least 2000px wide. Use `video` instead of `image` for a moving one.
export const projects = [
  { name: 'Saffron House', work: 'Reels and posts for a café', image: 'media/projects/project-1.jpg', logo: 'media/brands/brand-1.svg' },
  { name: 'Ovela Skin', work: 'Brand identity and content', image: 'media/projects/project-2.jpg', logo: 'media/brands/brand-2.svg' },
  { name: 'Forge Gym', work: 'Meta Ads and reels', image: 'media/projects/project-3.jpg', logo: 'media/brands/brand-3.svg' },
  { name: 'Terrace Homes', work: 'Website and launch campaign', image: 'media/projects/project-4.jpg', logo: 'media/brands/brand-4.svg' },
];

// Vertical 9:16
export const reels = [1, 2, 3, 4].map((n, i) => ({
  video: `media/reels/reel-${n}.mp4`,
  poster: `media/reels/reel-${n}.jpg`,
  brand: projects[i].name,
}));

// Portrait 4:5
export const posts = [
  ['post-1.jpg', 'Saffron House'],
  ['post-2.jpg', 'Ovela Skin'],
  ['post-3.jpg', 'Forge Gym'],
  ['post-4.jpg', 'Terrace Homes'],
  ['post-5.jpg', 'Saffron House'],
].map(([f, brand]) => ({ image: `media/posts/${f}`, brand }));

// A tall full-page screenshot that scrolls, or set `video` to a screen recording.
export const site = {
  desktop: 'media/site/site-desktop.jpg',
  mobile: 'media/site/site-mobile.jpg',
  video: null,
  alt: 'Terrace Homes website',
};

// proof: path to a screenshot, or null when there is none.
export const results = [
  { value: 1.4, decimals: 1, suffix: 'M', label: 'accounts reached in one month', brand: 'Saffron House', proof: 'media/proof/proof-1.jpg' },
  { value: 3.2, decimals: 1, suffix: 'x', label: 'return on ad spend', brand: 'Forge Gym', proof: 'media/proof/proof-2.jpg' },
  { value: 68, decimals: 0, suffix: '%', label: 'more enquiries after the new website', brand: 'Terrace Homes', proof: null },
];
