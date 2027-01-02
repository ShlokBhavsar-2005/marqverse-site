import { contact, services, sites, results, reviews } from './src/content.js';

// Google and link checkers read the page before any script runs, so the main text is written into the HTML when the site is built.
// src/main.js swaps it for the animated version. Everything still comes from src/content.js.
const url = 'https://marqverse.com/';
const from = (name, price, monthly) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name }, priceSpecification: { '@type': monthly ? 'UnitPriceSpecification' : 'PriceSpecification', priceCurrency: 'INR', minPrice: price, ...(monthly && { unitText: 'month' }) } });
const parts = {
  services: () => services.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join(''),
  sites: () => sites.map(s => `<article><h3>${s.name}</h3><p>${s.text}</p><a href="${s.link}">Visit ${s.name}</a></article>`).join(''),
  results: () => results.map(r => `<li><p>${r.label}</p><p>${r.before}${r.number.toLocaleString('en-IN')}${r.after}</p></li>`).join(''),
  reviews: () => reviews.map(r => `<figure><blockquote>${r.text}</blockquote><figcaption>${r.name}, ${r.note}</figcaption></figure>`).join(''),
  phone: () => `<a class="btn" data-phone href="tel:${contact.phone.replaceAll(' ', '')}">Call ${contact.phone}</a>`,
  instagram: () => `<a class="btn line" data-insta href="${contact.instagram}" target="_blank" rel="noopener">Instagram</a>`,
  mail: () => `<a class="btn line" data-mail href="mailto:${contact.email}">${contact.email}</a>`,
  business: html => {
    const description = html.match(/name="description" content="([^"]+)"/)[1];
    return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', '@id': `${url}#website`, name: 'Marqverse', url, inLanguage: 'en-IN', publisher: { '@id': `${url}#business` } },
      {
        '@type': 'ProfessionalService', '@id': `${url}#business`, name: 'Marqverse', url, description, logo: `${url}logo-512.png`, image: `${url}share.jpg`,
        telephone: contact.phone, email: contact.email, priceRange: 'From ₹8,000',
        address: { '@type': 'PostalAddress', addressLocality: 'Ahmedabad', addressRegion: 'Gujarat', addressCountry: 'IN' }, areaServed: { '@type': 'City', name: 'Ahmedabad' },
        founder: { '@type': 'Person', name: 'Manya Patel', jobTitle: 'Founder and Creative Head' }, sameAs: [contact.instagram],
        hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: [from('Website design', 8000), from('Social media management', 10000, true), ...services.filter(([s]) => !/^(Website|Social)/.test(s)).map(([name]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } }))] },
      },
    ] })}</script>`;
  },
};
const text = { name: 'text-in-html', transformIndexHtml: { order: 'pre', handler: html => html.replace(/<!--put (\w+)-->/g, (_, name) => parts[name](html)) } };
// The public page and the private dashboard (admin/)
export default { base: './', plugins: [text], build: { rollupOptions: { input: { home: 'index.html', ...(!process.env.GITHUB_ACTIONS && { admin: 'admin/index.html' }) } } } };
