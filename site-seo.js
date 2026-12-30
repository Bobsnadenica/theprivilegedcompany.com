// Shared by the static HTML build and the in-page router.
import { servicePages } from './service-pages.js?v=seo1';

export const siteOrigin = 'https://www.theprivilegedcompany.com';
const brand = 'The Privileged Company';

export const pageMeta = {
    '': {
        en: {
            title: 'Websites, Apps, SEO & IT Services',
            description: 'We build websites and mobile apps, improve search visibility and automate routine work. Get a project quote or book a 1:1 with a certified senior cloud architect.'
        },
        bg: {
            title: 'Изработка на сайтове, приложения и SEO',
            description: 'Изработваме сайтове и мобилни приложения, оптимизираме за търсачки и автоматизираме задачи. Поискайте оферта или индивидуална ИТ консултация.'
        }
    },
    manifest: {
        en: {
            title: 'IT Services & Consulting',
            description: 'Explore website and app development, technical SEO, cloud architecture, automation and AI training. Choose a service and request a quote.'
        },
        bg: {
            title: 'ИТ услуги и консултации',
            description: 'Разгледайте услугите ни за фирми и частни лица. Разработваме сайтове и приложения, правим SEO одити и предлагаме автоматизация и обучения по AI.'
        }
    },
    ...servicePages,
    'who-are-we': {
        en: {
            title: 'About Our Software Studio',
            description: 'Meet the software studio behind our websites, apps and cloud systems. Learn how you work directly with a certified senior cloud architect.'
        },
        bg: {
            title: 'За нашето софтуерно студио',
            description: 'Запознайте се с опита ни в разработката на софтуер и облачни системи и вижте как работим по вашия проект със сертифициран старши облачен архитект.'
        }
    },
    'data-engine': {
        en: {
            title: 'Performance Analysis & Load Testing',
            description: 'Find out what slows your software down. We use production metrics and load tests to identify bottlenecks and plan improvements.'
        },
        bg: {
            title: 'Анализ на производителността и тестове за натоварване',
            description: 'Анализираме данни от реалната работа на системата и провеждаме тестове за натоварване, за да открием причините за забавяне и да предложим решения.'
        }
    },
    b2b: {
        en: {
            title: 'Business Software & Cloud Engineering',
            description: 'Plan for growing traffic, modernise an existing platform or build a new business application. Explore cloud architecture, technical SEO and development.'
        },
        bg: {
            title: 'Бизнес софтуер и облачни решения',
            description: 'Разработваме бизнес приложения, обновяваме съществуващи платформи и подготвяме облачната ви инфраструктура за повече трафик.'
        }
    },
    'personal-it': {
        en: {
            title: 'Personal IT Support & Advice',
            description: 'Get one-to-one help with devices, account security, digital privacy and personal software projects. Tell us what you want to fix or learn.'
        },
        bg: {
            title: 'Индивидуална ИТ помощ и консултации',
            description: 'Получете помощ за устройствата си, защитата на профили и лични данни или собствен софтуерен проект. Опишете какво искате да решите или научите.'
        }
    },
    architecture: {
        en: {
            title: 'Cloud Architecture Planning',
            description: 'Explore how network access, computing, data storage and security fit together in an interactive guide to planning your cloud infrastructure.'
        },
        bg: {
            title: 'Планиране на облачна архитектура',
            description: 'Разгледайте интерактивната схема на облачна инфраструктура. Вижте как са свързани мрежата, изчислителните ресурси, съхранението на данни и сигурността.'
        }
    },
    contact: {
        en: {
            title: 'Contact Us for a Quote or 1:1 Consultation',
            description: 'Tell us about your website, app, SEO needs or IT question. Request a quote or a one-to-one session and agree on scope, price and timing before work begins.'
        },
        bg: {
            title: 'Контакти и запитване за оферта',
            description: 'Изпратете запитване за сайт, приложение, SEO или индивидуална ИТ консултация. Ще уточним обхвата, цената и сроковете с вас, преди да започнем.'
        }
    },
    faq: {
        en: {
            title: 'FAQs About Projects, Pricing & IT Consultations',
            description: 'Find out how quotes work, how to request a 1:1 session, what goes into technical SEO and how we approach custom apps and existing software.'
        },
        bg: {
            title: 'Чести въпроси за проекти, цени и ИТ консултации',
            description: 'Научете как определяме цената на проект, как да заявите консултация и какво включват техническата SEO оптимизация и разработката на приложения.'
        }
    },
    privacy: {
        en: {
            title: 'Privacy Policy',
            description: 'Read how we handle your contact details, project information and email enquiries, and how to reach us with a privacy question.'
        },
        bg: {
            title: 'Политика за поверителност',
            description: 'Вижте как обработваме данните за контакт, запитванията и информацията за проекти и как да се свържете с нас по въпроси за личните данни.'
        }
    },
    terms: {
        // Keep the draft available for review and out of search until approved.
        noindex: true,
        en: {
            title: 'Draft Terms of Engagement',
            description: 'Review how we agree on project scope, fees, delivery dates, confidentiality, intellectual property and changes to a software or consulting project.'
        },
        bg: {
            title: 'Проект на условия за работа',
            description: 'Прочетете условията за обхват на проекта, цени, срокове, поверителност, авторски права и промени при разработка на софтуер или консултация.'
        }
    }
};

