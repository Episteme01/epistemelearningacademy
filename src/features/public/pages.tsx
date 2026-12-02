import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addDoc, collection, serverTimestamp, where } from 'firebase/firestore';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, BookOpen, CheckCircle2, Search as SearchIcon, GraduationCap, Monitor, ClipboardCheck, Video, Layers, ShieldCheck, BookMarked, Lightbulb, HeartHandshake, Globe, Mic2, Laptop, BriefcaseBusiness, Languages, PenLine, Compass, Sparkles, Target, Users, Rocket, Check } from 'lucide-react';
import { BRAND, IMAGES, asset, whatsappLink } from '@/config/brand';
import { db } from '@/config/firebase';
import { C } from '@/config/collections';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/form';
import { Card } from '@/components/ui/card';
import { EmptyState, Spinner } from '@/components/ui/data';
import { useSettings } from '@/hooks/useSettings';
import { useCollection } from '@/hooks/useFirestore';
import { useSeo } from '@/hooks/useSeo';
import { ShareButton } from '@/features/Islamic/share';
import { subscribeDoc, getById } from '@/services/db';
import { sanitizeHtml, stripHtml } from '@/lib/sanitize';
import { SpotlightSection } from '@/features/spotlight/Spotlight';
import { SelarCta } from './SelarCta';
import { errorMessage, fmtDate, toDate } from '@/lib/utils';
import { CLASS_LEVELS, DEFAULT_FAQ, DEFAULT_PAGES, DEFAULT_PROGRAMMES, PROGRAMME_CHOICES } from './content';
import { useSite } from './PublicLayout';
import type { Course } from '@/types/models';

interface CmsPage { title: string; summary?: string; body: string; heroImage?: string; seoTitle?: string; seoDescription?: string; ogImage?: string; status: string }
interface Programme { title: string; summary: string; image?: string; link?: string; status: string; order?: number }
interface Post { title: string; slug: string; excerpt: string; body: string; image?: string; category?: string; tags?: string[]; status: string; publishedAt?: unknown; seoDescription?: string; ogImage?: string }
interface Announcement { title: string; body: string; status: string; audience: string; publishedAt?: unknown }
interface HomeCfg { heroTitle: string; heroSubtitle: string; heroImage: string; ctaLabel: string; ctaLink: string; secondaryLabel: string; secondaryLink: string; introTitle: string; introText: string }
const HOME_DEFAULTS: HomeCfg = {
  heroTitle: 'Education That Builds Knowledge, Shapes Character and Inspires Purpose.',
  heroSubtitle: 'Discover a learning environment where academic excellence, practical skills and sound moral values work together to prepare learners for meaningful contributions to society.',
  heroImage: IMAGES.redesign.digital, ctaLabel: 'Begin admission', ctaLink: '/admissions', secondaryLabel: 'Explore our programmes', secondaryLink: '/programmes',
  introTitle: 'Welcome to Episteme',
  introText: 'Episteme Learning Academy is an educational community committed to nurturing the mind, developing practical abilities and strengthening character. We bring academic learning, digital skills and values-based development together in a supportive learning environment.',
};

/** Old default posters; a CMS record still pointing at one of these gets the new visual, any other CMS image is kept. */
const OLD_PROGRAMME_IMAGES = new Set<string>([IMAGES.classroom, IMAGES.islamicStudy, IMAGES.graphics, IMAGES.digitalHub, IMAGES.ielts, IMAGES.mentorship, IMAGES.consultation, IMAGES.curriculum]);

export function Rich({ html }: { html: string }) {
  const clean = useMemo(() => sanitizeHtml(html), [html]);
  return <div className="prose-ela" dangerouslySetInnerHTML={{ __html: clean }} />;
}

function Section({ children, tone = 'white', className = '' }: { children: React.ReactNode; tone?: 'white' | 'cream' | 'forest'; className?: string }) {
  const bg = { white: 'bg-[#f3f7f5]', cream: 'bg-[#eaf1ef]', forest: 'bg-forest-700 text-white' }[tone];
  return <section className={`${bg} ${className}`}><div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-20">{children}</div></section>;
}
const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-gold-500">{children}</p>;

