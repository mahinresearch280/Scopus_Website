/**
 * Every editable piece of site-wide text. The admin form, validation, seed script and public pages
 * are all driven by this list, so adding a setting means adding one entry here.
 * `initial` is written to the database by the seed script.
 */
export const SETTING_GROUPS = [
  { id: "general", label: "General", description: "Name, logo and availability of the website." },
  { id: "home", label: "Homepage", description: "The first thing visitors read." },
  { id: "about", label: "About page", description: "Each section appears on the About page only when it has text." },
  { id: "contact", label: "Contact details", description: "Shown on the Contact page and in the footer. Blank fields are hidden." },
  { id: "social", label: "Social links", description: "Official lab profile links appear with platform icons in the footer and contact page. Blank links stay hidden." },
  { id: "footer", label: "Footer", description: "Text at the bottom of every page." },
  { id: "seo", label: "Search and sharing", description: "Defaults for search engines and link previews." },
  { id: "legal", label: "Legal pages", description: "Have these reviewed before launch. The starting text describes how this software handles data." },
] as const;

export type SettingGroup = (typeof SETTING_GROUPS)[number]["id"];
export type SettingType = "text" | "textarea" | "lines" | "richtext" | "image" | "url" | "email" | "switch";

interface SettingDefinition {
  group: SettingGroup;
  type: SettingType;
  label: string;
  help?: string;
  required?: boolean;
  max?: number;
  initial: string;
}

const define = <K extends string>(defs: Record<K, SettingDefinition>) => defs;