export const routePath = (key, lang) => (lang === 'bg' ? '/bg/' : '/') + (key ? key + '/' : '');
const locale = { en: 'en_GB', bg: 'bg_BG' };

export function getSeo(key, lang) {
    const { title: name, description } = pageMeta[key][lang];
    const url = siteOrigin + routePath(key, lang);
    const home = siteOrigin + '/';
    const provider = { '@id': home + '#organization' };
    const website = { '@id': home + '#website' };
    const page = {
        '@type': ({ contact: 'ContactPage', 'who-are-we': 'AboutPage', manifest: 'CollectionPage' })[key] || 'WebPage',
        '@id': url + '#page', url, name, description, inLanguage: lang, isPartOf: website, publisher: provider
    };
    const service = slug => ({
        '@type': 'Service', '@id': siteOrigin + routePath(slug, lang) + '#service',
        name: servicePages[slug][lang].h1, url: siteOrigin + routePath(slug, lang), provider
    });
    if (Object.hasOwn(servicePages, key)) {
        page.mainEntity = { ...service(key), description };
    } else if (key === 'manifest' || key === '') {
        page.mainEntity = {
            '@type': 'OfferCatalog', name: pageMeta.manifest[lang].title,
            itemListElement: Object.keys(servicePages).map(slug => ({ '@type': 'Offer', itemOffered: service(slug) }))
        };
    }
    const schema = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Organization', ...provider, name: brand, url: home, logo: home + 'assets/logo/sharelogo.png',
                email: 'contactus@theprivilegedcompany.com',
                sameAs: ['https://www.facebook.com/profile.php?id=61594741023963', 'https://www.facebook.com/profile.php?id=61594916066192']
            },
            { '@type': 'WebSite', ...website, url: home, name: brand, publisher: provider, inLanguage: ['en', 'bg'] },
            page
        ]
    };
    return {
        robots: pageMeta[key].noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
        title: name + ' | ' + brand, description, url, schema,
        locale: locale[lang], otherLocale: locale[lang === 'bg' ? 'en' : 'bg'],
        imageAlt: lang === 'bg' ? 'The Privileged Company — преплетени златни нишки' : 'The Privileged Company — a knot of woven gold threads',
        alternates: Object.fromEntries(['en', 'bg', 'x-default'].map(code => [code, siteOrigin + routePath(key, code)]))
    };
}

// Reuse the same service copy for the static pages and the live language switch.
export const serviceText = {};
for (const { en, bg } of Object.values(servicePages)) {
    for (const field of ['label', 'h1', 'lead', 'question', 'answer', 'cta']) serviceText[en[field]] = bg[field];
    en.sections.forEach(({ title, body }, i) => {
        serviceText[title] = bg.sections[i].title;
        serviceText[body] = bg.sections[i].body;
    });
}
