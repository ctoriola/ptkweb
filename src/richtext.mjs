// Rich text is stored as a document tree, never as HTML. This prints the node and mark types it knows
// and ignores everything else, so there is no HTML to sanitise.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Web, email, phone and links inside the site. Anything else (javascript:, data:…) is refused.
export const safeHref = (href) => typeof href === 'string' && /^(https:\/\/[^\s"<>]+|http:\/\/[^\s"<>]+|mailto:[^\s"<>]+|tel:\+?[\d\s()-]+|[a-z0-9][\w./-]*(\?[\w=&-]*)?(#[\w-]*)?|#[\w-]+)$/i.test(href) && !/^[a-z]+script:|^data:/i.test(href);

export const NODES = ['doc', 'paragraph', 'heading', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'horizontalRule', 'hardBreak', 'photo', 'text'];
export const MARKS = ['bold', 'italic', 'link'];

export function richText(doc, { fill = (x) => x, media = {} } = {}) {
  const kids = (n) => (n.content ?? []).map(node).join('');
  const node = (n) => {
    switch (n.type) {
      case 'doc': return (n.content ?? []).map(node).filter(Boolean).join('\n          ');
      case 'paragraph': return n.content?.length ? `<p>${kids(n)}</p>` : '';
      case 'heading': { const l = n.attrs?.level === 3 ? 3 : 2; return `<h${l}>${kids(n)}</h${l}>`; }
      case 'bulletList': return `<ul>${kids(n)}</ul>`;
      case 'orderedList': return `<ol>${kids(n)}</ol>`;
      case 'listItem': return `<li>${n.content?.length === 1 && n.content[0].type === 'paragraph' ? kids(n.content[0]) : kids(n)}</li>`;
      case 'blockquote': return `<blockquote>${kids(n)}</blockquote>`;
      case 'horizontalRule': return '<hr>';
      case 'hardBreak': return '<br>';
      case 'photo': {
        const m = media[n.attrs?.name]; if (!m) return '';
        const src = (w) => mediaSrc(m, w), [w, h] = m.sizes.at(-1);
        return `<figure><img src="${src(m.sizes[Math.min(1, m.sizes.length - 1)][0])}" srcset="${m.sizes.map(([x]) => `${src(x)} ${x}w`).join(', ')}" sizes="(min-width: 900px) 720px, 92vw" width="${w}" height="${h}" alt="${esc(n.attrs.alt ?? '')}" loading="lazy" decoding="async">${n.attrs.caption ? `<figcaption>${esc(n.attrs.caption)}</figcaption>` : ''}</figure>`;
      }
      case 'text': return (n.marks ?? []).reduceRight((html, m) => {
        if (m.type === 'bold') return `<strong>${html}</strong>`;
        if (m.type === 'italic') return `<em>${html}</em>`;
        if (m.type === 'link') { const href = fill(m.attrs?.href ?? ''); return safeHref(href) ? `<a href="${esc(href)}"${/^https?:/i.test(href) ? ' rel="noopener"' : ''}>${html}</a>` : html; }
        return html;
      }, esc(fill(n.text ?? '')));
      default: return '';
    }
  };
  return node(doc);
}

// Drafts that are not on the site yet carry their own preview addresses (media.preview).
export const mediaSrc = (m, w, ext = 'webp') => m.preview?.[`${w}.${ext}`] ?? `assets/img/${m.name.includes('/') ? '' : 'photo/'}${m.name}-${w}.${ext}`;
