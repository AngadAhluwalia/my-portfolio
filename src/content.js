// All of the words, links and images on the site live here.
import nkStudio from './assets/projects/nk-studio.webp'
import nkStudioPhone from './assets/projects/nk-studio-phone.webp'
import gamily from './assets/projects/gamily.webp'
import gamilyPhone from './assets/projects/gamily-phone.webp'
import hungryTiger from './assets/projects/hungry-tiger.webp'
import hungryTigerPhone from './assets/projects/hungry-tiger-phone.webp'

export const resumeUrl = '/Angad_Ahluwalia.pdf'

export const links = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/angad-ahluwalia/' },
  { label: 'GitHub', href: 'https://github.com/AngadAhluwalia' },
  { label: 'Instagram', href: 'https://www.instagram.com/angad_0602/' },
]

export const nav = [
  { label: 'Work', id: 'work' },
  { label: 'Experience', id: 'experience' },
  { label: 'About', id: 'about' },
  { label: 'Say hello', id: 'contact' },
]

// The intro runs through these and lands on "Hello", which becomes the hero line.
export const greetings = [
  'नमस्ते', 'Hola', 'Bonjour', 'Ciao', 'Olá', 'Здравствуйте',
  'Merhaba', 'Γειά', 'Hej', 'Hallo', 'Salam',
]

// PLACEHOLDERS: swap these for your own projects.
// `image` is a wide screenshot (about 1920 x 945), `phone` is a tall one.
// `tone` is the page colour while the project is on screen: ink, violet, ember, plum or teal (see index.css).
// Delete `placeholder: true` on a project once it is yours and the label goes away.
export const projects = [
  {
    title: 'nk studio', link: 'https://www.nk.studio/', linkLabel: 'Visit nk.studio', placeholder: true, tone: 'ink',
    image: { src: nkStudio, width: 1920, height: 945 }, phone: { src: nkStudioPhone, width: 399, height: 683 },
    alt: 'nk studio home page: a dark green landscape under an aurora',
  },
  {
    title: 'Gamily', link: 'https://gamilyapp.com/', linkLabel: 'Visit gamilyapp.com', placeholder: true, tone: 'violet',
    image: { src: gamily, width: 1868, height: 901 }, phone: { src: gamilyPhone, width: 800, height: 1372 },
    alt: 'Gamily home page: two phones on a violet background',
  },
  {
    title: 'Hungry Tiger', link: 'https://www.eathungrytiger.com/', linkLabel: 'Visit eathungrytiger.com', placeholder: true, tone: 'ember',
    image: { src: hungryTiger, width: 1918, height: 951 }, phone: { src: hungryTigerPhone, width: 800, height: 1356 },
    alt: 'Hungry Tiger home page: a jar of chili crisp on an orange background',
  },
]

export const experience = [
  {
    company: 'FGF Brands', role: 'Software QA Automation', dates: 'Sep 2026 to now',
    description: 'I build AI-driven test automation with Python, Playwright and Azure OpenAI. The framework crawls four web apps, writes its own test cases, and runs in Azure DevOps on every code push.',
  },
  {
    company: 'YU Blueprint', role: 'Software Developer', dates: 'Aug 2025 to Jul 2026',
    description: 'I built an interactive scam training simulator in React and JavaScript that helps seniors spot online fraud, working with developers, designers and project managers.',
  },
  {
    company: 'ElleHacks', role: 'Full Stack Developer', dates: 'May 2025 to Nov 2026',
    description: "I built and maintained features for the MERN platform behind Canada's largest all-women and non-binary hackathon, handling applications and submissions for more than 250 people.",
  },
]

export const skills = [
  { name: 'Python', where: 'FGF Brands', used: 'The AI-driven test automation framework, and the pytest suite that covers it.' },
  { name: 'React', where: 'ElleHacks and YU Blueprint', used: 'The hackathon platform, and the scam training simulator for seniors.' },
  { name: 'JavaScript', where: 'ElleHacks and YU Blueprint', used: 'Front end and back end on the hackathon platform, and the training simulator.' },
  { name: 'TypeScript', where: 'Side projects', used: 'My own projects. The code is on my GitHub.' },
  { name: 'Node.js', where: 'ElleHacks', used: 'REST APIs for registrations, form submissions and event content.' },
  { name: 'MongoDB', where: 'ElleHacks', used: 'Stores the registrations, submissions and event content.' },
  { name: 'Playwright', where: 'FGF Brands', used: 'Crawls the web apps and replays the generated test cases.' },
  { name: 'Azure DevOps', where: 'FGF Brands', used: 'A CI/CD pipeline that crawls, scans and generates tests on every push.' },
  { name: 'Azure OpenAI', where: 'FGF Brands', used: 'Writes test cases from what the crawler finds and what the code says.' },
  { name: 'Java', where: 'Coursework and practice', used: "The University of Helsinki's Java course, and my NeetCode problem sets." },
]
export const alsoUse = 'SQL, C/C++, Express, FastAPI, Flask, pytest, JUnit, Docker, GCP, Postman and Git'