/* ------------------------------------------------------------------- HOME */
export function HomePage() {
  const home = useSettings<HomeCfg>('home', HOME_DEFAULTS);
  const site = useSite();
  useSeo(undefined, home.heroSubtitle, home.heroImage);
  const progs = useCollection<Programme>(C.programmes, () => [where('status', '==', 'published')], 'pub');
  const news = useCollection<Announcement>(C.announcements, () => [where('status', '==', 'published'), where('audience', '==', 'public')], 'pub-public');
  const posts = useCollection<Post>(C.posts, () => [where('status', '==', 'published')], 'pub');
  const courses = useCollection<Course>(C.courses, () => [where('visibility', '==', 'public'), where('status', '==', 'published')], 'public');
  const programmes = progs.data.length
    ? [...progs.data].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).map((p) => {
        const normalTitle = p.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const visualMatch = DEFAULT_PROGRAMMES.find((d) => d.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === normalTitle);
        return { slug: p.id, title: p.title, summary: p.summary, image: p.image && !OLD_PROGRAMME_IMAGES.has(p.image) ? p.image : visualMatch?.image || p.image || '', link: p.link ?? `/programmes#${p.id}` };
      })
    : DEFAULT_PROGRAMMES;
  const latest = [...posts.data].sort((a, b) => (toDate(b.publishedAt)?.getTime() ?? 0) - (toDate(a.publishedAt)?.getTime() ?? 0)).slice(0, 3);
  const announcements = [...news.data].sort((a, b) => (toDate(b.publishedAt)?.getTime() ?? 0) - (toDate(a.publishedAt)?.getTime() ?? 0)).slice(0, 3);
  const pillars = [
    { title: 'Knowledge', text: 'Strong academic foundations, curiosity and sound understanding.', icon: BookMarked },
    { title: 'Skills', text: 'Practical, digital and communication skills for life and work.', icon: Lightbulb },
    { title: 'Character', text: 'Integrity, discipline, respect, responsibility and good conduct.', icon: ShieldCheck },
    { title: 'Contribution', text: 'Using knowledge and skills to benefit families and society.', icon: HeartHandshake },
  ];
  const platforms = [
    { title: 'CMS', full: 'Content Management System', text: 'Manage public content and school information.', icon: Layers },
    { title: 'EMS', full: 'Education Management System', text: 'Support school administration and operations.', icon: ClipboardCheck },
    { title: 'LMS', full: 'Learning Management System', text: 'Access lessons, courses, assignments and resources.', icon: BookOpen },
    { title: 'CBT', full: 'Computer-Based Testing', text: 'Deliver digital assessments and examinations.', icon: Monitor },
    { title: 'ELA Live Classroom', full: 'Interactive online learning', text: 'Bring teachers and learners together in live lessons.', icon: Video },
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-forest-800 text-white">
        <div className="absolute inset-0 -z-10 opacity-25" style={{ backgroundImage: `url(${IMAGES.redesign.islamic})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="absolute inset-0 -z-10 bg-forest-900/85" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[1.05fr_.95fr]">
          <div className="max-w-2xl">
            <Eyebrow>{site.tagline || 'Where Learning Meets Morality'}</Eyebrow>
            <h1 className="max-w-2xl text-4xl font-semibold !leading-[1.12] !text-white md:text-5xl lg:text-[3.55rem]">{home.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-forest-100 md:text-lg">{home.heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={home.ctaLink || '/admissions'}><Button variant="gold" size="lg">{home.ctaLabel || 'Begin admission'} <ArrowRight className="h-4 w-4" /></Button></Link>
              <Link to={home.secondaryLink || '/programmes'}><Button size="lg" className="border border-white/40 bg-transparent text-white hover:bg-white/10">{home.secondaryLabel || 'Explore our programmes'}</Button></Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-forest-100">
              {BRAND.philosophy.map((p) => <span key={p} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold-400" />{p}</span>)}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            <img src={home.heroImage || IMAGES.redesign.digital} alt="Digital learning tools and study resources" className="aspect-[5/4] w-full rounded-2xl border border-white/15 object-cover shadow-pop" fetchPriority="high" />
            <div className="absolute -bottom-4 left-4 right-4 rounded-xl border border-white/20 bg-white/95 p-4 text-forest-800 shadow-pop sm:left-8 sm:right-8">
              <p className="font-heading text-sm font-semibold">Rooted in values. Driven by excellence.</p>
              <p className="mt-1 text-xs text-muted">Learning for knowledge, skills, character and contribution.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CMS-managed social/Spotlight posts (restored from original homepage) */}
      <SpotlightSection />

      {/* TRUST STRIP */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 text-sm md:grid-cols-4 md:px-6">
          {[
            { icon: GraduationCap, title: 'Early Years to Adult', sub: 'Learning across age groups' },
            { icon: Globe, title: 'Flexible Learning', sub: 'Online, physical and hybrid' },
            { icon: ShieldCheck, title: 'Values-led', sub: 'Respect, integrity and good character' },
            { icon: Monitor, title: 'Digital Education', sub: 'Purpose-built learning technology' },
          ].map(({ icon: Icon, title, sub }) => <div key={title} className="flex items-center gap-3"><span className="rounded-lg bg-forest-50 p-2.5 text-forest-700"><Icon className="h-5 w-5" /></span><span><strong className="block text-forest-800">{title}</strong><span className="text-xs text-muted">{sub}</span></span></div>)}
        </div>
      </section>

      {/* ABOUT + PILLARS */}
      <Section>
        <div className="grid gap-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <div>
            <Eyebrow>{home.introTitle}</Eyebrow>
            <h2 className="text-3xl font-semibold md:text-4xl">Education that goes beyond the classroom.</h2>
            <p className="mt-5 leading-7 text-muted">{home.introText}</p>
            <p className="mt-3 leading-7 text-muted">Our Islamic identity informs our institutional values and conduct, while our educational opportunities welcome learners and families from different backgrounds.</p>
            <Link to="/about" className="mt-6 inline-flex items-center gap-2 font-semibold text-forest-700 underline decoration-gold-400 underline-offset-4">Discover ELA <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {pillars.map(({ title, text, icon: Icon }) => <div key={title} className="rounded-xl border border-line bg-cream p-5"><span className="inline-flex rounded-lg bg-forest-700 p-2.5 text-gold-300"><Icon className="h-5 w-5" /></span><h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p></div>)}
          </div>
        </div>
      </Section>

      {/* MEET THE FOUNDER */}
      <Section>
        <div className="ela-founder-panel grid items-center gap-8 overflow-hidden rounded-[2rem] border border-white/70 p-5 shadow-pop md:grid-cols-[.85fr_1.15fr] md:gap-12 md:p-10">
          <div className="relative">
            <div className="absolute -inset-3 rounded-[1.7rem] border border-gold-300/60" />
            <img src={IMAGES.founder} alt="Salman Abdullateef O., founder of Episteme Learning Academy" className="relative aspect-[4/5] w-full rounded-[1.35rem] object-cover object-center shadow-xl" loading="lazy" />
          </div>
          <div className="relative py-3 md:py-6">
            <Eyebrow>Leadership & vision</Eyebrow>
            <h2 className="text-3xl font-semibold md:text-4xl">Meet the founder.</h2>
            <p className="mt-2 font-heading text-lg font-medium text-gold-600">Salman Abdullateef O.</p>
            <p className="mt-5 leading-8 text-muted">Episteme Learning Academy was founded by Salman Abdullateef Olanrewaju, an educator, web developer, programmer and educational entrepreneur. He is a graduate of the University of Ilorin, where he studied Plant Biology, and Markazi Nabiyyi Arabic and Islamic Learning Center. His work brings together a commitment to teaching, purposeful technology and the development of meaningful learning opportunities.</p>
            <p className="mt-4 leading-8 text-muted">He believes education should do more than prepare learners for examinations. It should nurture sound knowledge, strengthen character, develop practical abilities and empower people to make valuable contributions to their families and society. This conviction shapes ELA’s philosophy: Knowledge, Skills, Character and Contribution.</p>
            <p className="mt-4 leading-8 text-muted">Alongside educational leadership and teaching, he has designed and developed ELA’s digital learning ecosystem, including its public website, Learning Management System (LMS), Education Management System (EMS), Computer-Based Testing (CBT) platform and ELA Live Classroom. These tools reflect his interest in making learning more accessible, organised, interactive and responsive to the needs of learners, families and educators.</p>
            <p className="mt-4 leading-8 text-muted">Through Episteme Learning Academy and ELA Ignite, he continues to champion an approach to education that connects academic learning with technology, practical skills, moral development and lifelong growth.</p>
            <Link to="/about" className="mt-6 inline-flex items-center gap-2 font-semibold text-forest-700 underline decoration-gold-400 underline-offset-4">Read about our story <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </Section>

      {/* PROGRAMMES */}
      <Section tone="cream">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><Eyebrow>Explore learning at ELA</Eyebrow><h2 className="text-3xl font-semibold md:text-4xl">Programmes for every stage.</h2><p className="mt-3 max-w-2xl text-muted">A thoughtful range of academic, Islamic and skills-based programmes designed to nurture capable, confident and purpose-driven learners.</p></div>
          <Link to="/programmes" className="inline-flex shrink-0 items-center gap-2 font-semibold text-forest-700">View all programmes <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {programmes.slice(0, 8).map((p, index) => (
            <Link key={p.slug} to={p.link} className="group overflow-hidden rounded-xl border border-line bg-white shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-pop">
              <div className="overflow-hidden bg-forest-50"><img src={p.image || DEFAULT_PROGRAMMES[index % DEFAULT_PROGRAMMES.length].image} alt={p.title} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" loading="lazy" /></div>
              <div className="p-5"><h3 className="font-heading text-base font-semibold">{p.title}</h3><p className="mt-2 text-sm leading-6 text-muted">{p.summary}</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-forest-700">Learn more <ArrowRight className="h-4 w-4" /></span></div>
            </Link>
          ))}
        </div>
      </Section>

      {/* DIGITAL ECOSYSTEM */}
      <Section tone="forest">
        <div className="grid gap-10 lg:grid-cols-[.75fr_1.25fr] lg:items-center">
          <div><Eyebrow>Built for modern education</Eyebrow><h2 className="text-3xl font-semibold !text-white md:text-4xl">A complete digital learning ecosystem.</h2><p className="mt-4 leading-7 text-forest-100">ELA brings essential teaching, learning, assessment and school-management tools together in one connected environment.</p><Link to="/about" className="mt-6 inline-flex items-center gap-2 font-semibold text-gold-300">Discover our approach <ArrowRight className="h-4 w-4" /></Link></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {platforms.map(({ title, full, text, icon: Icon }) => <div key={title} className="rounded-xl border border-white/15 bg-white/10 p-5"><Icon className="h-6 w-6 text-gold-300" /><p className="mt-3 font-heading text-lg font-semibold text-white">{title}</p><p className="text-xs font-medium text-gold-200">{full}</p><p className="mt-2 text-sm leading-6 text-forest-100">{text}</p></div>)}
          </div>
        </div>
      </Section>

      {/* LEARNING MODES + ISLAMIC IDENTITY */}
      <Section>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-cream p-7 md:p-9"><Eyebrow>Learning that fits</Eyebrow><h2 className="text-2xl font-semibold">Flexible learning pathways.</h2><p className="mt-3 text-sm leading-6 text-muted">Choose a learning arrangement that suits the learner, programme and family’s circumstances.</p><div className="mt-6 grid gap-3 sm:grid-cols-3">{[{title:'Physical',text:'On-site learning in a structured environment.'},{title:'Online',text:'Learn remotely with digital support.'},{title:'Hybrid',text:'A blend of physical and online learning.'}].map((m) => <div key={m.title} className="rounded-lg bg-white p-4"><h3 className="font-semibold text-forest-700">{m.title}</h3><p className="mt-2 text-xs leading-5 text-muted">{m.text}</p></div>)}</div></div>
          <div className="relative overflow-hidden rounded-2xl bg-forest-50 p-7 md:p-9"><div className="absolute -right-10 -top-10 h-48 w-48 rounded-full border-[24px] border-gold-200/30" /><Eyebrow>Our values in practice</Eyebrow><h2 className="relative text-2xl font-semibold">Knowledge with good character.</h2><p className="relative mt-3 max-w-lg text-sm leading-7 text-muted">Our Islamic identity is reflected in the values we uphold: sincerity, honesty, modesty, respect, compassion and responsibility. Families may also explore dedicated Islamic Studies programmes covering Qur’an, Tajweed, Arabic and other areas of Islamic learning.</p><Link to="/islamic-education" className="relative mt-5 inline-flex items-center gap-2 font-semibold text-forest-700">Explore Islamic Studies <ArrowRight className="h-4 w-4" /></Link></div>
        </div>
      </Section>

      {/* LIVE CONTENT */}
      {courses.data.length > 0 && <Section tone="cream"><div className="flex items-end justify-between gap-4"><div><Eyebrow>Continue learning</Eyebrow><h2 className="text-3xl font-semibold">Featured courses and resources.</h2></div><Link to="/resources" className="text-sm font-semibold text-forest-700">Browse resources <ArrowRight className="inline h-4 w-4" /></Link></div><div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.data.slice(0, 3).map((c) => <Link key={c.id} to="/resources" className="rounded-xl border border-line bg-white p-5 hover:border-gold-400"><BookOpen className="h-5 w-5 text-gold-500" /><h3 className="mt-3 font-semibold">{c.title}</h3><p className="mt-2 line-clamp-2 text-sm text-muted">{c.description}</p></Link>)}</div></Section>}

      {(announcements.length > 0 || latest.length > 0) && <Section tone="cream"><div className="grid gap-10 lg:grid-cols-2">{announcements.length > 0 && <div><Eyebrow>Stay informed</Eyebrow><h2 className="text-2xl font-semibold">Latest announcements</h2><ul className="mt-5 space-y-3">{announcements.map((a) => <li key={a.id} className="rounded-xl border border-line bg-white p-5"><p className="font-semibold">{a.title}</p><p className="mt-1 text-sm text-muted">{a.body}</p><p className="mt-2 text-xs text-muted">{fmtDate(a.publishedAt)}</p></li>)}</ul></div>}{latest.length > 0 && <div><Eyebrow>Ideas and updates</Eyebrow><h2 className="text-2xl font-semibold">From the ELA community</h2><ul className="mt-5 space-y-3">{latest.map((p) => <li key={p.id}><Link to={`/blog/${p.slug || p.id}`} className="block rounded-xl border border-line bg-white p-5 hover:border-gold-300"><p className="font-semibold">{p.title}</p><p className="mt-1 text-sm text-muted">{p.excerpt}</p></Link></li>)}</ul></div>}</div></Section>}

      <SelarCta />
      <Section tone="forest"><div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center"><div><Eyebrow>Your next chapter begins here</Eyebrow><h2 className="text-3xl font-semibold !text-white md:text-4xl">Begin your learning journey with ELA.</h2><p className="mt-3 max-w-xl text-forest-100">Explore programmes, ask questions and take the next step towards meaningful learning.</p></div><div className="flex flex-wrap gap-3"><Link to="/admissions"><Button variant="gold" size="lg">Apply for admission <ArrowRight className="h-4 w-4" /></Button></Link><a href={whatsappLink('Hello Episteme Learning Academy. I would like to enquire about your programmes.')} target="_blank" rel="noopener noreferrer"><Button size="lg" className="border border-white/40 bg-transparent text-white hover:bg-white/10">Chat on WhatsApp</Button></a></div></div></Section>
    </>
  );
}

/* ------------------------------------------------ CMS-managed content page */
export function PageHero({ title, lead, image }: { title: string; lead?: string; image?: string }) {
  return (
    <section className="bg-forest-700 text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 md:px-6 md:py-16 lg:grid-cols-[1.3fr_1fr]">
        <div><h1 className="text-3xl font-semibold !text-white md:text-4xl">{title}</h1>{lead && <p className="mt-3 max-w-xl text-lg text-forest-100">{lead}</p>}</div>
        {image && <img src={image} alt="" className="hidden max-h-64 w-full rounded-lg object-cover lg:block" />}
      </div>
    </section>
  );
}

const IGNITE_PATHWAYS = [
  { number: '01', title: 'Language & Communication', intro: 'Build the confidence to understand, write and communicate clearly in school, work and everyday life.', image: asset('images/ignite/language.jpg'), icon: Languages, topics: ['English proficiency and grammar', 'Speaking, listening, reading and writing', 'IELTS preparation and examination strategies', 'Vocabulary, comprehension and effective writing'] },
  { number: '02', title: 'Digital Skills & Technology', intro: 'Become a capable, responsible and creative user of today’s digital tools, with a pathway into technology creation.', image: asset('images/ignite/digital.jpg'), icon: Laptop, topics: ['Computer appreciation and digital literacy', 'Productivity tools and online collaboration', 'Coding, programming and computational thinking', 'Graphics design and responsible AI use'] },
  { number: '03', title: 'Handwriting & Written Expression', intro: 'Develop legible, consistent handwriting and present written work with greater care and confidence.', image: asset('images/ignite/handwriting.jpg'), icon: PenLine, topics: ['Nelson handwriting practice', 'Letter formation, spacing and alignment', 'Writing fluency and consistency', 'Neat presentation of schoolwork'] },
  { number: '04', title: 'Skills Acquisition & Entrepreneurship', intro: 'Turn curiosity into practical ability and learn how skills can solve problems, create value and support enterprise.', image: asset('images/ignite/enterprise.jpg'), icon: BriefcaseBusiness, topics: ['Practical and vocational skill development', 'Creative projects and product development', 'Entrepreneurial thinking and business basics', 'Financial literacy, pricing and value creation'] },
  { number: '05', title: 'Public Speaking & Leadership', intro: 'Find your voice, organise your ideas and communicate with clarity, confidence and respect.', image: asset('images/ignite/speaking.jpg'), icon: Mic2, topics: ['Speech preparation and delivery', 'Presentation and audience engagement', 'Debate, discussion and persuasive communication', 'Teamwork, initiative and leadership'] },
  { number: '06', title: 'Mentorship & Personal Development', intro: 'Receive age-appropriate guidance to strengthen confidence, motivation, habits and responsible decision-making.', image: asset('images/ignite/mentorship.jpg'), icon: Users, topics: ['Mentorship and guidance for ages 7–15', 'Study habits and academic motivation', 'Self-awareness, confidence and goal setting', 'Responsibility, character and positive choices'] },
  { number: '07', title: 'Personal & Professional Growth', intro: 'Develop the transferable habits and thinking skills that help people keep learning and adapt to new opportunities.', image: asset('images/ignite/growth.jpg'), icon: Compass, topics: ['Critical thinking and problem-solving', 'Creativity, innovation and adaptability', 'Time management and personal organisation', 'Career awareness and lifelong learning'] },
];

function IgnitePage({ cms }: { cms?: CmsPage | null }) {
  // Render optional CMS body content only when a published page provides it.
  const customCmsBody = cms?.body?.trim() ?? '';
  const title = cms?.title || 'ELA Ignite';
  const lead = cms?.summary || 'A practical development initiative for people ready to build skills, confidence and meaningful opportunities.';
  useSeo(title, lead, asset('images/ignite/digital.jpg'));
  return (
    <div className="ignite-page">
      <section className="ignite-hero">
        <div className="ignite-hero-glow" />
        <div className="ignite-wrap ignite-hero-grid">
          <div className="ignite-hero-copy">
            <span className="ignite-kicker"><Sparkles size={14} /> AN INITIATIVE OF EPISTEME LEARNING ACADEMY</span>
            <p className="ignite-overline">BEYOND ACADEMICS. INTO POSSIBILITIES.</p>
            <h1>{title}<span>Ignite what you are capable of.</span></h1>
            <p className="ignite-lead">{lead} Through practical learning, guided development and real-world application, ELA Ignite helps learners turn potential into competence—and competence into contribution.</p>
            <div className="ignite-actions">
              <a className="ignite-button ignite-button-gold" href={whatsappLink('Hello ELA, I would like to enquire about ELA Ignite programmes.')} target="_blank" rel="noreferrer">Explore enrolment <ArrowRight size={17} /></a>
              <a className="ignite-button ignite-button-glass" href="#ignite-pathways">Explore pathways</a>
            </div>
            <div className="ignite-hero-tags"><span>Discover</span><i /> <span>Develop</span><i /> <span>Empower</span><i /> <span>Excel</span></div>
          </div>
          <div className="ignite-hero-visual">
            <img src={asset('images/ignite/digital.jpg')} alt="Learner developing practical digital skills" />
            <div className="ignite-float-card"><span className="ignite-float-icon"><Rocket size={19}/></span><span><strong>Potential into progress</strong><small>Skills for learning, life and work</small></span></div>
            <div className="ignite-visual-caption">LEARN WITH PURPOSE. GROW WITH CONFIDENCE.</div>
          </div>
        </div>
      </section>

      <section className="ignite-intro-section">
        <div className="ignite-wrap ignite-intro-grid">
          <div><p className="ignite-eyebrow">WHY ELA IGNITE</p><h2>Education should prepare you for <em>more.</em></h2></div>
          <div className="ignite-intro-copy"><p>Academic knowledge matters. So do the skills to communicate, create, solve problems, use technology, lead and build something valuable. ELA Ignite brings these dimensions of development together in one purposeful learning initiative.</p><p>It is designed for children, teenagers and adults, with learning pathways and activities suited to different ages, goals and levels of experience.</p></div>
        </div>
        <div className="ignite-wrap ignite-outcomes">
          {[{icon:BookOpen,title:'Knowledge',text:'Understand ideas and think critically.'},{icon:Target,title:'Competence',text:'Practise skills and apply what you learn.'},{icon:Users,title:'Confidence',text:'Communicate, collaborate and take initiative.'},{icon:Rocket,title:'Contribution',text:'Create value and make a positive impact.'}].map((item) => <article className="ignite-outcome" key={item.title}><span><item.icon size={21}/></span><h3>{item.title}</h3><p>{item.text}</p></article>)}
        </div>
      </section>

      <section className="ignite-pathways-section" id="ignite-pathways">
        <div className="ignite-wrap">
          <div className="ignite-section-heading"><div><p className="ignite-eyebrow">EXPLORE THE PATHWAYS</p><h2>Seven ways to <em>grow.</em></h2></div><p>Choose a development pathway that matches your interests, goals and next step. Each pathway is built around practical learning and purposeful progress.</p></div>
          <div className="ignite-pathway-grid">{IGNITE_PATHWAYS.map((item) => <article className="ignite-pathway-card" key={item.number}>
            <div className="ignite-pathway-image"><img src={item.image} alt="" loading="lazy"/><span className="ignite-pathway-number">{item.number}</span><span className="ignite-pathway-icon"><item.icon size={20}/></span></div>
            <div className="ignite-pathway-body"><h3>{item.title}</h3><p>{item.intro}</p><ul>{item.topics.map((topic) => <li key={topic}><Check size={14}/>{topic}</li>)}</ul></div>
          </article>)}</div>
        </div>
      </section>

      <section className="ignite-audience-section"><div className="ignite-wrap ignite-audience-grid">
        <div className="ignite-audience-visual"><img src={asset('images/ignite/mentorship.jpg')} alt="Mentorship and guided learning" loading="lazy"/><div className="ignite-image-note"><strong>Growth at every stage.</strong><span>Age-aware pathways. Practical learning. Encouraging guidance.</span></div></div>
        <div className="ignite-audience-copy"><p className="ignite-eyebrow">MADE FOR DIFFERENT JOURNEYS</p><h2>One initiative. <em>Different ambitions.</em></h2><p>ELA Ignite welcomes learners at different stages of life. The pathway, pace and learning activities should match the learner—not the other way around.</p>
          <div className="ignite-audience-list"><div><span>01</span><p><strong>Children</strong><small>Foundational confidence, handwriting, digital awareness and age-appropriate personal development.</small></p></div><div><span>02</span><p><strong>Teenagers</strong><small>Communication, technology, leadership, practical skills and preparation for future opportunities.</small></p></div><div><span>03</span><p><strong>Adults</strong><small>Language development, digital capability, enterprise skills and personal or professional growth.</small></p></div></div>
          <p className="ignite-age-note">Some pathways have specific entry ages or learning requirements. Enquire to identify the most suitable option.</p>
        </div>
      </div></section>

      <section className="ignite-method-section"><div className="ignite-wrap"><div className="ignite-section-heading"><div><p className="ignite-eyebrow">HOW WE APPROACH DEVELOPMENT</p><h2>Learn it. Practise it. <em>Use it.</em></h2></div><p>We aim to make learning active, supportive and connected to real situations—not just information to memorise.</p></div>
        <div className="ignite-method-grid"><article><span>01</span><h3>Discover</h3><p>Identify interests, strengths and development goals.</p></article><article><span>02</span><h3>Learn</h3><p>Build understanding through structured instruction and guided examples.</p></article><article><span>03</span><h3>Practise</h3><p>Apply new knowledge through exercises, projects and feedback.</p></article><article><span>04</span><h3>Progress</h3><p>Reflect on growth and identify the next skill to develop.</p></article></div>
      </div></section>

      {customCmsBody && <section className="ignite-cms-section"><div className="ignite-wrap"><p className="ignite-eyebrow">MORE FROM ELA IGNITE</p><div className="ignite-cms-card"><Rich html={customCmsBody}/></div></div></section>}
      <section className="ignite-cta-section"><div className="ignite-wrap ignite-cta-panel"><div><p className="ignite-eyebrow">YOUR NEXT CHAPTER STARTS HERE</p><h2>Ready to turn potential into <em>possibility?</em></h2><p>Tell us what you want to learn or achieve. We will help you explore the most suitable ELA Ignite pathway.</p></div><div className="ignite-cta-actions"><a className="ignite-button ignite-button-gold" href={whatsappLink('Hello ELA, please guide me on ELA Ignite enrolment and available pathways.')} target="_blank" rel="noreferrer">Talk to our team <ArrowRight size={17}/></a><Link className="ignite-button ignite-button-outline" to="/contact">Contact ELA</Link></div></div></section>
    </div>
  );
}

export function ContentPage({ slug }: { slug: string }) {
  const def = DEFAULT_PAGES.find((p) => p.slug === slug);
  const [cms, setCms] = useState<CmsPage | null | undefined>(undefined);
  useEffect(() => {
    setCms(undefined);
    return subscribeDoc<CmsPage>(C.pages, slug, (d) => setCms(d && d.status === 'published' ? d : null), () => setCms(null));
  }, [slug]);
  const title = cms?.title ?? def?.title ?? 'Page not found';
  useSeo(cms?.seoTitle || title, cms?.seoDescription || cms?.summary || def?.lead, cms?.ogImage || cms?.heroImage || def?.image);
  if (cms === undefined) return <Spinner className="min-h-[50vh]" />;
  if (!cms && !def) return <NotFound />;
  if (slug === 'ela-ignite') return <IgnitePage cms={cms} />;
  return (
    <>
      <PageHero title={title} lead={cms?.summary ?? def?.lead} image={cms?.heroImage || def?.image} />
      <div className="mx-auto max-w-3xl px-4 py-14 md:px-6"><Rich html={cms?.body ?? def?.body ?? ''} />
        <div className="mt-10"><Link to="/admissions"><Button variant="gold">Enquire about admission</Button></Link></div></div>
    </>
  );
}

/** Slugs used by the router; every one is overridable from the CMS. */
export const PAGE_SLUGS = DEFAULT_PAGES.map((p) => p.slug);

/* ------------------------------------------------------------ PROGRAMMES */
export function ProgrammesPage() {
  useSeo('Academic Programmes', 'Academic, Islamic, ICT, coding and skills programmes at Episteme Learning Academy.');
  const { data, loading } = useCollection<Programme>(C.programmes, () => [where('status', '==', 'published')], 'pub');
  const list = data.length ? [...data].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).map((p) => ({ slug: p.id, title: p.title, summary: p.summary, image: p.image ?? '', link: p.link ?? '' })) : DEFAULT_PROGRAMMES;
  return (
    <>
      <PageHero title="Academic Programmes" lead="From early years to senior secondary, Islamic education and digital skills." image={IMAGES.curriculum} />
      <Section>{loading ? <Spinner /> : (
        <div className="grid gap-6 md:grid-cols-2">
          {list.map((p) => (
            <article key={p.slug} id={p.slug} className="flex flex-col overflow-hidden rounded-lg border border-line shadow-card sm:flex-row">
              {p.image && <img src={p.image} alt="" className="h-44 w-full object-cover sm:h-auto sm:w-44" loading="lazy" />}
              <div className="p-5"><h2 className="text-lg font-semibold">{p.title}</h2><p className="mt-2 text-sm text-muted">{p.summary}</p>
                {p.link && <Link to={p.link} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-forest-500 underline underline-offset-4">Learn more <ArrowRight className="h-4 w-4" /></Link>}</div>
            </article>
          ))}
        </div>)}</Section>
    </>
  );
}

/* ------------------------------------------------------------------ BLOG */
export function BlogPage() {
  useSeo('Blog & News', 'Insights on education, character development, flexible learning and raising purpose-driven learners.');
  const { data, loading, error } = useCollection<Post>(C.posts, () => [where('status', '==', 'published')], 'pub');
  const posts = [...data].sort((a, b) => (toDate(b.publishedAt)?.getTime() ?? 0) - (toDate(a.publishedAt)?.getTime() ?? 0));
  return (
    <>
      <PageHero title="Blog & News" lead="Insights on education, character and flexible learning." image={IMAGES.holistic} />
      <Section>{loading ? <Spinner /> : error || posts.length === 0 ? (
        <EmptyState title="No articles published yet" description="Check back soon — new posts are published from the school CMS." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <Link key={p.id} to={`/blog/${p.slug || p.id}`} className="overflow-hidden rounded-lg border border-line bg-white shadow-card transition-shadow hover:shadow-pop">
              {p.image && <img src={p.image} alt="" className="aspect-[16/10] w-full object-cover" loading="lazy" />}
              <div className="p-5"><p className="text-xs text-muted">{p.category} {p.category ? '·' : ''} {fmtDate(p.publishedAt)}</p><h2 className="mt-1 text-lg font-semibold">{p.title}</h2><p className="mt-2 text-sm text-muted line-clamp-3">{p.excerpt}</p></div>
            </Link>
          ))}
        </div>)}</Section>
    </>
  );
}

export function BlogPostPage() {
  const { slug = '' } = useParams();
  const { data, loading } = useCollection<Post>(C.posts, () => [where('status', '==', 'published')], 'pub');
  const post = data.find((p) => p.slug === slug || p.id === slug);
  useSeo(post?.title, post?.seoDescription || post?.excerpt, post?.ogImage || post?.image);
  if (loading) return <Spinner className="min-h-[50vh]" />;
  if (!post) return <NotFound />;
  return (
    <article>
      <PageHero title={post.title} lead={post.excerpt} image={post.image} />
      <div className="mx-auto max-w-3xl px-4 py-12 md:px-6"><p className="mb-6 text-sm text-muted">{fmtDate(post.publishedAt)} {post.category ? `· ${post.category}` : ''}</p><Rich html={post.body} />
        <div className="mt-8 flex items-center gap-3 border-t border-line pt-4"><span className="text-sm text-muted">Share this article</span><ShareButton text={post.title} path={`/blog/${post.slug || post.id}`} /></div>
        <Link to="/blog" className="mt-10 inline-block font-medium text-forest-500 underline underline-offset-4">← All articles</Link></div>
    </article>
  );
}

/* --------------------------------------------------------------- CONTACT */
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120),
  email: z.string().trim().email('Enter a valid email').max(160),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().max(160).optional(),
  message: z.string().trim().min(5, 'Message is too short').max(4000),
  website: z.string().max(0).optional(), // honeypot
});
type ContactValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  useSeo('Contact', 'Contact Episteme Learning Academy in Ilorin, Kwara State.');
  const site = useSite();
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });
  const submit = handleSubmit(async (v) => {
    setErr('');
    if (v.website) { setSent(true); return; } // bot
    try {
      await addDoc(collection(db(), C.contactEnquiries), { name: v.name, email: v.email, phone: v.phone ?? '', subject: v.subject ?? '', message: v.message, status: 'new', createdAt: serverTimestamp() });
      setSent(true); reset();
    } catch (e) { setErr(errorMessage(e)); }
  });
  return (
    <>
      <PageHero title="Contact us" lead="We usually respond within one working day." image={IMAGES.consultation} />
      <Section><div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4 text-sm"><h2 className="text-xl font-semibold">Get in touch</h2>
          <p>{site.address}</p><p><a className="text-forest-500 underline" href={`mailto:${site.email}`}>{site.email}</a></p>
          <p>{site.phones.map((p) => <a key={p} className="mr-3 text-forest-500 underline" href={`tel:${p}`}>{p}</a>)}</p>
          <a href={whatsappLink('Hello Episteme Learning Academy')} target="_blank" rel="noopener noreferrer"><Button variant="outline"><img src={IMAGES.icons.whatsapp} alt="" className="h-5 w-5" />Chat on WhatsApp</Button></a></div>
        <Card className="p-6">{sent ? (
          <div role="status" className="py-8 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-ok" /><h2 className="mt-3 text-lg font-semibold">Message sent</h2><p className="mt-1 text-sm text-muted">Thank you. We will get back to you shortly.</p><Button className="mt-4" variant="outline" onClick={() => setSent(false)}>Send another</Button></div>
        ) : (
          <form onSubmit={(e) => { void submit(e); }} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" required error={errors.name?.message}>{(a) => <Input {...a} autoComplete="name" {...register('name')} />}</Field>
            <Field label="Email" required error={errors.email?.message}>{(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}</Field>
            <Field label="Phone / WhatsApp" error={errors.phone?.message}>{(a) => <Input {...a} type="tel" autoComplete="tel" {...register('phone')} />}</Field>
            <Field label="Subject" error={errors.subject?.message}>{(a) => <Input {...a} {...register('subject')} />}</Field>
            <Field label="Message" required error={errors.message?.message} className="sm:col-span-2">{(a) => <Textarea {...a} rows={5} {...register('message')} />}</Field>
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" {...register('website')} />
            {err && <p role="alert" className="text-sm text-danger sm:col-span-2">{err}</p>}
            <div className="sm:col-span-2"><Button type="submit" loading={isSubmitting}>Send message</Button></div>
          </form>)}</Card>
      </div></Section>
    </>
  );
}

/* ------------------------------------------------------------ ADMISSIONS */
const admSchema = z.object({
  studentName: z.string().trim().min(2, 'Enter the learner’s name').max(160),
  gender: z.string().optional(), dob: z.string().optional(),
  classApplied: z.string().min(1, 'Select a class'),
  mode: z.string().optional(), schedule: z.string().optional(),
  parentName: z.string().trim().min(2, 'Enter parent/guardian name').max(160),
  parentPhone: z.string().trim().min(7, 'Enter a valid phone number').max(40),
  parentEmail: z.string().trim().email('Enter a valid email').or(z.literal('')).optional(),
  address: z.string().trim().max(300).optional(), notes: z.string().trim().max(3000).optional(),
  programmes: z.array(z.string()).optional(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Please confirm the declaration' }) }),
});
type AdmValues = z.infer<typeof admSchema>;

export function AdmissionsPage() {
  useSeo('Admissions', 'Apply or enquire about admission at Episteme Learning Academy.');
  const [done, setDone] = useState<AdmValues | null>(null);
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<AdmValues>({ resolver: zodResolver(admSchema), defaultValues: { programmes: [] } });
  const submit = handleSubmit(async (v) => {
    setErr('');
    try {
      await addDoc(collection(db(), C.admissionEnquiries), {
        studentName: v.studentName, gender: v.gender ?? '', dob: v.dob ?? '', classApplied: v.classApplied, programmes: v.programmes ?? [], mode: v.mode ?? '', schedule: v.schedule ?? '',
        parentName: v.parentName, parentEmail: v.parentEmail ?? '', parentPhone: v.parentPhone, whatsapp: v.parentPhone, address: v.address ?? '', notes: v.notes ?? '',
        consent: true, status: 'new', createdAt: serverTimestamp(),
      });
      setDone(v);
    } catch (e) { setErr(errorMessage(e)); }
  });
  if (done) return (
    <><PageHero title="Admissions" image={IMAGES.classroom} /><Section><div role="status" className="mx-auto max-w-lg text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-ok" />
      <h2 className="mt-3 text-2xl font-semibold">Enquiry received</h2><p className="mt-2 text-muted">Thank you, {done.parentName}. Our admissions team will contact you on {done.parentPhone}.</p>
      <a className="mt-5 inline-block" href={whatsappLink(`Hello, I just submitted an admission enquiry for ${done.studentName} (${done.classApplied}).`)} target="_blank" rel="noopener noreferrer"><Button variant="gold">Also message us on WhatsApp</Button></a></div></Section></>
  );
  return (
    <>
      <PageHero title="Admissions" lead="Tell us about your child and we will guide you through the next steps." image={IMAGES.classroom} />
      <Section><form onSubmit={(e) => { void submit(e); }} noValidate className="mx-auto max-w-3xl space-y-8">
        <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-3 font-heading text-lg font-semibold text-forest-700">Learner</legend>
          <Field label="Full name" required error={errors.studentName?.message}>{(a) => <Input {...a} {...register('studentName')} />}</Field>
          <Field label="Class applying for" required error={errors.classApplied?.message}>{(a) => <Select {...a} {...register('classApplied')}><option value="">Select…</option>{CLASS_LEVELS.map((c) => <option key={c}>{c}</option>)}</Select>}</Field>
          <Field label="Gender">{(a) => <Select {...a} {...register('gender')}><option value="">Select…</option><option>Male</option><option>Female</option></Select>}</Field>
          <Field label="Date of birth">{(a) => <Input {...a} type="date" {...register('dob')} />}</Field>
          <Field label="Class mode">{(a) => <Select {...a} {...register('mode')}><option value="">No preference</option><option>On-site</option><option>Online</option><option>Hybrid</option></Select>}</Field>
          <Field label="Preferred schedule">{(a) => <Select {...a} {...register('schedule')}><option value="">Flexible</option><option>Morning</option><option>Afternoon</option><option>Evening</option></Select>}</Field></fieldset>
        <fieldset><legend className="mb-3 font-heading text-lg font-semibold text-forest-700">Programmes of interest</legend>
          <div className="grid gap-2 sm:grid-cols-2">{PROGRAMME_CHOICES.map((p) => <label key={p} className="flex items-center gap-2 text-sm"><input type="checkbox" value={p} className="h-4 w-4 accent-forest-700" {...register('programmes')} />{p}</label>)}</div></fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-3 font-heading text-lg font-semibold text-forest-700">Parent / guardian</legend>
          <Field label="Full name" required error={errors.parentName?.message}>{(a) => <Input {...a} {...register('parentName')} />}</Field>
          <Field label="Phone / WhatsApp" required error={errors.parentPhone?.message}>{(a) => <Input {...a} type="tel" {...register('parentPhone')} />}</Field>
          <Field label="Email" error={errors.parentEmail?.message}>{(a) => <Input {...a} type="email" {...register('parentEmail')} />}</Field>
          <Field label="Home address">{(a) => <Input {...a} {...register('address')} />}</Field>
          <Field label="Anything else we should know?" className="sm:col-span-2">{(a) => <Textarea {...a} {...register('notes')} />}</Field></fieldset>
        <div><Checkbox label="I certify that the information provided is true and accurate, and I agree to the academy’s terms, including its refund and cancellation policy." {...register('consent')} />
          {errors.consent && <p role="alert" className="mt-1 text-xs text-danger">{errors.consent.message}</p>}</div>
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <Button type="submit" size="lg" loading={isSubmitting}>Submit enquiry</Button>
      </form></Section>
    </>
  );
}

/* ------------------------------------------------------------- FAQ / etc */
export function FaqPage() {
  useSeo('Frequently Asked Questions');
  return (
    <><PageHero title="Frequently Asked Questions" image={IMAGES.learning} />
      <Section><div className="mx-auto max-w-3xl divide-y divide-line rounded-lg border border-line">{DEFAULT_FAQ.map((f) => (
        <details key={f.q} className="group p-5"><summary className="cursor-pointer list-none font-heading font-medium text-forest-700 marker:hidden">{f.q}</summary><p className="mt-2 text-sm text-muted">{f.a}</p></details>))}</div></Section></>
  );
}

export function ResourcesPage() {
  useSeo('Learning Resources', 'Free and open learning resources from Episteme Learning Academy.');
  const { data, loading } = useCollection<Course>(C.courses, () => [where('visibility', '==', 'public'), where('status', '==', 'published')], 'public');
  return (
    <><PageHero title="Learning Resources" lead="Open courses and materials from the Episteme Digital Learning Hub." image={IMAGES.digitalHub} />
      <Section>{loading ? <Spinner /> : data.length === 0 ? <EmptyState title="Resources are being prepared" description="Enrolled learners can access all courses by signing in to the portal." action={<Link to="/login"><Button>Portal login</Button></Link>} /> : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{data.map((c) => (
          <Card key={c.id} className="overflow-hidden">{c.thumbnail && <img src={c.thumbnail} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />}
            <div className="p-5"><p className="text-xs uppercase tracking-wide text-gold-600">{c.category}</p><h2 className="mt-1 text-lg font-semibold">{c.title}</h2><p className="mt-2 text-sm text-muted line-clamp-3">{c.description}</p>
              <Link to="/login" className="mt-3 inline-block text-sm font-medium text-forest-500 underline underline-offset-4">Sign in to learn</Link></div></Card>))}</div>)}<SelarCta strip /></Section></>
  );
}

export function SearchPage() {
  useSeo('Search');
  const [q, setQ] = useState('');
  const posts = useCollection<Post>(C.posts, () => [where('status', '==', 'published')], 'pub');
  const pages = useCollection<CmsPage>(C.pages, () => [where('status', '==', 'published')], 'pub');
  const progs = useCollection<Programme>(C.programmes, () => [where('status', '==', 'published')], 'pub');
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    const all = [
      ...DEFAULT_PAGES.filter((p) => !pages.data.some((c) => c.id === p.slug)).map((p) => ({ title: p.title, text: stripHtml(p.body), to: `/${p.slug}` })),
      ...pages.data.map((p) => ({ title: p.title, text: stripHtml(p.body), to: `/${p.id}` })),
      ...posts.data.map((p) => ({ title: p.title, text: `${p.excerpt} ${stripHtml(p.body)}`, to: `/blog/${p.slug || p.id}` })),
      ...(progs.data.length ? progs.data.map((p) => ({ title: p.title, text: p.summary, to: p.link || '/programmes' })) : DEFAULT_PROGRAMMES.map((p) => ({ title: p.title, text: p.summary, to: p.link }))),
    ];
    return all.filter((r) => `${r.title} ${r.text}`.toLowerCase().includes(t)).slice(0, 30);
  }, [q, posts.data, pages.data, progs.data]);
  return (
    <><PageHero title="Search" /><Section><div className="mx-auto max-w-2xl">
      <div className="relative"><SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input autoFocus aria-label="Search the website" className="pl-9" placeholder="Search programmes, pages and articles…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ul className="mt-6 divide-y divide-line">{results.map((r) => <li key={r.to + r.title}><Link to={r.to} className="block py-4 hover:bg-cream"><p className="font-medium text-forest-700">{r.title}</p><p className="text-sm text-muted line-clamp-2">{r.text}</p></Link></li>)}</ul>
      {q.trim().length >= 2 && results.length === 0 && <EmptyState title="No results" description="Try a different word." />}</div></Section></>
  );
}

export function VerifyCertificatePage() {
  useSeo('Verify certificate');
  const { code = '' } = useParams();
  const [state, setState] = useState<{ loading: boolean; cert: { studentName: string; courseTitle: string; issuedAt: unknown } | null }>({ loading: true, cert: null });
  useEffect(() => { void getById<{ studentName: string; courseTitle: string; issuedAt: unknown }>(C.certificates, code).then((c) => setState({ loading: false, cert: c })).catch(() => setState({ loading: false, cert: null })); }, [code]);
  return (
    <><PageHero title="Certificate verification" /><Section><div className="mx-auto max-w-lg text-center">{state.loading ? <Spinner /> : state.cert ? (
      <div role="status"><CheckCircle2 className="mx-auto h-12 w-12 text-ok" /><h2 className="mt-3 text-xl font-semibold">Valid certificate</h2>
        <p className="mt-3"><strong>{state.cert.studentName}</strong> completed <strong>{state.cert.courseTitle}</strong>.</p><p className="text-sm text-muted">Issued {fmtDate(state.cert.issuedAt)} · Code {code}</p></div>
    ) : <EmptyState title="Certificate not found" description={`No certificate matches code “${code}”.`} />}</div></Section></>
  );
}

export function NotFound() {
  useSeo('Page not found');
  return <Section><EmptyState title="Page not found" description="The page you are looking for does not exist." action={<Link to="/"><Button>Go home</Button></Link>} /></Section>;
}
