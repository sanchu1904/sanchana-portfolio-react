export const links = {
  email: 'mailto:sanchanar6@gmail.com',
  github: 'https://github.com/sanchu1904',
  linkedin: 'https://linkedin.com/in/sanchana19',
}
export const profiles = [
  { name: 'Recruiter', icon: 'briefcase', color: '#E50914', go: 'projects', label: 'View my work' },
  { name: 'Developer', icon: 'code', color: '#1f5fbf', go: 'skills', label: 'Explore my skills' },
  { name: 'Collaborator', icon: 'handshake', color: '#17804a', go: 'contact', label: 'Work with me' },
]
export const projects = [
  { title: 'AI Email Assistant', role: 'Full Stack Developer', icon: 'envelope-open-text', bg: 'linear-gradient(135deg,#e50914,#2b0003)',
    stack: ['Node.js', 'React', 'MySQL', 'Groq AI', 'Express.js'], repo: links.github + '/ai-email-assistance',
    desc: 'AI-powered email management with generation, summarization, and categorization using Groq AI API. Built a full-stack solution with HTML, CSS, JavaScript, Node.js, Express.js, and MySQL, implementing smart replies, sentiment analysis, spam detection, and grammar correction.' },
  { title: 'Learning Hub', role: 'Backend & Frontend Developer', icon: 'graduation-cap', bg: 'linear-gradient(135deg,#1f5fbf,#030b1f)',
    stack: ['Spring Boot', 'Java', 'MySQL', 'JavaScript', 'OOP'], repo: links.github + '/learning-hub',
    desc: 'Web-based e-learning platform with course management and responsive UI components. Developed using Spring Boot and MySQL, applying OOP principles and coding standards for maintainable code.' },
  { title: 'Resume Builder', role: 'Full Stack Developer', icon: 'file-lines', bg: 'linear-gradient(135deg,#17804a,#02140b)',
    stack: ['Django', 'Python', 'MySQL'],
    desc: 'Dynamic application for automated resume generation with database-driven document handling. Built using Django and MySQL for database design, backend logic, and automated document generation.' },
]
export const skills = [
  ['code', 'Languages', ['Java', 'Python', 'JavaScript']],
  ['display', 'Frontend', ['React', 'HTML', 'CSS', 'JavaScript']],
  ['server', 'Backend', ['Spring Boot', 'Node.js', 'Django']],
  ['database', 'Database', ['MySQL', 'Database Design']],
  ['screwdriver-wrench', 'Tools', ['Git', 'API Development', 'SDLC']],
  ['brain', 'AI/ML', ['Groq AI API', 'OpenCV', 'Pandas']],
]

const devicon = path => `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${path}.svg`

export const techStack = [
  { name: 'Java', logo: devicon('java/java-original'), desc: 'Object-oriented backend apps & core algorithms' },
  { name: 'Python', logo: devicon('python/python-original'), desc: 'Scripting, Django backends & AI/ML workflows' },
  { name: 'JavaScript', logo: devicon('javascript/javascript-original'), desc: 'Dynamic, interactive web interfaces & logic' },
  { name: 'React', logo: devicon('react/react-original'), desc: 'Modern component-based single-page apps' },
  { name: 'Spring Boot', logo: devicon('spring/spring-original'), desc: 'Scalable REST APIs & Java microservices' },
  { name: 'MySQL', logo: devicon('mysql/mysql-original'), desc: 'Relational schema design & optimized queries' },
  { name: 'HTML', logo: devicon('html5/html5-original'), desc: 'Semantic, accessible web page structure' },
  { name: 'CSS', logo: devicon('css3/css3-original'), desc: 'Responsive layouts, 3D effects & animations' },
  { name: 'Git', logo: devicon('git/git-original'), desc: 'Distributed version control & branching' },
  { name: 'GitHub', logo: devicon('github/github-original'), invertDark: true, desc: 'Collaboration, repositories & code reviews' },
]

export const journeyPanels = [
  {
    id: 'experience',
    num: '01',
    title: 'Experience',
    summary: 'Real-world software development internship',
    role: 'Software Development Intern',
    org: 'Tech Ara',
    meta: 'Java · Spring Boot · MySQL',
    details: 'Worked on real-world projects using Java, Spring Boot, and MySQL. Gained experience across the complete development lifecycle, from requirements analysis to deployment.',
  },
  {
    id: 'education',
    num: '02',
    title: 'Education',
    summary: 'Undergraduate degree in Computer Science & Engineering',
    role: 'B.E. Computer Science & Engineering',
    org: 'Shri Venkateshwara Hi-Tech Engineering College, Gobi',
    meta: 'CGPA: 8.8 / 10',
    details: 'Built a strong foundation in core computer science, object-oriented programming, database design, and full-stack web application development.',
  },
]

export const achievements = [
  {
    num: '01',
    title: 'NPTEL: Programming in Java',
    issuer: 'NPTEL',
    highlight: 'Score: 88%',
    desc: 'Certified completion of Programming in Java through NPTEL with an 88% score.',
    file: null,
  },
  {
    num: '02',
    title: 'Java Full Stack Development',
    issuer: 'NoviTech',
    highlight: 'Certification',
    desc: 'Completed Java Full Stack Development certification program at NoviTech.',
    file: null,
  },
]
