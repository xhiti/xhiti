// The words that appear inside the artwork. Everything else on the profile
// is plain Markdown in README.md.

export const profile = {
  login: 'xhiti',
  name: 'Mexhit Kurti',
  role: 'Senior full-stack engineer',
  pitch: [
    'I design the data model, build the services on top',
    'of it, and ship the interface people use.',
  ],
  facts: 'In production since 2019. Tirana, Albania.',
  // Top to bottom, the way a request travels.
  layers: [
    { title: 'Interface', tech: ['React, Next.js,', 'React Native'] },
    { title: 'Services', tech: ['Python: FastAPI,', 'Django, Celery'] },
    { title: 'Data', tech: ['PostgreSQL, Redis'] },
  ],
};
