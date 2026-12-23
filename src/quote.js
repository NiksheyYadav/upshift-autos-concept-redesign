import { $, $$ } from './env.js';

/* Writes the WhatsApp message in front of you. Nothing is sent or stored by this page. */
export function quote() {
  const form = $('#quote-form'), out = $('#msg'), link = $('#send'), base = 'https://wa.me/919800051117';
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);
  const write = () => {
    const car = form.car.value.trim(), work = $$('[name=work]:checked', form).map((i) => i.value);
    const msg = `Hi Upshift, I'd like a quote${work.length ? ` for ${list(work)}` : ''}${car ? ` on my ${car}` : ''}. I'll send a photo next.`;
    out.textContent = msg; link.href = `${base}?text=${encodeURIComponent(msg)}`;
  };
  form.addEventListener('input', write); form.addEventListener('submit', (e) => { e.preventDefault(); link.click(); }); write();
}
