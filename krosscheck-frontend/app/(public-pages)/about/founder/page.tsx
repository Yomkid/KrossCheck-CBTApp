import { Metadata } from 'next';
import Image from 'next/image';
import { 
  Linkedin, 
  Twitter, 
  Mail, 
  Award, 
  Users, 
  Target, 
  Briefcase, 
  GraduationCap, 
  Code, 
  Cpu,
  Github,
  Building2,
  Calendar,
  BookOpen,
  Sparkles
} from 'lucide-react';

const FOUNDER = {
  name: 'Odewaye Mayomi Peter',
  title: 'Founder & CEO',
  email: 'mayomi@krosscheckapp.com',
  linkedin: 'https://linkedin.com/in/mayomi-odewaye',
  twitter: '@mayomi_odewaye',
  github: 'https://github.com/yomkid',
  website: 'https://krosscheckapp.com',
  image: '/assets/img/mayomi-odewaye.jpg',
  
  companies: [
    { name: 'KrossCheck', year: 2024, role: 'Founder & CEO', icon: '🎓' },
    { name: 'LearnXa', year: 2023, role: 'Founder', icon: '📚' },
    { name: 'OMPPEAK TECHNOLOGY Inc.', year: 2020, role: 'Founder & CEO', icon: '🏢' },
  ],
  
  ventures: [
    'PeakPay Wallet',
    'Sparrow AI',
    'FPI Updates',
    'MallKet',
    'The Peak Circle (Mentorship Platform)',
  ],
  
  education: {
    school: 'Federal University of Technology Ilaro',
    formerName: 'Federal Polytechnic Ilaro',
    degree: 'Computer Engineering',
    year: '2024',
  },
  
  skills: [
    'Software Development',
    'Python',
    'Machine Learning',
    'Web Development',
    'PHP',
    'Data Analysis',
    'Project Management',
  ],
  
  bio: `Odewaye Mayomi is a dynamic and accomplished Software Developer, Data Analyst, and Project Manager who has made significant contributions to the fields of Python programming, Machine Learning, Web Development, and PHP.

With a strong passion for teaching and mentorship, Mayomi has taken to the online realm to provide tutorials and guidance that help individuals navigate the complexities of software development. His tutorials cater to a diverse audience, making technical subjects more accessible and understandable to newcomers and seasoned developers alike.

Mayomi's commitment to mentorship has led him to become a guiding light for numerous students seeking to establish themselves in the realm of software development. Through patient guidance and insightful advice, he empowers aspiring developers to unlock their potential and excel in their chosen paths.

Beyond his technical expertise, Mayomi is a visionary entrepreneur who has founded multiple successful ventures. His companies span educational technology, financial technology, artificial intelligence, and community building platforms.`,
};

export const metadata: Metadata = {
  title: 'About Odewaye Mayomi | Founder of KrossCheck & OMPPEAK TECHNOLOGY',
  description: 'Learn about Odewaye Mayomi, the visionary founder and CEO of KrossCheck, LearnXa, and OMPPEAK TECHNOLOGY Inc. Discover his journey in software development, education, and entrepreneurship.',
  openGraph: {
    title: 'About Mayomi Odewaye | Founder & CEO of KrossCheck',
    description: 'Meet Mayomi Odewaye  - Software Engineer, Data Analyst, Project Manager, and founder of multiple tech ventures including KrossCheck, LearnXa, and OMPPEAK TECHNOLOGY.',
    images: ['/assets/img/krosscheck-og.jpg'],
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-12 text-center text-white">
            <h1 className="text-4xl font-bold mb-3">About Odewaye Mayomi</h1>
            <p className="text-blue-100 text-lg max-w-2xl mx-auto">
              Founder & CEO of KrossCheck, LearnXa, and OMPPEAK TECHNOLOGY Inc.
            </p>
            <div className="flex justify-center gap-3 mt-4">
              <a
                href={FOUNDER.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-5 w-5" />
              </a>
              <a
                href={`https://twitter.com/${FOUNDER.twitter.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="h-5 w-5" />
              </a>
              <a
                href={FOUNDER.github}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                aria-label="GitHub"
              >
                <Github className="h-5 w-5" />
              </a>
              <a
                href={`mailto:${FOUNDER.email}`}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                aria-label="Email"
              >
                <Mail className="h-5 w-5" />
              </a>
            </div>
          </div>
          
          {/* Founder Profile */}
          <div className="p-8">
            {/* Profile Image & Basic Info */}
            <div className="flex flex-col md:flex-row items-start gap-8 mb-8">
              <div className="flex-shrink-0">
                <div className="w-48 h-48 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center border-4 border-white shadow-lg overflow-hidden">
                  <span className="text-7xl">👨‍💼</span>
                </div>
              </div>
              
              <div className="flex-1">
                <h2 className="text-3xl font-bold text-slate-900 mb-1">{FOUNDER.name}</h2>
                <p className="text-blue-600 font-semibold">{FOUNDER.title}</p>
                <p className="text-slate-500 text-sm mb-3">Software Engineer / Data Analyst / Project Manager</p>
                
                <div className="flex flex-wrap gap-2 mb-3">
                  {FOUNDER.skills.map((skill, index) => (
                    <span key={index} className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Bio */}
            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900 mb-3">About Me</h3>
              <div className="text-slate-600 space-y-3 text-sm leading-relaxed">
                {FOUNDER.bio.split('\n\n').map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
            
            {/* Companies Founded */}
            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900 mb-3">Companies Founded</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {FOUNDER.companies.map((company, index) => (
                  <div key={index} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                    <div className="text-3xl mb-2">{company.icon}</div>
                    <h4 className="font-bold text-slate-900">{company.name}</h4>
                    <p className="text-sm text-slate-600">{company.role}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                      <Calendar className="h-3 w-3" /> Founded {company.year}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Other Ventures */}
            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900 mb-3">Other Ventures</h3>
              <div className="flex flex-wrap gap-2">
                {FOUNDER.ventures.map((venture, index) => (
                  <span key={index} className="px-4 py-2 bg-indigo-50 text-indigo-700 text-sm font-medium rounded-lg border border-indigo-100">
                    {venture}
                  </span>
                ))}
              </div>
            </div>
            
            {/* Education */}
            <div className="mb-8 bg-blue-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Education</h4>
                  <p className="text-slate-800 font-semibold">{FOUNDER.education.school}</p>
                  <p className="text-sm text-slate-600">{FOUNDER.education.degree} • {FOUNDER.education.year}</p>
                  <p className="text-xs text-slate-500">(formerly {FOUNDER.education.formerName})</p>
                </div>
              </div>
            </div>
            
            {/* Mission Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Building2 className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">4+ Companies</h3>
                <p className="text-sm text-slate-600">Founded across EdTech & FinTech</p>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">Mentorship</h3>
                <p className="text-sm text-slate-600">Guiding aspiring developers</p>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Code className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">Multiple Skills</h3>
                <p className="text-sm text-slate-600">Software & Data expertise</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}