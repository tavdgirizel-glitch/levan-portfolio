'use strict';

// მთავარ ეკრანზე მონაცვლეობით აკრეფილი ფრაზები
const PHRASES = [
  'DIY რობოტიკის მოყვარული',
  'სკოლის მოსწავლე, ბათუმი',
  'AI და 3D დიზაინი'
];

const $ = (selector) => document.querySelector(selector);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.documentElement.classList.add('js');
$('#year').textContent = new Date().getFullYear();

/* ---------- მობილური მენიუ ---------- */
const navToggle = $('.nav-toggle');
const navMenu = $('#nav-links');

function setMenu(open) {
  navMenu.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.textContent = open ? 'დახურვა' : 'მენიუ';
}

navToggle.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));
navMenu.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navMenu.classList.contains('open')) {
    setMenu(false);
    navToggle.focus();
  }
});

/* ---------- აქტიური სექცია მენიუში ---------- */
const navLinks = [...navMenu.querySelectorAll('a')];
const sections = [...document.querySelectorAll('section[id]')];

function markActive() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  let active = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= 140) active = section;
  }
  if (atBottom) active = sections[sections.length - 1];

  for (const link of navLinks) {
    if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', markActive, { passive: true });
window.addEventListener('resize', markActive);
markActive();

/* ---------- კომპიუტერის / ტელეფონის ფორმატი ---------- */
// ჩარჩოში იგივე გვერდი იხსნება ?view=phone მისამართით და ვიწრო ეკრანის სტილებს თვითონ იღებს
if (new URLSearchParams(location.search).get('view') === 'phone') {
  document.documentElement.classList.add('embedded');
  // Esc ჩარჩოს შიგნიდანაც აბრუნებს კომპიუტერის ფორმატს
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && window.parent !== window) window.parent.postMessage('close-phone-view', '*');
  });
} else {
  const phoneView = $('#phone-view');
  const phone = $('#phone');
  const toPhone = $('#to-phone');
  toPhone.hidden = false;

  toPhone.addEventListener('click', () => {
    const current = navLinks.find((link) => link.hasAttribute('aria-current'));
    const frame = document.createElement('iframe');
    frame.title = 'საიტი ტელეფონის ფორმატში';
    frame.src = location.pathname + '?view=phone' + (current ? current.hash : '');
    phone.replaceChildren(frame);
    document.documentElement.classList.add('no-scroll');
    phoneView.showModal();
  });

  $('#to-desktop').addEventListener('click', () => phoneView.close());
  phoneView.addEventListener('close', () => {
    phone.replaceChildren();
    document.documentElement.classList.remove('no-scroll');
  });
  window.addEventListener('message', (e) => {
    const frame = phone.querySelector('iframe');
    if (frame && e.source === frame.contentWindow && e.data === 'close-phone-view') phoneView.close();
  });
}

/* ---------- ბეჭდვის ეფექტი ---------- */
if (!reduceMotion) {
  const role = $('#role');
  let phrase = 0;
  let length = PHRASES[0].length;
  let deleting = true;

  const tick = () => {
    length += deleting ? -1 : 1;
    role.textContent = PHRASES[phrase].slice(0, length);

    let delay = deleting ? 35 : 70;
    if (deleting && length === 0) {
      deleting = false;
      phrase = (phrase + 1) % PHRASES.length;
    } else if (!deleting && length === PHRASES[phrase].length) {
      deleting = true;
      delay = 2000;
    }
    setTimeout(tick, delay);
  };

  role.textContent = PHRASES[0];
  setTimeout(tick, 2000);
}

/* ---------- Matrix ფონი ---------- */
if (!reduceMotion) {
  const canvas = $('#matrix');
  const ctx = canvas.getContext('2d');
  const chars = '01<>/{}[]()=+-*ABCDEFGHJKLMNPQRSTUVWXYZ';
  const cell = 16;
  let drops = [];

  const resize = () => {
    // მობილურზე მისამართის ზოლის დამალვა მხოლოდ სიმაღლეს ცვლის: წვიმა თავიდან არ იწყება
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const columns = Math.ceil(canvas.width / cell);
    drops = Array.from({ length: columns }, (_, i) => drops[i] ?? Math.random() * -50);
  };

  const draw = () => {
    if (document.hidden) return;
    ctx.fillStyle = 'rgba(10, 14, 10, 0.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ff41';
    ctx.font = '14px "JetBrains Mono", monospace';
    drops.forEach((y, i) => {
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * cell, y * cell);
      drops[i] = y * cell > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
    });
  };

  resize();
  window.addEventListener('resize', resize);
  setInterval(draw, 70);
}

/* ---------- კოპირების ღილაკები ---------- */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // სათადარიგო გზა, თუ ბრაუზერი Clipboard API-ს ბლოკავს
    const focused = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    focused?.focus({ preventScroll: true });
    return ok;
  }
}

document.querySelectorAll('.copy').forEach((button) => {
  let timer;
  button.addEventListener('click', async () => {
    const ok = await copyText(button.dataset.copy);
    const message = ok ? 'დაკოპირდა' : 'ვერ დაკოპირდა';
    button.textContent = ok ? 'მზადაა' : 'შეცდომა';
    $('#status').textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = 'კოპირება';
      $('#status').textContent = '';
    }, 2000);
  });
});

/* ---------- ინტერაქტიული ტერმინალი ---------- */
const shellOut = $('#shell-out');
const shellIn = $('#shell-in');

function goTo(id) {
  document.getElementById(id).scrollIntoView();
}

const COMMANDS = {
  help: () => 'ბრძანებები: whoami, about, projects, skills, contact, clear',
  whoami: () => 'ლევან თავდგირიძე, სკოლის მოსწავლე ბათუმიდან',
  about: () => { goTo('about'); return 'იხსნება about.md'; },
  projects: () => {
    goTo('projects');
    return [...document.querySelectorAll('.proj h3')].map((h) => h.textContent).join('\n');
  },
  skills: () => { goTo('skills'); return 'იხსნება skills.json'; },
  contact: () => [...document.querySelectorAll('.contact-item a')].map((a) => a.textContent).join('\n'),
  clear: () => { shellOut.replaceChildren(); return null; }
};

function print(text, className) {
  const line = document.createElement('div');
  line.textContent = text; // textContent: აკრეფილი ტექსტი HTML-ად არ შესრულდება
  if (className) line.className = className;
  shellOut.append(line);
  shellOut.scrollTop = shellOut.scrollHeight;
}

const typedLines = [];
let historyPos = 0;

$('#shell-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const typed = shellIn.value.trim();
  shellIn.value = '';
  if (!typed) return;
  typedLines.push(typed);
  historyPos = typedLines.length;

  print('$ ' + typed, 'cmd');
  const name = typed.toLowerCase();
  const answer = Object.hasOwn(COMMANDS, name)
    ? COMMANDS[name]()
    : `ბრძანება ვერ მოიძებნა: ${typed}. სცადე help`;
  if (answer !== null) print(answer);
});

// ისრებით წინა ბრძანებებზე გადასვლა
shellIn.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  historyPos += e.key === 'ArrowUp' ? -1 : 1;
  historyPos = Math.max(0, Math.min(typedLines.length, historyPos));
  shellIn.value = typedLines[historyPos] ?? '';
});

$('#shell').hidden = false;
print('აკრიფე help და დააჭირე Enter');
