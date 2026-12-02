import { useEffect } from 'react';
import type { Product } from '../types';

interface SeoHeadProps {
  title: string;
  description: string;
  product?: Product;
}

export function SeoHead({ title, description, product }: SeoHeadProps) {
  useEffect(() => {
    document.title = title;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', window.location.origin + window.location.pathname);

    const existingScript = document.getElementById('product-json-ld');
    if (existingScript) {
      existingScript.remove();
    }

    if (product) {
      const script = document.createElement('script');
      script.id = 'product-json-ld';
      script.type = 'application/ld+json';
      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: product.description,
        image: product.images.map((img) =>
          img.startsWith('http') ? img : `${window.location.origin}${img}`
        ),
        brand: {
          '@type': 'Brand',
          name: 'Ash & Treasures',
        },
        material: product.gemstone,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'PKR',
          price: String(product.price),
          availability:
            product.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          url: window.location.href,
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: String(product.rating),
          reviewCount: String(product.reviewCount),
        },
      });
      document.head.appendChild(script);
    }
  }, [title, description, product]);

  return null;
}
