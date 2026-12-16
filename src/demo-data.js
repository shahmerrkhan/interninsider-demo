// Made-up details. Edit these freely.
export const role = { company: 'Nvidia', title: 'Software Engineering Intern', term: 'Summer 2027' };

export const profile = (env) => ({
  name: 'Shahmeer',
  email: env.MY_EMAIL,
  school: 'University of Waterloo',
  program: 'Computer Science',
});

export const roleText = (p) =>
  `${role.company} just opened: ${role.title} (${role.term}).\n` +
  `I'd submit: ${p.name}, ${p.email}, ${p.school}, ${p.program}.\n` +
  'this right?';

export const callLine =
  "yo Shahmeer, Nvidia just opened a S W E intern role and it's very you. " +
  'i just texted it to you, apply quick.';
