import { Atom, Braces, Calculator, FlaskConical, Globe2, MessagesSquare, Wrench } from 'lucide-react';

export const subjectSeeds = [
  { name: 'Engineering Mathematics', description: 'Build confidence with the mathematical foundations behind engineering.', icon: 'calculator' },
  { name: 'Programming Language', description: 'Explore programming concepts, logic and practical coding skills.', icon: 'braces' },
  { name: 'Fundamentals of Electronic Engineering', description: 'Understand the circuits and principles that power modern devices.', icon: 'atom' },
  { name: 'Applied Chemistry for Smart Systems', description: 'Connect chemistry fundamentals to materials and smart technologies.', icon: 'flask' },
  { name: 'Environmental Studies', description: 'Learn the systems, choices and science shaping a sustainable future.', icon: 'globe' },
  { name: 'Professional Communication and Technical Writing', description: 'Communicate ideas clearly in academic and professional settings.', icon: 'messages' },
  { name: 'Fundamentals of Mechanical Engineering', description: 'Explore mechanics, machines, and engineering principles.', icon: 'wrench' },
];

export const subjectIcons = { calculator: Calculator, sigma: Calculator, braces: Braces, code: Braces, atom: Atom, cpu: Atom, flask: FlaskConical, 'flask-conical': FlaskConical, globe: Globe2, leaf: Globe2, messages: MessagesSquare, 'pen-line': MessagesSquare, wrench: Wrench };
export const iconOptions = Object.keys(subjectIcons);
export const iconFor = (key) => subjectIcons[key] || Atom;