export const SETTINGS = define({
  labName: { group: "general", type: "text", label: "Lab name", required: true, max: 120, initial: "SCOPUS Innovation and AI Research Lab" },
  labShortName: { group: "general", type: "text", label: "Short name", help: "Used beside the logo.", required: true, max: 40, initial: "SCOPUS Lab" },
  labDescription: { group: "general", type: "textarea", label: "Short description", help: "One or two sentences, shown in the footer.", max: 300, initial: "A research laboratory exploring artificial intelligence, emerging technologies and their use in real-world problems." },
  logoId: { group: "general", type: "image", label: "Logo", help: "Used in the header and footer. A square PNG or WebP with a transparent background works best; the default mark is used when empty.", initial: "" },
  maintenanceMode: { group: "general", type: "switch", label: "Maintenance mode", help: "Visitors see a notice instead of the website. Signed-in administrators still see everything.", initial: "false" },
  maintenanceMessage: { group: "general", type: "textarea", label: "Maintenance notice", max: 400, initial: "The website is being updated. Please check back soon." },

  heroHeading: { group: "home", type: "text", label: "Hero heading", required: true, max: 140, initial: "Advancing Knowledge Through Innovation and Artificial Intelligence" },
  heroText: { group: "home", type: "textarea", label: "Hero description", required: true, max: 400, initial: "SCOPUS Innovation and AI Research Lab is dedicated to exploring emerging technologies, advancing scientific knowledge, and developing innovative research solutions for real-world challenges." },

  aboutIntro: { group: "about", type: "richtext", label: "About the laboratory", initial: "<p>SCOPUS Innovation and AI Research Lab explores emerging technologies, with artificial intelligence at the centre of its work. The laboratory studies how intelligent methods can be developed, tested and applied to problems that matter outside the lab.</p>" },
  aboutImageId: { group: "about", type: "image", label: "Photo", help: "Shown beside the introduction.", initial: "" },
  aboutMission: { group: "about", type: "richtext", label: "Mission", initial: "<p>To advance scientific knowledge through research in artificial intelligence and emerging technologies, and to turn that research into solutions for real-world challenges.</p>" },
  aboutVision: { group: "about", type: "richtext", label: "Vision", initial: "<p>A research community where careful science and practical innovation strengthen each other, and where the results are open for others to build on.</p>" },
  aboutPhilosophy: { group: "about", type: "richtext", label: "Research philosophy", initial: "<p>Good research starts with a clear question. We value methods that can be reproduced, results that are reported honestly, including the ones that did not work, and writing that others can follow.</p>" },
  aboutInnovation: { group: "about", type: "richtext", label: "Our approach to innovation", initial: "<p>We move between theory and practice. Ideas are tested early on realistic problems, and what we learn there shapes the next question.</p>" },
  aboutObjectives: { group: "about", type: "lines", label: "Research objectives", help: "One objective per line.", max: 3000, initial: "Investigate new methods in artificial intelligence and machine learning\nApply research findings to practical, real-world problems\nShare results through publications and open research materials\nSupport collaboration between researchers and disciplines" },

  contactEmail: { group: "contact", type: "email", label: "Email", help: "Public shared lab inbox and recipient for contact notifications. SMTP settings also enable an acknowledgement email to the sender.", max: 200, initial: "" },
  contactPhone: { group: "contact", type: "text", label: "Phone", max: 60, initial: "" },
  contactAddress: { group: "contact", type: "textarea", label: "Location", help: "Line breaks are kept.", max: 400, initial: "" },

  socialLinkedin: { group: "social", type: "url", label: "LinkedIn", initial: "https://www.linkedin.com/company/scopus-research-and-innovation-lab/" },
  socialScholar: { group: "social", type: "url", label: "Google Scholar", initial: "" },
  socialGithub: { group: "social", type: "url", label: "GitHub", initial: "" },
  socialX: { group: "social", type: "url", label: "X", initial: "" },
  socialFacebook: { group: "social", type: "url", label: "Facebook", initial: "" },
  socialYoutube: { group: "social", type: "url", label: "YouTube", initial: "" },

  footerText: { group: "footer", type: "text", label: "Copyright line", help: "The year and © symbol are added automatically.", max: 200, initial: "SCOPUS Innovation and AI Research Lab. All rights reserved." },

  seoTitle: { group: "seo", type: "text", label: "Homepage title", help: "Also added after every page title.", max: 70, initial: "SCOPUS Innovation and AI Research Lab" },
  seoDescription: { group: "seo", type: "textarea", label: "Default description", help: "About 155 characters is ideal.", max: 300, initial: "Research in artificial intelligence, emerging technologies and real-world innovation from SCOPUS Innovation and AI Research Lab." },
  seoImageId: { group: "seo", type: "image", label: "Sharing image", help: "Shown when a link is shared. 1200 × 630 pixels works best.", initial: "" },

  legalPrivacy: { group: "legal", type: "richtext", label: "Privacy policy", initial: "<h2>What we collect</h2><p>When you use the contact form, we store your name, email address, subject and message so that we can reply. If you apply to collaborate, we also collect the information and CV you submit with your application.</p><h2>Cookies and preferences</h2><p>Public pages do not set cookies. A single essential cookie is used to keep administrators signed in. Your light or dark mode preference is stored in this browser.</p><h2>How information is used</h2><p>Contact messages and collaboration applications are read by the laboratory administrators and used to respond, review applications and coordinate research. When email delivery is configured, the email delivery provider processes messages to deliver them.</p><h2>Your choices</h2><p>You can ask us to correct or delete a message or application by using the contact page. See the collaboration application section below for details about CV access and deletion.</p>" },
  legalTerms: { group: "legal", type: "richtext", label: "Terms of use", initial: "<h2>Using this website</h2><p>The content of this website is provided for general information about the laboratory's research.</p><h2>Publications and copyright</h2><p>Copyright in each paper belongs to its authors or publisher, as stated in the paper. Please cite the original work when you use it.</p><h2>External links</h2><p>We link to journals, repositories and other websites that we do not control and are not responsible for their content.</p><h2>Changes</h2><p>These terms may be updated. The version on this page is the current one.</p>" },
});

export type SettingKey = keyof typeof SETTINGS;
export type SiteSettings = Record<SettingKey, string>;
export const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];
export const MEDIA_SETTING_KEYS = SETTING_KEYS.filter((k) => SETTINGS[k].type === "image");
export const INITIAL_SETTINGS = Object.fromEntries(SETTING_KEYS.map((k) => [k, SETTINGS[k].initial])) as SiteSettings;

export const SOCIAL_LINKS = SETTING_KEYS.filter((k) => SETTINGS[k].group === "social");
